# -*- coding: utf-8 -*-
"""
موجه جمل تقدير الأداء العام ومستطيلات الأحكام التجويدية السريعة (Grades & Quick Chips Router)
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import database as db

router = APIRouter()


class QuickChipCreate(BaseModel):
    display_name: str
    rule_text: str


class QuickChipUpdate(BaseModel):
    display_name: str
    rule_text: str


@router.get("/api/quick-tajweed-chips")
def api_get_quick_chips():
    """الحصول على جميع مستطيلات الأحكام التجويدية السريعة"""
    return db.get_quick_tajweed_chips()


@router.post("/api/quick-tajweed-chips")
def api_add_quick_chip(payload: QuickChipCreate):
    """إضافة مستطيل حكم أو خطأ تجويدي سريع جديد"""
    name = payload.display_name.strip()
    text = payload.rule_text.strip()
    if not name or not text:
        raise HTTPException(status_code=400, detail="اسم المستطيل ونص الحكم مطلوبان")
    return db.add_quick_tajweed_chip(name, text)


@router.put("/api/quick-tajweed-chips/{chip_id}")
def api_update_quick_chip(chip_id: int, payload: QuickChipUpdate):
    """تعديل مستطيل حكم أو خطأ تجويدي سريع"""
    name = payload.display_name.strip()
    text = payload.rule_text.strip()
    if not name or not text:
        raise HTTPException(status_code=400, detail="اسم المستطيل ونص الحكم مطلوبان")
    success = db.update_quick_tajweed_chip(chip_id, name, text)
    if not success:
        raise HTTPException(status_code=404, detail="المستطيل غير موجود")
    return {"message": "تم تحديث المستطيل بنجاح"}


@router.delete("/api/quick-tajweed-chips/{chip_id}")
def api_delete_quick_chip(chip_id: int):
    """حذف مستطيل حكم تجويدي سريع"""
    success = db.delete_quick_tajweed_chip(chip_id)
    if not success:
        raise HTTPException(status_code=404, detail="المستطيل غير موجود")
    return {"message": "تم حذف المستطيل بنجاح"}


@router.post("/api/quick-tajweed-chips/reset")
def api_reset_quick_chips():
    """استعادة مستطيلات الأحكام السريعة الافتراضية"""
    return db.reset_quick_tajweed_chips()


@router.get("/api/grades")
def list_performance_grades():
    """جلب جميع جمل تقدير الأداء العام"""
    return db.get_all_performance_grades()


@router.post("/api/grades")
def create_performance_grade(payload: dict):
    """إضافة جملة تقدير أداء عام جديدة"""
    text = payload.get("grade_text", "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="يرجى كتابة نص التقدير")
    res = db.add_performance_grade(text)
    if not res:
        raise HTTPException(status_code=400, detail="هذا التقدير موجود مسبقاً أو حدث خطأ أثناء الحفظ")
    return res


@router.put("/api/grades/{grade_id}")
def edit_performance_grade(grade_id: int, payload: dict):
    """تعديل جملة تقدير أداء عام"""
    text = payload.get("grade_text", "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="يرجى كتابة نص التقدير")
    ok = db.update_performance_grade(grade_id, text)
    if not ok:
        raise HTTPException(status_code=400, detail="تعذر تعديل التقدير (قد يكون الاسم مكرراً)")
    return {"success": True, "id": grade_id, "grade_text": text}


@router.delete("/api/grades/{grade_id}")
def remove_performance_grade(grade_id: int):
    """حذف جملة تقدير أداء عام"""
    ok = db.delete_performance_grade(grade_id)
    if not ok:
        raise HTTPException(status_code=404, detail="التقدير غير موجود")
    return {"success": True, "id": grade_id}


@router.post("/api/grades/reset")
def reset_performance_grades():
    """استعادة جمل تقدير الأداء الافتراضية"""
    return db.reset_default_performance_grades()


@router.post("/api/grades/reorder")
def reorder_performance_grades_endpoint(payload: dict):
    """إعادة ترتيب جمل تقدير الأداء العام"""
    ordered_ids = payload.get("ordered_ids", [])
    if not ordered_ids or not isinstance(ordered_ids, list):
        raise HTTPException(status_code=400, detail="قائمة المعرفات غير صالحة")
    ok = db.reorder_performance_grades(ordered_ids)
    if not ok:
        raise HTTPException(status_code=500, detail="تعذر إعادة ترتيب جمل التقدير")
    return {"success": True, "grades": db.get_all_performance_grades()}
