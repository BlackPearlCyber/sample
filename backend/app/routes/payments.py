from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import date
from app.database import get_db
from app.models.payment import Payment
from app.models.customer import Customer
from app.models.invoice import Invoice, InvoiceStatus
from app.models.user import User
from app.schemas.payment import PaymentCreate, PaymentResponse
from app.utils.auth import get_current_user, require_admin, log_activity
from app.services.invoice_service import generate_invoice_number
import random
import string

router = APIRouter(prefix="/api/payments", tags=["Payments"])

def generate_receipt_number():
    return f"RCPT-{date.today().strftime('%Y%m%d')}-{random.randint(1000, 9999)}"

@router.get("", response_model=list[PaymentResponse])
def list_payments(
    customer_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(Payment)
    if customer_id:
        query = query.filter(Payment.customer_id == customer_id)
    if start_date:
        query = query.filter(Payment.payment_date >= start_date)
    if end_date:
        query = query.filter(Payment.payment_date <= end_date)
    return query.order_by(desc(Payment.payment_date)).offset(skip).limit(limit).all()

@router.get("/my-payments", response_model=list[PaymentResponse])
def my_payments(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    return db.query(Payment).filter(
        Payment.customer_id == current_user.customer_id
    ).order_by(desc(Payment.payment_date)).offset(skip).limit(limit).all()

@router.post("", response_model=PaymentResponse, status_code=201)
def create_payment(data: PaymentCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    payment = Payment(
        customer_id=data.customer_id,
        invoice_id=data.invoice_id,
        amount=data.amount,
        payment_date=data.payment_date,
        payment_method=data.payment_method,
        remarks=data.remarks,
        receipt_number=generate_receipt_number(),
        created_by=current_user.id
    )
    db.add(payment)
    
    invoice = db.query(Invoice).filter(Invoice.id == data.invoice_id).first()
    if invoice:
        invoice.paid_amount += data.amount
        invoice.pending_amount = max(0, invoice.total_with_gst - invoice.paid_amount)
        if invoice.pending_amount == 0:
            invoice.status = InvoiceStatus.PAID
        elif invoice.paid_amount > 0:
            invoice.status = InvoiceStatus.PARTIAL
    
    db.commit()
    db.refresh(payment)
    log_activity(db, current_user.id, "create_payment", "payment", payment.id, f"Payment ₹{data.amount} from {customer.name}")
    return payment

@router.get("/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment
