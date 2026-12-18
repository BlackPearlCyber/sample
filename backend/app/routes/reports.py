from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session
from datetime import date
from app.database import get_db
from app.models.user import User
from app.schemas.report import ReportRequest
from app.utils.auth import get_current_user, require_admin
from app.services.report_service import generate_report_data, export_to_excel
import json

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.post("/generate")
def generate_report(data: ReportRequest, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    result = generate_report_data(db, data.report_type, data.start_date, data.end_date, data.customer_id)
    return result

@router.get("/export/excel")
def export_excel(
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    buffer = export_to_excel(db, start_date, end_date)
    return Response(
        content=buffer.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=milk_report_{start_date}_{end_date}.xlsx"}
    )
