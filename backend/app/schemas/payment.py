from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class PaymentCreate(BaseModel):
    customer_id: int
    invoice_id: int
    amount: float
    payment_date: date
    payment_method: str = "cash"
    remarks: Optional[str] = None

class PaymentResponse(BaseModel):
    id: int
    customer_id: int
    invoice_id: Optional[int]
    amount: float
    payment_date: date
    payment_method: str
    remarks: Optional[str]
    receipt_number: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
