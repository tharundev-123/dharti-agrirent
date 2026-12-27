import math
from functools import wraps
from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from database import get_db

auth_bp = Blueprint("auth", __name__)

ALLOWED_ROLES = ("admin", "operator", "farmer")
ALLOWED_USER_STATUSES = ("pending", "approved", "rejected")


def _clean_text(value):
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def _parse_positive_number(value):
    if isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num) or num <= 0:
        return None
    return num


def _parse_int_id(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value > 0 else None
    if isinstance(value, str) and value.strip().isdigit():
        parsed = int(value.strip())
        return parsed if parsed > 0 else None
    return None


def _normalize_phone(value):
    cleaned = _clean_text(value)
    if not cleaned:
        return None
    digits = "".join(ch for ch in cleaned if ch.isdigit())
    return digits[-10:] if len(digits) >= 10 else cleaned


def _fetch_user_profile(conn, user_id):
    row = conn.execute(
        """
        SELECT
            u.id,
            u.phone,
            u.role,
            u.status,
            u.farmer_id,
            u.operator_id,
            u.display_name,
            u.created_at,
            f.name AS farmer_name,
            f.village AS farmer_village,
            o.name AS operator_name
        FROM users u
        LEFT JOIN farmers f ON f.id = u.farmer_id
        LEFT JOIN operators o ON o.id = u.operator_id
        WHERE u.id = ?
        """,
        (user_id,),
    ).fetchone()
    if not row:
        return None
    display_name = (
        row["farmer_name"]
        or row["operator_name"]
        or row["display_name"]
        or row["role"].title()
    )
    return {
        "id": row["id"],
        "phone": row["phone"],
        "role": row["role"],
        "status": row["status"],
        "farmer_id": row["farmer_id"],
        "operator_id": row["operator_id"],
        "name": display_name,
        "village": row["farmer_village"] or "",
        "created_at": row["created_at"],
    }


def get_current_user():
    """Return the logged-in APPROVED user dict from Flask session, or None."""
    user_id = session.get("user_id")
    if not user_id:
        return None
    conn = get_db()
    try:
        user = _fetch_user_profile(conn, user_id)
        if not user or user["status"] != "approved":
            return None
        return user
    finally:
        conn.close()


def login_required(fn):
    """Require any logged-in approved session; return 401 otherwise."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Authentication required. Please log in."}), 401
        return fn(*args, **kwargs)
    return wrapper


def roles_required(*allowed_roles):
    """Require login (401) and one of the allowed roles (403)."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = get_current_user()
            if not user:
                return jsonify({"error": "Authentication required. Please log in."}), 401
            if user["role"] not in allowed_roles:
                return jsonify({"error": "Forbidden: you do not have access to this resource."}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


@auth_bp.route("/api/auth/register", methods=["POST"])
def register():
    """Register as farmer (approved immediately), operator (pending), or admin (pending). No signup code."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    role = str(data.get("role", "farmer")).strip().lower()
    if role not in ALLOWED_ROLES:
        return jsonify({"error": "role must be one of: admin, operator, farmer."}), 400

    name = _clean_text(data.get("name"))
    phone = _normalize_phone(data.get("phone"))
    password = data.get("password")

    if not name or not phone:
        return jsonify({"error": "name and phone are required."}), 400
    if not isinstance(password, str) or len(password) < 6:
        return jsonify({"error": "password must be at least 6 characters."}), 400

    conn = get_db()
    try:
        existing = conn.execute("SELECT id FROM users WHERE phone = ?", (phone,)).fetchone()
        if existing:
            return jsonify({"error": "An account with this phone number already exists."}), 409

        cur = conn.cursor()
        password_hash = generate_password_hash(password)

        if role == "farmer":
            village = _clean_text(data.get("village"))
            field_data = data.get("field")
            if not village:
                return jsonify({"error": "village is required for farmer registration."}), 400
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

            cur.execute(
                """
                INSERT INTO users (phone, password_hash, role, status, farmer_id, operator_id, display_name)
                VALUES (?, ?, 'farmer', 'approved', ?, NULL, ?)
                """,
                (phone, password_hash, farmer_id, name),
            )
            user_id = cur.lastrowid
            conn.commit()

            user = _fetch_user_profile(conn, user_id)
            field = dict(conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone())
            session.clear()
            session["user_id"] = user["id"]
            return jsonify({"user": user, "field": field}), 201

        # Operator or Admin registrations start as pending (cannot access anything until approved)
        cur.execute(
            """
            INSERT INTO users (phone, password_hash, role, status, farmer_id, operator_id, display_name)
            VALUES (?, ?, ?, 'pending', NULL, NULL, ?)
            """,
            (phone, password_hash, role, name),
        )
        user_id = cur.lastrowid
        conn.commit()
        user = _fetch_user_profile(conn, user_id)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify(
        {
            "user": user,
            "message": "Waiting for admin approval",
        }
    ), 201


@auth_bp.route("/api/auth/login", methods=["POST"])
def login():
    """Verify phone, password, selected role, and approval status before creating session."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    phone = _normalize_phone(data.get("phone"))
    password = data.get("password")
    selected_role = data.get("role")
    if selected_role is not None:
        selected_role = str(selected_role).strip().lower()
        if selected_role not in ALLOWED_ROLES:
            return jsonify({"error": "role must be one of: admin, operator, farmer."}), 400

    if not phone or not isinstance(password, str) or not password:
        return jsonify({"error": "phone and password are required."}), 400

    conn = get_db()
    try:
        row = conn.execute(
            "SELECT id, password_hash, role, status FROM users WHERE phone = ?",
            (phone,),
        ).fetchone()
        if not row or not check_password_hash(row["password_hash"], password):
            return jsonify({"error": "Invalid phone number or password."}), 401

        if selected_role and row["role"] != selected_role:
            return jsonify(
                {
                    "error": f"Wrong role selected. This account is registered as {row['role']}. Please select {row['role']} to log in."
                }
            ), 403

        if row["status"] == "pending":
            return jsonify({"error": "Waiting for admin approval"}), 403
        if row["status"] == "rejected":
            return jsonify({"error": "Your account request was rejected by the admin."}), 403

        user = _fetch_user_profile(conn, row["id"])
    finally:
        conn.close()

    session.clear()
    session["user_id"] = user["id"]
    return jsonify({"user": user}), 200


@auth_bp.route("/api/auth/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"ok": True}), 200


@auth_bp.route("/api/auth/me", methods=["GET"])
def me():
    user = get_current_user()
    if not user:
        return jsonify({"error": "Not logged in."}), 401
    return jsonify({"user": user}), 200


@auth_bp.route("/api/auth/users", methods=["GET"])
@roles_required("admin")
def list_users():
    """Admin-only: list user accounts (optional ?status=pending|approved|rejected)."""
    status_filter = request.args.get("status", "").strip().lower()
    if status_filter and status_filter not in ALLOWED_USER_STATUSES:
        return jsonify({"error": "Invalid status. Use pending, approved, or rejected."}), 400

    where_sql = "WHERE u.status = ?" if status_filter else ""
    params = (status_filter,) if status_filter else ()

    conn = get_db()
    try:
        rows = conn.execute(
            f"""
            SELECT u.id FROM users u
            {where_sql}
            ORDER BY CASE u.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, u.id DESC
            """,
            params,
        ).fetchall()
        users = [_fetch_user_profile(conn, r["id"]) for r in rows]
    finally:
        conn.close()

    return jsonify({"users": users}), 200


@auth_bp.route("/api/auth/users/<int:user_id>/approve", methods=["POST"])
@roles_required("admin")
def approve_user(user_id):
    """Admin-only: approve a pending user. Operators must link to an operator record (or create one)."""
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    raw_operator_id = data.get("operator_id")
    requested_operator_id = _parse_int_id(raw_operator_id) if raw_operator_id not in (None, "") else None
    if raw_operator_id not in (None, "") and requested_operator_id is None:
        return jsonify({"error": "operator_id must be a positive integer."}), 400

    conn = get_db()
    try:
        row = conn.execute(
            "SELECT id, phone, role, status, operator_id, display_name FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if not row:
            return jsonify({"error": f"User {user_id} not found."}), 404

        cur = conn.cursor()
        operator_id = row["operator_id"]
        if row["role"] == "operator":
            if requested_operator_id is not None:
                op_row = cur.execute(
                    "SELECT id FROM operators WHERE id = ?",
                    (requested_operator_id,),
                ).fetchone()
                if not op_row:
                    return jsonify({"error": f"Operator {requested_operator_id} not found."}), 404
                taken = cur.execute(
                    "SELECT id FROM users WHERE operator_id = ? AND id != ? AND status = 'approved'",
                    (requested_operator_id, user_id),
                ).fetchone()
                if taken:
                    return jsonify({"error": "That operator record is already linked to another approved user."}), 409
                operator_id = requested_operator_id
                cur.execute(
                    "UPDATE operators SET name = COALESCE(?, name), phone = ? WHERE id = ?",
                    (row["display_name"], row["phone"], operator_id),
                )
            elif operator_id is None:
                # Create a new operator record if admin did not select an existing one
                cur.execute(
                    "INSERT INTO operators (name, phone, active) VALUES (?, ?, 1)",
                    (row["display_name"] or f"Operator ({row['phone']})", row["phone"]),
                )
                operator_id = cur.lastrowid

        cur.execute(
            "UPDATE users SET status = 'approved', operator_id = ? WHERE id = ?",
            (operator_id, user_id),
        )
        conn.commit()
        user = _fetch_user_profile(conn, user_id)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify({"user": user}), 200


@auth_bp.route("/api/auth/users/<int:user_id>/reject", methods=["POST"])
@roles_required("admin")
def reject_user(user_id):
    """Admin-only: reject a user account request."""
    conn = get_db()
    try:
        row = conn.execute("SELECT id, role FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            return jsonify({"error": f"User {user_id} not found."}), 404
        conn.execute("UPDATE users SET status = 'rejected' WHERE id = ?", (user_id,))
        conn.commit()
        user = _fetch_user_profile(conn, user_id)
    finally:
        conn.close()

    return jsonify({"user": user}), 200


@auth_bp.route("/api/auth/operators", methods=["POST"])
@roles_required("admin")
def create_operator_account():
    """Admin-only: create an already-approved operator user login."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    phone = _normalize_phone(data.get("phone"))
    password = data.get("password")
    name = _clean_text(data.get("name"))
    license_no = _clean_text(data.get("license_no"))
    raw_operator_id = data.get("operator_id")
    existing_operator_id = _parse_int_id(raw_operator_id) if raw_operator_id not in (None, "") else None

    if raw_operator_id not in (None, "") and existing_operator_id is None:
        return jsonify({"error": "operator_id must be a positive integer."}), 400
    if not phone:
        return jsonify({"error": "phone is required."}), 400
    if not isinstance(password, str) or len(password) < 6:
        return jsonify({"error": "password must be at least 6 characters."}), 400

    conn = get_db()
    try:
        if conn.execute("SELECT id FROM users WHERE phone = ?", (phone,)).fetchone():
            return jsonify({"error": "An account with this phone number already exists."}), 409

        cur = conn.cursor()
        if existing_operator_id is not None:
            op_row = cur.execute("SELECT id, name FROM operators WHERE id = ?", (existing_operator_id,)).fetchone()
            if not op_row:
                return jsonify({"error": f"Operator {existing_operator_id} not found."}), 404
            linked = cur.execute(
                "SELECT id FROM users WHERE operator_id = ?",
                (existing_operator_id,),
            ).fetchone()
            if linked:
                return jsonify({"error": "This operator already has a login account."}), 409
            operator_id = existing_operator_id
            cur.execute(
                "UPDATE operators SET name = COALESCE(?, name), phone = ?, license_no = COALESCE(?, license_no) WHERE id = ?",
                (name, phone, license_no, operator_id),
            )
        else:
            if not name:
                return jsonify({"error": "name is required when creating a new operator."}), 400
            cur.execute(
                "INSERT INTO operators (name, phone, license_no, active) VALUES (?, ?, ?, 1)",
                (name, phone, license_no),
            )
            operator_id = cur.lastrowid

        password_hash = generate_password_hash(password)
        cur.execute(
            """
            INSERT INTO users (phone, password_hash, role, status, farmer_id, operator_id, display_name)
            VALUES (?, ?, 'operator', 'approved', NULL, ?, ?)
            """,
            (phone, password_hash, operator_id, name),
        )
        user_id = cur.lastrowid
        conn.commit()
        user = _fetch_user_profile(conn, user_id)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return jsonify({"user": user}), 201
