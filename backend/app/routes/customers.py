from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from app.database import get_db
from app.models.customer import Customer
from app.models.user import User, UserRole
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerResponse
from app.utils.auth import get_current_user, require_admin, log_activity, get_password_hash
from app.services.customer_service import generate_customer_id

router = APIRouter(prefix="/api/customers", tags=["Customers"])

@router.get("", response_model=list[CustomerResponse])
def list_customers(
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    delivery_area: Optional[str] = Query(None),
    milk_type: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(Customer)
    if search:
        query = query.filter(
            Customer.name.ilike(f"%{search}%") |
            Customer.mobile.ilike(f"%{search}%") |
            Customer.customer_id.ilike(f"%{search}%")
        )
    if is_active is not None:
        query = query.filter(Customer.is_active == is_active)
    if delivery_area:
        query = query.filter(Customer.delivery_area == delivery_area)
    if milk_type:
        query = query.filter(Customer.milk_type == milk_type)
    return query.order_by(desc(Customer.id)).offset(skip).limit(limit).all()

@router.get("/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.post("", response_model=CustomerResponse, status_code=201)
def create_customer(data: CustomerCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")

    email = data.email or f"{data.username}@example.com"
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already exists")

    customer_data = data.model_dump(exclude={"username", "password", "email"})
    customer = Customer(**customer_data)
    customer.customer_id = generate_customer_id(db)
    customer.created_by = current_user.id
    db.add(customer)
    db.flush()

    user = User(
        email=email,
        username=data.username,
        hashed_password=get_password_hash(data.password),
        role=UserRole.CUSTOMER,
        is_active=True,
        customer_id=customer.id,
    )
    db.add(user)
    db.commit()
    db.refresh(customer)
    log_activity(db, current_user.id, "create_customer", "customer", customer.id, f"Created customer: {customer.name}")
    return customer

@router.put("/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: int, data: CustomerUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(customer, key, val)
    db.commit()
    db.refresh(customer)
    log_activity(db, current_user.id, "update_customer", "customer", customer.id, f"Updated customer: {customer.name}")
    return customer

@router.delete("/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    db.delete(customer)
    db.commit()
    log_activity(db, current_user.id, "delete_customer", "customer", customer_id, f"Deleted customer: {customer.name}")
    return {"message": "Customer deleted successfully"}

@router.get("/customer/my-profile", response_model=CustomerResponse)
def get_my_profile(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not current_user.customer_id:
        raise HTTPException(status_code=400, detail="No customer profile linked")
    customer = db.query(Customer).filter(Customer.id == current_user.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer
