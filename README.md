# Dharti Agri Rentals

A full-stack web platform that replaces phone calls and paper *khatas* (credit books) for a farm machinery rental business near Indore.

Built with **Python Flask**, **SQLite**, and **Next.js** — no paid APIs, no API keys, and **0% GST** on agricultural machinery hire.

---

## Table of Contents

1. [The Problem](#1-the-problem)
2. [Our Solution & Rental Rates](#2-our-solution--rental-rates)
3. [How It Works](#3-how-it-works)
4. [Roles & Features](#4-roles--features)
5. [Tech Stack](#5-tech-stack)
6. [Setup & Run Steps](#6-setup--run-steps)
7. [3-Minute Demo Walkthrough](#7-3-minute-demo-walkthrough)
8. [Project Folder Structure](#8-project-folder-structure)
9. [Database Tables (15 Tables)](#9-database-tables-15-tables)
10. [API Reference](#10-api-reference)
11. [Common Errors & Fixes](#11-common-errors--fixes)
12. [Honest Limitations & Future Work](#12-honest-limitations--future-work)
13. [Team](#13-team)

---

## 1. The Problem

Small farmers near Indore hire tractors, seed drills, combine harvesters, straw reapers, and small tools for soybean and wheat farming.

Without a single system:
- Booking requests from phone calls and voice notes get forgotten during peak sowing days.
- The same machine can be promised to two farmers at once.
- Farmers and operators disagree over hours worked, field size (*bigha* vs acres), and diesel cost.
- The owner cannot clearly see profit per machine, idle equipment, overdue tools, or village dues.

---

## 2. Our Solution & Rental Rates

Dharti Agri Rentals connects **Farmers**, **Operators**, and the **Owner (Admin)** on one live SQLite-backed platform in **English and Hindi (`EN` / `हिन्दी`)**.

| Machine / Tool | Rate (No GST) | Default Clean-Start Fleet |
| --- | --- | --- |
| **Tractor + Rotavator** | ₹1,000 / hour | 8 tractors |
| **Seed Drill** | ₹900 / acre | 5 seed drills |
| **Combine Harvester** | ₹2,000 / acre | 2 harvesters |
| **Straw Reaper** | ₹1,000 / hour | 2 straw reapers |
| **Small Tools** (Sprayer, Pump, Brush Cutter) | ₹300 / day | 3 tools |

> All agricultural machine hire carries **0% GST**.

---

## 3. How It Works

```text
Voice / Typed Request  (Hindi, Hinglish, or English — rule-based pre-fill)
        │
        ▼
    Booking            (30-min travel buffer, 409 conflict block, auto-assign operator)
        │
        ▼
  Job Log & Diesel     (required start/end hour meter + photo + diesel fill)
        │
        ▼
      Bill             (auto-generated from machine rate or custom group rate, 0% GST)
        │
        ▼
    Payment            (Cash / UPI / Bank, partial or full, Pay after mandi)
        │
        ▼
   Dashboard           (Today / Week / Season: profit, dues, operator pay, CSV export)
```

After a **harvester** job is logged, a **"Book straw reaper"** button pre-fills a follow-up booking (never auto-books).

---

## 4. Roles & Features

Authentication uses **Flask cookie sessions** (`HttpOnly`, `SameSite=Lax`), **`werkzeug.security`** password hashing, and a **`SECRET_KEY`** loaded from `.env`. Every API route enforces roles (`401` when logged out, `403` when unauthorized).

| Role | Access |
| --- | --- |
| **Admin** | Full access. Created via `create_admin.py` (first admin is approved immediately; later Admin signups wait for approval). |
| **Operator** | Assigned jobs only, required hour meter job logs, photo upload, diesel refills, completed jobs history. New Operator signups wait for Admin approval. |
| **Farmer** | Instant registration (creates farmer + first field). Simplified 4-step booking (`Field → Machine → Schedule → Confirm`), add extra fields, voice booking, read-only bills. |

### Key Screens (Visible in Frontend)

- **Login & Register (`/login`, `/register`):** Role selector (**Farmer / Operator / Admin**), phone and password. Pending Admin/Operator accounts see `"Waiting for admin approval"`. Wrong-role login shows a clear error.
- **Owner Dashboard (`/dashboard` — Admin):**
  - **Today / This Week / Season** filter buttons & **Export CSV** download.
  - Summary KPIs, income vs diesel chart & table per machine, busy/idle/maintenance status, and dues by village.
  - **Operator Hours & Pay** (`OPERATOR_HOURLY_RATE = 150` ₹/hr, clearly labelled as an **assumed rate**; lists only linked/active operators or those with logged jobs).
  - **Account Approvals:** Approve (with operator record linking) or Reject pending Admin/Operator signups.
- **Farmers (`/farmers` — Admin):** View farmers & saved fields; add a farmer with their first field in acres.
- **Bookings (`/bookings` — Admin & Farmer):**
  - **Quick Voice / Text Input** (Hindi, Hinglish & English rule-based parser — extracts machine incl. plurals, acres/hours/days, dates incl. `"31st December 2026"`, times incl. `"12:00 p.m."`, and crops). If spoken acreage doesn't match a saved field, it jumps to the Field step and pre-fills **"+ Add New Field"** without auto-saving.
  - **Admin:** Full 6-step wizard (`Farmer → Field → Machine → Operator → Schedule → Confirm`), picking only real added operators.
  - **Farmer:** Simplified 4-step wizard (`Field → Machine → Schedule → Confirm`); server auto-assigns the first free active operator.
  - **Conflict protection:** Blocks double-bookings within the 30-minute travel buffer (`409`).
- **Operator Job Log (`/operator` — Admin & Operator):**
  - **Required** Start & End Hour Meter readings (`end > start`) for **every** job with an operator (including acre and day jobs; acre billing stays unchanged).
  - Field/meter photo upload (`uploads/`), mandatory `"Farmer confirms"` checkbox saved to SQLite (`job_logs.farmer_confirmed`).
  - **Log Diesel Fill** form linked to machine & booking.
  - Confirmation message on submit (does not bounce operators to `/billing`), **Book straw reaper** button after harvester jobs, and **Completed Jobs History** table.
- **Small Tools Store (`/small-tools` — Admin):** Check out idle small tools with `₹1,000` deposit, log returns with condition, damage charge, automatic late fee (`₹300/day`), and refund calculation.
- **Maintenance & Spare Parts (`/maintenance` — Admin):** Log breakdown/service tickets (shows **waiting farmers** affected by upcoming bookings), mark tickets done, and add/restock (`+1`) spare parts.
- **Billing & Payments (`/billing` — Admin & Farmer):** View bills (`0% GST`). Admin records **Cash / UPI / Bank** partial or full payments (blocks overpayment) or keeps unpaid (**Pay after mandi**). Farmers view their own bills read-only.
- **Subsidies & EMIs (`/analytics` — Admin):** Track **40% harvester subsidy claims**, **tractor loan EMIs** (record monthly installments), and **Export CSV**.

---

## 5. Tech Stack

- **Backend:** Python 3, Flask, modular blueprints (`routes/`), `werkzeug.security`
- **Database:** SQLite (`PRAGMA foreign_keys = ON`) — 15 tables
- **Frontend:** Next.js 15, React, TypeScript, Tailwind CSS (in `frontend_ashish/`)
- **Voice Input:** Browser Web Speech API + rule-based parser (`frontend_ashish/src/lib/voiceParser.ts`)
- **Backup Simple Dashboard:** Plain HTML/CSS/JS served by Flask at `/`

---

## 6. Setup & Run Steps

You need **Python 3** and **Node.js (npm)**. Run backend and frontend in **two separate terminals**.

### Step 1 — Environment Secret (`.env`)

Copy `.env.example` to `.env` and set a random `SECRET_KEY` (never commit `.env`):

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
python -c "import secrets; print('SECRET_KEY=' + secrets.token_hex(32))"
```

Paste the generated `SECRET_KEY=...` line into `.env`.

### Step 2 — Database & First Admin Account

> **Clean Start vs Demo Data:**
> - `python seed.py` sets up a **clean installation** (20 idle machines + `Operator 1`..`Operator 10`, with 0 farmers/bookings/bills). It refuses to run if farmers or bookings exist unless you pass `--reset`.
> - `python seed_demo.py --reset` wipes all existing records and loads sample Indore demo data. **Do not run it over records you want to keep.**

#### Windows (PowerShell)

**Terminal 1 — Backend (Flask, port 5000):**
```powershell
pip install flask
python seed.py         # Clean start (use --reset only if wiping)
python create_admin.py # Prompts for phone & hidden password (creates approved Admin)
python app.py
```

**Terminal 2 — Frontend (Next.js, port 3000):**
```powershell
cd frontend_ashish
npm install
npm run dev
```

#### Mac (Terminal)

**Terminal 1 — Backend (Flask, port 5000):**
```bash
pip3 install flask
python3 seed.py         # Clean start (use --reset only if wiping)
python3 create_admin.py # Prompts for phone & hidden password (creates approved Admin)
python3 app.py
```

**Terminal 2 — Frontend (Next.js, port 3000):**
```bash
cd frontend_ashish
npm install
npm run dev
```

### URLs

- **Main App (Next.js):** `http://localhost:3000`
- **Login / Register:** `http://localhost:3000/login` • `http://localhost:3000/register`
- **Owner Dashboard:** `http://localhost:3000/dashboard`
- **Backend Flask Server:** `http://127.0.0.1:5000`

Next.js automatically proxies `/api/*` and `/uploads/*` to Flask on port `5000`.

> **Tip:** Browser tabs share the same login cookie on `localhost:3000`. Use an **Incognito window** when testing **Admin**, **Operator**, and **Farmer** side by side.

---

## 7. 3-Minute Demo Walkthrough

1. **Register & Approve (30 sec):** Register a **Farmer** (active right away) and an **Operator** (shows `"Waiting for admin approval"`). Log in as **Admin**, open `/dashboard`, and **Approve** the operator (linking them to an operator record).
2. **Voice Booking as Farmer (45 sec):** Open `/bookings` as the Farmer. Click the mic (**Chrome**) or type:
   - **English:** `need tractor for 15 acres on 31st January at 12:00 p.m.`
   - **Hindi:** `कल 4 एकड़ सीड ड्रिल चाहिए`
   - **Hindi (bigha — asks to confirm acres):** `कल 5 बीघा रोटावेटर चाहिए`
   Click **Pre-fill Form**, save the new field if opened, and click **Confirm Booking** (server auto-assigns a free operator).
3. **Job Log & Diesel as Operator (45 sec):** Log in as the **Operator** (in Incognito), open `/operator`, log a diesel fill, enter **Start & End Hour Meter** readings, attach a photo (optional), tick **"Farmer confirms"**, and submit. Check the confirmation message and **Completed Jobs History**.
4. **Billing, Tools, Maintenance & Dashboard as Admin (60 sec):**
   - `/billing`: Record a partial Cash/UPI payment (`unpaid → partial`).
   - `/small-tools`: Issue & return a tool with late/damage fee and refund preview.
   - `/maintenance`: Log a breakdown ticket and show waiting farmers alert.
   - `/dashboard`: Switch **Today / This Week / Season**, view **Operator Hours & Pay** (`₹150/hr` assumed), and click **Export CSV**.

---

## 8. Project Folder Structure

```text
dharti-agrirent/
├── app.py                   # Flask entry point, .env loader, dashboard & CSV export
├── database.py              # SQLite connection helper (FKs ON) & 15-table schema + safe migrations
├── create_admin.py          # Interactive CLI to create/approve an admin account
├── seed.py                  # Clean start: 20 idle machines + Operator 1..10 (--reset guard)
├── seed_demo.py             # Optional sample data loader (requires --reset)
├── .env.example             # Template for SECRET_KEY (real .env is gitignored)
├── routes/
│   ├── auth.py              # Register, login, logout, me, approvals, operator accounts
│   ├── farmers.py           # GET/POST /api/farmers & POST /api/fields
│   ├── fleet.py             # GET /api/machines & GET /api/operators
│   ├── bookings.py          # GET/POST/PATCH /api/bookings & POST /api/bookings/rain-shift
│   ├── jobs.py              # POST /api/jobs/<id>/log & GET /uploads/<filename>
│   ├── bills.py             # GET /api/bills, GET /api/bills/<id>, POST /api/payments
│   ├── diesel.py            # POST/GET /api/diesel (booking_id + note stored in notes JSON)
│   ├── tools.py             # GET /api/tools, checkout & return with deposit/late/damage math
│   └── maintenance.py       # Maintenance, spare parts, 40% subsidies & tractor EMIs
├── uploads/                 # Uploaded job photos (gitignored)
├── templates/ & static/     # Simple backup HTML/CSS/JS dashboard served at Flask /
├── frontend_ashish/         # Next.js 15 web app (port 3000)
│   └── src/
│       ├── app/             # Pages: /, login, register, dashboard, farmers, bookings,
│       │                    #        operator, small-tools, maintenance, billing, analytics
│       ├── components/      # AppShell, AuthForm, DhartiProvider, VoiceBookingPanel, Badge
│       └── lib/             # api.ts, voiceParser.ts, voiceParser.test.mjs, i18n.ts
├── README.md                # This file
└── HANDOFF.md               # Technical handoff notes
```

---

## 9. Database Tables (15 Tables)

All foreign keys are enforced with `PRAGMA foreign_keys = ON`:

| Table | Purpose |
| --- | --- |
| `users` | Login accounts (`phone`, `password_hash`, `role`, `status`, `farmer_id`, `operator_id`, `display_name`). |
| `farmers` | Registered farmers (`name`, `phone`, `village`). |
| `fields` | Farm plots saved in acres (`farmer_id`, `acres`, `crop`, `location_note`). |
| `machines` | Fleet items (`name`, `type`, `rate`, `unit`, `status`). |
| `operators` | Operators (`name`, `phone`, `license_no`, `active`). |
| `bookings` | Rentals (`farmer_id`, `field_id`, `machine_id`, `operator_id`, `start_time`, `end_time`, `status`, `queue_token`, `priority_note`, `group_name`, `custom_rate`). |
| `job_logs` | Completed work (`hours_used`, `acres_covered`, `farmer_confirmed`, `notes` JSON with meters & photo path). |
| `bills` | Bills generated from job logs (`amount`, `status`, **0% GST**). |
| `payments` | Cash / UPI / Bank payments linked to a bill. |
| `diesel_logs` | Fuel refills (`machine_id`, `log_date`, `litres`, `cost`, `notes` JSON with `booking_id`). |
| `tool_checkouts` | Small tool loans (`deposit`, `due_date`, `condition_out/in`, `late_fee`, `damage_charge`, `refund_amount`). |
| `maintenance` | Repair & service tickets (`machine_id`, `service_date`, `description`, `cost`, `status`). |
| `spare_parts` | Workshop spare parts inventory (`quantity`, `min_stock`, `unit_cost`). |
| `subsidy_claims` | 40% harvester subsidy claim tracking (`eligible_amount`, `disbursed_amount`, `stage`). |
| `tractor_emis` | Monthly tractor loan EMIs (`lender`, `monthly_amount`, `paid_months`, `total_months`, `status`). |

---

## 10. API Reference

| Method & Endpoint | Allowed Roles | Description |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Farmer (`approved` immediately) or Operator/Admin (`pending`). |
| `POST /api/auth/login` | Public | Verifies phone, password, selected role, and approval status. |
| `POST /api/auth/logout` | Any | Clears Flask session cookie. |
| `GET /api/auth/me` | Any logged in | Returns current approved user or `401`. |
| `GET /api/auth/users` | Admin | Lists users (`?status=pending\|approved\|rejected`). |
| `POST /api/auth/users/<id>/approve` | Admin | Approves pending user (links operator record & updates name). |
| `POST /api/auth/users/<id>/reject` | Admin | Rejects pending user request. |
| `POST /api/auth/operators` | Admin | Creates an approved operator account directly. |
| `GET /api/dashboard` | Admin | `?period=today\|week\|season` — profit, fleet, village dues & operator pay. |
| `GET /api/dashboard/export` | Admin | Downloads CSV report for selected period. |
| `GET /api/farmers` | Admin, Farmer | Admin sees all; Farmer sees only own profile & fields. |
| `POST /api/farmers` | Admin | Creates farmer + initial field. |
| `POST /api/fields` | Admin, Farmer | Adds another field in acres (Farmer: own account only). |
| `GET /api/machines` | Any logged in | Lists machines with rates and status. |
| `GET /api/operators` | Admin | Lists operators and active status. |
| `GET /api/bookings` | Any logged in | Scoped by role (Admin: all, Operator: assigned, Farmer: own). |
| `POST /api/bookings` | Admin, Farmer | Conflict check (30-min travel buffer). Farmer bookings auto-assign a free real operator. Supports `group_name`, `custom_rate`, `priority_note`. |
| `PATCH /api/bookings/<id>` | Admin | Cancel, reschedule, or update `priority_note`. |
| `POST /api/bookings/rain-shift` | Admin | Shifts upcoming bookings in a village by `shift_days`. |
| `POST /api/jobs/<id>/log` | Admin, Assigned Operator | **Requires start/end hour meters (`end > start`)**, optional photo, saves `farmer_confirmed`, auto-creates unpaid bill (**0% GST**). |
| `GET /uploads/<filename>` | Admin, Owner, Assigned Op | Serves uploaded job photo safely. |
| `GET /api/bills` & `GET /api/bills/<id>` | Admin, Owning Farmer | Lists/fetches bills with payments & `balance_due` (`gst: 0`). |
| `POST /api/payments` | Admin | Records `cash` / `upi` / `bank` payment (blocks overpayment). |
| `POST /api/diesel` & `GET /api/diesel` | Admin, Assigned Operator | Logs/lists diesel fills (included in dashboard profit). |
| `GET /api/tools`, `/checkout`, `/<id>/return` | Admin | Small tool loans, `₹1,000` deposit, auto late fee & damage refund. |
| `GET/POST /api/maintenance`, `/<id>/complete` | Admin | Breakdown tickets (returns waiting farmers list) & completion. |
| `POST /api/spare-parts`, `/<id>/restock` | Admin | Add & restock spare parts. |
| `GET/POST /api/subsidies`, `/<id>/update` | Admin | Track 40% harvester subsidy claims. |
| `GET/POST /api/emis`, `/<id>/pay` | Admin | Track tractor loan EMIs & record payments. |

---

## 11. Common Errors & Fixes

- **`EINVAL: invalid argument, readlink ...\.next\...` (Windows / OneDrive):**
  Delete the stale cache inside `frontend_ashish/` and restart:
  ```powershell
  Remove-Item -Recurse -Force .next
  npm run dev
  ```
- **`"Cannot reach the Flask server"`:** Make sure Terminal 1 is running `python app.py` on port `5000`.
- **`ModuleNotFoundError: No module named 'flask'`:** Run `pip install flask` (Windows) or `pip3 install flask` (Mac).
- **Voice mic button not working:** Use **Google Chrome** on desktop, or type directly into the text box.
- **`403 Forbidden` when testing two roles:** All tabs in the same browser share the session cookie — log out first or open an **Incognito window** for the second role.
- **`409 Conflict` when booking:** Another booking overlaps the machine or operator (including the 30-minute travel buffer).
- **`Waiting for admin approval`:** Log in as an approved Admin and click **Approve** under **Account Approvals** on `/dashboard` (or run `python create_admin.py` for a pending Admin phone).

---

## 12. Honest Limitations & Future Work

**Current limitations:**
- **Voice parsing is rule-based, not AI.** Unusual sentences may miss a field; you always review before saving.
- **Voice mic works best in Chrome** (Web Speech API).
- **No real SMS or WhatsApp sending.** Hindi confirmation messages are generated as copyable preview text.
- **Operator pay uses an assumed rate (`OPERATOR_HOURLY_RATE = 150` ₹/hr in `app.py`).**
- **Single machine per booking.** Group fields (`group_name`, `custom_rate`, `priority_note`), `PATCH /api/bookings/<id>`, and `POST /api/bookings/rain-shift` are wired in the backend API, not yet exposed as form controls in `/bookings`.
- No online payment gateway or offline sync yet.

**Future work:**
- WhatsApp Business API / SMS reminders & missed-call webhook integration.
- UI controls for group booking rates, queue overrides, and village rain-shift on `/bookings`.
- Real offline-first sync for low-network rural fields.

---

## 13. Team

- **Tharun** — Lead, database, integration
- **Saim** — Backend
- **Ashish** — Frontend
- **Amaan** — Voice, presentation
