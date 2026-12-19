# -*- coding: utf-8 -*-
"""
موجه جلسات التسميع والمواعيد والتقويم والحلقات وأسباب الغياب (Sessions & Schedule Router)
"""

import re
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel

import database as db
import security_utils  # noqa: F401 - ensures Pydantic v1/v2 compatibility shim
from tajweed_rules_data import QURAN_SURAHS

router = APIRouter()

QURAN_SURAHS_AYAS_COUNT = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
    123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
    112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
    34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
    54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
    60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
    14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
    28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
    29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
    15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
    11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
    5, 4, 5, 6,
]

_ABSENCE_CLEARED_FIELDS = [
    "surah", "to_surah", "from_verse", "to_verse", "page_number",
    "juz_number", "hizb_number", "rub_number", "rub_in_hizb",
    "rub_overall", "rub_start_text", "ayah_text", "tajweed_errors_text",
    "grade", "revisit_notes",
]


class SessionModel(BaseModel):
    student_id: int
    session_date: str
    attendance_status: str  # 'present' or 'absent'
    absence_reason: Optional[str] = None
    surah: Optional[str] = None
    to_surah: Optional[str] = None
    from_verse: Optional[int] = None
    to_verse: Optional[int] = None
    page_number: Optional[int] = None
    juz_number: Optional[int] = None
    hizb_number: Optional[int] = None
    rub_number: Optional[int] = None
    rub_in_hizb: Optional[int] = None
    rub_overall: Optional[int] = None
    rub_start_text: Optional[str] = None
    ayah_text: Optional[str] = None
    tajweed_errors_text: Optional[str] = None
    grade: Optional[str] = None
    sheikh_id: Optional[int] = None
    appointment_id: Optional[int] = None
    reading_mode: Optional[str] = "القراءة غيباً من الحفظ"
    qari: Optional[str] = None
    rawi: Optional[str] = None
    tareeq: Optional[str] = None
    passage_status: Optional[str] = None
    revisit_notes: Optional[str] = None
    track_id: Optional[int] = None
    lesson_type: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    duration_minutes: Optional[int] = None
    duration_display: Optional[str] = None


class AppointmentModel(BaseModel):
    student_id: int
    sheikh_id: Optional[int] = None
    appointment_date: str
    start_time: str
    end_time: Optional[str] = None
    qari: Optional[str] = None
    rawi: str
    tareeq: Optional[str] = None
    path_display: Optional[str] = None
    status: Optional[str] = "scheduled"
    notes: Optional[str] = None


class SheikhExcuseModel(BaseModel):
    reason_text: str
    description: Optional[str] = ""


class BatchSheikhApologyModel(BaseModel):
    session_date: Optional[str] = None
    absence_reason: str
    days_window: Optional[int] = 7
    sheikh_id: Optional[int] = None


class ScheduleConfigModel(BaseModel):
    sheikh_id: Optional[int] = None
    off_days: List[int]
    require_weekly_activity: Optional[int] = 1
    notes: Optional[str] = None


class CustomHolidayModel(BaseModel):
    holiday_date: str
    sheikh_id: Optional[int] = None
    track_id: Optional[int] = None
    title: str
    apply_to_active_only: Optional[int] = 1
    notes: Optional[str] = None


class PreviewHolidayModel(BaseModel):
    holiday_date: str
    sheikh_id: Optional[int] = None
    track_id: Optional[int] = None
    apply_to_active_only: Optional[int] = 1


class SheikhTrackCreateModel(BaseModel):
    sheikh_id: int
    track_name: str
    track_category: Optional[str] = "adults"
    circle_type: Optional[str] = "memorization"
    lesson_curriculum: Optional[str] = ""
    target_gender: Optional[str] = "all"
    display_order: Optional[int] = 0
    work_days: Optional[List[int]] = None
    off_days: Optional[List[int]] = None
    require_weekly_activity: Optional[int] = 1
    target_period: Optional[str] = ""
    notes: Optional[str] = ""


class SheikhTrackUpdateModel(BaseModel):
    track_name: Optional[str] = None
    track_category: Optional[str] = None
    circle_type: Optional[str] = None
    lesson_curriculum: Optional[str] = None
    target_gender: Optional[str] = None
    display_order: Optional[int] = None
    work_days: Optional[List[int]] = None
    off_days: Optional[List[int]] = None
    require_weekly_activity: Optional[int] = None
    target_period: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[int] = None


