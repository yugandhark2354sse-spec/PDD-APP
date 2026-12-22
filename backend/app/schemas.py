from typing import List, Literal, Optional
from pydantic import BaseModel, Field


UserRole = Literal["farmer", "buyer", "exporter"]
OrderStatus = Literal["Pending", "Accepted", "Processing", "Shipped", "Delivered", "Cancelled"]
TradeType = Literal["export", "import"]


class UserProfileCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: Optional[str] = None
    role: UserRole = "farmer"
    location: str = Field(default="Chennai, Tamil Nadu", max_length=120)
    language: Literal["en", "ta", "hi"] = "en"
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    notifications_enabled: bool = True


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role: Optional[UserRole] = None
    location: Optional[str] = Field(default=None, max_length=120)
    language: Optional[Literal["en", "ta", "hi"]] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    notifications_enabled: Optional[bool] = None


class MarketplaceProductCreate(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=80)
    quantity_kg: float = Field(..., gt=0)
    price_per_kg: float = Field(..., gt=0)
    currency: str = Field(default="INR", max_length=10)
    location: str = Field(..., min_length=2, max_length=120)
    harvest_date: str = Field(..., min_length=4, max_length=40)
    availability: Literal["Available", "Limited", "Sold Out"] = "Available"
    description: Optional[str] = Field(default="", max_length=500)
    image_url: Optional[str] = None


class MarketplaceProductUpdate(BaseModel):
    crop_name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    quantity_kg: Optional[float] = Field(default=None, gt=0)
    price_per_kg: Optional[float] = Field(default=None, gt=0)
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    harvest_date: Optional[str] = None
    availability: Optional[Literal["Available", "Limited", "Sold Out"]] = None
    description: Optional[str] = None
    image_url: Optional[str] = None


class EnquiryCreate(BaseModel):
    product_id: str
    message: str = Field(..., min_length=3, max_length=500)
    requested_quantity_kg: Optional[float] = Field(default=None, gt=0)


class OrderCreate(BaseModel):
    product_id: str
    quantity_kg: float = Field(..., gt=0)
    delivery_address: str = Field(..., min_length=5, max_length=250)
    notes: Optional[str] = Field(default="", max_length=300)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class TradeListingCreate(BaseModel):
    trade_type: TradeType
    product_name: str = Field(..., min_length=2, max_length=100)
    quantity_tons: float = Field(..., gt=0)
    price_per_ton_usd: float = Field(..., gt=0)
    origin_country: str = Field(..., min_length=2, max_length=80)
    destination_country: str = Field(..., min_length=2, max_length=80)
    incoterms: str = Field(default="FOB", max_length=20)
    shipment_info: Optional[str] = Field(default="", max_length=300)
    document_names: List[str] = Field(default_factory=list)


class TradeStatusUpdate(BaseModel):
    status: OrderStatus
    shipment_info: Optional[str] = None
