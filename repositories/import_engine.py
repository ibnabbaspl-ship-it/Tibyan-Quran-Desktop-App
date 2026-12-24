# -*- coding: utf-8 -*-
"""
محرك الاستيراد الذكي الشامل (Tibyan Universal Import Engine)
يدعم: Excel (.xlsx) | CSV (.csv) | JSON (.json) | SQLite (.db)
100% محلي (Offline) • معاينة جافة (Dry-Run) • نسخة أمان إلزامية (sqlite3.backup) • تفكيك علائقي دقيق
"""

import csv
import datetime
import hashlib
import io
import json
import os
import re
import sqlite3
import tempfile
import threading
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

import openpyxl

import database as db
import encryption_utils as enc
from repositories.core import (
    AUTO_BACKUP_DIR as BACKUP_DIR,
    DB_PATH,
    close_all_active_connections,
    get_connection,
    get_current_sheikh_id,
    set_current_sheikh_id,
)

MAX_IMPORT_BYTES = 35 * 1024 * 1024  # 35 MB
MAX_IMPORT_ROWS = 10000
SESSION_TTL_SECONDS = 900  # 15 minutes

_SESSIONS_LOCK = threading.Lock()
_IMPORT_SESSIONS: Dict[str, Dict[str, Any]] = {}

# ==============================================================================
# 1. التطبيع العربي وتصنيف القراءات والروايات والتواريخ
# ==============================================================================
_RE_DIAC = re.compile(r"[\u064B-\u065F\u0670\u0640]")
_AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")

def normalize_ar(text: Any) -> str:
    if text is None:
        return ""
    s = str(text).strip().translate(_AR_DIGITS)
    s = _RE_DIAC.sub("", s)
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
    s = s.replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()

def normalize_phone(phone: Any) -> str:
    if not phone:
        return ""
    s = str(phone).translate(_AR_DIGITS)
    digits = re.sub(r"\D+", "", s)
    if len(digits) > 9:
        digits = digits[-9:]
    return digits

# قاموس القراء والرواة العشرين (للتصنيف التلقائي: رواية مفردة / قراءة / جمع)
_RAWI_TO_QARI = [
    ("حفص", "عاصم الكوفي", "حفص عن عاصم"),
    ("شعبه", "عاصم الكوفي", "شعبة عن عاصم"),
    ("ورش", "نافع المدني", "ورش عن نافع"),
    ("قالون", "نافع المدني", "قالون عن نافع"),
    ("البزي", "ابن كثير المكي", "البزي عن ابن كثير"),
    ("بزي", "ابن كثير المكي", "البزي عن ابن كثير"),
    ("قنبل", "ابن كثير المكي", "قنبل عن ابن كثير"),
    ("السوسي", "أبو عمرو البصري", "السوسي عن أبي عمرو"),
    ("سوسي", "أبو عمرو البصري", "السوسي عن أبي عمرو"),
    ("الدوري عن ابي عمرو", "أبو عمرو البصري", "الدوري عن أبي عمرو"),
    ("دوري ابي عمرو", "أبو عمرو البصري", "الدوري عن أبي عمرو"),
    ("الدوري عن الكسائي", "الكسائي الكوفي", "الدوري عن الكسائي"),
    ("دوري الكسائي", "الكسائي الكوفي", "الدوري عن الكسائي"),
    ("ابو الحارث", "الكسائي الكوفي", "أبو الحارث عن الكسائي"),
    ("الليث", "الكسائي الكوفي", "أبو الحارث عن الكسائي"),
    ("الدوري", "أبو عمرو البصري", "الدوري عن أبي عمرو"),
    ("هشام", "ابن عامر الشامي", "هشام عن ابن عامر"),
    ("ابن ذكوان", "ابن عامر الشامي", "ابن ذكوان عن ابن عامر"),
    ("ذكوان", "ابن عامر الشامي", "ابن ذكوان عن ابن عامر"),
    ("خلف عن حمزه", "حمزة الكوفي", "خلف عن حمزة"),
    ("خلاد", "حمزة الكوفي", "خلاد عن حمزة"),
    ("ابن وردان", "أبو جعفر المدني", "ابن وردان عن أبي جعفر"),
    ("وردان", "أبو جعفر المدني", "ابن وردان عن أبي جعفر"),
    ("ابن جماز", "أبو جعفر المدني", "ابن جماز عن أبي جعفر"),
    ("جماز", "أبو جعفر المدني", "ابن جماز عن أبي جعفر"),
    ("رويس", "يعقوب الحضرمي", "رويس عن يعقوب"),
    ("روح", "يعقوب الحضرمي", "روح عن يعقوب"),
    ("اسحاق", "خلف العاشر", "إسحاق عن خلف العاشر"),
    ("ادريس", "خلف العاشر", "إدريس عن خلف العاشر"),
]

_QARI_KEYWORDS = [
    ("نافع", "نافع المدني"),
    ("ابن كثير", "ابن كثير المكي"),
    ("ابي عمرو", "أبو عمرو البصري"),
    ("ابو عمرو", "أبو عمرو البصري"),
    ("ابن عامر", "ابن عامر الشامي"),
    ("عاصم", "عاصم الكوفي"),
    ("حمزه", "حمزة الكوفي"),
    ("الكسائي", "الكسائي الكوفي"),
    ("ابي جعفر", "أبو جعفر المدني"),
    ("ابو جعفر", "أبو جعفر المدني"),
    ("يعقوب", "يعقوب الحضرمي"),
    ("خلف العاشر", "خلف العاشر"),
    ("خلف البزار", "خلف العاشر"),
]

def classify_qiraat(system_raw: Any = "", riwayah_raw: Any = "", tareeq_raw: Any = "") -> Dict[str, str]:
    """تصنيف ذكي لنظام القراءة (رواية مفردة / قراءة براوييها / جمع بالقراءات) مع تحديد الإمام والراوي والطريق"""
    sys_n = normalize_ar(system_raw)
    riw_n = normalize_ar(riwayah_raw)
    tar_n = normalize_ar(tareeq_raw)
    combined = f"{sys_n} {riw_n} {tar_n}".strip()

    tareeq_val = str(tareeq_raw or "").strip()
    if not tareeq_val:
        if "طيبه" in combined or "كبرى" in combined or "كبري" in combined:
            tareeq_val = "من طريق طيبة النشر"
        elif "دره" in combined:
            tareeq_val = "من طريق الدرة المضية"
        else:
            tareeq_val = "من طريق الشاطبية"

    # 1. كشف الجمع
    if any(k in combined for k in ("جمع", "العشر", "السبع", "بالقراءات", "القراءات السبع", "القراءات العشر")):
        display = str(riwayah_raw or system_raw or "جمع القراءات العشر الصغرى").strip()
        qari = "جمع القراءات العشر" if "عشر" in combined else ("جمع القراءات السبع" if "سبع" in combined else "جمع بالقراءات")
        return {
            "qiraat_type": "جمع بالقراءات",
            "qari": qari,
            "rawi": display,
            "tareeq": "جمع",
            "target_qiraat": display,
        }

    # 2. كشف الرواية المفردة (أحد الرواة الـ 20)
    for kw, qari, rawi_disp in _RAWI_TO_QARI:
        if kw in riw_n or kw in combined:
            return {
                "qiraat_type": "رواية مفردة",
                "qari": qari,
                "rawi": rawi_disp,
                "tareeq": tareeq_val,
                "target_qiraat": f"{rawi_disp} ({tareeq_val})",
            }

    # 3. كشف القراءة براوييها (ذكر الإمام دون راوٍ مفرد)
    for kw, qari in _QARI_KEYWORDS:
        if kw in riw_n or kw in combined:
            return {
                "qiraat_type": "قراءة براوييها",
                "qari": qari,
                "rawi": f"قراءة {qari} براوييها",
                "tareeq": tareeq_val,
                "target_qiraat": f"قراءة {qari} براوييها ({tareeq_val})",
            }

    # الافتراضي الآمن عند عدم التحديد
    raw_clean = str(riwayah_raw or "").strip()
    return {
        "qiraat_type": "رواية مفردة",
        "qari": "عاصم الكوفي",
        "rawi": raw_clean or "حفص عن عاصم",
        "tareeq": tareeq_val,
        "target_qiraat": raw_clean or "حفص عن عاصم (من طريق الشاطبية)",
    }

def _hijri_to_gregorian(hy: int, hm: int, hd: int) -> str:
    """تحويل تقريبي فلكي مدني للتاريخ الهجري (1350–1500) إلى ميلادي ISO YYYY-MM-DD"""
    hm = max(1, min(12, hm))
    hd = max(1, min(30, hd))
    jd = int((11 * hy + 3) // 30) + 354 * hy + 30 * hm - int((hm - 1) // 2) + hd + 1948440 - 385
    l = jd + 68569
    n = (4 * l) // 146097
    l = l - (146097 * n + 3) // 4
    i = (4000 * (l + 1)) // 1461001
    l = l - (1461 * i) // 4 + 31
    j = (80 * l) // 2447
    day = l - (2447 * j) // 80
    l = j // 11
    month = j + 2 - 12 * l
    year = 100 * (n - 49) + i + l
    return f"{year:04d}-{month:02d}-{day:02d}"

def parse_smart_date(val: Any) -> Tuple[Optional[str], Optional[str]]:
    """تحليل التواريخ المتنوعة (Excel datetime / serial / ISO / DD-MM-YYYY / هجري / داخل نص).
    يُرجع: (iso_date, warning_note)"""
    if val is None or val == "":
        return None, None
    if isinstance(val, datetime.datetime):
        return val.strftime("%Y-%m-%d"), None
    if isinstance(val, datetime.date):
        return val.strftime("%Y-%m-%d"), None
    if isinstance(val, (int, float)) and 20000 < val < 80000:
        base = datetime.date(1899, 12, 30) + datetime.timedelta(days=int(val))
        return base.strftime("%Y-%m-%d"), None

    s = str(val).strip().translate(_AR_DIGITS)
    if not s:
        return None, None

    # استخلاص YYYY-MM-DD أو YYYY/MM/DD
    m1 = re.search(r"(\d{4})[/\-\.](\d{1,2})[/\-\.](\d{1,2})", s)
    if m1:
        y, mo, d = int(m1.group(1)), int(m1.group(2)), int(m1.group(3))
        if 1350 <= y <= 1500:
            return _hijri_to_gregorian(y, mo, d), f"تم تحويل التاريخ الهجري ({y}/{mo:02d}/{d:02d}) تلقائياً"
        if 1900 <= y <= 2100 and 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}", None

    # استخلاص DD/MM/YYYY أو DD-MM-YYYY
    m2 = re.search(r"(\d{1,2})[/\-\.](\d{1,2})[/\-\.](\d{4})", s)
    if m2:
        d, mo, y = int(m2.group(1)), int(m2.group(2)), int(m2.group(3))
        if mo > 12 and d <= 12:
            d, mo = mo, d
        if 1350 <= y <= 1500:
            return _hijri_to_gregorian(y, mo, d), f"تم تحويل التاريخ الهجري ({y}/{mo:02d}/{d:02d}) تلقائياً"
        if 1900 <= y <= 2100 and 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}", None

    return None, f"تعذر قراءة صيغة التاريخ: {s[:25]}"

