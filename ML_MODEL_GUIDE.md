# ML Model Integration Guide for Rayzen

## Overview

Rayzen now uses a TensorFlow/Keras U-Net style model for X-ray denoising and clinical enhancement. The model runs in the FastAPI backend through:

```text
rayzen-backend/app/services/ml_service.py
```

The frontend uploads an X-ray, the backend saves the raw file, the Keras model enhances it, and the processed PNG is saved for download.

## Model Location

Place your saved Keras model here:

```text
rayzen-backend/ml_models/n2n_unet_best_weights04.keras
```

Avoid spaces in the filename. Rename files like:

```text
n2n_unet_best_weights04 (2).keras
```

to:

```text
n2n_unet_best_weights04.keras
```

The default model path is configured in:

```text
rayzen-backend/app/core/config.py
```

You can override it with:

```env
MODEL_PATH=ml_models/n2n_unet_best_weights04.keras
```

## Supported Inputs

- PNG
- JPG / JPEG
- DICOM `.dcm`
- DICOM `.dicom`

The backend reads DICOM pixel data with `pydicom`, normalizes it to 8-bit grayscale, fixes `MONOCHROME1` inversion, and then sends 256x256 patches through the model when the image appears noisy.

## Output

The backend keeps the existing API shape for now:

```json
{
  "condition": "Enhanced",
  "confidence": 12.34,
  "message": "Heavy scatter detected (variance: 12.3). AI denoising applied."
}
```

In this version, `confidence` stores the measured noise variance, not disease confidence.

The enhanced image is saved as:

```text
rayzen-backend/uploads/processed/processed_<stored-filename>.png
```

and can be downloaded through the existing processed-image download URL.

## Running The Backend

```bash
cd rayzen-backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

If the backend raises `Model file not found`, confirm the model exists at:

```text
rayzen-backend/ml_models/n2n_unet_best_weights04.keras
```
