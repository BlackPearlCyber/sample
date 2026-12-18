from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from app.database import get_db
from app.models.extra_request import ExtraRequest, ExtraRequestStatus
from app.models.milk_entry import MilkEntry
from app.models.customer import Customer
from app.models.user import User
from app.schemas.extra_request import ExtraRequestCreate, ExtraRequestResponse
from app.utils.auth import get_current_user, require_admin, log_activity

router = APIRouter(prefix="/api/extra-requests", tags=["Extra Requests"])

@router.get("", response_model=list[ExtraRequestResponse])
def list_extra_requests(
    status: Optional[str] = Query(None),
    customer_id: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(ExtraRequest)
    if status:
        query = query.filter(ExtraRequest.status == status)
    if customer_id:
        query = query.filter(ExtraRequest.customer_id == customer_id)
    return query.order_by(desc(ExtraRequest.created_at)).offset(skip).limit(limit).all()

@router.get("/my-requests", response_model=list[ExtraRequestResponse])
def my_extra_requests(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    return db.query(ExtraRequest).filter(
        ExtraRequest.customer_id == current_user.customer_id
    ).order_by(desc(ExtraRequest.created_at)).all()

@router.post("/request", response_model=ExtraRequestResponse, status_code=201)
def customer_request_extra(data: ExtraRequestCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    request = ExtraRequest(
        customer_id=current_user.customer_id,
        request_date=data.request_date,
        quantity=data.quantity,
        reason=data.reason
    )
    db.add(request)
    db.commit()
    db.refresh(request)
    return request

@router.put("/{request_id}/approve")
def approve_extra_request(request_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    request = db.query(ExtraRequest).filter(ExtraRequest.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    request.status = ExtraRequestStatus.APPROVED
    request.approved_by = current_user.id
    
    entry = db.query(MilkEntry).filter(
        MilkEntry.customer_id == request.customer_id,
        MilkEntry.entry_date == request.request_date
    ).first()
    if entry:
        entry.extra_quantity += request.quantity
        entry.total_quantity = entry.morning_quantity + entry.evening_quantity + entry.extra_quantity - entry.returned_quantity
        entry.amount = entry.total_quantity * entry.price_per_liter
    
    db.commit()
    log_activity(db, current_user.id, "approve_extra_request", "extra_request", request_id)
    return {"message": "Extra milk request approved"}

@router.put("/{request_id}/reject")
def reject_extra_request(request_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    request = db.query(ExtraRequest).filter(ExtraRequest.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    request.status = ExtraRequestStatus.REJECTED
    request.approved_by = current_user.id
    db.commit()
    return {"message": "Extra milk request rejected"}
