from typing import Optional
from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel
from app.config import settings
from app.firebase_client import db_client, firebase_auth


class AuthenticatedUser(BaseModel):
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None
    auth_mode: str = "firebase"


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    x_dev_user_id: Optional[str] = Header(default=None),
) -> AuthenticatedUser:
    """
    Verify Firebase ID token when Firebase Admin is configured.
    In development mode without Firebase Admin, allow explicit dev header or Bearer dev:<uid>.
    """
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if db_client.is_firestore_connected and firebase_auth:
            try:
                decoded = firebase_auth.verify_id_token(token)
                return AuthenticatedUser(
                    uid=decoded["uid"],
                    email=decoded.get("email"),
                    name=decoded.get("name"),
                    auth_mode="firebase",
                )
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail=f"Invalid or expired authentication token: {exc}",
                )
        if settings.app_env == "development" and token.startswith("dev:"):
            uid = token.split("dev:", 1)[1].strip()
            if uid:
                return AuthenticatedUser(uid=uid, email=f"{uid}@dev.agrotrade.local", auth_mode="development")

    if settings.app_env == "development" and x_dev_user_id:
        return AuthenticatedUser(
            uid=x_dev_user_id.strip(),
            email=f"{x_dev_user_id.strip()}@dev.agrotrade.local",
            auth_mode="development",
        )

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required. Provide a valid Bearer token.",
    )
