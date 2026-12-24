# -*- coding: utf-8 -*-
"""
مدير حزمة موسوعة الباحث القرآني (Albahes On-Demand Pack Manager)
- تحميل مستأنف (HTTP Range) مع إيقاف مؤقت واستئناف وفحص سعة التخزين
- تحقق مزدوج (SHA-256 قبل وبعد فك الضغط + PRAGMA quick_check) واستبدال ذري آمن (os.replace)
- تثبيت محلي بدون إنترنت (Offline Side-Load) بالكشف التلقائي عن الصيغة عبر Magic Bytes (.db / .db.gz / .db.xz)
- متوافق 100% مع بايثون القياسي على ويندوز وأندرويد (Chaquopy) دون مكتبات خارجية
"""

import datetime
import gzip
import hashlib
import io
import json
import os
import shutil
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from typing import Any, Dict, Optional, Tuple

from repositories.core import get_resolved_albahes_db_path

DEFAULT_MANIFEST_URL = (
    "https://github.com/ibnabbaspl-ship-it/Tibyan-Quran-Desktop-App/"
    "releases/download/data-packs-v1/manifest.json"
)
DEFAULT_PACK_URL = (
    "https://github.com/ibnabbaspl-ship-it/Tibyan-Quran-Desktop-App/"
    "releases/download/data-packs-v1/quran_albahes.db.gz"
)
DEFAULT_COMPRESSED_MB = 41.25
DEFAULT_RAW_MB = 223.5
MIN_FREE_SPACE_BYTES = 300 * 1024 * 1024  # 300 MB

_STATE_LOCK = threading.Lock()
_PAUSE_EVENT = threading.Event()
_WORKER_THREAD: Optional[threading.Thread] = None

_STATE: Dict[str, Any] = {
    "state": "IDLE",  # IDLE | DOWNLOADING | PAUSED | VERIFYING | UNPACKING | READY | ERROR
    "stage_label": "",
    "progress_percent": 0.0,
    "downloaded_bytes": 0,
    "total_bytes": 0,
    "speed_bps": 0,
    "error": None,
}

def _can_write_dir(dir_path: str) -> bool:
    try:
        os.makedirs(dir_path, exist_ok=True)
        probe = os.path.join(dir_path, f".tibyan_write_probe_{os.getpid()}")
        with open(probe, "wb") as f:
            f.write(b"1")
        os.remove(probe)
        return True
    except Exception:
        return False

def get_writable_albahes_target_path() -> Tuple[str, bool]:
    """تحديد المسار القابل للكتابة لوضع quran_albahes.db على ويندوز وأندرويد"""
    primary = get_resolved_albahes_db_path()
    primary_dir = os.path.dirname(os.path.abspath(primary))
    if _can_write_dir(primary_dir):
        return primary, True

    # تراجع آمن إلى مجلد المستخدم المحلي على ويندوز إذا كان Program Files محمياً
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        fb_dir = os.path.join(local_app_data, "TibyanQuranDesktopApp", "data")
        if _can_write_dir(fb_dir):
            return os.path.join(fb_dir, "quran_albahes.db"), True

    return primary, False

