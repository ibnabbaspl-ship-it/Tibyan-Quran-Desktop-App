# -*- coding: utf-8 -*-
"""
موجه المشايخ والأسانيد والإجازات والإطارات ولوحة التحكم (Sheikhs, Asanid & Ijazahs Router)
"""

from typing import Optional
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel

import database as db
from security_utils import verify_local_request

router = APIRouter()


class IjazahModel(BaseModel):
    student_id: int
    date_obtained: str
    ijazah_type: str
    rawi_sanad: Optional[str] = None
    conditions: Optional[str] = None
    certificate_number: Optional[str] = None
    sheikh_id: Optional[int] = None
    sanad_id: Optional[int] = None
    reading_mode: Optional[str] = None
    frame_id: Optional[int] = None
    qari: Optional[str] = None
    rawi: Optional[str] = None
    tareeq: Optional[str] = None
    witnesses: Optional[str] = None
    full_text: Optional[str] = None


class SheikhSanadModel(BaseModel):
    title: Optional[str] = None
    qari: Optional[str] = ""
    rawi: Optional[str] = None
    tareeq: Optional[str] = None
    direct_shuyookh: Optional[str] = None
    sanad_text: Optional[str] = None
    sanad_chain: Optional[str] = None
    wasiyyah_text: Optional[str] = None
    wasiyyah: Optional[str] = None
    is_default: Optional[int] = 0
    is_primary: Optional[int] = 0
    notes: Optional[str] = None


class IjazahFrameModel(BaseModel):
    name: str
    frame_type: Optional[str] = "css"
    preview_color: Optional[str] = "#c59b27"
    border_style: Optional[str] = "gold-royal"
    frame_image: Optional[str] = None
    is_default: Optional[int] = 0


class SheikhModel(BaseModel):
    name: str
    title: Optional[str] = None
    title_kunya: Optional[str] = None
    qiraat_sanad: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    country: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[int] = 1
    gender: Optional[str] = "شيخ"


class IjazahTemplateModel(BaseModel):
    template_type: str  # 'ijazah_type' or 'conditions'
    title: Optional[str] = None
    content: str


class SheikhPinSetModel(BaseModel):
    new_pin: Optional[str] = None
    current_pin: Optional[str] = None


class SheikhPinVerifyModel(BaseModel):
    pin: str = ""


for _m in [IjazahModel, SheikhSanadModel, IjazahFrameModel, SheikhModel, IjazahTemplateModel, SheikhPinSetModel, SheikhPinVerifyModel]:
    try:
        _m.model_rebuild()
    except Exception:
        pass


@router.get("/api/ijazah/templates")
def list_ijazah_templates(template_type: Optional[str] = None):
    return db.get_ijazah_templates(template_type=template_type)


@router.post("/api/ijazah/templates")
def create_ijazah_template(tpl: IjazahTemplateModel):
    if not tpl.content.strip():
        raise HTTPException(status_code=400, detail="نص القالب مطلوب")
    t_id = db.create_ijazah_template(tpl.dict())
    return {"id": t_id, "message": "تم حفظ القالب بنجاح في القائمة"}


@router.put("/api/ijazah/templates/{template_id}")
def update_ijazah_template(template_id: int, tpl: IjazahTemplateModel):
    if not tpl.content.strip():
        raise HTTPException(status_code=400, detail="نص القالب مطلوب")
    updated = db.update_ijazah_template(template_id, tpl.dict())
    if not updated:
        raise HTTPException(status_code=404, detail="القالب غير موجود")
    return {"message": "تم تحديث القالب بنجاح"}


@router.delete("/api/ijazah/templates/{template_id}")
def delete_ijazah_template(template_id: int):
    deleted = db.delete_ijazah_template(template_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="القالب غير موجود")
    return {"message": "تم حذف القالب من القائمة"}


@router.get("/api/ijazahs")
def list_ijazahs(student_id: Optional[int] = None, sheikh_id: Optional[int] = None):
    return db.get_all_ijazahs(student_id=student_id, sheikh_id=sheikh_id)


