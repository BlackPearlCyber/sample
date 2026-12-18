from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.milk_entry import MilkEntry
from app.models.payment import Payment
from app.models.expense import Expense
from app.models.customer import Customer
from datetime import date
from io import BytesIO
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment

def generate_report_data(db: Session, report_type: str, start_date: date, end_date: date, customer_id: int = None):
    base_query = db.query(MilkEntry).filter(
        MilkEntry.entry_date >= start_date,
        MilkEntry.entry_date <= end_date
    )
    if customer_id:
        base_query = base_query.filter(MilkEntry.customer_id == customer_id)
    
    entries = base_query.all()
    
    total_milk = sum(e.total_quantity for e in entries)
    total_amount = sum(e.amount for e in entries)
    
    payments = db.query(Payment).filter(
        Payment.payment_date >= start_date,
        Payment.payment_date <= end_date
    )
    if customer_id:
        payments = payments.filter(Payment.customer_id == customer_id)
    payments = payments.all()
    total_payments = sum(p.amount for p in payments)
    
    expenses = db.query(Expense).filter(
        Expense.expense_date >= start_date,
        Expense.expense_date <= end_date
    ).all()
    total_expenses = sum(e.amount for e in expenses)
    
    return {
        "period": f"{start_date} to {end_date}",
        "total_milk_delivered": float(total_milk),
        "total_amount": float(total_amount),
        "total_payments_received": float(total_payments),
        "total_expenses": float(total_expenses),
        "net_profit": float(total_payments - total_expenses),
        "entries_count": len(entries),
        "entries": [
            {
                "date": str(e.entry_date),
                "customer_id": e.customer_id,
                "morning": e.morning_quantity,
                "evening": e.evening_quantity,
                "extra": e.extra_quantity,
                "returned": e.returned_quantity,
                "total": e.total_quantity,
                "amount": e.amount
            } for e in entries
        ]
    }

def export_to_excel(db: Session, start_date: date, end_date: date) -> BytesIO:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Milk Report"
    
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="4F81BD", end_color="4F81BD", fill_type="solid")
    
    headers = ["Date", "Customer", "Morning", "Evening", "Extra", "Returned", "Total", "Amount"]
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")
    
    entries = db.query(MilkEntry).filter(
        MilkEntry.entry_date >= start_date,
        MilkEntry.entry_date <= end_date
    ).order_by(MilkEntry.entry_date).all()
    
    for row, entry in enumerate(entries, 2):
        customer = db.query(Customer).filter(Customer.id == entry.customer_id).first()
        ws.cell(row=row, column=1, value=str(entry.entry_date))
        ws.cell(row=row, column=2, value=customer.name if customer else "N/A")
        ws.cell(row=row, column=3, value=entry.morning_quantity)
        ws.cell(row=row, column=4, value=entry.evening_quantity)
        ws.cell(row=row, column=5, value=entry.extra_quantity)
        ws.cell(row=row, column=6, value=entry.returned_quantity)
        ws.cell(row=row, column=7, value=entry.total_quantity)
        ws.cell(row=row, column=8, value=entry.amount)
    
    for col in range(1, 9):
        ws.column_dimensions[chr(64 + col)].width = 15
    
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer
