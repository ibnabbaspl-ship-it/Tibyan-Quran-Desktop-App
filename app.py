# -*- coding: utf-8 -*-
"""
الخادم الرئيسي لتطبيق إدارة طلاب القرآن وأحكام التجويد والإجازات
FastAPI Backend + SQLite + Domain Routers
"""

import os
import sys
import time
import threading
import webbrowser
from contextlib import asynccontextmanager

try:
    if sys.stdout is None:
        sys.stdout = open(os.devnull, "w", encoding="utf-8")
    else:
        sys.stdout.reconfigure(encoding='utf-8')
    if sys.stderr is None:
        sys.stderr = open(os.devnull, "w", encoding="utf-8")
    else:
        sys.stderr.reconfigure(encoding='utf-8')
except Exception:
    pass

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

import database as db
from security_utils import APP_VERSION, verify_sheikh_session
from routers import (
    quran_albahes,
    mushaf,
    system_export,
    grades_chips,
    students,
    sessions_schedule,
    sheikhs_ijazahs,
    sync,
    data_import,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. تهيئة وتحديث الجداول تلقائياً (Self-Migrating Schema)
    db.init_db()

    # خيوط خلفية غير معطِّلة للإقلاع وقابلة للإلغاء النظيف عند الإغلاق
    stop_event = threading.Event()

    def delayed_startup_backup():
        if stop_event.wait(2.0):
            return
        try:
            auto_bk = db.create_automatic_startup_backup()
            if auto_bk:
                print(f"[أمان النظام] تم أخذ نسخة احتياطية تلقائية متسقة: {os.path.basename(auto_bk)}")
        except Exception as e:
            print(f"[تحذير] خطأ في النسخ الاحتياطي التلقائي الخلفي: {e}")

    def delayed_absence_sync():
        if stop_event.wait(5.0):
            return
        try:
            db.sync_all_active_weekday_absences(limit_days=30)
        except Exception as e:
            print(f"[تحذير] خطأ في مزامنة الغيابات الخلفية: {e}")

    backup_thread = threading.Thread(target=delayed_startup_backup, daemon=True)
    backup_thread.start()

    bg_thread = threading.Thread(target=delayed_absence_sync, daemon=True)
    bg_thread.start()

    yield
    stop_event.set()
    if backup_thread.is_alive():
        backup_thread.join(timeout=4.0)
    if bg_thread.is_alive():
        bg_thread.join(timeout=2.0)
    print("جاري إغلاق الخادم وتحرير كافة ملفات وقواعد بيانات ويندوز...")
    db.checkpoint_and_close_all_databases()
    print("تم تحرير كافة الملفات بنجاح 100%.")

app = FastAPI(
    title="نظام مقرأة التبيان لإدارة طلاب القرآن وضبط أحكام التجويد",
    version=APP_VERSION,
    lifespan=lifespan,
)

@app.middleware("http")
async def tenant_sheikh_scope_middleware(request: Request, call_next):
    raw_sh = (
        request.headers.get("X-Active-Sheikh-Id")
        or request.query_params.get("active_sheikh_id")
        or request.query_params.get("sheikh_id")
    )
    sheikh_id = None
    if raw_sh and str(raw_sh).strip() and str(raw_sh).strip() not in ("0", "null", "undefined", "None", ""):
        try:
            sheikh_id = int(raw_sh)
        except (ValueError, TypeError):
            sheikh_id = None

    # التحقق من جلسة المقرئ المُوقّعة إذا كان المقرئ محمياً برمز سري (PIN)
    path = request.url.path
    is_archive_read = path.startswith("/api/archive/") or path.startswith("/api/sheikhs/deleted") or path.endswith("/impact")
    is_exempt = (
        path.startswith("/static/")
        or path in ("/", "/favicon.ico", "/api/health", "/api/sheikhs", "/api/albahes/status")
        or path.startswith("/api/albahes/pack/")
        or path.endswith("/verify-pin")
        or is_archive_read
    )
    if sheikh_id is not None and not is_exempt:
        try:
            sh_obj = db.get_sheikh_by_id(sheikh_id)
            if sh_obj and int(sh_obj.get("is_deleted") or 0) == 1 and not path.startswith("/api/sheikhs/"):
                sheikh_id = None
            elif sh_obj and sh_obj.get("has_pin"):
                sess_tok = request.cookies.get("tibyan_sheikh_session") or request.headers.get("X-Sheikh-Token") or ""
                if not verify_sheikh_session(sess_tok, sheikh_id):
                    return JSONResponse(
                        {"detail": "مطلوب التحقق من الرمز السري للمقرئ للوصول إلى بياناته"},
                        status_code=401,
                    )
        except Exception:
            pass

    token = db.set_current_sheikh_id(sheikh_id)
    try:
        return await call_next(request)
    finally:
        db.reset_current_sheikh_id(token)

@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path
    if path.startswith("/static/assets/"):
        # تخزين مؤقت للأيقونات وصور الإيموجي والخطوط المحلية لمنع إعادة تحميل ~100 ملف في كل إقلاع
        response.headers["Cache-Control"] = "public, max-age=604800"
    elif path.startswith("/static/") and "v=" in (request.url.query or ""):
        # التحقق السريع (ETag/304) لملفات CSS/JS لمنع استخدام نسخة قديمة مخزنة بعد أي تعديل برمجي
        response.headers["Cache-Control"] = "no-cache"
    elif path.startswith("/static/") or path == "/":
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

# تسجيل كافة الموجهات المجالية المستقلة (Domain Routers)
app.include_router(quran_albahes.router)
app.include_router(mushaf.router)
app.include_router(system_export.router)
app.include_router(grades_chips.router)
app.include_router(students.router)
app.include_router(sessions_schedule.router)
app.include_router(sheikhs_ijazahs.router)
app.include_router(sync.router)
app.include_router(data_import.router)

def resolve_static_dir() -> str:
    """استكشاف مسار المجلد الساكن ديناميكياً ليتوافق مع أندرويد وويندوز وكافة البيئات"""
    env_dir = os.environ.get("STATIC_DIR")
    if env_dir and os.path.exists(os.path.join(env_dir, "index.html")):
        return env_dir

    meipass_dir = getattr(sys, "_MEIPASS", "")
    if meipass_dir:
        frozen_static = os.path.join(meipass_dir, "static")
        if os.path.exists(os.path.join(frozen_static, "index.html")):
            return frozen_static

    local_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
    if os.path.exists(os.path.join(local_dir, "index.html")):
        return local_dir

    android_dir = "/data/data/com.tibyan.quran/files/static"
    if os.path.exists(os.path.join(android_dir, "index.html")):
        return android_dir

    if env_dir and os.path.exists(env_dir):
        return env_dir

    return local_dir

def _ensure_frontend_built_if_missing() -> None:
    """بناء الواجهة تلقائياً عند الإقلاع إذا كانت ملفات التجميع غائبة (مثل نسخة مستنسخة حديثاً من Git)."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    idx_path = os.path.join(base_dir, "static", "index.html")
    js_path = os.path.join(base_dir, "static", "js", "quran_and_tajweed.js")
    if os.path.exists(idx_path) and os.path.exists(js_path):
        return
    if os.path.isdir(os.path.join(base_dir, "templates")) and os.path.isfile(os.path.join(base_dir, "build_frontend.py")):
        try:
            import build_frontend
            build_frontend.build_modular_js_bundles()
            build_frontend.build_index_html()
        except Exception as e:
            print(f"[تحذير] تعذر البناء التلقائي للواجهة عند الإقلاع: {e}")

_ensure_frontend_built_if_missing()
STATIC_DIR = resolve_static_dir()
os.makedirs(STATIC_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/favicon.ico", include_in_schema=False)
def serve_favicon():
    candidates = [
        os.path.join(STATIC_DIR, "favicon.ico"),
        os.path.join(os.environ.get("STATIC_DIR", ""), "favicon.ico") if os.environ.get("STATIC_DIR") else "",
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "static", "favicon.ico"),
        "/data/data/com.tibyan.quran/files/static/favicon.ico",
    ]
    for c in candidates:
        if c and os.path.exists(c):
            return FileResponse(c, media_type="image/x-icon")
    return Response(status_code=404)

@app.get("/")
def serve_index():
    candidates = [
        os.path.join(STATIC_DIR, "index.html"),
        os.path.join(os.environ.get("STATIC_DIR", ""), "index.html") if os.environ.get("STATIC_DIR") else "",
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "static", "index.html"),
        "/data/data/com.tibyan.quran/files/static/index.html",
    ]
    for candidate in candidates:
        if candidate and os.path.exists(candidate):
            return FileResponse(candidate)
    return {"message": "منصة التبيان - الواجهة قيد التهيئة"}

def launch_browser(port: int = 8000):
    """التحقق الفعلي فائق السرعة من جاهزية خادم Uvicorn على المنفذ المحدد وفتح المتصفح فوراً"""
    import socket
    target_url = f"http://127.0.0.1:{port}"
    start_time = time.time()
    while time.time() - start_time < 15:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.1):
                time.sleep(0.05)
                webbrowser.open(target_url)
                return
        except Exception:
            time.sleep(0.03)
    webbrowser.open(target_url)

def free_port(port: int = 8000):
    """تحرير المنفذ تلقائياً في حال وجود أي عملية سابقة معلقة لتفادي [WinError 10048]"""
    if sys.platform.startswith("win"):
        import subprocess
        try:
            current_pid = os.getpid()
            cmd = f'netstat -ano | findstr :{port}'
            output = subprocess.check_output(cmd, shell=True, stderr=subprocess.DEVNULL).decode('utf-8', errors='ignore')
            for line in output.strip().splitlines():
                if 'LISTENING' in line:
                    parts = line.strip().split()
                    if len(parts) >= 5 and parts[-1].isdigit():
                        pid = int(parts[-1])
                        if pid != current_pid and pid > 0:
                            subprocess.run(f"taskkill /F /PID {pid}", shell=True, capture_output=True)
                            time.sleep(0.5)
        except Exception:
            pass

if __name__ == "__main__":
    import uvicorn
    if sys.platform.startswith("win"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
            sys.stderr.reconfigure(encoding="utf-8")
        except Exception:
            pass

    port = int(os.environ.get("TIBYAN_PORT", os.environ.get("PORT", 8000)))
    target_url = f"http://127.0.0.1:{port}"
    import socket
    is_desktop_launcher = os.environ.get("DESKTOP_LAUNCHER") == "1"

    if not is_desktop_launcher:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.1):
                webbrowser.open(target_url)
                sys.exit(0)
        except Exception:
            pass
        free_port(port)
        threading.Thread(target=launch_browser, args=(port,), daemon=True).start()

    print("=" * 60)
    print("مقرأة التبيان لعلوم القرآن - Al-Tibyan Platform")
    print(f"الخادم يعمل على الرابط: {target_url}")
    print("=" * 60)
    try:
        from routers.sync import load_saved_sync_beacons, start_lan_discovery_responder
        load_saved_sync_beacons(port)
        start_lan_discovery_responder(port)
    except Exception:
        pass
    listen_host = os.environ.get("TIBYAN_HOST", "0.0.0.0")
    uvicorn.run(app, host=listen_host, port=port, reload=False)
