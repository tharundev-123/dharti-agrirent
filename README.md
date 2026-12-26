# Dharti Agri Rentals

A web platform that replaces phone calls and paper notebooks for a farm machine rental business near Indore.

---

## 1. The Problem

Small farmers near Indore hire tractors, seed drills, harvesters, and small tools for soybean and wheat farming.

Today, the business runs on phone calls, missed calls, WhatsApp voice notes, and a paper *khata* (credit book).

- Booking requests get forgotten during peak sowing days.
- The same machine can be promised to two farmers at once.
- Farmers and operators argue over hours worked or field size.
- The owner cannot clearly see income, diesel cost, idle machines, or village dues.

---

## 2. Our Solution & Main Features

Dharti Agri Rentals puts farmers, machines, bookings, job logs, diesel fills, bills, payments, and owner reports in one simple app connected to a live SQLite database.

**Features that work today (connected to Flask + SQLite):**

- **Farmers & Fields (`/farmers`):** Save a farmer once with their village and field size in acres. Returning farmers do not repeat details.
- **Voice or Typed Booking Helper (`/bookings`):** Speak or type a request in Hindi or English to pre-fill the booking form. You always review and confirm before saving. *(Rule-based text parser — not AI.)*
- **Conflict-Free Bookings (`/bookings`):** Checks both machine and operator schedules with a default 30-minute travel buffer between jobs. Blocks double-bookings and machines under maintenance.
- **Operator Job Log, Photo & Straw Reaper Follow-Up (`/operator`):** Record start/end hour meter readings or acres covered, upload a field/meter photo, and tick "Farmer confirms." Automatically creates an unpaid bill with **0% GST**. After logging a harvester job, a **Book straw reaper** button pre-fills the booking form (never auto-books).
- **Diesel Logging (`/operator` & `/api/diesel`):** Record diesel refills (litres, cost, date, note) linked to a machine and optional booking. Stored in `diesel_logs.notes` JSON with no table change. Immediately included in dashboard running costs.
- **Billing & Partial Payments (`/billing`):** View each bill, record cash, UPI, or bank payments, block overpayments, and update status from `unpaid` → `partial` → `paid`.
- **Owner Dashboard (`/dashboard` and Flask `/`):** View **Today**, **This Week**, or **Season** income, diesel cost, net profit, busy vs idle vs maintenance machines, dues by village, and **Operator Hours & Pay** (`OPERATOR_HOURLY_RATE = 150` Rs/hr, clearly labelled as an assumed rate).

**Rental rates (no GST):**

- Tractor + Rotavator: Rs 1,000 / hour
- Seed Drill: Rs 900 / acre
- Combine Harvester: Rs 2,000 / acre
- Straw Reaper: Rs 1,000 / hour
- Small Tools: Rs 300 / day

---

## 3. How It Works

```text
Voice / Typed Request  (Hindi or English, rule-based pre-fill)
        │
        ▼
    Booking            (checks machine, operator & 30-min travel buffer)
        │
        ▼
    Job Log & Diesel   (hour meter / acres + photo + farmer confirm + diesel fill)
        │
        ▼
     Bill              (auto-created from machine rate, 0% GST)
        │
        ▼
    Payment            (cash / UPI / bank, partial or full)
        │
        ▼
   Dashboard           (Today / Week / Season: profit, fleet, village dues & operator pay)
```

---

## 4. Tech Stack

- **Backend:** Python 3, Flask, SQLite (no paid APIs or API keys)
- **Frontend:** Next.js 15, React, TypeScript, Tailwind CSS (in `frontend_ashish/`)
- **Voice Input:** Browser Web Speech API + rule-based parser (`frontend_ashish/src/lib/voiceParser.ts`)
- **Simple Backup Dashboard:** Plain HTML, CSS, and JavaScript served directly by Flask at `/`

---

## 5. Setup & Run Steps

You need **Python 3** and **Node.js (npm)** installed. Run the backend and frontend in **two separate terminals**.

> **Clean Start vs Demo Data:**
> - `python seed.py` prepares a **clean new installation** (20 idle machines + `Operator 1` to `Operator 10`, with 0 farmers/bookings/bills). It refuses to run if farmers or bookings already exist unless you pass `--reset`.
> - `python seed_demo.py --reset` wipes existing records and loads **sample Indore demo data**. Do not run it over records you want to keep.

