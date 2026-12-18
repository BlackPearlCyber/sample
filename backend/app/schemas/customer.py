from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CustomerCreate(BaseModel):
    name: str
    mobile: str
    whatsapp: Optional[str] = None
    address: Optional[str] = None
    delivery_area: Optional[str] = None
    milk_type: str = "cow"
    price_per_liter: float = 60.0
    morning_quantity: float = 0.0
    evening_quantity: float = 0.0
    notes: Optional[str] = None
    username: str
    password: str
    email: Optional[str] = None

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    mobile: Optional[str] = None
    whatsapp: Optional[str] = None
    address: Optional[str] = None
    delivery_area: Optional[str] = None
    milk_type: Optional[str] = None
    price_per_liter: Optional[float] = None
    morning_quantity: Optional[float] = None
    evening_quantity: Optional[float] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None

class CustomerResponse(BaseModel):
    id: int
    customer_id: str
    name: str
    mobile: str
    whatsapp: Optional[str]
    address: Optional[str]
    delivery_area: Optional[str]
    milk_type: str
    price_per_liter: float
    morning_quantity: float
    evening_quantity: float
    notes: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
