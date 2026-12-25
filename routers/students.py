# -*- coding: utf-8 -*-
"""
موجه إدارة الطلاب ومسارات القراءة والحلقات والختمات (Students Router)
"""

import json
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

import database as db
from security_utils import verify_local_request

router = APIRouter()

class StudentModel(BaseModel):
    name: str
    nickname: Optional[str] = None
    student_number: Optional[str] = None
    gender: Optional[str] = "طالب"
    nationality: Optional[str] = None
    country: Optional[str] = None
    address: Optional[str] = None
    dob: Optional[str] = None
    enrollment_date: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    extra_contacts: Optional[Any] = None
    notes: Optional[str] = None
    student_level: Optional[str] = "متوسط (ضبط الرواية والأحكام)"
    reading_mode: Optional[str] = "القراءة غيباً من الحفظ"
    target_qiraat: Optional[str] = "رواية حفص عن عاصم من طريق الشاطبية"
    assigned_sheikh_id: Optional[int] = None
    assigned_track_id: Optional[int] = None
    standing_excuse_type: Optional[str] = None
    standing_excuse_reason: Optional[str] = None
    standing_excuse_date: Optional[str] = None
    allow_homonym: Optional[bool] = False

class StudentReadingPathModel(BaseModel):
    qari: str
    rawi: str
    tareeq: Optional[str] = None
    path_display: Optional[str] = None
    is_primary: Optional[int] = 0
    notes: Optional[str] = None

class StudentKhatmahModel(BaseModel):
    student_id: Optional[int] = None
    sheikh_id: Optional[int] = None
    start_date: Optional[str] = None
    completion_date: Optional[str] = None
    status: Optional[str] = "completed_no_ijazah"
    status_text: Optional[str] = "إتمام ختمة تلاوة وعرض (دون منح إجازة) - توجيه لبدء ختمة جديدة لمزيد من التمكين والإتقان"
    khatmah_number: Optional[int] = None
    qari: Optional[str] = None
    rawi: Optional[str] = None
    tareeq: Optional[str] = None
    qiraat_type: Optional[str] = None
    reading_mode: Optional[str] = None
    ghaiban_until_surah: Optional[str] = None
    ghaiban_until_ayah: Optional[int] = None
    reading_path_summary: Optional[str] = None
    recommendations: Optional[str] = None
    notes: Optional[str] = None


class ReadingModeTransitionModel(BaseModel):
    reading_mode: str
    document_mixed: Optional[bool] = False
    ghaiban_until_surah: Optional[str] = None
    ghaiban_until_ayah: Optional[int] = None
    sheikh_id: Optional[int] = None

class EnrollStudentCircleModel(BaseModel):
    track_id: int
    enrollment_type: Optional[str] = "primary"
    notes: Optional[str] = ""

class AssignStudentTrackModel(BaseModel):
    track_id: Optional[int] = None

for _m in [StudentModel, StudentReadingPathModel, StudentKhatmahModel, ReadingModeTransitionModel, EnrollStudentCircleModel, AssignStudentTrackModel]:
    try:
        _m.model_rebuild()
    except Exception:
        pass

# يجب تسجيل المسارات الثابتة قبل {student_id} لتفادي تعارض التوجيه
@router.get("/api/students/generate-number")
def get_generated_student_number(
    name: Optional[str] = None,
    dob: Optional[str] = None,
    enrollment_date: Optional[str] = None,
    student_id: Optional[int] = None,
    sheikh_id: Optional[int] = None,
):
    effective_sheikh_id = sheikh_id or db.get_current_sheikh_id()
    num = db.generate_student_number(
        name=name, dob=dob, enrollment_date=enrollment_date, student_id=student_id, sheikh_id=effective_sheikh_id
    )
    return {"student_number": num}

@router.get("/api/students")
def list_students(search: str = "", sheikh_id: Optional[int] = None):
    return db.get_all_students(search=search, sheikh_id=sheikh_id)

@router.get("/api/students/deleted")
def list_deleted_students(sheikh_id: Optional[int] = None):
    """استرجاع قائمة الطلاب الموجودين في قسم المحذوفات للمقرئ المختار"""
    try:
        db.auto_archive_long_absent_students(threshold_days=60)
    except Exception:
        pass
    return db.get_deleted_students(sheikh_id=sheikh_id)

@router.post("/api/students/auto-archive-long-absences")
def auto_archive_students(threshold_days: int = 60):
    """أرشفة الطلاب المنقطعين لأكثر من شهرين تلقائياً إلى قسم المحذوفات"""
    return db.auto_archive_long_absent_students(threshold_days=threshold_days)

