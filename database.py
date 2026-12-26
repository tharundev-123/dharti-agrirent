import os
import sqlite3

DB_PATH = os.environ.get("DHARTI_DB_PATH", os.path.join(os.path.dirname(__file__), "dharti.db"))


def get_db():
    """Open a SQLite connection with foreign keys enabled and dict-like rows."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    """Create all tables if they do not already exist."""
    conn = get_db()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS farmers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            village TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS fields (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            farmer_id INTEGER NOT NULL,
            acres REAL NOT NULL,
            crop TEXT NOT NULL,
            location_note TEXT,
            FOREIGN KEY (farmer_id) REFERENCES farmers(id)
        );

        CREATE TABLE IF NOT EXISTS machines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            rate REAL NOT NULL,
            unit TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'idle'
                CHECK (status IN ('idle', 'busy', 'maintenance'))
        );

        CREATE TABLE IF NOT EXISTS operators (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            license_no TEXT,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            farmer_id INTEGER NOT NULL,
            field_id INTEGER NOT NULL,
            machine_id INTEGER NOT NULL,
            operator_id INTEGER,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
            FOREIGN KEY (farmer_id) REFERENCES farmers(id),
            FOREIGN KEY (field_id) REFERENCES fields(id),
            FOREIGN KEY (machine_id) REFERENCES machines(id),
            FOREIGN KEY (operator_id) REFERENCES operators(id)
        );

        CREATE TABLE IF NOT EXISTS job_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            booking_id INTEGER NOT NULL,
            machine_id INTEGER NOT NULL,
            operator_id INTEGER NOT NULL,
            work_date TEXT NOT NULL,
            hours_used REAL DEFAULT 0,
            acres_covered REAL DEFAULT 0,
            notes TEXT,
            FOREIGN KEY (booking_id) REFERENCES bookings(id),
            FOREIGN KEY (machine_id) REFERENCES machines(id),
            FOREIGN KEY (operator_id) REFERENCES operators(id)
        );

        CREATE TABLE IF NOT EXISTS bills (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            booking_id INTEGER NOT NULL,
            farmer_id INTEGER NOT NULL,
            bill_date TEXT NOT NULL,
            amount REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'unpaid'
                CHECK (status IN ('unpaid', 'partial', 'paid')),
            FOREIGN KEY (booking_id) REFERENCES bookings(id),
            FOREIGN KEY (farmer_id) REFERENCES farmers(id)
        );

        CREATE TABLE IF NOT EXISTS payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            bill_id INTEGER NOT NULL,
            payment_date TEXT NOT NULL,
            amount REAL NOT NULL,
            mode TEXT NOT NULL DEFAULT 'cash'
                CHECK (mode IN ('cash', 'upi', 'bank')),
            FOREIGN KEY (bill_id) REFERENCES bills(id)
        );

        CREATE TABLE IF NOT EXISTS diesel_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            machine_id INTEGER NOT NULL,
            log_date TEXT NOT NULL,
            litres REAL NOT NULL,
            cost REAL NOT NULL,
            notes TEXT,
            FOREIGN KEY (machine_id) REFERENCES machines(id)
        );

        CREATE TABLE IF NOT EXISTS tool_checkouts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            machine_id INTEGER NOT NULL,
            farmer_id INTEGER NOT NULL,
            checkout_date TEXT NOT NULL,
            return_date TEXT,
            daily_rate REAL NOT NULL DEFAULT 300,
            status TEXT NOT NULL DEFAULT 'out'
                CHECK (status IN ('out', 'returned')),
            FOREIGN KEY (machine_id) REFERENCES machines(id),
            FOREIGN KEY (farmer_id) REFERENCES farmers(id)
        );

        CREATE TABLE IF NOT EXISTS maintenance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            machine_id INTEGER NOT NULL,
            service_date TEXT NOT NULL,
            description TEXT NOT NULL,
            cost REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'done')),
            FOREIGN KEY (machine_id) REFERENCES machines(id)
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            phone TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL
                CHECK (role IN ('admin', 'operator', 'farmer')),
            status TEXT NOT NULL DEFAULT 'approved'
                CHECK (status IN ('pending', 'approved', 'rejected')),
            farmer_id INTEGER,
            operator_id INTEGER,
            display_name TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (farmer_id) REFERENCES farmers(id),
            FOREIGN KEY (operator_id) REFERENCES operators(id)
        );

        CREATE TABLE IF NOT EXISTS spare_parts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            machine_type TEXT,
            quantity INTEGER NOT NULL DEFAULT 0,
            min_stock INTEGER NOT NULL DEFAULT 2,
            unit_cost REAL NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS subsidy_claims (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            machine_id INTEGER,
            scheme TEXT NOT NULL,
            eligible_amount REAL NOT NULL,
            disbursed_amount REAL NOT NULL DEFAULT 0,
            stage TEXT NOT NULL DEFAULT 'Applied'
                CHECK (stage IN ('Applied', 'Verified', 'Disbursed')),
            bank_ref TEXT,
            notes TEXT,
            FOREIGN KEY (machine_id) REFERENCES machines(id)
        );

        CREATE TABLE IF NOT EXISTS tractor_emis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            machine_id INTEGER NOT NULL,
            lender TEXT NOT NULL,
            monthly_amount REAL NOT NULL,
            due_day INTEGER NOT NULL DEFAULT 5,
            total_months INTEGER NOT NULL DEFAULT 60,
            paid_months INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'closed')),
            FOREIGN KEY (machine_id) REFERENCES machines(id)
        );
        """
    )

    # Safe migrations for existing databases (never deletes data)
    def _ensure_column(table, col, col_def):
        cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
        if col not in cols:
            conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_def}")

    _ensure_column("users", "status", "TEXT NOT NULL DEFAULT 'approved'")
    _ensure_column("users", "display_name", "TEXT")
    _ensure_column("bookings", "queue_token", "INTEGER")
    _ensure_column("bookings", "priority_note", "TEXT")
    _ensure_column("bookings", "group_name", "TEXT")
    _ensure_column("bookings", "custom_rate", "REAL")
    _ensure_column("job_logs", "farmer_confirmed", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column("tool_checkouts", "due_date", "TEXT")
    _ensure_column("tool_checkouts", "deposit", "REAL NOT NULL DEFAULT 1000")
    _ensure_column("tool_checkouts", "condition_out", "TEXT")
    _ensure_column("tool_checkouts", "condition_in", "TEXT")
    _ensure_column("tool_checkouts", "damage_charge", "REAL NOT NULL DEFAULT 0")
    _ensure_column("tool_checkouts", "late_fee", "REAL NOT NULL DEFAULT 0")
    _ensure_column("tool_checkouts", "refund_amount", "REAL")

    conn.commit()
    conn.close()
