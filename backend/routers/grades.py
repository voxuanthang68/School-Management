from fastapi import APIRouter, Depends, HTTPException, status, Response
from typing import List, Optional
from bson import ObjectId
from datetime import datetime

from schemas import GradeCreate, GradeResponse, LockGradesRequest, UnlockGradesRequest
from database import grades_collection, classes_collection, users_collection, notifications_collection
from auth import get_current_active_user, require_role
from utils.email import send_grade_locked_email
from utils.export import generate_csv, generate_pdf

router = APIRouter(
    prefix="/grades",
    tags=["grades"]
)

def serialize_grade(g):
    g["id"] = str(g["_id"])
    return g

@router.post("/", response_model=GradeResponse)
async def upsert_grade(
    grade_in: GradeCreate,
    current_user: dict = Depends(require_role(["teacher"]))
):
    # Verify class belongs to this teacher
    cls = classes_collection.find_one({"_id": ObjectId(grade_in.class_id)})
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    if cls["teacher_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to edit this class grades")

    # Verify student is in this class
    if grade_in.student_id not in cls["student_ids"]:
        raise HTTPException(status_code=400, detail="Student is not in this class")

    # Check if grade is already locked
    existing_grade = grades_collection.find_one({"class_id": grade_in.class_id, "student_id": grade_in.student_id})
    if existing_grade and existing_grade.get("is_locked"):
        raise HTTPException(status_code=403, detail="Grades are locked for this student in this class")

    grade_dict = grade_in.model_dump()
    
    # Upsert
    result = grades_collection.find_one_and_update(
        {"class_id": grade_in.class_id, "student_id": grade_in.student_id},
        {"$set": grade_dict},
        upsert=True,
        return_document=True
    )
    
    if not result:
        # Pymongo find_one_and_update might return None on insert depending on return_document
        result = grades_collection.find_one({"class_id": grade_in.class_id, "student_id": grade_in.student_id})
        
    # Add/Update draft notification for the student
    cls_name = cls.get("name", "Unknown Class")
    notifications_collection.update_one(
        {
            "user_id": grade_in.student_id,
            "type": "grade_draft",
            "class_id": grade_in.class_id
        },
        {
            "$set": {
                "message": f"Điểm của bạn trong lớp {cls_name} vừa được cập nhật.",
                "is_read": False,
                "created_at": datetime.utcnow()
            }
        },
        upsert=True
    )
    
    return serialize_grade(result)

@router.post("/unlock")
async def unlock_grades(
    unlock_req: UnlockGradesRequest,
    current_user: dict = Depends(require_role(["admin"]))
):
    cls = classes_collection.find_one({"_id": ObjectId(unlock_req.class_id)})
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    # Unlock all grades for this class
    grades_collection.update_many(
        {"class_id": unlock_req.class_id},
        {"$set": {"is_locked": False}}
    )

    # Optional: notify teacher
    notifications_collection.insert_one({
        "user_id": cls["teacher_id"],
        "type": "grade_unlocked",
        "class_id": unlock_req.class_id,
        "message": f"Điểm lớp {cls.get('name', 'Unknown')} đã được Quản trị viên mở khóa để chỉnh sửa.",
        "is_read": False,
        "created_at": datetime.utcnow()
    })
    
    return {"message": "Grades successfully unlocked. Teacher can now edit/reset."}

@router.post("/lock")
async def lock_grades(
    lock_req: LockGradesRequest,
    current_user: dict = Depends(require_role(["teacher", "admin"]))
):
    cls = classes_collection.find_one({"_id": ObjectId(lock_req.class_id)})
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    if current_user["role"] == "teacher" and cls["teacher_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to lock this class grades")

    # Lock all grades for this class
    grades_collection.update_many(
        {"class_id": lock_req.class_id},
        {"$set": {"is_locked": True}}
    )

    for student_id in cls.get("student_ids", []):
        student = users_collection.find_one({"_id": ObjectId(student_id)})
        if student:
            send_grade_locked_email(student.get("email"), cls.get("name", "Unknown Class"))
            
        notifications_collection.insert_one({
            "user_id": str(student_id),
            "type": "grade_locked",
            "class_id": lock_req.class_id,
            "message": f"Điểm lớp {cls.get('name', 'Unknown')} đã được chốt chính thức.",
            "is_read": False,
            "created_at": datetime.utcnow()
        })
    
    return {"message": "Grades successfully locked and emails simulated sent."}

@router.get("/class/{class_id}", response_model=List[GradeResponse])
async def get_class_grades(
    class_id: str,
    current_user: dict = Depends(require_role(["admin", "teacher"]))
):
    grades = []
    cursor = grades_collection.find({"class_id": class_id})
    for doc in cursor:
        grades.append(serialize_grade(doc))
    return grades

@router.delete("/class/{class_id}")
async def reset_class_grades(
    class_id: str,
    current_user: dict = Depends(require_role(["teacher", "admin"]))
):
    # Verify class belongs to this teacher or user is admin
    cls = classes_collection.find_one({"_id": ObjectId(class_id)})
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    if current_user["role"] == "teacher" and cls["teacher_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to reset this class grades")

    # Optional: Check if any grade is already locked. 
    # If the user wants to "nhập lại", they might mean even after locking.
    # However, for safety, let's only allow reset if not locked, or only for admins.
    locked_grades = grades_collection.find_one({"class_id": class_id, "is_locked": True})
    if locked_grades and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Cannot reset locked grades. Contact admin.")

    # Delete all grades for this class
    result = grades_collection.delete_many({"class_id": class_id})
    
    # Optional: Remove notifications related to these grades
    notifications_collection.delete_many({"class_id": class_id, "type": {"$in": ["grade_draft", "grade_locked"]}})
    
    return {"message": f"Successfully reset {result.deleted_count} grades for class {class_id}."}


