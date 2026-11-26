# -*- coding: utf-8 -*-
"""
ثوابت الإصدار وطبقة التوافقية (Pydantic v1/v2) وأدوات الحماية الأمنية المشتركة لمنظومة مقرأة التبيان
"""

from fastapi import HTTPException, Request
from pydantic import BaseModel
import hashlib
import hmac
import secrets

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

APP_VERSION = "1.0.4"


def verify_local_request(request: Request) -> None:
    """حماية أمنية صارمة تمنع استهداف مسارات النظام الحساسة من مواقع الإنترنت الخارجية (Anti-CSRF)"""
    origin = request.headers.get("origin")
    referer = request.headers.get("referer")
    allowed_hosts = ("127.0.0.1", "localhost")
    if origin:
        from urllib.parse import urlparse
        try:
            parsed = urlparse(origin)
            if parsed.hostname and parsed.hostname not in allowed_hosts:
                raise HTTPException(status_code=403, detail="طلب خارجي محظور لأسباب أمنية (Cross-Origin Rejected)")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=403, detail="ترويسة الأصل غير صالحة")
    if referer:
        from urllib.parse import urlparse
        try:
            parsed = urlparse(referer)
            if parsed.hostname and parsed.hostname not in allowed_hosts:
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