# ==============================================================================
# 2. قاموس المرادفات القرآني لربط الأعمدة تلقائياً (Smart Auto-Mapper)
# ==============================================================================
CANONICAL_FIELDS = [
    ("", "— تجاهل هذا العمود —"),
    ("name", "الاسم الكامل للطالب *"),
    ("nickname", "اللقب / الكنية"),
    ("student_number", "الرقم الأكاديمي / الشخصي"),
    ("gender", "الجنس (ذكر/أنثى)"),
    ("phone", "الهاتف / واتساب"),
    ("nationality", "الجنسية"),
    ("country", "بلد الإقامة"),
    ("address", "عنوان الإقامة"),
    ("dob", "تاريخ الميلاد"),
    ("enrollment_date", "تاريخ الانتساب"),
    ("reading_system", "نظام القراءة (رواية/قراءة/جمع)"),
    ("riwayah", "الرواية / القراءة / الجمع"),
    ("tareeq", "الطريق (الشاطبية/الدرة/الطيبة)"),
    ("reading_mode", "أسلوب القراءة (نظراً/غيباً)"),
    ("khatmah_number", "رقم الختمة"),
    ("khatmah_status", "حالة الختمة"),
    ("khatmah_start_date", "تاريخ بداية الختمة"),
    ("khatmah_end_date", "تاريخ انتهاء الختمة"),
    ("ijazah_date", "تاريخ الإجازة"),
    ("ijazah_type", "نوع الإجازة"),
    ("ijazah_cert_no", "رقم شهادة الإجازة"),
    ("ijazah_sanad", "السند / الراوي"),
    ("ijazah_conditions", "شروط الإجازة"),
    ("notes", "ملاحظات"),
]

_HEADER_SYNONYMS: Dict[str, List[str]] = {
    "name": ["الاسم الكامل", "اسم الطالب", "الطالب", "الاسم", "اسم المجاز", "full_name", "name", "student_name", "student"],
    "nickname": ["اللقب", "الكنية", "اللقب/الكنية", "الكنية / اللقب", "nickname"],
    "student_number": ["الرقم الشخصي", "الرقم الاكاديمي", "رقم الطالب", "كود الطالب", "student_number", "academic_id"],
    "gender": ["الجنس", "النوع", "ذكر/انثى", "gender"],
    "phone": ["الهاتف", "الجوال", "واتساب", "رقم الهاتف", "رقم الجوال", "phone", "mobile", "whatsapp"],
    "nationality": ["الجنسية", "nationality"],
    "country": ["بلد الاقامة", "الدولة", "البلد", "country"],
    "address": ["عنوان الاقامة", "العنوان", "address"],
    "dob": ["تاريخ الميلاد", "الميلاد", "dob", "birth"],
    "enrollment_date": ["تاريخ الانتساب", "تاريخ التسجيل", "تاريخ الالتحاق", "enrollment_date"],
    "reading_system": ["نظام القراءة", "نوع المسار", "نظام التلاوة", "qiraat_type", "reading_system"],
    "riwayah": ["الرواية", "القراءة", "الرواية / القراءة / الجمع", "الرواية والقراءة", "المسار القرائي", "target_qiraat", "rawi", "qari", "riwayah"],
    "tareeq": ["الطريق", "طريق القراءة", "tareeq"],
    "reading_mode": ["اسلوب القراءة", "طريقة القراءة", "نظرا او غيبا", "reading_mode"],
    "khatmah_number": ["رقم الختمة", "عدد الختمات", "الختمة", "khatmah_number"],
    "khatmah_status": ["حالة الختمة", "وضع الختمة", "هل مجاز", "مجاز", "حالة الاجازة", "status", "khatmah_status"],
    "khatmah_start_date": ["تاريخ بداية الختمة", "بداية الختمة", "تاريخ البدء", "تاريخ البداية", "start_date"],
    "khatmah_end_date": ["تاريخ انتهاء الختمة", "تاريخ الختم", "تاريخ الانتهاء", "نهاية الختمة", "completion_date", "end_date"],
    "ijazah_date": ["تاريخ الاجازة", "تاريخ المنح", "date_obtained", "ijazah_date"],
    "ijazah_type": ["نوع الاجازة", "نوع الاجازة والرواية", "الاجازة", "ijazah_type"],
    "ijazah_cert_no": ["رقم الشهادة", "رقم شهادة الاجازة", "رقم الاجازة", "certificate_number"],
    "ijazah_sanad": ["السند", "السند / الراوي", "سلسلة السند", "rawi_sanad"],
    "ijazah_conditions": ["شروط الاجازة", "الشروط", "conditions"],
    "notes": ["ملاحظات", "ملاحظة", "التوصيات", "notes"],
}

