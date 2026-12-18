from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.customer import Customer
from app.models.user import User, UserRole
from app.schemas.auth import AdminUserCreate, AdminUserResponse, AdminUserUpdate, AdminResetPasswordRequest
from app.utils.auth import require_admin, get_password_hash, log_activity

router = APIRouter(prefix="/api/users", tags=["Users"])

def serialize_user(user: User, db: Session):
    customer_name = None
    if user.customer_id:
        customer = db.query(Customer).filter(Customer.id == user.customer_id).first()
        customer_name = customer.name if customer else None
    return AdminUserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        role=user.role.value if hasattr(user.role, "value") else user.role,
        is_active=user.is_active,
        customer_id=user.customer_id,
        customer_name=customer_name,
        created_at=user.created_at,
    )

@router.get("", response_model=list[AdminUserResponse])
def list_users(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    users = db.query(User).order_by(User.id.desc()).all()
    return [serialize_user(user, db) for user in users]

@router.post("", response_model=AdminUserResponse, status_code=201)
def create_user(data: AdminUserCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    role = data.role.lower()
    if role not in {UserRole.ADMIN.value, UserRole.CUSTOMER.value}:
        raise HTTPException(status_code=400, detail="Invalid role")
    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    if role == UserRole.CUSTOMER.value and data.customer_id:
        customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
        if not customer:
            raise HTTPException(status_code=404, detail="Customer not found")
        if db.query(User).filter(User.customer_id == data.customer_id).first():
            raise HTTPException(status_code=400, detail="Customer already linked to another user")

    user = User(
        email=data.email,
        username=data.username,
        hashed_password=get_password_hash(data.password),
        role=UserRole(role),
        is_active=True,
        customer_id=data.customer_id if role == UserRole.CUSTOMER.value else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    log_activity(db, current_user.id, "create_user", "user", user.id, f"Created user: {user.username}")
    return serialize_user(user, db)

@router.put("/{user_id}", response_model=AdminUserResponse)
def update_user(user_id: int, data: AdminUserUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updates = data.model_dump(exclude_unset=True)
    if "username" in updates and updates["username"] != user.username:
        if db.query(User).filter(User.username == updates["username"]).first():
            raise HTTPException(status_code=400, detail="Username already exists")
    if "email" in updates and updates["email"] != user.email:
        if db.query(User).filter(User.email == updates["email"]).first():
            raise HTTPException(status_code=400, detail="Email already exists")
    if "role" in updates:
        role = updates["role"].lower()
        if role not in {UserRole.ADMIN.value, UserRole.CUSTOMER.value}:
            raise HTTPException(status_code=400, detail="Invalid role")
        user.role = UserRole(role)
        if role == UserRole.ADMIN.value:
            user.customer_id = None
    if "customer_id" in updates:
        if (user.role.value if hasattr(user.role, "value") else user.role) != UserRole.CUSTOMER.value:
            user.customer_id = None
        elif updates["customer_id"] is not None:
            customer = db.query(Customer).filter(Customer.id == updates["customer_id"]).first()
            if not customer:
                raise HTTPException(status_code=404, detail="Customer not found")
            existing_user = db.query(User).filter(User.customer_id == updates["customer_id"], User.id != user.id).first()
            if existing_user:
                raise HTTPException(status_code=400, detail="Customer already linked to another user")
            user.customer_id = updates["customer_id"]
        else:
            user.customer_id = None
    if "is_active" in updates:
        if user.id == current_user.id and not updates["is_active"]:
            raise HTTPException(status_code=400, detail="You cannot deactivate your own account")
        user.is_active = updates["is_active"]
    if "email" in updates:
        user.email = updates["email"]
    if "username" in updates:
        user.username = updates["username"]

    db.commit()
    db.refresh(user)
    log_activity(db, current_user.id, "update_user", "user", user.id, f"Updated user: {user.username}")
    return serialize_user(user, db)

@router.put("/{user_id}/password")
def reset_user_password(user_id: int, data: AdminResetPasswordRequest, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = get_password_hash(data.new_password)
    db.commit()
    log_activity(db, current_user.id, "reset_password", "user", user.id, f"Reset password for user: {user.username}")
    return {"message": "Password reset successfully"}
