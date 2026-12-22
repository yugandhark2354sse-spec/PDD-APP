from typing import Optional
from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware

from app.auth import AuthenticatedUser, get_current_user
from app.config import settings
from app.firebase_client import db_client
from app.ml.disease_detector import analyze_crop_image
from app.ml.price_predictor import CROP_BASELINES, SUPPORTED_MARKETS, predict_crop_prices
from app.schemas import (
    EnquiryCreate,
    MarketplaceProductCreate,
    MarketplaceProductUpdate,
    OrderCreate,
    OrderStatusUpdate,
    TradeListingCreate,
    TradeStatusUpdate,
    UserProfileCreate,
    UserProfileUpdate,
)
from app.weather_service import get_weather_advisory

app = FastAPI(
    title="AgroTrade API",
    description="Smart Farming Export & Import Management System Backend",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "AgroTrade API",
        "environment": settings.app_env,
        "database_mode": db_client.storage_mode,
        "firestore_connected": db_client.is_firestore_connected,
    }


# ---------------- User Profile & Auth ----------------
@app.get("/api/users/me")
async def get_my_profile(user: AuthenticatedUser = Depends(get_current_user)):
    profile = db_client.get_doc("users", user.uid)
    if not profile:
        return {
            "id": user.uid,
            "email": user.email,
            "full_name": user.name or "AgroTrade User",
            "role": "farmer",
            "location": "Chennai, Tamil Nadu",
            "language": "en",
            "notifications_enabled": True,
            "profile_exists": False,
        }
    profile["profile_exists"] = True
    return profile