class BatchTrackItemModel(BaseModel):
    id: int
    track_name: Optional[str] = None
    track_category: Optional[str] = None
    circle_type: Optional[str] = None
    lesson_curriculum: Optional[str] = None
    target_gender: Optional[str] = None
    display_order: Optional[int] = None
    work_days: Optional[List[int]] = None
    off_days: Optional[List[int]] = None
    require_weekly_activity: Optional[int] = None
    target_period: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[int] = None


class BatchSheikhTracksUpdateModel(BaseModel):
    sheikh_id: int
    tracks: List[BatchTrackItemModel]


for _m in [
    SessionModel, AppointmentModel, SheikhExcuseModel, BatchSheikhApologyModel,
    ScheduleConfigModel, CustomHolidayModel, PreviewHolidayModel,
    SheikhTrackCreateModel, SheikhTrackUpdateModel, BatchTrackItemModel, BatchSheikhTracksUpdateModel,
]:
    try:
        _m.model_rebuild()
    except Exception:
        pass


def _norm_surah(text: str) -> str:
    if not text:
        return ""
    t = str(text).strip()
    t = re.sub(r'^\d+[\s\.\-]+', '', t)
    t = re.sub(r'^سورة\s+', '', t)
    t = re.sub(r'[إأآا]', 'ا', t)
    t = re.sub(r'[ةه]$', 'ة', t)
    t = re.sub(r'[\u064B-\u065F\u0670]', '', t)
    return t.strip()


def _get_quran_surah_index(surah_name: Optional[str]) -> int:
    if not surah_name:
        return -1
    raw = str(surah_name).strip()
    for idx, s in enumerate(QURAN_SURAHS):
        if s == raw:
            return idx
    norm_input = _norm_surah(raw)
    norm_list = [_norm_surah(s) for s in QURAN_SURAHS]
    for idx, s_norm in enumerate(norm_list):
        if s_norm == norm_input:
            return idx
    if len(norm_input) >= 3:
        for idx, s_norm in enumerate(norm_list):
            if len(s_norm) >= 3 and (s_norm == norm_input or s_norm in norm_input or norm_input in s_norm):
                return idx
    return -1


def _normalize_session_payload(session_dict: Dict[str, Any], is_update: bool = False) -> None:
    """معالجة موحدة لحالات الغياب والتحقق من مسار التلاوة القرآني أحادي الاتجاه"""
    attendance_status = session_dict.get("attendance_status")
    if attendance_status in ("excused", "absent"):
        session_dict["attendance_status"] = "absent"
        if not session_dict.get("absence_reason"):
            session_dict["absence_reason"] = "عذر مسبق مقبول"
        for fld in _ABSENCE_CLEARED_FIELDS:
            session_dict[fld] = None
        return

    if attendance_status != "present":
        return

    action_word = "تعديل" if is_update else "توثيق"
    surah_val = session_dict.get("surah")
    if not surah_val or not str(surah_val).strip():
        raise HTTPException(
            status_code=422,
            detail=f"لا يمكن {action_word} جلسة الحضور والتسميع بدون تحديد سورة بداية القراءة.",
        )

    to_surah_val = session_dict.get("to_surah")
    # إذا تُركت سورة النهاية فارغة (-- نفس السورة --)، فالمقصود نفس سورة البداية
    effective_to_surah = to_surah_val.strip() if (to_surah_val and str(to_surah_val).strip()) else str(surah_val).strip()

    from_verse_val = session_dict.get("from_verse")
    to_verse_val = session_dict.get("to_verse")
    if from_verse_val is None or str(from_verse_val).strip() == "":
        if is_update:
            return
        raise HTTPException(
            status_code=422,
            detail=f"لا يمكن {action_word} جلسة الحضور والتسميع بدون تحديد آية بداية القراءة.",
        )
    if to_verse_val is None or str(to_verse_val).strip() == "":
        if is_update:
            return
        raise HTTPException(
            status_code=422,
            detail=f"لا يمكن {action_word} جلسة الحضور والتسميع بدون تحديد آية نهاية القراءة.",
        )

    try:
        fv = int(from_verse_val)
        tv = int(to_verse_val)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=422,
            detail="يجب أن يكون رقم آية البداية وآية النهاية عدداً صحيحاً.",
        )

    from_idx = _get_quran_surah_index(surah_val)
    to_idx = _get_quran_surah_index(effective_to_surah)
    if from_idx == -1:
        raise HTTPException(status_code=422, detail=f"اسم سورة البداية غير معروف: {surah_val}")
    if to_idx == -1:
        raise HTTPException(status_code=422, detail=f"اسم سورة النهاية غير معروف: {effective_to_surah}")

    from_max = QURAN_SURAHS_AYAS_COUNT[from_idx] if 0 <= from_idx < len(QURAN_SURAHS_AYAS_COUNT) else 286
    to_max = QURAN_SURAHS_AYAS_COUNT[to_idx] if 0 <= to_idx < len(QURAN_SURAHS_AYAS_COUNT) else 286

    if fv < 1 or fv > from_max:
        raise HTTPException(
            status_code=422,
            detail=f"آية البداية ({fv}) خارج نطاق آيات سورة {surah_val} (من 1 إلى {from_max}).",
        )
    if tv < 1 or tv > to_max:
        raise HTTPException(
            status_code=422,
            detail=f"آية النهاية ({tv}) خارج نطاق آيات سورة {effective_to_surah} (من 1 إلى {to_max}).",
        )

    # السماح بالالتفاف من أواخر المصحف (جزء عمّ حتى سورة الناس) إلى بداية المصحف (الفاتحة أو البقرة) لإتمام الختمة وبداية ختمة جديدة
    is_khatmah_wrap = (from_idx >= 77 and to_idx <= 1)

    if to_idx < from_idx and not is_khatmah_wrap:
        raise HTTPException(
            status_code=422,
            detail=f"خطأ في مسار التلاوة: سورة النهاية ({effective_to_surah}) تسبق سورة البداية ({surah_val}) في ترتيب المصحف.",
        )

    if to_idx == from_idx and tv < fv:
        raise HTTPException(
            status_code=422,
            detail=f"خطأ في مسار التلاوة: آية النهاية ({tv}) أقل من آية البداية ({fv}) في نفس سورة {surah_val}.",
        )

    session_dict["from_verse"] = fv
    session_dict["to_verse"] = tv