@router.get("/api/students/{student_id}")
def get_student(student_id: int):
    stu = db.get_student_by_id(student_id)
    if not stu:
        raise HTTPException(status_code=404, detail="الطالب غير موجود")
    active_sh = db.get_current_sheikh_id()
    if active_sh is not None and stu.get("assigned_sheikh_id") and stu["assigned_sheikh_id"] != active_sh:
        raise HTTPException(status_code=403, detail="الطالب غير مسند لهذا المقرئ ولا يمكن الوصول لبياناته")
    return stu

@router.post("/api/students")
def create_student(student: StudentModel):
    if not student.name.strip():
        raise HTTPException(status_code=400, detail="اسم الطالب مطلوب")
    try:
        from repositories.students_repo import DuplicateStudentError
        student_id = db.create_student(student.dict())
        return {"id": student_id, "message": "تم إضافة الطالب بنجاح"}
    except DuplicateStudentError as e:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "DUPLICATE_STUDENT",
                "level": e.level,
                "message": e.message,
                "existing": e.existing,
            },
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))

@router.put("/api/students/{student_id}")
def update_student(student_id: int, student: StudentModel):
    try:
        updated = db.update_student(student_id, student.dict())
        if not updated:
            raise HTTPException(status_code=404, detail="تعذر التحديث، الطالب غير موجود")
        return {"message": "تم تحديث بيانات الطالب بنجاح"}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

class StandingExcuseUpdateModel(BaseModel):
    standing_excuse_type: Optional[str] = None
    standing_excuse_reason: Optional[str] = None

@router.put("/api/students/{student_id}/standing-excuse")
def update_student_standing_excuse_api(student_id: int, payload: StandingExcuseUpdateModel):
    """تحديث حالة العذر الاستثنائي المعتمد للطالب فقط"""
    try:
        res = db.update_student_standing_excuse(
            student_id,
            standing_excuse_type=payload.standing_excuse_type,
            standing_excuse_reason=payload.standing_excuse_reason,
        )
        if not res.get("updated"):
            raise HTTPException(status_code=404, detail="تعذر التحديث، الطالب غير موجود")
        return {
            "message": "تم حفظ حالة العذر الاستثنائي للطالب بنجاح",
            **res,
        }
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))

@router.delete("/api/students/{student_id}")
def delete_student(student_id: int):
    """نقل الطالب إلى قسم المحذوفات"""
    try:
        deleted = db.soft_delete_student(student_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="تعذر طي القيد، الطالب غير موجود")
        return {"message": "تم طي قيد الطالب ونقله إلى ديوان الأرشيف بنجاح"}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))

@router.post("/api/students/{student_id}/restore")
def restore_student(student_id: int):
    """استعادة الطالب من ديوان الأرشيف"""
    restored = db.restore_student(student_id)
    if not restored:
        raise HTTPException(status_code=404, detail="تعذر الاستعادة، الطالب غير موجود في ديوان الأرشيف")
    return {"message": "تمت استعادة الطالب بنجاح إلى قائمة الطلاب النشطين"}

@router.delete("/api/students/{student_id}/permanent")
def permanent_delete_student(student_id: int, request: Request):
    """إزالة مسودة طالب فارغة نهائياً (مع حماية السجلات التاريخية والإجازات)"""
    verify_local_request(request)
    try:
        deleted = db.permanent_delete_student(student_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="تعذر الإزالة، الطالب غير موجود")
        return {"message": "تمت إزالة المسودة الفارغة نهائياً"}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))

@router.get("/api/students/{student_id}/profile")
def get_student_profile(student_id: int, archive_view: bool = False):
    profile = db.get_student_profile(student_id)
    if not profile:
        raise HTTPException(status_code=404, detail="ملف الطالب غير موجود")
    stu_obj = profile.get("student") or profile
    if archive_view:
        return profile
    active_sh = db.get_current_sheikh_id()
    if not active_sh:
        raise HTTPException(status_code=403, detail="يرجى اختيار وتفعيل المقرئ أولاً لعرض ملف الطالب وسجل الإتقان")
    if stu_obj.get("assigned_sheikh_id") and stu_obj["assigned_sheikh_id"] != active_sh:
        raise HTTPException(status_code=403, detail="ملف الطالب خاص بمقرئ آخر ولا يمكن الاطلاع عليه")
    return profile

@router.get("/api/students/{student_id}/last-session")
def get_student_last_session(student_id: int):
    """جلب آخر جلسة مسجلة للطالب (مقارنة واستعراض ومتابعة التسميع)"""
    active_sh = db.get_current_sheikh_id()
    if not active_sh:
        raise HTTPException(status_code=403, detail="يرجى اختيار وتفعيل المقرئ أولاً")
    stu = db.get_student_by_id(student_id)
    if not stu:
        raise HTTPException(status_code=404, detail="الطالب غير موجود")
    if stu.get("assigned_sheikh_id") and stu["assigned_sheikh_id"] != active_sh:
        raise HTTPException(status_code=403, detail="الطالب مسند إلى مقرئ آخر")
    data = db.get_student_last_session(student_id)
    if not data:
        return {
            "has_previous_session": False,
            "student_id": student_id,
            "current_khatmah_grade": None,
            "is_new_khatmah": True,
            "message": "لا توجد جلسات سابقة مسجلة لهذا الطالب",
        }
    return data

