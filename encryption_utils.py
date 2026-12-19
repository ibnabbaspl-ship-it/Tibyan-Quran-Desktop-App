# -*- coding: utf-8 -*-
"""
وحدة التشفير الاختياري عالي الجودة لمنظومة مقرأة التبيان (AES-256-GCM + PBKDF2-HMAC-SHA256)
توفّر:
1. تشفير حزم المزامنة والنسخ الاحتياطية السحابية (encrypt_bundle / decrypt_bundle).
2. التشفير الاختياري للبيانات الحساسة داخل قاعدة البيانات المحلية مع مفتاح استرداد احتياطي (Recovery Key).
"""

import base64
import hashlib
import hmac
import json
import os
import secrets
from typing import Any, Dict, Optional

try:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    HAS_CRYPTOGRAPHY = True
except ImportError:
    hashes = None
    AESGCM = None
    PBKDF2HMAC = None
    HAS_CRYPTOGRAPHY = False

PBKDF2_ITERATIONS = 310_000
ENC_PREFIX = "ENC:v1:"
SENSITIVE_STUDENT_COLS = ("name", "nickname", "phone", "address", "notes")

_active_dek: Optional[bytes] = None


def _require_crypto() -> None:
    if not HAS_CRYPTOGRAPHY:
        raise ValueError("مكتبة التشفير (cryptography) غير مثبتة في بيئة التشغيل الحالية")


def _derive_key(passphrase: str, salt: bytes, iterations: int = PBKDF2_ITERATIONS) -> bytes:
    """اشتقاق مفتاح تشفير 256-بت من كلمة المرور باستخدام PBKDF2-HMAC-SHA256."""
    _require_crypto()
    if not passphrase or not isinstance(passphrase, str):
        raise ValueError("كلمة مرور التشفير مطلوبة")
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=iterations,
    )
    return kdf.derive(passphrase.encode("utf-8"))


def _encrypt_bytes_with_key(plaintext: bytes, key: bytes) -> Dict[str, str]:
    nonce = secrets.token_bytes(12)
    aesgcm = AESGCM(key)
    ct = aesgcm.encrypt(nonce, plaintext, None)
    return {
        "nonce": base64.b64encode(nonce).decode("ascii"),
        "ciphertext": base64.b64encode(ct).decode("ascii"),
    }


def _decrypt_bytes_with_key(nonce_b64: str, ciphertext_b64: str, key: bytes) -> bytes:
    nonce = base64.b64decode(nonce_b64)
    ct = base64.b64decode(ciphertext_b64)
    return AESGCM(key).decrypt(nonce, ct, None)


def _stdlib_derive_keys(passphrase: str, salt: bytes, iterations: int) -> tuple:
    """اشتقاق مفتاح التشفير ومفتاح المصادقة باستخدام PBKDF2-HMAC-SHA256 المدمجة."""
    dk = hashlib.pbkdf2_hmac("sha256", passphrase.encode("utf-8"), salt, iterations, dklen=64)
    return dk[:32], dk[32:]


def _stdlib_ctr_xor(key: bytes, nonce: bytes, data: bytes) -> bytes:
    out = bytearray(len(data))
    offset = 0
    counter = 0
    while offset < len(data):
        block = hashlib.sha256(key + nonce + counter.to_bytes(8, "big")).digest()
        chunk = data[offset:offset + 32]
        for i, b in enumerate(chunk):
            out[offset + i] = b ^ block[i]
        offset += 32
        counter += 1
    return bytes(out)


def encrypt_bundle(payload: Dict[str, Any], passphrase: str) -> Dict[str, Any]:
    """تشفير حزمة المزامنة أو النسخة الاحتياطية (AES-256-GCM مع بديل قياسي مصادَق)."""
    if not passphrase or not isinstance(passphrase, str):
        raise ValueError("كلمة مرور التشفير مطلوبة")
    salt = secrets.token_bytes(16)
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    if HAS_CRYPTOGRAPHY:
        key = _derive_key(passphrase, salt, PBKDF2_ITERATIONS)
        enc = _encrypt_bytes_with_key(raw, key)
        return {
            "tibyan_encrypted": True,
            "alg": "AES-256-GCM",
            "kdf": "PBKDF2-HMAC-SHA256",
            "iterations": PBKDF2_ITERATIONS,
            "salt": base64.b64encode(salt).decode("ascii"),
            "nonce": enc["nonce"],
            "ciphertext": enc["ciphertext"],
        }
    enc_key, mac_key = _stdlib_derive_keys(passphrase, salt, PBKDF2_ITERATIONS)
    nonce = secrets.token_bytes(16)
    ct = _stdlib_ctr_xor(enc_key, nonce, raw)
    tag = hmac.new(mac_key, nonce + ct, hashlib.sha256).digest()
    return {
        "tibyan_encrypted": True,
        "alg": "STDLIB-AEAD-V1",
        "kdf": "PBKDF2-HMAC-SHA256",
        "iterations": PBKDF2_ITERATIONS,
        "salt": base64.b64encode(salt).decode("ascii"),
        "nonce": base64.b64encode(nonce).decode("ascii"),
        "ciphertext": base64.b64encode(ct).decode("ascii"),
        "tag": base64.b64encode(tag).decode("ascii"),
    }


