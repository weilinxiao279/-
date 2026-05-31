import uuid
from typing import Optional
from datetime import datetime

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import init_db, get_db, User, Exam, Location, TaskItem
from auth import hash_password, verify_password, create_token, decode_token

app = FastAPI()


# ── Pydantic schemas ──────────────────────────────────────────────

class RegisterRequest(BaseModel):
    username: str
    password: str
    avatar: str = "blue"
    major: str = ""


class LoginRequest(BaseModel):
    username: str
    password: str


class ExamCreate(BaseModel):
    subject: str
    date: str
    time: str
    type: str
    location_place: str = ""
    location_room: str = ""
    progress: int = 0
    notes: str = ""
    pinned: bool = False
    completed: bool = False


class ExamUpdate(BaseModel):
    subject: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None
    type: Optional[str] = None
    location_place: Optional[str] = None
    location_room: Optional[str] = None
    progress: Optional[int] = None
    notes: Optional[str] = None
    pinned: Optional[bool] = None
    completed: Optional[bool] = None


# ── helper ────────────────────────────────────────────────────────

def user_to_dict(u: User) -> dict:
    return {
        "id": u.id,
        "username": u.username,
        "display_name": u.display_name,
        "avatar": u.avatar or "blue",
        "major": u.major or "",
    }


def exam_to_dict(e: Exam) -> dict:
    return {
        "id": e.id,
        "subject": e.subject,
        "date": e.date,
        "time": e.time,
        "type": e.type,
        "location": {
            "place": e.location_place or "",
            "room": e.location_room or "",
        },
        "progress": e.progress,
        "notes": e.notes or "",
        "pinned": bool(e.pinned),
        "completed": bool(e.completed),
    }


def get_current_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="未登录")
    user_id = decode_token(authorization[7:])
    if not user_id:
        raise HTTPException(status_code=401, detail="token 已过期或无效")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")
    return user


# ── startup ───────────────────────────────────────────────────────

@app.on_event("startup")
def on_startup():
    init_db()


# ── auth routes ───────────────────────────────────────────────────

@app.post("/api/auth/register")
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    if not body.username.strip():
        raise HTTPException(status_code=400, detail="用户名不能为空")
    if len(body.password) < 4:
        raise HTTPException(status_code=400, detail="密码至少 4 位")
    if db.query(User).filter(User.username == body.username.strip()).first():
        raise HTTPException(status_code=400, detail="用户名已存在")

    user = User(
        id=str(uuid.uuid4()),
        username=body.username.strip(),
        password=hash_password(body.password),
        display_name=body.username.strip(),
        avatar=body.avatar or "blue",
        major=body.major or "",
    )
    db.add(user)
    db.commit()
    return {"token": create_token(user.id), "user": user_to_dict(user)}


