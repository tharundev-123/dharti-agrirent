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
        """
    )
    conn.commit()
    conn.close()
