# Dharti Agri Rentals — Team Handoff (`HANDOFF.md`)

A simple Flask + SQLite + plain HTML/CSS/JS backend and owner dashboard for **Dharti Agri Rentals** (Indore region). No frameworks, paid services, or API keys are used.

---

## 1. How to Run

### Backend (Flask + SQLite — Port 5000)
1. Install Flask (if needed):
   ```powershell
   pip install flask
   ```
2. Create and seed the SQLite database (`dharti.db`):
   ```powershell
   python seed.py
   ```
3. Start Flask:
   ```powershell
   python app.py
   ```
   - API & simple dashboard: `http://127.0.0.1:5000/`
   - Dashboard API: `http://127.0.0.1:5000/api/dashboard?period=season`

### Frontend (Next.js — Port 3000)
Open a second terminal:
```powershell
cd frontend_ashish
npm install
npm run dev
```
- Open `http://127.0.0.1:3000/` in your browser.
- `frontend_ashish/next.config.ts` proxies `/api/*` and `/uploads/*` to Flask (`http://127.0.0.1:5000`).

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
│   ├── farmers.py          # `farmers_bp`: GET/POST /api/farmers (with fields)
│   ├── fleet.py            # `fleet_bp`: GET /api/machines & GET /api/operators
│   ├── bookings.py         # `bookings_bp`: GET/POST /api/bookings (409 conflict + travel time)
│   ├── jobs.py             # `jobs_bp`: POST /api/jobs/{id}/log & GET /uploads/<filename>
│   └── bills.py            # `bills_bp`: GET /api/bills, GET /api/bills/{id}, POST /api/payments
├── uploads/                # Uploaded job meter/work photos (created on upload, gitignored)
├── templates/
│   └── dashboard.html      # Plain HTML owner dashboard page
├── static/
│   ├── style.css           # Plain CSS styling for the dashboard
│   └── dashboard.js        # Calls `/api/dashboard?period=...` and renders the tables
├── .gitignore              # Ignores .env, *.db, __pycache__/, *.pyc, .venv/, venv/, uploads/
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
- SQLite schema is **unchanged** and foreign keys are enforced (`PRAGMA foreign_key_check` returns **0** errors).
- `seed.py` loads realistic Indore-area villages (`Rau`, `Sanwer`, `Depalpur`, `Mhow`, `Hatod`, `Kampel`), farmers, fields, fleet, operators, completed jobs, bills, part payments, diesel logs, tool checkouts, and maintenance records spread across `today`, `week`, and `season`.
- `GET /` serves the owner dashboard (`templates/dashboard.html`, `static/style.css`, `static/dashboard.js`) showing:
  - Total income, diesel cost, net profit, total dues, and busy / idle / maintenance counts
  - **Today / This Week / Season** filter buttons
  - Dues by village table
  - Busy vs idle vs maintenance machine lists
  - Per-machine income, diesel cost, and profit table
- `GET /api/dashboard?period=today|week|season` returns HTTP `200` with JSON data; invalid periods return HTTP `400`.
- All 5 route blueprints in `routes/` are registered in `app.py` and verified against a temporary seeded database:
  - `GET /api/farmers` lists farmers with nested `fields` (optional `?village=`).
  - `POST /api/farmers` creates a farmer + initial field in one transaction (`201`; `400` on missing/invalid data).
  - `GET /api/machines` lists machines (optional `?type=`, `?status=idle|busy|maintenance`).
  - `GET /api/operators` lists operators (optional `?active=1|0|true|false`).
  - `GET /api/bookings` lists bookings joined with farmer, field, machine, and operator details (optional `?status=`, `?machine_id=`, `?operator_id=`, `?farmer_id=`, `?date=YYYY-MM-DD`).
  - `POST /api/bookings` requires `operator_id` except for day-rate machines (`unit = 'day'`), and rejects overlapping machine/operator bookings including travel time buffer (default `30` min, overridable via `travel_minutes`) and maintenance machines with `409`.
  - `POST /api/jobs/<booking_id>/log` records `start_hour_meter`, `end_hour_meter`, `acres_covered`, and optional photo (`jpg`/`jpeg`/`png`/`webp` saved in `uploads/`), stores meter/photo details as JSON inside `job_logs.notes` (no table changes), marks the booking `completed`, and auto-generates an unpaid bill from `machines.rate` / `machines.unit` with **no GST**.
  - `GET /uploads/<filename>` safely serves uploaded photos from `uploads/` (blocks invalid extensions and path traversal).
  - `GET /api/bills` lists bills with `total_paid`, `balance_due`, and `gst: 0` (optional `?status=unpaid|partial|paid`, `?farmer_id=`, `?village=`).
  - `GET /api/bills/<bill_id>` returns full bill breakdown, machine rate, job log (unpacking JSON notes or seeded plain text), payments, `total_paid`, `balance_due`, and `gst: 0`.
  - `POST /api/payments` validates amount & mode (`cash` | `upi` | `bank`), blocks overpayments (`400`) and already-paid bills (`409`), and updates bill status `unpaid` → `partial` → `paid`.

---

## 5. What Is Left (For Teammates)

- **Booking management extras** (update, cancel bookings) in `routes/bookings.py`.
- **Operator screens** (view assigned jobs, log `job_logs`, diesel refills, and tool checkouts/returns).
- **Voice features** (if part of the hackathon demo).

---

## 6. API Endpoints

