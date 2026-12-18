from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class ExtraRequestCreate(BaseModel):
    customer_id: int
    request_date: date
    quantity: float
    reason: Optional[str] = None

class ExtraRequestResponse(BaseModel):
    id: int
    customer_id: int
    request_date: date
    quantity: float
    reason: Optional[str]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
