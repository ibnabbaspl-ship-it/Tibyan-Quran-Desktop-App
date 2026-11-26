# -*- coding: utf-8 -*-
"""
موجه المزامنة الذكية بالدمج التزايدي بين الأجهزة (LAN & Offline Bundle Sync Router)
"""

import json
import urllib.request
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel

import database as db
import encryption_utils as enc
from security_utils import verify_local_request

router = APIRouter()


class LanSyncRequest(BaseModel):
    peer_url: str
    sheikh_id: Optional[int] = None
    passphrase: Optional[str] = None


try:
    LanSyncRequest.model_rebuild()
except Exception:
    pass


@router.get("/api/sync/export")
def api_export_sync_bundle(
    sheikh_id: Optional[int] = Query(None),
    passphrase: Optional[str] = Query(None),
):
    """تصدير حزمة المزامنة الذكية للمقرأة بصيغة JSON (مع دعم التشفير الاختياري AES-256-GCM)"""
    try:
        bundle = db.export_sync_bundle(sheikh_id=sheikh_id)
        if passphrase and passphrase.strip():
            return enc.encrypt_bundle(bundle, passphrase.strip())
        return bundle
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر تصدير حزمة المزامنة: {str(e)}")


@router.post("/api/sync/merge")
def api_merge_sync_bundle(bundle: Dict[str, Any], request: Request):
    """استقبال ودمج حزمة مزامنة قادمة من جهاز آخر داخل معاملة ذرية مع نسخة احتياطية مسبقة"""
    try:
        if isinstance(bundle, dict) and bundle.get("tibyan_encrypted"):
            secret = request.headers.get("X-Sync-Passphrase") or bundle.get("passphrase")
            if not secret:
                raise HTTPException(status_code=422, detail="هذه الحزمة مشفرة بـ AES-256-GCM؛ يرجى إدخال كلمة مرور التشفير.")
            try:
                bundle = enc.decrypt_bundle(bundle, str(secret))
            except Exception:
                raise HTTPException(status_code=403, detail="كلمة مرور فك التشفير غير صحيحة أو تم العبث بالملف.")
        return db.merge_sync_bundle(bundle)
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر دمج حزمة المزامنة: {str(e)}")


@router.post("/api/sync/lan-sync")
def api_lan_bidirectional_sync(payload: LanSyncRequest, request: Request):
    """مزامنة ثنائية الاتجاه عبر الشبكة المحلية (LAN) مع التعامل الهادئ عند انقطاع الاتصال"""
    verify_local_request(request)
    peer = str(payload.peer_url or "").strip().rstrip("/")
    if not peer.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="يرجى إدخال عنوان شبكة صحيح يبدأ بـ http://")

    try:
        # 1. سحب حزمة الجهاز الآخر ودمجها محلياً
        req_pull = urllib.request.Request(f"{peer}/api/sync/export", headers={"Accept": "application/json"})
        with urllib.request.urlopen(req_pull, timeout=5.0) as resp:
            remote_bundle = json.loads(resp.read().decode("utf-8"))
        local_merge_stats = db.merge_sync_bundle(remote_bundle)

        # 2. إرسال الحزمة المدمجة المحدّثة للجهاز الآخر ليتطابق الجهازان 100%
        local_bundle = db.export_sync_bundle(sheikh_id=payload.sheikh_id)
        push_bytes = json.dumps(local_bundle, ensure_ascii=False).encode("utf-8")
        req_push = urllib.request.Request(
            f"{peer}/api/sync/merge",
            data=push_bytes,
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req_push, timeout=8.0) as resp2:
            remote_merge_stats = json.loads(resp2.read().decode("utf-8"))

        return {
            "status": "success",
            "message": "تمت المزامنة الثنائية والدمج الذكي بين الجهازين بنجاح تام 100%.",
            "local_merge": local_merge_stats,
            "remote_merge": remote_merge_stats,
        }
    except Exception:
        return {
            "status": "offline",
            "message": "الجهاز الآخر غير متاح حالياً أو الشبكة غير متصلة — بياناتك محفوظة محلياً بأمان ويمكنك المزامنة لاحقاً.",
        }
