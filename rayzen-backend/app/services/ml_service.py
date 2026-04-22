import os
from typing import Any

import cv2
import numpy as np
import pydicom
import tensorflow as tf

from app.core.config import settings


MODEL_PATH = settings.MODEL_PATH
NOISE_THRESHOLD = float(os.getenv("NOISE_THRESHOLD", "8.0"))

model = None


def load_model():
    global model

    if model is None:
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Model file not found at {MODEL_PATH}. "
                "Place your Keras model in rayzen-backend/ml_models or set MODEL_PATH."
            )

        model = tf.keras.models.load_model(MODEL_PATH, compile=False)

    return model


def detect_noise_level(image_array: np.ndarray) -> float:
    edges = cv2.Canny(image_array, 50, 150)
    kernel = np.ones((5, 5), np.uint8)
    edge_mask = cv2.dilate(edges, kernel, iterations=1)
    flat_areas_mask = cv2.bitwise_not(edge_mask)

    blurred = cv2.medianBlur(image_array, 5)
    static_residual = cv2.absdiff(image_array, blurred)
    flat_noise = static_residual[flat_areas_mask == 255]

    if len(flat_noise) == 0:
        return 0.0

    return float(np.var(flat_noise))


def read_xray_image(image_path: str) -> np.ndarray:
    extension = os.path.splitext(image_path)[1].lower()

    if extension in {".dcm", ".dicom"}:
        dicom_data = pydicom.dcmread(image_path)
        pixel_array = dicom_data.pixel_array.astype(np.float32)
        max_pixel = float(pixel_array.max())

        if max_pixel <= 0:
            raise ValueError("DICOM image has no usable pixel intensity data.")

        pixel_array = (np.maximum(pixel_array, 0) / max_pixel) * 255.0
        raw_img = np.uint8(pixel_array)

        if (
            hasattr(dicom_data, "PhotometricInterpretation")
            and dicom_data.PhotometricInterpretation == "MONOCHROME1"
        ):
            raw_img = cv2.bitwise_not(raw_img)

        return raw_img

    raw_img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if raw_img is None:
        raise ValueError("Image could not be loaded. Check the file path.")

    h, w = raw_img.shape
    if h < 64 or w < 64:
        raise ValueError(
            f"Image too small ({w}x{h}). Please upload an X-ray image "
            "(DICOM, PNG, or JPEG) of at least 64x64 pixels."
        )

    return raw_img


def enhance_xray_image(
    image_path: str,
    ai_model: Any,
    noise_threshold: float = NOISE_THRESHOLD,
) -> dict[str, Any]:
    raw_img = read_xray_image(image_path)
    h, w = raw_img.shape

    noise_variance = detect_noise_level(raw_img)

    if noise_variance > noise_threshold:
        routing_message = (
            f"Heavy scatter detected (variance: {noise_variance:.1f}). "
            "AI denoising applied."
        )

        pad_h = (256 - h % 256) % 256
        pad_w = (256 - w % 256) % 256
        padded_img = np.pad(raw_img, ((0, pad_h), (0, pad_w)), mode="reflect")
        new_h, new_w = padded_img.shape

        denoised_padded = np.zeros_like(padded_img, dtype=np.float32)

        for i in range(0, new_h, 256):
            for j in range(0, new_w, 256):
                patch = padded_img[i : i + 256, j : j + 256] / 255.0
                patch_input = np.expand_dims(patch, axis=(0, -1))
                prediction = ai_model.predict(patch_input, verbose=0)[0, :, :, 0]
                denoised_padded[i : i + 256, j : j + 256] = prediction

        denoised_float = denoised_padded[:h, :w]
        unet_output = np.clip(denoised_float * 255.0, 0, 255).astype(np.uint8)

        residual_map = cv2.absdiff(raw_img, unet_output)
        _, pure_noise = cv2.threshold(residual_map, 4, 255, cv2.THRESH_TOZERO)
        residual_visual = np.clip(pure_noise * 4, 0, 255).astype(np.uint8)
    else:
        routing_message = (
            f"Clean digital scan detected (variance: {noise_variance:.1f}). "
            "AI denoising bypassed to preserve detail."
        )
        unet_output = raw_img.copy()
        residual_visual = np.zeros_like(raw_img)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    contrast_enhanced = clahe.apply(unet_output)

    beta = 10
    brightened = cv2.convertScaleAbs(contrast_enhanced, alpha=1.1, beta=beta)

    smoothed = cv2.GaussianBlur(brightened, (3, 3), 0.5)
    final_output = cv2.addWeighted(brightened, 0.7, smoothed, 0.3, 0)

    return {
        "condition": "Enhanced",
        "confidence": round(noise_variance, 2),
        "noise_variance": round(noise_variance, 2),
        "message": routing_message,
        "raw_image": raw_img,
        "unet_image": unet_output,
        "residual_map": residual_visual,
        "final_image": final_output,
    }


async def predict(image_path: str) -> dict[str, Any]:
    try:
        return enhance_xray_image(image_path, load_model())
    except ValueError as e:
        error_msg = str(e)
        if "does not support image input" in error_msg:
            raise ValueError(
                "This image format is not supported. Please upload a valid "
                "X-ray image (DICOM, PNG, JPEG). Screenshots are not supported."
            )
        raise ValueError(error_msg)
    except Exception as e:
        error_msg = str(e)
        if "does not support image input" in error_msg:
            raise ValueError(
                "This image format is not supported. Please upload a valid "
                "X-ray image (DICOM, PNG, JPEG). Screenshots are not supported."
            )
        raise ValueError(
            f"Model inference failed. Please ensure you're uploading a valid "
            f"X-ray image (DICOM, PNG, or JPEG). Error: {error_msg}"
        )