def auto_map_columns(headers: List[str], sample_rows: List[List[Any]]) -> Dict[str, str]:
    """ربط تلقائي ذكي للأعمدة (بالمرادفات أولاً، ثم بفحص محتوى الصفوف العشرة الأولى عند الغموض)"""
    mapping: Dict[str, str] = {}
    used_fields = set()

    # 1. مطابقة تامة أو جزئية مع قاموس المرادفات
    for idx, h in enumerate(headers):
        col_key = str(idx)
        hn = normalize_ar(h)
        if not hn:
            mapping[col_key] = ""
            continue
        matched = ""
        # مطابقة تامة أولاً
        for field, syns in _HEADER_SYNONYMS.items():
            if field in used_fields:
                continue
            if any(hn == normalize_ar(s) for s in syns):
                matched = field
                break
        # مطابقة جزئية ثانياً
        if not matched:
            for field, syns in _HEADER_SYNONYMS.items():
                if field in used_fields:
                    continue
                if any(normalize_ar(s) in hn or hn in normalize_ar(s) for s in syns if len(normalize_ar(s)) >= 4):
                    matched = field
                    break
        mapping[col_key] = matched
        if matched:
            used_fields.add(matched)

    # 2. Content-First Sniffing للأعمدة غير المربوطة
    for idx, h in enumerate(headers):
        col_key = str(idx)
        if mapping.get(col_key):
            continue
        vals = [row[idx] for row in sample_rows[:10] if idx < len(row) and row[idx] not in (None, "")]
        if not vals:
            continue
        # فحص أرقام هواتف
        phone_hits = sum(1 for v in vals if len(normalize_phone(v)) >= 8 and re.fullmatch(r"[\+\d\s\-\(\)٠-٩]+", str(v).strip()))
        if phone_hits >= max(1, len(vals) // 2) and "phone" not in used_fields:
            mapping[col_key] = "phone"
            used_fields.add("phone")
            continue
        # فحص أسماء رواة/قراءات
        riw_hits = sum(1 for v in vals if any(kw in normalize_ar(v) for kw, _, _ in _RAWI_TO_QARI) or "جمع" in normalize_ar(v))
        if riw_hits >= max(1, len(vals) // 2) and "riwayah" not in used_fields:
            mapping[col_key] = "riwayah"
            used_fields.add("riwayah")
            continue

    return mapping

def _cleanup_expired_sessions():
    now = time.time()
    with _SESSIONS_LOCK:
        expired = [k for k, v in _IMPORT_SESSIONS.items() if now - v.get("created_at", 0) > SESSION_TTL_SECONDS]
        for k in expired:
            tmp_path = _IMPORT_SESSIONS[k].get("temp_db_path")
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except Exception:
                    pass
            del _IMPORT_SESSIONS[k]

def _build_existing_students_lookup(sheikh_id: Optional[int]) -> Dict[str, Any]:
    """خريطة مطابقة قراءة-فقط (Read-Only) في الذاكرة تشمل النشطين ومطويّي القيد لمنع إنشاء نسخ مكررة"""
    conn = get_connection()
    try:
        if sheikh_id:
            rows = conn.execute(
                "SELECT id, name, nickname, phone, student_number, COALESCE(is_deleted, 0) AS is_deleted "
                "FROM students WHERE assigned_sheikh_id = ? "
                "ORDER BY COALESCE(is_deleted, 0) ASC, name ASC",
                (int(sheikh_id),),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, name, nickname, phone, student_number, COALESCE(is_deleted, 0) AS is_deleted "
                "FROM students ORDER BY COALESCE(is_deleted, 0) ASC, name ASC"
            ).fetchall()
    finally:
        conn.close()

    by_number: Dict[str, Dict[str, Any]] = {}
    by_phone: Dict[str, Dict[str, Any]] = {}
    by_name: Dict[str, Dict[str, Any]] = {}
    all_list: List[Dict[str, Any]] = []
    for r in rows:
        st = {
            "id": r["id"],
            "name": enc.decrypt_field_value(r["name"] or ""),
            "nickname": enc.decrypt_field_value(r["nickname"] or ""),
            "phone": enc.decrypt_field_value(r["phone"] or ""),
            "student_number": r["student_number"] or "",
            "is_archived": bool(int(r["is_deleted"] or 0) == 1),
        }
        all_list.append(st)
        snum = st["student_number"].strip().upper()
        if snum and snum not in by_number:
            by_number[snum] = st
        ph = normalize_phone(st["phone"])
        if len(ph) >= 7 and ph not in by_phone:
            by_phone[ph] = st
        nm = normalize_ar(st["name"])
        if nm and nm not in by_name:
            by_name[nm] = st
    return {"by_number": by_number, "by_phone": by_phone, "by_name": by_name, "all_list": all_list}

def find_student_match_candidates(
    imported_name: str,
    imported_phone: str,
    existing_list: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    مطابقة عربية ذكية متعددة المستويات (100% محلياً):
    تبحث عن أقرب طلاب المقرئ المفعّل عبر: الهاتف، الاسم الكامل، الكنية/اللقب، تقاطع الكلمات، وتقارب الحروف.
    """
    import difflib

    nm = normalize_ar(imported_name)
    ph = normalize_phone(imported_phone)
    if not nm and len(ph) < 7:
        return []

    stop_tokens = {"بن", "ابن", "بنت", "ابو", "ابا", "ابي", "ام", "الشيخ", "الاستاذ", "الطالب", "الطالبه"}
    imp_tokens = [t for t in re.split(r"[\s\-_/]+", nm) if len(t) >= 2 and t not in stop_tokens]
    imp_first = nm.split()[0] if nm else ""

    scored: List[Tuple[float, Dict[str, Any]]] = []
    for ex in existing_list:
        ex_name = normalize_ar(ex.get("name"))
        ex_nick = normalize_ar(ex.get("nickname"))
        ex_ph = normalize_phone(ex.get("phone"))

        score = 0.0
        reason = ""

        if len(ph) >= 7 and ex_ph == ph:
            score = 1.0
            reason = "تطابق رقم الهاتف"
        elif nm and ex_name and nm == ex_name:
            score = 1.0
            reason = "تطابق الاسم الكامل"
        elif nm and ex_nick and (nm == ex_nick or ex_nick in nm or nm in ex_nick) and len(ex_nick) >= 3:
            score = 0.88
            reason = "تطابق الكنية / اللقب"
        else:
            ex_tokens = [t for t in re.split(r"[\s\-_/]+", f"{ex_name} {ex_nick}") if len(t) >= 2 and t not in stop_tokens]
            shared = set(imp_tokens) & set(ex_tokens)
            if shared:
                ratio_tok = len(shared) / max(1, min(len(imp_tokens), len(ex_tokens)))
                score = max(score, 0.58 + 0.30 * ratio_tok)
                reason = "تطابق جزئي في الاسم أو الكنية"
            elif imp_first and len(imp_first) >= 3 and ex_name and ex_name.startswith(imp_first):
                score = max(score, 0.62)
                reason = "تطابق الاسم الأول"

            if nm and ex_name:
                seq = difflib.SequenceMatcher(None, nm, ex_name).ratio()
                if seq >= 0.66 and seq > score:
                    score = seq
                    reason = "تقارب إملائي في الحروف"

        if score >= 0.58:
            scored.append((score, {
                "id": ex["id"],
                "name": ex["name"],
                "nickname": ex.get("nickname") or "",
                "student_number": ex.get("student_number") or "",
                "is_archived": bool(ex.get("is_archived")),
                "score": round(score, 2),
                "reason": reason,
            }))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [item for _, item in scored[:4]]

def _create_pre_import_backup() -> str:
    """أخذ نسخة أمان حية متسقة عبر sqlite3.backup() قبل أي استيراد مع فحص integrity_check"""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    fname = f"quran_tajweed_pre_import_{ts}.db"
    bak_path = os.path.join(BACKUP_DIR, fname)

    conn_src = get_connection()
    try:
        try:
            conn_src.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        except Exception:
            pass
        conn_dst = sqlite3.connect(bak_path)
        try:
            conn_src.backup(conn_dst)
            ic = conn_dst.execute("PRAGMA integrity_check;").fetchone()[0]
            if ic != "ok":
                raise RuntimeError(f"فشل التحقق من سلامة النسخة الاحتياطية: {ic}")
        finally:
            conn_dst.close()
    finally:
        conn_src.close()
    return fname

# ==============================================================================
# 3. تحليل ومعاينة الملفات (Dry-Run Preview)
# ==============================================================================
def _parse_tabular_rows_preview(
    headers: List[str],
    raw_rows: List[List[Any]],
    mapping: Dict[str, str],
    sheikh_id: Optional[int],
) -> Dict[str, Any]:
    lookup = _build_existing_students_lookup(sheikh_id)
    parsed_rows = []
    counts = {"total": 0, "ready": 0, "duplicate": 0, "warning": 0, "error": 0}

    for row_idx, row in enumerate(raw_rows, start=2):
        # تجاهل الصفوف الفارغة تماماً
        if not any(cell not in (None, "") and str(cell).strip() != "" for cell in row):
            continue

        rec: Dict[str, Any] = {}
        for col_str, field in mapping.items():
            if not field:
                continue
            c_idx = int(col_str)
            val = row[c_idx] if c_idx < len(row) else None
            if val is not None and str(val).strip() != "":
                rec[field] = val

        name_raw = str(rec.get("name") or "").strip()
        # تجاهل صف المثال التوضيحي تلقائياً
        if name_raw.startswith("مثال:") or name_raw.startswith("مثال "):
            continue

        counts["total"] += 1
        warnings = []
        errors = []

        if not name_raw:
            errors.append("اسم الطالب مفقود")

        # تطبيع القراءة والرواية والجمع
        q_info = classify_qiraat(rec.get("reading_system"), rec.get("riwayah"), rec.get("tareeq"))

        # تطبيع التواريخ
        k_start, w1 = parse_smart_date(rec.get("khatmah_start_date"))
        k_end, w2 = parse_smart_date(rec.get("khatmah_end_date"))
        ij_date, w3 = parse_smart_date(rec.get("ijazah_date"))
        enr_date, w4 = parse_smart_date(rec.get("enrollment_date"))
        dob_date, w5 = parse_smart_date(rec.get("dob"))
        for w in (w1, w2, w3, w4, w5):
            if w:
                warnings.append(w)

        if k_start and k_end and k_end < k_start:
            warnings.append("تاريخ انتهاء الختمة أقدم من تاريخ بدايتها")

        # كشف حالة الختمة والإجازة
        st_norm = normalize_ar(rec.get("khatmah_status"))
        has_ijazah = bool(ij_date or rec.get("ijazah_type") or rec.get("ijazah_cert_no") or "اجازه" in st_norm or "مجاز" in st_norm)
        has_khatmah = bool(k_start or k_end or rec.get("khatmah_number") or "ختمه" in st_norm or "مكتمل" in st_norm or has_ijazah)

        # كشف المكررات
        matched_student = None
        match_reason = ""
        snum = str(rec.get("student_number") or "").strip().upper()
        ph = normalize_phone(rec.get("phone"))
        nm = normalize_ar(name_raw)
        if snum and snum in lookup["by_number"]:
            matched_student = lookup["by_number"][snum]
            match_reason = "تطابق الرقم الأكاديمي"
        elif len(ph) >= 7 and ph in lookup["by_phone"]:
            matched_student = lookup["by_phone"][ph]
            match_reason = "تطابق رقم الهاتف"
        elif nm and nm in lookup["by_name"]:
            matched_student = lookup["by_name"][nm]
            match_reason = "تطابق الاسم الكامل"

        status = "ready"
        if errors:
            status = "error"
            counts["error"] += 1
        elif matched_student:
            status = "duplicate"
            counts["duplicate"] += 1
            warnings.append(f"طالب موجود مسبقاً ({match_reason})")
        elif warnings:
            status = "warning"
            counts["warning"] += 1
        else:
            counts["ready"] += 1

        candidates = find_student_match_candidates(name_raw, str(rec.get("phone") or ""), lookup["all_list"])

        parsed_rows.append({
            "row_num": row_idx,
            "row_key": f"row_{row_idx}",
            "status": status,
            "errors": errors,
            "warnings": warnings,
            "matched_student_id": matched_student["id"] if matched_student else None,
            "suggested_candidates": candidates,
            "normalized": {
                "name": name_raw,
                "nickname": str(rec.get("nickname") or "").strip(),
                "student_number": snum,
                "gender": "أنثى" if "انث" in normalize_ar(rec.get("gender")) else "ذكر",
                "phone": str(rec.get("phone") or "").strip().translate(_AR_DIGITS),
                "nationality": str(rec.get("nationality") or "").strip(),
                "country": str(rec.get("country") or "").strip(),
                "address": str(rec.get("address") or "").strip(),
                "dob": dob_date,
                "enrollment_date": enr_date or k_start,
                "reading_mode": "القراءة غيباً من الحفظ" if "غيب" in normalize_ar(rec.get("reading_mode")) or "حفظ" in normalize_ar(rec.get("reading_mode")) else "القراءة نظراً من المصحف",
                "qiraat_type": q_info["qiraat_type"],
                "qari": q_info["qari"],
                "rawi": q_info["rawi"],
                "tareeq": q_info["tareeq"],
                "target_qiraat": q_info["target_qiraat"],
                "khatmah_number": int(re.sub(r"\D+", "", str(rec.get("khatmah_number") or "1").translate(_AR_DIGITS)) or 1),
                "khatmah_status": "completed_with_ijazah" if has_ijazah else ("completed_no_ijazah" if ("مكتمل" in st_norm or k_end) else "in_progress"),
                "khatmah_start_date": k_start,
                "khatmah_end_date": k_end,
                "has_khatmah": has_khatmah,
                "has_ijazah": has_ijazah,
                "ijazah_date": ij_date or k_end,
                "ijazah_type": str(rec.get("ijazah_type") or "").strip() or f"إجازة في {q_info['target_qiraat']}",
                "ijazah_cert_no": str(rec.get("ijazah_cert_no") or "").strip(),
                "ijazah_sanad": str(rec.get("ijazah_sanad") or "").strip() or q_info["rawi"],
                "ijazah_conditions": str(rec.get("ijazah_conditions") or "").strip(),
                "notes": str(rec.get("notes") or "").strip(),
            },
        })

    return {
        "counts": counts,
        "preview_rows": parsed_rows[:120],
        "all_parsed_rows": parsed_rows,
        "existing_students": [
            {"id": e["id"], "name": e["name"], "nickname": e.get("nickname") or "", "student_number": e.get("student_number") or ""}
            for e in lookup["all_list"]
        ],
    }

def preview_import_file(
    filename: str,
    file_bytes: bytes,
    target_sheikh_id: Optional[int] = None,
    sheet_name: Optional[str] = None,
    override_mapping: Optional[Dict[str, str]] = None,
    existing_session_token: Optional[str] = None,
) -> Dict[str, Any]:
    """تحليل ومعاينة جافة (Dry-Run) لأي ملف XLSX / CSV / JSON / SQLite دون تعديل قاعدة البيانات"""
    _cleanup_expired_sessions()

    if enc.is_vault_enabled() and not enc.is_vault_unlocked():
        raise ValueError("خزنة التشفير مقفلة حالياً؛ يرجى فتح قفل الخزنة أولاً قبل الاستيراد.")

    if existing_session_token and existing_session_token in _IMPORT_SESSIONS:
        sess = _IMPORT_SESSIONS[existing_session_token]
        if sess["format"] in ("xlsx", "csv"):
            mapping = override_mapping if override_mapping is not None else sess["mapping"]
            sess["mapping"] = mapping
            res = _parse_tabular_rows_preview(sess["headers"], sess["raw_rows"], mapping, target_sheikh_id)
            sess["parsed_rows"] = res["all_parsed_rows"]
            sess["target_sheikh_id"] = target_sheikh_id
            return {
                "session_token": existing_session_token,
                "format": sess["format"],
                "filename": sess["filename"],
                "is_tibyan_template": sess.get("is_tibyan_template", False),
                "sheets": sess.get("sheets", []),
                "active_sheet": sess.get("active_sheet"),
                "headers": sess["headers"],
                "mapping": mapping,
                "canonical_fields": CANONICAL_FIELDS,
                "counts": res["counts"],
                "preview_rows": res["preview_rows"],
                "existing_students": res.get("existing_students", []),
            }

    if len(file_bytes) > MAX_IMPORT_BYTES:
        raise ValueError(f"حجم الملف يتجاوز الحد الأقصى المسموح ({MAX_IMPORT_BYTES // (1024*1024)} MB).")

    ext = os.path.splitext(filename or "")[1].lower()
    token = uuid.uuid4().hex

    # ── 1. ملف Excel (.xlsx / .xlsm — مع تعطيل الماكرو كلياً والكشف التكيفي الذكي عن نمط الملف) ──
    if ext in (".xlsx", ".xlsm"):
        if not file_bytes.startswith(b"PK\x03\x04"):
            raise ValueError("الملف ليس ملف Excel (.xlsx / .xlsm) صالحاً (فشل فحص البصمة الثنائية).")
        from repositories.adaptive_logbook_importer import (
            is_multi_sheet_logbook_workbook,
            preview_multi_sheet_workbook,
        )
        wb_probe = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True, keep_vba=False)
        try:
            is_tpl = "tibyan_template" in (wb_probe.properties.keywords or "")
            is_logbook = (not is_tpl) and (sheet_name is None) and is_multi_sheet_logbook_workbook(wb_probe)
        finally:
            wb_probe.close()

        if is_logbook:
            lb_res = preview_multi_sheet_workbook(
                filename=filename,
                file_bytes=file_bytes,
                target_sheikh_id=target_sheikh_id,
                parse_smart_date_fn=parse_smart_date,
                classify_qiraat_fn=classify_qiraat,
                build_lookup_fn=_build_existing_students_lookup,
            )
            with _SESSIONS_LOCK:
                _IMPORT_SESSIONS[token] = {
                    "created_at": time.time(),
                    "format": "logbook",
                    "filename": filename,
                    "students_draft": lb_res["students_draft"],
                    "skipped_sheets": lb_res["skipped_sheets"],
                    "target_sheikh_id": target_sheikh_id,
                }
            return {
                "session_token": token,
                "format": "logbook",
                "filename": filename,
                "archetype": lb_res["archetype"],
                "archetype_label": lb_res["archetype_label"],
                "is_tibyan_template": False,
                "counts": lb_res["counts"],
                "students": lb_res["preview_students"],
                "existing_students": lb_res.get("existing_students", []),
                "skipped_sheets": lb_res["skipped_sheets"],
            }

        wb = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True, keep_vba=False)
        try:
            is_tpl = "tibyan_template" in (wb.properties.keywords or "")
            sheets = [s for s in wb.sheetnames if not s.startswith("_")]
            if not sheets:
                raise ValueError("ملف Excel لا يحتوي على أي ورقة بيانات.")
            chosen = sheet_name if (sheet_name in sheets) else sheets[0]
            ws = wb[chosen]
            rows_iter = ws.iter_rows(values_only=True)
            headers = []
            raw_rows = []
            for r in rows_iter:
                row_list = list(r)
                if not headers:
                    if any(c not in (None, "") for c in row_list):
                        headers = [str(c or "").strip() for c in row_list]
                    continue
                raw_rows.append(row_list)
                if len(raw_rows) >= MAX_IMPORT_ROWS:
                    break
        finally:
            wb.close()

        mapping = override_mapping if override_mapping is not None else auto_map_columns(headers, raw_rows)
        res = _parse_tabular_rows_preview(headers, raw_rows, mapping, target_sheikh_id)
        with _SESSIONS_LOCK:
            _IMPORT_SESSIONS[token] = {
                "created_at": time.time(),
                "format": "xlsx",
                "filename": filename,
                "is_tibyan_template": is_tpl,
                "sheets": sheets,
                "active_sheet": chosen,
                "headers": headers,
                "raw_rows": raw_rows,
                "mapping": mapping,
                "parsed_rows": res["all_parsed_rows"],
                "target_sheikh_id": target_sheikh_id,
            }
        return {
            "session_token": token,
            "format": "xlsx",
            "filename": filename,
            "is_tibyan_template": is_tpl,
            "sheets": sheets,
            "active_sheet": chosen,
            "headers": headers,
            "mapping": mapping,
            "canonical_fields": CANONICAL_FIELDS,
            "counts": res["counts"],
            "preview_rows": res["preview_rows"],
            "existing_students": res.get("existing_students", []),
        }

    # ── 2. ملف CSV (.csv) ──
    if ext == ".csv":
        decoded = None
        for enc_name in ("utf-8-sig", "utf-8", "cp1256"):
            try:
                decoded = file_bytes.decode(enc_name)
                break
            except Exception:
                continue
        if decoded is None:
            raise ValueError("تعذر فك ترميز ملف CSV؛ يرجى حفظه بترميز UTF-8.")
        sample = decoded[:2048]
        delim = ";" if sample.count(";") > sample.count(",") else ","
        reader = csv.reader(io.StringIO(decoded), delimiter=delim)
        headers = []
        raw_rows = []
        for r in reader:
            if not headers:
                if any(c.strip() for c in r):
                    headers = [c.strip() for c in r]
                continue
            raw_rows.append(r)
            if len(raw_rows) >= MAX_IMPORT_ROWS:
                break

        mapping = override_mapping if override_mapping is not None else auto_map_columns(headers, raw_rows)
        res = _parse_tabular_rows_preview(headers, raw_rows, mapping, target_sheikh_id)
        with _SESSIONS_LOCK:
            _IMPORT_SESSIONS[token] = {
                "created_at": time.time(),
                "format": "csv",
                "filename": filename,
                "headers": headers,
                "raw_rows": raw_rows,
                "mapping": mapping,
                "parsed_rows": res["all_parsed_rows"],
                "target_sheikh_id": target_sheikh_id,
            }
        return {
            "session_token": token,
            "format": "csv",
            "filename": filename,
            "headers": headers,
            "mapping": mapping,
            "canonical_fields": CANONICAL_FIELDS,
            "counts": res["counts"],
            "preview_rows": res["preview_rows"],
            "existing_students": res.get("existing_students", []),
        }

    # ── 3. ملف JSON (.json) ──
    if ext == ".json":
        try:
            payload = json.loads(file_bytes.decode("utf-8-sig"))
        except Exception as e:
            raise ValueError(f"ملف JSON غير صالح: {e}")
        if not isinstance(payload, dict) or "students" not in payload:
            raise ValueError("ملف JSON لا يطابق بنية تصدير مقرأة التبيان (حقل students مفقود).")

        st_list = payload.get("students") or []
        kh_list = payload.get("khatmahs") or []
        ij_list = payload.get("ijazahs") or []
        se_list = payload.get("sessions") or []
        sh_list = payload.get("sheikhs") or []
        with _SESSIONS_LOCK:
            _IMPORT_SESSIONS[token] = {
                "created_at": time.time(),
                "format": "json",
                "filename": filename,
                "payload": payload,
                "target_sheikh_id": target_sheikh_id,
            }
        return {
            "session_token": token,
            "format": "json",
            "filename": filename,
            "summary": {
                "sheikhs": len(sh_list),
                "students": len(st_list),
                "khatmahs": len(kh_list),
                "sessions": len(se_list),
                "ijazahs": len(ij_list),
            },
            "counts": {"total": len(st_list), "ready": len(st_list), "duplicate": 0, "warning": 0, "error": 0},
        }

    # ── 4. ملف SQLite (.db / .sqlite / .sqlite3) ──
    if ext in (".db", ".sqlite", ".sqlite3"):
        if not file_bytes.startswith(b"SQLite format 3\x00"):
            raise ValueError("الملف ليس قاعدة بيانات SQLite صالحة (فشل فحص التوقيع الثنائي).")
        tmp_path = os.path.join(tempfile.gettempdir(), f"tibyan_import_{token}.db")
        with open(tmp_path, "wb") as f:
            f.write(file_bytes)
        try:
            c_in = sqlite3.connect(f"file:{tmp_path}?mode=ro", uri=True)
            c_in.row_factory = sqlite3.Row
            try:
                ic = c_in.execute("PRAGMA quick_check;").fetchone()[0]
                if ic != "ok":
                    raise ValueError(f"قاعدة البيانات المرفوعة تالفة: {ic}")
                tables = {r[0] for r in c_in.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
                if "students" not in tables or "sheikhs" not in tables:
                    raise ValueError("ملف SQLite المرفوع لا ينتمي لبنية قاعدة بيانات مقرأة التبيان (جداول students/sheikhs مفقودة).")
                summary = {}
                for tbl in ("sheikhs", "students", "student_khatmahs", "sessions", "ijazahs", "reading_appointments"):
                    summary[tbl] = c_in.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0] if tbl in tables else 0

                # تجميع سريع لإحصاءات وتفاصيل الختمات والإجازات والجلسات المصنّفة لكل طالب
                kh_by_stu: Dict[int, List[Dict[str, Any]]] = {}
                kh_dates_by_stu: Dict[int, set] = {}
                if "student_khatmahs" in tables:
                    for kr in c_in.execute("SELECT * FROM student_khatmahs ORDER BY id ASC").fetchall():
                        kd = dict(kr)
                        st_id = int(kd.get("student_id") or 0)
                        s_dt = str(kd.get("start_date") or "").strip()[:10]
                        c_dt = str(kd.get("completion_date") or "").strip()[:10]
                        if s_dt:
                            kh_dates_by_stu.setdefault(st_id, set()).add(s_dt)
                        if c_dt:
                            kh_dates_by_stu.setdefault(st_id, set()).add(c_dt)
                        st_code = str(kd.get("status") or "").strip()
                        st_txt = str(kd.get("status_text") or "").strip()
                        with_ij = (
                            "ijazah" in st_code.lower()
                            or "إجازة" in st_txt
                            or "أجيز" in st_txt
                            or "اجيز" in st_txt
                        )
                        kh_by_stu.setdefault(st_id, []).append({
                            "id": int(kd["id"]),
                            "khatmah_number": kd.get("khatmah_number") or 1,
                            "start_date": s_dt,
                            "completion_date": c_dt,
                            "status": st_code,
                            "status_text": st_txt,
                            "with_ijazah": with_ij,
                            "qari": kd.get("qari") or "",
                            "rawi": kd.get("rawi") or "",
                            "qiraat_type": kd.get("qiraat_type") or "",
                            "notes": enc.decrypt_field_value(kd.get("notes") or "") if kd.get("notes") else "",
                        })

                ij_by_stu: Dict[int, List[Dict[str, Any]]] = {}
                if "ijazahs" in tables:
                    for ir in c_in.execute("SELECT * FROM ijazahs ORDER BY id ASC").fetchall():
                        idict = dict(ir)
                        st_id = int(idict.get("student_id") or 0)
                        ij_by_stu.setdefault(st_id, []).append({
                            "id": int(idict["id"]),
                            "ijazah_type": idict.get("ijazah_type") or "إجازة بالسند المتصل",
                            "date_obtained": str(idict.get("date_obtained") or "").strip()[:10],
                            "certificate_number": idict.get("certificate_number") or "",
                            "qari": idict.get("qari") or "",
                            "rawi": idict.get("rawi") or "",
                            "qiraat_type": idict.get("qiraat_type") or "",
                        })

                se_counts: Dict[int, int] = {}
                se_imp_counts: Dict[int, int] = {}
                se_rt_counts: Dict[int, int] = {}
                total_se_imp = 0
                total_se_rt = 0
                if "sessions" in tables:
                    sess_cols = {r[1] for r in c_in.execute("PRAGMA table_info(sessions)").fetchall()}
                    note_cols = [c for c in ("notes", "tajweed_errors_text", "mistakes_notes", "remarks", "teacher_notes") if c in sess_cols]
                    sel_cols = ["student_id", "session_date"] + note_cols
                    for sr_s in c_in.execute(f"SELECT {', '.join(sel_cols)} FROM sessions").fetchall():
                        st_id = int(sr_s["student_id"] or 0)
                        se_counts[st_id] = se_counts.get(st_id, 0) + 1
                        s_dt = str(sr_s["session_date"] or "").strip()[:10]
                        has_note = False
                        for nc in note_cols:
                            raw_v = sr_s[nc]
                            if raw_v:
                                dec_v = enc.decrypt_field_value(str(raw_v)).strip()
                                if dec_v and dec_v not in ("-", "—", ".", "لا يوجد", "لايوجد"):
                                    has_note = True
                                    break
                        is_milestone = bool(s_dt and s_dt in kh_dates_by_stu.get(st_id, ()))
                        if has_note or is_milestone:
                            se_imp_counts[st_id] = se_imp_counts.get(st_id, 0) + 1
                            total_se_imp += 1
                        else:
                            se_rt_counts[st_id] = se_rt_counts.get(st_id, 0) + 1
                            total_se_rt += 1

                summary["sessions_important"] = total_se_imp
                summary["sessions_routine"] = total_se_rt
                kh_counts = {k: len(v) for k, v in kh_by_stu.items()}
                ij_counts = {k: len(v) for k, v in ij_by_stu.items()}
                ap_counts = dict(c_in.execute("SELECT student_id, COUNT(*) FROM reading_appointments GROUP BY student_id").fetchall()) if "reading_appointments" in tables else {}

                stu_cols = {r[1] for r in c_in.execute("PRAGMA table_info(students)").fetchall()}
                where_active = "WHERE COALESCE(is_deleted, 0) = 0" if "is_deleted" in stu_cols else ""
                src_students = c_in.execute(f"SELECT * FROM students {where_active} ORDER BY id ASC").fetchall()

                # فحص مسبق للتشفير (Fail-Fast) لمنع استيراد نص مشفر بمفتاح مختلف أو التشفير المزدوج
                for probe in src_students[:5]:
                    raw_nm = str(probe["name"] or "")
                    if raw_nm.startswith(("enc:", "ENC:", "gAAAAA", "TIBYAN_ENC:")):
                        dec_nm = enc.decrypt_field_value(raw_nm)
                        if dec_nm == raw_nm:
                            raise ValueError("قاعدة البيانات المرفوعة مشفّرة بمفتاح مختلف عن مفتاح هذه المقرأة؛ يرجى فك تشفيرها من الجهاز الأصلي أولاً.")

                lookup = _build_existing_students_lookup(target_sheikh_id)
                preview_students: List[Dict[str, Any]] = []
                dup_cnt = 0
                ready_cnt = 0
                for sr in src_students:
                    d = dict(sr)
                    sid = int(d["id"])
                    sname = enc.decrypt_field_value(d.get("name") or "").strip()
                    snick = enc.decrypt_field_value(d.get("nickname") or "").strip()
                    sphone = enc.decrypt_field_value(d.get("phone") or "").strip()
                    if not sname:
                        continue
                    cands = find_student_match_candidates(sname, sphone, lookup.get("all_list") or [])
                    best = cands[0] if cands else None
                    is_match = bool(best and best.get("score", 0) >= 0.72)
                    is_archived_match = bool(best and best.get("score", 0) >= 0.85 and best.get("is_archived"))
                    if is_match:
                        dup_cnt += 1
                    else:
                        ready_cnt += 1
                    if is_archived_match:
                        sug_action = "skip"
                    elif best and best.get("score", 0) >= 0.85:
                        sug_action = str(best["id"])
                    else:
                        sug_action = "new"
                    preview_students.append({
                        "res_key": f"sql_{sid}",
                        "source_id": sid,
                        "name": sname,
                        "nickname": snick,
                        "phone": sphone,
                        "riwayah": d.get("target_qiraat") or "",
                        "enrollment_date": d.get("enrollment_date") or "",
                        "sessions_count": int(se_counts.get(sid, 0)),
                        "important_sessions_count": int(se_imp_counts.get(sid, 0)),
                        "routine_sessions_count": int(se_rt_counts.get(sid, 0)),
                        "khatmahs_count": int(kh_counts.get(sid, 0)),
                        "ijazahs_count": int(ij_counts.get(sid, 0)),
                        "appointments_count": int(ap_counts.get(sid, 0)),
                        "khatmahs": kh_by_stu.get(sid, []),
                        "ijazahs": ij_by_stu.get(sid, []),
                        "match_candidates": cands[:5],
                        "is_archived_match": is_archived_match,
                        "suggested_action": sug_action,
                        "status": "duplicate" if is_match else "ready",
                    })
                existing_students = [
                    {"id": s["id"], "name": s.get("name") or "", "nickname": s.get("nickname") or "", "is_archived": bool(s.get("is_archived"))}
                    for s in (lookup.get("all_list") or [])
                ]
            finally:
                c_in.close()
        except Exception:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
            raise

        with _SESSIONS_LOCK:
            _IMPORT_SESSIONS[token] = {
                "created_at": time.time(),
                "format": "sqlite",
                "filename": filename,
                "temp_db_path": tmp_path,
                "summary": summary,
                "target_sheikh_id": target_sheikh_id,
            }
        return {
            "session_token": token,
            "format": "sqlite",
            "filename": filename,
            "summary": summary,
            "preview_students": preview_students,
            "existing_students": existing_students,
            "counts": {
                "total": len(preview_students),
                "ready": ready_cnt,
                "duplicate": dup_cnt,
                "warning": 0,
                "error": 0,
                "sessions": summary.get("sessions", 0),
            },
        }

    raise ValueError("صيغة الملف غير مدعومة؛ الصيغ المدعومة هي: Excel (.xlsx / .xlsm)، CSV (.csv)، JSON (.json)، SQLite (.db).")

def _is_incoming_older(existing_ts: Any, incoming_ts: Any) -> bool:
    """مقارنة الحداثة: تُرجع True إذا كان السجل المستورد أقدم صراحةً من الموجود في القاعدة"""
    e = str(existing_ts or "").strip()
    i = str(incoming_ts or "").strip()
    if not e or not i:
        return False
    return i < e

def _khatmah_exists(student_id: int, khatmah_number: Any, completion_date: Any, start_date: Any) -> bool:
    """فحص بصمة الختمة لمنع تكرارها عند الدمج أو إعادة الاستيراد"""
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT khatmah_number, completion_date, start_date FROM student_khatmahs WHERE student_id = ?",
            (int(student_id),),
        ).fetchall()
        c_date = str(completion_date or "").strip()[:10]
        s_date = str(start_date or "").strip()[:10]
        k_num = int(khatmah_number) if str(khatmah_number or "").isdigit() else None
        for r in rows:
            rc = str(r["completion_date"] or "").strip()[:10]
            rs = str(r["start_date"] or "").strip()[:10]
            rn = r["khatmah_number"]
            if c_date and rc and c_date == rc:
                return True
            if k_num is not None and rn is not None and int(rn) == k_num and (not c_date or not rc or c_date == rc):
                return True
            if s_date and rs and s_date == rs and (not c_date or not rc):
                return True
        return False
    finally:
        conn.close()

def _ijazah_exists(student_id: int, cert_no: Any, date_obtained: Any, ijazah_type: Any) -> bool:
    """فحص بصمة الإجازة لمنع تكرارها عند الدمج أو إعادة الاستيراد"""
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT certificate_number, date_obtained, ijazah_type FROM ijazahs WHERE student_id = ?",
            (int(student_id),),
        ).fetchall()
        cn = str(cert_no or "").strip().lower()
        dt = str(date_obtained or "").strip()[:10]
        it = normalize_ar(ijazah_type)
        for r in rows:
            rcn = str(r["certificate_number"] or "").strip().lower()
            rdt = str(r["date_obtained"] or "").strip()[:10]
            rit = normalize_ar(r["ijazah_type"])
            if cn and rcn and cn == rcn:
                return True
            if dt and rdt and dt == rdt and (not it or not rit or it == rit):
                return True
        return False
    finally:
        conn.close()

def _apply_student_merge(stu_id: int, incoming: Dict[str, Any], duplicate_policy: str) -> Tuple[bool, bool]:
    """
    تطبيق سياسة الدمج الذكي على طالب موجود.
    يُرجع (updated: bool, protected_newer: bool)
    """
    existing = db.get_student_by_id(stu_id)
    if not existing:
        return False, False

    upd = dict(existing)
    changed = False
    protected_newer = False
    merge_fields = (
        "nickname", "phone", "nationality", "country", "address",
        "dob", "enrollment_date", "notes", "reading_mode", "target_qiraat",
    )

    incoming_older = _is_incoming_older(
        existing.get("updated_at") or existing.get("created_at"),
        incoming.get("updated_at") or incoming.get("created_at"),
    )

    for k in merge_fields:
        inc_val = incoming.get(k)
        if not inc_val or str(inc_val).strip() == "":
            continue
        cur_val = upd.get(k)
        cur_empty = not cur_val or str(cur_val).strip() == ""
        if cur_empty:
            upd[k] = inc_val
            changed = True
        elif duplicate_policy == "overwrite":
            if str(cur_val).strip() != str(inc_val).strip():
                upd[k] = inc_val
                changed = True
        else:
            # سياسة merge الذكية: حماية الموجود/الأحدث وعدم استبداله بالقديم
            if str(cur_val).strip() != str(inc_val).strip():
                protected_newer = True

    if incoming_older and duplicate_policy == "merge":
        protected_newer = True

    if changed:
        db.update_student(stu_id, upd)
    return changed, protected_newer

# ==============================================================================
# 4. الاعتماد الذري الآمن (Atomic Commit + Pre-Import Backup)
# ==============================================================================
def commit_import_session(
    session_token: str,
    duplicate_policy: str = "merge",  # 'merge' | 'skip' | 'overwrite'
    sqlite_mode: str = "merge",       # 'merge' | 'full_restore'
    target_sheikh_id: Optional[int] = None,
    include_sessions: bool = True,
    selected_event_ids: Optional[List[str]] = None,
    student_resolution: Optional[Dict[str, Any]] = None,
    import_sections: Optional[Dict[str, bool]] = None,
    selected_student_ids: Optional[List[int]] = None,
    session_mode: Optional[str] = None,
    selected_khatmah_ids: Optional[List[int]] = None,
    selected_ijazah_ids: Optional[List[int]] = None,
) -> Dict[str, Any]:
    """تنفيذ الاستيراد بعد المعاينة الجافة، مع حاجز تفعيل إلزامي للمقرئ ونسخة احتياطية قبل أي كتابة"""
    _cleanup_expired_sessions()
    if enc.is_vault_enabled() and not enc.is_vault_unlocked():
        raise ValueError("خزنة التشفير مقفلة؛ يرجى فتح القفل أولاً.")

    with _SESSIONS_LOCK:
        sess = _IMPORT_SESSIONS.get(session_token)
    if not sess:
        raise ValueError("انتهت صلاحية جلسة المعاينة؛ يرجى إعادة رفع الملف.")

    fmt = sess["format"]
    needs_target_sheikh = not (fmt == "sqlite" and sqlite_mode == "full_restore")

    raw_sh = (
        target_sheikh_id
        if target_sheikh_id is not None
        else (sess.get("target_sheikh_id") or get_current_sheikh_id())
    )
    eff_sheikh_id: Optional[int] = None
    if raw_sh is not None and str(raw_sh).strip() != "":
        try:
            eff_sheikh_id = int(raw_sh)
        except (ValueError, TypeError):
            raise ValueError("معرّف المقرئ المستهدف غير صالح.")

    eff_sheikh_name = ""
    if needs_target_sheikh:
        if not eff_sheikh_id or eff_sheikh_id <= 0:
            raise ValueError("يجب تفعيل المقرئ وتحديده قبل تنفيذ الاستيراد.")
        sh_rec = db.get_sheikh_by_id(eff_sheikh_id, include_deleted=False)
        if not sh_rec or int(sh_rec.get("is_active") or 0) != 1 or int(sh_rec.get("is_deleted") or 0) != 0:
            raise ValueError("المقرئ المستهدف غير موجود أو غير مفعّل أو مطوي القيد في الأرشيف؛ يرجى تفعيل مقرئ نشط أولاً.")
        eff_sheikh_name = sh_rec.get("name") or ""

    eff_session_mode = session_mode if session_mode in ("important_only", "all", "none") else None
    sec_flags = {
        "profile": True if import_sections is None else bool(import_sections.get("profile", True)),
        "khatmahs": True if import_sections is None else bool(import_sections.get("khatmahs", True)),
        "ijazahs": True if import_sections is None else bool(import_sections.get("ijazahs", True)),
        "sessions": (eff_session_mode != "none") if eff_session_mode is not None else (bool(include_sessions) if import_sections is None else bool(import_sections.get("sessions", include_sessions))),
        "appointments": True if import_sections is None else bool(import_sections.get("appointments", True)),
    }
    res_map = student_resolution or {}
    sel_stu_set = {int(x) for x in selected_student_ids} if selected_student_ids is not None else None
    sel_kh_set = {int(x) for x in selected_khatmah_ids} if selected_khatmah_ids is not None else None
    sel_ij_set = {int(x) for x in selected_ijazah_ids} if selected_ijazah_ids is not None else None

    # 1. أخذ نسخة احتياطية متسقة إلزامياً قبل أي كتابة (بعد اجتياز حاجز المقرئ)
    backup_filename = _create_pre_import_backup()

    stats = {
        "backup_filename": backup_filename,
        "format": fmt,
        "target_sheikh_id": eff_sheikh_id,
        "target_sheikh_name": eff_sheikh_name,
        "verified_visible_students": 0,
        "students_created": 0,
        "students_updated": 0,
        "students_skipped": 0,
        "khatmahs_created": 0,
        "khatmahs_skipped": 0,
        "ijazahs_created": 0,
        "ijazahs_skipped": 0,
        "sessions_created": 0,
        "sessions_skipped": 0,
        "appointments_created": 0,
        "appointments_skipped": 0,
        "protected_newer": 0,
        "errors_skipped": 0,
    }

    prev_sh = get_current_sheikh_id()
    try:
        if eff_sheikh_id:
            set_current_sheikh_id(int(eff_sheikh_id))

        # ── 0. تنفيذ دفتر إقراء متعدد الأوراق (Adaptive Multi-Sheet Logbook) ──
        if fmt == "logbook":
            from repositories.adaptive_logbook_importer import commit_adaptive_workbook
            lb_stats = commit_adaptive_workbook(
                sess=sess,
                eff_sheikh_id=eff_sheikh_id,
                duplicate_policy=duplicate_policy,
                include_sessions=sec_flags["sessions"],
                selected_event_ids=selected_event_ids,
                student_resolution=res_map,
                import_sections=sec_flags,
                session_mode=eff_session_mode,
                build_lookup_fn=_build_existing_students_lookup,
                apply_student_merge_fn=_apply_student_merge,
                khatmah_exists_fn=_khatmah_exists,
                ijazah_exists_fn=_ijazah_exists,
            )
            stats.update(lb_stats)

        # ── أ. تنفيذ XLSX أو CSV ──
        elif fmt in ("xlsx", "csv"):
            for item in sess.get("parsed_rows", []):
                if item["status"] == "error":
                    stats["errors_skipped"] += 1
                    continue
                n = item["normalized"]
                rk = item.get("row_key") or f"row_{item['row_num']}"
                decision = res_map.get(rk)
                if decision == "skip":
                    stats["students_skipped"] += 1
                    continue
                elif decision == "new":
                    stu_id = None
                elif decision is not None and str(decision).isdigit():
                    stu_id = int(decision)
                else:
                    stu_id = item.get("matched_student_id")

                is_existing = bool(stu_id)
                if stu_id:
                    if duplicate_policy == "skip" and not (decision is not None and str(decision).isdigit()):
                        stats["students_skipped"] += 1
                        continue
                    if sec_flags["profile"]:
                        changed, protected = _apply_student_merge(stu_id, n, duplicate_policy)
                        if changed:
                            stats["students_updated"] += 1
                        else:
                            stats["students_skipped"] += 1
                        if protected:
                            stats["protected_newer"] += 1
                else:
                    new_st = db.create_student({
                        "name": n["name"],
                        "nickname": n["nickname"],
                        "gender": n["gender"],
                        "phone": n["phone"],
                        "nationality": n["nationality"],
                        "country": n["country"],
                        "address": n["address"],
                        "dob": n["dob"],
                        "enrollment_date": n["enrollment_date"],
                        "reading_mode": n["reading_mode"],
                        "target_qiraat": n["target_qiraat"],
                        "notes": n["notes"],
                        "assigned_sheikh_id": eff_sheikh_id,
                    })
                    stu_id = new_st["id"] if isinstance(new_st, dict) else int(new_st)
                    stats["students_created"] += 1

                # تثبيت مسار القراءة للطلاب الجدد أو عند طلب التحديث الصريح
                if sec_flags["profile"] and (not is_existing or duplicate_policy == "overwrite"):
                    try:
                        db.set_student_primary_path(stu_id, {
                            "qari": n["qari"],
                            "rawi": n["rawi"],
                            "tareeq": n["tareeq"],
                            "path_display": n["target_qiraat"],
                        })
                    except Exception:
                        pass

                # إدراج الختمة إن وُجدت تفاصيلها (مع بصمة منع التكرار)
                khatmah_inserted = False
                if sec_flags["khatmahs"] and n["has_khatmah"] and (n["khatmah_end_date"] or n["khatmah_start_date"] or n["khatmah_status"] != "in_progress"):
                    comp_dt = n["khatmah_end_date"] or n["ijazah_date"] or n["khatmah_start_date"] or datetime.datetime.now().strftime("%Y-%m-%d")
                    if _khatmah_exists(stu_id, n["khatmah_number"], comp_dt, n["khatmah_start_date"]):
                        stats["khatmahs_skipped"] += 1
                    else:
                        st_label = (
                            "إتمام ختمة مع منح إجازة بالسند المتصل"
                            if n["khatmah_status"] == "completed_with_ijazah"
                            else ("إتمام ختمة تلاوة وعرض" if n["khatmah_status"] == "completed_no_ijazah" else "ختمة قيد القراءة")
                        )
                        db.record_student_khatmah({
                            "student_id": stu_id,
                            "sheikh_id": eff_sheikh_id,
                            "khatmah_number": n["khatmah_number"],
                            "start_date": n["khatmah_start_date"],
                            "completion_date": comp_dt,
                            "status": n["khatmah_status"],
                            "status_text": st_label,
                            "qari": n["qari"],
                            "rawi": n["rawi"],
                            "tareeq": n["tareeq"],
                            "qiraat_type": n["qiraat_type"],
                            "reading_mode": n["reading_mode"],
                            "notes": n["notes"],
                        })
                        stats["khatmahs_created"] += 1
                        khatmah_inserted = True

                # إدراج الإجازة إن وُجدت (مع بصمة منع التكرار وحاجز skip_auto_khatmah)
                if sec_flags["ijazahs"] and n["has_ijazah"]:
                    ij_dt = n["ijazah_date"] or datetime.datetime.now().strftime("%Y-%m-%d")
                    if _ijazah_exists(stu_id, n["ijazah_cert_no"], ij_dt, n["ijazah_type"]):
                        stats["ijazahs_skipped"] += 1
                    else:
                        db.create_ijazah({
                            "student_id": stu_id,
                            "sheikh_id": eff_sheikh_id,
                            "date_obtained": ij_dt,
                            "ijazah_type": n["ijazah_type"],
                            "rawi_sanad": n["ijazah_sanad"],
                            "conditions": n["ijazah_conditions"],
                            "certificate_number": n["ijazah_cert_no"],
                            "reading_mode": n["reading_mode"],
                            "qari": n["qari"],
                            "rawi": n["rawi"],
                            "tareeq": n["tareeq"],
                            "qiraat_type": n["qiraat_type"],
                            "start_date": n["khatmah_start_date"],
                            "skip_auto_khatmah": khatmah_inserted or _khatmah_exists(stu_id, n["khatmah_number"], n["khatmah_end_date"] or ij_dt, n["khatmah_start_date"]),
                        })
                        stats["ijazahs_created"] += 1

        # ── ب. تنفيذ JSON ──
        elif fmt == "json":
            payload = sess["payload"]
            lookup = _build_existing_students_lookup(eff_sheikh_id)
            old_to_new_student: Dict[Any, int] = {}
            for st in payload.get("students") or []:
                nm = normalize_ar(st.get("name"))
                ph = normalize_phone(st.get("phone"))
                matched = lookup["by_phone"].get(ph) if len(ph) >= 7 else None
                if not matched and nm:
                    matched = lookup["by_name"].get(nm)
                if matched:
                    old_to_new_student[st.get("id")] = matched["id"]
                    if duplicate_policy == "skip":
                        stats["students_skipped"] += 1
                        continue
                    changed, protected = _apply_student_merge(matched["id"], st, duplicate_policy)
                    if changed:
                        stats["students_updated"] += 1
                    else:
                        stats["students_skipped"] += 1
                    if protected:
                        stats["protected_newer"] += 1
                else:
                    created = db.create_student({
                        "name": st.get("name"),
                        "nickname": st.get("nickname") or "",
                        "gender": st.get("gender") or "ذكر",
                        "phone": st.get("phone") or "",
                        "nationality": st.get("nationality") or "",
                        "country": st.get("country") or "",
                        "address": st.get("address") or "",
                        "dob": st.get("dob"),
                        "enrollment_date": st.get("enrollment_date"),
                        "reading_mode": st.get("reading_mode") or "القراءة نظراً من المصحف",
                        "target_qiraat": st.get("target_qiraat") or "",
                        "notes": st.get("notes") or "",
                        "assigned_sheikh_id": eff_sheikh_id,
                    })
                    new_id = created["id"] if isinstance(created, dict) else int(created)
                    old_to_new_student[st.get("id")] = new_id
                    stats["students_created"] += 1

            for kh in payload.get("khatmahs") or []:
                nid = old_to_new_student.get(kh.get("student_id"))
                if not nid:
                    continue
                if _khatmah_exists(nid, kh.get("khatmah_number"), kh.get("completion_date"), kh.get("start_date")):
                    stats["khatmahs_skipped"] += 1
                    continue
                db.record_student_khatmah({**kh, "student_id": nid, "sheikh_id": eff_sheikh_id})
                stats["khatmahs_created"] += 1

            for ij in payload.get("ijazahs") or []:
                nid = old_to_new_student.get(ij.get("student_id"))
                if not nid:
                    continue
                if _ijazah_exists(nid, ij.get("certificate_number"), ij.get("date_obtained"), ij.get("ijazah_type")):
                    stats["ijazahs_skipped"] += 1
                    continue
                db.create_ijazah({**ij, "student_id": nid, "sheikh_id": eff_sheikh_id, "skip_auto_khatmah": True})
                stats["ijazahs_created"] += 1

        # ── ج. تنفيذ SQLite (.db) ──
        elif fmt == "sqlite":
            tmp_path = sess["temp_db_path"]
            if sqlite_mode == "full_restore":
                from repositories.migrations import run_migrations, safe_vacuum_and_checkpoint
                from repositories.core import _connections_lock, _wal_initialized_paths

                # التحقق المسبق من سلامة ملف قاعدة البيانات المستوردة قبل استبدال القاعدة الحية
                chk_src = sqlite3.connect(f"file:{tmp_path}?mode=ro", uri=True, timeout=10.0)
                try:
                    ic_src = chk_src.execute("PRAGMA integrity_check;").fetchone()[0]
                    if ic_src != "ok":
                        raise ValueError(f"ملف قاعدة البيانات المستوردة تالف (integrity_check={ic_src})")
                finally:
                    chk_src.close()

                active_db_path = os.environ.get("QURAN_DB_PATH", DB_PATH)
                close_all_active_connections()
                with _connections_lock:
                    _wal_initialized_paths.discard(active_db_path)
                for suffix in ("-wal", "-shm", "-journal"):
                    side = active_db_path + suffix
                    if os.path.exists(side):
                        try:
                            os.remove(side)
                        except Exception:
                            pass
                src_c = sqlite3.connect(tmp_path)
                dst_c = sqlite3.connect(active_db_path)
                try:
                    src_c.backup(dst_c)
                    dst_c.commit()
                finally:
                    dst_c.close()
                    src_c.close()
                c_post = sqlite3.connect(active_db_path, timeout=15.0)
                try:
                    c_post.execute("PRAGMA journal_mode=WAL;")
                    c_post.execute("PRAGMA synchronous=NORMAL;")
                    c_post.execute("PRAGMA foreign_keys=ON;")
                    run_migrations(c_post)
                    safe_vacuum_and_checkpoint(c_post, force=False, min_freelist_bytes=131072)
                    c_post.execute("PRAGMA wal_checkpoint(TRUNCATE);")
                    c_post.execute("PRAGMA optimize;")
                finally:
                    c_post.close()
                stats["students_created"] = sess["summary"].get("students", 0)
                stats["khatmahs_created"] = sess["summary"].get("student_khatmahs", 0)
                stats["ijazahs_created"] = sess["summary"].get("ijazahs", 0)
                stats["sessions_created"] = sess["summary"].get("sessions", 0)
                stats["full_restored"] = True
            else:
                # دمج ذكي انتقائي آمن (قراءة mode=ro فقط + مطابقة الأسماء + دمج الختمات والإجازات والجلسات والمواعيد + منع التكرار التام)
                c_in = sqlite3.connect(f"file:{tmp_path}?mode=ro", uri=True)
                c_in.row_factory = sqlite3.Row
                try:
                    tbls = {r[0] for r in c_in.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
                    stu_cols = {r[1] for r in c_in.execute("PRAGMA table_info(students)").fetchall()} if "students" in tbls else set()
                    where_active = "WHERE COALESCE(is_deleted, 0) = 0" if "is_deleted" in stu_cols else ""

                    lookup = _build_existing_students_lookup(eff_sheikh_id)
                    existing_by_id = {int(s["id"]): s for s in (lookup.get("all_list") or [])}
                    old_to_new: Dict[int, int] = {}
                    old_khatmah_to_new: Dict[int, int] = {}

                    for r in c_in.execute(f"SELECT * FROM students {where_active} ORDER BY id ASC").fetchall():
                        d = dict(r)
                        src_sid = int(d["id"])
                        if sel_stu_set is not None and src_sid not in sel_stu_set:
                            continue

                        decision = res_map.get(f"sql_{src_sid}")
                        if decision == "skip":
                            stats["students_skipped"] += 1
                            continue

                        sname = enc.decrypt_field_value(d.get("name") or "").strip()
                        snick = enc.decrypt_field_value(d.get("nickname") or "").strip()
                        sphone = enc.decrypt_field_value(d.get("phone") or "").strip()
                        if not sname:
                            continue

                        matched = None
                        if decision is not None and str(decision).isdigit() and int(decision) in existing_by_id:
                            matched = existing_by_id[int(decision)]
                        elif decision != "new":
                            nm = normalize_ar(sname)
                            ph = normalize_phone(sphone)
                            matched = lookup["by_phone"].get(ph) if len(ph) >= 7 else None
                            if not matched and nm:
                                matched = lookup["by_name"].get(nm)

                        if matched:
                            # إذا كان الطالب مطويّ القيد في الأرشيف ولم يطلب المستخدم صراحةً إعادة قيده وربطه: نتخطاه لمنع التكرار أو إخراجه بغير إذن
                            explicit_link = (decision is not None and str(decision).isdigit() and int(decision) == int(matched["id"]))
                            if matched.get("is_archived"):
                                if not explicit_link:
                                    stats["students_skipped"] += 1
                                    continue
                                # المستخدم اختار صراحةً إعادة قيد وربط الطالب المطوي قيده
                                c_rst = get_connection()
                                try:
                                    c_rst.execute(
                                        "UPDATE students SET is_deleted = 0, restored_at = CURRENT_TIMESTAMP, deletion_reason = NULL WHERE id = ?",
                                        (int(matched["id"]),),
                                    )
                                    c_rst.commit()
                                finally:
                                    c_rst.close()
                            old_to_new[src_sid] = int(matched["id"])
                            if not sec_flags["profile"]:
                                continue
                            if duplicate_policy == "skip" and not (decision is not None and str(decision).isdigit()):
                                stats["students_skipped"] += 1
                            else:
                                dec_in = {
                                    "nickname": snick,
                                    "phone": sphone,
                                    "nationality": d.get("nationality") or "",
                                    "country": d.get("country") or "",
                                    "address": enc.decrypt_field_value(d.get("address") or ""),
                                    "dob": d.get("dob"),
                                    "enrollment_date": d.get("enrollment_date"),
                                    "reading_mode": d.get("reading_mode") or "",
                                    "target_qiraat": d.get("target_qiraat") or "",
                                    "notes": enc.decrypt_field_value(d.get("notes") or ""),
                                    "updated_at": d.get("updated_at"),
                                    "created_at": d.get("created_at"),
                                }
                                changed, protected = _apply_student_merge(int(matched["id"]), dec_in, duplicate_policy)
                                if changed:
                                    stats["students_updated"] += 1
                                else:
                                    stats["students_skipped"] += 1
                                if protected:
                                    stats["protected_newer"] += 1
                        else:
                            # إذا ألغى المستخدم قسم «بيانات الطلاب» نطابق الموجودين فقط ولا ننشئ طلاباً جدداً
                            if not sec_flags["profile"]:
                                stats["students_skipped"] += 1
                                continue
                            created = db.create_student({
                                "name": sname,
                                "nickname": snick,
                                "gender": d.get("gender") or "ذكر",
                                "phone": sphone,
                                "email": d.get("email") or "",
                                "extra_contacts": d.get("extra_contacts") or "",
                                "nationality": d.get("nationality") or "",
                                "country": d.get("country") or "",
                                "address": enc.decrypt_field_value(d.get("address") or ""),
                                "dob": d.get("dob"),
                                "enrollment_date": d.get("enrollment_date"),
                                "reading_mode": d.get("reading_mode") or "القراءة نظراً من المصحف",
                                "target_qiraat": d.get("target_qiraat") or "",
                                "notes": enc.decrypt_field_value(d.get("notes") or ""),
                                "standing_excuse_type": d.get("standing_excuse_type"),
                                "standing_excuse_reason": d.get("standing_excuse_reason"),
                                "standing_excuse_date": d.get("standing_excuse_date"),
                                "assigned_sheikh_id": eff_sheikh_id,
                            })
                            old_to_new[src_sid] = int(created["id"] if isinstance(created, dict) else created)
                            stats["students_created"] += 1

                    # 2. الختمات (مع بناء خريطة old_khatmah_to_new وتواريخ المعالم للجلسات)
                    src_kh_dates_by_stu: Dict[int, set] = {}
                    if "student_khatmahs" in tbls and old_to_new:
                        c_kh_chk = get_connection()
                        existing_kh_map: Dict[Tuple[int, int], int] = {}
                        try:
                            for ek in c_kh_chk.execute(
                                "SELECT id, student_id, khatmah_number FROM student_khatmahs WHERE student_id IN (%s)"
                                % ",".join("?" for _ in set(old_to_new.values())),
                                list(set(old_to_new.values())),
                            ).fetchall():
                                existing_kh_map[(int(ek["student_id"]), int(ek["khatmah_number"] or 0))] = int(ek["id"])
                        finally:
                            c_kh_chk.close()

                        for kr in c_in.execute("SELECT * FROM student_khatmahs ORDER BY id ASC").fetchall():
                            kd = dict(kr)
                            src_kid = int(kd["id"])
                            src_st_id = int(kd.get("student_id") or 0)
                            s_dt_k = str(kd.get("start_date") or "").strip()[:10]
                            c_dt_k = str(kd.get("completion_date") or "").strip()[:10]
                            if s_dt_k:
                                src_kh_dates_by_stu.setdefault(src_st_id, set()).add(s_dt_k)
                            if c_dt_k:
                                src_kh_dates_by_stu.setdefault(src_st_id, set()).add(c_dt_k)
                            nid = old_to_new.get(src_st_id)
                            if not nid:
                                continue
                            if sel_kh_set is not None and src_kid not in sel_kh_set:
                                if sec_flags["khatmahs"]:
                                    stats["khatmahs_skipped"] += 1
                                continue
                            knum = int(kd.get("khatmah_number") or 0)
                            if (nid, knum) in existing_kh_map or _khatmah_exists(nid, kd.get("khatmah_number"), kd.get("completion_date"), kd.get("start_date")):
                                if (nid, knum) in existing_kh_map:
                                    old_khatmah_to_new[src_kid] = existing_kh_map[(nid, knum)]
                                if sec_flags["khatmahs"]:
                                    stats["khatmahs_skipped"] += 1
                            elif sec_flags["khatmahs"]:
                                new_kid = db.record_student_khatmah({**kd, "student_id": nid, "sheikh_id": eff_sheikh_id})
                                if new_kid:
                                    old_khatmah_to_new[src_kid] = int(new_kid)
                                    existing_kh_map[(nid, knum)] = int(new_kid)
                                stats["khatmahs_created"] += 1

                    # 3. الإجازات
                    if sec_flags["ijazahs"] and "ijazahs" in tbls and old_to_new:
                        for ir in c_in.execute("SELECT * FROM ijazahs ORDER BY id ASC").fetchall():
                            idict = dict(ir)
                            src_ij_id = int(idict["id"])
                            nid = old_to_new.get(int(idict.get("student_id") or 0))
                            if nid:
                                if sel_ij_set is not None and src_ij_id not in sel_ij_set:
                                    stats["ijazahs_skipped"] += 1
                                    continue
                                if _ijazah_exists(nid, idict.get("certificate_number"), idict.get("date_obtained"), idict.get("ijazah_type")):
                                    stats["ijazahs_skipped"] += 1
                                else:
                                    clean_ij = {k: v for k, v in idict.items() if v is not None}
                                    db.create_ijazah({**clean_ij, "student_id": nid, "sheikh_id": eff_sheikh_id, "skip_auto_khatmah": True})
                                    stats["ijazahs_created"] += 1

                    # 4. الجلسات اليومية (تحضير في الذاكرة + إدراج دفعي executemany داخل معاملة واحدة مع فحص FK قبل COMMIT)
                    if sec_flags["sessions"] and "sessions" in tbls and old_to_new:
                        src_sess_cols = {r[1] for r in c_in.execute("PRAGMA table_info(sessions)").fetchall()}
                        c_dst = get_connection()
                        c_dst.isolation_level = None
                        try:
                            dst_sess_cols = {r[1] for r in c_dst.execute("PRAGMA table_info(sessions)").fetchall()}
                            common_cols = sorted((src_sess_cols & dst_sess_cols) - {"id"})
                            if "student_id" not in common_cols:
                                common_cols.append("student_id")
                            if "sync_uuid" in dst_sess_cols and "sync_uuid" not in common_cols:
                                common_cols.append("sync_uuid")

                            # تحميل مسبق لـ sync_uuid والبصمات المطبّعة في الذاكرة (استعلام دفعي واحد)
                            target_sids = list(set(old_to_new.values()))
                            placeholders = ",".join("?" for _ in target_sids)
                            existing_uuids = {
                                str(row[0]).strip()
                                for row in c_dst.execute(
                                    f"SELECT sync_uuid FROM sessions WHERE sync_uuid IS NOT NULL AND TRIM(sync_uuid) != ''"
                                ).fetchall()
                            }
                            existing_fps = set()
                            for er in c_dst.execute(
                                f"""
                                SELECT student_id, session_date, attendance_status, surah, from_verse, to_verse, page_number
                                FROM sessions WHERE student_id IN ({placeholders})
                                """,
                                target_sids,
                            ).fetchall():
                                existing_fps.add((
                                    int(er[0]),
                                    str(er[1] or "").strip()[:10],
                                    str(er[2] or "present").strip(),
                                    normalize_ar(er[3] or ""),
                                    int(er[4]) if er[4] is not None and str(er[4]).isdigit() else -1,
                                    int(er[5]) if er[5] is not None and str(er[5]).isdigit() else -1,
                                    int(er[6]) if er[6] is not None and str(er[6]).isdigit() else -1,
                                ))

                            # تحضير الصفوف المقبولة في الذاكرة قبل فتح قفل الكتابة
                            rows_to_insert: List[Tuple[Any, ...]] = []
                            ns_uuid = uuid.UUID("6ba7b810-9dad-11d1-80b4-00c04fd430c8")
                            src_sids_list = list(old_to_new.keys())
                            src_ph = ",".join("?" for _ in src_sids_list)
                            src_note_cols = [c for c in ("notes", "tajweed_errors_text", "mistakes_notes", "remarks", "teacher_notes") if c in src_sess_cols]
                            for sr in c_in.execute(
                                f"SELECT * FROM sessions WHERE student_id IN ({src_ph}) ORDER BY session_date ASC, id ASC",
                                src_sids_list,
                            ).fetchall():
                                sd = dict(sr)
                                src_st_id_s = int(sd.get("student_id") or 0)
                                nid = old_to_new.get(src_st_id_s)
                                if not nid:
                                    continue
                                sdate = str(sd.get("session_date") or "").strip()[:10]
                                # تطبيق فلتر الجلسات الذكي: عند important_only نستبعد الجلسات العادية الخالية من الملاحظات ومعالم الختمات
                                if eff_session_mode == "important_only":
                                    has_note = False
                                    for nc in src_note_cols:
                                        rv = sd.get(nc)
                                        if rv:
                                            dv = enc.decrypt_field_value(str(rv)).strip()
                                            if dv and dv not in ("-", "—", ".", "لا يوجد", "لايوجد"):
                                                has_note = True
                                                break
                                    is_milestone = bool(sdate and sdate in src_kh_dates_by_stu.get(src_st_id_s, ()))
                                    if not (has_note or is_milestone):
                                        stats["sessions_skipped"] += 1
                                        continue
                                att = str(sd.get("attendance_status") or "present").strip()
                                if att not in ("present", "absent"):
                                    att = "present"
                                fv = int(sd["from_verse"]) if sd.get("from_verse") is not None and str(sd.get("from_verse")).isdigit() else -1
                                tv = int(sd["to_verse"]) if sd.get("to_verse") is not None and str(sd.get("to_verse")).isdigit() else -1
                                pg = int(sd["page_number"]) if sd.get("page_number") is not None and str(sd.get("page_number")).isdigit() else -1
                                fp = (nid, sdate, att, normalize_ar(sd.get("surah") or ""), fv, tv, pg)

                                raw_uid = str(sd.get("sync_uuid") or "").strip()
                                det_uid = raw_uid if raw_uid else str(uuid.uuid5(ns_uuid, f"tibyan_sess|{fp}|{sd.get('id')}"))
                                if det_uid in existing_uuids or fp in existing_fps:
                                    stats["sessions_skipped"] += 1
                                    continue
                                existing_uuids.add(det_uid)
                                existing_fps.add(fp)

                                mapped_row = dict(sd)
                                mapped_row["student_id"] = nid
                                mapped_row["attendance_status"] = att
                                if "sheikh_id" in common_cols:
                                    mapped_row["sheikh_id"] = eff_sheikh_id
                                if "sync_uuid" in common_cols:
                                    mapped_row["sync_uuid"] = det_uid
                                if "khatmah_id" in common_cols:
                                    old_kid = sd.get("khatmah_id")
                                    mapped_row["khatmah_id"] = old_khatmah_to_new.get(int(old_kid)) if old_kid and str(old_kid).isdigit() else None
                                # تصفير المراجع المحلية لمنع أي كسر في المفاتيح الأجنبية
                                for local_ref in ("track_id", "appointment_id", "revisit_resolved_by_session_id"):
                                    if local_ref in common_cols:
                                        mapped_row[local_ref] = None

                                rows_to_insert.append(tuple(mapped_row.get(col) for col in common_cols))

                            if rows_to_insert:
                                cols_sql = ", ".join(f"[{c}]" for c in common_cols)
                                vals_ph = ", ".join("?" for _ in common_cols)
                                c_dst.execute("PRAGMA foreign_keys = ON;")
                                c_dst.execute("BEGIN IMMEDIATE")
                                try:
                                    c_dst.executemany(
                                        f"INSERT OR IGNORE INTO sessions ({cols_sql}) VALUES ({vals_ph})",
                                        rows_to_insert,
                                    )
                                    fk_errs = c_dst.execute("PRAGMA foreign_key_check(sessions);").fetchall()
                                    if fk_errs:
                                        raise RuntimeError(f"فشل فحص المفاتيح الأجنبية للجلسات: {fk_errs[:3]}")
                                    c_dst.execute("COMMIT")
                                    stats["sessions_created"] += len(rows_to_insert)
                                except Exception:
                                    try:
                                        c_dst.execute("ROLLBACK")
                                    except Exception:
                                        pass
                                    raise
                        finally:
                            c_dst.close()

                    # 5. المواعيد (reading_appointments)
                    if sec_flags["appointments"] and "reading_appointments" in tbls and old_to_new:
                        c_ap = get_connection()
                        try:
                            target_sids = list(set(old_to_new.values()))
                            ph_ap = ",".join("?" for _ in target_sids)
                            existing_aps = {
                                (int(r[0]), str(r[1] or "").strip()[:10], str(r[2] or "").strip())
                                for r in c_ap.execute(
                                    f"SELECT student_id, appointment_date, start_time FROM reading_appointments WHERE student_id IN ({ph_ap})",
                                    target_sids,
                                ).fetchall()
                            }
                            ap_rows: List[Tuple[Any, ...]] = []
                            src_sids_list = list(old_to_new.keys())
                            src_ph = ",".join("?" for _ in src_sids_list)
                            for ar in c_in.execute(
                                f"SELECT * FROM reading_appointments WHERE student_id IN ({src_ph}) ORDER BY id ASC",
                                src_sids_list,
                            ).fetchall():
                                ad = dict(ar)
                                nid = old_to_new.get(int(ad.get("student_id") or 0))
                                if not nid:
                                    continue
                                adate = str(ad.get("appointment_date") or "").strip()[:10]
                                stime = str(ad.get("start_time") or "00:00").strip()
                                if not adate:
                                    continue
                                ap_key = (nid, adate, stime)
                                if ap_key in existing_aps:
                                    stats["appointments_skipped"] += 1
                                    continue
                                existing_aps.add(ap_key)
                                ap_rows.append((
                                    nid,
                                    eff_sheikh_id,
                                    adate,
                                    stime,
                                    ad.get("end_time"),
                                    ad.get("qari") or "عاصم الكوفي",
                                    ad.get("rawi") or "حفص",
                                    ad.get("tareeq") or "طريق الشاطبية",
                                    ad.get("path_display") or "",
                                    ad.get("status") or "scheduled",
                                    None,  # session_id مصفّر لمنع تعارض FK
                                    ad.get("notes") or "",
                                ))
                            if ap_rows:
                                c_ap.executemany(
                                    """
                                    INSERT INTO reading_appointments
                                    (student_id, sheikh_id, appointment_date, start_time, end_time, qari, rawi, tareeq, path_display, status, session_id, notes)
                                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                                    """,
                                    ap_rows,
                                )
                                c_ap.commit()
                                stats["appointments_created"] += len(ap_rows)
                        finally:
                            c_ap.close()

                    # إعادة الترقيم التسلسلي فقط عند إضافة طلاب أو ختمات أو إجازات جديدة
                    if stats["students_created"] > 0 or stats["khatmahs_created"] > 0 or stats["ijazahs_created"] > 0:
                        try:
                            db.resequence_all_students_by_enrollment(sheikh_id=eff_sheikh_id)
                        except Exception:
                            pass
                finally:
                    c_in.close()

        # فحص السلامة البعدي الإلزامي + التحقق الفعلي من ظهور الطلاب تحت المقرئ المفعّل
        c_chk = get_connection()
        try:
            ic = c_chk.execute("PRAGMA quick_check;").fetchone()[0]
            if ic != "ok":
                raise RuntimeError(f"فحص السلامة البعدي لم يمر: {ic}")
            if eff_sheikh_id:
                stats["verified_visible_students"] = c_chk.execute(
                    "SELECT COUNT(*) FROM students WHERE assigned_sheikh_id = ? AND COALESCE(is_deleted, 0) = 0",
                    (int(eff_sheikh_id),),
                ).fetchone()[0]
        finally:
            c_chk.close()

        return stats
    finally:
        set_current_sheikh_id(prev_sh)
        with _SESSIONS_LOCK:
            removed = _IMPORT_SESSIONS.pop(session_token, None)
            if removed and removed.get("temp_db_path") and os.path.exists(removed["temp_db_path"]):
                try:
                    os.remove(removed["temp_db_path"])
                except Exception:
                    pass