def _link_session_to_appointment(appointment_id: Optional[Any], session_dict: Dict[str, Any], session_id: int) -> None:
    if appointment_id:
        db.link_appointment_to_session(int(appointment_id), session_id)
        return
    appts = db.get_appointments(
        date_str=session_dict.get("session_date"),
        student_id=session_dict.get("student_id"),
        status="scheduled",
    )
    if appts:
        db.link_appointment_to_session(appts[0]["id"], session_id)


@router.get("/api/sessions")
def list_sessions(
    student_id: Optional[int] = None,
    limit: int = 50,
    feed: Optional[str] = None,
    include_all: bool = False,
    sheikh_id: Optional[int] = None,
):
    exclude_long_absent = False if (include_all or student_id is not None) else True
    prioritize_recitations = feed == "recent"
    return db.get_sessions(
        student_id=student_id,
        limit=limit,
        exclude_long_absent=exclude_long_absent,
        prioritize_recitations=prioritize_recitations,
        sheikh_id=sheikh_id,
    )


@router.post("/api/sessions")
def create_session(session: SessionModel):
    session_dict = session.dict()
    student_id = session_dict.get("student_id")
    session_date = session_dict.get("session_date")
    active_sh = db.get_current_sheikh_id()
    sheikh_id = session_dict.get("sheikh_id") or active_sh
    if not sheikh_id:
        raise HTTPException(status_code=422, detail="لا يمكن تسجيل جلسة دون تحديد المقرئ المشرف.")

    stu = db.get_student_by_id(student_id)
    if not stu:
        raise HTTPException(status_code=404, detail="الطالب المحدد غير موجود في النظام.")
    if stu.get("assigned_sheikh_id") and stu["assigned_sheikh_id"] != sheikh_id:
        raise HTTPException(status_code=403, detail="غير مصرح: الطالب مسند إلى مقرئ آخر ولا يمكن لمقرئ آخر تسجيل جلسات أو معلومات له.")

    _normalize_session_payload(session_dict, is_update=False)
    attendance_status = session_dict.get("attendance_status")

    existing = db.get_session_by_student_and_date(student_id, session_date)
    if existing:
        is_placeholder_or_absence = (
            existing.get("attendance_status") == "absent"
            or not existing.get("surah")
            or str(existing.get("surah") or "").strip() == ""
        )
        if is_placeholder_or_absence:
            appointment_id = session_dict.pop("appointment_id", None)
            session_id = existing["id"]
            db.update_session(session_id, session_dict)
            _link_session_to_appointment(appointment_id, session_dict, session_id)
            msg = "تم حفظ وتحديث جلسة الطالب بنجاح" if attendance_status == "present" else "تم حفظ وتوثيق عذر/غياب الطالب بنجاح"
            return {"id": session_id, "message": msg, "updated": True}

        student_name = existing.get("student_name") or "الطالب"
        raise HTTPException(
            status_code=409,
            detail={
                "message": f"تم حفظ جلسة بالفعل للطالب ({student_name}) في هذا اليوم والتاريخ ({session_date}). يمنع تكرار حفظ أكثر من جلسة في نفس اليوم.",
                "already_saved": True,
                "session_id": existing.get("id"),
                "student_id": student_id,
                "student_name": student_name,
                "session_date": session_date,
                "surah": existing.get("surah"),
                "from_verse": existing.get("from_verse"),
                "to_verse": existing.get("to_verse"),
                "sheikh_name": existing.get("sheikh_name"),
            },
        )

    appointment_id = session_dict.pop("appointment_id", None)
    try:
        session_id = db.create_session(session_dict)
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    _link_session_to_appointment(appointment_id, session_dict, session_id)
    msg = "تم حفظ الجلسة بنجاح وتوثيق أخطاء التجويد في السجل" if attendance_status == "present" else "تم حفظ وتوثيق عذر/غياب الطالب بنجاح"
    return {"id": session_id, "message": msg}


