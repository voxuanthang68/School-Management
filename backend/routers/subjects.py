from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from bson import ObjectId

from schemas import SubjectCreate, SubjectResponse
from database import subjects_collection, users_collection
from auth import get_current_active_user, require_role

router = APIRouter(
    prefix="/subjects",
    tags=["subjects"]
)

def serialize_subject(subject):
    subject["id"] = str(subject["_id"])
    return subject

@router.post("/", response_model=SubjectResponse)
async def create_subject(
    subject: SubjectCreate,
    current_user: dict = Depends(require_role(["admin", "teacher"])) # admin role primarily
):
    # Verify teacher exists
    teacher = users_collection.find_one({"_id": ObjectId(subject.teacher_id), "role": "teacher"})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
        
    subject_dict = subject.model_dump()
    result = subjects_collection.insert_one(subject_dict)
    created_subject = subjects_collection.find_one({"_id": result.inserted_id})
    return serialize_subject(created_subject)

@router.get("/", response_model=List[SubjectResponse])
async def get_subjects(current_user: dict = Depends(get_current_active_user)):
    subjects = []
    # If teacher, perhaps only show their subjects. If adim/student show all.
    if current_user["role"] == "teacher":
        cursor = subjects_collection.find({"teacher_id": current_user["id"]})
    else:
        cursor = subjects_collection.find()
        
    for doc in cursor:
        subjects.append(serialize_subject(doc))
    return subjects

@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(subject_id: str, current_user: dict = Depends(get_current_active_user)):
    subject = subjects_collection.find_one({"_id": ObjectId(subject_id)})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    return serialize_subject(subject)
