from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import date
from app.database import get_db
from app.models.invoice import Invoice
from app.models.customer import Customer
from app.models.user import User
from app.schemas.invoice import InvoiceResponse, InvoiceGenerateRequest, BulkPdfRequest
from app.utils.auth import get_current_user, require_admin
from app.services.invoice_service import generate_invoice, generate_pdf_invoice, generate_bulk_pdf, generate_monthly_invoices

router = APIRouter(prefix="/api/invoices", tags=["Invoices"])

@router.get("", response_model=list[InvoiceResponse])
def list_invoices(
    customer_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(Invoice)
    if customer_id:
        query = query.filter(Invoice.customer_id == customer_id)
    if status:
        query = query.filter(Invoice.status == status)
    return query.order_by(desc(Invoice.generated_at)).offset(skip).limit(limit).all()

@router.get("/my-invoices", response_model=list[InvoiceResponse])
def my_invoices(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    return db.query(Invoice).filter(
        Invoice.customer_id == current_user.customer_id
    ).order_by(desc(Invoice.generated_at)).all()

@router.post("/bulk-pdf")
def download_bulk_pdf(data: BulkPdfRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        if not current_user.customer_id:
            raise HTTPException(status_code=400, detail="No customer profile linked")
        own_ids = db.query(Invoice.id).filter(
            Invoice.id.in_(data.invoice_ids),
            Invoice.customer_id == current_user.customer_id
        ).all()
        own_ids = {r[0] for r in own_ids}
        for inv_id in data.invoice_ids:
            if inv_id not in own_ids:
                raise HTTPException(status_code=403, detail=f"Access denied to invoice {inv_id}")
    else:
        existing = db.query(Invoice.id).filter(Invoice.id.in_(data.invoice_ids)).all()
        existing_ids = {r[0] for r in existing}
        for inv_id in data.invoice_ids:
            if inv_id not in existing_ids:
                raise HTTPException(status_code=404, detail=f"Invoice {inv_id} not found")

    pdf_buffer = generate_bulk_pdf(db, data.invoice_ids)
    if not pdf_buffer:
        raise HTTPException(status_code=500, detail="Failed to generate PDF")

    return Response(
        content=pdf_buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="Invoices_Combined.pdf"'}
    )

@router.post("/generate", response_model=InvoiceResponse)
def create_invoice(data: InvoiceGenerateRequest, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    invoice = generate_invoice(db, data.customer_id, data.invoice_type, data.period_start, data.period_end, data.gst_applicable)
    if not invoice:
        raise HTTPException(status_code=400, detail="Failed to generate invoice")
    return invoice

@router.post("/generate-monthly")
def generate_all_monthly_invoices(
    year: int = Query(...),
    month: int = Query(..., ge=1, le=12),
    gst_applicable: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    invoices = generate_monthly_invoices(db, year, month, gst_applicable)
    return {"message": f"Generated {len(invoices)} monthly invoices", "count": len(invoices)}

@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(invoice_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.get("/{invoice_id}/pdf")
def download_invoice_pdf(invoice_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if current_user.role != "admin" and current_user.customer_id != invoice.customer_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    pdf_buffer = generate_pdf_invoice(db, invoice_id)
    if not pdf_buffer:
        raise HTTPException(status_code=500, detail="Failed to generate PDF")
    
    customer = db.query(Customer).filter(Customer.id == invoice.customer_id).first()
    safe_num = invoice.invoice_number.replace("/", "_")
    cust_name = customer.name.replace(" ", "_") if customer else "Unknown"
    start_str = invoice.period_start.strftime("%Y-%m-%d") if hasattr(invoice.period_start, "strftime") else str(invoice.period_start)
    filename = f"Invoice_{safe_num}_{cust_name}_{start_str}.pdf"
    return Response(
        content=pdf_buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
