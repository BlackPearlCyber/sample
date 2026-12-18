from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    username: str
    role: str
    customer_id: Optional[int] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    role: str
    is_active: bool
    customer_id: Optional[int] = None
    language: str
    notification_preferences: str
    profile_photo: Optional[str] = None

    class Config:
        from_attributes = True

class AdminUserResponse(BaseModel):
    id: int
    email: str
    username: str
    role: str
    is_active: bool
    customer_id: Optional[int] = None
    customer_name: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AdminUserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    role: str
    customer_id: Optional[int] = None

class AdminUserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    role: Optional[str] = None
    customer_id: Optional[int] = None
    is_active: Optional[bool] = None

class AdminResetPasswordRequest(BaseModel):
    new_password: str
