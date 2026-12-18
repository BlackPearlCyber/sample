from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.dashboard import AdminDashboardResponse, CustomerDashboardResponse
from app.utils.auth import get_current_user, require_admin
from app.services.dashboard_service import get_admin_dashboard, get_chart_data
from app.services.customer_service import get_customer_stats

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/admin", response_model=AdminDashboardResponse)
def admin_dashboard(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    return get_admin_dashboard(db)

@router.get("/customer")
def customer_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    return get_customer_stats(db, current_user.customer_id)

@router.get("/charts")
def chart_data(
    chart_type: str = Query(...),
    period: str = Query("monthly"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    return get_chart_data(db, chart_type, period)
