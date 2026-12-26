import math
from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import get_current_user, login_required, roles_required

bookings_bp = Blueprint("bookings", __name__)

DEFAULT_TRAVEL_MINUTES = 30
ALLOWED_NEW_STATUSES = ("pending", "confirmed")
ALLOWED_BOOKING_STATUSES = ("pending", "confirmed", "in_progress", "completed", "cancelled")


def _parse_int_id(value):
    """Parse an integer ID while rejecting booleans."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value > 0 else None
    if isinstance(value, str) and value.strip().isdigit():
        parsed = int(value.strip())
        return parsed if parsed > 0 else None
    return None


def _parse_datetime(value):
    """Parse local ISO datetime string like '2026-12-27 09:00:00' or '2026-12-27T09:00'."""
    if not isinstance(value, str):
        return None
    raw = value.strip()
    if not raw:
        return None
    try:
        dt = datetime.fromisoformat(raw)
    except ValueError:
        return None
    if dt.tzinfo is not None:
        return None
    return dt


def _parse_travel_minutes(value):
    """Parse travel buffer in minutes (defaults to DEFAULT_TRAVEL_MINUTES)."""
    if value is None or value == "":
        return DEFAULT_TRAVEL_MINUTES
    if isinstance(value, bool):
        return None
    try:
        minutes = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(minutes) or minutes < 0:
        return None
    return minutes


@bookings_bp.route("/api/bookings", methods=["POST"])
@roles_required("admin", "farmer")
def create_booking():
    """Create a booking if the machine and operator are free (including travel time)."""
    user = get_current_user()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    farmer_id = _parse_int_id(data.get("farmer_id"))
    if user["role"] == "farmer":
        # Farmers can only book for themselves
        if farmer_id is not None and farmer_id != user["farmer_id"]:
            return jsonify({"error": "Forbidden: you can only create bookings for your own account."}), 403
        farmer_id = user["farmer_id"]

    field_id = _parse_int_id(data.get("field_id"))
    machine_id = _parse_int_id(data.get("machine_id"))

    raw_operator_id = data.get("operator_id")
    operator_id = None
    if user["role"] == "admin" and raw_operator_id is not None:
        operator_id = _parse_int_id(raw_operator_id)
        if operator_id is None:
            return jsonify({"error": "operator_id must be a positive integer."}), 400

    if not farmer_id or not field_id or not machine_id:
        return jsonify({"error": "farmer_id, field_id, and machine_id must be positive integers."}), 400

    start_dt = _parse_datetime(data.get("start_time"))
    end_dt = _parse_datetime(data.get("end_time"))
    if start_dt is None or end_dt is None:
        return jsonify(
            {"error": "start_time and end_time are required in local ISO format (e.g. '2026-12-27 09:00:00')."}
        ), 400

    if end_dt <= start_dt:
        return jsonify({"error": "end_time must be after start_time."}), 400

    travel_minutes = _parse_travel_minutes(data.get("travel_minutes"))
    if travel_minutes is None:
        return jsonify({"error": "travel_minutes must be a non-negative number."}), 400

    status = data.get("status", "confirmed")
    if status not in ALLOWED_NEW_STATUSES:
        return jsonify({"error": "status must be 'pending' or 'confirmed'."}), 400

    conn = get_db()
    try:
        farmer = conn.execute("SELECT id FROM farmers WHERE id = ?", (farmer_id,)).fetchone()
        if not farmer:
            return jsonify({"error": f"Farmer {farmer_id} not found."}), 404

        field = conn.execute("SELECT id, farmer_id FROM fields WHERE id = ?", (field_id,)).fetchone()
        if not field:
            return jsonify({"error": f"Field {field_id} not found."}), 404
        if field["farmer_id"] != farmer_id:
            if user["role"] == "farmer":
                return jsonify({"error": "Forbidden: selected field does not belong to your account."}), 403
            return jsonify({"error": "Selected field does not belong to the specified farmer."}), 400

        machine = conn.execute(
            "SELECT id, name, type, unit, status FROM machines WHERE id = ?",
            (machine_id,),
        ).fetchone()
        if not machine:
            return jsonify({"error": f"Machine {machine_id} not found."}), 404
        if machine["status"] == "maintenance":
            return jsonify({"error": f"Machine '{machine['name']}' is under maintenance."}), 409

        travel_delta = timedelta(minutes=travel_minutes)

        # For farmer bookings (non-day-rate), server automatically picks the first free active operator
        if user["role"] == "farmer" and machine["unit"] != "day" and operator_id is None:
            active_ops = conn.execute(
                "SELECT id, name FROM operators WHERE active = 1 AND TRIM(COALESCE(phone, '')) != '' ORDER BY id ASC"
            ).fetchall()
            for op in active_ops:
                op_bookings = conn.execute(
                    """
                    SELECT start_time, end_time FROM bookings
                    WHERE status != 'cancelled' AND operator_id = ?
                    """,
                    (op["id"],),
                ).fetchall()
                busy = False
                for ob in op_bookings:
                    ob_s = _parse_datetime(ob["start_time"])
                    ob_e = _parse_datetime(ob["end_time"])
                    if ob_s and ob_e and start_dt < ob_e + travel_delta and end_dt + travel_delta > ob_s:
                        busy = True
                        break
                if not busy:
                    operator_id = op["id"]
                    break
            if operator_id is None:
                return jsonify(
                    {"error": f"No operator is free for this time slot (including {travel_minutes:g} min travel time)."}
                ), 409

        # Operator is required for all bookings except day-rate small tools
        if machine["unit"] != "day" and operator_id is None:
            return jsonify(
                {"error": "operator_id is required for bookings unless the machine is billed per day."}
            ), 400

        if operator_id is not None:
            operator = conn.execute(
                "SELECT id, name, active FROM operators WHERE id = ?",
                (operator_id,),
            ).fetchone()
            if not operator:
                return jsonify({"error": f"Operator {operator_id} not found."}), 404
            if not operator["active"]:
                return jsonify({"error": f"Operator '{operator['name']}' is inactive."}), 400

        # Check all active (non-cancelled) bookings for the same machine or operator
        if operator_id is not None:
            existing_rows = conn.execute(
                """
                SELECT id, machine_id, operator_id, start_time, end_time, status
                FROM bookings
                WHERE status != 'cancelled'
                  AND (machine_id = ? OR operator_id = ?)
                ORDER BY start_time ASC
                """,
                (machine_id, operator_id),
            ).fetchall()
        else:
            existing_rows = conn.execute(
                """
                SELECT id, machine_id, operator_id, start_time, end_time, status
                FROM bookings
                WHERE status != 'cancelled'
                  AND machine_id = ?
                ORDER BY start_time ASC
                """,
                (machine_id,),
            ).fetchall()

        for row in existing_rows:
            existing_start = _parse_datetime(row["start_time"])
            existing_end = _parse_datetime(row["end_time"])
            if existing_start is None or existing_end is None:
                continue

            # Two bookings conflict if there is less than travel_minutes between them
            if start_dt < existing_end + travel_delta and end_dt + travel_delta > existing_start:
                machine_conflict = row["machine_id"] == machine_id
                operator_conflict = operator_id is not None and row["operator_id"] == operator_id

                if machine_conflict and operator_conflict:
                    conflict_type = "machine_and_operator"
                    reason = "Machine and operator are already booked"
                elif machine_conflict:
                    conflict_type = "machine"
                    reason = "Machine is already booked"
                else:
                    conflict_type = "operator"
                    reason = "Operator is already booked"

                return jsonify(
                    {
                        "error": f"{reason} (including {travel_minutes:g} min travel time).",
                        "conflict_type": conflict_type,
                        "travel_minutes": travel_minutes,
                        "conflicting_booking": dict(row),
                    }
                ), 409

        start_str = start_dt.strftime("%Y-%m-%d %H:%M:%S")
        end_str = end_dt.strftime("%Y-%m-%d %H:%M:%S")

        next_token = (
            conn.execute("SELECT COALESCE(MAX(queue_token), 0) + 1 FROM bookings").fetchone()[0]
        )
        group_name = str(data.get("group_name") or "").strip() or None
        priority_note = str(data.get("priority_note") or "").strip() or None
        custom_rate = None
        if user["role"] == "admin" and data.get("custom_rate") not in (None, ""):
            try:
                cr = float(data.get("custom_rate"))
                if math.isfinite(cr) and cr > 0:
                    custom_rate = round(cr, 2)
            except (TypeError, ValueError):
                return jsonify({"error": "custom_rate must be a positive number."}), 400

        cur = conn.execute(
            """
            INSERT INTO bookings
                (farmer_id, field_id, machine_id, operator_id, start_time, end_time, status, queue_token, priority_note, group_name, custom_rate)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                farmer_id,
                field_id,
                machine_id,
                operator_id,
                start_str,
                end_str,
                status,
                next_token,
                priority_note,
                group_name,
                custom_rate,
            ),
        )
        booking_id = cur.lastrowid
        conn.commit()

        booking = dict(conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone())
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify({"booking": booking, "travel_minutes": travel_minutes}), 201