# المسارات الثابتة للجلسات قبل {session_id}
@router.post("/api/sessions/auto-mark-absences")
def auto_mark_absences(payload: Optional[Dict[str, Any]] = None):
    """رصد غياب الطلاب الذين لم يقرؤوا في يوم محدد من أيام الأسبوع بدون عذر تلقائياً"""
    target_date = str(payload["date"]).strip() if (payload and payload.get("date")) else None
    if not target_date:
        import datetime
        target_date = datetime.date.today().isoformat()
    return db.auto_mark_weekday_absences(target_date)


@router.post("/api/sessions/sync-all-absences")
def sync_all_absences(limit_days: int = Query(30, ge=1, le=365)):
    """مزامنة غياب أيام الأسبوع السابقة لجميع الطلاب الذين لم يقرؤوا في الحلقات النشطة"""
    return db.sync_all_active_weekday_absences(limit_days=limit_days)


@router.get("/api/sessions/batch-sheikh-apology/preview")
def preview_batch_sheikh_apology(
    date: Optional[str] = None,
    days_window: int = Query(7, ge=1, le=60),
    sheikh_id: Optional[int] = Query(None),
):
    """معاينة حية وإحصائيات للطلاب المؤهلين والمحميين المحصورة حصرياً بطلاب الشيخ المعني"""
    return db.get_batch_sheikh_apology_preview(target_date=date, days_window=days_window, sheikh_id=sheikh_id)


