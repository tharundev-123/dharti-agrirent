import math
from flask import Blueprint, jsonify, request

from database import get_db
from routes.auth import get_current_user, roles_required

farmers_bp = Blueprint("farmers", __name__)


def _clean_text(value):
    """Return stripped text if value is a non-empty string, else None."""
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def _parse_positive_number(value):
    """Parse a positive finite number (reject booleans)."""
    if isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num) or num <= 0:
        return None
    return num


@farmers_bp.route("/api/farmers", methods=["GET"])
@roles_required("admin", "farmer")
def list_farmers():
    """List farmers with their fields. Admin sees all; farmer sees only their own."""
    user = get_current_user()
    village = request.args.get("village", "").strip()

    conn = get_db()
    try:
        if user["role"] == "farmer":
            farmer_rows = conn.execute(
                """
                SELECT id, name, phone, village, created_at
                FROM farmers
                WHERE id = ?
                ORDER BY id ASC
                """,
                (user["farmer_id"],),
            ).fetchall()
        elif village:
            farmer_rows = conn.execute(
                """
                SELECT id, name, phone, village, created_at
                FROM farmers
                WHERE LOWER(village) = LOWER(?)
                ORDER BY id ASC
                """,
                (village,),
            ).fetchall()
        else:
            farmer_rows = conn.execute(
                "SELECT id, name, phone, village, created_at FROM farmers ORDER BY id ASC"
            ).fetchall()

        field_rows = conn.execute(
            "SELECT id, farmer_id, acres, crop, location_note FROM fields ORDER BY id ASC"
        ).fetchall()
    finally:
        conn.close()

    fields_by_farmer = {}
    for field in field_rows:
        f_dict = dict(field)
        fields_by_farmer.setdefault(f_dict["farmer_id"], []).append(f_dict)

    farmers = []
    for row in farmer_rows:
        farmer = dict(row)
        farmer["fields"] = fields_by_farmer.get(farmer["id"], [])
        farmers.append(farmer)

    return jsonify({"farmers": farmers}), 200


@farmers_bp.route("/api/farmers", methods=["POST"])
@roles_required("admin")
def create_farmer():
    """Create a farmer together with their first field in one transaction."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    name = _clean_text(data.get("name"))
    phone = _clean_text(data.get("phone"))
    village = _clean_text(data.get("village"))
    field_data = data.get("field")

    if not name or not phone or not village:
        return jsonify({"error": "name, phone, and village are required."}), 400

    if not isinstance(field_data, dict):
        return jsonify({"error": "field object (with acres and crop) is required."}), 400

    acres = _parse_positive_number(field_data.get("acres"))
    crop = _clean_text(field_data.get("crop"))
    location_note = field_data.get("location_note")
    if location_note is not None:
        if not isinstance(location_note, str):
            return jsonify({"error": "field.location_note must be a string."}), 400
        location_note = location_note.strip() or None

    if acres is None:
        return jsonify({"error": "field.acres must be a positive number."}), 400
    if not crop:
        return jsonify({"error": "field.crop is required."}), 400

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO farmers (name, phone, village) VALUES (?, ?, ?)",
            (name, phone, village),
        )
        farmer_id = cur.lastrowid

        cur.execute(
            "INSERT INTO fields (farmer_id, acres, crop, location_note) VALUES (?, ?, ?, ?)",
            (farmer_id, acres, crop, location_note),
        )
        field_id = cur.lastrowid

        conn.commit()

        farmer = dict(conn.execute("SELECT * FROM farmers WHERE id = ?", (farmer_id,)).fetchone())
        field = dict(conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone())
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify({"farmer": farmer, "field": field}), 201


@farmers_bp.route("/api/fields", methods=["POST"])
@roles_required("admin", "farmer")
def create_field():
    """Add an extra field (in acres) to a farmer. Farmers can only add to their own account."""
    user = get_current_user()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    raw_farmer_id = data.get("farmer_id")
    if user["role"] == "farmer":
        if raw_farmer_id not in (None, "") and str(raw_farmer_id).strip() != str(user["farmer_id"]):
            return jsonify({"error": "Forbidden: you can only add fields to your own account."}), 403
        farmer_id = user["farmer_id"]
    else:
        try:
            farmer_id = int(raw_farmer_id)
            if farmer_id <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return jsonify({"error": "farmer_id must be a positive integer."}), 400

    acres = _parse_positive_number(data.get("acres"))
    crop = _clean_text(data.get("crop"))
    location_note = data.get("location_note")
    if location_note is not None:
        if not isinstance(location_note, str):
            return jsonify({"error": "location_note must be a string."}), 400
        location_note = location_note.strip() or None

    if acres is None:
        return jsonify({"error": "acres must be a positive number."}), 400
    if not crop:
        return jsonify({"error": "crop is required."}), 400

    conn = get_db()
    try:
        if not conn.execute("SELECT id FROM farmers WHERE id = ?", (farmer_id,)).fetchone():
            return jsonify({"error": f"Farmer {farmer_id} not found."}), 404
        cur = conn.execute(
            "INSERT INTO fields (farmer_id, acres, crop, location_note) VALUES (?, ?, ?, ?)",
            (farmer_id, acres, crop, location_note),
        )
        field_id = cur.lastrowid
        conn.commit()
        field = dict(conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone())
    finally:
        conn.close()

    return jsonify({"field": field}), 201
