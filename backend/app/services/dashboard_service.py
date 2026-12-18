from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.models.customer import Customer
from app.models.milk_entry import MilkEntry
from app.models.payment import Payment
from app.models.expense import Expense
from app.models.invoice import Invoice
from datetime import date, timedelta

def get_admin_dashboard(db: Session):
    today = date.today()
    month_start = today.replace(day=1)
    month_end = today
    
    today_milk = db.query(func.sum(MilkEntry.total_quantity)).filter(
        MilkEntry.entry_date == today, MilkEntry.is_holiday == 0
    ).scalar() or 0
    
    today_income = db.query(func.sum(MilkEntry.amount)).filter(
        MilkEntry.entry_date == today
    ).scalar() or 0
    
    monthly_income = db.query(func.sum(Payment.amount)).filter(
        func.extract('month', Payment.payment_date) == today.month,
        func.extract('year', Payment.payment_date) == today.year
    ).scalar() or 0
    
    monthly_pending = db.query(func.sum(Invoice.pending_amount)).filter(
        Invoice.status.in_(["pending", "partial", "overdue"])
    ).scalar() or 0
    
    total_customers = db.query(func.count(Customer.id)).scalar() or 0
    active_customers = db.query(func.count(Customer.id)).filter(Customer.is_active == True).scalar() or 0
    new_customers = db.query(func.count(Customer.id)).filter(
        func.date(Customer.created_at) >= month_start
    ).scalar() or 0
    
    monthly_expenses = db.query(func.sum(Expense.amount)).filter(
        func.extract('month', Expense.expense_date) == today.month,
        func.extract('year', Expense.expense_date) == today.year
    ).scalar() or 0
    
    profit = monthly_income - monthly_expenses
    
    recent_payments = db.query(Payment).order_by(desc(Payment.created_at)).limit(5).all()
    payments_data = []
    for p in recent_payments:
        customer = db.query(Customer).filter(Customer.id == p.customer_id).first()
        payments_data.append({
            "id": p.id,
            "customer_name": customer.name if customer else "N/A",
            "amount": p.amount,
            "method": p.payment_method,
            "date": str(p.payment_date)
        })
    
    pending_customers = db.query(Customer).join(Invoice).filter(
        Invoice.status.in_(["pending", "overdue"]),
        Invoice.pending_amount > 0
    ).distinct().limit(5).all()
    pending_data = [{
        "id": c.id,
        "name": c.name,
        "customer_id": c.customer_id,
        "mobile": c.mobile
    } for c in pending_customers]
    
    return {
        "today_milk_delivered": float(today_milk),
        "today_income": float(today_income),
        "monthly_income": float(monthly_income),
        "monthly_pending": float(monthly_pending),
        "total_customers": total_customers,
        "active_customers": active_customers,
        "new_customers_this_month": new_customers,
        "monthly_expenses": float(monthly_expenses),
        "profit": float(profit),
        "recent_payments": payments_data,
        "pending_customers": pending_data
    }

def get_chart_data(db: Session, chart_type: str, period: str = "monthly"):
    today = date.today()
    
    if chart_type == "daily_milk_sales":
        days = 30 if period == "monthly" else 7
        data = []
        for i in range(days - 1, -1, -1):
            d = today - timedelta(days=i)
            total = db.query(func.sum(MilkEntry.total_quantity)).filter(
                MilkEntry.entry_date == d
            ).scalar() or 0
            data.append({"date": str(d), "value": float(total)})
        return data
    
    elif chart_type == "monthly_revenue":
        months = 12
        data = []
        for i in range(months - 1, -1, -1):
            m = today.month - i
            y = today.year
            while m < 1:
                m += 12
                y -= 1
            total = db.query(func.sum(Payment.amount)).filter(
                func.extract('month', Payment.payment_date) == m,
                func.extract('year', Payment.payment_date) == y
            ).scalar() or 0
            month_name = date(y, m, 1).strftime("%b %Y")
            data.append({"date": month_name, "value": float(total)})
        return data
    
    elif chart_type == "pending_collection":
        customers = db.query(Customer).filter(Customer.is_active == True).limit(10).all()
        data = []
        for c in customers:
            pending = db.query(func.sum(Invoice.pending_amount)).filter(
                Invoice.customer_id == c.id,
                Invoice.status.in_(["pending", "partial", "overdue"])
            ).scalar() or 0
            if pending > 0:
                data.append({"label": c.name, "value": float(pending)})
        return data
    
    elif chart_type == "customer_growth":
        months = 12
        data = []
        for i in range(months - 1, -1, -1):
            m = today.month - i
            y = today.year
            while m < 1:
                m += 12
                y -= 1
            month_end = date(y, m, 1)
            if m == 12:
                month_end = date(y + 1, 1, 1) - timedelta(days=1)
            else:
                month_end = date(y, m + 1, 1) - timedelta(days=1)
            count = db.query(func.count(Customer.id)).filter(
                Customer.created_at <= month_end
            ).scalar() or 0
            month_name = date(y, m, 1).strftime("%b %Y")
            data.append({"date": month_name, "value": count})
        return data
    
    return []
