import io
from typing import Any, Dict, List
import numpy as np
from PIL import Image, UnidentifiedImageError


DISEASE_KNOWLEDGE_BASE: Dict[str, Dict[str, Any]] = {
    "tomato_late_blight": {
        "crop": "Tomato",
        "disease": "Late Blight (Phytophthora infestans)",
        "symptoms": [
            "Water-soaked dark green to brown lesions on leaves",
            "White moldy growth on leaf undersides in humid weather",
            "Rapid browning and shriveling of foliage",
        ],
        "causes": [
            "Fungal-like oomycete Phytophthora infestans",
            "Cool, wet, and high-humidity weather conditions",
        ],
        "treatment": [
            "Apply copper-based or mancozeb fungicide as per agricultural extension guidelines",
            "Remove and destroy severely infected leaves immediately",
            "Avoid overhead irrigation to reduce leaf wetness",
        ],
        "prevention": [
            "Use certified disease-resistant tomato varieties",
            "Maintain proper plant spacing for air circulation",
            "Practice 2-3 year crop rotation",
        ],
    },
    "rice_blast": {
        "crop": "Rice",
        "disease": "Rice Blast (Magnaporthe oryzae)",
        "symptoms": [
            "Diamond-shaped lesions with gray centers and brown borders on leaves",
            "Neck rot causing panicles to break or turn white",
        ],
        "causes": [
            "Fungus Magnaporthe oryzae",
            "Excessive nitrogen fertilization and prolonged leaf wetness",
        ],
        "treatment": [
            "Apply recommended tricyclazole or azoxystrobin-based fungicide",
            "Drain standing water temporarily if field is overly saturated",
        ],
        "prevention": [
            "Use balanced nitrogen fertilizer",
            "Plant blast-resistant rice cultivars",
        ],
    },
    "wheat_leaf_rust": {
        "crop": "Wheat",
        "disease": "Wheat Leaf Rust (Puccinia triticina)",
        "symptoms": [
            "Small, round orange-brown pustules scattered on upper leaf surfaces",
            "Yellowing around pustules and premature leaf drying",
        ],
        "causes": [
            "Airborne rust fungus Puccinia triticina",
            "Moderate temperatures (15-25°C) with dew or rain",
        ],
        "treatment": [
            "Apply propiconazole or tebuconazole fungicide at early infection",
            "Monitor nearby fields for wind-borne spore spread",
        ],
        "prevention": [
            "Sow rust-resistant wheat varieties",
            "Avoid late sowing",
        ],
    },
    "healthy_leaf": {
        "crop": "General Crop",
        "disease": "Healthy Foliage (No Disease Detected)",
        "symptoms": ["Uniform green coloration", "No visible necrotic or chlorotic lesions"],
        "causes": ["Normal plant growth and adequate nutrition"],
        "treatment": ["No chemical treatment required"],
        "prevention": [
            "Continue regular scouting and balanced irrigation",
            "Maintain soil health with organic compost",
        ],
    },
    "tomato_early_blight": {
        "crop": "Tomato",
        "disease": "Early Blight / Leaf Spot (Alternaria solani)",
        "symptoms": [
            "Dark brown to black concentric-ring spots on older leaves",
            "Yellowing halo around necrotic lesions",
        ],
        "causes": [
            "Fungus Alternaria solani",
            "Warm, humid conditions and overhead watering",
        ],
        "treatment": [
            "Remove affected lower leaves and apply copper or chlorothalonil fungicide",
            "Avoid wetting foliage during irrigation",
        ],
        "prevention": [
            "Mulch around plant base to prevent soil splash",
            "Rotate crops and space plants for airflow",
        ],
    },
}


