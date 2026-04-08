from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from bson import ObjectId
from datetime import datetime

from schemas import PostCreate, PostResponse, CommentBase
from database import posts_collection, users_collection
from auth import get_current_active_user, require_role

router = APIRouter(
    prefix="/posts",
    tags=["posts"]
)

def serialize_post(p):
    p["id"] = str(p["_id"])
    return p

@router.post("/", response_model=PostResponse)
async def create_post(
    post: PostCreate,
    current_user: dict = Depends(get_current_active_user)
):
    post_dict = post.model_dump()
    post_dict["author_id"] = current_user["id"]
    post_dict["author_name"] = current_user.get("name", current_user["email"])
    post_dict["comments"] = []
    post_dict["created_at"] = datetime.utcnow()
    
    result = posts_collection.insert_one(post_dict)
    created_post = posts_collection.find_one({"_id": result.inserted_id})
    return serialize_post(created_post)

@router.get("/", response_model=List[PostResponse])
async def get_posts(current_user: dict = Depends(get_current_active_user)):
    posts = []
    cursor = posts_collection.find().sort("created_at", -1)
    for doc in cursor:
        posts.append(serialize_post(doc))
    return posts

@router.post("/{post_id}/comments", response_model=PostResponse)
async def add_comment(
    post_id: str,
    content: str,
    current_user: dict = Depends(get_current_active_user)
):
    post = posts_collection.find_one({"_id": ObjectId(post_id)})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    comment = CommentBase(
        author_id=current_user["id"],
        author_name=current_user.get("name", current_user["email"]),
        content=content
    ).model_dump()
    
    posts_collection.update_one(
        {"_id": ObjectId(post_id)},
        {"$push": {"comments": comment}}
    )
    
    updated_post = posts_collection.find_one({"_id": ObjectId(post_id)})
    return serialize_post(updated_post)
