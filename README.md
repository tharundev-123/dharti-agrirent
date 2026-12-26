# Dharti Agri Rentals — Base App, Database & Owner Dashboard

A simple Flask + SQLite + plain HTML/CSS/JS management backend for **Dharti Agri Rentals** (Indore region). No frameworks, paid services, or API keys required.

## Files

- `app.py` — Main Flask app. Registers the empty `bookings_bp` blueprint from `routes/bookings.py`, serves the owner dashboard at `/`, and exposes `GET /api/dashboard?period=today|week|season`.
- `routes/__init__.py` — Marks `routes/` as a Python package.
- `routes/bookings.py` — Empty blueprint placeholder for booking routes (to be added by teammate).
- `database.py` — SQLite connection helper (`get_db()` with foreign keys enabled) and `init_db()` schema creation.
- `seed.py` — Loads realistic sample data (Indore-area villages, farmers, fields, 8 tractors, 5 seed drills, 2 harvesters, 2 straw reapers, 3 small tools, 10 operators, completed jobs, bills, part payments, diesel logs, tool checkouts, and maintenance).
- `templates/dashboard.html`, `static/style.css`, `static/dashboard.js` — Plain HTML/CSS/JS owner dashboard.
- `.gitignore` — Ignores `.env`, `*.db`, `__pycache__/`, etc.

## Rental Rates (No GST)

- **Tractor (with rotavator):** Rs 1000 / hour
- **Seed drill:** Rs 900 / acre
- **Harvester:** Rs 2000 / acre
- **Straw reaper:** Rs 1000 / hour
- **Small tools:** Rs 300 / day

## How to Run

1. Install Flask (if not already installed):
   ```powershell
   pip install flask
   ```
2. Create and seed the database (`dharti.db`):
   ```powershell
   python seed.py
   ```
3. Start the app:
   ```powershell
   python app.py
   ```
4. Open the dashboard in your browser:
   - Owner Dashboard: `http://127.0.0.1:5000/`
   - Dashboard API:
     - `http://127.0.0.1:5000/api/dashboard?period=today`
     - `http://127.0.0.1:5000/api/dashboard?period=week`
     - `http://127.0.0.1:5000/api/dashboard?period=season`

## Database Tables

All foreign keys are enforced via `PRAGMA foreign_keys = ON`.

| Table | Purpose |
| --- | --- |
| `farmers` | Farmer details (`name`, `phone`, `village`, `created_at`). |
| `fields` | Farm plots linked to a farmer (`acres`, `crop`, `location_note`). |
| `machines` | Fleet items (`name`, `type`, `rate`, `unit`, `status`: `idle` / `busy` / `maintenance`). |
| `operators` | Machine operators (`name`, `phone`, `license_no`, `active`). |
| `bookings` | Scheduled machine rentals linking farmer, field, machine, and operator (`start_time`, `end_time`, `status`). |
| `job_logs` | Actual work completed per booking (`work_date`, `hours_used`, `acres_covered`, `notes`). |
| `bills` | Amount billed per booking and farmer (`bill_date`, `amount`, `status`: `unpaid` / `partial` / `paid`). No GST. |
| `payments` | Payments recorded against a bill (`payment_date`, `amount`, `mode`: `cash` / `upi` / `bank`). |
| `diesel_logs` | Diesel refills and running cost per machine (`log_date`, `litres`, `cost`, `notes`). |
| `tool_checkouts` | Daily small-tool rentals (`machine_id`, `farmer_id`, `checkout_date`, `return_date`, `daily_rate`, `status`). |
| `maintenance` | Repair/service records per machine (`service_date`, `description`, `cost`, `status`). |
