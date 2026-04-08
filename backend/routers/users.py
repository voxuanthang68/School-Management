from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from typing import List
from bson import ObjectId

from schemas import UserCreate, UserResponse, Token, ForgotPasswordRequest, ResetPasswordRequest
from database import users_collection
from auth import (
    get_password_hash, 
    verify_password, 
    create_access_token, 
    get_current_active_user, 
    require_role,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    SECRET_KEY,
    ALGORITHM
)
from datetime import timedelta
import jwt

router = APIRouter(
    prefix="/users",
    tags=["users"]
)

def serialize_user(user):
    user["id"] = str(user["_id"])
    return user

@router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    user = users_collection.find_one({"email": request.email})
    if not user:
        return {"message": "Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi."}
    
    reset_token = create_access_token(
        data={"sub": user["email"], "type": "password_reset"},
        expires_delta=timedelta(minutes=15)
    )
    # Mock sending email - we'll log it to console
    print(f"DEBUG: Password Reset Link for {user['email']}: http://localhost:5173/reset-password?token={reset_token}")
    
    return {
        "message": "Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn.",
        "reset_token": reset_token  # Added for dev ease
    }

@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    try:
        payload = jwt.decode(request.token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "password_reset":
             raise HTTPException(status_code=400, detail="Mã xác nhận không hợp lệ")
        email = payload.get("sub")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=400, detail="Mã xác nhận đã hết hạn")
    except jwt.PyJWTError:
        raise HTTPException(status_code=400, detail="Mã xác nhận không hợp lệ")
        
    user = users_collection.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="Người dùng không tồn tại")
        
    new_hashed_password = get_password_hash(request.new_password)
    users_collection.update_one(
        {"_id": user["_id"]},
        {"$set": {"password": new_hashed_password}}
    )
    
    return {"message": "Cập nhật mật khẩu thành công. Vui lòng đăng nhập lại."}

@router.post("/register", response_model=UserResponse)
async def register(user: UserCreate):
    existing_user = users_collection.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
        
    user_dict = user.model_dump()
    user_dict["password"] = get_password_hash(user_dict["password"])
    
    result = users_collection.insert_one(user_dict)
    created_user = users_collection.find_one({"_id": result.inserted_id})
    
    return serialize_user(created_user)

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = users_collection.find_one({"email": form_data.username})
    if not user or not verify_password(form_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"], "role": user["role"], "id": str(user["_id"])},
        expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: dict = Depends(get_current_active_user)):
    return serialize_user(current_user)

# Admin can view all users
@router.get("/", response_model=List[UserResponse])
async def read_users(current_user: dict = Depends(require_role(["admin", "teacher"]))):
    users = []
    # If teacher, maybe they can just see students? For simplicity, we can let admin & teacher see all
    for u in users_collection.find():
        users.append(serialize_user(u))
    return users

# Admin or Teacher can see students
@router.get("/students", response_model=List[UserResponse])
async def read_students(current_user: dict = Depends(require_role(["admin", "teacher"]))):
    students = []
    for u in users_collection.find({"role": "student"}):
        students.append(serialize_user(u))
    return students

# Admin can see teachers
@router.get("/teachers", response_model=List[UserResponse])
async def read_teachers(current_user: dict = Depends(require_role(["admin"]))):
    teachers = []
    for u in users_collection.find({"role": "teacher"}):
        teachers.append(serialize_user(u))
    return teachers

@router.get("/stats")
async def get_system_stats(current_user: dict = Depends(require_role(["admin"]))):
    from database import subjects_collection, classes_collection
    users_list = list(users_collection.find())
    return {
        "users": len(users_list),
        "teachers": len([u for u in users_list if u.get("role") == "teacher"]),
        "students": len([u for u in users_list if u.get("role") == "student"]),
        "admins": len([u for u in users_list if u.get("role") == "admin"]),
        "subjects": subjects_collection.count_documents({}),
        "classes": classes_collection.count_documents({})
    }