@app.post("/api/users/me", status_code=status.HTTP_201_CREATED)
async def create_or_init_profile(
    payload: UserProfileCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    data = payload.model_dump()
    data["uid"] = user.uid
    data["email"] = payload.email or user.email
    data["updated_at"] = db_client.now_iso()
    existing = db_client.get_doc("users", user.uid)
    if not existing:
        data["created_at"] = db_client.now_iso()
    saved = db_client.set_doc("users", user.uid, data)
    return saved


@app.patch("/api/users/me")
async def update_my_profile(
    payload: UserProfileUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = db_client.now_iso()
    existing = db_client.get_doc("users", user.uid)
    if not existing:
        base = {
            "uid": user.uid,
            "email": user.email,
            "full_name": updates.get("full_name", user.name or "AgroTrade User"),
            "role": updates.get("role", "farmer"),
            "location": updates.get("location", "Chennai, Tamil Nadu"),
            "language": updates.get("language", "en"),
            "notifications_enabled": updates.get("notifications_enabled", True),
            "created_at": db_client.now_iso(),
        }
        base.update(updates)
        return db_client.set_doc("users", user.uid, base)
    return db_client.update_doc("users", user.uid, updates)


# ---------------- AI Crop Disease Detection ----------------
@app.post("/api/disease/detect")
async def detect_crop_disease(
    file: UploadFile = File(...),
    user: AuthenticatedUser = Depends(get_current_user),
):
    image_bytes = await file.read()
    result = analyze_crop_image(image_bytes, confidence_threshold=settings.model_confidence_threshold)

    if result.get("supported"):
        scan_id = db_client.new_id()
        record = {
            "user_id": user.uid,
            "filename": file.filename or "upload.jpg",
            "crop": result["crop"],
            "disease_name": result["disease_name"],
            "confidence": result["confidence"],
            "symptoms": result["symptoms"],
            "treatment": result["treatment"],
            "analysis_source": result["analysis_source"],
            "created_at": db_client.now_iso(),
        }
        db_client.set_doc("crop_scans", scan_id, record)
        result["scan_id"] = scan_id

    return result


@app.get("/api/disease/history")
async def get_disease_history(user: AuthenticatedUser = Depends(get_current_user)):
    scans = db_client.list_docs("crop_scans", filters={"user_id": user.uid})
    scans.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": scans}


# ---------------- Market Intelligence & ML Price Prediction ----------------
@app.get("/api/market/prices")
async def get_market_prices(
    crop: Optional[str] = Query(default=None),
    market: Optional[str] = Query(default=None),
):
    crops = [crop] if crop else list(CROP_BASELINES.keys())
    selected_market = market or SUPPORTED_MARKETS[0]
    items = []
    for c in crops:
        if c not in CROP_BASELINES:
            raise HTTPException(status_code=400, detail=f"Unsupported crop: {c}")
        pred = predict_crop_prices(c, selected_market, horizon_days=7)
        items.append({
            "crop": c,
            "market": selected_market,
            "unit": pred["unit"],
            "current_price": pred["current_price"],
            "estimated_7d_price": pred["predicted_prices"][-1]["estimated_price"],
            "is_estimate": True,
        })
    return {
        "supported_crops": list(CROP_BASELINES.keys()),
        "supported_markets": SUPPORTED_MARKETS,
        "items": items,
    }


@app.get("/api/market/predict")
async def get_price_prediction(
    crop: str = Query(...),
    market: str = Query(default="Chennai, Tamil Nadu"),
    horizon_days: int = Query(default=7, ge=1, le=30),
    user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        result = predict_crop_prices(crop=crop, market=market, horizon_days=horizon_days)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    pred_id = db_client.new_id()
    db_client.set_doc(
        "price_predictions",
        pred_id,
        {
            "user_id": user.uid,
            "crop": crop,
            "market": market,
            "current_price": result["current_price"],
            "predicted_end_price": result["predicted_prices"][-1]["estimated_price"],
            "horizon_days": horizon_days,
            "is_estimate": True,
            "created_at": db_client.now_iso(),
        },
    )
    result["prediction_id"] = pred_id
    return result


@app.get("/api/market/history")
async def get_prediction_history(user: AuthenticatedUser = Depends(get_current_user)):
    items = db_client.list_docs("price_predictions", filters={"user_id": user.uid})
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": items}


# ---------------- Weather Advisory ----------------
@app.get("/api/weather")
async def fetch_weather(
    location: Optional[str] = Query(default=None),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
):
    try:
        return await get_weather_advisory(location=location, lat=lat, lon=lon)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Weather service error: {exc}")


# ---------------- Agricultural Marketplace ----------------
@app.get("/api/marketplace/products")
async def list_marketplace_products(
    crop: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
):
    items = db_client.list_docs("marketplace_products")
    if crop:
        items = [p for p in items if crop.lower() in p.get("crop_name", "").lower()]
    if location:
        items = [p for p in items if location.lower() in p.get("location", "").lower()]
    if search:
        q = search.lower()
        items = [
            p for p in items
            if q in p.get("crop_name", "").lower()
            or q in p.get("location", "").lower()
            or q in p.get("description", "").lower()
        ]
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": items}


@app.post("/api/marketplace/products", status_code=status.HTTP_201_CREATED)
async def create_marketplace_product(
    payload: MarketplaceProductCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    prod_id = db_client.new_id()
    data = payload.model_dump()
    data["seller_id"] = user.uid
    data["seller_email"] = user.email
    data["created_at"] = db_client.now_iso()
    data["updated_at"] = db_client.now_iso()
    return db_client.set_doc("marketplace_products", prod_id, data)


@app.patch("/api/marketplace/products/{product_id}")
async def update_marketplace_product(
    product_id: str,
    payload: MarketplaceProductUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    existing = db_client.get_doc("marketplace_products", product_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Product listing not found.")
    if existing.get("seller_id") != user.uid:
        raise HTTPException(status_code=403, detail="You can only edit your own product listings.")
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = db_client.now_iso()
    return db_client.update_doc("marketplace_products", product_id, updates)


@app.delete("/api/marketplace/products/{product_id}")
async def delete_marketplace_product(
    product_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
):
    existing = db_client.get_doc("marketplace_products", product_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Product listing not found.")
    if existing.get("seller_id") != user.uid:
        raise HTTPException(status_code=403, detail="You can only delete your own product listings.")
    db_client.delete_doc("marketplace_products", product_id)
    return {"deleted": True, "id": product_id}


# ---------------- Enquiries ----------------
@app.post("/api/enquiries", status_code=status.HTTP_201_CREATED)
async def create_enquiry(
    payload: EnquiryCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    product = db_client.get_doc("marketplace_products", payload.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    enq_id = db_client.new_id()
    record = {
        "product_id": payload.product_id,
        "crop_name": product.get("crop_name"),
        "seller_id": product.get("seller_id"),
        "buyer_id": user.uid,
        "buyer_email": user.email,
        "message": payload.message,
        "requested_quantity_kg": payload.requested_quantity_kg,
        "status": "Open",
        "created_at": db_client.now_iso(),
    }
    return db_client.set_doc("enquiries", enq_id, record)


@app.get("/api/enquiries")
async def list_my_enquiries(user: AuthenticatedUser = Depends(get_current_user)):
    all_enq = db_client.list_docs("enquiries")
    mine = [e for e in all_enq if e.get("buyer_id") == user.uid or e.get("seller_id") == user.uid]
    mine.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": mine}


# ---------------- Orders ----------------
@app.post("/api/orders", status_code=status.HTTP_201_CREATED)
async def create_order(
    payload: OrderCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    product = db_client.get_doc("marketplace_products", payload.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    total_price = round(float(product["price_per_kg"]) * payload.quantity_kg, 2)
    order_id = db_client.new_id()
    record = {
        "product_id": payload.product_id,
        "crop_name": product.get("crop_name"),
        "seller_id": product.get("seller_id"),
        "buyer_id": user.uid,
        "quantity_kg": payload.quantity_kg,
        "total_price": total_price,
        "currency": product.get("currency", "INR"),
        "delivery_address": payload.delivery_address,
        "notes": payload.notes,
        "status": "Pending",
        "created_at": db_client.now_iso(),
        "updated_at": db_client.now_iso(),
    }
    return db_client.set_doc("orders", order_id, record)


@app.get("/api/orders")
async def list_my_orders(user: AuthenticatedUser = Depends(get_current_user)):
    all_orders = db_client.list_docs("orders")
    mine = [o for o in all_orders if o.get("buyer_id") == user.uid or o.get("seller_id") == user.uid]
    mine.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": mine}


@app.patch("/api/orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    payload: OrderStatusUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    order = db_client.get_doc("orders", order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.get("seller_id") != user.uid and order.get("buyer_id") != user.uid:
        raise HTTPException(status_code=403, detail="Not authorized to update this order.")
    return db_client.update_doc(
        "orders",
        order_id,
        {"status": payload.status, "updated_at": db_client.now_iso()},
    )


# ---------------- Export & Import Management ----------------
@app.get("/api/trade/listings")
async def list_trade_listings(trade_type: Optional[str] = Query(default=None)):
    items = db_client.list_docs("trade_listings", filters={"trade_type": trade_type} if trade_type else None)
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": items}


@app.post("/api/trade/listings", status_code=status.HTTP_201_CREATED)
async def create_trade_listing(
    payload: TradeListingCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    trade_id = db_client.new_id()
    data = payload.model_dump()
    data["owner_id"] = user.uid
    data["owner_email"] = user.email
    data["status"] = "Pending"
    data["management_note"] = "Trade management and tracking record (no live customs/payment integration)."
    data["created_at"] = db_client.now_iso()
    data["updated_at"] = db_client.now_iso()
    return db_client.set_doc("trade_listings", trade_id, data)


@app.patch("/api/trade/listings/{trade_id}/status")
async def update_trade_status(
    trade_id: str,
    payload: TradeStatusUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    listing = db_client.get_doc("trade_listings", trade_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Trade listing not found.")
    if listing.get("owner_id") != user.uid:
        raise HTTPException(status_code=403, detail="Only the listing owner can update trade status.")
    updates = {"status": payload.status, "updated_at": db_client.now_iso()}
    if payload.shipment_info is not None:
        updates["shipment_info"] = payload.shipment_info
    return db_client.update_doc("trade_listings", trade_id, updates)
