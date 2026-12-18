from sqlalchemy import Column, Integer, Float, Date, DateTime, ForeignKey, String, Text, Enum as SAEnum
from sqlalchemy.sql import func
from app.database import Base
import enum

class ExtraRequestStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class ExtraRequest(Base):
    __tablename__ = "extra_requests"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    request_date = Column(Date, nullable=False)
    quantity = Column(Float, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(SAEnum(ExtraRequestStatus), default=ExtraRequestStatus.PENDING)
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
