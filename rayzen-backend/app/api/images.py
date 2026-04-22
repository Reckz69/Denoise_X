from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import base64
import cv2
import os
import shutil
import tempfile
from datetime import datetime
from typing import Optional

from ..schemas import ImageUploadResponse, ImageAnalysisResult, ImageListResponse, AnalysisRequest, AnalysisResponse
from ..services import create_image_record, get_image_by_id, get_user_images, count_user_images, update_image_status, delete_image, generate_stored_filename, get_image_by_id_public
from ..core import get_db, get_current_user_required, get_current_user, settings, redis_client

router = APIRouter(prefix="/images", tags=["Images"])

ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".dcm", ".dicom", ".PNG", ".JPG", ".JPEG", ".DCM", ".DICOM"}


def is_supported_xray_file(file: UploadFile) -> bool:
    extension = os.path.splitext(file.filename or "")[1]
    content_type = file.content_type or ""
    ext_lower = extension.lower()
    accept_all = {".png", ".jpg", ".jpeg", ".dcm", ".dicom"}
    return content_type.startswith("image/") or ext_lower in accept_all or extension in ALLOWED_IMAGE_EXTENSIONS


def media_type_for_file(path: str) -> str:
    extension = os.path.splitext(path)[1].lower()
    if extension in {".dcm", ".dicom"}:
        return "application/dicom"
    if extension in {".jpg", ".jpeg"}:
        return "image/jpeg"
    return "image/png"


def validate_xray_upload(file: UploadFile) -> None:
    if not is_supported_xray_file(file):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a PNG, JPG, DICOM, or standard image file"
        )

    if file.size and file.size > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds {settings.MAX_FILE_SIZE // (1024*1024)}MB limit"
        )


@router.post("/upload", response_model=ImageUploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user_required),
    db: Session = Depends(get_db)
):
    validate_xray_upload(file)
    
    stored_filename = generate_stored_filename(file.filename)
    file_path = os.path.join(settings.UPLOAD_DIR, "raw", stored_filename)
    
    os.makedirs(os.path.dirname(file_path), exist_ok=True)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    user_id = int(current_user["sub"])
    image = create_image_record(
        db,
        user_id=user_id,
        original_filename=file.filename,
        stored_filename=stored_filename
    )
    
    await redis_client.add_user_image(str(user_id), str(image.id), {
        "id": image.id,
        "filename": stored_filename,
        "original_filename": file.filename,
        "status": "pending",
        "created_at": str(image.created_at)
    })
    
    return ImageUploadResponse(
        id=image.id,
        filename=stored_filename,
        status=image.status,
        created_at=image.created_at
    )


@router.post("/preview")
async def preview_image(file: UploadFile = File(...)):
    import tempfile
    import pydicom
    import numpy as np
    
    suffix = os.path.splitext(file.filename or "")[1] or ".png"
    temp_path = None
    
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
            temp_path = temp_file.name
            shutil.copyfileobj(file.file, temp_file)
        
        if suffix.lower() in {".dcm", ".dicom"}:
            dicom_data = pydicom.dcmread(temp_path)
            pixel_array = dicom_data.pixel_array.astype(np.float32)
            max_pixel = float(pixel_array.max())
            if max_pixel > 0:
                pixel_array = (np.maximum(pixel_array, 0) / max_pixel) * 255.0
            raw_img = np.uint8(pixel_array)
            if hasattr(dicom_data, "PhotometricInterpretation") and dicom_data.PhotometricInterpretation == "MONOCHROME1":
                raw_img = cv2.bitwise_not(raw_img)
        else:
            raw_img = cv2.imread(temp_path, cv2.IMREAD_GRAYSCALE)
            if raw_img is None:
                raise ValueError("Could not read image")
        
        _, encoded = cv2.imencode(".png", raw_img)
        preview_base64 = base64.b64encode(encoded.tobytes()).decode("utf-8")
        
        return {"preview_base64": preview_base64}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Preview failed: {str(e)}"
        )
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


@router.post("/enhance/public")
async def enhance_public_image(file: UploadFile = File(...)):
    validate_xray_upload(file)

    suffix = os.path.splitext(file.filename or "")[1] or ".png"
    temp_path = None
    input_png_path = None

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
            temp_path = temp_file.name
            shutil.copyfileobj(file.file, temp_file)

        from app.services.ml_service import predict
        import pydicom
        import numpy as np

        if suffix.lower() in {".dcm", ".dicom"}:
            dicom_data = pydicom.dcmread(temp_path)
            pixel_array = dicom_data.pixel_array.astype(np.float32)
            max_pixel = float(pixel_array.max())
            if max_pixel > 0:
                pixel_array = (np.maximum(pixel_array, 0) / max_pixel) * 255.0
            raw_img = np.uint8(pixel_array)
            if hasattr(dicom_data, "PhotometricInterpretation") and dicom_data.PhotometricInterpretation == "MONOCHROME1":
                raw_img = cv2.bitwise_not(raw_img)
            with tempfile.NamedTemporaryFile(delete=False, suffix=".png") as input_file:
                cv2.imwrite(input_file.name, raw_img)
                input_png_path = input_file.name
        else:
            raw_img = cv2.imread(temp_path, cv2.IMREAD_GRAYSCALE)
            if raw_img is None:
                raise ValueError("Could not read image")
            with tempfile.NamedTemporaryFile(delete=False, suffix=".png") as input_file:
                cv2.imwrite(input_file.name, raw_img)
                input_png_path = input_file.name

        result = await predict(input_png_path or temp_path)
        success_out, encoded_output = cv2.imencode(".png", result["final_image"])
        success_noise, encoded_noise = cv2.imencode(".png", result["residual_map"])

        if not success_out:
            raise RuntimeError("Enhanced image could not be encoded")

        if input_png_path:
            raw_png = cv2.imread(input_png_path)
            _, raw_encoded = cv2.imencode(".png", raw_png)
            input_base64 = base64.b64encode(raw_encoded.tobytes()).decode("utf-8")
        else:
            raw_img = cv2.imread(temp_path)
            _, raw_encoded = cv2.imencode(".png", raw_img)
            input_base64 = base64.b64encode(raw_encoded.tobytes()).decode("utf-8")

        return {
            "condition": result["condition"],
            "confidence": result["confidence"],
            "message": result["message"],
            "filename": f"enhanced_{os.path.splitext(file.filename or 'xray')[0]}.png",
            "input_base64": input_base64,
            "image_base64": base64.b64encode(encoded_output.tobytes()).decode("utf-8"),
            "noise_map_base64": base64.b64encode(encoded_noise.tobytes()).decode("utf-8"),
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Enhancement failed: {str(e)}"
        )
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
        if input_png_path and os.path.exists(input_png_path):
            os.remove(input_png_path)


