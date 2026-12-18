from sqlalchemy import Column, Integer, Float, Date, DateTime, ForeignKey, String, Text, Enum as SAEnum
from sqlalchemy.sql import func
from app.database import Base
import enum

class ExpenseCategory(str, enum.Enum):
    COW_FEED = "cow_feed"
    MEDICINE = "medicine"
    ELECTRICITY = "electricity"
    TRANSPORT = "transport"
    SALARY = "salary"
    MAINTENANCE = "maintenance"
    OTHER = "other"

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(SAEnum(ExpenseCategory), nullable=False)
    amount = Column(Float, nullable=False)
    expense_date = Column(Date, nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
