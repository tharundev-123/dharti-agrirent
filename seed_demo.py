import sys
from datetime import date, timedelta
from database import get_db, init_db


def iso_day(days_ago):
    return (date.today() - timedelta(days=days_ago)).isoformat()


def seed(reset=False):
    if not reset:
        print("Refusing to run seed_demo.py without --reset (it wipes existing records).")
        print("Run: python seed_demo.py --reset")
        sys.exit(1)

    init_db()
    conn = get_db()
    cur = conn.cursor()

    # Clear existing sample data in foreign-key-safe order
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

    # 1. Farmers (Indore-area villages)
    farmers = [
        ("Ramesh Patidar", "9826011001", "Rau"),
        ("Suresh Chouhan", "9826011002", "Rau"),
        ("Mahesh Yadav", "9826011003", "Sanwer"),
        ("Dinesh Verma", "9826011004", "Sanwer"),
        ("Kamlesh Parmar", "9826011005", "Depalpur"),
        ("Rajesh Solanki", "9826011006", "Depalpur"),
        ("Govind Sharma", "9826011007", "Mhow"),
        ("Harish Patel", "9826011008", "Mhow"),
        ("Narayan Rajput", "9826011009", "Hatod"),
        ("Prakash Malviya", "9826011010", "Kampel"),
    ]
    cur.executemany(
        "INSERT INTO farmers (name, phone, village) VALUES (?, ?, ?)",
        farmers,
    )

    # 2. Fields (acres, crop)
    fields = [
        (1, 3.5, "Soybean", "Near Rau mandi road"),
        (2, 5.0, "Wheat", "Behind village temple"),
        (3, 4.0, "Soybean", "Sanwer canal side"),
        (4, 2.5, "Gram", "East plot"),
        (5, 6.0, "Wheat", "Depalpur highway"),
        (6, 4.5, "Soybean", "River bend"),
        (7, 3.0, "Potato", "Mhow farm belt"),
        (8, 5.5, "Wheat", "Old well field"),
        (9, 4.0, "Soybean", "Hatod north"),
        (10, 3.0, "Gram", "Kampel pond side"),
    ]
    cur.executemany(
        "INSERT INTO fields (farmer_id, acres, crop, location_note) VALUES (?, ?, ?, ?)",
        fields,
    )

    # 3. Machines: 8 tractors (with rotavator Rs 1000/hr), 5 seed drills (Rs 900/acre),
    #    2 harvesters (Rs 2000/acre), 2 straw reapers (Rs 1000/hr), 3 small tools (Rs 300/day)
    machines = [
        ("Tractor 01 - Mahindra 575", "tractor", 1000, "hour", "busy"),
        ("Tractor 02 - John Deere 5050", "tractor", 1000, "hour", "busy"),
        ("Tractor 03 - Swaraj 744", "tractor", 1000, "hour", "idle"),
        ("Tractor 04 - Sonalika DI 750", "tractor", 1000, "hour", "idle"),
        ("Tractor 05 - Massey 241", "tractor", 1000, "hour", "idle"),
        ("Tractor 06 - Farmtrac 60", "tractor", 1000, "hour", "maintenance"),
        ("Tractor 07 - Powertrac Euro 50", "tractor", 1000, "hour", "busy"),
        ("Tractor 08 - Eicher 485", "tractor", 1000, "hour", "idle"),
        ("Seed Drill 01", "seed_drill", 900, "acre", "busy"),
        ("Seed Drill 02", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 03", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 04", "seed_drill", 900, "acre", "idle"),
        ("Seed Drill 05", "seed_drill", 900, "acre", "idle"),
        ("Harvester 01 - Claas", "harvester", 2000, "acre", "busy"),
        ("Harvester 02 - Kartar", "harvester", 2000, "acre", "idle"),
        ("Straw Reaper 01", "straw_reaper", 1000, "hour", "idle"),
        ("Straw Reaper 02", "straw_reaper", 1000, "hour", "maintenance"),
        ("Power Sprayer 01", "small_tool", 300, "day", "busy"),
        ("Water Pump 01", "small_tool", 300, "day", "idle"),
        ("Brush Cutter 01", "small_tool", 300, "day", "idle"),
    ]
    cur.executemany(
        "INSERT INTO machines (name, type, rate, unit, status) VALUES (?, ?, ?, ?, ?)",
        machines,
    )

    # 4. Operators (10)
    operators = [
        ("Babu Lal", "9755001101", "MP09-2020-1001", 1),
        ("Raju Bhil", "9755001102", "MP09-2021-1002", 1),
        ("Santosh Koli", "9755001103", "MP09-2019-1003", 1),
        ("Mukesh Banjara", "9755001104", "MP09-2022-1004", 1),
        ("Vijay Thakur", "9755001105", "MP09-2020-1005", 1),
        ("Anil Lodhi", "9755001106", "MP09-2021-1006", 1),
        ("Pappu Saini", "9755001107", "MP09-2018-1007", 1),
        ("Deepak Jat", "9755001108", "MP09-2023-1008", 1),
        ("Sunil Rathore", "9755001109", "MP09-2022-1009", 1),
        ("Karan Verma", "9755001110", "MP09-2024-1010", 1),
    ]
    cur.executemany(
        "INSERT INTO operators (name, phone, license_no, active) VALUES (?, ?, ?, ?)",
        operators,
    )

    # 5. Completed bookings, job logs, bills & part/full payments
    #    Spread across today (0 days ago), this week (2-5 days ago), and season (20-65 days ago).
    #    Tuple: (farmer_id, field_id, machine_id, operator_id, days_ago, hours, acres, bill_amount, paid_amount, pay_mode, note)
    jobs = [
        # Today
        (1, 1, 1, 1, 0, 4.0, 0.0, 4000, 2000, "upi", "Rotavator ploughing - Rau"),
        (3, 3, 9, 2, 0, 0.0, 4.0, 3600, 3600, "cash", "Soybean sowing - Sanwer"),
        (5, 5, 14, 3, 0, 0.0, 5.0, 10000, 5000, "upi", "Wheat harvesting - Depalpur"),
        # This week (2-5 days ago)
        (2, 2, 2, 4, 2, 5.0, 0.0, 5000, 3000, "cash", "Rotavator field prep - Rau"),
        (4, 4, 10, 5, 3, 0.0, 2.5, 2250, 0, "cash", "Gram sowing - Sanwer"),
        (6, 6, 15, 6, 4, 0.0, 4.5, 9000, 9000, "bank", "Soybean harvesting - Depalpur"),
        (7, 7, 16, 7, 5, 3.0, 0.0, 3000, 1500, "upi", "Straw reaping - Mhow"),
        # Earlier this season (20-65 days ago)
        (8, 8, 3, 8, 22, 6.0, 0.0, 6000, 4000, "cash", "Deep ploughing - Mhow"),
        (9, 9, 11, 9, 30, 0.0, 4.0, 3600, 3600, "upi", "Seed drill sowing - Hatod"),
        (10, 10, 14, 10, 40, 0.0, 3.0, 6000, 2500, "cash", "Harvesting - Kampel"),
        (1, 1, 7, 1, 52, 4.5, 0.0, 4500, 4500, "bank", "Rotavator pass - Rau"),
        (5, 5, 16, 3, 65, 4.0, 0.0, 4000, 1000, "cash", "Straw reaping - Depalpur"),
    ]

    for farmer_id, field_id, machine_id, operator_id, days_ago, hours, acres, amount, paid, mode, note in jobs:
        d = iso_day(days_ago)
        cur.execute(
            """
            INSERT INTO bookings (farmer_id, field_id, machine_id, operator_id, start_time, end_time, status)
            VALUES (?, ?, ?, ?, ?, ?, 'completed')
            """,
            (farmer_id, field_id, machine_id, operator_id, f"{d} 07:00:00", f"{d} 12:00:00"),
        )
        booking_id = cur.lastrowid

        cur.execute(
            """
            INSERT INTO job_logs (booking_id, machine_id, operator_id, work_date, hours_used, acres_covered, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (booking_id, machine_id, operator_id, d, hours, acres, note),
        )

        if paid >= amount:
            bill_status = "paid"
        elif paid > 0:
            bill_status = "partial"
        else:
            bill_status = "unpaid"

        cur.execute(
            """
            INSERT INTO bills (booking_id, farmer_id, bill_date, amount, status)
            VALUES (?, ?, ?, ?, ?)
            """,
            (booking_id, farmer_id, d, amount, bill_status),
        )
        bill_id = cur.lastrowid

        if paid > 0:
            cur.execute(
                """
                INSERT INTO payments (bill_id, payment_date, amount, mode)
                VALUES (?, ?, ?, ?)
                """,
                (bill_id, d, paid, mode),
            )

    # 6. Diesel logs (running costs per machine)
    diesel_entries = [
        (1, iso_day(0), 14.0, 1330, "Morning refill"),
        (9, iso_day(0), 8.0, 760, "Seed drill tractor fuel"),
        (14, iso_day(0), 22.0, 2090, "Harvester field refill"),
        (2, iso_day(2), 16.0, 1520, "Full tank"),
        (10, iso_day(3), 7.5, 712.5, "Sowing run"),
        (15, iso_day(4), 19.0, 1805, "Harvesting run"),
        (16, iso_day(5), 11.0, 1045, "Straw reaper fuel"),
        (3, iso_day(22), 18.0, 1710, "Seasonal ploughing"),
        (11, iso_day(30), 10.0, 950, "Sowing run"),
        (14, iso_day(40), 15.0, 1425, "Harvesting run"),
        (7, iso_day(52), 12.0, 1140, "Rotavator pass"),
        (16, iso_day(65), 13.0, 1235, "Reaping run"),
    ]
    cur.executemany(
        "INSERT INTO diesel_logs (machine_id, log_date, litres, cost, notes) VALUES (?, ?, ?, ?, ?)",
        diesel_entries,
    )

    # 7. Small tool checkouts (Rs 300/day)
    checkouts = [
        (18, 2, iso_day(1), None, 300, "out"),
        (19, 4, iso_day(10), iso_day(8), 300, "returned"),
    ]
    cur.executemany(
        """
        INSERT INTO tool_checkouts (machine_id, farmer_id, checkout_date, return_date, daily_rate, status)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        checkouts,
    )

    # 8. Maintenance logs
    maint_entries = [
        (6, iso_day(1), "Clutch plate replacement", 4500, "open"),
        (17, iso_day(3), "Blade sharpening & belt change", 2200, "open"),
        (1, iso_day(25), "Engine oil service", 1800, "done"),
    ]
    cur.executemany(
        "INSERT INTO maintenance (machine_id, service_date, description, cost, status) VALUES (?, ?, ?, ?, ?)",
        maint_entries,
    )

    conn.commit()
    conn.close()
    print("Database seeded successfully.")


if __name__ == "__main__":
    seed(reset="--reset" in sys.argv)
