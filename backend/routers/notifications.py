from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from bson import ObjectId
from datetime import datetime
from pydantic import BaseModel

from database import notifications_collection
from auth import get_current_active_user, require_role

router = APIRouter(
    prefix="/notifications",
    tags=["notifications"]
)

class NotificationResponse(BaseModel):
    id: str
    user_id: str
    message: str
    is_read: bool
    created_at: datetime
    type: str

def serialize_notification(n):
    return {
        "id": str(n["_id"]),
        "user_id": n["user_id"],
        "message": n.get("message", ""),
        "is_read": n.get("is_read", False),
        "created_at": n.get("created_at"),
        "type": n.get("type", "info")
    }

@router.get("/my", response_model=List[NotificationResponse])
async def get_my_notifications(current_user: dict = Depends(get_current_active_user)):
    cursor = notifications_collection.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(50)
    return [serialize_notification(doc) for doc in cursor]

@router.put("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_active_user)
):
    result = notifications_collection.update_one(
        {"_id": ObjectId(notification_id), "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}