@router.get("/", response_model=ImageListResponse)
async def list_images(
    skip: int = 0,
    limit: int = 50,
    current_user: dict = Depends(get_current_user_required),
    db: Session = Depends(get_db)
):
    user_id = int(current_user["sub"])
    images = get_user_images(db, user_id, skip, limit)
    total = count_user_images(db, user_id)
    
    image_list = [
        ImageAnalysisResult(
            id=img.id,
            original_filename=img.original_filename,
            status=img.status,
            predicted_condition=img.predicted_condition,
            confidence=float(img.confidence) if img.confidence else None,
            created_at=img.created_at,
            processed_at=img.processed_at,
            download_url=f"/api/v1/images/{img.id}/download" if img.processed_filename else None
        )
        for img in images
    ]
    
    return ImageListResponse(images=image_list, total=total)


@router.get("/{image_id}", response_model=ImageAnalysisResult)
async def get_image(
    image_id: int,
    current_user: dict = Depends(get_current_user_required),
    db: Session = Depends(get_db)
):
    user_id = int(current_user["sub"])
    image = get_image_by_id(db, image_id, user_id)
    
    if not image:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found"
        )
    
    return ImageAnalysisResult(
        id=image.id,
        original_filename=image.original_filename,
        status=image.status,
        predicted_condition=image.predicted_condition,
        confidence=float(image.confidence) if image.confidence else None,
        created_at=image.created_at,
        processed_at=image.processed_at,
        download_url=f"/api/v1/images/{image.id}/download" if image.processed_filename else None
    )


@router.get("/{image_id}/download")
async def download_image(
    image_id: int,
    processed: bool = False,
    current_user: Optional[dict] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user:
        user_id = int(current_user["sub"])
        image = get_image_by_id(db, image_id, user_id)
    else:
        image = get_image_by_id_public(db, image_id)
    
    if not image:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found"
        )
    
    if processed and not image.processed_filename:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Processed image not available"
        )
    
    filename = image.processed_filename if processed else image.stored_filename
    directory = "processed" if processed else "raw"
    file_path = os.path.join(settings.UPLOAD_DIR, directory, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )
    
    return FileResponse(
        file_path,
        media_type=media_type_for_file(file_path),
        filename=filename if processed else image.original_filename
    )


@router.delete("/{image_id}", response_model=dict)
async def delete_image_endpoint(
    image_id: int,
    current_user: dict = Depends(get_current_user_required),
    db: Session = Depends(get_db)
):
    user_id = int(current_user["sub"])
    success = delete_image(db, image_id, user_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found"
        )
    
    await redis_client.remove_user_image(str(user_id), str(image_id))
    
    return {"message": "Image deleted successfully"}


@router.post("/analyze/{image_id}", response_model=AnalysisResponse)
async def analyze_image(
    image_id: int,
    current_user: dict = Depends(get_current_user_required),
    db: Session = Depends(get_db)
):
    user_id = int(current_user["sub"])
    image = get_image_by_id(db, image_id, user_id)
    
    if not image:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found"
        )
    
    if image.status == "processing":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image is already being processed"
        )
    
    update_image_status(db, image_id, "processing")
    
    try:
        result = await process_image_with_model(image_id, image.stored_filename, user_id)
        
        processed_filename = f"processed_{os.path.splitext(image.stored_filename)[0]}.png"
        processed_path = os.path.join(settings.UPLOAD_DIR, "processed", processed_filename)
        os.makedirs(os.path.dirname(processed_path), exist_ok=True)

        if not cv2.imwrite(processed_path, result["final_image"]):
            raise RuntimeError("Enhanced image could not be saved")
        
        update_image_status(
            db, image_id, "completed",
            predicted_condition=result["condition"],
            confidence=result["confidence"],
            processed_filename=processed_filename
        )
        
        await redis_client.add_user_image(str(user_id), str(image_id), {
            "id": image_id,
            "status": "completed",
            "condition": result["condition"],
            "confidence": result["confidence"],
            "message": result["message"],
            "processed_at": str(datetime.utcnow())
        })
        
        return AnalysisResponse(
            condition=result["condition"],
            confidence=result["confidence"],
            message=result["message"]
        )
        
    except Exception as e:
        update_image_status(db, image_id, "failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Enhancement failed: {str(e)}"
        )


async def process_image_with_model(image_id: int, filename: str, user_id: int) -> dict:
    from app.services.ml_service import predict
    
    file_path = os.path.join(settings.UPLOAD_DIR, "raw", filename)
    result = await predict(file_path)
    
    return {
        "condition": result["condition"],
        "confidence": result["confidence"],
        "message": result["message"],
        "final_image": result["final_image"],
    }
