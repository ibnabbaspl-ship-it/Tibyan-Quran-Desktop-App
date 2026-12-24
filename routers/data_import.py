# -*- coding: utf-8 -*-
"""
موجه الاستيراد الذكي الشامل (Data Import Router)
يدعم: Excel (.xlsx) | CSV (.csv) | JSON (.json) | SQLite (.db)
يعمل عبر JSON Base64 لضمان التوافق التام على ويندوز وأندرويد دون الحاجة لمكتبة python-multipart
"""

import base64
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from repositories.import_engine import (
    MAX_IMPORT_BYTES,
    commit_import_session,
    preview_import_file,
)

router = APIRouter()

class ImportPreviewRequest(BaseModel):
    filename: str
    content_base64: str
    target_sheikh_id: Optional[int] = None
    sheet_name: Optional[str] = None

class ImportRemapRequest(BaseModel):
    session_token: str
    mapping: Dict[str, str]
    target_sheikh_id: Optional[int] = None

class ImportCommitRequest(BaseModel):
    session_token: str
    duplicate_policy: str = "merge"   # 'merge' | 'skip' | 'overwrite'
    sqlite_mode: str = "merge"        # 'merge' | 'full_restore'
    target_sheikh_id: Optional[int] = None
    include_sessions: bool = True
    selected_event_ids: Optional[List[str]] = None
    student_resolution: Optional[Dict[str, Any]] = None
    import_sections: Optional[Dict[str, bool]] = None
    selected_student_ids: Optional[List[int]] = None
    session_mode: Optional[str] = None
    selected_khatmah_ids: Optional[List[int]] = None
    selected_ijazah_ids: Optional[List[int]] = None

@router.post("/api/import/preview")
def api_import_preview(payload: ImportPreviewRequest):
    """المرحلة الأولى: فحص الملف ومعاينته جافاً (Dry-Run) دون أي تعديل على قاعدة البيانات"""
    try:
        raw_b64 = payload.content_base64 or ""
        if "," in raw_b64 and raw_b64.startswith("data:"):
            raw_b64 = raw_b64.split(",", 1)[1]
        try:
            file_bytes = base64.b64decode(raw_b64, validate=False)
        except Exception:
            raise ValueError("تعذر فك ترميز محتوى الملف المرفوع.")

        if not file_bytes:
            raise ValueError("الملف المرفوع فارغ تماماً.")
        if len(file_bytes) > MAX_IMPORT_BYTES:
            raise ValueError(f"حجم الملف يتجاوز الحد الأقصى المسموح ({MAX_IMPORT_BYTES // (1024 * 1024)} MB).")

        result = preview_import_file(
            filename=payload.filename,
            file_bytes=file_bytes,
            target_sheikh_id=payload.target_sheikh_id,
            sheet_name=payload.sheet_name,
        )
        return {"status": "ok", **result}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر تحليل الملف: {str(e)}")

@router.post("/api/import/remap")
def api_import_remap(payload: ImportRemapRequest):
    """إعادة مطابقة الأعمدة تفاعلياً في جلسة معاينة قائمة دون إعادة رفع الملف"""
    try:
        result = preview_import_file(
            filename="",
            file_bytes=b"",
            target_sheikh_id=payload.target_sheikh_id,
            override_mapping=payload.mapping,
            existing_session_token=payload.session_token,
        )
        return {"status": "ok", **result}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر تحديث مطابقة الأعمدة: {str(e)}")

@router.post("/api/import/commit")
def api_import_commit(payload: ImportCommitRequest):
    """المرحلة الثانية: اعتماد الاستيراد الذري بعد أخذ نسخة احتياطية إلزامية تلقائياً"""
    try:
        if payload.duplicate_policy not in ("merge", "skip", "overwrite"):
            raise ValueError("سياسة التكرار غير صالحة (يجب أن تكون merge أو skip أو overwrite).")
        if payload.sqlite_mode not in ("merge", "full_restore"):
            raise ValueError("وضع استيراد SQLite غير صالح.")

        stats = commit_import_session(
            session_token=payload.session_token,
            duplicate_policy=payload.duplicate_policy,
            sqlite_mode=payload.sqlite_mode,
            target_sheikh_id=payload.target_sheikh_id,
            include_sessions=payload.include_sessions,
            selected_event_ids=payload.selected_event_ids,
            student_resolution=payload.student_resolution,
            import_sections=payload.import_sections,
            selected_student_ids=payload.selected_student_ids,
            session_mode=payload.session_mode,
            selected_khatmah_ids=payload.selected_khatmah_ids,
            selected_ijazah_ids=payload.selected_ijazah_ids,
        )
        return {"status": "ok", "stats": stats}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"فشل تنفيذ الاستيراد: {str(e)}")