### Windows (PowerShell)

**Terminal 1 — Backend (Flask, port 5000):**

```powershell
pip install flask
python seed.py    # Clean start: machines + Operator 1..10 (use --reset to wipe)
python app.py
```

**Terminal 2 — Frontend (Next.js, port 3000):**

```powershell
cd frontend_ashish
npm install
npm run dev
```

### Mac (Terminal)

**Terminal 1 — Backend (Flask, port 5000):**

```bash
pip3 install flask
python3 seed.py   # Clean start: machines + Operator 1..10 (use --reset to wipe)
python3 app.py
```

**Terminal 2 — Frontend (Next.js, port 3000):**

```bash
cd frontend_ashish
npm install
npm run dev
```

### URLs to Open

- **Main App (Next.js):** `http://127.0.0.1:3000`
- **Owner Dashboard (Next.js):** `http://127.0.0.1:3000/dashboard`
- **Simple Dashboard (Flask):** `http://127.0.0.1:5000/`
- **Dashboard JSON API:** `http://127.0.0.1:5000/api/dashboard?period=season`

Next.js automatically forwards `/api/*` and `/uploads/*` requests to Flask on port `5000`.

---

## 6. 3-Minute Demo Walkthrough

1. **Owner Dashboard (30 sec):** Open `/dashboard`. Switch between **Today**, **This Week**, and **Season** to show income, diesel cost, busy vs idle machines, dues by village, and operator hours & pay (`Rs 150/hr`, assumed rate).
2. **Add a Farmer (20 sec):** Open `/farmers`. Add a new farmer with a village and field size in acres. Show that it stays after refreshing the page.
3. **Voice or Typed Booking (45 sec):** Open `/bookings`. In the Voice Booking panel, click the mic (Chrome) or type one of these sample requests:
   - **Hindi:** `कल 4 एकड़ सीड ड्रिल चाहिए`
   - **Hindi (bigha — asks you to confirm acres):** `कल 5 बीघा रोटावेटर चाहिए`
   - **English:** `Tomorrow 3 acres seed drill`
   - **English:** `Today 2 hours rotavator`
   Show how the form pre-fills without saving automatically. Pick the farmer, field, machine, and operator, then confirm the booking.
4. **Conflict Check (20 sec):** Try booking the same machine at the same time (or within 30 minutes). Show the conflict error (`409`).
5. **Operator Job Log, Diesel & Auto-Bill (30 sec):** Open `/operator`. Select the booking, optionally log a diesel refill, enter hour meter readings or acres, attach a photo (optional), tick "Farmer confirms," and submit. An unpaid bill with **0% GST** is created. (For harvester jobs, click **Book straw reaper** to pre-fill a follow-up booking.)
6. **Partial Payment (15 sec):** Open `/billing`. Open the new bill, record a partial cash/UPI payment, and show the status update to `partial` and the updated balance due.

---

## 7. Project Folder Structure

```text
dharti-agrirent/
├── app.py                   # Flask entry point, registers routes, serves / & /api/dashboard
├── database.py              # SQLite helper (get_db, init_db) with foreign keys enabled
├── seed.py                  # Clean setup: 20 idle machines + Operator 1..10 (requires --reset if data exists)
├── seed_demo.py             # Optional sample data loader (requires --reset; wipes existing records)
├── routes/
│   ├── farmers.py           # GET/POST /api/farmers
│   ├── fleet.py             # GET /api/machines, GET /api/operators
│   ├── bookings.py          # GET/POST /api/bookings (conflict + travel buffer checks)
│   ├── jobs.py              # POST /api/jobs/<booking_id>/log, GET /uploads/<filename>
│   ├── bills.py             # GET /api/bills, GET /api/bills/<id>, POST /api/payments
│   └── diesel.py            # POST/GET /api/diesel (booking_id + note stored in notes JSON)
├── templates/dashboard.html # Plain HTML dashboard served by Flask at /
├── static/                  # Plain CSS and JS for Flask dashboard
├── uploads/                 # Uploaded job photos (created automatically, gitignored)
├── frontend_ashish/         # Next.js web app (port 3000)
│   └── src/
│       ├── app/             # Live pages: dashboard, farmers, bookings, operator, billing
│       ├── components/      # AppShell, VoiceBookingPanel, badges, shared layout
│       └── lib/             # Typed API client (api.ts) and rule-based voiceParser.ts
├── README.md                # This file
└── HANDOFF.md               # Detailed technical handoff notes
```

