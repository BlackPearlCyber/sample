# Milk Distribution Project — Session Log

## Project Structure
- `/mnt/m/milk/` — root
- `docker-compose.yml` — services: frontend (Vite), backend (FastAPI), db (Postgres)
- `backend/` — FastAPI app, SQLAlchemy, Pydantic
- `frontend/` — React (Vite + Tailwind)

## How to Run
```bash
docker compose up -d --build
```
- Backend: `http://localhost:8000/docs`
- Frontend: `http://localhost:5173`

Docker commands must be run from Windows terminal (PowerShell/CMD), NOT WSL shell.

---

## Session 1 — Initial Setup Fixes

### Goal
Get the Docker Compose project fully working — backend API serving, frontend rendering.

### Problems Solved

1. **Port 5432 already allocated** → Removed host port mapping for `db` service; DB only accessible via Compose internal network.

2. **Frontend Vite proxy not working** → Changed `target` in `vite.config.js` from `http://localhost:8000` to `http://backend:8000`.

3. **Backend crashes on startup — SMTP_PORT empty string** → Added `field_validator` in `backend/app/config.py` to convert empty string to `None`.

4. **bcrypt v4+ incompatible with passlib** → Changed password hashing scheme in `backend/app/utils/auth.py` from `bcrypt` only to `["pbkdf2_sha256", "bcrypt"]` with `bcrypt` deprecated. Pinned `bcrypt==4.0.1` in `requirements.txt`.

5. **Frontend white screen — HiSettings icon not exported** → Replaced `HiSettings` with `HiCog` in `AdminLayout.jsx`.

6. **Frontend auth uses raw axios** → `AuthContext.jsx` refactored to use shared `api` client from `api.js`.

### Files Changed
- `docker-compose.yml` — removed `version`, removed db host port, added healthcheck
- `backend/app/database.py` — added `wait_for_db()` retry
- `backend/app/config.py` — SMTP_PORT field validator
- `backend/app/utils/auth.py` — changed default scheme to pbkdf2_sha256
- `backend/requirements.txt` — pinned bcrypt==4.0.1
- `frontend/src/services/api.js` — added timeout: 5000
- `frontend/src/contexts/AuthContext.jsx` — uses shared api client
- `frontend/src/components/layout/AdminLayout.jsx` — HiSettings → HiCog

---

## Session 2 — Customer Login Credentials + User Management

### Goal
Allow creating customers with login credentials, and provide admin user management.

### Changes

**Backend:**
- `backend/app/schemas/customer.py` — `CustomerCreate` now requires `username`, `password`, optional `email`
- `backend/app/routes/customers.py` — On customer creation, creates a linked `User` (role `customer`)
- `backend/app/routes/users.py` — New file: `POST /api/users`, `GET /api/users`, `PUT /api/users/{id}`, `PUT /api/users/{id}/password`, activate/deactivate
- `backend/app/schemas/auth.py` — Added `AdminUserCreate`, `AdminUserUpdate`, `AdminUserResponse`, `AdminResetPasswordRequest`
- `backend/app/main.py` — Registered users router

**Frontend:**
- `frontend/src/pages/admin/Users.jsx` — Full user management: list, search, edit, reset password, activate/deactivate
- `frontend/src/App.jsx` — Added `/admin/users` route
- `frontend/src/components/layout/AdminLayout.jsx` — Added Users sidebar link with `HiUser` icon

---

## Session 3 — Milk Entry Page Redesign

### Goal
Replace per-cell autosave with a clean draft-based daily entry workflow.

### Changes
Completely rewrote `frontend/src/pages/admin/MilkEntry.jsx` with:
- Date picker + prev/next day navigation + Today button
- Search by customer name/mobile/ID
- 4 StatCards: Total Milk, Total Amount, Customers in View, Unsaved Drafts
- Draft editing (edit quantities freely before saving)
- Save All button / Save per row button / Reset per row button
- Desktop table + mobile card layout
- CSV export for the selected day
- Daily notes (saved to localStorage per date)
- Loading state with LoadingSpinner

---

## Session 4 — Billing: Settle + Pay Now

### Goal
Add quick "Settle" on admin Invoices page and "Pay Now" on customer Bills page.

### Changes

