import math
from flask import Blueprint, jsonify, request

from database import get_db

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


@farmers_bp.route("/api/farmers", methods=["POST"])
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