@router.post("/api/sessions/batch-sheikh-apology")
def post_batch_sheikh_apology(payload: BatchSheikhApologyModel):
    """تطبيق الغياب بعذر لجميع الطلاب النشطين الحاضرين في الأسبوع الأخير بأمر واحد مع حماية من قرأ اليوم"""
    if not payload.absence_reason or not payload.absence_reason.strip():
        raise HTTPException(status_code=400, detail="سبب وعذر الغياب مطلوب")
    try:
        return db.execute_batch_sheikh_apology(
            target_date=payload.session_date,
            absence_reason=payload.absence_reason,
            days_window=payload.days_window or 7,
            sheikh_id=payload.sheikh_id,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر تنفيذ الإجراء الدفعي: {str(e)}")


@router.get("/api/sessions/{session_id}")
def get_session(session_id: int):
    session = db.get_session_by_id(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="الجلسة غير موجودة")
    return session


@router.put("/api/sessions/{session_id}")
def update_session(session_id: int, session: SessionModel):
    existing = db.get_session_by_id(session_id)
    if not existing:
        raise HTTPException(status_code=404, detail="تعذر التحديث، الجلسة غير موجودة")
    s_dict = session.dict()
    if s_dict.get("student_id") is not None and int(s_dict["student_id"]) != int(existing["student_id"]):
        raise HTTPException(
            status_code=422,
            detail="لا يمكن تغيير الطالب المرتبط بجلسة مسجلة مسبقاً.",
        )
    s_dict["student_id"] = int(existing["student_id"])
    _normalize_session_payload(s_dict, is_update=True)
    updated = db.update_session(session_id, s_dict)
    if not updated:
        raise HTTPException(status_code=404, detail="تعذر التحديث، الجلسة غير موجودة")
    return {"message": "تم تحديث بيانات الجلسة بنجاح"}


@router.delete("/api/sessions/{session_id}")
def delete_session(session_id: int):
    deleted = db.delete_session(session_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="الجلسة غير موجودة")
    return {"message": "تم حذف الجلسة بنجاح"}


@router.get("/api/appointments")
def list_appointments(
    date: Optional[str] = None,
    student_id: Optional[int] = None,
    sheikh_id: Optional[int] = None,
    rawi: Optional[str] = None,
    status: Optional[str] = None,
    q: Optional[str] = None,
):
    """استرجاع مواعيد القراءة مع الفلاتر والبحث"""
    return db.get_appointments(
        date_str=date, student_id=student_id, sheikh_id=sheikh_id, rawi=rawi, status=status, search=q
    )


@router.get("/api/appointments/{appointment_id}")
def get_appointment(appointment_id: int):
    appt = db.get_appointment_by_id(appointment_id)
    if not appt:
        raise HTTPException(status_code=404, detail="الموعد غير موجود")
    return appt


@router.post("/api/appointments")
def create_appointment(data: AppointmentModel):
    appt_id = db.create_appointment(data.dict())
    return {"id": appt_id, "message": "تمت إضافة موعد القراءة بنجاح"}


@router.put("/api/appointments/{appointment_id}")
def update_appointment(appointment_id: int, data: AppointmentModel):
    updated = db.update_appointment(appointment_id, data.dict())
    if not updated:
        raise HTTPException(status_code=404, detail="الموعد غير موجود")
    return {"message": "تم تحديث موعد القراءة بنجاح"}


@router.delete("/api/appointments/{appointment_id}")
def delete_appointment(appointment_id: int):
    deleted = db.delete_appointment(appointment_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="الموعد غير موجود")
    return {"message": "تم حذف موعد القراءة بنجاح"}


@router.patch("/api/appointments/{appointment_id}/status")
def patch_appointment_status(appointment_id: int, payload: Dict[str, str]):
    new_status = payload.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="الحالة مطلوبة")
    updated = db.update_appointment_status(appointment_id, new_status)
    if not updated:
        raise HTTPException(status_code=404, detail="الموعد غير موجود")
    return {"message": "تم تحديث حالة الموعد", "status": new_status}


@router.get("/api/schedule/config")
def get_schedule_configs():
    """الحصول على الإعداد العام وجداول أيام العطل الأسبوعية لجميع المشايخ"""
    return db.get_all_sheikh_workdays_configs()


@router.post("/api/schedule/config")
def save_schedule_config(payload: ScheduleConfigModel):
    """حفظ أو تحديث جدول أيام العطلة الأسبوعية للشيخ أو الإعداد العام للمقرأة"""
    return db.save_sheikh_workdays_config(
        sheikh_id=payload.sheikh_id,
        off_days=payload.off_days,
        require_weekly_activity=payload.require_weekly_activity if payload.require_weekly_activity is not None else 1,
        notes=payload.notes,
    )


@router.get("/api/schedule/holidays")
def get_schedule_holidays(sheikh_id: Optional[int] = Query(None), limit: int = Query(50, ge=1, le=200)):
    """استرجاع سجل الإجازات والعطلات الاستثنائية المسجلة"""
    return db.get_custom_holidays(sheikh_id=sheikh_id, limit=limit)


@router.post("/api/schedule/preview-holiday")
def preview_schedule_holiday(payload: PreviewHolidayModel):
    """معاينة حية للطلاب المشمولين والمحميين والمنقطعين قبل تطبيق الإجازة"""
    return db.preview_custom_holiday(
        holiday_date=payload.holiday_date,
        sheikh_id=payload.sheikh_id,
        apply_to_active_only=payload.apply_to_active_only if payload.apply_to_active_only is not None else 1,
    )


