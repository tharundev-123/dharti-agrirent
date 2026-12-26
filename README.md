# dharti-agrirent

**DHARTI — Smart Machinery. Smarter Farming.**

An offline-first, bilingual (English & हिन्दी) agricultural equipment rental ERP platform connecting equipment owners, managers, farmers, machine operators, and mechanics across rural India.

## Screens Included

Located inside [`stitch_dharti_agritech_erp_platform/`](./stitch_dharti_agritech_erp_platform/):

- **Landing Page** (`dharti_landing_page/code.html`)
- **Login & Register / Continue with Google** (`auth/code.html`)
- **Admin Dashboard** (`admin_dashboard/code.html`)
- **Smart Booking Management** (`smart_booking_management/code.html`)
- **Equipment Scheduling Calendar** (`equipment_scheduling_calendar/code.html`)
- **Operator Mobile Dashboard** (`operator_mobile_dashboard/code.html`)
- **Offline-First Sync Center** (`offline_first_sync_center/code.html`)
- **Billing & Payments (0% GST)** (`billing_payments/code.html`)
- **Equipment Maintenance & Spare Parts** (`equipment_maintenance/code.html`)
- **Financial Analytics & Subsidy** (`financial_analytics_subsidy/code.html`)

## Run Locally

```bash
python -m http.server 8000 --bind 127.0.0.1 --directory stitch_dharti_agritech_erp_platform
```

Then open `http://127.0.0.1:8000/` in your browser.