---

## 8. API Table

| Method & Endpoint | What It Does |
| --- | --- |
| `GET /` | Serves the simple Flask HTML owner dashboard. |
| `GET /api/dashboard?period=today\|week\|season` | Returns income, diesel cost, profit per machine, busy/idle/maintenance counts, dues by village, and `operator_pay` (`OPERATOR_HOURLY_RATE = 150`, assumed). |
| `GET /api/farmers?village=` | Lists all farmers with their saved fields. |
| `POST /api/farmers` | Creates a farmer and their first field in one transaction. |
| `GET /api/machines?type=&status=` | Lists machines with rates, units, and status. |
| `GET /api/operators?active=` | Lists operators and active status. |
| `GET /api/bookings` | Lists bookings (filters: `status`, `machine_id`, `operator_id`, `farmer_id`, `date`). |
| `POST /api/bookings` | Creates a booking. Blocks overlaps within 30 min travel buffer (`409`). |
| `POST /api/jobs/<booking_id>/log` | Logs meter readings/acres + optional photo, marks booking `completed`, creates an unpaid bill (0% GST). |
| `GET /uploads/<filename>` | Serves an uploaded job photo safely from `uploads/`. |
| `GET /api/bills` | Lists bills with `total_paid`, `balance_due`, and `gst: 0`. |
| `GET /api/bills/<bill_id>` | Returns full bill details, job log, and payment history. |
| `POST /api/payments` | Records a `cash`, `upi`, or `bank` payment and updates bill status. |
| `POST /api/diesel` | Logs a diesel refill (`machine_id`, optional `booking_id`, `litres`, `cost`, `log_date`, `note`). |
| `GET /api/diesel?machine_id=&booking_id=` | Lists diesel refills with unpacked `booking_id` and `note`. |

---

## 9. Common Errors & Fixes

- **"Cannot reach the Flask server" in the browser:** Make sure Terminal 1 is running `python app.py` (or `python3 app.py`) on port `5000`.
- **`ModuleNotFoundError: No module named 'flask'`:** Run `pip install flask` (Windows) or `pip3 install flask` (Mac) using the same Python you use to run `app.py`.
- **Voice mic button does not work:** Use **Google Chrome** on desktop. If a browser blocks the mic, type the sentence in the text box right below it.
- **Port 5000 or 3000 already in use:** Stop the old terminal with `Ctrl+C`, then start the server again.
- **`409 Conflict` when booking:** Another booking overlaps that machine or operator, including the 30-minute travel buffer. Pick a different time, machine, or operator.
- **Want sample demo data on a fresh database?** Run `python seed_demo.py --reset` (warning: wipes existing rows).

---

## 10. Limitations & Future Work

**Honest current limitations:**

- **Voice parsing is rule-based, not AI.** Unusual sentences may miss a field and need manual selection.
- **Microphone input works best in Chrome.** Other browsers may not support Web Speech API.
- **No real backend login or authentication yet.** Login/register links are hidden until `feature/auth` is added.
- **No real SMS or WhatsApp sending.** Hindi confirmation messages are generated as preview text you can copy.
- **No missed-call or WhatsApp webhook.** Requests are entered on the website or via the browser voice/text panel.
- **Operator pay uses an assumed rate (`OPERATOR_HOURLY_RATE = 150` Rs/hr in `app.py`).** Acre- and day-billed jobs logged with `0` hours show Rs 0 pay and are flagged with a warning count on the dashboard.
- Small tool deposits/late fees, maintenance schedules, and offline sync are currently browser-only demo screens — not yet wired to SQLite.

**Future work:**

- Add real role-based login (admin, operator, farmer) with Flask sessions.
- Connect small tool checkouts (`₹1,000` deposit, damage/late fees) and maintenance/spare parts to Flask APIs.
- Add SMS/WhatsApp reminders and offline-first sync.

---

## 11. Team

- **Tharun** — Lead, database, integration
- **Saim** — Backend
- **Ashish** — Frontend
- **Amaan** — Voice, presentation