@bookings_bp.route("/api/bookings", methods=["GET"])
@login_required
def list_bookings():
    """List bookings scoped by role: admin sees all, operator sees assigned, farmer sees own."""
    user = get_current_user()
    status = request.args.get("status", "").strip().lower()
    raw_machine_id = request.args.get("machine_id", "").strip()
    raw_operator_id = request.args.get("operator_id", "").strip()
    raw_farmer_id = request.args.get("farmer_id", "").strip()
    date_filter = request.args.get("date", "").strip()

    clauses = []
    params = []

    if user["role"] == "farmer":
        clauses.append("b.farmer_id = ?")
        params.append(user["farmer_id"])
    elif user["role"] == "operator":
        clauses.append("b.operator_id = ?")
        params.append(user["operator_id"])

    if status:
        if status not in ALLOWED_BOOKING_STATUSES:
            return jsonify(
                {"error": "Invalid status. Use pending, confirmed, in_progress, completed, or cancelled."}
            ), 400
        clauses.append("b.status = ?")
        params.append(status)

    if raw_machine_id:
        machine_id = _parse_int_id(raw_machine_id)
        if not machine_id:
            return jsonify({"error": "machine_id must be a positive integer."}), 400
        clauses.append("b.machine_id = ?")
        params.append(machine_id)

    if raw_operator_id:
        operator_id = _parse_int_id(raw_operator_id)
        if not operator_id:
            return jsonify({"error": "operator_id must be a positive integer."}), 400
        clauses.append("b.operator_id = ?")
        params.append(operator_id)

    if raw_farmer_id:
        farmer_id = _parse_int_id(raw_farmer_id)
        if not farmer_id:
            return jsonify({"error": "farmer_id must be a positive integer."}), 400
        clauses.append("b.farmer_id = ?")
        params.append(farmer_id)

    if date_filter:
        try:
            normalized_date = datetime.fromisoformat(date_filter).date().isoformat()
        except ValueError:
            return jsonify({"error": "date must be in YYYY-MM-DD format."}), 400
        clauses.append("DATE(b.start_time) = ?")
        params.append(normalized_date)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    conn = get_db()
    try:
        rows = conn.execute(
            f"""
            SELECT
                b.id,
                b.farmer_id,
                f.name AS farmer_name,
                f.village AS farmer_village,
                b.field_id,
                fl.acres AS field_acres,
                fl.crop AS field_crop,
                b.machine_id,
                m.name AS machine_name,
                m.type AS machine_type,
                m.rate AS machine_rate,
                m.unit AS machine_unit,
                b.operator_id,
                o.name AS operator_name,
                b.start_time,
                b.end_time,
                b.status,
                b.queue_token,
                b.priority_note,
                b.group_name,
                b.custom_rate
            FROM bookings b
            JOIN farmers f ON f.id = b.farmer_id
            JOIN fields fl ON fl.id = b.field_id
            JOIN machines m ON m.id = b.machine_id
            LEFT JOIN operators o ON o.id = b.operator_id
            {where_sql}
            ORDER BY b.start_time DESC, b.id DESC
            """,
            params,
        ).fetchall()
    finally:
        conn.close()

    return jsonify({"bookings": [dict(row) for row in rows]}), 200