@router.get("/api/students/{student_id}/reading-paths")
def get_student_paths(student_id: int):
    return db.get_student_reading_paths(student_id)

@router.post("/api/students/{student_id}/reading-paths")
def add_student_path(student_id: int, path: StudentReadingPathModel):
    p_id = db.create_student_reading_path(student_id, path.dict())
    return {"id": p_id, "message": "تم حفظ المسار القرائي للطالب"}

@router.get("/api/students/{student_id}/circles")
def get_student_enrolled_circles(student_id: int):
    """جلب جميع الحلقات والدروس المنتسب لها الطالب"""
    return db.get_student_circles(student_id)

@router.post("/api/students/{student_id}/enroll-circle")
def enroll_student_in_circle_api(student_id: int, payload: EnrollStudentCircleModel):
    """قيد طالب في حلقة/درس للشيخ (أساسي أو إضافي)"""
    return db.enroll_student_in_circle(
        student_id=student_id,
        track_id=payload.track_id,
        enrollment_type=payload.enrollment_type or "primary",
        notes=payload.notes,
    )

@router.delete("/api/students/{student_id}/enroll-circle/{track_id}")
def unenroll_student_from_circle_api(student_id: int, track_id: int):
    """إلغاء قيد طالب من حلقة معينة"""
    return db.unenroll_student_from_circle(student_id=student_id, track_id=track_id)

@router.post("/api/students/{student_id}/assign-track")
def assign_student_track_api(student_id: int, payload: AssignStudentTrackModel):
    """تخصيص حلقة/مسار الطالب بنقرة واحدة"""
    return db.assign_student_track(student_id=student_id, track_id=payload.track_id)

@router.get("/api/students/{student_id}/khatmahs/breakdown")
def get_student_khatmah_breakdown(student_id: int, khatmah_number: Optional[int] = None, khatmah_id: Optional[int] = None):
    """استرجاع تقرير فترات ونسب القراءة غيباً ونظراً للختمة الحالية أو المحددة"""
    return db.analyze_student_khatmah_reading_modes(student_id, khatmah_number=khatmah_number, khatmah_id=khatmah_id)

@router.get("/api/students/{student_id}/activity-report")
def get_student_comprehensive_activity_report(student_id: int):
    """استخراج التقرير الشامل لنشاط الطالب القرآني وسجل الختمات والإتقان"""
    return db.get_student_activity_report(student_id)

@router.get("/api/students/{student_id}/guardian-summary")
def get_student_guardian_summary_endpoint(student_id: int):
    """استخراج ملخص متابعة الطالب وولي الأمر المنسق للطباعة والمشاركة عبر WhatsApp"""
    stu = db.get_student_by_id(student_id)
    if not stu:
        raise HTTPException(status_code=404, detail="الطالب غير موجود")
    active_sh = db.get_current_sheikh_id()
    if active_sh is not None and stu.get("assigned_sheikh_id") and stu["assigned_sheikh_id"] != active_sh:
        raise HTTPException(status_code=403, detail="ملف الطالب خاص بمقرئ آخر ولا يمكن الاطلاع عليه")
    return db.get_student_guardian_summary(student_id)

@router.get("/api/students/{student_id}/khatmahs")
def get_student_khatmahs(student_id: int):
    return db.get_student_khatmahs(student_id)

@router.post("/api/students/{student_id}/khatmahs")
def record_student_khatmah(student_id: int, data: StudentKhatmahModel):
    payload = data.dict()
    payload["student_id"] = student_id
    khatmah_id = db.record_student_khatmah(payload)
    return {
        "id": khatmah_id,
        "message": "تم توثيق إتمام الختمة في سجل الطالب بنجاح، وتهيئة البدء في الختمة الجديدة",
    }

