from pydantic import BaseModel
from typing import Optional

class SettingsUpdate(BaseModel):
    business_name: Optional[str] = None
    logo_url: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    upi_id: Optional[str] = None
    bank_name: Optional[str] = None
    bank_account: Optional[str] = None
    bank_ifsc: Optional[str] = None
    invoice_footer: Optional[str] = None
    gst_enabled: Optional[bool] = None
    gst_number: Optional[str] = None
    gst_percentage: Optional[float] = None
    delivery_charge: Optional[float] = None
    currency: Optional[str] = None
    language: Optional[str] = None

class SettingsResponse(BaseModel):
    id: int
    business_name: str
    logo_url: Optional[str]
    address: Optional[str]
    phone: Optional[str]
    email: Optional[str]
    upi_id: Optional[str]
    bank_name: Optional[str]
    bank_account: Optional[str]
    bank_ifsc: Optional[str]
    invoice_footer: Optional[str]
    gst_enabled: bool
    gst_number: Optional[str]
    gst_percentage: float
    delivery_charge: float
    currency: str
    language: str

    class Config:
        from_attributes = True
