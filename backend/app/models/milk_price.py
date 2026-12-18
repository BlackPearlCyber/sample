from sqlalchemy import Column, Integer, Float, Date, DateTime, ForeignKey, String
from sqlalchemy.sql import func
from app.database import Base

class MilkPrice(Base):
    __tablename__ = "milk_prices"

    id = Column(Integer, primary_key=True, index=True)
    milk_type = Column(String(50), nullable=False, index=True)
    price_per_liter = Column(Float, nullable=False)
    effective_date = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
