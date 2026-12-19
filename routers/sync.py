# -*- coding: utf-8 -*-
"""
موجه المزامنة الذكية بالدمج التزايدي بين الأجهزة (Hybrid LAN Discovery, Per-Sheikh Isolation & AES-256-GCM)
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
import socket
import threading
import time
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel

import database as db
import encryption_utils as enc
from security_utils import (
    compute_sync_id_token,
    derive_sync_secret,
    format_lockout_message,
    validate_lan_peer_url,
    validate_sync_credentials,
    verify_local_request,
)

router = APIRouter()

DISCOVERY_UDP_PORT = 45888
DISCOVERY_PROBE = b"TIBYAN_DISCOVER_V1"

_SYNC_STATE_LOCK = threading.Lock()
_ACTIVE_SYNC_MAP: Dict[str, Dict[str, Any]] = {}
_SYNC_HTTP_PORT: int = int(os.environ.get("TIBYAN_PORT", os.environ.get("PORT", 8000)))
_DISCOVERY_STARTED = False


def set_active_sync_credentials(sync_id: str, passphrase: str, sheikh_id: Optional[int] = None) -> str:
    """تخزين بصمة المعرّف ومفتاح التشفير المشتق في الذاكرة لكل مقرئ دون كشف كلمة المرور."""
    clean_id, clean_pass = validate_sync_credentials(sync_id, passphrase)
    token = compute_sync_id_token(clean_id)
    secret = derive_sync_secret(clean_id, clean_pass)
    sid = int(sheikh_id or 0)
    with _SYNC_STATE_LOCK:
        # إزالة أي بصمة قديمة لنفس المقرئ قبل تسجيل الجديدة
        for old_tok in [k for k, v in _ACTIVE_SYNC_MAP.items() if int(v.get("sheikh_id") or 0) == sid]:
            _ACTIVE_SYNC_MAP.pop(old_tok, None)
        _ACTIVE_SYNC_MAP[token] = {
            "token": token,
            "secret": secret,
            "sheikh_id": sid,
            "sync_id": clean_id,
        }
    return token


def load_saved_sync_beacons(http_port: int = 8000) -> int:
    """تحميل بيانات المزامنة المحفوظة والمشفرة تلقائياً عند بدء التشغيل."""
    global _SYNC_HTTP_PORT
    with _SYNC_STATE_LOCK:
        _SYNC_HTTP_PORT = int(http_port)
    loaded = 0
    try:
        for item in db.load_local_sync_credentials():
            try:
                set_active_sync_credentials(item["sync_id"], item["passphrase"], item.get("sheikh_id"))
                loaded += 1
            except Exception:
                continue
    except Exception:
        pass
    return loaded


def _get_active_entry(token: str) -> Optional[Dict[str, Any]]:
    with _SYNC_STATE_LOCK:
        return dict(_ACTIVE_SYNC_MAP[token]) if token in _ACTIVE_SYNC_MAP else None


def _get_all_active_tokens() -> List[str]:
    with _SYNC_STATE_LOCK:
        return list(_ACTIVE_SYNC_MAP.keys())


def _get_local_lan_ips() -> List[str]:
    ips: List[str] = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                ips.append(ip)
        finally:
            s.close()
    except Exception:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
    except Exception:
        pass
    return ips


def start_lan_discovery_responder(http_port: int = 8000) -> None:
    """تشغيل مستجيب الاكتشاف التلقائي على الشبكة المحلية (UDP) مع إعلان بصمات مشفرة فقط."""
    global _DISCOVERY_STARTED, _SYNC_HTTP_PORT
    with _SYNC_STATE_LOCK:
        _SYNC_HTTP_PORT = int(http_port)
        if _DISCOVERY_STARTED:
            return
        _DISCOVERY_STARTED = True

    def _serve() -> None:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            sock.bind(("0.0.0.0", DISCOVERY_UDP_PORT))
        except Exception:
            try:
                sock.close()
            except Exception:
                pass
            return

        while True:
            try:
                data, addr = sock.recvfrom(1024)
                if not data or not data.startswith(DISCOVERY_PROBE):
                    continue
                tokens = _get_all_active_tokens()
                reply = json.dumps(
                    {
                        "service": "tibyan-quran",
                        "port": _SYNC_HTTP_PORT,
                        "device": socket.gethostname(),
                        "tokens": tokens,
                    },
                    ensure_ascii=False,
                ).encode("utf-8")
                sock.sendto(reply, addr)
            except Exception:
                time.sleep(0.2)

    threading.Thread(target=_serve, daemon=True).start()


def _get_client_ip(request: Request) -> str:
    return (request.client.host if request.client else "") or "unknown"


def _is_loopback_ip(ip: str) -> bool:
    return ip in ("127.0.0.1", "::1", "localhost", "testclient")


def _raise_if_locked(scope_key: str) -> None:
    st = db.get_sync_lockout_status(scope_key)
    if st.get("locked"):
        raise HTTPException(
            status_code=429,
            detail={
                "message": format_lockout_message(st),
                "lockout": st,
            },
        )


def _failure_detail(msg: str, st: Dict[str, Any]) -> Dict[str, Any]:
    if st.get("locked"):
        return {"message": format_lockout_message(st), "lockout": st}
    rem_tries = max(0, 5 - int(st.get("failed_count") or 0))
    hint = f" (تبقت {rem_tries} محاولات قبل الإغلاق لمدة 60 دقيقة)" if st.get("stage", 0) == 0 and rem_tries <= 3 else ""
    return {"message": f"{msg}{hint}", "lockout": st}


class RegisterBeaconRequest(BaseModel):
    sync_id: str
    passphrase: str
    sheikh_id: Optional[int] = None
    save_local: bool = True


class LanSyncRequest(BaseModel):
    peer_url: str
    sheikh_id: Optional[int] = None
    sync_id: str = ""
    passphrase: str = ""
    save_local: bool = True


class CloudSyncRequest(BaseModel):
    folder_path: str
    passphrase: Optional[str] = None
    sheikh_id: Optional[int] = None


for _mdl in (RegisterBeaconRequest, LanSyncRequest, CloudSyncRequest):
    try:
        _mdl.model_rebuild()
    except Exception:
        pass


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(newurl, code, "Redirect blocked for security", headers, fp)


@router.get("/api/sync/beacon-info")
def api_sync_beacon_info(request: Request):
    """معلومات تعريفية خفيفة وآمنة لاكتشاف الأجهزة على الشبكة المحلية دون كشف أي بيانات."""
    verify_local_request(request)
    return {
        "service": "tibyan-quran",
        "device": socket.gethostname(),
        "port": _SYNC_HTTP_PORT,
        "tokens": _get_all_active_tokens(),
    }


@router.get("/api/sync/saved-credentials")
def api_get_saved_sync_credentials(request: Request, sheikh_id: Optional[int] = Query(None)):
    """استرجاع بيانات المزامنة المحفوظة والمشفرة محلياً للمقرئ المحدد."""
    verify_local_request(request)
    items = db.load_local_sync_credentials(sheikh_id=sheikh_id)
    return {"items": items}


@router.delete("/api/sync/saved-credentials")
def api_delete_saved_sync_credentials(request: Request, sheikh_id: Optional[int] = Query(None)):
    """حذف بيانات المزامنة المحفوظة لمقرئ محدد أو للجميع."""
    verify_local_request(request)
    db.clear_local_sync_credentials(sheikh_id=sheikh_id)
    with _SYNC_STATE_LOCK:
        if sheikh_id is not None:
            sid = int(sheikh_id)
            for tok in [k for k, v in _ACTIVE_SYNC_MAP.items() if int(v.get("sheikh_id") or 0) == sid]:
                _ACTIVE_SYNC_MAP.pop(tok, None)
        else:
            _ACTIVE_SYNC_MAP.clear()
    return {"status": "cleared"}


@router.get("/api/sync/lockout-status")
def api_sync_lockout_status(request: Request):
    """الحصول على حالة القفل التصاعدي للواجهة المحلية."""
    verify_local_request(request)
    st = db.get_sync_lockout_status("ui_local")
    return {"lockout": st, "message": format_lockout_message(st) if st.get("locked") else ""}


@router.post("/api/sync/register-beacon")
def api_register_sync_beacon(payload: RegisterBeaconRequest, request: Request):
    """تفعيل وضع استقبال المزامنة الآمنة لمقرئ محدد وحفظها مشفرةً على الجهاز عند الطلب."""
    verify_local_request(request)
    _raise_if_locked("ui_local")
    token = set_active_sync_credentials(payload.sync_id, payload.passphrase, sheikh_id=payload.sheikh_id)
    if payload.save_local:
        db.save_local_sync_credentials(int(payload.sheikh_id or 0), payload.sync_id, payload.passphrase)
    start_lan_discovery_responder(_SYNC_HTTP_PORT)
    return {
        "status": "ready",
        "token": token,
        "sheikh_id": int(payload.sheikh_id or 0),
        "local_ips": _get_local_lan_ips(),
        "port": _SYNC_HTTP_PORT,
    }


def _probe_http_peer(ip: str, port: int, expected_token: str) -> Optional[Dict[str, Any]]:
    url = f"http://{ip}:{port}"
    try:
        req = urllib.request.Request(f"{url}/api/sync/beacon-info", headers={"Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=0.35) as resp:
            info = json.loads(resp.read().decode("utf-8"))
        if info.get("service") != "tibyan-quran":
            return None
        tokens = info.get("tokens") or []
        matched = bool(expected_token and expected_token in tokens)
        return {
            "url": url,
            "device": info.get("device", ip),
            "ip": ip,
            "matched": matched,
            "has_beacon": bool(tokens),
        }
    except Exception:
        return None


@router.get("/api/sync/discover")
def api_discover_lan_peers(request: Request, sync_id: Optional[str] = Query(None)):
    """اكتشاف هجين (UDP Broadcast + مسح سريع للشبكة الفرعية) لجميع أجهزة مقرأة التبيان على الشبكة."""
    verify_local_request(request)
    expected_token = compute_sync_id_token(sync_id) if sync_id else ""
    local_ips = set(_get_local_lan_ips())
    peers_by_url: Dict[str, Dict[str, Any]] = {}

    # 1. اكتشاف UDP السريع
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        sock.settimeout(0.55)
        sock.sendto(DISCOVERY_PROBE, ("255.255.255.255", DISCOVERY_UDP_PORT))
        deadline = time.time() + 0.55
        while time.time() < deadline:
            try:
                data, addr = sock.recvfrom(2048)
                peer_ip = addr[0]
                if peer_ip in local_ips or peer_ip.startswith("127."):
                    continue
                info = json.loads(data.decode("utf-8"))
                if info.get("service") != "tibyan-quran":
                    continue
                tokens = info.get("tokens") or ([info.get("token")] if info.get("token") else [])
                url = f"http://{peer_ip}:{int(info.get('port', _SYNC_HTTP_PORT))}"
                peers_by_url[url] = {
                    "url": url,
                    "device": info.get("device", peer_ip),
                    "ip": peer_ip,
                    "matched": bool(expected_token and expected_token in tokens),
                    "has_beacon": bool(tokens),
                }
            except socket.timeout:
                break
            except Exception:
                continue
    except Exception:
        pass
    finally:
        try:
            sock.close()
        except Exception:
            pass

    # 2. مسح متوازٍ سريع للشبكة الفرعية /24 لتجاوز حظر Broadcast في بعض الراوترات
    candidate_ips: List[str] = []
    for lip in local_ips:
        parts = lip.split(".")
        if len(parts) == 4:
            prefix = ".".join(parts[:3])
            for host_num in range(1, 255):
                cand = f"{prefix}.{host_num}"
                if cand not in local_ips and f"http://{cand}:{_SYNC_HTTP_PORT}" not in peers_by_url:
                    candidate_ips.append(cand)
    if candidate_ips:
        with ThreadPoolExecutor(max_workers=48) as pool:
            futs = [pool.submit(_probe_http_peer, cip, _SYNC_HTTP_PORT, expected_token) for cip in candidate_ips[:254]]
            for fut in as_completed(futs):
                res = fut.result()
                if res:
                    peers_by_url[res["url"]] = res

    peers = sorted(peers_by_url.values(), key=lambda p: (not p["matched"], not p["has_beacon"], p["ip"]))
    return {
        "local_ips": sorted(local_ips),
        "port": _SYNC_HTTP_PORT,
        "peers": peers,
    }


@router.get("/api/sync/export")
def api_export_sync_bundle(
    request: Request,
    sheikh_id: Optional[int] = Query(None),
    passphrase: Optional[str] = Query(None),
    token: Optional[str] = Query(None),
):
    """تصدير حزمة المزامنة بصيغة JSON (مع عزل المقرئ المعني وتشفير AES-256-GCM عند الطلب الشبكي)."""
    verify_local_request(request)
    client_ip = _get_client_ip(request)
    is_remote_lan = not _is_loopback_ip(client_ip)

    if is_remote_lan or token is not None:
        peer_scope = f"peer:{client_ip}" if is_remote_lan else "ui_local"
        _raise_if_locked(peer_scope)
        entry = _get_active_entry(token or "")
        if not entry:
            st = db.record_sync_failure(peer_scope)
            raise HTTPException(
                status_code=429 if st.get("locked") else 403,
                detail=_failure_detail("معرّف المزامنة غير متطابق أو غير مفعّل لهذا المقرئ على هذا الجهاز.", st),
            )
        scoped_sid = entry["sheikh_id"] if entry["sheikh_id"] > 0 else sheikh_id
        bundle = db.export_sync_bundle(sheikh_id=scoped_sid)
        return enc.encrypt_bundle(bundle, entry["secret"])

    try:
        bundle = db.export_sync_bundle(sheikh_id=sheikh_id)
        if passphrase and passphrase.strip():
            return enc.encrypt_bundle(bundle, passphrase.strip())
        return bundle
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر تصدير حزمة المزامنة: {str(e)}")


@router.post("/api/sync/merge")
def api_merge_sync_bundle(bundle: Dict[str, Any], request: Request):
    """استقبال ودمج حزمة مزامنة قادمة من جهاز آخر داخل معاملة ذرية مع عزل المقرئ والقفل التصاعدي."""
    verify_local_request(request)
    client_ip = _get_client_ip(request)
    is_remote_lan = not _is_loopback_ip(client_ip)
    lock_scope = f"peer:{client_ip}" if is_remote_lan else "ui_local"
    _raise_if_locked(lock_scope)

    if is_remote_lan and not (isinstance(bundle, dict) and bundle.get("tibyan_encrypted")):
        st = db.record_sync_failure(lock_scope)
        raise HTTPException(
            status_code=429 if st.get("locked") else 403,
            detail=_failure_detail("المزامنة الشبكية ترفض الحزم غير المشفرة.", st),
        )

    try:
        if isinstance(bundle, dict) and bundle.get("tibyan_encrypted"):
            secret = None
            entry = None
            if is_remote_lan:
                req_token = request.headers.get("X-Sync-Token", "")
                entry = _get_active_entry(req_token)
                if not entry:
                    st = db.record_sync_failure(lock_scope)
                    raise HTTPException(
                        status_code=429 if st.get("locked") else 403,
                        detail=_failure_detail("معرّف المزامنة أو كلمة المرور غير متطابقة.", st),
                    )
                secret = entry["secret"]
            else:
                secret = request.headers.get("X-Sync-Passphrase") or bundle.get("passphrase")
                if not secret:
                    raise HTTPException(status_code=422, detail="هذه الحزمة مشفرة بـ AES-256-GCM؛ يرجى إدخال كلمة مرور التشفير.")
            try:
                bundle = enc.decrypt_bundle(bundle, str(secret))
            except Exception:
                st = db.record_sync_failure(lock_scope)
                raise HTTPException(
                    status_code=429 if st.get("locked") else 403,
                    detail=_failure_detail("كلمة مرور فك التشفير غير صحيحة أو تم العبث بالملف.", st),
                )
            if entry and entry.get("sheikh_id", 0) > 0:
                bundle["scoped_sheikh_id"] = entry["sheikh_id"]
            db.reset_sync_lockout(lock_scope)
        return db.merge_sync_bundle(bundle)
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"تعذر دمج حزمة المزامنة: {str(e)}")


@router.post("/api/sync/lan-sync")
def api_lan_bidirectional_sync(payload: LanSyncRequest, request: Request):
    """مزامنة ثنائية الاتجاه مشفرة بـ AES-256-GCM ومقيّدة بالمقرئ المعني بدون إرسال كلمة المرور عبر الشبكة."""
    verify_local_request(request)
    peer = validate_lan_peer_url(payload.peer_url)
    _raise_if_locked("ui_local")
    clean_id, clean_pass = validate_sync_credentials(payload.sync_id, payload.passphrase)
    sid = int(payload.sheikh_id or 0)
    token = set_active_sync_credentials(clean_id, clean_pass, sheikh_id=sid)
    if payload.save_local:
        db.save_local_sync_credentials(sid, clean_id, clean_pass)
    secret = derive_sync_secret(clean_id, clean_pass)
    opener = urllib.request.build_opener(_NoRedirectHandler())

    try:
        # 1. سحب الحزمة المشفرة للمقرئ المعني من الجهاز الآخر
        req_pull = urllib.request.Request(
            f"{peer}/api/sync/export?token={token}",
            headers={"Accept": "application/json"},
        )
        with opener.open(req_pull, timeout=15.0) as resp:
            remote_raw = json.loads(resp.read().decode("utf-8"))

        if not (isinstance(remote_raw, dict) and remote_raw.get("tibyan_encrypted")):
            st = db.record_sync_failure("ui_local")
            raise HTTPException(status_code=403, detail=_failure_detail("استجابة الجهاز الآخر غير مشفرة.", st))

        try:
            remote_bundle = enc.decrypt_bundle(remote_raw, secret)
        except Exception:
            st = db.record_sync_failure("ui_local")
            raise HTTPException(
                status_code=429 if st.get("locked") else 403,
                detail=_failure_detail("كلمة المرور أو المعرّف غير متطابق مع الجهاز الآخر.", st),
            )

        if sid > 0:
            remote_bundle["scoped_sheikh_id"] = sid
        local_merge_stats = db.merge_sync_bundle(remote_bundle)

        # 2. تصدير بيانات المقرئ المعني فقط وتشفيرها وإرسالها للجهاز الآخر
        local_bundle = db.export_sync_bundle(sheikh_id=(sid if sid > 0 else None))
        encrypted_push = enc.encrypt_bundle(local_bundle, secret)
        push_bytes = json.dumps(encrypted_push, ensure_ascii=False).encode("utf-8")
        req_push = urllib.request.Request(
            f"{peer}/api/sync/merge",
            data=push_bytes,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "X-Sync-Token": token,
            },
            method="POST",
        )
        with opener.open(req_push, timeout=20.0) as resp2:
            remote_merge_stats = json.loads(resp2.read().decode("utf-8"))

        db.reset_sync_lockout("ui_local")
        return {
            "status": "success",
            "message": "تمت المزامنة الثنائية المشفرة للمقرئ المعني بنجاح تام 100%.",
            "local_merge": local_merge_stats,
            "remote_merge": remote_merge_stats,
        }
    except urllib.error.HTTPError as he:
        err_body = ""
        try:
            err_body = he.read().decode("utf-8", "ignore")
        except Exception:
            pass
        if he.code in (403, 429):
            st = db.record_sync_failure("ui_local")
            raise HTTPException(
                status_code=429 if st.get("locked") else 403,
                detail=_failure_detail("رفض الجهاز الآخر المصادقة: تأكد من تطابق المعرّف وكلمة المرور.", st),
            )
        return {
            "status": "offline",
            "message": f"تعذر إتمام المزامنة مع الجهاز الآخر (رمز {he.code}). {err_body[:160]}",
        }
    except HTTPException:
        raise
    except Exception:
        return {
            "status": "offline",
            "message": "الجهاز الآخر غير متاح حالياً أو الشبكة غير متصلة — تأكد من فتح البرنامج في الجهاز الآخر وتفعيل المعرّف.",
        }


@router.get("/api/sync/cloud/detect-folders")
def api_detect_cloud_folders():
    """اكتشاف مجلدات المزامنة السحابية المثبتة على الجهاز (OneDrive / Google Drive / Dropbox)"""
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