### Implemented
| Method & Path | Params / Body | Status Codes | Description |
| --- | --- | --- | --- |
| `GET /` | — | `200` | Renders the HTML owner dashboard page. |
| `GET /api/dashboard` | `?period=today\|week\|season` (default: `season`) | `200`, `400` | Returns summary totals, `machines`, `fleet_status`, `dues_by_village`, `operator_hourly_rate` (`150`, assumed), and `operator_pay` (total `job_logs.hours_used`, `zero_hour_jobs`, `pay`). |
| `POST /api/diesel` | JSON: `{ machine_id, booking_id?, log_date?, litres, cost, note? }` | `201`, `400`, `404` | Logs a diesel refill (`booking_id` + `note` stored as JSON in `diesel_logs.notes`; no schema change). Included in `/api/dashboard` diesel cost. |
| `GET /api/diesel` | `?machine_id=`, `?booking_id=` | `200`, `400` | Lists diesel refills with unpacked `booking_id` and `note`. |
| `GET /api/farmers` | `?village=` | `200` | Lists all farmers with nested `fields` arrays. |
| `POST /api/farmers` | JSON: `{ name, phone, village, field: { acres, crop, location_note? } }` | `201`, `400` | Creates a farmer and their first field in one transaction. |
| `GET /api/machines` | `?type=`, `?status=idle\|busy\|maintenance` | `200`, `400` | Lists machines with rates, units, and status. |
| `GET /api/operators` | `?active=1\|0\|true\|false` | `200`, `400` | Lists operators and active status. |
| `GET /api/bookings` | `?status=`, `?machine_id=`, `?operator_id=`, `?farmer_id=`, `?date=YYYY-MM-DD` | `200`, `400` | Lists bookings with farmer, field, machine, and operator details (`LEFT JOIN` for operator-less day-rate tool bookings). |
| `POST /api/bookings` | JSON: `{ farmer_id, field_id, machine_id, operator_id?, start_time, end_time, travel_minutes?, status? }` | `201`, `400`, `404`, `409` | Creates a booking (`confirmed` by default). **`operator_id` is required except for day-rate tools (`machines.unit == 'day'`).** Accepts local ISO timestamps (`YYYY-MM-DD HH:MM[:SS]` or `T`). Enforces a `30` min default travel buffer (override with `travel_minutes`). Returns `409` on machine/operator overlap or maintenance. |
| `POST /api/jobs/<booking_id>/log` | `multipart/form-data` or JSON: `start_hour_meter`, `end_hour_meter`, `acres_covered` (or `acres`), `days?`, `operator_id?`, `work_date?`, `notes?`, `photo?` | `201`, `400`, `404`, `409` | Logs completed job (extra meter/photo metadata stored as JSON in `job_logs.notes`; uploaded photo saved to `uploads/`), marks booking `completed`, and creates an unpaid bill using `machines.rate` & `machines.unit` (no GST). Note: `job_logs.operator_id` is `NOT NULL`, so pass `operator_id` when logging a day-rate booking that had none. |
| `GET /uploads/<filename>` | — | `200`, `400`, `404` | Serves uploaded job photos (`jpg`, `jpeg`, `png`, `webp`) directly from `uploads/`. |
| `GET /api/bills` | `?status=unpaid\|partial\|paid`, `?farmer_id=`, `?village=` | `200`, `400` | Lists bills with farmer/machine details, `total_paid`, `balance_due`, and `gst: 0`. |
| `GET /api/bills/<bill_id>` | — | `200`, `404` | Returns full bill details, farmer, field, machine rate, job log, payments list, `total_paid`, `balance_due`, and `gst: 0`. |
| `POST /api/payments` | JSON: `{ bill_id, amount, mode, payment_date? }` (`mode`: `cash` \| `upi` \| `bank`) | `201`, `400`, `404`, `409` | Records a payment, prevents overpayment, and updates `bills.status` (`unpaid` → `partial` → `paid`). |

### Notes on Data Storage (No Schema Changes)
- **Travel time:** Enforced in `routes/bookings.py` with `DEFAULT_TRAVEL_MINUTES = 30` (override per request with `travel_minutes`).
- **Hour meters & photo path:** Stored as a JSON string in `job_logs.notes` (`{"start_hour_meter": ..., "end_hour_meter": ..., "photo_path": ..., "note": ...}`). `GET /api/bills/<bill_id>` handles both this JSON format and legacy plain-text seeded notes.
- **Rates & GST:** All bill amounts are computed directly from `machines.rate` and `machines.unit` (`hour` → `hours_used * rate`, `acre` → `acres_covered * rate`, `day` → `days * rate`). `gst` is always `0`.
- **Diesel booking link:** Stored as JSON inside `diesel_logs.notes` (`{"booking_id": ..., "note": ...}`) with **no schema change**. `GET /api/diesel` handles both JSON and legacy plain-text seeded notes.
- **Operator pay (assumed rate):** `OPERATOR_HOURLY_RATE = 150` (Rs/hour) in `app.py`. Computed as `SUM(job_logs.hours_used) * OPERATOR_HOURLY_RATE` per operator. Acre/day jobs logged with `0` hours appear in `zero_hour_jobs` and show Rs 0 pay.
- **Harvester follow-up:** After logging a harvester job on `/operator`, a **Book straw reaper** button links to `/bookings?farmer=<id>&field=<id>&machine_type=straw_reaper` to pre-fill the form (never auto-books).
