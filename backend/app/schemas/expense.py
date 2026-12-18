from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class ExpenseCreate(BaseModel):
    category: str
    amount: float
    expense_date: date
    description: Optional[str] = None

class ExpenseResponse(BaseModel):
    id: int
    category: str
    amount: float
    expense_date: date
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
