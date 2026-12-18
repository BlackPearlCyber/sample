from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text
from sqlalchemy.sql import func
from app.database import Base

class Settings(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    business_name = Column(String(200), default="முத்து செல்வி பால் பண்ணை")
    logo_url = Column(String(500), nullable=True)
    address = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    upi_id = Column(String(100), nullable=True)
    bank_name = Column(String(200), nullable=True)
    bank_account = Column(String(100), nullable=True)
    bank_ifsc = Column(String(50), nullable=True)
    invoice_footer = Column(Text, nullable=True)
    gst_enabled = Column(Boolean, default=False)
    gst_number = Column(String(50), nullable=True)
    gst_percentage = Column(Float, default=0.0)
    delivery_charge = Column(Float, default=0.0)
    currency = Column(String(10), default="₹")
    language = Column(String(10), default="en")
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
