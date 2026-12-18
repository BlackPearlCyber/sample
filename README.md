# 🥛 முத்து செல்வி பால் பண்ணை - Milk Distribution Management System

A full-stack web application for managing milk distribution with Admin and Customer panels.

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Chart.js
- **Backend:** Python FastAPI, SQLAlchemy, JWT Authentication
- **Database:** PostgreSQL
- **Containerization:** Docker & Docker Compose

## Features

### Admin Panel
- Dashboard with charts (daily sales, revenue, pending, growth)
- Customer management (CRUD, search, filter, activate/deactivate)
- Daily milk entry system with calendar
- Payment recording (Cash, UPI, Bank Transfer, Cheque)
- Expense management (Cow Feed, Medicine, Electricity, Transport, Salary)
- Invoice generation with PDF download
- Holiday management (approve/reject)
- Extra milk request management
- Reports (Daily, Weekly, Monthly, Yearly) with Excel export
- Super admin settings (business info, bank details, GST)
- Activity logs
- Notifications

### Customer Panel
- Dashboard with personal stats
- Milk consumption history with filters
- View bills and download PDF invoices
- Payment history
- Holiday request submission
- Extra milk request
- Notifications
- Profile & password change

## Quick Start (Development)

### Using Docker Compose

```bash
docker-compose up -d --build
```

This starts:
- PostgreSQL (internal network only)
- Backend API on `http://localhost:8000/docs`
- Frontend (Vite dev server) on `http://localhost:5173`

> **Note:** Docker commands must run from Windows terminal (PowerShell/CMD) if using WSL.

### Manual Setup

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Configure `.env` file with your database URL, then:

```bash
python manage.py seed   # Seed sample data
python manage.py        # Start server
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Production Deployment

### Prerequisites

- A Linux server (Ubuntu 22.04+ recommended) with Docker & Docker Compose installed
- A domain name pointing to your server's IP
- Ports 80 (HTTP) and 443 (HTTPS) open in the firewall

### Steps

#### 1. Clone the repository on your server

```bash
git clone <your-repo-url> /opt/milk-distribution
cd /opt/milk-distribution
```

#### 2. Configure environment secrets

```bash
cp .env.production .env
nano .env
```

Replace all `CHANGE_ME_*` values with strong secrets:

| Variable | Description | How to generate |
|----------|-------------|-----------------|
| `POSTGRES_PASSWORD` | DB password | `openssl rand -hex 16` |
| `SECRET_KEY` | JWT signing key | `openssl rand -hex 64` |
| `SUPER_ADMIN_PASSWORD` | Admin login | Use a strong password |

#### 3. Deploy with production compose

```bash
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```

This starts:
- **PostgreSQL** — database (no public port)
- **Backend** — FastAPI API (internal port 8000)
- **Frontend** — Nginx serving React + proxying `/api` to backend on **port 80**

#### 4. Verify

```bash
curl http://localhost/api/health        # should return {"status": "healthy"}
curl http://localhost                   # should return the React app
```

#### 5. Set up SSL with Let's Encrypt (optional but recommended)

```bash
# Stop the frontend temporarily
docker compose -f docker-compose.prod.yml stop frontend

# Install certbot and get cert
sudo apt install certbot -y
sudo certbot certonly --standalone -d yourdomain.com

# Restart frontend
docker compose -f docker-compose.prod.yml start frontend
```

Then update `frontend/nginx.conf` to add SSL (lines for port 443 + certificate paths) and rebuild:

```bash
docker compose -f docker-compose.prod.yml up -d --build frontend
```

---

## Deploy on Render (Free)

[Render](https://render.com) offers a generous free tier with a PostgreSQL database and a web service.

### Prerequisites

- A GitHub/GitLab account containing this repository
- A [Render account](https://dashboard.render.com/register) (no credit card required for free tier)

### One-Click Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/YOUR_USER/YOUR_REPO)

Or follow the manual steps below.

### Manual Setup

#### 1. Push the repo to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```

#### 2. Create a PostgreSQL database

In the Render Dashboard → **New +** → **PostgreSQL**:
- **Name:** `milk-distribution-db`
- **Database:** `milk_distribution`
- **User:** `postgres`
- **Plan:** Free
- **Region:** Singapore (closest to India)

