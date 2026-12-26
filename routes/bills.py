import json
import math
from datetime import date
from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import get_current_user, roles_required

bills_bp = Blueprint("bills", __name__)

ALLOWED_PAYMENT_MODES = ("cash", "upi", "bank")
ALLOWED_BILL_STATUSES = ("unpaid", "partial", "paid")


def _parse_int_id(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value > 0 else None
    if isinstance(value, str) and value.strip().isdigit():
        parsed = int(value.strip())
        return parsed if parsed > 0 else None
    return None


def _parse_positive_amount(value):
    if isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num) or num <= 0:
        return None
    return round(num, 2)


def _unpack_job_notes(raw_notes):
    """Extract meter/photo JSON from job_logs.notes when present, else return plain note."""
    if not raw_notes:
        return {"start_hour_meter": None, "end_hour_meter": None, "photo_path": None, "note": None}
    try:
        parsed = json.loads(raw_notes)
        if isinstance(parsed, dict):
            return {
                "start_hour_meter": parsed.get("start_hour_meter"),
                "end_hour_meter": parsed.get("end_hour_meter"),
                "photo_path": parsed.get("photo_path"),
                "note": parsed.get("note"),
            }
    except (TypeError, ValueError):
        pass
    return {"start_hour_meter": None, "end_hour_meter": None, "photo_path": None, "note": raw_notes}


def _fetch_bill_details(conn, bill_id):
    row = conn.execute(
        """
        SELECT
            bl.id,
            bl.booking_id,
            bl.farmer_id,
            bl.bill_date,
            bl.amount,
            bl.status,
            f.name AS farmer_name,
            f.phone AS farmer_phone,
            f.village AS farmer_village,
            b.start_time,
            b.end_time,
            b.status AS booking_status,
            fl.acres AS field_acres,
            fl.crop AS field_crop,
            fl.location_note AS field_location_note,
            m.id AS machine_id,
            m.name AS machine_name,
            m.type AS machine_type,
            m.rate AS machine_rate,
            m.unit AS machine_unit
        FROM bills bl
        JOIN farmers f ON f.id = bl.farmer_id
        JOIN bookings b ON b.id = bl.booking_id
        JOIN fields fl ON fl.id = b.field_id
        JOIN machines m ON m.id = b.machine_id
        WHERE bl.id = ?
        """,
        (bill_id,),
    ).fetchone()

    if not row:
        return None

    log_row = conn.execute(
        "SELECT * FROM job_logs WHERE booking_id = ? ORDER BY id DESC LIMIT 1",
        (row["booking_id"],),
    ).fetchone()
    job_log = None
    if log_row:
        extra = _unpack_job_notes(log_row["notes"])
        job_log = {
            "id": log_row["id"],
            "work_date": log_row["work_date"],
            "hours_used": log_row["hours_used"],
            "acres_covered": log_row["acres_covered"],
            **extra,
        }

    payment_rows = conn.execute(
        """
        SELECT id, bill_id, payment_date, amount, mode
        FROM payments
        WHERE bill_id = ?
        ORDER BY payment_date ASC, id ASC
        """,
        (bill_id,),
    ).fetchall()
    payments = [dict(p) for p in payment_rows]

    bill_amount = round(float(row["amount"]), 2)
    total_paid = round(sum(float(p["amount"]) for p in payments), 2)
    balance_due = round(max(bill_amount - total_paid, 0.0), 2)

    return {
        "id": row["id"],
        "booking_id": row["booking_id"],
        "bill_date": row["bill_date"],
        "amount": bill_amount,
        "gst": 0,
        "total_paid": total_paid,
        "balance_due": balance_due,
        "status": row["status"],
        "farmer": {
            "id": row["farmer_id"],
            "name": row["farmer_name"],
            "phone": row["farmer_phone"],
            "village": row["farmer_village"],
        },
        "field": {
            "acres": row["field_acres"],
            "crop": row["field_crop"],
            "location_note": row["field_location_note"],
        },
        "machine": {
            "id": row["machine_id"],
            "name": row["machine_name"],
            "type": row["machine_type"],
            "rate": row["machine_rate"],
            "unit": row["machine_unit"],
        },
        "booking": {
            "id": row["booking_id"],
            "start_time": row["start_time"],
            "end_time": row["end_time"],
            "status": row["booking_status"],
        },
        "job_log": job_log,
        "payments": payments,
    }


