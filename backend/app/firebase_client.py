import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from app.config import settings

try:
    import firebase_admin
    from firebase_admin import credentials, firestore, auth as firebase_auth
except ImportError:
    firebase_admin = None
    credentials = None
    firestore = None
    firebase_auth = None


class InMemoryStore:
    """Development fallback store when Firebase service account is not configured."""

    def __init__(self) -> None:
        self.collections: Dict[str, Dict[str, Dict[str, Any]]] = {
            "users": {},
            "crop_scans": {},
            "market_prices": {},
            "price_predictions": {},
            "marketplace_products": {},
            "enquiries": {},
            "orders": {},
            "trade_listings": {},
            "notifications": {},
        }

    def get_doc(self, collection: str, doc_id: str) -> Optional[Dict[str, Any]]:
        doc = self.collections.setdefault(collection, {}).get(doc_id)
        return dict(doc) if doc else None

    def set_doc(self, collection: str, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        record = dict(data)
        record["id"] = doc_id
        self.collections.setdefault(collection, {})[doc_id] = record
        return dict(record)

    def update_doc(self, collection: str, doc_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        col = self.collections.setdefault(collection, {})
        if doc_id not in col:
            return None
        col[doc_id].update(data)
        return dict(col[doc_id])

    def delete_doc(self, collection: str, doc_id: str) -> bool:
        col = self.collections.setdefault(collection, {})
        if doc_id in col:
            del col[doc_id]
            return True
        return False

    def list_docs(self, collection: str, filters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        items = list(self.collections.setdefault(collection, {}).values())
        if filters:
            for k, v in filters.items():
                if v is not None:
                    items = [item for item in items if item.get(k) == v]
        return [dict(item) for item in items]


class DatabaseClient:
    def __init__(self) -> None:
        self.db = None
        self.is_firestore_connected = False
        self.memory = InMemoryStore()
        self._init_firebase()

    def _init_firebase(self) -> None:
        sa_path = settings.firebase_service_account_path
        if firebase_admin and sa_path and os.path.exists(sa_path):
            try:
                if not firebase_admin._apps:
                    cred = credentials.Certificate(sa_path)
                    firebase_admin.initialize_app(cred)
                self.db = firestore.client()
                self.is_firestore_connected = True
            except Exception:
                self.db = None
                self.is_firestore_connected = False

    @property
    def storage_mode(self) -> str:
        return "firestore" if self.is_firestore_connected else "development_memory"

    def new_id(self) -> str:
        return str(uuid.uuid4())

    def now_iso(self) -> str:
        return datetime.now(timezone.utc).isoformat()

    def get_doc(self, collection: str, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.is_firestore_connected and self.db:
            snap = self.db.collection(collection).document(doc_id).get()
            if snap.exists:
                data = snap.to_dict() or {}
                data["id"] = snap.id
                return data
            return None
        return self.memory.get_doc(collection, doc_id)

    def set_doc(self, collection: str, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        if self.is_firestore_connected and self.db:
            payload = dict(data)
            payload.pop("id", None)
            self.db.collection(collection).document(doc_id).set(payload)
            payload["id"] = doc_id
            return payload
        return self.memory.set_doc(collection, doc_id, data)

    def update_doc(self, collection: str, doc_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self.is_firestore_connected and self.db:
            ref = self.db.collection(collection).document(doc_id)
            if not ref.get().exists:
                return None
            payload = dict(data)
            payload.pop("id", None)
            ref.update(payload)
            updated = ref.get().to_dict() or {}
            updated["id"] = doc_id
            return updated
        return self.memory.update_doc(collection, doc_id, data)

    def delete_doc(self, collection: str, doc_id: str) -> bool:
        if self.is_firestore_connected and self.db:
            ref = self.db.collection(collection).document(doc_id)
            if not ref.get().exists:
                return False
            ref.delete()
            return True
        return self.memory.delete_doc(collection, doc_id)

    def list_docs(self, collection: str, filters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        if self.is_firestore_connected and self.db:
            query = self.db.collection(collection)
            if filters:
                for k, v in filters.items():
                    if v is not None:
                        query = query.where(k, "==", v)
            results = []
            for snap in query.stream():
                data = snap.to_dict() or {}
                data["id"] = snap.id
                results.append(data)
            return results
        return self.memory.list_docs(collection, filters)


db_client = DatabaseClient()