Click **Create Database**. Wait for it to provision, then copy the **Internal Database URL** from the info panel.

#### 3. Deploy the Backend

In the Render Dashboard → **New +** → **Web Service**:
- **Source Code:** Connect your GitHub repo
- **Name:** `milk-distribution-backend`
- **Runtime:** **Docker**
- **Dockerfile Path:** `./backend/Dockerfile.render`
- **Branch:** `main`
- **Plan:** Free
- **Region:** Singapore (same as DB)

Under **Environment Variables**, add:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Paste the **Internal Database URL** from step 2 |
| `SECRET_KEY` | Click **Generate Value** |
| `SUPER_ADMIN_EMAIL` | `admin@milkdistribution.com` |
| `SUPER_ADMIN_PASSWORD` | Click **Generate Value** (save this — it's your admin login) |

Under **Health Check Path**, enter `/health`.

Click **Deploy Web Service**. Wait for build + deploy (~5 min).

Once deployed, note your backend URL (e.g., `https://milk-distribution-backend.onrender.com`).

#### 4. Deploy the Frontend

In the Render Dashboard → **New +** → **Static Site**:
- **Source Code:** Connect your GitHub repo
- **Name:** `milk-distribution-frontend`
- **Branch:** `main`
- **Root Directory:** (leave blank)
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `./dist`

Under **Environment Variables**, add:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://milk-distribution-backend.onrender.com` (your backend URL from step 3) |

Click **Deploy Static Site**. Wait for build + deploy (~2 min).

#### 5. Verify

Open your frontend URL (e.g., `https://milk-distribution-frontend.onrender.com`). Log in with:

- **Username:** `admin`
- **Password:** (the password you saved from step 3's `SUPER_ADMIN_PASSWORD`)

### Important Notes

- **Free tier spin-down:** Render's free web service sleeps after 15 min of inactivity. The first request after idle time takes ~30 seconds to wake up. This is normal.
- **No spin-down for DB:** The free PostgreSQL stays active 24/7.
- **Region:** Choose the same region for all services (Singapore is closest for India-based users).
- **Updating:** Push to `main` — Render auto-deploys. Or use **Manual Deploy** → **Clear Build Cache & Deploy** from the dashboard.
- **Logs:** Check service logs in Render Dashboard if something goes wrong.

### Files Summary

| File | Purpose |
|------|---------|
| `render.yaml` | Blueprint for auto-deploy (optional — you can deploy manually without it) |
| `backend/Dockerfile.render` | Render-specific Dockerfile (repo root build context) |
| `frontend/src/services/api.js` | Uses `VITE_API_URL` env var for production API URL |

### Production vs Development Files

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Development — hot-reload with volume mounts, Vite dev server on port 5173 |
| `docker-compose.prod.yml` | Production — built frontend via Nginx on port 80, no volume mounts |
| `.env.production` | Template for production secrets (safe to commit) |
| `.env` | Actual secrets (gitignored — do NOT commit) |
| `frontend/Dockerfile` | Multi-stage: Node build → Nginx serve |
| `frontend/nginx.conf` | Nginx config serving built assets + proxying `/api` |

### Updating

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```

### Backup

```bash
docker exec <db-container> pg_dump -U postgres milk_distribution > backup_$(date +%Y%m%d).sql
```

## Default Credentials (Development Only)

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | Admin@123 |
| Customer | kumar | Customer@123 |
| Customer | raja | Customer@123 |
| Customer | priya | Customer@123 |

## API Documentation

Once running, visit `http://localhost:8000/docs` for interactive Swagger documentation.

## Project Structure

```
milk-distribution/
├── backend/
│   ├── app/
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── utils/        # Auth helpers
│   │   ├── config.py     # App configuration
│   │   ├── database.py   # DB connection
│   │   ├── main.py       # FastAPI app
│   │   └── seed_data.py  # Sample data seeder
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── contexts/     # React contexts
│   │   ├── services/     # API service
│   │   └── App.jsx       # Root app with routing
│   ├── package.json
│   └── Dockerfile
├── render.yaml                 # Render blueprint (optional)
├── docker-compose.yml          # Development
├── docker-compose.prod.yml     # Production (VPS)
├── .env.production             # Production env template
├── .gitignore
├── AGENTS.md
├── company name.txt
└── README.md
```
