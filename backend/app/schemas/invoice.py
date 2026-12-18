from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class InvoiceResponse(BaseModel):
    id: int
    invoice_number: str
    customer_id: int
    invoice_type: str
    period_start: date
    period_end: date
    total_amount: float
    paid_amount: float
    pending_amount: float
    status: str
    gst_applicable: bool
    gst_percentage: float
    gst_amount: float
    total_with_gst: float
    notes: Optional[str]
    pdf_url: Optional[str]
    generated_at: datetime

    class Config:
        from_attributes = True

class InvoiceGenerateRequest(BaseModel):
    customer_id: int
    invoice_type: str = "monthly"
    period_start: date
    period_end: date
    gst_applicable: bool = False

class BulkPdfRequest(BaseModel):
    invoice_ids: list[int]
