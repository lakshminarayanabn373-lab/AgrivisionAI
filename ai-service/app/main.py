from __future__ import annotations

import asyncio
import logging
import os
from contextlib import asynccontextmanager
from io import BytesIO
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from PIL import Image, UnidentifiedImageError

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("agrivision.ai")

MODEL_ID = os.getenv("HF_MODEL_ID", "neghani/plantvillage-mobilenetv2")
MODEL_IS_LOCAL = Path(MODEL_ID).is_dir()
MODEL_REVISION = "local" if MODEL_IS_LOCAL else os.getenv("HF_MODEL_REVISION", "v1.0")
CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.5"))
MAX_IMAGE_BYTES = 8 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
Image.MAX_IMAGE_PIXELS = 20_000_000

classifier: Any | None = None
model_error: str | None = None


def load_classifier() -> Any:
    """Load the pinned, real PlantVillage classifier. Never substitute mock output."""
    from transformers import pipeline

    options = {"model": MODEL_ID, "device": -1}
    if not MODEL_IS_LOCAL:
        options["revision"] = MODEL_REVISION
    return pipeline("image-classification", **options)


@asynccontextmanager
async def lifespan(_: FastAPI):
    global classifier, model_error
    try:
        classifier = await asyncio.to_thread(load_classifier)
        model_error = None
        logger.info("Loaded crop model %s@%s", MODEL_ID, MODEL_REVISION)
    except Exception as exc:  # keep health/API available while clearly reporting model outage
        classifier = None
        model_error = type(exc).__name__
        logger.exception("Crop model could not be loaded")
    yield


app = FastAPI(title="AgriVision AI Service", version="2.0.0", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok" if classifier is not None else "model-unavailable",
        "service": "agrivision-ai",
        "model_ready": classifier is not None,
        "model_id": MODEL_ID,
        "model_revision": MODEL_REVISION,
    }


def parse_class_label(label: str) -> tuple[str, str]:
    parts = label.split("___", maxsplit=1)
    if len(parts) != 2:
        return "Unknown", label.replace("_", " ").strip()
    crop = parts[0].replace("_", " ").strip()
    disease = parts[1].replace("_", " ").strip()
    disease = " ".join(disease.split())
    if disease.lower() == "healthy":
        disease = "Healthy"
    return crop, disease


def guidance_for(crop: str, disease: str) -> dict[str, list[str]]:
    if disease.lower() == "healthy":
        return {
            "symptoms": ["The classifier matched the image to a healthy-leaf class."],
            "causes": ["This image result does not rule out early disease, nutrient stress, pests, or problems elsewhere on the plant."],
            "treatment": ["No disease treatment is suggested by this result.", "Continue checking new growth and both sides of leaves."],
            "prevention": ["Keep monitoring the crop and use clean tools.", "Retake a clear close-up if symptoms appear."],
        }
    return {
        "symptoms": [f"The image classifier matched this leaf to the {disease} class for {crop}.", "Compare the visible pattern with other leaves and check for similar symptoms across the crop."],
        "causes": ["The model predicts a PlantVillage image class; it cannot confirm the pathogen, cause, or field diagnosis from an image alone."],
        "treatment": ["Inspect several plants and both sides of affected leaves before taking action.", "If affected leaves are confirmed, remove only badly affected material and clean tools afterward.", "Ask a local agricultural extension officer to confirm the cause and locally suitable treatment. Do not apply a pesticide based only on this result."],
        "prevention": ["Avoid keeping foliage wet for long periods and improve airflow where practical.", "Use clean tools and monitor nearby plants for changes.", "Choose crop rotation or resistant varieties only when suitable for this crop and local conditions."],
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)) -> dict[str, Any]:
    if classifier is None:
        raise HTTPException(status_code=503, detail="The crop model is unavailable. Check AI service model setup and try again later.")
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP plant image.")

    content = await file.read(MAX_IMAGE_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be 8 MB or smaller.")

    try:
        with Image.open(BytesIO(content)) as opened:
            if opened.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP plant image.")
            if opened.width * opened.height > 20_000_000:
                raise HTTPException(status_code=413, detail="Image dimensions are too large. Choose a smaller photo.")
            opened.verify()
        # OpenCV decodes the validated bytes into BGR pixels. Convert to RGB for
        # the Hugging Face image processor, which applies the model's trained resize/normalization.
        bgr = cv2.imdecode(np.frombuffer(content, dtype=np.uint8), cv2.IMREAD_COLOR)
        if bgr is None:
            raise HTTPException(status_code=400, detail="The image could not be decoded. Choose a valid plant photo.")
        if bgr.shape[0] * bgr.shape[1] > 20_000_000:
            raise HTTPException(status_code=413, detail="Image dimensions are too large. Choose a smaller photo.")
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        image = Image.fromarray(rgb)
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, cv2.error):
        raise HTTPException(status_code=400, detail="The image could not be read. Choose a valid plant photo.") from None

    prediction = await run_in_threadpool(classifier, image, top_k=1)
    if not prediction:
        raise HTTPException(status_code=503, detail="The crop model did not return a prediction.")

    label = str(prediction[0]["label"])
    confidence = float(prediction[0]["score"])
    crop, disease = parse_class_label(label)
    return {
        "crop": crop,
        "disease": disease,
        "confidence": confidence,
        "uncertain": confidence < CONFIDENCE_THRESHOLD,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
        "severity": "not_assessed",
        "model_version": f"{MODEL_ID}@{MODEL_REVISION}",
        **guidance_for(crop, disease),
        "disclaimer": "Experimental PlantVillage classifier. It may be wrong on field photos and does not replace a local crop expert.",
    }
