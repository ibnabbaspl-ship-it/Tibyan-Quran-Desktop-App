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
from security_utils import validate_lan_peer_url, verify_local_request

router = APIRouter()


class LanSyncRequest(BaseModel):
    peer_url: str
    sheikh_id: Optional[int] = None
    passphrase: Optional[str] = None


try:
    LanSyncRequest.model_rebuild()
except Exception:
    pass


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(newurl, code, "Redirect blocked for security", headers, fp)


@router.get("/api/sync/export")
def api_export_sync_bundle(
    request: Request,
    sheikh_id: Optional[int] = Query(None),
    passphrase: Optional[str] = Query(None),
):
    """تصدير حزمة المزامنة الذكية للمقرأة بصيغة JSON (مع دعم التشفير الاختياري AES-256-GCM)"""
    verify_local_request(request)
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
    verify_local_request(request)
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
    peer = validate_lan_peer_url(payload.peer_url)
    opener = urllib.request.build_opener(_NoRedirectHandler())

    try:
        # 1. سحب حزمة الجهاز الآخر ودمجها محلياً
        req_pull = urllib.request.Request(f"{peer}/api/sync/export", headers={"Accept": "application/json"})
        with opener.open(req_pull, timeout=5.0) as resp:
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
        with opener.open(req_push, timeout=8.0) as resp2:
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


class CloudSyncRequest(BaseModel):
    folder_path: str
    passphrase: Optional[str] = None
    sheikh_id: Optional[int] = None


try:
    CloudSyncRequest.model_rebuild()
except Exception:
    pass


@router.get("/api/sync/cloud/detect-folders")
def api_detect_cloud_folders():
    """اكتشاف مجلدات المزامنة السحابية المثبتة على الجهاز (OneDrive / Google Drive / Dropbox)"""
    import os
    home = os.path.expanduser("~")
    candidates = [
        ("OneDrive", os.environ.get("OneDrive") or os.path.join(home, "OneDrive")),
        ("Google Drive", os.path.join(home, "Google Drive")),
        ("Google Drive (My Drive)", os.path.join(home, "My Drive")),
        ("Dropbox", os.path.join(home, "Dropbox")),
        ("iCloud Drive", os.path.join(home, "iCloudDrive")),
    ]
    found = []
    seen = set()
    for label, p in candidates:
        if p and os.path.isdir(p) and p not in seen:
            seen.add(p)
            found.append({"provider": label, "path": p})
    return {"folders": found}


@router.post("/api/sync/cloud/push")
def api_cloud_sync_push(payload: CloudSyncRequest, request: Request):
    """رفع حزمة الدمج الذكي إلى مجلد السحابة المختار (مع تشفير اختياري AES-256-GCM)"""
    import os
    verify_local_request(request)
    folder = os.path.abspath(str(payload.folder_path or "").strip())
    if not folder or not os.path.isdir(folder):
        raise HTTPException(status_code=400, detail="مسار المجلد السحابي غير موجود")
    sync_dir = os.path.join(folder, "TibyanQuran_Sync")
    os.makedirs(sync_dir, exist_ok=True)
    target_file = os.path.join(sync_dir, "tibyan_cloud_sync.json")

    bundle = db.export_sync_bundle(sheikh_id=payload.sheikh_id)
    is_encrypted = bool(payload.passphrase and payload.passphrase.strip())
    if is_encrypted:
        bundle = enc.encrypt_bundle(bundle, payload.passphrase.strip())

    tmp_file = target_file + ".tmp"
    with open(tmp_file, "w", encoding="utf-8") as cf:
        json.dump(bundle, cf, ensure_ascii=False)
    os.replace(tmp_file, target_file)
    return {
        "status": "pushed",
        "encrypted": is_encrypted,
        "file_path": target_file,
        "message": "تم حفظ حزمة المزامنة في مجلد السحابة بنجاح.",
    }


@router.post("/api/sync/cloud/pull")
def api_cloud_sync_pull(payload: CloudSyncRequest, request: Request):
    """سحب ودمج حزمة المزامنة من مجلد السحابة المختار مع فك التشفير عند اللزوم"""
    import os
    verify_local_request(request)
    folder = os.path.abspath(str(payload.folder_path or "").strip())
    target_file = os.path.join(folder, "TibyanQuran_Sync", "tibyan_cloud_sync.json")
    if not os.path.exists(target_file):
        raise HTTPException(status_code=404, detail="لا توجد حزمة مزامنة سحابية في هذا المجلد بعد")

    with open(target_file, "r", encoding="utf-8") as cf:
        bundle = json.load(cf)

    if isinstance(bundle, dict) and bundle.get("tibyan_encrypted"):
        if not payload.passphrase or not payload.passphrase.strip():
            raise HTTPException(status_code=422, detail="الحزمة السحابية مشفرة بـ AES-256-GCM؛ يرجى إدخال كلمة المرور.")
        try:
            bundle = enc.decrypt_bundle(bundle, payload.passphrase.strip())
        except Exception:
            raise HTTPException(status_code=403, detail="كلمة مرور فك التشفير غير صحيحة.")

    stats = db.merge_sync_bundle(bundle)
    return {"status": "pulled", "merge": stats}