**Admin Invoices** (`frontend/src/pages/admin/Invoices.jsx`):
- Added "Settle" green button per row (only when `pending_amount > 0`)
- Opens modal pre-filled with customer name, pending amount, today's date
- On submit: `POST /api/payments` with `invoice_id` set → invoice `paid_amount`/`pending_amount`/`status` update correctly

**Customer Bills** (`frontend/src/pages/customer/Bills.jsx`):
- Added "Pay Now" green button per invoice (only when `pending_amount > 0`)
- Fetches settings via `GET /api/settings` (public, no auth needed)
- Shows modal with UPI ID, bank name, account number, IFSC
- Customer pays via their own app → admin records the payment later

---

## Key Technical Notes
- All icons used must be verified exports from `react-icons/hi` v4 — missing icons cause white screen
- `GET /api/settings` is publicly accessible (no auth required) — used by customer Pay Now modal
- `POST /api/payments` requires admin auth — customers cannot self-record payments
- Payment must have `invoice_id` set for the invoice pending amount to decrease
- The admin Payments page modal was missing `invoice_id` field — settling from Invoices page fixes this gap

---

---

## Session 5 — Company Name Unicode + PDF Redesign

### Goal
Rename company to **முத்து செல்வி பால் பண்ணை** with proper UTF-8 handling everywhere, improve PDF invoice layout with Tamil font support and colors.

### Changes

**Company Name (Tamil):**
- Actual name: `முத்து செல்வி பால் பண்ணை` (Muthu Selvi Milk Farm)
- Sourced from `/mnt/m/milk/company name.txt`

**Backend Defaults:**
- `backend/app/models/settings.py:9` — default changed to `முத்து செல்வி பால் பண்ணை`
- `backend/app/main.py:76` — fallback on startup changed
- `backend/app/main.py:29` — FastAPI title updated
- `backend/app/main.py:84` — root endpoint message updated
- `backend/app/seed_data.py:37` — seed value changed

**PDF Invoice Redesign (`backend/app/services/invoice_service.py`):**
- Switched from reportlab to WeasyPrint (HTML+CSS → PDF) for proper complex script (Tamil) rendering via PangoCairo/HarfBuzz
- Added Noto Sans Tamil Unicode font (`backend/app/fonts/NotoSansTamil.ttf`) — loaded via CSS `@font-face`
- Brand colors: navy header (`#1e3a5f`), blue brand (`#1e40af`), green accent (`#16a34a`), light blue row alternation (`#f0f4ff`)
- Title with business name + address + phone/email from settings
- Invoice header table (number, date, status) with right-aligned values
- "Bill To" section with customer info
- Data table with dark header row, white/blue alternating rows, grid lines
- Summary table with Total, GST breakdown (if applicable), Paid, Pending with brand bottom border
- Invoice footer from settings
- Graceful fallback to system sans-serif if font file is missing

**Docker Changes:**
- `backend/Dockerfile` — added system deps for WeasyPrint: `libpango-1.0-0`, `libpangocairo-1.0-0`, `libgdk-pixbuf2.0-0`, `libffi-dev`, `shared-mime-info`
- `backend/requirements.txt` — added `weasyprint==61.2` (replaces reportlab for PDF gen)

**Frontend Dynamic Company Name:**
- `frontend/index.html:7` — `<title>` set to `முத்து செல்வி பால் பண்ணை`
- `frontend/src/pages/auth/Login.jsx` — fetches `GET /api/settings` on mount, displays `businessName` dynamically; fallback `முத்து செல்வி பால் பண்ணை`
- `frontend/src/components/layout/AdminLayout.jsx` — sidebar title fetches settings dynamically; fallback Tamil name with `truncate` + `title` tooltip; "MilkDist" removed entirely
- `frontend/src/components/layout/CustomerLayout.jsx` — same dynamic approach
- `frontend/src/pages/customer/Bills.jsx` — page header shows business name from settings
- `README.md` — title updated with Tamil name

### Technical Notes
- Noto Sans Tamil TTF (variable font, 340KB) downloaded from Google Fonts GitHub repo and bundled at `backend/app/fonts/NotoSansTamil.ttf`
- Font path is resolved relative to `invoice_service.py` as `../fonts/NotoSansTamil.ttf`
- Docker volume `./backend:/app` makes the font available at `/app/app/fonts/NotoSansTamil.ttf` in the container
- WeasyPrint uses PangoCairo + HarfBuzz for proper complex text layout — required for Tamil conjuncts like `த்த`, `ண்ண`, `ள்ள`
- Both layouts apply `max-w-[160px] truncate` to fit Tamil text in the sidebar

