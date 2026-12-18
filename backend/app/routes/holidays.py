from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import date
from app.database import get_db
from app.models.holiday import Holiday, HolidayStatus
from app.models.user import User
from app.schemas.holiday import HolidayCreate, HolidayResponse
from app.utils.auth import get_current_user, require_admin, log_activity

router = APIRouter(prefix="/api/holidays", tags=["Holidays"])

@router.get("", response_model=list[HolidayResponse])
def list_holidays(
    status: Optional[str] = Query(None),
    customer_id: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(Holiday)
    if status:
        query = query.filter(Holiday.status == status)
    if customer_id:
        query = query.filter(Holiday.customer_id == customer_id)
    return query.order_by(desc(Holiday.created_at)).offset(skip).limit(limit).all()

@router.get("/my-holidays", response_model=list[HolidayResponse])
def my_holidays(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    return db.query(Holiday).filter(
        Holiday.customer_id == current_user.customer_id
    ).order_by(desc(Holiday.created_at)).all()

@router.post("", response_model=HolidayResponse, status_code=201)
def request_holiday(data: HolidayCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_holiday = Holiday(**data.model_dump())
    db.add(db_holiday)
    db.commit()
    db.refresh(db_holiday)
    return db_holiday

@router.post("/request", response_model=HolidayResponse, status_code=201)
def customer_request_holiday(data: HolidayCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    holiday = Holiday(
        customer_id=current_user.customer_id,
        start_date=data.start_date,
        end_date=data.end_date,
        reason=data.reason
    )
    db.add(holiday)
    db.commit()
    db.refresh(holiday)
    return holiday

@router.put("/{holiday_id}/approve")
def approve_holiday(holiday_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    holiday = db.query(Holiday).filter(Holiday.id == holiday_id).first()
    if not holiday:
        raise HTTPException(status_code=404, detail="Holiday not found")
    holiday.status = HolidayStatus.APPROVED
    holiday.approved_by = current_user.id
    db.commit()
    log_activity(db, current_user.id, "approve_holiday", "holiday", holiday_id)
    return {"message": "Holiday approved"}

@router.put("/{holiday_id}/reject")
def reject_holiday(holiday_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    holiday = db.query(Holiday).filter(Holiday.id == holiday_id).first()
    if not holiday:
        raise HTTPException(status_code=404, detail="Holiday not found")
    holiday.status = HolidayStatus.REJECTED
    holiday.approved_by = current_user.id
    db.commit()
    log_activity(db, current_user.id, "reject_holiday", "holiday", holiday_id)
    return {"message": "Holiday rejected"}