def decrypt_bundle(envelope: Dict[str, Any], passphrase: str) -> Dict[str, Any]:
    """فك تشفير حزمة المزامنة والتحقق من سلامتها ضد أي عبث."""
    if not isinstance(envelope, dict) or not envelope.get("tibyan_encrypted"):
        return envelope
    if not passphrase or not isinstance(passphrase, str):
        raise ValueError("كلمة مرور التشفير مطلوبة")
    salt = base64.b64decode(envelope["salt"])
    iterations = int(envelope.get("iterations", PBKDF2_ITERATIONS))
    alg = str(envelope.get("alg") or "AES-256-GCM")
    if alg == "STDLIB-AEAD-V1":
        enc_key, mac_key = _stdlib_derive_keys(passphrase, salt, iterations)
        nonce = base64.b64decode(envelope["nonce"])
        ct = base64.b64decode(envelope["ciphertext"])
        tag = base64.b64decode(envelope["tag"])
        expected_tag = hmac.new(mac_key, nonce + ct, hashlib.sha256).digest()
        if not hmac.compare_digest(tag, expected_tag):
            raise ValueError("فشل التحقق من سلامة الحزمة المشفرة أو كلمة المرور.")
        raw = _stdlib_ctr_xor(enc_key, nonce, ct)
        return json.loads(raw.decode("utf-8"))
    key = _derive_key(passphrase, salt, iterations)
    raw = _decrypt_bytes_with_key(envelope["nonce"], envelope["ciphertext"], key)
    return json.loads(raw.decode("utf-8"))


def _get_vault_meta_path() -> str:
    from repositories.core import DB_DIR, DB_PATH
    db_dir = os.path.dirname(os.path.abspath(os.environ.get("QURAN_DB_PATH", DB_PATH))) or DB_DIR
    os.makedirs(db_dir, exist_ok=True)
    return os.path.join(db_dir, "vault_meta.json")


def is_vault_enabled() -> bool:
    return os.path.exists(_get_vault_meta_path())


def is_vault_unlocked() -> bool:
    return (not is_vault_enabled()) or (_active_dek is not None)


def get_vault_status() -> Dict[str, Any]:
    enabled = is_vault_enabled()
    return {
        "enabled": enabled,
        "locked": enabled and (_active_dek is None),
        "algorithm": "AES-256-GCM",
        "kdf": "PBKDF2-HMAC-SHA256",
        "iterations": PBKDF2_ITERATIONS,
    }


def encrypt_field_value(value: Optional[str]) -> Optional[str]:
    """تشفير حقل نصي مفرد عند تفعيل الخزنة وفك قفلها."""
    if value is None or value == "" or _active_dek is None:
        return value
    s = str(value)
    if s.startswith(ENC_PREFIX):
        return s
    nonce = secrets.token_bytes(12)
    ct = AESGCM(_active_dek).encrypt(nonce, s.encode("utf-8"), None)
    packed = base64.b64encode(nonce + ct).decode("ascii")
    return f"{ENC_PREFIX}{packed}"


def decrypt_field_value(value: Optional[str]) -> Optional[str]:
    """فك تشفير حقل نصي مشفّر بالخزنة عند توفر المفتاح."""
    if value is None or not isinstance(value, str):
        return value
    if not value.startswith(ENC_PREFIX) or _active_dek is None:
        return value
    try:
        raw = base64.b64decode(value[len(ENC_PREFIX):])
        nonce, ct = raw[:12], raw[12:]
        return AESGCM(_active_dek).decrypt(nonce, ct, None).decode("utf-8")
    except Exception:
        return value


def _generate_recovery_key() -> str:
    parts = [secrets.token_hex(2).upper() for _ in range(4)]
    return "TIBYAN-" + "-".join(parts)


