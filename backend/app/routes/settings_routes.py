from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.settings import Settings
from app.models.milk_price import MilkPrice
from app.models.user import User
from app.schemas.settings import SettingsUpdate, SettingsResponse
from app.utils.auth import get_current_user, require_admin
from datetime import date

router = APIRouter(prefix="/api/settings", tags=["Settings"])

@router.get("", response_model=SettingsResponse)
def get_settings(db: Session = Depends(get_db)):
    settings = db.query(Settings).first()
    if not settings:
        settings = Settings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.put("", response_model=SettingsResponse)
def update_settings(data: SettingsUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    settings = db.query(Settings).first()
    if not settings:
        settings = Settings()
        db.add(settings)
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(settings, key, val)
    db.commit()
    db.refresh(settings)
    return settings

@router.get("/milk-prices")
def get_milk_prices(db: Session = Depends(get_db)):
    prices = db.query(MilkPrice).order_by(MilkPrice.effective_date.desc()).limit(100).all()
    return prices

@router.post("/milk-prices")
def set_milk_price(milk_type: str, price: float, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    mp = MilkPrice(milk_type=milk_type, price_per_liter=price, effective_date=date.today(), created_by=current_user.id)
    db.add(mp)
    db.commit()
    db.refresh(mp)
    return mp