@router.put("/api/students/khatmahs/{khatmah_id}")
def update_student_khatmah(khatmah_id: int, data: StudentKhatmahModel):
    updated = db.update_student_khatmah(khatmah_id, data.dict(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="توثيق الختمة غير موجود")
    return {"message": "تم تعديل وحفظ بيانات الختمة بنجاح"}


@router.put("/api/students/{student_id}/reading-mode-sync")
def sync_student_reading_mode(student_id: int, data: ReadingModeTransitionModel):
    """مزامنة تغيير طريقة القراءة من الواجهة الرئيسية مع سجل الطالب والختمة الجارية"""
    result = db.sync_student_reading_mode_transition(
        student_id=student_id,
        new_mode=data.reading_mode,
        document_mixed=bool(data.document_mixed),
        ghaiban_until_surah=data.ghaiban_until_surah,
        ghaiban_until_ayah=data.ghaiban_until_ayah,
        sheikh_id=data.sheikh_id,
    )
    if not result.get("updated"):
        raise HTTPException(status_code=404, detail=result.get("error") or "الطالب غير موجود")
    return {
        **result,
        "message": "تم تحديث طريقة القراءة ومزامنتها مع الختمة الجارية بنجاح",
    }

@router.delete("/api/students/khatmahs/{khatmah_id}")
def delete_student_khatmah(khatmah_id: int):
    deleted = db.delete_student_khatmah(khatmah_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="توثيق الختمة غير موجود")
    return {"message": "تم حذف توثيق الختمة بنجاح"}

@router.put("/api/students/{student_id}/active-khatmah-path")
def set_active_khatmah_path(student_id: int, data: Dict[str, Any]):
    """تحديث وتثبيت نظام التلاوة المرافق لختمة الطالب"""
    qari = data.get("qari")
    rawi = data.get("rawi")
    tareeq = data.get("tareeq")
    path_display = data.get("path_display") or f"{rawi or ''} عن {qari or ''}".strip()
    reset_to_fatihah = data.get("reset_to_fatihah", False)
    reading_mode = data.get("reading_mode")
    assigned_sheikh_id = data.get("assigned_sheikh_id")
    selected_qiraat = data.get("selected_qiraat")

    notes = json.dumps({"selected_qiraat": selected_qiraat}, ensure_ascii=False) if selected_qiraat else None

    db.set_student_primary_path(student_id, qari=qari, rawi=rawi, tareeq=tareeq, path_display=path_display, notes=notes)
    db.update_student_target_qiraat(student_id, path_display)

    if reading_mode:
        conn = db.get_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE students SET reading_mode = ? WHERE id = ?", (reading_mode, student_id))
        conn.commit()
        conn.close()

    if assigned_sheikh_id:
        conn = db.get_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE students SET assigned_sheikh_id = ? WHERE id = ?", (int(assigned_sheikh_id), student_id))
        conn.commit()
        conn.close()

    return {
        "message": "تم تحديث وتثبيت نظام التلاوة المرافق لختمة الطالب بنجاح",
        "path_display": path_display,
        "reset_to_fatihah": reset_to_fatihah,
    }

@router.get("/api/students/{student_id}/khatmah-forecast")
def get_student_khatmah_forecast(student_id: int):
    """حساب مؤشر التقدم والتنبؤ بالختمة استناداً إلى سجل جلسات التلاوة الفعلي"""
    import datetime as _dt
    conn = db.get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT session_date, page_number
            FROM sessions
            WHERE student_id = ? AND attendance_status = 'present'
            ORDER BY session_date ASC, id ASC
            """,
            (student_id,),
        )
        rows = cur.fetchall()
        total_pages = 604
        present_count = len(rows)
        pages = [int(r["page_number"]) for r in rows if r["page_number"] and int(r["page_number"]) > 0]
        current_page = max(pages) if pages else 0
        remaining_pages = max(0, total_pages - current_page)
        progress_pct = round((current_page / total_pages) * 100, 1) if current_page > 0 else 0.0

        pages_per_week = 0.0
        estimated_weeks = None
        forecast_date = None
        if len(rows) >= 2 and current_page > 0:
            try:
                d_first = _dt.date.fromisoformat(str(rows[0]["session_date"])[:10])
                d_last = _dt.date.fromisoformat(str(rows[-1]["session_date"])[:10])
                weeks_elapsed = max(1.0, (d_last - d_first).days / 7.0)
                pages_per_week = round(current_page / weeks_elapsed, 1)
                if pages_per_week > 0 and remaining_pages > 0:
                    estimated_weeks = round(remaining_pages / pages_per_week, 1)
                    forecast_date = (_dt.date.today() + _dt.timedelta(weeks=estimated_weeks)).isoformat()
            except Exception:
                pass
        elif current_page > 0:
            pages_per_week = float(current_page)
            estimated_weeks = round(remaining_pages / max(1.0, pages_per_week), 1) if remaining_pages > 0 else 0.0
            forecast_date = (_dt.date.today() + _dt.timedelta(weeks=estimated_weeks)).isoformat()

        return {
            "student_id": student_id,
            "present_sessions": present_count,
            "current_page": current_page,
            "total_pages": total_pages,
            "remaining_pages": remaining_pages,
            "progress_pct": progress_pct,
            "pages_per_week": pages_per_week,
            "estimated_weeks_remaining": estimated_weeks,
            "forecast_completion_date": forecast_date,
        }
    finally:
        conn.close()
