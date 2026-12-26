# Dharti Agri Rentals — Base App, Database & Owner Dashboard

A simple Flask + SQLite + plain HTML/CSS/JS management backend for **Dharti Agri Rentals** (Indore region). No frameworks, paid services, or API keys required.

## Files

- `app.py` — Main Flask app. Registers the empty `bookings_bp` blueprint from `routes/bookings.py`, serves the owner dashboard at `/`, and exposes `GET /api/dashboard?period=today|week|season`.
- `routes/__init__.py` — Marks `routes/` as a Python package.
- `routes/bookings.py` — Empty blueprint placeholder for booking routes (to be added by teammate).
- `database.py` — SQLite connection helper (`get_db()` with foreign keys enabled) and `init_db()` schema creation.
- `seed.py` — Loads realistic sample data (Indore-area villages, farmers, fields, 8 tractors, 5 seed drills, 2 harvesters, 2 straw reapers, 3 small tools, 10 operators, completed jobs, bills, part payments, diesel logs, tool checkouts, and maintenance).
- `routes/diesel.py` — `diesel_bp`: `POST /api/diesel` and `GET /api/diesel` (stores `booking_id` + `note` as JSON inside `diesel_logs.notes`, no table change).
- `frontend_ashish/` — Next.js web app (proxies `/api/*` and `/uploads/*` to Flask on port `5000`).
- `templates/dashboard.html`, `static/style.css`, `static/dashboard.js` — Simple plain HTML/CSS/JS owner dashboard served directly by Flask at `/`.
- `.gitignore` — Ignores `.env`, `*.db`, `__pycache__/`, etc.

## Rental Rates (No GST)

- **Tractor (with rotavator):** Rs 1000 / hour
- **Seed drill:** Rs 900 / acre
- **Harvester:** Rs 2000 / acre
- **Straw reaper:** Rs 1000 / hour
- **Small tools:** Rs 300 / day

## How to Run

### 1. Start the Flask Backend (Port 5000)

```powershell
pip install flask
python seed.py    # creates & seeds dharti.db (run only when resetting sample data)
python app.py
```

- Flask API base: `http://127.0.0.1:5000`
- Simple Flask dashboard: `http://127.0.0.1:5000/`
- Dashboard API: `http://127.0.0.1:5000/api/dashboard?period=today|week|season`
- Diesel API: `POST /api/diesel`, `GET /api/diesel?machine_id=&booking_id=`

### 2. Start the Next.js Frontend (Port 3000)

Open a second terminal:

```powershell
cd frontend_ashish
npm install
npm run dev
```

Open `http://127.0.0.1:3000` in your browser. Next.js automatically proxies `/api/*` and `/uploads/*` to Flask on `http://127.0.0.1:5000` (configured in `frontend_ashish/next.config.ts`).

### Operator Hourly Pay Rate (Assumed)

Defined as a single constant in `app.py`:

```python
OPERATOR_HOURLY_RATE = 150  # Rs/hour (assumed rate)
```

Note: Acre- and day-billed jobs with `hours_used = 0` show Rs 0 pay on the dashboard and are flagged with a warning count.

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
