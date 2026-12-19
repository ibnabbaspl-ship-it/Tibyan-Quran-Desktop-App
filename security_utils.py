# -*- coding: utf-8 -*-
"""
ثوابت الإصدار وطبقة التوافقية (Pydantic v1/v2) وأدوات الحماية الأمنية المشتركة لمنظومة مقرأة التبيان
"""

from fastapi import HTTPException, Request
from pydantic import BaseModel
import hashlib
import hmac
import ipaddress
import secrets
from urllib.parse import urlparse

# ==============================================================================
# طبقة التوافقية الشاملة بين Pydantic v1 (في بيئات المحمول و Chaquopy) و Pydantic v2
# ==============================================================================
if not hasattr(BaseModel, "model_rebuild"):
    def _compat_model_rebuild(cls, **kwargs):
        if hasattr(cls, "update_forward_refs"):
            try:
                return cls.update_forward_refs(**kwargs)
            except Exception:
                pass
        return None
    BaseModel.model_rebuild = classmethod(_compat_model_rebuild)

if not hasattr(BaseModel, "model_dump"):
    def _compat_model_dump(self, **kwargs):
        return self.dict(**kwargs)
    BaseModel.model_dump = _compat_model_dump

if not hasattr(BaseModel, "model_validate"):
    def _compat_model_validate(cls, obj, **kwargs):
        return cls.parse_obj(obj, **kwargs)
    BaseModel.model_validate = classmethod(_compat_model_validate)

APP_VERSION = "1.0.25"
_SESSION_SECRET = secrets.token_bytes(32)


def sign_sheikh_session(sheikh_id: int) -> str:
    """توليد رمز جلسة مُوقّع بـ HMAC-SHA256 للمقرئ بعد التحقق من الرمز السري"""
    payload = str(int(sheikh_id))
    sig = hmac.new(_SESSION_SECRET, payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def verify_sheikh_session(token: str, sheikh_id: int) -> bool:
    """التحقق من صلاحية رمز الجلسة المُوقّع ومطابقته لمعرّف المقرئ"""
    if not token or "." not in token:
        return False
    try:
        raw_id, sig = token.split(".", 1)
        if int(raw_id) != int(sheikh_id):
            return False
        expected = hmac.new(_SESSION_SECRET, raw_id.encode("utf-8"), hashlib.sha256).hexdigest()
        return hmac.compare_digest(sig, expected)
    except Exception:
        return False


def _is_allowed_local_or_lan_host(hostname: str) -> bool:
    if not hostname:
        return False
    h = hostname.strip().lower().strip("[]")
    if h in ("127.0.0.1", "localhost", "::1", "testserver"):
        return True
    try:
        ip = ipaddress.ip_address(h)
        if ip.is_loopback or (ip.is_private and not ip.is_link_local):
            return True
    except ValueError:
        pass
    return False


def validate_lan_peer_url(peer_url: str) -> str:
    """التحقق الصارم من عنوان الشبكة المحلية لمنع هجمات SSRF"""
    peer = str(peer_url or "").strip().rstrip("/")
    parsed = urlparse(peer)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(status_code=400, detail="يرجى إدخال عنوان شبكة محلية صحيح يبدأ بـ http://")
    host = parsed.hostname.strip().lower().strip("[]")
    if host in ("127.0.0.1", "localhost", "::1"):
        return peer
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_link_local or ip.is_multicast or ip.is_unspecified or not (ip.is_loopback or ip.is_private):
            raise HTTPException(status_code=403, detail="يُسمح بالمزامنة مع عناوين الشبكة المحلية (LAN) فقط")
    except ValueError:
        raise HTTPException(status_code=403, detail="يُسمح بالمزامنة عبر عناوين IP المحلية (LAN) فقط")
    return peer


def verify_local_request(request: Request) -> None:
    """حماية أمنية صارمة تمنع استهداف مسارات النظام الحساسة من مواقع الإنترنت الخارجية أو DNS Rebinding"""
    host_header = request.headers.get("host", "")
    if host_header:
        host_only = host_header.split(":")[0] if not host_header.startswith("[") else host_header.split("]")[0] + "]"
        if not _is_allowed_local_or_lan_host(host_only):
            raise HTTPException(status_code=403, detail="ترويسة المضيف غير مصرح بها (Host Rejected)")

    origin = request.headers.get("origin")
    referer = request.headers.get("referer")
    if origin:
        try:
            parsed = urlparse(origin)
            if parsed.hostname and not _is_allowed_local_or_lan_host(parsed.hostname):
                raise HTTPException(status_code=403, detail="طلب خارجي محظور لأسباب أمنية (Cross-Origin Rejected)")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=403, detail="ترويسة الأصل غير صالحة")
    if referer:
        try:
            parsed = urlparse(referer)
            if parsed.hostname and not _is_allowed_local_or_lan_host(parsed.hostname):
                raise HTTPException(status_code=403, detail="طلب خارجي محظور لأسباب أمنية (Cross-Origin Rejected)")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=403, detail="ترويسة المرجع غير صالحة")


