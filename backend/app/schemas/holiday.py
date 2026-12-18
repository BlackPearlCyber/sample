from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class HolidayCreate(BaseModel):
    customer_id: int
    start_date: date
    end_date: date
    reason: Optional[str] = None

class HolidayResponse(BaseModel):
    id: int
    customer_id: int
    start_date: date
    end_date: date
    reason: Optional[str]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
