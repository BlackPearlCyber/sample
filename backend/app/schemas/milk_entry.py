from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class MilkEntryCreate(BaseModel):
    customer_id: int
    entry_date: date
    morning_quantity: float = 0.0
    evening_quantity: float = 0.0
    extra_quantity: float = 0.0
    returned_quantity: float = 0.0
    notes: Optional[str] = None

class MilkEntryUpdate(BaseModel):
    morning_quantity: Optional[float] = None
    evening_quantity: Optional[float] = None
    extra_quantity: Optional[float] = None
    returned_quantity: Optional[float] = None
    notes: Optional[str] = None

class MilkEntryResponse(BaseModel):
    id: int
    customer_id: int
    entry_date: date
    morning_quantity: float
    evening_quantity: float
    extra_quantity: float
    returned_quantity: float
    total_quantity: float
    price_per_liter: float
    amount: float
    is_holiday: int
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class BulkMilkEntryCreate(BaseModel):
    entries: list[MilkEntryCreate]