def enable_vault_encryption(passphrase: str) -> str:
    """تفعيل التشفير الاختياري، توليد مفتاح الاسترداد، وتشفير حقول الطلاب الحساسة."""
    global _active_dek
    if len(passphrase.strip()) < 6:
        raise ValueError("يجب أن لا تقل كلمة مرور التشفير عن 6 أحرف أو أرقام")
    if is_vault_enabled():
        raise ValueError("التشفير الاختياري مفعّل بالفعل")

    dek = AESGCM.generate_key(bit_length=256)
    recovery_key = _generate_recovery_key()

    pass_salt = secrets.token_bytes(16)
    rec_salt = secrets.token_bytes(16)
    pass_kek = _derive_key(passphrase, pass_salt, PBKDF2_ITERATIONS)
    rec_kek = _derive_key(recovery_key, rec_salt, PBKDF2_ITERATIONS)

    wrapped_pass = _encrypt_bytes_with_key(dek, pass_kek)
    wrapped_rec = _encrypt_bytes_with_key(dek, rec_kek)

    meta = {
        "version": 1,
        "alg": "AES-256-GCM",
        "kdf": "PBKDF2-HMAC-SHA256",
        "iterations": PBKDF2_ITERATIONS,
        "pass_salt": base64.b64encode(pass_salt).decode("ascii"),
        "wrapped_by_pass": wrapped_pass,
        "rec_salt": base64.b64encode(rec_salt).decode("ascii"),
        "wrapped_by_recovery": wrapped_rec,
    }

    from repositories.core import create_automatic_startup_backup, get_connection
    create_automatic_startup_backup()

    _active_dek = dek
    meta_path = _get_vault_meta_path()
    tmp_meta_path = meta_path + ".tmp"
    with open(tmp_meta_path, "w", encoding="utf-8") as mf:
        json.dump(meta, mf, ensure_ascii=False, indent=2)
    os.replace(tmp_meta_path, meta_path)

    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(f"SELECT id, {', '.join(SENSITIVE_STUDENT_COLS)} FROM students")
        rows = cur.fetchall()
        for row in rows:
            vals = [encrypt_field_value(row[col]) for col in SENSITIVE_STUDENT_COLS]
            cur.execute(
                f"UPDATE students SET {', '.join(f'{c} = ?' for c in SENSITIVE_STUDENT_COLS)} WHERE id = ?",
                (*vals, row["id"]),
            )
        conn.commit()
    except Exception:
        _active_dek = None
        if os.path.exists(meta_path):
            try:
                os.remove(meta_path)
            except Exception:
                pass
        raise
    finally:
        conn.close()

    return recovery_key


def unlock_vault_encryption(secret: str) -> bool:
    """فتح قفل التشفير باستخدام كلمة المرور أو مفتاح الاسترداد الاحتياطي."""
    global _active_dek
    if not is_vault_enabled():
        return True
    with open(_get_vault_meta_path(), "r", encoding="utf-8") as mf:
        meta = json.load(mf)
    iterations = int(meta.get("iterations", PBKDF2_ITERATIONS))

    for salt_key, wrap_key in (("pass_salt", "wrapped_by_pass"), ("rec_salt", "wrapped_by_recovery")):
        try:
            salt = base64.b64decode(meta[salt_key])
            kek = _derive_key(secret, salt, iterations)
            wrap = meta[wrap_key]
            _active_dek = _decrypt_bytes_with_key(wrap["nonce"], wrap["ciphertext"], kek)
            return True
        except Exception:
            continue
    raise ValueError("كلمة المرور أو مفتاح الاسترداد غير صحيح")


def disable_vault_encryption(secret: str) -> None:
    """فك تشفير الحقول الحساسة في القاعدة وإيقاف التشفير الاختياري."""
    global _active_dek
    if not is_vault_enabled():
        return
    unlock_vault_encryption(secret)
    from repositories.core import create_automatic_startup_backup, get_connection
    create_automatic_startup_backup()

    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(f"SELECT id, {', '.join(SENSITIVE_STUDENT_COLS)} FROM students")
        rows = cur.fetchall()
        for row in rows:
            vals = [decrypt_field_value(row[col]) for col in SENSITIVE_STUDENT_COLS]
            cur.execute(
                f"UPDATE students SET {', '.join(f'{c} = ?' for c in SENSITIVE_STUDENT_COLS)} WHERE id = ?",
                (*vals, row["id"]),
            )
        conn.commit()
    finally:
        conn.close()

    os.remove(_get_vault_meta_path())
    _active_dek = None
