from pydantic import BaseModel
from typing import Optional
from datetime import date

class ReportRequest(BaseModel):
    report_type: str = "daily"
    start_date: date
    end_date: date
    customer_id: Optional[int] = None
