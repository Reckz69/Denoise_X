from sqlalchemy.orm import Session
from typing import Optional
import os
import uuid
from datetime import datetime
from ..models import ImageAnalysis
from ..core.config import settings


def create_image_record(db: Session, user_id: int, original_filename: str, stored_filename: str) -> ImageAnalysis:
    image = ImageAnalysis(
        user_id=user_id,
        original_filename=original_filename,
        stored_filename=stored_filename,
        status="pending"
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return image


def get_image_by_id(db: Session, image_id: int, user_id: int) -> Optional[ImageAnalysis]:
    return db.query(ImageAnalysis).filter(
        ImageAnalysis.id == image_id,
        ImageAnalysis.user_id == user_id
    ).first()


def get_image_by_id_public(db: Session, image_id: int) -> Optional[ImageAnalysis]:
    return db.query(ImageAnalysis).filter(ImageAnalysis.id == image_id).first()


def get_user_images(db: Session, user_id: int, skip: int = 0, limit: int = 50) -> list[ImageAnalysis]:
    return db.query(ImageAnalysis).filter(
        ImageAnalysis.user_id == user_id
    ).order_by(ImageAnalysis.created_at.desc()).offset(skip).limit(limit).all()


def count_user_images(db: Session, user_id: int) -> int:
    return db.query(ImageAnalysis).filter(ImageAnalysis.user_id == user_id).count()


def update_image_status(db: Session, image_id: int, status: str, predicted_condition: Optional[str] = None, confidence: Optional[float] = None, processed_filename: Optional[str] = None) -> Optional[ImageAnalysis]:
    image = db.query(ImageAnalysis).filter(ImageAnalysis.id == image_id).first()
    if not image:
        return None
    image.status = status
    if processed_filename:
        image.processed_filename = processed_filename
    if predicted_condition:
        image.predicted_condition = predicted_condition
    if confidence is not None:
        image.confidence = str(confidence)
    if status == "completed":
        image.processed_at = datetime.utcnow()
    db.commit()
    db.refresh(image)
    return image


def delete_image(db: Session, image_id: int, user_id: int) -> bool:
    image = get_image_by_id(db, image_id, user_id)
    if not image:
        return False
    
    raw_path = os.path.join(settings.UPLOAD_DIR, "raw", image.stored_filename)
    if os.path.exists(raw_path):
        os.remove(raw_path)
    
    if image.processed_filename:
        processed_path = os.path.join(settings.UPLOAD_DIR, "processed", image.processed_filename)
        if os.path.exists(processed_path):
            os.remove(processed_path)
    
    db.delete(image)
    db.commit()
    return True


def generate_stored_filename(original_filename: str) -> str:
    ext = os.path.splitext(original_filename)[1]
    return f"{uuid.uuid4()}{ext}"