@router.get("/api/ijazahs/{ijazah_id}")
def get_ijazah(ijazah_id: int):
    ij = db.get_ijazah_by_id(ijazah_id)
    if not ij:
        raise HTTPException(status_code=404, detail="الإجازة غير موجودة")
    return ij


@router.post("/api/ijazahs")
def create_ijazah(ijazah: IjazahModel):
    if not ijazah.ijazah_type.strip():
        raise HTTPException(status_code=400, detail="نوع الإجازة مطلوب")
    ij_id = db.create_ijazah(ijazah.dict())
    return {"id": ij_id, "message": "تم توثيق الإجازة بنجاح"}


@router.put("/api/ijazahs/{ijazah_id}")
def update_ijazah(ijazah_id: int, ijazah: IjazahModel):
    if not ijazah.ijazah_type.strip():
        raise HTTPException(status_code=400, detail="نوع الإجازة مطلوب")
    updated = db.update_ijazah(ijazah_id, ijazah.dict())
    if not updated:
        raise HTTPException(status_code=404, detail="الإجازة غير موجودة")
    return {"message": "تم تعديل وحفظ بيانات الإجازة بنجاح"}


@router.delete("/api/ijazahs/{ijazah_id}")
def delete_ijazah(ijazah_id: int):
    deleted = db.delete_ijazah(ijazah_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="الإجازة غير موجودة")
    return {"message": "تم حذف الإجازة بنجاح"}


class SheikhArchiveRequestModel(BaseModel):
    reason: Optional[str] = ""
    student_action: Optional[str] = "archive_with_sheikh"  # 'archive_with_sheikh' | 'transfer'
    target_sheikh_id: Optional[int] = None


class SheikhRestoreRequestModel(BaseModel):
    restore_students: bool = True


class ArchiveStudentRestoreModel(BaseModel):
    target_sheikh_id: Optional[int] = None


@router.get("/api/sheikhs")
def list_sheikhs(search: str = ""):
    return db.get_all_sheikhs(search=search)


@router.get("/api/sheikhs/deleted")
def list_deleted_sheikhs():
    return db.get_deleted_sheikhs()


@router.get("/api/sheikhs/{sheikh_id}/impact")
def get_sheikh_impact_endpoint(sheikh_id: int):
    res = db.get_sheikh_archive_impact(sheikh_id)
    if not res.get("found"):
        raise HTTPException(status_code=404, detail="الشيخ المقرئ غير موجود")
    return res


@router.get("/api/sheikhs/{sheikh_id}")
def get_sheikh(sheikh_id: int):
    sh = db.get_sheikh_by_id(sheikh_id)
    if not sh:
        raise HTTPException(status_code=404, detail="الشيخ المقرئ غير موجود")
    return sh


@router.post("/api/sheikhs")
def create_sheikh(sheikh: SheikhModel):
    if not sheikh.name.strip():
        raise HTTPException(status_code=400, detail="اسم الشيخ المقرئ مطلوب")
    sheikh_id = db.create_sheikh(sheikh.dict())
    return {"id": sheikh_id, "message": "تمت إضافة الشيخ المقرئ بنجاح"}


@router.put("/api/sheikhs/{sheikh_id}")
def update_sheikh(sheikh_id: int, sheikh: SheikhModel):
    if not sheikh.name.strip():
        raise HTTPException(status_code=400, detail="اسم الشيخ المقرئ مطلوب")
    updated = db.update_sheikh(sheikh_id, sheikh.dict())
    if not updated:
        raise HTTPException(status_code=404, detail="الشيخ المقرئ غير موجود")
    return {"message": "تم تحديث بيانات الشيخ المقرئ بنجاح"}


@router.post("/api/sheikhs/{sheikh_id}/archive")
def archive_sheikh_endpoint(sheikh_id: int, payload: SheikhArchiveRequestModel):
    res = db.archive_sheikh_with_triage(
        sheikh_id=sheikh_id,
        reason=payload.reason or "",
        student_action=payload.student_action or "archive_with_sheikh",
        target_sheikh_id=payload.target_sheikh_id,
    )
    if res.get("not_found"):
        raise HTTPException(status_code=404, detail=res.get("message", "المقرئ غير موجود"))
    if res.get("blocked") or res.get("bad_request"):
        raise HTTPException(status_code=400, detail=res.get("message", "تعذر طي القيد"))
    return res