@app.post("/api/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == body.username.strip()).first()
    if not user or not verify_password(body.password, user.password):
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    return {"token": create_token(user.id), "user": user_to_dict(user)}


@app.get("/api/auth/me")
def me(current_user: User = Depends(get_current_user)):
    return {"user": user_to_dict(current_user)}


@app.patch("/api/auth/profile")
def update_profile(body: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if "avatar" in body:
        current_user.avatar = body["avatar"]
    if "major" in body:
        current_user.major = body["major"]
    if "display_name" in body:
        current_user.display_name = body["display_name"]
    db.commit()
    return {"user": user_to_dict(current_user)}


# ── exam routes ───────────────────────────────────────────────────

@app.get("/api/exams")
def list_exams(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exams = db.query(Exam).filter(Exam.user_id == current_user.id).order_by(Exam.pinned.desc(), Exam.date.asc()).all()
    return [exam_to_dict(e) for e in exams]


@app.post("/api/exams")
def create_exam(body: ExamCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.type not in ("exam", "assignment"):
        raise HTTPException(status_code=400, detail="type 必须是 exam 或 assignment")
    exam = Exam(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        subject=body.subject,
        date=body.date,
        time=body.time,
        type=body.type,
        location_place=body.location_place,
        location_room=body.location_room,
        progress=body.progress,
        notes=body.notes,
        pinned=int(body.pinned),
        completed=int(body.completed),
    )
    db.add(exam)
    db.commit()
    return exam_to_dict(exam)


@app.get("/api/exams/{exam_id}")
def get_exam(exam_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    return exam_to_dict(exam)


@app.put("/api/exams/{exam_id}")
def update_exam(exam_id: str, body: ExamUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    update_data = body.dict(exclude_unset=True)
    if "pinned" in update_data:
        update_data["pinned"] = int(body.pinned)
    if "completed" in update_data:
        update_data["completed"] = int(body.completed)
    if "type" in update_data and body.type not in ("exam", "assignment"):
        raise HTTPException(status_code=400, detail="type 必须是 exam 或 assignment")

    for key, value in update_data.items():
        setattr(exam, key, value)
    exam.updated_at = datetime.utcnow()
    db.commit()
    return exam_to_dict(exam)


@app.patch("/api/exams/{exam_id}/toggle-completed")
def toggle_completed(exam_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    exam.completed = 1 - exam.completed
    db.commit()
    return exam_to_dict(exam)


@app.patch("/api/exams/{exam_id}/toggle-pinned")
def toggle_pinned(exam_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    exam.pinned = 1 - exam.pinned
    db.commit()
    return exam_to_dict(exam)


@app.delete("/api/exams/{exam_id}")
def delete_exam(exam_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    db.delete(exam)
    db.commit()
    return {"message": "已删除", "id": exam_id}


# ── location routes ────────────────────────────────────────────────

class LocationBody(BaseModel):
    name: str


@app.get("/api/locations")
def list_locations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    locs = db.query(Location).filter(Location.user_id == current_user.id).order_by(Location.name).all()
    return [{"id": l.id, "name": l.name} for l in locs]


@app.post("/api/locations")
def create_location(body: LocationBody, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="地点名称不能为空")
    existing = db.query(Location).filter(Location.user_id == current_user.id, Location.name == name).first()
    if existing:
        raise HTTPException(status_code=400, detail="该地点已存在")
    loc = Location(id=str(uuid.uuid4()), user_id=current_user.id, name=name)
    db.add(loc)
    db.commit()
    return {"id": loc.id, "name": loc.name}


@app.delete("/api/locations/{loc_id}")
def delete_location(loc_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    loc = db.query(Location).filter(Location.id == loc_id, Location.user_id == current_user.id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="地点不存在")
    db.delete(loc)
    db.commit()
    return {"message": "已删除", "id": loc_id}


# ── task routes ────────────────────────────────────────────────────

class TaskCreate(BaseModel):
    content: str


@app.get("/api/exams/{exam_id}/tasks")
def list_tasks(exam_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    tasks = db.query(TaskItem).filter(TaskItem.exam_id == exam_id).order_by(TaskItem.id).all()
    return [{"id": t.id, "content": t.content, "completed": bool(t.completed)} for t in tasks]


@app.post("/api/exams/{exam_id}/tasks")
def create_task(exam_id: str, body: TaskCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.user_id == current_user.id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    task = TaskItem(id=str(uuid.uuid4()), exam_id=exam_id, content=body.content.strip())
    db.add(task)
    db.commit()
    return {"id": task.id, "content": task.content, "completed": False}


@app.patch("/api/tasks/{task_id}/toggle")
def toggle_task(task_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(TaskItem).join(Exam).filter(TaskItem.id == task_id, Exam.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    task.completed = 1 - task.completed
    db.commit()
    return {"id": task.id, "content": task.content, "completed": bool(task.completed)}


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(TaskItem).join(Exam).filter(TaskItem.id == task_id, Exam.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    db.delete(task)
    db.commit()
    return {"message": "已删除", "id": task_id}


# ── static files ──────────────────────────────────────────────────

app.mount("/", StaticFiles(directory=".", html=True), name="static")
