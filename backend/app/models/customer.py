from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from app.database import Base

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    mobile = Column(String(20), nullable=False)
    whatsapp = Column(String(20), nullable=True)
    address = Column(Text, nullable=True)
    delivery_area = Column(String(200), nullable=True)
    milk_type = Column(String(50), default="cow")
    price_per_liter = Column(Float, default=60.0)
    morning_quantity = Column(Float, default=0.0)
    evening_quantity = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
