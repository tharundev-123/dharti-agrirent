import json
import math
import os
import uuid
from datetime import date
from flask import Blueprint, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename

from database import get_db
from routes.auth import get_current_user, login_required, roles_required

jobs_bp = Blueprint("jobs", __name__)

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}


def _parse_int_id(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value > 0 else None
    if isinstance(value, str) and value.strip().isdigit():
        parsed = int(value.strip())
        return parsed if parsed > 0 else None
    return None


def _parse_non_negative_float(value):
    if isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num) or num < 0:
        return None
    return num


def _has_allowed_extension(filename):
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def _save_photo(file_storage, booking_id):
    """Save uploaded photo inside uploads/ and return its relative path."""
    if not file_storage or not file_storage.filename:
        return None, None

    safe_name = secure_filename(file_storage.filename)
    if not safe_name or not _has_allowed_extension(safe_name):
        return None, "Photo must be a jpg, jpeg, png, or webp image."

    ext = safe_name.rsplit(".", 1)[1].lower()
    unique_name = f"booking_{booking_id}_{uuid.uuid4().hex[:8]}.{ext}"
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    abs_path = os.path.join(UPLOAD_DIR, unique_name)
    file_storage.save(abs_path)
    return f"uploads/{unique_name}", None


@jobs_bp.route("/uploads/<filename>", methods=["GET"])
@login_required
def view_uploaded_photo(filename):
    """Serve an uploaded job photo safely from uploads/ (admin, owning farmer, or assigned operator)."""
    user = get_current_user()
    safe_name = secure_filename(filename)
    if filename != safe_name or not _has_allowed_extension(safe_name):
        return jsonify({"error": "Invalid photo filename."}), 400

    abs_path = os.path.join(UPLOAD_DIR, safe_name)
    if not os.path.isfile(abs_path):
        return jsonify({"error": "Photo not found."}), 404

    if user["role"] != "admin":
        conn = get_db()
        try:
            row = conn.execute(
                """
                SELECT b.farmer_id, jl.operator_id
                FROM job_logs jl
                JOIN bookings b ON b.id = jl.booking_id
                WHERE jl.notes LIKE ?
                LIMIT 1
                """,
                (f"%{safe_name}%",),
            ).fetchone()
        finally:
            conn.close()
        if not row:
            return jsonify({"error": "Forbidden."}), 403
        if user["role"] == "farmer" and row["farmer_id"] != user["farmer_id"]:
            return jsonify({"error": "Forbidden."}), 403
        if user["role"] == "operator" and row["operator_id"] != user["operator_id"]:
            return jsonify({"error": "Forbidden."}), 403

    return send_from_directory(UPLOAD_DIR, safe_name)