def _is_valid_albahes_sqlite(db_path: str, quick_check: bool = False) -> bool:
    if not db_path or not os.path.exists(db_path):
        return False
    if os.path.getsize(db_path) < 1024 * 1024:  # أصغر من 1MB لا يمكن أن يكون قاعدة الباحث
        return False
    try:
        c = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=5.0)
        try:
            tbls = {r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if not (tbls & {"surah_stats", "tafsir_entries", "word_analysis", "ayah_irab"}):
                return False
            if quick_check:
                qc = c.execute("PRAGMA quick_check;").fetchone()[0]
                if qc != "ok":
                    return False
            return True
        finally:
            c.close()
    except Exception:
        return False

def _get_free_space(path: str) -> int:
    try:
        d = os.path.dirname(os.path.abspath(path))
        os.makedirs(d, exist_ok=True)
        return int(shutil.disk_usage(d).free)
    except Exception:
        return 0

def get_albahes_pack_status() -> Dict[str, Any]:
    """حالة حزمة موسوعة الباحث القرآني للواجهة ونقاط الـ API"""
    resolved = get_resolved_albahes_db_path()
    installed = _is_valid_albahes_sqlite(resolved, quick_check=False)
    target_path, writable = get_writable_albahes_target_path()
    free_bytes = _get_free_space(target_path)
    file_size = os.path.getsize(resolved) if installed else 0

    part_path = target_path + ".gz.part"
    part_bytes = os.path.getsize(part_path) if os.path.exists(part_path) else 0

    with _STATE_LOCK:
        st = dict(_STATE)

    eff_state = st["state"]
    if installed and eff_state in ("IDLE", "ERROR", "PAUSED"):
        eff_state = "READY"
    elif not installed and eff_state == "IDLE":
        eff_state = "PAUSED" if part_bytes > 0 else "NOT_INSTALLED"

    return {
        "installed": installed,
        "state": eff_state,
        "stage_label": st["stage_label"],
        "progress_percent": round(float(st["progress_percent"]), 1),
        "downloaded_bytes": int(st["downloaded_bytes"] or part_bytes),
        "total_bytes": int(st["total_bytes"]),
        "speed_bps": int(st["speed_bps"]),
        "error": st["error"],
        "target_path": target_path,
        "resolved_path": resolved,
        "writable": writable,
        "file_size_bytes": file_size,
        "free_space_bytes": free_bytes,
        "has_partial": part_bytes > 0,
        "pack_size_mb": DEFAULT_COMPRESSED_MB,
        "raw_size_mb": DEFAULT_RAW_MB,
    }

def _update_state(**kwargs) -> None:
    with _STATE_LOCK:
        _STATE.update(kwargs)

def _fetch_manifest() -> Dict[str, Any]:
    url = os.environ.get("ALBAHES_PACK_MANIFEST_URL", DEFAULT_MANIFEST_URL).strip()
    req = urllib.request.Request(url, headers={"User-Agent": "TibyanQuranApp/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        pack = (data.get("packs") or {}).get("quran_albahes")
        if isinstance(pack, dict) and pack.get("url"):
            return pack
    except Exception:
        pass
    # تراجع آمن إلى الرابط الافتراضي في حال تعذر قراءة manifest
    return {
        "version": "1.0.0",
        "format": "gz",
        "url": os.environ.get("ALBAHES_PACK_DIRECT_URL", DEFAULT_PACK_URL).strip(),
        "compressed_size_bytes": 0,
        "raw_size_bytes": 0,
        "sha256_compressed": "",
        "sha256_raw": "",
    }

def _atomic_swap_albahes(staging_path: str, target_path: str, pack_meta: Optional[Dict[str, Any]] = None) -> None:
    """التحقق النهائي وإغلاق مقابض ويندوز ثم الاستبدال الذري الآمن"""
    if not _is_valid_albahes_sqlite(staging_path, quick_check=True):
        try:
            os.remove(staging_path)
        except OSError:
            pass
        raise RuntimeError("فشل فحص سلامة قاعدة البيانات (PRAGMA quick_check)؛ الملف تالف أو غير مكتمل.")

    try:
        from repositories.quran_albahes_repo import close_albahes_connection
        close_albahes_connection()
    except Exception:
        pass

    os.replace(staging_path, target_path)

    # حفظ بطاقة إصدار الحزمة بجانب الملف
    try:
        meta_file = os.path.join(os.path.dirname(target_path), "quran_albahes.pack.json")
        with open(meta_file, "w", encoding="utf-8") as mf:
            json.dump({
                "version": (pack_meta or {}).get("version", "1.0.0"),
                "installed_at": datetime.datetime.now().isoformat(),
                "sha256_raw": (pack_meta or {}).get("sha256_raw", ""),
                "size_bytes": os.path.getsize(target_path),
            }, mf, ensure_ascii=False, indent=2)
    except Exception:
        pass

def _stream_unpack_file(src_path: str, dst_staging_path: str, expected_raw_sha: str = "") -> str:
    """فك ضغط متدفق (Streaming) بالكشف التلقائي عبر Magic Bytes مع استهلاك ذاكرة < 2 MB"""
    with open(src_path, "rb") as probe:
        magic = probe.read(16)

    total_in = max(1, os.path.getsize(src_path))
    raw_hasher = hashlib.sha256()

    if magic.startswith(b"SQLite format 3\x00"):
        with open(src_path, "rb") as fin, open(dst_staging_path, "wb") as fout:
            while True:
                buf = fin.read(256 * 1024)
                if not buf:
                    break
                raw_hasher.update(buf)
                fout.write(buf)
                _update_state(progress_percent=min(99.0, (fin.tell() / total_in) * 100.0))
    elif magic.startswith(b"\x1f\x8b"):
        with open(src_path, "rb") as raw_f, gzip.GzipFile(fileobj=raw_f, mode="rb") as fin, open(dst_staging_path, "wb") as fout:
            while True:
                buf = fin.read(128 * 1024)
                if not buf:
                    break
                raw_hasher.update(buf)
                fout.write(buf)
                _update_state(progress_percent=min(99.0, (raw_f.tell() / total_in) * 100.0))
    elif magic.startswith(b"\xfd7zXZ\x00"):
        import lzma
        with open(src_path, "rb") as raw_f, lzma.LZMAFile(raw_f, mode="rb") as fin, open(dst_staging_path, "wb") as fout:
            while True:
                buf = fin.read(128 * 1024)
                if not buf:
                    break
                raw_hasher.update(buf)
                fout.write(buf)
                _update_state(progress_percent=min(99.0, (raw_f.tell() / total_in) * 100.0))
    else:
        raise ValueError("صيغة الملف غير صالحة؛ يُقبل فقط ملف موسوعة الباحث (.db أو .db.gz أو .db.xz).")

    calc_raw = raw_hasher.hexdigest()
    if expected_raw_sha and calc_raw.lower() != expected_raw_sha.lower():
        try:
            os.remove(dst_staging_path)
        except OSError:
            pass
        raise RuntimeError("تباينت بصمة السلامة SHA-256 بعد فك الضغط؛ يرجى إعادة المحاولة.")
    return calc_raw

def _download_worker() -> None:
    target_path, writable = get_writable_albahes_target_path()
    if not writable:
        _update_state(state="ERROR", error="المسار المستهدف غير قابل للكتابة على هذا الجهاز.", speed_bps=0)
        return

    free_bytes = _get_free_space(target_path)
    if free_bytes < MIN_FREE_SPACE_BYTES:
        _update_state(
            state="ERROR",
            error=f"المساحة الحرة غير كافية ({round(free_bytes / 1048576)} MB متاحة؛ يلزم 300 MB على الأقل).",
            speed_bps=0,
        )
        return

    part_path = target_path + ".gz.part"
    meta_path = target_path + ".gz.part.meta"
    staging_path = target_path + ".unpacking"

    try:
        _update_state(state="DOWNLOADING", stage_label="جاري الاتصال وجلب بيانات الحزمة...", error=None)
        pack = _fetch_manifest()
        dl_url = pack["url"]
        expected_gz_sha = pack.get("sha256_compressed") or ""
        expected_raw_sha = pack.get("sha256_raw") or ""
        manifest_size = int(pack.get("compressed_size_bytes") or 0)

        # إذا تغير إصدار الحزمة في السيرفر نحذف .part القديم لمنع دمج نسختين
        if os.path.exists(part_path) and expected_gz_sha and os.path.exists(meta_path):
            try:
                old_sha = open(meta_path, "r", encoding="utf-8").read().strip()
                if old_sha and old_sha != expected_gz_sha:
                    os.remove(part_path)
            except Exception:
                pass
        if expected_gz_sha:
            try:
                with open(meta_path, "w", encoding="utf-8") as mf:
                    mf.write(expected_gz_sha)
            except Exception:
                pass

        existing_bytes = os.path.getsize(part_path) if os.path.exists(part_path) else 0
        need_download = not (manifest_size > 0 and existing_bytes == manifest_size)

        if need_download:
            headers = {"User-Agent": "TibyanQuranApp/1.0"}
            if existing_bytes > 0:
                headers["Range"] = f"bytes={existing_bytes}-"

            req = urllib.request.Request(dl_url, headers=headers)
            try:
                resp = urllib.request.urlopen(req, timeout=30)
            except urllib.error.HTTPError as he:
                if he.code == 416 and manifest_size > 0 and existing_bytes >= manifest_size:
                    resp = None
                elif he.code == 416:
                    if os.path.exists(part_path):
                        os.remove(part_path)
                    existing_bytes = 0
                    req2 = urllib.request.Request(dl_url, headers={"User-Agent": "TibyanQuranApp/1.0"})
                    resp = urllib.request.urlopen(req2, timeout=30)
                else:
                    raise

            if resp is not None:
                try:
                    status_code = getattr(resp, "status", 200)
                    content_len = int(resp.headers.get("Content-Length") or 0)
                    if status_code == 206:
                        mode = "ab"
                        total_bytes = existing_bytes + content_len if content_len else manifest_size
                    else:
                        mode = "wb"
                        existing_bytes = 0
                        total_bytes = content_len or manifest_size

                    _update_state(
                        state="DOWNLOADING",
                        stage_label="جاري تحميل موسوعة الباحث القرآني...",
                        downloaded_bytes=existing_bytes,
                        total_bytes=total_bytes,
                    )

                    downloaded = existing_bytes
                    last_t = time.time()
                    last_b = downloaded

                    with open(part_path, mode) as fout:
                        while True:
                            if _PAUSE_EVENT.is_set():
                                fout.flush()
                                _update_state(
                                    state="PAUSED",
                                    stage_label="تم إيقاف التحميل مؤقتاً — يمكنك الاستئناف من نفس النقطة",
                                    downloaded_bytes=downloaded,
                                    total_bytes=total_bytes,
                                    speed_bps=0,
                                )
                                return

                            chunk = resp.read(64 * 1024)
                            if not chunk:
                                break
                            fout.write(chunk)
                            downloaded += len(chunk)

                            now = time.time()
                            dt = now - last_t
                            if dt >= 0.45:
                                spd = int((downloaded - last_b) / dt)
                                pct = (downloaded / total_bytes * 100.0) if total_bytes > 0 else 0.0
                                _update_state(
                                    downloaded_bytes=downloaded,
                                    total_bytes=total_bytes,
                                    progress_percent=min(99.5, pct),
                                    speed_bps=spd,
                                )
                                last_t = now
                                last_b = downloaded
                        fout.flush()
                finally:
                    resp.close()

        # المرحلة 2: التحقق من البصمة المضغوطة SHA-256
        _update_state(state="VERIFYING", stage_label="جاري التحقق من سلامة الملف المحمّل (SHA-256)...", speed_bps=0, progress_percent=10.0)
        if expected_gz_sha:
            gz_h = hashlib.sha256()
            with open(part_path, "rb") as fchk:
                while True:
                    c = fchk.read(1024 * 1024)
                    if not c:
                        break
                    gz_h.update(c)
            if gz_h.hexdigest().lower() != expected_gz_sha.lower():
                try:
                    os.remove(part_path)
                except OSError:
                    pass
                raise RuntimeError("فشل التحقق من بصمة الملف المحمّل (SHA-256)؛ تم مسح الملف المؤقت لإعادة التحميل بسلام.")

        # المرحلة 3: فك الضغط المتدفق + التحقق من SQLite + الاستبدال الذري
        _update_state(state="UNPACKING", stage_label="جاري فك ضغط الموسوعة وتثبيتها بأمان...", progress_percent=0.0)
        calc_raw = _stream_unpack_file(part_path, staging_path, expected_raw_sha=expected_raw_sha)
        pack["sha256_raw"] = calc_raw
        _atomic_swap_albahes(staging_path, target_path, pack_meta=pack)

        for cleanup in (part_path, meta_path):
            if os.path.exists(cleanup):
                try:
                    os.remove(cleanup)
                except OSError:
                    pass

        _update_state(
            state="READY",
            stage_label="تم تثبيت موسوعة الباحث القرآني بنجاح!",
            progress_percent=100.0,
            speed_bps=0,
            error=None,
        )
    except Exception as e:
        _update_state(state="ERROR", stage_label="تعذر إكمال التحميل", error=str(e), speed_bps=0)

def start_albahes_download() -> Dict[str, Any]:
    global _WORKER_THREAD
    with _STATE_LOCK:
        if _WORKER_THREAD and _WORKER_THREAD.is_alive():
            return get_albahes_pack_status()
        _PAUSE_EVENT.clear()
        _STATE["state"] = "DOWNLOADING"
        _STATE["error"] = None
        _WORKER_THREAD = threading.Thread(target=_download_worker, daemon=True)
        _WORKER_THREAD.start()
    return get_albahes_pack_status()

def pause_albahes_download() -> Dict[str, Any]:
    _PAUSE_EVENT.set()
    return get_albahes_pack_status()

def install_albahes_from_local_file(src_path: str) -> Dict[str, Any]:
    """تثبيت الحزمة بدون إنترنت من ملف محلي (.db / .db.gz / .db.xz)"""
    if not src_path or not os.path.exists(src_path):
        raise ValueError("الملف المحدد غير موجود.")
    target_path, writable = get_writable_albahes_target_path()
    if not writable:
        raise RuntimeError("المسار المستهدف غير قابل للكتابة.")
    free_bytes = _get_free_space(target_path)
    if free_bytes < MIN_FREE_SPACE_BYTES:
        raise RuntimeError(f"المساحة الحرة غير كافية ({round(free_bytes / 1048576)} MB متاحة؛ يلزم 300 MB على الأقل).")

    staging_path = target_path + ".unpacking"
    _update_state(state="UNPACKING", stage_label="جاري تثبيت الموسوعة من الملف المحلي...", progress_percent=5.0, error=None)
    try:
        calc_raw = _stream_unpack_file(src_path, staging_path)
        _atomic_swap_albahes(staging_path, target_path, pack_meta={"version": "local", "sha256_raw": calc_raw})
        _update_state(state="READY", stage_label="تم التثبيت المحلي بنجاح!", progress_percent=100.0, error=None)
        return get_albahes_pack_status()
    except Exception as e:
        _update_state(state="ERROR", error=str(e), speed_bps=0)
        raise

def _read_local_pack_meta(db_path: str) -> Dict[str, Any]:
    meta_file = os.path.join(os.path.dirname(os.path.abspath(db_path)), "quran_albahes.pack.json")
    if os.path.exists(meta_file):
        try:
            with open(meta_file, "r", encoding="utf-8") as mf:
                d = json.load(mf)
                if isinstance(d, dict):
                    return d
        except Exception:
            pass
    return {}

def check_albahes_pack_update() -> Dict[str, Any]:
    """فحص اختياري لتوفر نسخة أحدث من موسوعة الباحث القرآني عبر manifest.json على GitHub"""
    resolved = get_resolved_albahes_db_path()
    installed = _is_valid_albahes_sqlite(resolved, quick_check=False)
    local_meta = _read_local_pack_meta(resolved) if installed else {}
    local_ver = str(local_meta.get("version") or ("1.0.0" if installed else ""))
    local_sha = str(local_meta.get("sha256_raw") or "").lower()

    url = os.environ.get("ALBAHES_PACK_MANIFEST_URL", DEFAULT_MANIFEST_URL).strip()
    req = urllib.request.Request(url, headers={"User-Agent": "TibyanQuranApp/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        pack = (data.get("packs") or {}).get("quran_albahes") or {}
        remote_ver = str(pack.get("version") or "").strip()
        remote_sha = str(pack.get("sha256_raw") or "").strip().lower()
        remote_mb = round(int(pack.get("compressed_size_bytes") or 0) / 1048576, 2) or DEFAULT_COMPRESSED_MB

        update_available = False
        if installed and remote_ver:
            if remote_ver != local_ver:
                update_available = True
            elif local_sha and remote_sha and local_sha != remote_sha:
                update_available = True

        return {
            "status": "ok",
            "installed": installed,
            "update_available": update_available,
            "local_version": local_ver,
            "remote_version": remote_ver,
            "remote_size_mb": remote_mb,
            "notes": str(pack.get("notes") or ""),
            "error": None,
        }
    except Exception as e:
        return {
            "status": "offline",
            "installed": installed,
            "update_available": False,
            "local_version": local_ver,
            "remote_version": "",
            "remote_size_mb": DEFAULT_COMPRESSED_MB,
            "notes": "",
            "error": str(e),
        }
