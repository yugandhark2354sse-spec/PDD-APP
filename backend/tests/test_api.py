import io
import numpy as np
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

FARMER_HEADERS = {"X-Dev-User-Id": "farmer_1"}
BUYER_HEADERS = {"X-Dev-User-Id": "buyer_1"}


def _make_leaf_image_bytes(color=(34, 139, 34)) -> bytes:
    arr = np.zeros((100, 100, 3), dtype=np.uint8)
    arr[:, :] = color
    # Add slight natural texture so std > 0.03
    arr[::2, ::2] = (min(255, color[0] + 25), min(255, color[1] + 25), color[2])
    img = Image.fromarray(arr, mode="RGB")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["service"] == "AgroTrade API"


def test_unauthorized_access_prevented():
    res = client.get("/api/users/me")
    assert res.status_code == 401


def test_profile_create_and_update():
    res = client.post(
        "/api/users/me",
        json={"full_name": "Yugandhar Farmer", "role": "farmer", "location": "Coimbatore", "language": "ta"},
        headers=FARMER_HEADERS,
    )
    assert res.status_code == 201
    assert res.json()["role"] == "farmer"

    patch_res = client.patch("/api/users/me", json={"language": "hi"}, headers=FARMER_HEADERS)
    assert patch_res.status_code == 200
    assert patch_res.json()["language"] == "hi"


def test_disease_detection_valid_invalid_and_unsupported():
    # Valid green leaf
    leaf_bytes = _make_leaf_image_bytes((34, 145, 34))
    res = client.post(
        "/api/disease/detect",
        files={"file": ("leaf.png", leaf_bytes, "image/png")},
        headers=FARMER_HEADERS,
    )
    assert res.status_code == 200
    assert res.json()["supported"] is True
    assert "disease_name" in res.json()

    # Diseased green leaf with dark brown necrotic spots
    arr = np.zeros((100, 100, 3), dtype=np.uint8)
    arr[:, :] = (34, 145, 34)
    arr[20:45, 20:45] = (45, 30, 20)  # dark brown lesion (~6.25% area)
    diseased_buf = io.BytesIO()
    Image.fromarray(arr, mode="RGB").save(diseased_buf, format="PNG")
    dis_res = client.post(
        "/api/disease/detect",
        files={"file": ("early_blight.png", diseased_buf.getvalue(), "image/png")},
        headers=FARMER_HEADERS,
    )
    assert dis_res.status_code == 200
    assert dis_res.json()["supported"] is True
    assert "Healthy" not in dis_res.json()["disease_name"]

    # Invalid image bytes
    bad_res = client.post(
        "/api/disease/detect",
        files={"file": ("bad.png", b"not-an-image-at-all-1234567890" * 5, "image/png")},
        headers=FARMER_HEADERS,
    )
    assert bad_res.status_code == 200
    assert bad_res.json()["supported"] is False
    assert bad_res.json()["status"] == "invalid_image"

    # Unsupported non-plant image (blue sky)
    sky_bytes = _make_leaf_image_bytes((30, 80, 220))
    sky_res = client.post(
        "/api/disease/detect",
        files={"file": ("sky.png", sky_bytes, "image/png")},
        headers=FARMER_HEADERS,
    )
    assert sky_res.status_code == 200
    assert sky_res.json()["supported"] is False


def test_market_prices_and_ml_prediction():
    res = client.get("/api/market/prices")
    assert res.status_code == 200
    assert len(res.json()["items"]) >= 5

    pred = client.get("/api/market/predict?crop=Rice&market=Chennai,%20Tamil%20Nadu&horizon_days=7", headers=FARMER_HEADERS)
    assert pred.status_code == 200
    data = pred.json()
    assert data["is_estimate"] is True
    assert len(data["predicted_prices"]) == 7
    assert "mae" in data["model_info"]

    bad_crop = client.get("/api/market/predict?crop=InvalidCrop", headers=FARMER_HEADERS)
    assert bad_crop.status_code == 400


def test_weather_success_and_invalid_location():
    res = client.get("/api/weather?location=Chennai")
    assert res.status_code == 200
    assert "temperature_c" in res.json()
    assert len(res.json()["farming_alerts"]) >= 1

    bad = client.get("/api/weather?location=unknown_xyz")
    assert bad.status_code == 400


