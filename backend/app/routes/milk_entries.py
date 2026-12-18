from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import date, timedelta
from app.database import get_db
from app.models.milk_entry import MilkEntry
from app.models.customer import Customer
from app.models.user import User
from app.schemas.milk_entry import MilkEntryCreate, MilkEntryUpdate, MilkEntryResponse, BulkMilkEntryCreate
from app.utils.auth import get_current_user, require_admin
from app.utils.auth import log_activity
from app.services.invoice_service import auto_generate_daily_invoice

router = APIRouter(prefix="/api/milk-entries", tags=["Milk Entries"])

@router.get("", response_model=list[MilkEntryResponse])
def list_entries(
    customer_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(MilkEntry)
    if customer_id:
        query = query.filter(MilkEntry.customer_id == customer_id)
    if start_date:
        query = query.filter(MilkEntry.entry_date >= start_date)
    if end_date:
        query = query.filter(MilkEntry.entry_date <= end_date)
    return query.order_by(desc(MilkEntry.entry_date)).offset(skip).limit(limit).all()

@router.get("/my-entries", response_model=list[MilkEntryResponse])
def my_entries(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    query = db.query(MilkEntry).filter(MilkEntry.customer_id == current_user.customer_id)
    if start_date:
        query = query.filter(MilkEntry.entry_date >= start_date)
    if end_date:
        query = query.filter(MilkEntry.entry_date <= end_date)
    return query.order_by(desc(MilkEntry.entry_date)).offset(skip).limit(limit).all()

@router.post("/create", response_model=MilkEntryResponse, status_code=201)
def create_entry(data: MilkEntryCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    existing = db.query(MilkEntry).filter(
        MilkEntry.customer_id == data.customer_id,
        MilkEntry.entry_date == data.entry_date
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Entry already exists for this date")
    
    entry = MilkEntry(
        customer_id=data.customer_id,
        entry_date=data.entry_date,
        morning_quantity=data.morning_quantity,
        evening_quantity=data.evening_quantity,
        extra_quantity=data.extra_quantity,
        returned_quantity=data.returned_quantity,
        price_per_liter=customer.price_per_liter
    )
    entry.total_quantity = entry.morning_quantity + entry.evening_quantity + entry.extra_quantity - entry.returned_quantity
    entry.amount = entry.total_quantity * entry.price_per_liter
    entry.created_by = current_user.id
    db.add(entry)
    db.commit()
    db.refresh(entry)
    auto_generate_daily_invoice(db, data.customer_id, data.entry_date)
    log_activity(db, current_user.id, "create_milk_entry", "milk_entry", entry.id, f"Entry for customer {customer.name} on {data.entry_date}")
    return entry

@router.put("/{entry_id}", response_model=MilkEntryResponse)
def update_entry(entry_id: int, data: MilkEntryUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    entry = db.query(MilkEntry).filter(MilkEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    if data.morning_quantity is not None:
        entry.morning_quantity = data.morning_quantity
    if data.evening_quantity is not None:
        entry.evening_quantity = data.evening_quantity
    if data.extra_quantity is not None:
        entry.extra_quantity = data.extra_quantity
    if data.returned_quantity is not None:
        entry.returned_quantity = data.returned_quantity
    if data.notes is not None:
        entry.notes = data.notes
    
    entry.total_quantity = entry.morning_quantity + entry.evening_quantity + entry.extra_quantity - entry.returned_quantity
    entry.amount = entry.total_quantity * entry.price_per_liter
    db.commit()
    db.refresh(entry)
    auto_generate_daily_invoice(db, entry.customer_id, entry.entry_date)
    return entry

@router.delete("/{entry_id}")
def delete_entry(entry_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    entry = db.query(MilkEntry).filter(MilkEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(entry)
    db.commit()
    return {"message": "Entry deleted successfully"}

@router.post("/bulk-create")
def bulk_create_entries(data: BulkMilkEntryCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    created = []
    for entry_data in data.entries:
        customer = db.query(Customer).filter(Customer.id == entry_data.customer_id).first()
        if not customer:
            continue
        existing = db.query(MilkEntry).filter(
            MilkEntry.customer_id == entry_data.customer_id,
            MilkEntry.entry_date == entry_data.entry_date
        ).first()
        if existing:
            continue
        entry = MilkEntry(
            customer_id=entry_data.customer_id,
            entry_date=entry_data.entry_date,
            morning_quantity=entry_data.morning_quantity,
            evening_quantity=entry_data.evening_quantity,
            extra_quantity=entry_data.extra_quantity,
            returned_quantity=entry_data.returned_quantity,
            price_per_liter=customer.price_per_liter,
            created_by=current_user.id
        )
        entry.total_quantity = entry.morning_quantity + entry.evening_quantity + entry.extra_quantity - entry.returned_quantity
        entry.amount = entry.total_quantity * entry.price_per_liter
        db.add(entry)
        created.append(entry)
    db.commit()
    for entry in created:
        auto_generate_daily_invoice(db, entry.customer_id, entry.entry_date)
    return {"message": f"Created {len(created)} entries", "count": len(created)}