---

## Session 6 — Filled Known Gaps

### Goal
Fix all 5 TODO items from Session 5.

### Changes

**1. Auto-generate daily invoices on milk entry save**
- `backend/app/routes/milk_entries.py` — After `POST /create`, `PUT /{entry_id}`, and `POST /bulk-create`, calls `auto_generate_daily_invoice()` to create a daily invoice for that customer/date if one doesn't already exist
- `backend/app/services/invoice_service.py` — Added `auto_generate_daily_invoice()` function (idempotent — skips if daily invoice already exists)

**2. Bulk monthly invoice generation**
- `backend/app/services/invoice_service.py` — Added `generate_monthly_invoices(db, year, month, gst_applicable)` — generates monthly invoices for all active customers, skipping those that already have one
- `backend/app/routes/invoices.py` — Added `POST /api/invoices/generate-monthly?year=&month=&gst_applicable=`
- `frontend/src/pages/admin/Invoices.jsx` — Added "Generate All Monthly" button + modal with year/month/GST selector

**3. Prevent orphaned payments (`invoice_id` required)**
- `backend/app/schemas/payment.py` — Changed `invoice_id` from `Optional[int] = None` to `int` (required)
- `backend/app/routes/payments.py` — Removed `if data.invoice_id:` guard (always required now)
- `frontend/src/pages/admin/Payments.jsx` — Added invoice dropdown to the "Record Payment" modal, filtered by selected customer's invoices with pending balance

**4. Auto-set OVERDUE status**
- `backend/app/services/invoice_service.py` — Added `update_overdue_invoices(db)` — marks invoices as OVERDUE when `pending_amount > 0` and `period_end < today` and status is PENDING or PARTIAL
- `backend/app/main.py` — Calls `update_overdue_invoices(db)` on every startup

**5. Payments page modal — invoice_id field added**
- `frontend/src/pages/admin/Payments.jsx` — Added invoice dropdown with customer-aware filtering (shows only invoices with pending_amount > 0 for selected customer)

### Files Changed
- `backend/app/services/invoice_service.py` — 3 new functions + `timedelta` import
- `backend/app/routes/invoices.py` — `POST /api/invoices/generate-monthly` route
- `backend/app/routes/milk_entries.py` — auto-generate invoice after create/update/bulk-create
- `backend/app/routes/payments.py` — removed `if data.invoice_id` guard
- `backend/app/schemas/payment.py` — `invoice_id` made required
- `backend/app/main.py` — `update_overdue_invoices()` call on startup
- `frontend/src/pages/admin/Invoices.jsx` — monthly bulk generation button + modal
- `frontend/src/pages/admin/Payments.jsx` — invoice_id dropdown in payment form
- `AGENTS.md` — this session log (TODO list cleared)

---

## Session 7 — Production Deployment Readiness

### Goal
Prepare the project for deployment on a production server with proper Nginx reverse proxy, multi-stage Docker builds, and environment-based secrets.

### Changes

**New Files:**
- `docker-compose.prod.yml` — Production Docker Compose (no volume mounts, env vars via `.env`, restart policies, port 80 frontend)
- `frontend/nginx.conf` — Nginx config serving built React app + proxying `/api` → `backend:8000`
- `.env.production` — Template for production secrets (safe to commit; actual `.env` is gitignored)

**Modified Files:**
- `frontend/Dockerfile` — Multi-stage build: Node 18 build stage → Nginx alpine serve stage (output: static files in `/usr/share/nginx/html`)
- `backend/Dockerfile` — Same as before but reorganized for production (no volume-dependent dev settings)
- `README.md` — Added full **Production Deployment** section with prerequisites, env setup, SSL, backup, and update instructions

### Key Production Decisions
- **Nginx** serves the built React app on port 80 (not Vite dev server)
- Nginx proxies `/api` to `backend:8000` (eliminates Vite proxy)
- **No volume mounts** in production — code is baked into images
- **Secrets** come from `.env` file (referenced via `--env-file .env`), never hardcoded
- SSL is optional but documented (certbot + nginx config update)
- Backend API (`/docs`) is accessible only internally (not exposed to the internet directly)
