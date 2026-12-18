from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database import get_db
from app.models.activity_log import ActivityLog
from app.models.user import User
from app.utils.auth import get_current_user, require_admin

router = APIRouter(prefix="/api/activity-logs", tags=["Activity Logs"])

@router.get("")
def list_logs(skip: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=500), db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    logs = db.query(ActivityLog).order_by(desc(ActivityLog.created_at)).offset(skip).limit(limit).all()
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "details": log.details,
            "created_at": str(log.created_at)
        }
        for log in logs
    ]
