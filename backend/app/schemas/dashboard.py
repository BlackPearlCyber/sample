from pydantic import BaseModel
from typing import Optional

class AdminDashboardResponse(BaseModel):
    today_milk_delivered: float = 0
    today_income: float = 0
    monthly_income: float = 0
    monthly_pending: float = 0
    total_customers: int = 0
    active_customers: int = 0
    new_customers_this_month: int = 0
    monthly_expenses: float = 0
    profit: float = 0
    recent_payments: list = []
    pending_customers: list = []

class CustomerDashboardResponse(BaseModel):
    today_milk: float = 0
    monthly_milk: float = 0
    current_bill: float = 0
    pending_amount: float = 0
    last_payment: Optional[dict] = None
    current_price_per_liter: float = 0
    delivery_status: str = "active"