@router.get("/my", response_model=List[GradeResponse])
async def get_my_grades(current_user: dict = Depends(require_role(["student"]))):
    grades = []
    cursor = grades_collection.find({"student_id": current_user["id"]})
    for doc in cursor:
        grades.append(serialize_grade(doc))
    return grades

@router.get("/export/{format}/{class_id}")
async def export_class_grades(
    format: str,
    class_id: str,
    current_user: dict = Depends(require_role(["admin", "teacher"]))
):
    cls = classes_collection.find_one({"_id": ObjectId(class_id)})
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    grades_cursor = grades_collection.find({"class_id": class_id})
    grades_list = [serialize_grade(g) for g in grades_cursor]
    
    # Map student names
    users_map = {}
    for st_id in cls.get("student_ids", []):
        u = users_collection.find_one({"_id": ObjectId(st_id)})
        if u:
            users_map[str(st_id)] = u.get("name", "Unknown")
            
    if format == "csv":
        csv_data = generate_csv(grades_list, users_map)
        return Response(content=csv_data, media_type="text/csv", headers={"Content-Disposition": f"attachment; filename=grades_{class_id}.csv"})
    elif format == "pdf":
        pdf_data = generate_pdf(grades_list, cls, users_map)
        return Response(content=pdf_data, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=grades_{class_id}.pdf"})
    elif format == "xlsx":
        from utils.export import generate_excel
        excel_data = generate_excel(grades_list, cls, users_map)
        return Response(
            content=excel_data, 
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", 
            headers={"Content-Disposition": f"attachment; filename=grades_{class_id}.xlsx"}
        )
    else:
        raise HTTPException(status_code=400, detail="Invalid format")

@router.get("/stats/summary")
async def get_grade_stats(
    current_user: dict = Depends(require_role(["admin", "teacher", "student"]))
):
    """
    Calculate grade distribution (A, B, C, D, F)
    - Admin: All grades
    - Teacher: Grades for their classes
    - Student: Their own grades
    """
    query = {}
    if current_user["role"] == "teacher":
        # Get all classes for this teacher
        teacher_classes = list(classes_collection.find({"teacher_id": current_user["id"]}))
        class_ids = [str(c["_id"]) for c in teacher_classes]
        query = {"class_id": {"$in": class_ids}}
    elif current_user["role"] == "student":
        query = {"student_id": current_user["id"]}

    cursor = grades_collection.find(query)
    
    stats = {"A": 0, "B": 0, "C": 0, "D": 0, "F": 0, "total": 0}
    
    for g in cursor:
        scores = g.get("scores", {})
        # Simple calculation logic (matching frontend)
        mt = float(scores.get("midterm") or 0)
        fn = float(scores.get("final") or 0)
        sub_scores = [float(scores.get(f"sub{i}") or 0) for i in range(1, 4) if scores.get(f"sub{i}") is not None]
        
        process = sum(sub_scores) / len(sub_scores) if sub_scores else 0
        total_score = (process * 0.2) + (mt * 0.3) + (fn * 0.5)
        
        stats["total"] += 1
        if total_score >= 8.5: stats["A"] += 1
        elif total_score >= 7.0: stats["B"] += 1
        elif total_score >= 5.5: stats["C"] += 1
        elif total_score >= 4.0: stats["D"] += 1
        else: stats["F"] += 1
            
            
    return stats

@router.get("/stats/semesters")
async def get_grade_stats_by_semester(
    current_user: dict = Depends(require_role(["teacher"]))
):
    """
    Get average grade for each semester for the teacher's classes.
    Fixed semesters to match UI: HK1, HK2, HK3, HK4
    """
    teacher_classes = list(classes_collection.find({"teacher_id": current_user["id"]}))
    
    # We want to return data for HK1, HK2, HK3, HK4 (as per screenshot)
    # Mapping our "Học kỳ I" etc. to "HK1"
    semester_map = {
        "Học kỳ I": "HK1",
        "Học kỳ II": "HK2",
        "Học kỳ Hè": "HK3",
        "HK1": "HK1",
        "HK2": "HK2",
        "HK3": "HK3",
        "HK4": "HK4"
    }
    
    results = {
        "HK1": {"total": 0, "count": 0},
        "HK2": {"total": 0, "count": 0},
        "HK3": {"total": 0, "count": 0},
        "HK4": {"total": 0, "count": 0}
    }
    
    for cls in teacher_classes:
        raw_sem = cls.get("semester", "HK1")
        sem_key = semester_map.get(raw_sem, "HK1")
        
        if sem_key not in results: continue # Skip if not in our 4-semester model
        
        # Get grades for this class
        grades = list(grades_collection.find({"class_id": str(cls["_id"])}))
        for g in grades:
            scores = g.get("scores", {})
            mt = float(scores.get("midterm") or 0)
            fn = float(scores.get("final") or 0)
            sub_scores = [float(scores.get(f"sub{i}") or 0) for i in range(1, 6) if scores.get(f"sub{i}") is not None]
            
            process = sum(sub_scores) / len(sub_scores) if sub_scores else 0
            total_score = (process * 0.2) + (mt * 0.3) + (fn * 0.5)
            
            results[sem_key]["total"] += total_score
            results[sem_key]["count"] += 1
            
    # Format for chart
    chart_data = []
    for sem in ["HK1", "HK2", "HK3", "HK4"]:
        avg = round(results[sem]["total"] / results[sem]["count"], 1) if results[sem]["count"] > 0 else 0
        # If no data, use some realistic dummy for demo? No, better return 0 or actual.
        chart_data.append({"semester": sem, "average": avg})
        
    return chart_data