@bookings_bp.route("/api/bookings/<int:booking_id>", methods=["PATCH"])
@roles_required("admin")
def update_booking(booking_id):
    """Admin-only: cancel, reschedule, or add a queue override note to a booking."""
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    conn = get_db()
    try:
        existing = conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
        if not existing:
            return jsonify({"error": f"Booking {booking_id} not found."}), 404

        new_status = data.get("status", existing["status"])
        if new_status not in ALLOWED_BOOKING_STATUSES:
            return jsonify({"error": "Invalid status."}), 400

        new_start = data.get("start_time", existing["start_time"])
        new_end = data.get("end_time", existing["end_time"])
        start_dt = _parse_datetime(str(new_start))
        end_dt = _parse_datetime(str(new_end))
        if start_dt is None or end_dt is None or end_dt <= start_dt:
            return jsonify({"error": "Invalid start_time or end_time."}), 400

        priority_note = existing["priority_note"]
        if "priority_note" in data:
            priority_note = str(data.get("priority_note") or "").strip() or None

        conn.execute(
            """
            UPDATE bookings
            SET status = ?, start_time = ?, end_time = ?, priority_note = ?
            WHERE id = ?
            """,
            (
                new_status,
                start_dt.strftime("%Y-%m-%d %H:%M:%S"),
                end_dt.strftime("%Y-%m-%d %H:%M:%S"),
                priority_note,
                booking_id,
            ),
        )
        conn.commit()
        updated = dict(conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone())
    finally:
        conn.close()

    return jsonify({"booking": updated}), 200