def hash_pin(pin: str) -> str:
    """تشفير الرمز السري للمقرئ باستخدام PBKDF2-HMAC-SHA256 مع ملح عشوائي"""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_pin(pin: str, stored_hash: str) -> bool:
    """التحقق الآمن من تطابق الرمز السري في زمن ثابت"""
    if not stored_hash or "$" not in stored_hash:
        return False
    try:
        scheme, salt, hex_digest = stored_hash.split("$", 2)
        if scheme != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 100_000)
        return hmac.compare_digest(dk.hex(), hex_digest)
    except Exception:
        return False


def validate_sync_credentials(sync_id: str, passphrase: str) -> tuple:
    """التحقق الصارم من معرّف المزامنة وقوة كلمة المرور (أحرف كبيرة وصغيرة وأرقام ورمز خاص واحد على الأقل)."""
    clean_id = str(sync_id or "").strip()
    clean_pass = str(passphrase or "").strip()
    if len(clean_id) < 2:
        raise HTTPException(status_code=400, detail="يرجى إدخال معرّف المزامنة (كلمتان أو كلمة لا تقل عن حرفين).")
    has_upper = any("A" <= c <= "Z" for c in clean_pass)
    has_lower = any("a" <= c <= "z" for c in clean_pass)
    has_digit = any("0" <= c <= "9" for c in clean_pass)
    has_symbol = any(not c.isalnum() and not c.isspace() for c in clean_pass)
    if len(clean_pass) < 8 or not (has_upper and has_lower and has_digit and has_symbol):
        raise HTTPException(
            status_code=400,
            detail="كلمة مرور المزامنة يجب أن تكون 8 خانات على الأقل وتحتوي على: حرف كبير، حرف صغير، رقم، ورمز خاص واحد على الأقل (مثل: SQe397Xk@).",
        )
    return clean_id, clean_pass


def derive_sync_secret(sync_id: str, passphrase: str) -> str:
    """اشتقاق سر التشفير الموحد المرتبط بالمعرّف وكلمة المرور دون إرسال كلمة المرور نصاً صريحاً."""
    clean_id = str(sync_id or "").strip().lower()
    clean_pass = str(passphrase or "").strip()
    return f"{clean_id}\n::tibyan-lan-sync-v1::\n{clean_pass}"


def compute_sync_id_token(sync_id: str) -> str:
    """بصمة مشفرة أحادية الاتجاه لمعرّف المزامنة تُستخدم في الاكتشاف التلقائي على الشبكة المحلية."""
    clean_id = str(sync_id or "").strip().lower()
    if not clean_id:
        return ""
    return hashlib.sha256(f"tibyan-discover-v1:{clean_id}".encode("utf-8")).hexdigest()[:24]


def format_lockout_message(status: dict) -> str:
    """صياغة رسالة واضحة للمدة المتبقية لقفل المزامنة التصاعدي."""
    rem = int(status.get("remaining_seconds") or 0)
    mins = max(1, (rem + 59) // 60)
    if mins >= 60:
        hrs = mins // 60
        rem_m = mins % 60
        dur = f"{hrs} ساعة" + (f" و{rem_m} دقيقة" if rem_m else "")
    else:
        dur = f"{mins} دقيقة"
    return f"تم إغلاق قسم المزامنة مؤقتاً بسبب تكرار المحاولات الفاشلة؛ يرجى الانتظار {dur} قبل المحاولة مجدداً."
