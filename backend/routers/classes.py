from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from bson import ObjectId
from pydantic import BaseModel

from schemas import ClassCreate, ClassResponse
from database import classes_collection, subjects_collection, users_collection
from auth import get_current_active_user, require_role

class UpdateStudentsRequest(BaseModel):
    student_ids: List[str] = []

router = APIRouter(
    prefix="/classes",
    tags=["classes"]
)

def serialize_class(cls):
    if not cls: return None
    cls["id"] = str(cls["_id"])
    if "student_ids" in cls:
        cls["student_ids"] = [str(sid) for sid in cls["student_ids"]]
    if "teacher_id" in cls:
        cls["teacher_id"] = str(cls["teacher_id"])
    if "subject_id" in cls:
        cls["subject_id"] = str(cls["subject_id"])
    return cls

@router.post("/", response_model=ClassResponse)
async def create_class(
    cls: ClassCreate,
    current_user: dict = Depends(require_role(["admin", "teacher"]))
):
    # Verify subject
    subject = subjects_collection.find_one({"_id": ObjectId(cls.subject_id)})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
        
    # Verify teacher
    teacher = users_collection.find_one({"_id": ObjectId(cls.teacher_id), "role": "teacher"})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    # Verify students exist securely
    for student_id in cls.student_ids:
        st = users_collection.find_one({"_id": ObjectId(student_id), "role": "student"})
        if not st:
            raise HTTPException(status_code=404, detail=f"Student {student_id} not found")

    class_dict = cls.model_dump()
    result = classes_collection.insert_one(class_dict)
    created_class = classes_collection.find_one({"_id": result.inserted_id})
    return serialize_class(created_class)

@router.get("/", response_model=List[ClassResponse])
async def get_classes(current_user: dict = Depends(get_current_active_user)):
    classes = []
    if current_user["role"] == "teacher":
        cursor = classes_collection.find({"teacher_id": current_user["id"]})
    elif current_user["role"] == "student":
        cursor = classes_collection.find({"student_ids": current_user["id"]})
    else:
        cursor = classes_collection.find()
        
    for doc in cursor:
        cls_data = serialize_class(doc)
        # Fetch subject name
        subject = subjects_collection.find_one({"_id": ObjectId(cls_data["subject_id"])})
        if subject:
            cls_data["subject_name"] = subject.get("name")
        classes.append(cls_data)
    return classes

@router.get("/{class_id}", response_model=ClassResponse)
async def get_class(class_id: str, current_user: dict = Depends(get_current_active_user)):
    doc = classes_collection.find_one({"_id": ObjectId(class_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Class not found")
    
    cls_data = serialize_class(doc)
    # Fetch subject name
    subject = subjects_collection.find_one({"_id": ObjectId(cls_data["subject_id"])})
    if subject:
        cls_data["subject_name"] = subject.get("name")
    
    return cls_data

@router.put("/{class_id}/students")
async def update_class_students(
    class_id: str,
    data: UpdateStudentsRequest,
    current_user: dict = Depends(require_role(["admin", "teacher"]))
):
    try:
        cls = classes_collection.find_one({"_id": ObjectId(class_id)})
        if not cls:
            raise HTTPException(status_code=404, detail="Class not found")
        
        # Permission check for teachers: only their own classes
        # Use string comparison to avoid ObjectId vs String issues
        owner_id = str(cls.get("teacher_id", ""))
        caller_id = str(current_user.get("id", ""))
        
        if current_user["role"] == "teacher" and owner_id != caller_id:
            msg = f"Forbidden: You are not the teacher of this class"
            raise HTTPException(status_code=403, detail=msg)
        
        student_ids = data.student_ids
        # Verify all students exist
        for sid in student_ids:
            try:
                st = users_collection.find_one({"_id": ObjectId(sid), "role": "student"})
                if not st:
                    raise HTTPException(status_code=404, detail=f"Student {sid} not found")
            except Exception:
                raise HTTPException(status_code=400, detail=f"Invalid student ID format: {sid}")
        
        classes_collection.update_one(
            {"_id": ObjectId(class_id)},
            {"$set": {"student_ids": student_ids}}
        )
        return {"success": True, "message": "List updated"}
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{class_id}/students-update")
async def update_class_students_post(
    class_id: str,
    data: UpdateStudentsRequest,
    current_user: dict = Depends(require_role(["admin", "teacher"]))
):
    return await update_class_students(class_id, data, current_user)