@router.delete("/api/sheikhs/{sheikh_id}")
def delete_sheikh(sheikh_id: int):
    res = db.archive_sheikh_with_triage(sheikh_id=sheikh_id)
    if res.get("not_found"):
        raise HTTPException(status_code=404, detail=res.get("message", "الشيخ المقرئ غير موجود"))
    if res.get("blocked"):
        raise HTTPException(status_code=400, detail=res.get("message", "تعذر طي القيد"))
    return res


@router.post("/api/sheikhs/{sheikh_id}/restore")
def restore_sheikh_endpoint(sheikh_id: int, payload: Optional[SheikhRestoreRequestModel] = None):
    restore_stus = True if payload is None else bool(payload.restore_students)
    res = db.restore_archived_sheikh(sheikh_id=sheikh_id, restore_students=restore_stus)
    if res.get("not_found"):
        raise HTTPException(status_code=404, detail=res.get("message", "المقرئ غير موجود"))
    return res


@router.delete("/api/sheikhs/{sheikh_id}/permanent")
def permanent_delete_sheikh_endpoint(sheikh_id: int, request: Request):
    verify_local_request(request)
    res = db.permanent_delete_sheikh(sheikh_id)
    if res.get("not_found"):
        raise HTTPException(status_code=404, detail=res.get("message", "المقرئ غير موجود"))
    if res.get("protected"):
        raise HTTPException(status_code=403, detail=res.get("message"))
    if res.get("bad_request"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res


@router.get("/api/archive/overview")
def get_archive_overview_endpoint(search: str = "", category: str = "all"):
    return db.get_institutional_archive_overview(search=search, category=category)


@router.get("/api/archive/students/{student_id}/dossier")
def get_archive_student_dossier_endpoint(student_id: int):
    dossier = db.get_archived_student_dossier(student_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="سجل الطالب غير موجود")
    return dossier


@router.get("/api/archive/sheikhs/{sheikh_id}/dossier")
def get_archive_sheikh_dossier_endpoint(sheikh_id: int):
    dossier = db.get_archived_sheikh_dossier(sheikh_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="سجل المقرئ غير موجود")
    return dossier


@router.post("/api/archive/students/{student_id}/restore")
def restore_or_transfer_archive_student_endpoint(student_id: int, payload: Optional[ArchiveStudentRestoreModel] = None):
    target_sh = payload.target_sheikh_id if payload else None
    res = db.restore_or_transfer_archived_student(student_id=student_id, target_sheikh_id=target_sh)
    if res.get("not_found"):
        raise HTTPException(status_code=404, detail=res.get("message"))
    if res.get("requires_active_sheikh"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res


@router.post("/api/sheikhs/{sheikh_id}/pin")
def set_sheikh_pin_endpoint(sheikh_id: int, payload: SheikhPinSetModel, request: Request):
    """تعيين أو تغيير أو إلغاء الرمز السري الاختياري للمقرئ"""
    verify_local_request(request)
    res = db.set_sheikh_pin(sheikh_id, payload.new_pin, payload.current_pin)
    if not res.get("found"):
        raise HTTPException(status_code=404, detail=res.get("message", "الشيخ المقرئ غير موجود"))
    if res.get("unauthorized"):
        raise HTTPException(status_code=401, detail=res.get("message", "الرمز السري الحالي غير صحيح"))
    if res.get("bad_request"):
        raise HTTPException(status_code=400, detail=res.get("message", "الرمز السري غير صالح"))
    return res


@router.post("/api/sheikhs/{sheikh_id}/verify-pin")
def verify_sheikh_pin_endpoint(sheikh_id: int, payload: SheikhPinVerifyModel, response: Response):
    """التحقق من الرمز السري للمقرئ قبل تفعيل الجلسة وإصدار رمز جلسة مُوقّع"""
    res = db.verify_sheikh_pin(sheikh_id, payload.pin)
    if not res.get("found"):
        raise HTTPException(status_code=404, detail=res.get("message", "الشيخ المقرئ غير موجود"))
    if not res.get("verified"):
        raise HTTPException(status_code=401, detail="الرمز السري غير صحيح")
    from security_utils import sign_sheikh_session
    token = sign_sheikh_session(sheikh_id)
    response.set_cookie(
        key="tibyan_sheikh_session",
        value=token,
        httponly=True,
        samesite="lax",
    )
    res["session_token"] = token
    return res


@router.get("/api/sheikhs/{sheikh_id}/asanid")
def list_sheikh_asanid(sheikh_id: int):
    return db.get_sheikh_asanid(sheikh_id)


@router.post("/api/sheikhs/{sheikh_id}/asanid")
def create_sheikh_sanad(sheikh_id: int, sanad: SheikhSanadModel):
    data = sanad.dict()
    data["sheikh_id"] = sheikh_id
    sanad_text = data.get("sanad_text") or data.get("sanad_chain") or ""
    title = data.get("title") or f"{data.get('qari', '')} - {data.get('rawi', '')}".strip() or "سند متصل"
    if not title or not sanad_text:
        raise HTTPException(status_code=400, detail="عنوان السند ونص سلسلة السند مطلوبان")
    data["title"] = title
    data["sanad_text"] = sanad_text
    data["wasiyyah_text"] = data.get("wasiyyah_text") or data.get("wasiyyah") or ""
    data["is_default"] = data.get("is_default") if data.get("is_default") is not None else data.get("is_primary", 0)
    sanad_id = db.create_sheikh_sanad(data)
    return {"id": sanad_id, "message": "تمت إضافة السند الشريف بنجاح"}


@router.get("/api/asanid/match/lookup")
def match_sanad(sheikh_id: int, qari: Optional[str] = None, rawi: Optional[str] = None, tareeq: Optional[str] = None):
    s = db.find_matching_sanad(sheikh_id, qari, rawi, tareeq)
    return s or {}


@router.get("/api/asanid/{sanad_id}")
def get_sanad(sanad_id: int):
    s = db.get_sanad_by_id(sanad_id)
    if not s:
        raise HTTPException(status_code=404, detail="السند غير موجود")
    return s


@router.put("/api/asanid/{sanad_id}")
def update_sheikh_sanad(sanad_id: int, sanad: SheikhSanadModel):
    data = sanad.dict()
    data["title"] = data.get("title") or f"{data.get('qari', '')} - {data.get('rawi', '')}".strip() or "سند متصل"
    data["sanad_text"] = data.get("sanad_text") or data.get("sanad_chain") or ""
    data["wasiyyah_text"] = data.get("wasiyyah_text") or data.get("wasiyyah") or ""
    data["is_default"] = data.get("is_default") if data.get("is_default") is not None else data.get("is_primary", 0)
    updated = db.update_sheikh_sanad(sanad_id, data)
    if not updated:
        raise HTTPException(status_code=404, detail="السند غير موجود")
    return {"message": "تم تحديث السند بنجاح"}


@router.delete("/api/asanid/{sanad_id}")
def delete_sheikh_sanad(sanad_id: int):
    deleted = db.delete_sheikh_sanad(sanad_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="السند غير موجود")
    return {"message": "تم حذف السند بنجاح"}


@router.post("/api/asanid/{sanad_id}/set-default")
def set_default_sanad(sanad_id: int):
    success = db.set_default_sheikh_sanad(sanad_id)
    if not success:
        raise HTTPException(status_code=404, detail="السند غير موجود")
    return {"message": "تم تعيين السند كسند رئيسي معتمد للشيخ بنجاح"}


@router.get("/api/ijazah-frames")
def list_ijazah_frames():
    return db.get_all_ijazah_frames()


@router.post("/api/ijazah-frames")
def create_ijazah_frame(frame: IjazahFrameModel):
    frame_id = db.create_ijazah_frame(frame.dict())
    return {"id": frame_id, "message": "تمت إضافة الإطار الزخرفي بنجاح"}


@router.delete("/api/ijazah-frames/{frame_id}")
def delete_ijazah_frame(frame_id: int):
    deleted = db.delete_ijazah_frame(frame_id)
    if not deleted:
        raise HTTPException(status_code=400, detail="لا يمكن حذف هذا الإطار لأنه إطار نظامي محمي أو غير موجود")
    return {"message": "تم حذف الإطار بنجاح"}


@router.get("/api/dashboard/stats")
def get_dashboard_stats(active_sheikh_id: Optional[int] = None):
    conn = db.get_connection()
    cur = conn.cursor()
    effective_sheikh_id = active_sheikh_id or db.get_current_sheikh_id()

    if effective_sheikh_id:
        cur.execute("""
            SELECT COUNT(*) FROM students 
            WHERE (is_deleted = 0 OR is_deleted IS NULL) AND assigned_sheikh_id = ?
        """, (effective_sheikh_id,))
        total_students = cur.fetchone()[0]

        cur.execute("""
            SELECT COUNT(*) FROM students 
            WHERE is_deleted = 1 AND assigned_sheikh_id = ?
        """, (effective_sheikh_id,))
        deleted_students = cur.fetchone()[0]

        cur.execute("""
            SELECT COUNT(*) FROM sessions 
            WHERE (sheikh_id = ? OR (sheikh_id IS NULL AND student_id IN (SELECT id FROM students WHERE assigned_sheikh_id = ?)))
        """, (effective_sheikh_id, effective_sheikh_id))
        total_sessions = cur.fetchone()[0]

        cur.execute("""
            SELECT COUNT(*) FROM sessions 
            WHERE (sheikh_id = ? OR (sheikh_id IS NULL AND student_id IN (SELECT id FROM students WHERE assigned_sheikh_id = ?)))
              AND attendance_status = 'present'
        """, (effective_sheikh_id, effective_sheikh_id))
        present_sessions = cur.fetchone()[0]

        cur.execute("""
            SELECT COUNT(*) FROM sessions 
            WHERE (sheikh_id = ? OR (sheikh_id IS NULL AND student_id IN (SELECT id FROM students WHERE assigned_sheikh_id = ?)))
              AND attendance_status = 'absent'
        """, (effective_sheikh_id, effective_sheikh_id))
        absent_sessions = cur.fetchone()[0]

        cur.execute("""
            SELECT COUNT(*) FROM ijazahs 
            WHERE (sheikh_id = ? OR (sheikh_id IS NULL AND student_id IN (SELECT id FROM students WHERE assigned_sheikh_id = ?)))
        """, (effective_sheikh_id, effective_sheikh_id))
        total_ijazahs = cur.fetchone()[0]

        cur.execute("SELECT name FROM sheikhs WHERE id = ?", (effective_sheikh_id,))
        sh_row = cur.fetchone()
        sheikh_name = sh_row["name"] if sh_row else ""

        cur.execute("""
            SELECT error_rule, category, COUNT(*) as cnt
            FROM session_errors se
            JOIN sessions s ON se.session_id = s.id
            WHERE (s.sheikh_id = ? OR (s.sheikh_id IS NULL AND s.student_id IN (SELECT id FROM students WHERE assigned_sheikh_id = ?)))
            GROUP BY error_rule
            ORDER BY cnt DESC
            LIMIT 6
        """, (effective_sheikh_id, effective_sheikh_id))
        top_errors = [dict(r) for r in cur.fetchall()]
        conn.close()

        attendance_pct = round((present_sessions / total_sessions * 100), 1) if total_sessions > 0 else 100.0
        return {
            "total_students": total_students,
            "deleted_students": deleted_students,
            "total_sessions": total_sessions,
            "present_sessions": present_sessions,
            "absent_sessions": absent_sessions,
            "attendance_pct": attendance_pct,
            "total_ijazahs": total_ijazahs,
            "total_sheikhs": 1,
            "active_sheikhs": 1,
            "top_errors": top_errors,
            "is_filtered": True,
            "is_active": True,
            "active_sheikh_name": sheikh_name,
        }

    conn.close()
    return {
        "total_students": "--",
        "deleted_students": 0,
        "total_sessions": "--",
        "present_sessions": "--",
        "absent_sessions": "--",
        "attendance_pct": "--",
        "total_ijazahs": "--",
        "total_sheikhs": "غير مفعّل",
        "active_sheikhs": 0,
        "top_errors": [],
        "is_filtered": False,
        "is_active": False,
        "active_sheikh_name": "غير مفعّل",
    }
