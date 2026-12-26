import json
import math
from datetime import date
from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import get_current_user, roles_required

diesel_bp = Blueprint("diesel", __name__)


def _parse_int_id(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value > 0 else None
    if isinstance(value, str) and value.strip().isdigit():
        parsed = int(value.strip())
        return parsed if parsed > 0 else None
    return None


def _parse_positive_number(value):
    if isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num) or num <= 0:
        return None
    return round(num, 2)


def _unpack_diesel_notes(raw_notes):
    """Extract booking_id and note from JSON in diesel_logs.notes (or keep plain text)."""
    if not raw_notes:
        return {"booking_id": None, "note": None}
    try:
        parsed = json.loads(raw_notes)
        if isinstance(parsed, dict):
            return {
                "booking_id": _parse_int_id(parsed.get("booking_id")),
                "note": parsed.get("note"),
            }
    except (TypeError, ValueError):
        pass
    return {"booking_id": None, "note": raw_notes}


@diesel_bp.route("/api/diesel", methods=["POST"])
@roles_required("admin", "operator")
def log_diesel():
    """Record a diesel refill (admin: any; operator: only for bookings assigned to them)."""
    user = get_current_user()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    machine_id = _parse_int_id(data.get("machine_id"))
    if not machine_id:
        return jsonify({"error": "machine_id must be a positive integer."}), 400

    raw_booking_id = data.get("booking_id")
    booking_id = None
    if raw_booking_id not in (None, ""):
        booking_id = _parse_int_id(raw_booking_id)
        if not booking_id:
            return jsonify({"error": "booking_id must be a positive integer."}), 400

    litres = _parse_positive_number(data.get("litres"))
    if litres is None:
        return jsonify({"error": "litres must be a positive number."}), 400

    cost = _parse_positive_number(data.get("cost"))
    if cost is None:
        return jsonify({"error": "cost must be a positive number."}), 400

    raw_date = data.get("log_date")
    if raw_date in (None, ""):
        log_date = date.today().isoformat()
    else:
        try:
            log_date = date.fromisoformat(str(raw_date).strip()).isoformat()
        except ValueError:
            return jsonify({"error": "log_date must be in YYYY-MM-DD format."}), 400

    note = data.get("note", data.get("notes"))
    if isinstance(note, str):
        note = note.strip() or None
    else:
        note = None

    conn = get_db()
    try:
        machine = conn.execute(
            "SELECT id, name, type FROM machines WHERE id = ?",
            (machine_id,),
        ).fetchone()
        if not machine:
            return jsonify({"error": f"Machine {machine_id} not found."}), 404

        if user["role"] == "operator" and booking_id is None:
            return jsonify({"error": "booking_id is required for operators to log diesel."}), 400

        if booking_id is not None:
            booking = conn.execute(
                "SELECT id, machine_id, operator_id FROM bookings WHERE id = ?",
                (booking_id,),
            ).fetchone()
            if not booking:
                return jsonify({"error": f"Booking {booking_id} not found."}), 404
            if booking["machine_id"] != machine_id:
                return jsonify({"error": "Selected booking does not belong to this machine."}), 400
            if user["role"] == "operator" and booking["operator_id"] != user["operator_id"]:
                return jsonify({"error": "Forbidden: you can only log diesel for your assigned bookings."}), 403

        notes_payload = json.dumps({"booking_id": booking_id, "note": note})
        cur = conn.execute(
            """
            INSERT INTO diesel_logs (machine_id, log_date, litres, cost, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            (machine_id, log_date, litres, cost, notes_payload),
        )
        diesel_id = cur.lastrowid
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify(
        {
            "diesel_log": {
                "id": diesel_id,
                "machine_id": machine_id,
                "machine_name": machine["name"],
                "booking_id": booking_id,
                "log_date": log_date,
                "litres": litres,
                "cost": cost,
                "note": note,
            }
        }
    ), 201


@diesel_bp.route("/api/diesel", methods=["GET"])
@roles_required("admin", "operator")
def list_diesel_logs():
    """List diesel refills (admin: all; operator: only logs for their assigned bookings)."""
    user = get_current_user()
    raw_machine_id = request.args.get("machine_id", "").strip()
    raw_booking_id = request.args.get("booking_id", "").strip()

    filter_machine_id = None
    if raw_machine_id:
        filter_machine_id = _parse_int_id(raw_machine_id)
        if not filter_machine_id:
            return jsonify({"error": "machine_id must be a positive integer."}), 400

    filter_booking_id = None
    if raw_booking_id:
        filter_booking_id = _parse_int_id(raw_booking_id)
        if not filter_booking_id:
            return jsonify({"error": "booking_id must be a positive integer."}), 400

    clauses = []
    params = []
    if filter_machine_id is not None:
        clauses.append("d.machine_id = ?")
        params.append(filter_machine_id)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    conn = get_db()
    try:
        operator_booking_ids = None
        if user["role"] == "operator":
            op_rows = conn.execute(
                "SELECT id FROM bookings WHERE operator_id = ?",
                (user["operator_id"],),
            ).fetchall()
            operator_booking_ids = {r["id"] for r in op_rows}

        rows = conn.execute(
            f"""
            SELECT
                d.id,
                d.machine_id,
                m.name AS machine_name,
                m.type AS machine_type,
                d.log_date,
                d.litres,
                d.cost,
                d.notes
            FROM diesel_logs d
            JOIN machines m ON m.id = d.machine_id
            {where_sql}
            ORDER BY d.log_date DESC, d.id DESC
            """,
            params,
        ).fetchall()
    finally:
        conn.close()

    logs = []
    for row in rows:
        extra = _unpack_diesel_notes(row["notes"])
        if operator_booking_ids is not None and extra["booking_id"] not in operator_booking_ids:
            continue
        if filter_booking_id is not None and extra["booking_id"] != filter_booking_id:
            continue
        logs.append(
            {
                "id": row["id"],
                "machine_id": row["machine_id"],
                "machine_name": row["machine_name"],
                "machine_type": row["machine_type"],
                "booking_id": extra["booking_id"],
                "log_date": row["log_date"],
                "litres": round(float(row["litres"]), 2),
                "cost": round(float(row["cost"]), 2),
                "note": extra["note"],
            }
        )

    return jsonify({"diesel_logs": logs}), 200