@jobs_bp.route("/api/jobs/<int:booking_id>/log", methods=["POST"])
@roles_required("admin", "operator")
def log_job(booking_id):
    """Log completed work for a booking and auto-generate its unpaid bill (no GST)."""
    user = get_current_user()
    # Accept either multipart/form-data (for file upload) or JSON
    is_multipart = request.content_type and "multipart/form-data" in request.content_type
    if is_multipart:
        data = request.form
        uploaded_photo = request.files.get("photo")
    else:
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Send multipart/form-data or valid JSON."}), 400
        uploaded_photo = None

    raw_start_meter = data.get("start_hour_meter")
    raw_end_meter = data.get("end_hour_meter")
    start_meter = None
    end_meter = None

    has_start = raw_start_meter not in (None, "")
    has_end = raw_end_meter not in (None, "")
    if has_start != has_end:
        return jsonify({"error": "Provide both start_hour_meter and end_hour_meter."}), 400

    if has_start and has_end:
        start_meter = _parse_non_negative_float(raw_start_meter)
        end_meter = _parse_non_negative_float(raw_end_meter)
        if start_meter is None or end_meter is None:
            return jsonify({"error": "Hour meter values must be non-negative numbers."}), 400
        if end_meter < start_meter:
            return jsonify({"error": "end_hour_meter cannot be less than start_hour_meter."}), 400
        hours_used = round(end_meter - start_meter, 2)
    else:
        raw_hours = data.get("hours_used")
        if raw_hours in (None, ""):
            hours_used = 0.0
        else:
            hours_used = _parse_non_negative_float(raw_hours)
            if hours_used is None:
                return jsonify({"error": "hours_used must be a non-negative number."}), 400

    raw_acres = data.get("acres_covered", data.get("acres"))
    if raw_acres in (None, ""):
        acres_covered = 0.0
    else:
        acres_covered = _parse_non_negative_float(raw_acres)
        if acres_covered is None:
            return jsonify({"error": "acres_covered must be a non-negative number."}), 400

    raw_days = data.get("days")
    if raw_days in (None, ""):
        days_used = 1.0
    else:
        days_used = _parse_non_negative_float(raw_days)
        if days_used is None or days_used <= 0:
            return jsonify({"error": "days must be a positive number."}), 400

    raw_work_date = data.get("work_date")
    if raw_work_date in (None, ""):
        work_date = date.today().isoformat()
    else:
        try:
            work_date = date.fromisoformat(str(raw_work_date).strip()).isoformat()
        except ValueError:
            return jsonify({"error": "work_date must be in YYYY-MM-DD format."}), 400

    raw_operator_id = data.get("operator_id")
    override_operator_id = None
    if raw_operator_id not in (None, ""):
        override_operator_id = _parse_int_id(raw_operator_id)
        if override_operator_id is None:
            return jsonify({"error": "operator_id must be a positive integer."}), 400

    user_note = data.get("notes")
    if isinstance(user_note, str):
        user_note = user_note.strip() or None
    else:
        user_note = None

    saved_photo_path = None
    conn = get_db()
    try:
        booking = conn.execute(
            """
            SELECT
                b.*,
                m.name AS machine_name,
                m.type AS machine_type,
                m.rate AS machine_rate,
                m.unit AS machine_unit
            FROM bookings b
            JOIN machines m ON m.id = b.machine_id
            WHERE b.id = ?
            """,
            (booking_id,),
        ).fetchone()

        if not booking:
            return jsonify({"error": f"Booking {booking_id} not found."}), 404

        if user["role"] == "operator" and booking["operator_id"] != user["operator_id"]:
            return jsonify({"error": "Forbidden: you can only log jobs assigned to you."}), 403

        if booking["status"] == "cancelled":
            return jsonify({"error": "Cannot log work for a cancelled booking."}), 409

        existing_log = conn.execute(
            "SELECT id FROM job_logs WHERE booking_id = ?",
            (booking_id,),
        ).fetchone()
        existing_bill = conn.execute(
            "SELECT id FROM bills WHERE booking_id = ?",
            (booking_id,),
        ).fetchone()
        if existing_log or existing_bill:
            return jsonify({"error": f"Booking {booking_id} already has a job log or bill."}), 409

        operator_id = override_operator_id or booking["operator_id"]
        if not operator_id:
            return jsonify({"error": "operator_id is required because this booking has no operator assigned."}), 400

        operator = conn.execute("SELECT id, active FROM operators WHERE id = ?", (operator_id,)).fetchone()
        if not operator:
            return jsonify({"error": f"Operator {operator_id} not found."}), 404
        if not operator["active"]:
            return jsonify({"error": f"Operator {operator_id} is inactive."}), 400

        # Require start & end hour meter readings for every job with an operator (including acre/day jobs)
        if not (has_start and has_end):
            return jsonify(
                {"error": "start_hour_meter and end_hour_meter are required for every job with an operator."}
            ), 400
        if end_meter <= start_meter:
            return jsonify(
                {"error": "end_hour_meter must be greater than start_hour_meter."}
            ), 400

        # Calculate bill from booking.custom_rate (group rate) or machines.rate & unit (No GST)
        unit = booking["machine_unit"]
        custom_rate = booking["custom_rate"] if "custom_rate" in booking.keys() else None
        rate = float(custom_rate) if custom_rate is not None else float(booking["machine_rate"])
        if unit == "hour":
            if hours_used <= 0:
                return jsonify(
                    {"error": "This machine is billed per hour. Provide start_hour_meter and end_hour_meter (with end > start)."}
                ), 400
            quantity = hours_used
        elif unit == "acre":
            if acres_covered <= 0:
                return jsonify(
                    {"error": "This machine is billed per acre. Provide acres_covered > 0."}
                ), 400
            quantity = acres_covered
        elif unit == "day":
            quantity = days_used
        else:
            return jsonify({"error": f"Unsupported machine billing unit: {unit}."}), 400

        bill_amount = round(quantity * rate, 2)

        # Handle photo upload or optional JSON photo string
        photo_path = None
        if uploaded_photo is not None and uploaded_photo.filename:
            photo_path, photo_error = _save_photo(uploaded_photo, booking_id)
            if photo_error:
                return jsonify({"error": photo_error}), 400
            saved_photo_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), photo_path)
        else:
            raw_photo = data.get("photo_path") or data.get("photo")
            if isinstance(raw_photo, str) and raw_photo.strip():
                photo_path = raw_photo.strip()

        # Store extra meter & photo details in job_logs.notes as JSON (no table changes)
        notes_payload = {
            "start_hour_meter": start_meter,
            "end_hour_meter": end_meter,
            "photo_path": photo_path,
            "note": user_note,
        }

        raw_confirmed = str(data.get("farmer_confirmed", "0")).strip().lower()
        farmer_confirmed = 1 if raw_confirmed in ("1", "true", "yes", "on") else 0

        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO job_logs (booking_id, machine_id, operator_id, work_date, hours_used, acres_covered, notes, farmer_confirmed)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                booking_id,
                booking["machine_id"],
                operator_id,
                work_date,
                hours_used,
                acres_covered,
                json.dumps(notes_payload),
                farmer_confirmed,
            ),
        )
        job_log_id = cur.lastrowid

        cur.execute(
            """
            INSERT INTO bills (booking_id, farmer_id, bill_date, amount, status)
            VALUES (?, ?, ?, ?, 'unpaid')
            """,
            (booking_id, booking["farmer_id"], work_date, bill_amount),
        )
        bill_id = cur.lastrowid

        cur.execute(
            "UPDATE bookings SET status = 'completed' WHERE id = ?",
            (booking_id,),
        )

        conn.commit()
    except Exception:
        conn.rollback()
        if saved_photo_path and os.path.exists(saved_photo_path):
            os.remove(saved_photo_path)
        raise
    finally:
        conn.close()

    return jsonify(
        {
            "job_log": {
                "id": job_log_id,
                "booking_id": booking_id,
                "machine_id": booking["machine_id"],
                "operator_id": operator_id,
                "work_date": work_date,
                "hours_used": hours_used,
                "acres_covered": acres_covered,
                "start_hour_meter": start_meter,
                "end_hour_meter": end_meter,
                "photo_path": photo_path,
                "note": user_note,
            },
            "bill": {
                "id": bill_id,
                "booking_id": booking_id,
                "farmer_id": booking["farmer_id"],
                "bill_date": work_date,
                "machine_name": booking["machine_name"],
                "rate": rate,
                "unit": unit,
                "quantity": quantity,
                "amount": bill_amount,
                "gst": 0,
                "status": "unpaid",
            },
            "booking_status": "completed",
        }
    ), 201
