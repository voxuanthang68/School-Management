from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List, Dict
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    role: str = Field(..., pattern="^(admin|teacher|student)$")
    avatar: Optional[str] = None
    name: str
    user_code: Optional[str] = None  # Mã SV / Mã GV
    gender: Optional[str] = None     # Nam / Nữ
    address: Optional[str] = None    # Địa chỉ

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: str
    
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None
    id: Optional[str] = None

class SubjectBase(BaseModel):
    name: str
    teacher_id: str
    subject_code: Optional[str] = None
    credits: Optional[int] = 3

class SubjectCreate(SubjectBase):
    pass

class SubjectResponse(SubjectBase):
    id: str
    
    model_config = ConfigDict(from_attributes=True)

class ClassBase(BaseModel):
    name: str
    teacher_id: str # The teacher managing the class
    subject_id: str
    credits: int = 3
    semester: Optional[str] = "HK1"
    academic_year: Optional[str] = "2023-2024"
    room: Optional[str] = "C.201"
    schedule: Optional[str] = "Thứ 2 (7:00 - 11:30)"
    student_ids: List[str] = []

class ClassCreate(ClassBase):
    pass

class ClassResponse(ClassBase):
    id: str
    subject_name: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

# Grade: student_id, scores (dict with specific keys like midterm, final, sub1, sub2, etc.), is_locked
class ScoresInfo(BaseModel):
    midterm: Optional[float] = None
    final: Optional[float] = None
    sub1: Optional[float] = None
    sub2: Optional[float] = None
    sub3: Optional[float] = None
    sub4: Optional[float] = None
    sub5: Optional[float] = None

class GradeBase(BaseModel):
    student_id: str
    class_id: str
    scores: ScoresInfo
    is_locked: bool = False

class GradeCreate(GradeBase):
    pass

class GradeResponse(GradeBase):
    id: str

    model_config = ConfigDict(from_attributes=True)

class CommentBase(BaseModel):
    author_id: str
    author_name: str
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class PostBase(BaseModel):
    title: str
    content: str

class PostCreate(PostBase):
    pass

class PostResponse(PostBase):
    id: str
    author_id: str
    author_name: str
    comments: List[CommentBase] = []
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class LockGradesRequest(BaseModel):
    class_id: str

class UnlockGradesRequest(BaseModel):
    class_id: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class GradeStats(BaseModel):
    A: int = 0
    B: int = 0
    C: int = 0
    D: int = 0
    F: int = 0
    total: int = 0

class DashboardStats(BaseModel):
    users: int
    teachers: int
    students: int
    admins: int
    subjects: int
    classes: int
    grade_distribution: GradeStats
