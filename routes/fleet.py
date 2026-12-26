from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import login_required, roles_required

fleet_bp = Blueprint("fleet", __name__)

ALLOWED_MACHINE_STATUSES = ("idle", "busy", "maintenance")


@fleet_bp.route("/api/machines", methods=["GET"])
@login_required
def list_machines():
    """List machines with optional type and status filters."""
    machine_type = request.args.get("type", "").strip().lower()
    status = request.args.get("status", "").strip().lower()

    if status and status not in ALLOWED_MACHINE_STATUSES:
        return jsonify({"error": "Invalid status. Use idle, busy, or maintenance."}), 400

    clauses = []
    params = []
    if machine_type:
        clauses.append("LOWER(type) = ?")
        params.append(machine_type)
    if status:
        clauses.append("status = ?")
        params.append(status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    conn = get_db()
    try:
        rows = conn.execute(
            f"SELECT id, name, type, rate, unit, status FROM machines {where_sql} ORDER BY id ASC",
            params,
        ).fetchall()
    finally:
        conn.close()

    return jsonify({"machines": [dict(row) for row in rows]}), 200


@fleet_bp.route("/api/operators", methods=["GET"])
@roles_required("admin")
def list_operators():
    """List operators with optional active filter (1/0 or true/false)."""
    raw_active = request.args.get("active", "").strip().lower()

    where_sql = ""
    params = []
    if raw_active:
        if raw_active in ("1", "true"):
            where_sql = "WHERE active = ?"
            params.append(1)
        elif raw_active in ("0", "false"):
            where_sql = "WHERE active = ?"
            params.append(0)
        else:
            return jsonify({"error": "Invalid active filter. Use 1, 0, true, or false."}), 400

    conn = get_db()
    try:
        rows = conn.execute(
            f"SELECT id, name, phone, license_no, active FROM operators {where_sql} ORDER BY id ASC",
            params,
        ).fetchall()
    finally:
        conn.close()

    return jsonify({"operators": [dict(row) for row in rows]}), 200
