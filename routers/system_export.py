# -*- coding: utf-8 -*-
"""
موجه إدارة النظام والنسخ الاحتياطي والتصدير والتحديثات (System & Export Router)
"""

import os
import sqlite3
import tempfile
import threading
import time

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from starlette.background import BackgroundTask

import database as db
import excel_exporter
from security_utils import APP_VERSION, verify_local_request

router = APIRouter()

_UPDATE_CACHE = {"timestamp": 0, "data": None}


def parse_semver(v_str: str) -> tuple:
    import re
    clean = re.sub(r'^[vV]', '', str(v_str).strip())
    parts = []
    for p in clean.split('.'):
        digits = re.findall(r'\d+', p)
        parts.append(int(digits[0]) if digits else 0)
    while len(parts) < 3:
        parts.append(0)
    return tuple(parts[:3])


@router.get("/api/health")
def health_check():
    """نقطة فحص الجاهزية التشغيلية والصحية للخادم (Health Check Endpoint)"""
    return {
        "status": "ok",
        "app": "TibyanQuran",
        "version": APP_VERSION,
        "timestamp": time.time(),
    }


@router.get("/api/export/excel")
def export_excel():
    """تصدير جميع بيانات المنظومة إلى ملف Excel منسق"""
    excel_stream = excel_exporter.export_all_to_excel_bytes()
    filename = f"quran_tajweed_report_{time.strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        excel_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/api/export/backup")
def export_database_backup():
    """تنزيل نسخة احتياطية حية متسقة من قاعدة بيانات SQLite"""
    if not os.path.exists(db.DB_PATH):
        raise HTTPException(status_code=404, detail="ملف قاعدة البيانات غير موجود بعد")

    filename = f"quran_tajweed_backup_{time.strftime('%Y%m%d_%H%M%S')}.db"
    temp_dir = tempfile.gettempdir()
    temp_path = os.path.join(temp_dir, filename)

    conn_src = db.get_connection()
    try:
        conn_dst = sqlite3.connect(temp_path)
        try:
            conn_src.backup(conn_dst)
        finally:
            conn_dst.close()
    finally:
        conn_src.close()

    def remove_temp():
        try:
            if os.path.exists(temp_path):
                os.remove(temp_path)
        except Exception:
            pass

    return FileResponse(
        path=temp_path,
        filename=filename,
        media_type="application/x-sqlite3",
        background=BackgroundTask(remove_temp),
    )


@router.post("/api/system/shutdown")
def system_shutdown(request: Request):
    """نقطة نهاية الإغلاق الآمن وتحرير كافة ملفات وقواعد بيانات ويندوز بالكامل 100%"""
    verify_local_request(request)

    def do_shutdown():
        time.sleep(0.4)
        print("إغلاق الخادم عبر طلب المستخدم وتحرير كافة ملفات ويندوز...")
        db.checkpoint_and_close_all_databases()
        os._exit(0)

    threading.Thread(target=do_shutdown, daemon=True).start()
    return {
        "status": "shutting_down",
        "message": "تم تحرير كافة ملفات وقواعد بيانات ويندوز بنجاح 100%، جاري إيقاف الخادم بالكامل.",
    }


@router.get("/api/system/check-updates")
def check_for_updates(force: bool = False):
    """
    التحقق الآلي من وجود إصدار أحدث للمقرأة عبر منصة GitHub Releases الرسمية.
    يستخدم كاش لمدة 60 دقيقة لمنع استهلاك معدل الطلبات وحماية الاتصال.
    """
    import json
    import urllib.request

    now = time.time()
    if not force and _UPDATE_CACHE["data"] and (now - _UPDATE_CACHE["timestamp"] < 3600):
        return _UPDATE_CACHE["data"]

    github_url = "https://api.github.com/repos/ibnabbaspl-ship-it/Tibyan-Quran-Desktop-App/releases/latest"
    req = urllib.request.Request(
        github_url,
        headers={
            "User-Agent": "TibyanQuranDesktopApp",
            "Accept": "application/vnd.github.v3+json",
        },
    )

    try:
        with urllib.request.urlopen(req, timeout=5.0) as res:
            if res.status != 200:
                return {
                    "has_update": False,
                    "status": "error",
                    "current_version": APP_VERSION,
                    "message": f"استجابة غير متوقعة من GitHub: {res.status}",
                }
            data = json.loads(res.read().decode("utf-8"))

            latest_tag = data.get("tag_name", "")
            release_name = data.get("name", "") or latest_tag
            release_notes = data.get("body", "") or ""
            html_url = data.get("html_url", "")
            published_at = data.get("published_at", "")

            download_url = html_url
            asset_size_mb = 0
            for asset in data.get("assets", []):
                a_name = asset.get("name", "").lower()
                if a_name.endswith(".exe") or a_name.endswith(".zip"):
                    download_url = asset.get("browser_download_url", html_url)
                    asset_size_mb = round(asset.get("size", 0) / (1024 * 1024), 1)
                    break

            curr_tuple = parse_semver(APP_VERSION)
            latest_tuple = parse_semver(latest_tag)
            has_update = latest_tuple > curr_tuple

            result = {
                "has_update": has_update,
                "status": "success",
                "current_version": APP_VERSION,
                "latest_version": latest_tag.lstrip("vV"),
                "release_title": release_name,
                "release_notes": release_notes,
                "html_url": html_url,
                "download_url": download_url,
                "asset_size_mb": asset_size_mb,
                "published_at": published_at,
            }
            _UPDATE_CACHE["timestamp"] = now
            _UPDATE_CACHE["data"] = result
            return result
    except Exception as e:
        return {
            "has_update": False,
            "status": "offline",
            "current_version": APP_VERSION,
            "message": f"تعذر الاتصال بـ GitHub (وضع عدم الاتصال): {str(e)}",
        }


