import math
from datetime import date
from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import roles_required

tools_bp = Blueprint("tools", __name__)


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


@tools_bp.route("/api/tools", methods=["GET"])
@roles_required("admin")
def list_tools():
    """List small tools, active checkouts, overdue status, and return history."""
    today = date.today()
    conn = get_db()
    try:
        tools = [
            dict(r)
            for r in conn.execute(
                "SELECT id, name, type, rate, unit, status FROM machines WHERE type = 'small_tool' ORDER BY id ASC"
            ).fetchall()
        ]
        checkout_rows = conn.execute(
            """
            SELECT
                tc.*,
                m.name AS machine_name,
                f.name AS farmer_name,
                f.phone AS farmer_phone,
                f.village AS farmer_village
            FROM tool_checkouts tc
            JOIN machines m ON m.id = tc.machine_id
            JOIN farmers f ON f.id = tc.farmer_id
            ORDER BY CASE tc.status WHEN 'out' THEN 0 ELSE 1 END, tc.id DESC
            """
        ).fetchall()
    finally:
        conn.close()

    checkouts = []
    for r in checkout_rows:
        item = dict(r)
        overdue_days = 0
        if item["status"] == "out" and item.get("due_date"):
            try:
                due_dt = date.fromisoformat(item["due_date"])
                overdue_days = max(0, (today - due_dt).days)
            except ValueError:
                overdue_days = 0
        item["overdue_days"] = overdue_days
        checkouts.append(item)

    return jsonify({"tools": tools, "checkouts": checkouts}), 200


@tools_bp.route("/api/tools/checkout", methods=["POST"])
@roles_required("admin")
def checkout_tool():
    """Check out a small tool with deposit (default Rs 1,000) and condition noted."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    machine_id = _parse_int(data.get("machine_id"))
    farmer_id = _parse_int(data.get("farmer_id"))
    if not machine_id or not farmer_id:
        return jsonify({"error": "machine_id and farmer_id are required."}), 400

    deposit = _parse_non_neg(data.get("deposit"), 1000.0)
    daily_rate = _parse_non_neg(data.get("daily_rate"), 300.0)
    if deposit is None or daily_rate is None:
        return jsonify({"error": "deposit and daily_rate must be non-negative numbers."}), 400

    checkout_date = str(data.get("checkout_date") or date.today().isoformat()).strip()
    due_date = str(data.get("due_date") or checkout_date).strip()
    try:
        checkout_date = date.fromisoformat(checkout_date).isoformat()
        due_date = date.fromisoformat(due_date).isoformat()
    except ValueError:
        return jsonify({"error": "Dates must be in YYYY-MM-DD format."}), 400

    condition_out = str(data.get("condition_out") or "Good").strip()

    conn = get_db()
    try:
        machine = conn.execute(
            "SELECT id, name, type, status, rate FROM machines WHERE id = ?",
            (machine_id,),
        ).fetchone()
        if not machine or machine["type"] != "small_tool":
            return jsonify({"error": "Selected machine is not a small tool."}), 404
        if machine["status"] != "idle":
            return jsonify({"error": f"'{machine['name']}' is currently {machine['status']}."}), 409

        farmer = conn.execute("SELECT id FROM farmers WHERE id = ?", (farmer_id,)).fetchone()
        if not farmer:
            return jsonify({"error": f"Farmer {farmer_id} not found."}), 404

        cur = conn.execute(
            """
            INSERT INTO tool_checkouts
                (machine_id, farmer_id, checkout_date, due_date, daily_rate, deposit, condition_out, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'out')
            """,
            (machine_id, farmer_id, checkout_date, due_date, daily_rate, deposit, condition_out),
        )
        cid = cur.lastrowid
        conn.execute("UPDATE machines SET status = 'busy' WHERE id = ?", (machine_id,))
        conn.commit()
        row = dict(conn.execute("SELECT * FROM tool_checkouts WHERE id = ?", (cid,)).fetchone())
    finally:
        conn.close()

    return jsonify({"checkout": row}), 201


@tools_bp.route("/api/tools/<int:checkout_id>/return", methods=["POST"])
@roles_required("admin")
def return_tool(checkout_id):
    """Return a tool: auto-calculate late fee, deduct damage from deposit, compute refund."""
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    return_date_str = str(data.get("return_date") or date.today().isoformat()).strip()
    try:
        return_dt = date.fromisoformat(return_date_str)
    except ValueError:
        return jsonify({"error": "return_date must be in YYYY-MM-DD format."}), 400

    damage_charge = _parse_non_neg(data.get("damage_charge"), 0.0)
    if damage_charge is None:
        return jsonify({"error": "damage_charge must be a non-negative number."}), 400

    condition_in = str(data.get("condition_in") or "Good").strip()

    conn = get_db()
    try:
        tc = conn.execute("SELECT * FROM tool_checkouts WHERE id = ?", (checkout_id,)).fetchone()
        if not tc:
            return jsonify({"error": f"Checkout {checkout_id} not found."}), 404
        if tc["status"] == "returned":
            return jsonify({"error": "Tool is already returned."}), 409

        late_days = 0
        if tc["due_date"]:
            try:
                due_dt = date.fromisoformat(tc["due_date"])
                late_days = max(0, (return_dt - due_dt).days)
            except ValueError:
                late_days = 0

        daily_rate = float(tc["daily_rate"] or 300)
        deposit = float(tc["deposit"] if tc["deposit"] is not None else 1000)
        late_fee = round(late_days * daily_rate, 2)
        refund_amount = round(max(0.0, deposit - late_fee - damage_charge), 2)

        conn.execute(
            """
            UPDATE tool_checkouts
            SET return_date = ?, condition_in = ?, damage_charge = ?, late_fee = ?, refund_amount = ?, status = 'returned'
            WHERE id = ?
            """,
            (return_dt.isoformat(), condition_in, damage_charge, late_fee, refund_amount, checkout_id),
        )
        conn.execute("UPDATE machines SET status = 'idle' WHERE id = ?", (tc["machine_id"],))
        conn.commit()
        updated = dict(conn.execute("SELECT * FROM tool_checkouts WHERE id = ?", (checkout_id,)).fetchone())
    finally:
        conn.close()

    return jsonify(
        {
            "checkout": updated,
            "late_days": late_days,
            "late_fee": late_fee,
            "damage_charge": damage_charge,
            "refund_amount": refund_amount,
        }
    ), 200
