from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.database import init_db, get_db
from app.config import settings
from app.utils.auth import get_password_hash
from app.models.user import User, UserRole
from app.models.customer import Customer
from app.models.settings import Settings
from app.models.invoice import Invoice
from app.models.milk_entry import MilkEntry
from app.models.payment import Payment
from app.models.expense import Expense
from app.models.holiday import Holiday
from app.models.extra_request import ExtraRequest
from app.models.notification import Notification
from app.models.milk_price import MilkPrice
from app.models.activity_log import ActivityLog
from app.services.invoice_service import update_overdue_invoices
from app.routes import (
    auth, customers, milk_entries, payments, expenses,
    holidays, extra_requests, notifications, invoices,
    dashboard, reports, settings_routes, activity_logs, users
)
from datetime import date, timedelta
import random
from sqlalchemy.orm import Session

app = FastAPI(
    title="முத்து செல்வி பால் பண்ணை - Management System",
    description="Milk distribution management system with admin and customer panels",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(customers.router)
app.include_router(milk_entries.router)
app.include_router(payments.router)
app.include_router(expenses.router)
app.include_router(holidays.router)
app.include_router(extra_requests.router)
app.include_router(notifications.router)
app.include_router(invoices.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
app.include_router(settings_routes.router)
app.include_router(activity_logs.router)
app.include_router(users.router)

@app.on_event("startup")
def startup():
    init_db()
    db = next(get_db())
    try:
        admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
        if not admin:
            admin = User(
                email=settings.SUPER_ADMIN_EMAIL,
                username="admin",
                hashed_password=get_password_hash(settings.SUPER_ADMIN_PASSWORD),
                role=UserRole.ADMIN,
                is_active=True
            )
            db.add(admin)
            db.commit()
        
        settings_obj = db.query(Settings).first()
        if not settings_obj:
            settings_obj = Settings(business_name="முத்து செல்வி பால் பண்ணை")
            db.add(settings_obj)
            db.commit()
        overdue_count = update_overdue_invoices(db)
        if overdue_count:
            print(f"Marked {overdue_count} invoices as OVERDUE")
    finally:
        db.close()

@app.get("/")
def root():
    return {"message": "முத்து செல்வி பால் பண்ணை API", "version": "1.0.0"}

@app.get("/health")
def health():
    return {"status": "healthy"}