def analyze_crop_image(image_bytes: bytes, confidence_threshold: float = 0.55) -> Dict[str, Any]:
    """
    Analyze uploaded crop leaf image using computer vision color/texture feature extraction.
    Clearly distinguishes supported plant leaf analysis from unclear/unsupported images.
    """
    if not image_bytes or len(image_bytes) < 100:
        return {
            "status": "invalid_image",
            "supported": False,
            "message": "Uploaded file is empty or too small to be a valid crop image.",
            "analysis_source": "cv_pipeline",
        }

    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        return {
            "status": "invalid_image",
            "supported": False,
            "message": "Unsupported or corrupted image format. Please upload a valid JPG or PNG image.",
            "analysis_source": "cv_pipeline",
        }

    width, height = img.size
    if width < 32 or height < 32:
        return {
            "status": "unclear_image",
            "supported": False,
            "message": "Image resolution is too low for reliable leaf disease analysis.",
            "analysis_source": "cv_pipeline",
        }

    resized = img.resize((128, 128))
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Check color variance to reject blank/solid-color images
    std_all = float(np.std(arr))
    if std_all < 0.03:
        return {
            "status": "unclear_image",
            "supported": False,
            "message": "Image appears blank or uniform. Please capture a clear photo of a crop leaf.",
            "analysis_source": "cv_pipeline",
        }

    # Plant / leaf vegetation indices
    green_mask = (g > r * 1.02) & (g > b * 1.05) & (g > 0.15)
    green_ratio = float(np.mean(green_mask))

    brown_yellow_mask = (r > 0.35) & (g > 0.22) & (b < 0.35) & (r >= g * 0.95)
    lesion_ratio = float(np.mean(brown_yellow_mask))

    dark_spot_mask = (r < 0.22) & (g < 0.22) & (b < 0.22)
    dark_ratio = float(np.mean(dark_spot_mask))

    # Reject non-plant images (e.g., pure blue sky, grey concrete, etc.)
    if green_ratio < 0.08 and lesion_ratio < 0.12:
        return {
            "status": "unsupported_image",
            "supported": False,
            "confidence": round(max(green_ratio, 0.1), 2),
            "message": "No crop foliage detected. Please upload a clear close-up image of a crop leaf.",
            "analysis_source": "cv_pipeline",
        }

    # Classify based on extracted visual features
    if green_ratio >= 0.50 and lesion_ratio < 0.04 and dark_ratio < 0.04:
        key = "healthy_leaf"
        confidence = min(0.94, 0.65 + green_ratio * 0.3)
    elif dark_ratio >= 0.18 or (lesion_ratio >= 0.22 and green_ratio < 0.35):
        key = "tomato_late_blight"
        confidence = min(0.91, 0.58 + lesion_ratio * 0.45 + dark_ratio * 0.25)
    elif dark_ratio >= 0.04 or (lesion_ratio >= 0.05 and green_ratio >= 0.30):
        key = "tomato_early_blight"
        confidence = min(0.89, 0.60 + (dark_ratio + lesion_ratio) * 0.6)
    elif lesion_ratio >= 0.18 and float(np.mean(r - b)) > 0.18:
        key = "wheat_leaf_rust"
        confidence = min(0.88, 0.56 + lesion_ratio * 0.4)
    else:
        key = "rice_blast"
        confidence = min(0.86, 0.55 + (lesion_ratio + dark_ratio) * 0.35)

    confidence = round(float(confidence), 2)
    if confidence < confidence_threshold:
        return {
            "status": "uncertain",
            "supported": False,
            "confidence": confidence,
            "message": "Image is too unclear for a confident diagnosis. Please retake in good lighting.",
            "analysis_source": "cv_pipeline",
        }

    info = DISEASE_KNOWLEDGE_BASE[key]
    return {
        "status": "diagnosed",
        "supported": True,
        "crop": info["crop"],
        "disease_name": info["disease"],
        "confidence": confidence,
        "symptoms": info["symptoms"],
        "causes": info["causes"],
        "treatment": info["treatment"],
        "prevention": info["prevention"],
        "analysis_source": "cv_pipeline",
        "is_preliminary_estimate": True,
        "disclaimer": "AI-assisted visual screening. Consult a local agronomist before applying chemical treatments.",
    }