@router.get("/api/system/backups")
def get_system_backups():
    """جلب قائمة النسخ الاحتياطية المتوفرة وتفاصيلها لاستعادة نقطة سابقة"""
    try:
        backups = db.get_available_backups_metadata()
        return {"backups": backups}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/system/migrations")
def get_system_migrations():
    """عرض إصدار بنية قاعدة البيانات وسجل الترحيلات المرقّمة المطبّقة"""
    try:
        migrations = db.get_applied_migrations()
        return {
            "schema_version": db.get_schema_version(),
            "applied_count": len(migrations),
            "migrations": migrations,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class RestoreBackupRequest(BaseModel):
    filename: str


@router.post("/api/system/restore-backup")
def restore_system_backup(req: RestoreBackupRequest, request: Request):
    """استعادة قاعدة البيانات من نسخة سابقة مع أخذ نسخة وقائية فورية"""
    verify_local_request(request)
    if not req.filename or ".." in req.filename or "/" in req.filename or "\\" in req.filename:
        raise HTTPException(status_code=400, detail="اسم ملف النسخة الاحتياطية غير صالح")
    try:
        return db.restore_database_from_backup(req.filename)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="الملف المحدد غير موجود")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"فشلت عملية الاسترجاع: {str(e)}")


class VaultSecretRequest(BaseModel):
    passphrase: str


try:
    VaultSecretRequest.model_rebuild()
except Exception:
    pass


@router.get("/api/system/encryption/status")
def get_encryption_status():
    """التحقق من حالة التشفير الاختياري لقاعدة البيانات المحلية (AES-256-GCM)"""
    import encryption_utils as enc
    return enc.get_vault_status()


@router.post("/api/system/encryption/enable")
def enable_optional_encryption(req: VaultSecretRequest, request: Request):
    """تفعيل التشفير الاختياري لحقول الطلاب الحساسة مع أخذ نسخة احتياطية مسبقة"""
    verify_local_request(request)
    import encryption_utils as enc
    try:
        recovery_key = enc.enable_vault_encryption(req.passphrase)
        return {
            "status": "enabled",
            "algorithm": "AES-256-GCM",
            "recovery_key": recovery_key,
            "message": "تم تفعيل التشفير الاختياري بنجاح وحفظ نسخة احتياطية وقائية.",
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر تفعيل التشفير: {str(e)}")


@router.post("/api/system/encryption/unlock")
def unlock_optional_encryption(req: VaultSecretRequest, request: Request):
    """فتح قفل التشفير الاختياري باستخدام كلمة المرور أو مفتاح الاسترداد"""
    verify_local_request(request)
    import encryption_utils as enc
    try:
        enc.unlock_vault_encryption(req.passphrase)
        return {"status": "unlocked", **enc.get_vault_status()}
    except ValueError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/system/encryption/disable")
def disable_optional_encryption(req: VaultSecretRequest, request: Request):
    """إيقاف التشفير الاختياري وإعادة البيانات إلى حالتها العادية"""
    verify_local_request(request)
    import encryption_utils as enc
    try:
        enc.disable_vault_encryption(req.passphrase)
        return {"status": "disabled", **enc.get_vault_status()}
    except ValueError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