@bookings_bp.route("/api/bookings/rain-shift", methods=["POST"])
@roles_required("admin")
def rain_shift_village():
    """Admin-only: shift all upcoming bookings in a village forward by shift_days."""
    data = request.get_json(silent=True) or {}
    village = str(data.get("village") or "").strip()
    shift_days = data.get("shift_days", 1)
    if not village:
        return jsonify({"error": "village is required."}), 400
    try:
        shift_days = int(shift_days)
    except (TypeError, ValueError):
        return jsonify({"error": "shift_days must be an integer."}), 400
    if shift_days == 0 or abs(shift_days) > 30:
        return jsonify({"error": "shift_days must be between -30 and 30 (non-zero)."}), 400

    conn = get_db()
    try:
        rows = conn.execute(
            """
            SELECT b.id, b.start_time, b.end_time
            FROM bookings b
            JOIN farmers f ON f.id = b.farmer_id
            WHERE LOWER(f.village) = LOWER(?)
              AND b.status IN ('pending', 'confirmed')
            """,
            (village,),
        ).fetchall()
        shifted = 0
        for row in rows:
            s_dt = _parse_datetime(row["start_time"])
            e_dt = _parse_datetime(row["end_time"])
            if not s_dt or not e_dt:
                continue
            delta = timedelta(days=shift_days)
            conn.execute(
                "UPDATE bookings SET start_time = ?, end_time = ? WHERE id = ?",
                (
                    (s_dt + delta).strftime("%Y-%m-%d %H:%M:%S"),
                    (e_dt + delta).strftime("%Y-%m-%d %H:%M:%S"),
                    row["id"],
                ),
            )
            shifted += 1
        conn.commit()
    finally:
        conn.close()

    return jsonify({"village": village, "shift_days": shift_days, "shifted_count": shifted}), 200
