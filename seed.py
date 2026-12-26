import sys
from database import get_db, init_db


def seed(reset=False):
    """Initialize a clean database with only machines and Operator 1..10."""
    init_db()
    conn = get_db()
    cur = conn.cursor()

    # Refuse to wipe existing data unless --reset is explicitly passed
    farmer_count = cur.execute("SELECT COUNT(*) FROM farmers").fetchone()[0]
    booking_count = cur.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
    if (farmer_count > 0 or booking_count > 0) and not reset:
        conn.close()
        print(
            f"Refusing to run seed.py: database already has {farmer_count} farmer(s) "
            f"and {booking_count} booking(s)."
        )
        print("To wipe and reset to a clean installation, run: python seed.py --reset")
        sys.exit(1)

    # Clear tables in foreign-key-safe order
    tables = [
        "payments",
        "bills",
        "job_logs",
        "bookings",
        "tool_checkouts",
        "maintenance",
        "diesel_logs",
        "fields",
        "farmers",
        "operators",
        "machines",
    ]
    for table in tables:
        cur.execute(f"DELETE FROM {table}")
        cur.execute("DELETE FROM sqlite_sequence WHERE name = ?", (table,))

    # Setup data: machines with official rates (all starting idle)
    # 8 tractors (rotavator Rs 1000/hr), 5 seed drills (Rs 900/acre),
    # 2 harvesters (Rs 2000/acre), 2 straw reapers (Rs 1000/hr), 3 small tools (Rs 300/day)
    machines = [
        ("Tractor 01 - Mahindra 575", "tractor", 1000, "hour", "idle"),
        ("Tractor 02 - John Deere 5050", "tractor", 1000, "hour", "idle"),
        ("Tractor 03 - Swaraj 744", "tractor", 1000, "hour", "idle"),
        ("Tractor 04 - Sonalika DI 750", "tractor", 1000, "hour", "idle"),
        ("Tractor 05 - Massey 241", "tractor", 1000, "hour", "idle"),
        ("Tractor 06 - Farmtrac 60", "tractor", 1000, "hour", "idle"),
        ("Tractor 07 - Powertrac Euro 50", "tractor", 1000, "hour", "idle"),
        ("Tractor 08 - Eicher 485", "tractor", 1000, "hour", "idle"),
        ("Seed Drill 01", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 02", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 03", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 04", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 05", "seed_drill", 900, "acre", "idle"),
        ("Harvester 01 - Claas", "harvester", 2000, "acre", "idle"),
        ("Harvester 02 - Kartar", "harvester", 2000, "acre", "idle"),
        ("Straw Reaper 01", "straw_reaper", 1000, "hour", "idle"),
        ("Straw Reaper 02", "straw_reaper", 1000, "hour", "idle"),
        ("Power Sprayer 01", "small_tool", 300, "day", "idle"),
        ("Water Pump 01", "small_tool", 300, "day", "idle"),
        ("Brush Cutter 01", "small_tool", 300, "day", "idle"),
    ]
    cur.executemany(
        "INSERT INTO machines (name, type, rate, unit, status) VALUES (?, ?, ?, ?, ?)",
        machines,
    )

    # Setup data: 10 operators named Operator 1 to Operator 10
    operators = [(f"Operator {i}", "", None, 1) for i in range(1, 11)]
    cur.executemany(
        "INSERT INTO operators (name, phone, license_no, active) VALUES (?, ?, ?, ?)",
        operators,
    )

    conn.commit()
    conn.close()
    print("Clean database ready: 20 idle machines and 10 operators (Operator 1 to Operator 10).")


if __name__ == "__main__":
    seed(reset="--reset" in sys.argv)
