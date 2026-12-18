from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Text, Boolean, Enum as SAEnum
from sqlalchemy.sql import func
from app.database import Base
import enum

class InvoiceType(str, enum.Enum):
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"
    YEARLY = "yearly"

class InvoiceStatus(str, enum.Enum):
    PENDING = "pending"
    PAID = "paid"
    PARTIAL = "partial"
    OVERDUE = "overdue"

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(100), unique=True, nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    invoice_type = Column(SAEnum(InvoiceType), default=InvoiceType.MONTHLY)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    total_amount = Column(Float, default=0.0)
    paid_amount = Column(Float, default=0.0)
    pending_amount = Column(Float, default=0.0)
    status = Column(SAEnum(InvoiceStatus), default=InvoiceStatus.PENDING)
    gst_applicable = Column(Boolean, default=False)
    gst_percentage = Column(Float, default=0.0)
    gst_amount = Column(Float, default=0.0)
    total_with_gst = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    pdf_url = Column(String(500), nullable=True)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
