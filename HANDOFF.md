# Dharti Agri Rentals — Team Handoff (`HANDOFF.md`)

A simple Flask + SQLite + plain HTML/CSS/JS backend and owner dashboard for **Dharti Agri Rentals** (Indore region). No frameworks, paid services, or API keys are used.

---

## 1. How to Run

1. Make sure Python 3 and Flask are installed:
   ```powershell
   pip install flask
   ```
2. Create and seed the SQLite database (`dharti.db`):
   ```powershell
   python seed.py
   ```
3. Start the Flask app:
   ```powershell
   python app.py
   ```
4. Open in your browser:
   - Owner Dashboard: `http://127.0.0.1:5000/`
   - Dashboard API: `http://127.0.0.1:5000/api/dashboard?period=season`

*(Note: `app.py` automatically runs `init_db()` on startup, so tables are always created even if `dharti.db` is missing. Run `python seed.py` whenever you want to reset and reload sample data.)*

---

## 2. File Structure

```text
dharti-agrirent/
├── app.py                  # Flask app, blueprint registration, `/` & `/api/dashboard`
├── database.py             # SQLite helper `get_db()` (foreign keys ON) & `init_db()`
├── seed.py                 # Populates realistic Indore-area sample data
├── routes/
│   ├── __init__.py         # Package marker
│   └── bookings.py         # Empty `bookings_bp` blueprint placeholder for teammates
├── templates/
│   └── dashboard.html      # Plain HTML owner dashboard page
├── static/
│   ├── style.css           # Plain CSS styling for the dashboard
│   └── dashboard.js        # Calls `/api/dashboard?period=...` and renders the tables
├── .gitignore              # Ignores .env, *.db, __pycache__/, *.pyc, .venv/, venv/
├── README.md               # Quick overview and setup guide
└── HANDOFF.md              # This handoff document
```

---

## 3. Database Tables & Columns

Foreign keys are enabled on every connection via `PRAGMA foreign_keys = ON` in `get_db()`.
Database file defaults to `dharti.db` (overridable via `DHARTI_DB_PATH`).

| Table | Columns | Seeded Rows |
| --- | --- | --- |
| `farmers` | `id` (PK), `name`, `phone`, `village`, `created_at` | 10 |
| `fields` | `id` (PK), `farmer_id` (FK → `farmers.id`), `acres`, `crop`, `location_note` | 10 |
| `machines` | `id` (PK), `name`, `type`, `rate`, `unit`, `status` (`idle` \| `busy` \| `maintenance`) | 20 |
| `operators` | `id` (PK), `name`, `phone`, `license_no`, `active` | 10 |
| `bookings` | `id` (PK), `farmer_id` (FK), `field_id` (FK), `machine_id` (FK), `operator_id` (FK, nullable), `start_time`, `end_time`, `status` (`pending` \| `confirmed` \| `in_progress` \| `completed` \| `cancelled`) | 12 |
| `job_logs` | `id` (PK), `booking_id` (FK), `machine_id` (FK), `operator_id` (FK), `work_date`, `hours_used`, `acres_covered`, `notes` | 12 |
| `bills` | `id` (PK), `booking_id` (FK), `farmer_id` (FK), `bill_date`, `amount`, `status` (`unpaid` \| `partial` \| `paid`) | 12 |
| `payments` | `id` (PK), `bill_id` (FK → `bills.id`), `payment_date`, `amount`, `mode` (`cash` \| `upi` \| `bank`) | 11 |
| `diesel_logs` | `id` (PK), `machine_id` (FK → `machines.id`), `log_date`, `litres`, `cost`, `notes` | 12 |
| `tool_checkouts` | `id` (PK), `machine_id` (FK), `farmer_id` (FK), `checkout_date`, `return_date`, `daily_rate` (default `300`), `status` (`out` \| `returned`) | 2 |
| `maintenance` | `id` (PK), `machine_id` (FK → `machines.id`), `service_date`, `description`, `cost`, `status` (`open` \| `done`) | 3 |

### Rental Rates (No GST)
- **Tractor (with rotavator):** Rs 1000 / hour (8 seeded)
- **Seed drill:** Rs 900 / acre (5 seeded)
- **Harvester:** Rs 2000 / acre (2 seeded)
- **Straw reaper:** Rs 1000 / hour (2 seeded)
- **Small tools:** Rs 300 / day (3 seeded)

---

## 4. What Works (Verified)

- Flask app runs cleanly on `http://127.0.0.1:5000` with zero errors.
- SQLite schema created with foreign keys enforced (`PRAGMA foreign_key_check` returns **0** errors).
- `seed.py` loads realistic Indore-area villages (`Rau`, `Sanwer`, `Depalpur`, `Mhow`, `Hatod`, `Kampel`), farmers, fields, fleet, operators, completed jobs, bills, part payments, diesel logs, tool checkouts, and maintenance records spread across `today`, `week`, and `season`.
- `GET /` serves the owner dashboard (`templates/dashboard.html`, `static/style.css`, `static/dashboard.js`) showing:
  - Total income, diesel cost, net profit, total dues, and busy / idle / maintenance counts
  - **Today / This Week / Season** filter buttons
  - Dues by village table
  - Busy vs idle vs maintenance machine lists
  - Per-machine income, diesel cost, and profit table
- `GET /api/dashboard?period=today|week|season` returns HTTP `200` with JSON data; invalid periods return HTTP `400`.
- `routes/bookings.py` exports an empty `bookings_bp` blueprint already registered in `app.py`.

---

## 5. What Is Left (For Teammates)

- **Booking logic & routes** in `routes/bookings.py` (create/update/cancel bookings, check machine/operator availability).
- **Billing & payment logic** (generate bills from `job_logs` using machine rates with no GST, record payments, update bill status `unpaid` → `partial` → `paid`).
- **Operator screens** (view assigned jobs, log `job_logs`, diesel refills, and tool checkouts/returns).
- **Voice features** (if part of the hackathon demo).

---

## 6. API Endpoints

### Implemented
| Method & Path | Query Params | Description |
| --- | --- | --- |
| `GET /` | — | Renders the HTML owner dashboard page. |
| `GET /api/dashboard` | `period=today\|week\|season` (default: `season`) | Returns summary totals, `machines` (income, diesel_cost, profit, status per machine), `fleet_status` (`busy`, `idle`, `maintenance`), and `dues_by_village`. Returns `400` on invalid `period`. |

### Reserved Blueprint Placeholder
- `routes/bookings.py` defines `bookings_bp = Blueprint("bookings", __name__)` (registered in `app.py` with no URL prefix). Add booking routes directly on `@bookings_bp.route(...)`.