@bills_bp.route("/api/bills", methods=["GET"])
@roles_required("admin", "farmer")
def list_bills():
    """List bills scoped by role: admin sees all; farmer sees only their own."""
    user = get_current_user()
    status = request.args.get("status", "").strip().lower()
    raw_farmer_id = request.args.get("farmer_id", "").strip()
    village = request.args.get("village", "").strip()

    clauses = []
    params = []

    if user["role"] == "farmer":
        clauses.append("bl.farmer_id = ?")
        params.append(user["farmer_id"])

    if status:
        if status not in ALLOWED_BILL_STATUSES:
            return jsonify({"error": "Invalid status. Use unpaid, partial, or paid."}), 400
        clauses.append("bl.status = ?")
        params.append(status)

    if raw_farmer_id:
        farmer_id = _parse_int_id(raw_farmer_id)
        if not farmer_id:
            return jsonify({"error": "farmer_id must be a positive integer."}), 400
        clauses.append("bl.farmer_id = ?")
        params.append(farmer_id)

    if village:
        clauses.append("LOWER(f.village) = LOWER(?)")
        params.append(village)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    conn = get_db()
    try:
        rows = conn.execute(
            f"""
            SELECT
                bl.id,
                bl.booking_id,
                bl.farmer_id,
                f.name AS farmer_name,
                f.village AS farmer_village,
                m.id AS machine_id,
                m.name AS machine_name,
                m.type AS machine_type,
                m.rate AS machine_rate,
                m.unit AS machine_unit,
                bl.bill_date,
                bl.amount,
                COALESCE(p.total_paid, 0) AS total_paid,
                bl.status
            FROM bills bl
            JOIN farmers f ON f.id = bl.farmer_id
            JOIN bookings b ON b.id = bl.booking_id
            JOIN machines m ON m.id = b.machine_id
            LEFT JOIN (
                SELECT bill_id, SUM(amount) AS total_paid
                FROM payments
                GROUP BY bill_id
            ) p ON p.bill_id = bl.id
            {where_sql}
            ORDER BY bl.bill_date DESC, bl.id DESC
            """,
            params,
        ).fetchall()
    finally:
        conn.close()

    bills = []
    for row in rows:
        item = dict(row)
        amount = round(float(item["amount"]), 2)
        total_paid = round(float(item["total_paid"]), 2)
        item["amount"] = amount
        item["gst"] = 0
        item["total_paid"] = total_paid
        item["balance_due"] = round(max(amount - total_paid, 0.0), 2)
        bills.append(item)

    return jsonify({"bills": bills}), 200


@bills_bp.route("/api/bills/<int:bill_id>", methods=["GET"])
@roles_required("admin", "farmer")
def get_bill(bill_id):
    """Return full bill details (admin: any; farmer: only their own)."""
    user = get_current_user()
    conn = get_db()
    try:
        bill = _fetch_bill_details(conn, bill_id)
    finally:
        conn.close()

    if not bill:
        return jsonify({"error": f"Bill {bill_id} not found."}), 404

    if user["role"] == "farmer" and bill["farmer"]["id"] != user["farmer_id"]:
        return jsonify({"error": "Forbidden: you can only view your own bills."}), 403

    return jsonify(bill), 200


@bills_bp.route("/api/payments", methods=["POST"])
@roles_required("admin")
def record_payment():
    """Record a payment against a bill and update its status (unpaid -> partial -> paid)."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    bill_id = _parse_int_id(data.get("bill_id"))
    if not bill_id:
        return jsonify({"error": "bill_id must be a positive integer."}), 400

    amount = _parse_positive_amount(data.get("amount"))
    if amount is None:
        return jsonify({"error": "amount must be a positive number."}), 400

    mode = str(data.get("mode", "")).strip().lower()
    if mode not in ALLOWED_PAYMENT_MODES:
        return jsonify({"error": "mode must be one of: cash, upi, bank."}), 400

    raw_date = data.get("payment_date")
    if raw_date in (None, ""):
        payment_date = date.today().isoformat()
    else:
        try:
            payment_date = date.fromisoformat(str(raw_date).strip()).isoformat()
        except ValueError:
            return jsonify({"error": "payment_date must be in YYYY-MM-DD format."}), 400

    conn = get_db()
    try:
        bill_row = conn.execute(
            "SELECT id, amount, status FROM bills WHERE id = ?",
            (bill_id,),
        ).fetchone()
        if not bill_row:
            return jsonify({"error": f"Bill {bill_id} not found."}), 404

        paid_row = conn.execute(
            "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE bill_id = ?",
            (bill_id,),
        ).fetchone()
        bill_amount = round(float(bill_row["amount"]), 2)
        existing_paid = round(float(paid_row["paid"]), 2)
        balance_due = round(bill_amount - existing_paid, 2)

        if balance_due <= 0:
            return jsonify({"error": "Bill is already fully paid."}), 409

        if amount > balance_due:
            return jsonify(
                {"error": f"Payment amount ({amount}) exceeds remaining balance due ({balance_due})."}
            ), 400

        cur = conn.execute(
            "INSERT INTO payments (bill_id, payment_date, amount, mode) VALUES (?, ?, ?, ?)",
            (bill_id, payment_date, amount, mode),
        )
        payment_id = cur.lastrowid

        new_total_paid = round(existing_paid + amount, 2)
        if new_total_paid >= bill_amount:
            new_status = "paid"
        elif new_total_paid > 0:
            new_status = "partial"
        else:
            new_status = "unpaid"

        conn.execute(
            "UPDATE bills SET status = ? WHERE id = ?",
            (new_status, bill_id),
        )
        conn.commit()

        payment = dict(conn.execute("SELECT * FROM payments WHERE id = ?", (payment_id,)).fetchone())
        updated_bill = _fetch_bill_details(conn, bill_id)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify({"payment": payment, "bill": updated_bill}), 201
