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
def export_excel(scope: str = "active"):
    """تصدير جميع بيانات المنظومة إلى ملف Excel منسق (يدعم نطاق المقرئ النشط أو كامل المقرأة)"""
    from repositories.core import get_current_sheikh_id, set_current_sheikh_id
    prev_sh = get_current_sheikh_id()
    try:
        if scope == "all":
            set_current_sheikh_id(None)
        excel_stream = excel_exporter.export_all_to_excel_bytes()
    finally:
        set_current_sheikh_id(prev_sh)
    filename = f"tibyan_maqraa_report_{time.strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        excel_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )

@router.get("/api/export/template/excel")
def export_smart_excel_template():
    """تنزيل قالب إكسل التبيان الذكي المجهّز بقوائم منسدلة للمبتدئين والمقرئين"""
    tpl_stream = excel_exporter.generate_smart_import_template_bytes()
    filename = "tibyan_smart_import_template.xlsx"
    return StreamingResponse(
        tpl_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )

@router.get("/api/export/json")
def export_json(scope: str = "active"):
    """تصدير هرمي شامل بصيغة JSON متوافق 100% مع إعادة الاستيراد"""
    import json as _json
    import io as _io
    payload = excel_exporter.export_all_to_json_dict(scope=scope)
    raw = _json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
    filename = f"tibyan_maqraa_export_{time.strftime('%Y%m%d_%H%M%S')}.json"
    return StreamingResponse(
        _io.BytesIO(raw),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )

@router.get("/api/export/csv")
def export_csv(scope: str = "active"):
    """تصدير جدول الطلاب ومسارات القراءة بصيغة CSV (UTF-8-BOM) جاهز لـ Excel العربي"""
    csv_stream = excel_exporter.export_students_to_csv_bytes(scope=scope)
    filename = f"tibyan_students_{time.strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        csv_stream,
        media_type="text/csv; charset=utf-8",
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

DEFAULT_BRAND_TITLE = "مَقْرَأَةُ التِّبْيَانِ لِعُلُومِ القُرْآنِ"

class BrandingUpdateRequest(BaseModel):
    title: str = ""
    icon_data_url: str = ""
    auto_tashkeel: bool = False
    reset: bool = False

class TashkeelPreviewRequest(BaseModel):
    text: str = ""

def _branding_config_path() -> str:
    from repositories.core import DB_DIR
    os.makedirs(DB_DIR, exist_ok=True)
    return os.path.join(DB_DIR, "branding_config.json")

def _read_branding_config() -> dict:
    import json
    p = _branding_config_path()
    if os.path.exists(p):
        try:
            with open(p, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                return {
                    "title": str(data.get("title") or "").strip(),
                    "icon_data_url": str(data.get("icon_data_url") or "").strip(),
                    "is_custom": bool(data.get("title") or data.get("icon_data_url")),
                    "default_title": DEFAULT_BRAND_TITLE,
                }
        except Exception:
            pass
    return {
        "title": "",
        "icon_data_url": "",
        "is_custom": False,
        "default_title": DEFAULT_BRAND_TITLE,
    }

@router.get("/api/system/branding")
def get_system_branding():
    """جلب إعدادات هوية وشعار المقرأة المخصصة أو الافتراضية"""
    return _read_branding_config()

@router.post("/api/system/tashkeel")
def preview_arabic_tashkeel(req: TashkeelPreviewRequest):
    """تشكيل اسم المقرأة تلقائياً طبقاً لقواعد اللغة العربية الفصيحة"""
    from arabic_tashkeel import auto_diacritize_arabic
    diacritized = auto_diacritize_arabic(req.text or "")
    return {"original": req.text, "diacritized": diacritized}

@router.post("/api/system/branding")
def save_system_branding(req: BrandingUpdateRequest, request: Request):
    """حفظ أو استعادة اسم وشعار المقرأة المخصصين"""
    import json
    verify_local_request(request)
    p = _branding_config_path()

    if req.reset:
        if os.path.exists(p):
            try:
                os.remove(p)
            except Exception:
                pass
        return _read_branding_config()

    title = (req.title or "").strip()
    if title and req.auto_tashkeel:
        from arabic_tashkeel import auto_diacritize_arabic
        title = auto_diacritize_arabic(title)

    icon_data = (req.icon_data_url or "").strip()
    if icon_data:
        if not icon_data.startswith("data:image/"):
            raise HTTPException(status_code=400, detail="صيغة الشعار غير صالحة (يجب أن تكون صورة صالحة)")
        if len(icon_data) > 750000:
            raise HTTPException(status_code=400, detail="حجم صورة الشعار كبير جداً (الحد الأقصى 512 كيلوبايت)")

    if not title and not icon_data:
        if os.path.exists(p):
            try:
                os.remove(p)
            except Exception:
                pass
        return _read_branding_config()

    payload = {"title": title, "icon_data_url": icon_data}
    with open(p, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    return _read_branding_config()
