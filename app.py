from datetime import date, timedelta
from flask import Flask, jsonify, render_template, request

from database import get_db, init_db
from routes.bills import bills_bp
from routes.bookings import bookings_bp
from routes.diesel import diesel_bp
from routes.farmers import farmers_bp
from routes.fleet import fleet_bp
from routes.jobs import jobs_bp

app = Flask(__name__)

# Assumed operator hourly pay rate (Rs/hour). Change this single value to update pay.
OPERATOR_HOURLY_RATE = 150

# Register route blueprints
app.register_blueprint(farmers_bp)
app.register_blueprint(fleet_bp)
app.register_blueprint(bookings_bp)
app.register_blueprint(jobs_bp)
app.register_blueprint(bills_bp)
app.register_blueprint(diesel_bp)

# Make sure tables exist when app starts
init_db()


def get_period_start(period):
    today = date.today()
    if period == "today":
        return today.isoformat()
    if period == "week":
        return (today - timedelta(days=6)).isoformat()
    return (today - timedelta(days=119)).isoformat()


@app.route("/")
def dashboard_page():
    return render_template("dashboard.html")


@app.route("/api/dashboard")
def api_dashboard():
    period = request.args.get("period", "season").lower()
    if period not in ("today", "week", "season"):
        return jsonify({"error": "Invalid period. Use today, week, or season."}), 400

    start_date = get_period_start(period)
    end_date = date.today().isoformat()

    conn = get_db()

    # 1. Income and diesel cost per machine for the selected period
    machine_rows = conn.execute(
        """
        SELECT
            m.id,
            m.name,
            m.type,
            m.rate,
            m.unit,
            m.status,
            COALESCE(inc.income, 0) AS income,
            COALESCE(d.diesel_cost, 0) AS diesel_cost
        FROM machines m
        LEFT JOIN (
            SELECT b.machine_id, SUM(bl.amount) AS income
            FROM bills bl
            JOIN bookings b ON b.id = bl.booking_id
            WHERE bl.bill_date BETWEEN ? AND ?
            GROUP BY b.machine_id
        ) inc ON inc.machine_id = m.id
        LEFT JOIN (
            SELECT machine_id, SUM(cost) AS diesel_cost
            FROM diesel_logs
            WHERE log_date BETWEEN ? AND ?
            GROUP BY machine_id
        ) d ON d.machine_id = m.id
        ORDER BY m.id
        """,
        (start_date, end_date, start_date, end_date),
    ).fetchall()

    machines = []
    fleet_status = {"busy": [], "idle": [], "maintenance": []}
    total_income = 0.0
    total_diesel = 0.0

    for row in machine_rows:
        income = round(row["income"], 2)
        diesel_cost = round(row["diesel_cost"], 2)
        total_income += income
        total_diesel += diesel_cost

        item = {
            "id": row["id"],
            "name": row["name"],
            "type": row["type"],
            "rate": row["rate"],
            "unit": row["unit"],
            "status": row["status"],
            "income": income,
            "diesel_cost": diesel_cost,
            "profit": round(income - diesel_cost, 2),
        }
        machines.append(item)
        fleet_status[row["status"]].append({"id": row["id"], "name": row["name"], "type": row["type"]})

    # 2. Dues by village (all bills up to end_date minus all payments made)
    village_rows = conn.execute(
        """
        SELECT
            f.village,
            ROUND(COALESCE(SUM(bl.amount), 0), 2) AS total_billed,
            ROUND(COALESCE(SUM(p.paid_amount), 0), 2) AS total_paid,
            ROUND(COALESCE(SUM(bl.amount), 0) - COALESCE(SUM(p.paid_amount), 0), 2) AS dues
        FROM farmers f
        JOIN bills bl ON bl.farmer_id = f.id
        LEFT JOIN (
            SELECT bill_id, SUM(amount) AS paid_amount
            FROM payments
            GROUP BY bill_id
        ) p ON p.bill_id = bl.id
        WHERE bl.bill_date <= ?
        GROUP BY f.village
        ORDER BY dues DESC, f.village ASC
        """,
        (end_date,),
    ).fetchall()

    dues_by_village = [dict(row) for row in village_rows]
    total_dues = round(sum(row["dues"] for row in dues_by_village), 2)

    # 3. Operator hours and pay (total job_logs.hours_used * OPERATOR_HOURLY_RATE)
    operator_rows = conn.execute(
        """
        SELECT
            o.id,
            o.name,
            o.phone,
            o.active,
            COALESCE(SUM(jl.hours_used), 0) AS total_hours,
            COUNT(jl.id) AS total_jobs,
            SUM(CASE WHEN jl.id IS NOT NULL AND COALESCE(jl.hours_used, 0) <= 0 THEN 1 ELSE 0 END) AS zero_hour_jobs
        FROM operators o
        LEFT JOIN job_logs jl
            ON jl.operator_id = o.id
            AND jl.work_date BETWEEN ? AND ?
        GROUP BY o.id
        ORDER BY total_hours DESC, o.id ASC
        """,
        (start_date, end_date),
    ).fetchall()

    operator_pay = []
    total_operator_pay = 0.0
    zero_hour_jobs_count = 0
    for row in operator_rows:
        hours = round(float(row["total_hours"] or 0), 2)
        pay = round(hours * OPERATOR_HOURLY_RATE, 2)
        zero_jobs = int(row["zero_hour_jobs"] or 0)
        total_operator_pay += pay
        zero_hour_jobs_count += zero_jobs
        operator_pay.append(
            {
                "id": row["id"],
                "name": row["name"],
                "phone": row["phone"],
                "active": row["active"],
                "total_hours": hours,
                "total_jobs": int(row["total_jobs"] or 0),
                "zero_hour_jobs": zero_jobs,
                "hourly_rate": OPERATOR_HOURLY_RATE,
                "pay": pay,
            }
        )

    conn.close()

    return jsonify(
        {
            "period": period,
            "start_date": start_date,
            "end_date": end_date,
            "operator_hourly_rate": OPERATOR_HOURLY_RATE,
            "summary": {
                "total_income": round(total_income, 2),
                "total_diesel_cost": round(total_diesel, 2),
                "net_profit": round(total_income - total_diesel, 2),
                "total_dues": total_dues,
                "total_operator_pay": round(total_operator_pay, 2),
                "zero_hour_jobs_count": zero_hour_jobs_count,
                "busy_count": len(fleet_status["busy"]),
                "idle_count": len(fleet_status["idle"]),
                "maintenance_count": len(fleet_status["maintenance"]),
            },
            "machines": machines,
            "fleet_status": fleet_status,
            "dues_by_village": dues_by_village,
            "operator_pay": operator_pay,
        }
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