@router.post("/api/schedule/holidays")
def create_schedule_holiday(payload: CustomHolidayModel):
    """اعتماد إجازة مخصصة وتطبيق جلسات العذر الرسمية للطلاب المؤهلين بنقرة واحدة"""
    if not payload.title or not payload.title.strip():
        raise HTTPException(status_code=400, detail="عنوان وسبب الإجازة مطلوب")
    return db.add_custom_holiday(
        holiday_date=payload.holiday_date,
        sheikh_id=payload.sheikh_id,
        title=payload.title,
        apply_to_active_only=payload.apply_to_active_only if payload.apply_to_active_only is not None else 1,
        notes=payload.notes,
    )


@router.delete("/api/schedule/holidays/{holiday_id}")
def delete_schedule_holiday(holiday_id: int):
    """حذف وإلغاء إجازة مسجلة"""
    res = db.delete_custom_holiday(holiday_id)
    if not res.get("success"):
        raise HTTPException(status_code=404, detail=res.get("message", "الإجازة غير موجودة"))
    return res


@router.get("/api/sheikh-tracks")
def get_sheikh_tracks(sheikh_id: Optional[int] = Query(None), include_inactive: bool = Query(False)):
    """جلب قائمة مسارات وحلقات المشايخ (كبار، صغار، نساء...)"""
    return db.get_sheikh_session_tracks(sheikh_id=sheikh_id, include_inactive=include_inactive)


@router.post("/api/sheikh-tracks/batch-update")
def batch_update_sheikh_tracks_api(payload: BatchSheikhTracksUpdateModel):
    """حفظ وتحديث جميع حقول وحلقات الشيخ دفعة واحدة داخل معاملة ذرية"""
    tracks_list = [t.model_dump() for t in payload.tracks]
    res = db.batch_update_sheikh_tracks(sheikh_id=payload.sheikh_id, tracks_data=tracks_list)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message", "فشل الحفظ المجمع"))
    return res


@router.get("/api/sheikh-tracks/{track_id}")
def get_sheikh_track_by_id(track_id: int):
    """جلب تفاصيل مسار قرآني محدد"""
    track = db.get_sheikh_session_track_by_id(track_id)
    if not track:
        raise HTTPException(status_code=404, detail="المسار القرآني غير موجود")
    return track


@router.post("/api/sheikh-tracks")
def create_sheikh_track(payload: SheikhTrackCreateModel):
    """إنشاء حلقة/مسار جديد للشيخ بأيامه وقوانينه الخاصة وتصنيف منهجه"""
    if not payload.track_name or not payload.track_name.strip():
        raise HTTPException(status_code=400, detail="مسمى المسار مطلوب")
    return db.create_sheikh_session_track(
        sheikh_id=payload.sheikh_id,
        track_name=payload.track_name,
        track_category=payload.track_category or "adults",
        circle_type=payload.circle_type or "memorization",
        lesson_curriculum=payload.lesson_curriculum,
        target_gender=payload.target_gender or "all",
        display_order=payload.display_order or 0,
        work_days=payload.work_days,
        off_days=payload.off_days,
        require_weekly_activity=payload.require_weekly_activity if payload.require_weekly_activity is not None else 1,
        target_period=payload.target_period,
        notes=payload.notes,
    )


@router.put("/api/sheikh-tracks/{track_id}")
def update_sheikh_track(track_id: int, payload: SheikhTrackUpdateModel):
    """تحديث أيام وقوانين ومنهج مسار قرآني"""
    res = db.update_sheikh_session_track(
        track_id=track_id,
        track_name=payload.track_name,
        track_category=payload.track_category,
        circle_type=payload.circle_type,
        lesson_curriculum=payload.lesson_curriculum,
        target_gender=payload.target_gender,
        display_order=payload.display_order,
        work_days=payload.work_days,
        off_days=payload.off_days,
        require_weekly_activity=payload.require_weekly_activity,
        target_period=payload.target_period,
        notes=payload.notes,
        is_active=payload.is_active,
    )
    if not res.get("success"):
        raise HTTPException(status_code=404, detail=res.get("message", "تعذر تحديث المسار"))
    return res


@router.delete("/api/sheikh-tracks/{track_id}")
def delete_sheikh_track(track_id: int, transfer_to: Optional[int] = Query(None)):
    """حذف أو تعطيل مسار قرآني ونقل طلابه لمسار آخر أو فك ارتباطهم بأمان"""
    res = db.delete_sheikh_session_track(track_id=track_id, target_transfer_track_id=transfer_to)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message", "تعذر حذف المسار"))
    return res


