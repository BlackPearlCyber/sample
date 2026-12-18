from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.models.customer import Customer
from app.models.milk_entry import MilkEntry
from app.models.payment import Payment
from app.models.invoice import Invoice
from datetime import date, timedelta

def generate_customer_id(db: Session) -> str:
    last = db.query(Customer).order_by(desc(Customer.id)).first()
    num = (last.id + 1) if last else 1
    return f"CUST{num:05d}"

def get_customer_stats(db: Session, customer_id: int):
    today = date.today()
    month_start = today.replace(day=1)
    
    today_entry = db.query(func.sum(MilkEntry.total_quantity)).filter(
        MilkEntry.customer_id == customer_id,
        MilkEntry.entry_date == today,
        MilkEntry.is_holiday == 0
    ).scalar() or 0
    
    monthly_total = db.query(func.sum(MilkEntry.total_quantity)).filter(
        MilkEntry.customer_id == customer_id,
        MilkEntry.entry_date >= month_start,
        MilkEntry.is_holiday == 0
    ).scalar() or 0
    
    monthly_milk_amount = db.query(func.sum(MilkEntry.amount)).filter(
        MilkEntry.customer_id == customer_id,
        MilkEntry.entry_date >= month_start
    ).scalar() or 0
    
    unpaid = db.query(func.sum(Invoice.pending_amount)).filter(
        Invoice.customer_id == customer_id,
        Invoice.status.in_(["pending", "partial", "overdue"])
    ).scalar() or 0
    
    last_payment = db.query(Payment).filter(
        Payment.customer_id == customer_id
    ).order_by(desc(Payment.payment_date)).first()
    
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    
    last_payment_data = None
    if last_payment:
        last_payment_data = {
            "amount": last_payment.amount,
            "date": str(last_payment.payment_date),
            "method": last_payment.payment_method
        }
    
    return {
        "today_milk": float(today_entry),
        "monthly_milk": float(monthly_total),
        "current_bill": float(monthly_milk_amount),
        "pending_amount": float(unpaid),
        "last_payment": last_payment_data,
        "current_price_per_liter": customer.price_per_liter if customer else 0,
        "delivery_status": "active" if customer and customer.is_active else "inactive"
    }
