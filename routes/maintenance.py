import math
from datetime import date
from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import roles_required

maintenance_bp = Blueprint("maintenance", __name__)

SERVICE_INTERVAL_HOURS = 250


def _parse_int(val):
    if isinstance(val, bool):
        return None
    if isinstance(val, int):
        return val if val > 0 else None
    if isinstance(val, str) and val.strip().isdigit():
        n = int(val.strip())
        return n if n > 0 else None
    return None


def _parse_non_neg(val, default=0.0):
    if val in (None, ""):
        return default
    if isinstance(val, bool):
        return None
    try:
        n = float(val)
    except (TypeError, ValueError):
        return None
    return round(n, 2) if math.isfinite(n) and n >= 0 else None


@maintenance_bp.route("/api/maintenance", methods=["GET"])
@roles_required("admin")
def list_maintenance():
    """Return maintenance tickets, machine engine hours/service status, and spare parts."""
    conn = get_db()
    try:
        tickets = [
            dict(r)
            for r in conn.execute(
                """
                SELECT mt.*, m.name AS machine_name, m.type AS machine_type
                FROM maintenance mt
                JOIN machines m ON m.id = mt.machine_id
                ORDER BY CASE mt.status WHEN 'open' THEN 0 ELSE 1 END, mt.id DESC
                """
            ).fetchall()
        ]
        machines = [
            dict(r)
            for r in conn.execute(
                """
                SELECT
                    m.id,
                    m.name,
                    m.type,
                    m.status,
                    ROUND(COALESCE(SUM(jl.hours_used), 0), 2) AS engine_hours
                FROM machines m
                LEFT JOIN job_logs jl ON jl.machine_id = m.id
                GROUP BY m.id
                ORDER BY m.id ASC
                """
            ).fetchall()
        ]
        for m in machines:
            m["service_due"] = m["engine_hours"] >= SERVICE_INTERVAL_HOURS
            m["next_service_at"] = (
                (int(m["engine_hours"] // SERVICE_INTERVAL_HOURS) + 1) * SERVICE_INTERVAL_HOURS
            )

        spare_parts = [
            dict(r)
            for r in conn.execute("SELECT * FROM spare_parts ORDER BY id DESC").fetchall()
        ]
    finally:
        conn.close()

    return jsonify(
        {
            "tickets": tickets,
            "machines": machines,
            "spare_parts": spare_parts,
            "service_interval_hours": SERVICE_INTERVAL_HOURS,
        }
    ), 200


@maintenance_bp.route("/api/maintenance", methods=["POST"])
@roles_required("admin")
def create_maintenance():
    """Log breakdown/service ticket, mark machine maintenance, and return waiting farmers."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    machine_id = _parse_int(data.get("machine_id"))
    description = str(data.get("description") or "").strip()
    cost = _parse_non_neg(data.get("cost"), 0.0)
    service_date = str(data.get("service_date") or date.today().isoformat()).strip()

    if not machine_id or not description:
        return jsonify({"error": "machine_id and description are required."}), 400
    if cost is None:
        return jsonify({"error": "cost must be a non-negative number."}), 400
    try:
        service_date = date.fromisoformat(service_date).isoformat()
    except ValueError:
        return jsonify({"error": "service_date must be YYYY-MM-DD."}), 400

    conn = get_db()
    try:
        machine = conn.execute("SELECT id, name FROM machines WHERE id = ?", (machine_id,)).fetchone()
        if not machine:
            return jsonify({"error": f"Machine {machine_id} not found."}), 404

        cur = conn.execute(
            """
            INSERT INTO maintenance (machine_id, service_date, description, cost, status)
            VALUES (?, ?, ?, ?, 'open')
            """,
            (machine_id, service_date, description, cost),
        )
        tid = cur.lastrowid
        conn.execute("UPDATE machines SET status = 'maintenance' WHERE id = ?", (machine_id,))

        waiting_farmers = [
            dict(r)
            for r in conn.execute(
                """
                SELECT b.id AS booking_id, f.name AS farmer_name, f.phone, f.village, b.start_time
                FROM bookings b
                JOIN farmers f ON f.id = b.farmer_id
                WHERE b.machine_id = ? AND b.status IN ('pending', 'confirmed', 'in_progress')
                ORDER BY b.start_time ASC
                """,
                (machine_id,),
            ).fetchall()
        ]
        conn.commit()
        ticket = dict(conn.execute("SELECT * FROM maintenance WHERE id = ?", (tid,)).fetchone())
    finally:
        conn.close()

    return jsonify({"ticket": ticket, "waiting_farmers": waiting_farmers}), 201


@maintenance_bp.route("/api/maintenance/<int:ticket_id>/complete", methods=["POST"])
@roles_required("admin")
def complete_maintenance(ticket_id):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM maintenance WHERE id = ?", (ticket_id,)).fetchone()
        if not row:
            return jsonify({"error": f"Ticket {ticket_id} not found."}), 404
        conn.execute("UPDATE maintenance SET status = 'done' WHERE id = ?", (ticket_id,))
        conn.execute("UPDATE machines SET status = 'idle' WHERE id = ?", (row["machine_id"],))
        conn.commit()
        updated = dict(conn.execute("SELECT * FROM maintenance WHERE id = ?", (ticket_id,)).fetchone())
    finally:
        conn.close()
    return jsonify({"ticket": updated}), 200


@maintenance_bp.route("/api/spare-parts", methods=["POST"])
@roles_required("admin")
def add_spare_part():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400
    name = str(data.get("name") or "").strip()
    machine_type = str(data.get("machine_type") or "").strip() or None
    qty = _parse_non_neg(data.get("quantity"), 0)
    min_stock = _parse_non_neg(data.get("min_stock"), 2)
    unit_cost = _parse_non_neg(data.get("unit_cost"), 0.0)
    if not name or qty is None or min_stock is None or unit_cost is None:
        return jsonify({"error": "Valid name, quantity, min_stock, and unit_cost are required."}), 400

    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO spare_parts (name, machine_type, quantity, min_stock, unit_cost) VALUES (?, ?, ?, ?, ?)",
            (name, machine_type, int(qty), int(min_stock), unit_cost),
        )
        pid = cur.lastrowid
        conn.commit()
        part = dict(conn.execute("SELECT * FROM spare_parts WHERE id = ?", (pid,)).fetchone())
    finally:
        conn.close()
    return jsonify({"part": part}), 201


@maintenance_bp.route("/api/spare-parts/<int:part_id>/restock", methods=["POST"])
@roles_required("admin")
def restock_spare_part(part_id):
    data = request.get_json(silent=True) or {}
    qty = _parse_int(data.get("quantity"))
    if not qty:
        return jsonify({"error": "quantity must be a positive integer."}), 400
    conn = get_db()
    try:
        if not conn.execute("SELECT id FROM spare_parts WHERE id = ?", (part_id,)).fetchone():
            return jsonify({"error": f"Spare part {part_id} not found."}), 404
        conn.execute("UPDATE spare_parts SET quantity = quantity + ? WHERE id = ?", (qty, part_id))
        conn.commit()
        part = dict(conn.execute("SELECT * FROM spare_parts WHERE id = ?", (part_id,)).fetchone())
    finally:
        conn.close()
    return jsonify({"part": part}), 200


@maintenance_bp.route("/api/subsidies", methods=["GET"])
@roles_required("admin")
def list_subsidies():
    conn = get_db()
    try:
        rows = [
            dict(r)
            for r in conn.execute(
                """
                SELECT s.*, m.name AS machine_name
                FROM subsidy_claims s
                LEFT JOIN machines m ON m.id = s.machine_id
                ORDER BY s.id DESC
                """
            ).fetchall()
        ]
    finally:
        conn.close()
    return jsonify({"subsidies": rows}), 200


@maintenance_bp.route("/api/subsidies", methods=["POST"])
@roles_required("admin")
def create_subsidy():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400
    scheme = str(data.get("scheme") or "SMAM 40% Harvester Subsidy").strip()
    eligible = _parse_non_neg(data.get("eligible_amount"))
    disbursed = _parse_non_neg(data.get("disbursed_amount"), 0.0)
    machine_id = _parse_int(data.get("machine_id")) if data.get("machine_id") not in (None, "") else None
    stage = str(data.get("stage") or "Applied").strip()
    bank_ref = str(data.get("bank_ref") or "").strip() or None
    notes = str(data.get("notes") or "").strip() or None
    if eligible is None or eligible <= 0 or disbursed is None:
        return jsonify({"error": "eligible_amount must be > 0 and disbursed_amount >= 0."}), 400
    if stage not in ("Applied", "Verified", "Disbursed"):
        return jsonify({"error": "stage must be Applied, Verified, or Disbursed."}), 400

    conn = get_db()
    try:
        cur = conn.execute(
            """
            INSERT INTO subsidy_claims (machine_id, scheme, eligible_amount, disbursed_amount, stage, bank_ref, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (machine_id, scheme, eligible, disbursed, stage, bank_ref, notes),
        )
        sid = cur.lastrowid
        conn.commit()
        row = dict(conn.execute("SELECT * FROM subsidy_claims WHERE id = ?", (sid,)).fetchone())
    finally:
        conn.close()
    return jsonify({"subsidy": row}), 201


@maintenance_bp.route("/api/subsidies/<int:subsidy_id>/update", methods=["POST"])
@roles_required("admin")
def update_subsidy(subsidy_id):
    data = request.get_json(silent=True) or {}
    stage = str(data.get("stage") or "").strip()
    disbursed = _parse_non_neg(data.get("disbursed_amount"), default=None)
    if stage not in ("Applied", "Verified", "Disbursed"):
        return jsonify({"error": "stage must be Applied, Verified, or Disbursed."}), 400
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM subsidy_claims WHERE id = ?", (subsidy_id,)).fetchone()
        if not row:
            return jsonify({"error": f"Subsidy {subsidy_id} not found."}), 404
        new_disbursed = row["disbursed_amount"] if disbursed is None else disbursed
        if stage == "Disbursed" and disbursed is None:
            new_disbursed = row["eligible_amount"]
        conn.execute(
            "UPDATE subsidy_claims SET stage = ?, disbursed_amount = ? WHERE id = ?",
            (stage, new_disbursed, subsidy_id),
        )
        conn.commit()
        updated = dict(conn.execute("SELECT * FROM subsidy_claims WHERE id = ?", (subsidy_id,)).fetchone())
    finally:
        conn.close()
    return jsonify({"subsidy": updated}), 200


@maintenance_bp.route("/api/emis", methods=["GET"])
@roles_required("admin")
def list_emis():
    conn = get_db()
    try:
        rows = [
            dict(r)
            for r in conn.execute(
                """
                SELECT e.*, m.name AS machine_name
                FROM tractor_emis e
                JOIN machines m ON m.id = e.machine_id
                ORDER BY CASE e.status WHEN 'active' THEN 0 ELSE 1 END, e.id DESC
                """
            ).fetchall()
        ]
    finally:
        conn.close()
    return jsonify({"emis": rows}), 200


@maintenance_bp.route("/api/emis", methods=["POST"])
@roles_required("admin")
def create_emi():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400
    machine_id = _parse_int(data.get("machine_id"))
    lender = str(data.get("lender") or "").strip()
    monthly_amount = _parse_non_neg(data.get("monthly_amount"))
    due_day = _parse_int(data.get("due_day")) or 5
    total_months = _parse_int(data.get("total_months")) or 60
    paid_months = int(_parse_non_neg(data.get("paid_months"), 0) or 0)
    if not machine_id or not lender or not monthly_amount or monthly_amount <= 0:
        return jsonify({"error": "machine_id, lender, and positive monthly_amount are required."}), 400

    status = "closed" if paid_months >= total_months else "active"
    conn = get_db()
    try:
        if not conn.execute("SELECT id FROM machines WHERE id = ?", (machine_id,)).fetchone():
            return jsonify({"error": f"Machine {machine_id} not found."}), 404
        cur = conn.execute(
            """
            INSERT INTO tractor_emis (machine_id, lender, monthly_amount, due_day, total_months, paid_months, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (machine_id, lender, monthly_amount, min(28, due_day), total_months, paid_months, status),
        )
        eid = cur.lastrowid
        conn.commit()
        row = dict(conn.execute("SELECT * FROM tractor_emis WHERE id = ?", (eid,)).fetchone())
    finally:
        conn.close()
    return jsonify({"emi": row}), 201


@maintenance_bp.route("/api/emis/<int:emi_id>/pay", methods=["POST"])
@roles_required("admin")
def pay_emi(emi_id):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM tractor_emis WHERE id = ?", (emi_id,)).fetchone()
        if not row:
            return jsonify({"error": f"EMI {emi_id} not found."}), 404
        new_paid = min(row["total_months"], row["paid_months"] + 1)
        new_status = "closed" if new_paid >= row["total_months"] else "active"
        conn.execute(
            "UPDATE tractor_emis SET paid_months = ?, status = ? WHERE id = ?",
            (new_paid, new_status, emi_id),
        )
        conn.commit()
        updated = dict(conn.execute("SELECT * FROM tractor_emis WHERE id = ?", (emi_id,)).fetchone())
    finally:
        conn.close()
    return jsonify({"emi": updated}), 200