@router.get("/api/sheikh-tracks/{track_id}/students")
def get_sheikh_track_students(track_id: int):
    """جلب قائمة طلاب حلقة أو درس معين للشيخ"""
    return db.get_circle_students(track_id)


@router.get("/api/absence-reasons")
def list_absence_reasons():
    """أسباب الغياب المصاغة والمرتبة في أبوابها المعيارية"""
    return db.get_all_absence_reasons()


@router.get("/api/absence-reasons/sheikh")
def get_sheikh_absence_reasons():
    """استرجاع قائمة الأعذار الخاصة باعتذار المقرأة والشيخ المقرئ"""
    return db.get_sheikh_absence_reasons()


@router.post("/api/absence-reasons/sheikh")
def create_sheikh_excuse(excuse: SheikhExcuseModel):
    """إضافة عذر جديد لقائمة أعذار الشيخ والمقرأة"""
    if not excuse.reason_text or not excuse.reason_text.strip():
        raise HTTPException(status_code=400, detail="نص العذر مطلوب")
    try:
        new_id = db.create_sheikh_absence_reason(excuse.reason_text, excuse.description or "")
        return {"id": new_id, "message": "تمت إضافة العذر بنجاح إلى القائمة"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر إضافة العذر: {str(e)}")


@router.delete("/api/absence-reasons/sheikh/{reason_id}")
def delete_sheikh_excuse(reason_id: int):
    """حذف عذر من قائمة أعذار الشيخ"""
    deleted = db.delete_sheikh_absence_reason(reason_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="العذر غير موجود أو تعذر حذفه")
    return {"message": "تم حذف العذر بنجاح من القائمة"}


@router.get("/api/attendance/report")
def attendance_report(
    student_id: Optional[int] = None,
    status: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    limit: Optional[int] = 50,
    offset: int = 0,
    sheikh_id: Optional[int] = None,
):
    return db.get_attendance_report(
        student_id=student_id,
        status=status,
        from_date=from_date,
        to_date=to_date,
        limit=limit,
        offset=offset,
        sheikh_id=sheikh_id,
    )


@router.get("/api/system/smart-alerts")
def get_smart_alerts(sheikh_id: Optional[int] = None):
    """جلب التنبيهات الذكية للمواعيد القادمة وحالات الغياب التي تحتاج متابعة"""
    import datetime as _dt
    eff_sheikh = sheikh_id or db.get_current_sheikh_id()
    today_str = _dt.date.today().isoformat()
    tomorrow_str = (_dt.date.today() + _dt.timedelta(days=1)).isoformat()
    conn = db.get_connection()
    try:
        cur = conn.cursor()
        params = [today_str, tomorrow_str]
        sheikh_filter = ""
        if eff_sheikh:
            sheikh_filter = " AND (ra.sheikh_id = ? OR ra.sheikh_id IS NULL)"
            params.append(eff_sheikh)
        cur.execute(
            f"""
            SELECT ra.id, ra.appointment_date, ra.start_time, st.name AS student_name
            FROM reading_appointments ra
            JOIN students st ON ra.student_id = st.id
            WHERE ra.appointment_date BETWEEN ? AND ?
              AND COALESCE(ra.status, 'scheduled') IN ('scheduled', 'pending', 'confirmed')
              {sheikh_filter}
            ORDER BY ra.appointment_date ASC, ra.start_time ASC
            LIMIT 10
            """,
            params,
        )
        upcoming = [dict(r) for r in cur.fetchall()]

        abs_params = []
        abs_filter = ""
        if eff_sheikh:
            abs_filter = " AND s.sheikh_id = ?"
            abs_params.append(eff_sheikh)
        cur.execute(
            f"""
            SELECT s.student_id, st.name AS student_name, s.session_date, s.absence_reason
            FROM sessions s
            JOIN students st ON s.student_id = st.id
            WHERE s.attendance_status != 'present'
              AND (st.is_deleted = 0 OR st.is_deleted IS NULL)
              {abs_filter}
            ORDER BY s.session_date DESC, s.id DESC
            LIMIT 8
            """,
            abs_params,
        )
        absent_alerts = [dict(r) for r in cur.fetchall()]
        return {
            "upcoming_appointments": upcoming,
            "absent_alerts": absent_alerts,
            "total_alerts": len(upcoming) + len(absent_alerts),
        }
    except Exception:
        return {"upcoming_appointments": [], "absent_alerts": [], "total_alerts": 0}
    finally:
        conn.close()


def _ensure_audio_note_column(conn) -> None:
    cur = conn.cursor()
    cur.execute("PRAGMA table_info(sessions);")
    cols = {r["name"] for r in cur.fetchall()}
    if "audio_note_path" not in cols:
        cur.execute("ALTER TABLE sessions ADD COLUMN audio_note_path TEXT;")
        conn.commit()


@router.post("/api/sessions/{session_id}/audio-note")
async def upload_session_audio_note(session_id: int, request: Request):
    """حفظ مقطع صوتي قصير كملاحظة أو تلاوة نموذجية مرتبطة بالجلسة"""
    import os
    from repositories.core import DB_DIR
    body = await request.body()
    if not body or len(body) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="حجم المقطع الصوتي غير صالح (الحد الأقصى 15 MB)")
    ctype = (request.headers.get("content-type") or "audio/webm").lower()
    ext = ".ogg" if "ogg" in ctype else ".mp3" if "mpeg" in ctype or "mp3" in ctype else ".wav" if "wav" in ctype else ".webm"
    audio_dir = os.path.join(DB_DIR, "audio_notes")
    os.makedirs(audio_dir, exist_ok=True)
    filename = f"session_{session_id}{ext}"
    full_path = os.path.join(audio_dir, filename)
    with open(full_path, "wb") as af:
        af.write(body)

    conn = db.get_connection()
    try:
        _ensure_audio_note_column(conn)
        conn.execute("UPDATE sessions SET audio_note_path = ? WHERE id = ?", (filename, session_id))
        conn.commit()
        return {"status": "saved", "session_id": session_id, "audio_note_path": filename}
    finally:
        conn.close()


