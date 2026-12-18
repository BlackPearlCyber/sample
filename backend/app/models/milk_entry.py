from sqlalchemy import Column, Integer, Float, Date, DateTime, ForeignKey, String, Text
from sqlalchemy.sql import func
from app.database import Base

class MilkEntry(Base):
    __tablename__ = "milk_entries"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    entry_date = Column(Date, nullable=False, index=True)
    morning_quantity = Column(Float, default=0.0)
    evening_quantity = Column(Float, default=0.0)
    extra_quantity = Column(Float, default=0.0)
    returned_quantity = Column(Float, default=0.0)
    total_quantity = Column(Float, default=0.0)
    price_per_liter = Column(Float, default=0.0)
    amount = Column(Float, default=0.0)
    is_holiday = Column(Integer, default=0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
