from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime


class UserBase(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_verified: bool
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None


class PasswordReset(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)


class EmailVerification(BaseModel):
    token: str


class ImageUploadResponse(BaseModel):
    id: int
    filename: str
    status: str
    created_at: datetime


class ImageAnalysisResult(BaseModel):
    id: int
    original_filename: str
    status: str
    predicted_condition: Optional[str] = None
    confidence: Optional[float] = None
    created_at: datetime
    processed_at: Optional[datetime] = None
    download_url: Optional[str] = None


class ImageListResponse(BaseModel):
    images: list[ImageAnalysisResult]
    total: int


class AnalysisRequest(BaseModel):
    image_id: int


class AnalysisResponse(BaseModel):
    condition: str
    confidence: float
    message: str


class FeedbackRequest(BaseModel):
    email: EmailStr
    liked: str = Field(..., min_length=1, max_length=2000)
    improvement: str = Field(..., min_length=1, max_length=2000)


class FeedbackResponse(BaseModel):
    message: str