@router.get("/api/sessions/{session_id}/audio-note")
def get_session_audio_note(session_id: int):
    """استرجاع وتشغيل الملاحظة الصوتية المرتبطة بالجلسة"""
    import os
    from fastapi.responses import FileResponse
    from repositories.core import DB_DIR
    conn = db.get_connection()
    try:
        _ensure_audio_note_column(conn)
        row = conn.execute("SELECT audio_note_path FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if not row or not row["audio_note_path"]:
            raise HTTPException(status_code=404, detail="لا توجد ملاحظة صوتية لهذه الجلسة")
        safe_name = os.path.basename(row["audio_note_path"])
        full_path = os.path.join(DB_DIR, "audio_notes", safe_name)
        if not os.path.exists(full_path):
            raise HTTPException(status_code=404, detail="الملف الصوتي غير موجود")
        return FileResponse(full_path)
    finally:
        conn.close()


@router.delete("/api/sessions/{session_id}/audio-note")
def delete_session_audio_note(session_id: int):
    """حذف الملاحظة الصوتية المرتبطة بالجلسة"""
    import os
    from repositories.core import DB_DIR
    conn = db.get_connection()
    try:
        _ensure_audio_note_column(conn)
        row = conn.execute("SELECT audio_note_path FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if row and row["audio_note_path"]:
            full_path = os.path.join(DB_DIR, "audio_notes", os.path.basename(row["audio_note_path"]))
            if os.path.exists(full_path):
                os.remove(full_path)
        conn.execute("UPDATE sessions SET audio_note_path = NULL WHERE id = ?", (session_id,))
        conn.commit()
        return {"status": "deleted", "session_id": session_id}
    finally:
        conn.close()


class ResolveRevisitModel(BaseModel):
    session_id: int
    resolved_status: str
    resolving_session_id: Optional[int] = None


@router.get("/api/students/{student_id}/pending-revisits")
def get_pending_revisits_endpoint(student_id: int):
    """جلب قائمة كافة مواضع الإعادة والتثبيت المعلقة للطالب"""
    return db.get_student_pending_revisits(student_id)


@router.post("/api/sessions/resolve-revisit")
def resolve_revisit_endpoint(req: ResolveRevisitModel):
    """البت في موضع إعادة وتثبيت معلق (passed / corrected / needs_revisit)"""
    success = db.resolve_student_revisit(req.session_id, req.resolved_status, req.resolving_session_id)
    if not success:
        raise HTTPException(status_code=404, detail="تعذر تحديث الموضع، الجلسة غير موجودة")
    return {"status": "ok", "session_id": req.session_id, "resolved_status": req.resolved_status}

