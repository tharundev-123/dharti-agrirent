import math
from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request

from database import get_db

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
def create_booking():
    """Create a booking if the machine and operator are free (including travel time)."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    farmer_id = _parse_int_id(data.get("farmer_id"))
    field_id = _parse_int_id(data.get("field_id"))
    machine_id = _parse_int_id(data.get("machine_id"))

    raw_operator_id = data.get("operator_id")
    operator_id = None
    if raw_operator_id is not None:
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
            return jsonify({"error": "Selected field does not belong to the specified farmer."}), 400

        machine = conn.execute(
            "SELECT id, name, type, unit, status FROM machines WHERE id = ?",
            (machine_id,),
        ).fetchone()
        if not machine:
            return jsonify({"error": f"Machine {machine_id} not found."}), 404
        if machine["status"] == "maintenance":
            return jsonify({"error": f"Machine '{machine['name']}' is under maintenance."}), 409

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

        travel_delta = timedelta(minutes=travel_minutes)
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

        cur = conn.execute(
            """
            INSERT INTO bookings (farmer_id, field_id, machine_id, operator_id, start_time, end_time, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (farmer_id, field_id, machine_id, operator_id, start_str, end_str, status),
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
def list_bookings():
    """List bookings with farmer, field, machine, and operator details."""
    status = request.args.get("status", "").strip().lower()
    raw_machine_id = request.args.get("machine_id", "").strip()
    raw_operator_id = request.args.get("operator_id", "").strip()
    raw_farmer_id = request.args.get("farmer_id", "").strip()
    date_filter = request.args.get("date", "").strip()

    clauses = []
    params = []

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
                b.status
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