def test_marketplace_crud_enquiry_and_orders():
    # Create listing
    create_res = client.post(
        "/api/marketplace/products",
        json={
            "crop_name": "Organic Basmati Rice",
            "quantity_kg": 500,
            "price_per_kg": 85,
            "location": "Thanjavur, Tamil Nadu",
            "harvest_date": "2026-12-15",
            "availability": "Available",
        },
        headers=FARMER_HEADERS,
    )
    assert create_res.status_code == 201
    prod_id = create_res.json()["id"]

    # Search listing
    search_res = client.get("/api/marketplace/products?search=Basmati")
    assert search_res.status_code == 200
    assert any(p["id"] == prod_id for p in search_res.json()["items"])

    # Edit listing
    edit_res = client.patch(
        f"/api/marketplace/products/{prod_id}",
        json={"price_per_kg": 90},
        headers=FARMER_HEADERS,
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["price_per_kg"] == 90

    # Buyer enquiry
    enq_res = client.post(
        "/api/enquiries",
        json={"product_id": prod_id, "message": "Interested in 100kg", "requested_quantity_kg": 100},
        headers=BUYER_HEADERS,
    )
    assert enq_res.status_code == 201

    # Buyer order & status update
    order_res = client.post(
        "/api/orders",
        json={"product_id": prod_id, "quantity_kg": 100, "delivery_address": "12 Market Rd, Chennai"},
        headers=BUYER_HEADERS,
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["id"]

    status_res = client.patch(
        f"/api/orders/{order_id}/status",
        json={"status": "Accepted"},
        headers=FARMER_HEADERS,
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "Accepted"

    # Delete listing
    del_res = client.delete(f"/api/marketplace/products/{prod_id}", headers=FARMER_HEADERS)
    assert del_res.status_code == 200


def test_export_import_trade_listing():
    res = client.post(
        "/api/trade/listings",
        json={
            "trade_type": "export",
            "product_name": "Turmeric Fingers",
            "quantity_tons": 12.5,
            "price_per_ton_usd": 1450,
            "origin_country": "India",
            "destination_country": "UAE",
            "incoterms": "FOB",
        },
        headers=FARMER_HEADERS,
    )
    assert res.status_code == 201
    trade_id = res.json()["id"]

    upd = client.patch(
        f"/api/trade/listings/{trade_id}/status",
        json={"status": "Shipped", "shipment_info": "Container #AT-908"},
        headers=FARMER_HEADERS,
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "Shipped"

    # Cleanup trade listing
    from app.firebase_client import db_client
    db_client.delete_doc("trade_listings", trade_id)


def test_cross_user_isolation_and_cleanup():
    from app.firebase_client import db_client

    # User B (buyer_1) creates a product listing
    prod_res = client.post(
        "/api/marketplace/products",
        json={
            "crop_name": "Isolated Mango",
            "quantity_kg": 100,
            "price_per_kg": 60,
            "location": "Salem",
            "harvest_date": "2026-12-20",
        },
        headers=BUYER_HEADERS,
    )
    assert prod_res.status_code == 201
    prod_id = prod_res.json()["id"]

    # User A (farmer_1) CANNOT edit or delete User B's product
    assert client.patch(f"/api/marketplace/products/{prod_id}", json={"price_per_kg": 1}, headers=FARMER_HEADERS).status_code == 403
    assert client.delete(f"/api/marketplace/products/{prod_id}", headers=FARMER_HEADERS).status_code == 403

    # User B creates a trade listing; User A CANNOT update its status
    trade_res = client.post(
        "/api/trade/listings",
        json={
            "trade_type": "export",
            "product_name": "Pepper",
            "quantity_tons": 2.0,
            "price_per_ton_usd": 3000,
            "origin_country": "India",
            "destination_country": "UK",
        },
        headers=BUYER_HEADERS,
    )
    assert trade_res.status_code == 201
    trade_id = trade_res.json()["id"]
    assert client.patch(f"/api/trade/listings/{trade_id}/status", json={"status": "Cancelled"}, headers=FARMER_HEADERS).status_code == 403

    # Cleanup Firestore test docs
    db_client.delete_doc("marketplace_products", prod_id)
    db_client.delete_doc("trade_listings", trade_id)
