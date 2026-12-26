import getpass
import sys
from werkzeug.security import generate_password_hash

from database import get_db, init_db


def _prompt_password():
    password = getpass.getpass("Admin password (min 6 chars): ")
    confirm = getpass.getpass("Confirm admin password: ")
    if len(password) < 6:
        print("Error: password must be at least 6 characters.")
        sys.exit(1)
    if password != confirm:
        print("Error: passwords do not match.")
        sys.exit(1)
    return password


def main():
    init_db()
    phone_raw = input("Admin phone number (10 digits): ").strip()
    digits = "".join(ch for ch in phone_raw if ch.isdigit())
    phone = digits[-10:] if len(digits) >= 10 else phone_raw
    if not phone:
        print("Error: phone number is required.")
        sys.exit(1)

    conn = get_db()
    try:
        existing = conn.execute(
            "SELECT id, role, status FROM users WHERE phone = ?",
            (phone,),
        ).fetchone()

        if existing:
            if existing["role"] == "admin" and existing["status"] == "pending":
                answer = input(
                    f"Phone {phone} belongs to a pending admin account. "
                    "Approve it and set a new password? (y/N): "
                ).strip().lower()
                if answer not in ("y", "yes"):
                    print("Cancelled. No changes made.")
                    sys.exit(0)
                password = _prompt_password()
                conn.execute(
                    "UPDATE users SET status = 'approved', password_hash = ? WHERE id = ?",
                    (generate_password_hash(password), existing["id"]),
                )
                conn.commit()
                print(f"Pending admin account {phone} approved and password updated.")
                return

            print(
                f"Error: phone '{phone}' already belongs to a "
                f"{existing['status']} {existing['role']} account. No changes made."
            )
            sys.exit(1)

        password = _prompt_password()
        conn.execute(
            """
            INSERT INTO users (phone, password_hash, role, status, farmer_id, operator_id, display_name)
            VALUES (?, ?, 'admin', 'approved', NULL, NULL, 'Admin')
            """,
            (phone, generate_password_hash(password)),
        )
        conn.commit()
        print(f"Admin account created successfully for phone {phone}.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
