# -*- coding: utf-8 -*-
"""
محرك الاستيراد الاستدلالي متعدد الأنماط (Adaptive Multi-Archetype Logbook Importer)
يعمل 100% محلياً (Offline):
- يشخّص بصمة كل ورقة على حدة (Sheet-Level Archetype Scoring)
- يدعم .xlsx و .xlsm (مع تعطيل الماكرو كلياً keep_vba=False)
- يستخرج أحداث الختمات والإجازات من عمود الملاحظات العربية الحرة عبر تجزئة العبارات + حارس النفي (Fail-Closed) + درجة الثقة
- يمنع تكرار الجلسات والختمات والإجازات عند إعادة الاستيراد ببصمة حتمية (sync_uuid = imp_<hash>)
"""

import datetime
import hashlib
import io
import re
import uuid
from typing import Any, Dict, List, Optional, Tuple

import openpyxl

import database as db
import encryption_utils as enc
from repositories.core import get_connection

EMPTY_STREAK_CUTOFF = 120
MAX_SESSIONS_PER_SHEET = 6000

_RE_DIAC = re.compile(r"[\u064B-\u065F\u0670\u0640]")
_AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")

# كلمات مفتاحية للتحقق من هوية أوراق المساعدة أو القراءة
_META_NAME_KEYS = ("الاسم", "اسم الطالب", "اسم الطالبه", "اسم الطالبة", "اسم القارئ", "المجاز", "student", "name")
_META_RIWAYAH_KEYS = ("الرواية", "رواية", "قراءة/رواية", "قراءه/روايه", "القراءة", "المسار", "riwayah")
_META_START_KEYS = ("بداية الختمة", "بدايه الختمه", "تاريخ البدء", "تاريخ البداية", "start_date")
_META_END_KEYS = ("نهاية الختمة", "نهايه الختمه", "تاريخ الختم", "تاريخ الانتهاء", "end_date")

_SESS_DATE_KEYS = ("تاريخ القراءة", "التاريخ", "تاريخ الجلسة", "date")
_SESS_SURAH_KEYS = ("السورة", "سورة", "surah")
_SESS_AYAH_KEYS = ("الآية", "الاية", "آية", "اية", "من آية", "ayah", "verse")
_SESS_PAGE_KEYS = ("الصفحة", "صفحة", "page")
_SESS_TEXT_KEYS = ("نص الآية", "نص الاية", "الآية الكريمة", "ayah_text")
_SESS_NOTES_KEYS = ("الملاحظات", "ملاحظات", "التوصيات", "notes")
_SESS_ERRORS_KEYS = ("أبرز الاخطاء", "ابرز الاخطاء", "الأخطاء", "الاخطاء", "التجويد", "errors")
_SESS_RIWAYAH_KEYS = ("قراءة / رواية", "الرواية", "قراءة/رواية", "riwayah")
_SESS_ERR_HARAKAT_KEYS = ("الحركات", "عدد الاخطاء في الحركات")
_SESS_ERR_LETTERS_KEYS = ("الاحرف", "الأحرف", "الكلمات", "عدد الاخطاء في الاحرف")

# أسماء أوراق مساعدة شائعة (مع التحقق البنيوي أيضاً وليس الاسم وحده)
_AUX_SHEET_NAMES = {"data", "lookup", "lists", "config", "settings", "ref", "quran", "surahs", "sheet", "البيانات", "مساعد"}

# كلمات النفي والاستدراك (Fail-Closed Negation Guard)
_NEGATION_WORDS = (
    "لم ", "لا ", "لن ", "ما ", "ليس", "غير ", "بدون", "دون ", "رفض",
    "تاجيل", "مؤجل", "مؤجله", "اجل", "يحتاج", "من غير اتمام", "عدم ",
    "لما ", "قبل ان",
)

_TENTATIVE_WORDS = (
    "ان شاء الله", "قريبا", "مرشح", "سيجاز", "سوف يجاز", "منتظر", "باذن الله سي",
)

# معجم الروايات والقراءات لاكتشافها داخل النص العربي الحر
_FREE_TEXT_QIRAAT_PATTERNS = [
    ("جمع القراءات العشر الكبرى", "جمع العشر الكبرى|العشر الكبري|العشرة الكبري|طيبة النشر|طيبه النشر"),
    ("جمع القراءات العشر الصغرى", "جمع العشر|العشر الصغري|العشرة الصغري|جمع القراءات العشر"),
    ("جمع القراءات السبع", "جمع السبع|القراءات السبع|السبع من الشاطبيه|الشاطبيه والدره"),
    ("قالون عن نافع", "قالون"),
    ("ورش عن نافع من طريق الأصبهاني", "الاصبهاني|الأصبهاني"),
    ("ورش عن نافع من طريق الأزرق", "الازرق|الأزرق"),
    ("ورش عن نافع", "ورش"),
    ("قراءة ابن كثير المكي", "ابن كثير|كثير"),
    ("رواية البزي عن ابن كثير", "البزي"),
    ("رواية قنبل عن ابن كثير", "قنبل"),
    ("قراءة أبي عمرو البصري", "ابو عمرو|أبو عمرو|ابي عمرو|أبي عمرو|ابوعمرو"),
    ("رواية الدوري عن أبي عمرو", "الدوري عن ابي عمرو|دوري ابي عمرو"),
    ("رواية السوسي عن أبي عمرو", "السوسي"),
    ("قراءة ابن عامر الشامي", "ابن عامر"),
    ("رواية هشام عن ابن عامر", "هشام"),
    ("رواية ابن ذكوان عن ابن عامر", "ابن ذكوان|ذكوان"),
    ("رواية شعبة عن عاصم", "شعبه|شعبة"),
    ("رواية حفص عن عاصم", "حفص"),
    ("قراءة عاصم الكوفي", "عاصم"),
    ("قراءة حمزة الكوفي", "حمزه|حمزة"),
    ("رواية خلف عن حمزة", "خلف عن حمزه"),
    ("رواية خلاد عن حمزة", "خلاد"),
    ("قراءة الكسائي الكوفي", "الكسائي"),
    ("رواية أبي الحارث عن الكسائي", "ابي الحارث|أبو الحارث"),
    ("قراءة أبي جعفر المدني", "ابو جعفر|أبو جعفر|ابي جعفر|أبي جعفر"),
    ("قراءة يعقوب الحضرمي", "يعقوب"),
    ("قراءة خلف العاشر", "خلف العاشر"),
    ("قراءة نافع المدني", "نافع"),
]

def _norm(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).strip().translate(_AR_DIGITS)
    s = _RE_DIAC.sub("", s)
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
    s = s.replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()

def _clean_text(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).strip()
    if s in ("؟؟؟", "???", "-", "—", "None", "null"):
        return ""
    return re.sub(r"\s+", " ", s)

def _norm_key_match(cell_norm: str, keys: Tuple[str, ...]) -> bool:
    if not cell_norm:
        return False
    for k in keys:
        kn = _norm(k)
        if cell_norm == kn or (len(kn) >= 4 and kn in cell_norm):
            return True
    return False

_IMAM_PATTERNS_ORDERED = [
    ("نافع المدني", r"(?:نافع|المدني)"),
    ("ابن كثير المكي", r"(?:ابن\s*كثير|المكي)"),
    ("أبو عمرو البصري", r"(?:اب[وي]\s*عمرو|البصري)"),
    ("ابن عامر الشامي", r"(?:ابن\s*عامر|الشامي)"),
    ("عاصم الكوفي", r"(?:عاصم)"),
    ("حمزة الكوفي", r"(?:حمز[هة])"),
    ("الكسائي الكوفي", r"(?:الكسائي|كسائي)"),
    ("أبو جعفر المدني", r"(?:اب[وي]\s*جعفر)"),
    ("يعقوب الحضرمي", r"(?:يعقوب|الحضرمي)"),
    ("خلف العاشر", r"(?:خلف\s*العاشر)"),
]

def _extract_imams_list(tn: str) -> List[str]:
    found: List[str] = []
    for name, pat in _IMAM_PATTERNS_ORDERED:
        if re.search(pat, tn):
            if name not in found:
                found.append(name)
    return found

def _detect_qiraat_in_text(text: str) -> str:
    tn = _norm(text)
    if not tn:
        return ""
    # 1. فحص «الجمع» وتعدّد الأئمة أولاً قبل أي قراءة مفردة
    imams = _extract_imams_list(tn)
    has_jam_kw = bool(re.search(r"(?:\bجمع\b|بجمع|الاربعه\s*الاوائل|الأربعة\s*الأوائل|القراءات\s*السبع|القراءات\s*العشر|العشر\s*الصغري|العشر\s*الكبري|السبع\s*من\s*الشاطبي)", tn))
    if has_jam_kw or len(imams) >= 2:
        if len(imams) >= 2:
            return f"جمع القراءات ({'، '.join(imams)})"
        if re.search(r"(?:الاربعه|الأربعة)", tn):
            return "جمع القراءات (نافع المدني، ابن كثير المكي، أبو عمرو البصري، ابن عامر الشامي)"
        if re.search(r"(?:العشر)", tn):
            return "جمع القراءات العشر"
        if re.search(r"(?:السبع)", tn):
            return "جمع القراءات السبع"
        return "جمع القراءات"
    for canonical, pat in _FREE_TEXT_QIRAAT_PATTERNS:
        if re.search(pat, tn):
            return canonical
    return ""

def _resolve_event_qiraat_fields(ev_riwayah: str, ev_evidence: str, fallback_st: Dict[str, Any]) -> Dict[str, str]:
    """استنتاج القارئ والراوي ونوع القراءة بدقة لكل ختمة مستقلة دون نسخ قارئ الترويسة خطأً"""
    from repositories.import_engine import classify_qiraat
    combined = f"{ev_riwayah or ''} {ev_evidence or ''}".strip()
    tn = _norm(combined)
    imams = _extract_imams_list(tn)
    has_jam = bool(
        re.search(r"(?:\bجمع\b|بجمع|الاربعه\s*الاوائل|الأربعة\s*الأوائل|القراءات\s*السبع|القراءات\s*العشر)", tn)
        or len(imams) >= 2
    )
    if has_jam:
        if not imams and re.search(r"(?:الاربعه|الأربعة)", tn):
            imams = ["نافع المدني", "ابن كثير المكي", "أبو عمرو البصري", "ابن عامر الشامي"]
        qari_str = "، ".join(imams) if imams else "جمع القراءات"
        return {
            "qiraat_type": "جمع بالقراءات",
            "qari": qari_str,
            "rawi": "براوييه لجميع القراء المختارين (جمع قراءات)",
            "tareeq": "من طريق الشاطبية والدرة" if len(imams) > 7 else "من طريق الشاطبية",
        }
    q_info = classify_qiraat("", ev_riwayah or fallback_st.get("target_qiraat") or "", "")
    return {
        "qiraat_type": q_info.get("qiraat_type") or fallback_st.get("qiraat_type") or "رواية مفردة",
        "qari": q_info.get("qari") or fallback_st.get("qari") or "",
        "rawi": ev_riwayah or q_info.get("rawi") or fallback_st.get("rawi") or "",
        "tareeq": q_info.get("tareeq") or fallback_st.get("tareeq") or "من طريق الشاطبية",
    }

def _parse_any_date(val: Any, parse_smart_date_fn) -> Optional[str]:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s in ("؟؟؟", "???", "-"):
        return None
    d, _ = parse_smart_date_fn(val)
    return d

def _extract_iso_date_from_text(text: str, parse_smart_date_fn) -> Optional[str]:
    if not text:
        return None
    t = str(text).translate(_AR_DIGITS)
    m = re.search(r"\b(20\d{2}|19\d{2}|14\d{2})[-/\.](\d{1,2})[-/\.](\d{1,2})\b", t)
    if m:
        d, _ = parse_smart_date_fn(m.group(0))
        return d
    m2 = re.search(r"\b(\d{1,2})[-/\.](\d{1,2})[-/\.]?(20\d{2}|19\d{2}|14\d{2})\b", t)
    if m2:
        d, _ = parse_smart_date_fn(m2.group(0))
        return d
    return None

def _has_negation_near(clause_norm: str, kw_pos: int) -> bool:
    window_start = max(0, kw_pos - 32)
    before = clause_norm[window_start:kw_pos]
    for nw in _NEGATION_WORDS:
        if nw in before:
            return True
    # أيضاً نفحص «لم يجز / لم أجزه / لكن لم» بعد الفعل بقليل في نفس الشظية القصيرة
    after = clause_norm[kw_pos:min(len(clause_norm), kw_pos + 24)]
    if re.search(r"\b(بدون اجاز|غير مجاز|لم اجز|لم يجاز|لم تتم)\b", after):
        return True
    return False

def _has_tentative(clause_norm: str) -> bool:
    return any(tw in clause_norm for tw in _TENTATIVE_WORDS)

def _split_arabic_clauses(raw_note: str) -> List[str]:
    """تجزئة الملاحظة العربية المركّبة إلى شظايا حدثية مستقلة لمنع تسرّب النفي بين جملتين"""
    if not raw_note:
        return []
    text = re.sub(r"[\r\n;،؛]+", " | ", str(raw_note))
    # فصل عند العطف على فعل حدث جديد («وبدأ»، «وبداية»، «وانتهى»، «ونهاية»، «وأجزته»، «لكن»، «أجزت»)
    text = re.sub(
        r"\s+(?=و\s*(?:بدا|بدأ|بداية|بدايه|نهاية|نهايه|انته|اجزت|أجزت|أجيز|اجيز|ختم|كان الفراغ)|لكن\b|ثم\s+|(?:أجزت|اجزت)\b)",
        " | ",
        text,
    )
    parts = [p.strip(" -–—•:") for p in text.split("|")]
    return [p for p in parts if len(p) >= 3]

def extract_events_from_note(
    raw_note: str,
    row_date: Optional[str],
    default_riwayah: str,
    surah: str,
    parse_smart_date_fn,
    classify_qiraat_fn,
) -> List[Dict[str, Any]]:
    """
    استخراج الأحداث الزمنية من عمود الملاحظات العربية الحرة بدقة:
    - khatmah_completed (ختم / نهاية ختمة / الفراغ من ختمة)
    - ijazah_granted (أجزته / أُجيز / منح إجازة) — محمية بحارس نفي صارم (Fail-Closed)
    - ijazah_withheld (لم أجزه / بدون إجازة) — تتحول إلى تحذير وختمة بدون إجازة
    - khatmah_started (بدأ ختمة / بداية ختمة / بداية جمع)
    """
    if not raw_note or len(str(raw_note).strip()) < 3:
        return []

    events: List[Dict[str, Any]] = []
    clauses = _split_arabic_clauses(raw_note)

    for clause in clauses:
        cn = _norm(clause)
        if not cn:
            continue

        # تجاهل العطلات الدورية التي تحمل كلمة «إجازة» (مثل إجازة رمضان / العيد / الصيف)
        if re.search(r"اجازه\s+(?:رمضان|العيد|عيد|صيفيه|صيف|الحج|اسبوعيه|رسميه|المقراه|الشيخ|الدراسه|مدرسيه)", cn):
            continue

        # تجاهل الملاحظات التجويدية العادية التي لا تدل على حدث ختمة أو إجازة
        has_khatm_kw = bool(re.search(r"(ختم|الفراغ|اتم الختم|انهي ختم|انتهت الختم|انتهي من)", cn))
        has_ijazah_kw = bool(re.search(r"(اجزت|اجيز|اجازه|مجاز)", cn))
        has_start_kw = bool(re.search(r"(بدايه|بدا ختم|بدا جمع|بدأ ختم|شرع في|ابتدا)", cn))
        if not (has_khatm_kw or has_ijazah_kw or has_start_kw):
            continue

        explicit_date = _extract_iso_date_from_text(clause, parse_smart_date_fn)
        ev_date = explicit_date or row_date or ""
        date_inferred = bool(not explicit_date and row_date)

        detected_q = _detect_qiraat_in_text(clause) or default_riwayah or ""
        q_info = classify_qiraat_fn("", detected_q, "") if detected_q else None

        is_tentative = _has_tentative(cn)

        # 1. فحص حدث الإجازة (Fail-Closed)
        m_ij = re.search(r"(اجزت|اجيز|اجازه|مجاز)", cn)
        if m_ij:
            negated = _has_negation_near(cn, m_ij.start())
            if negated:
                events.append({
                    "event_id": uuid.uuid4().hex[:10],
                    "type": "ijazah_withheld",
                    "label": "ختمة بدون إجازة (نُفيت الإجازة في النص)",
                    "date": ev_date,
                    "date_inferred": date_inferred,
                    "riwayah": detected_q,
                    "qiraat_type": q_info["qiraat_type"] if q_info else "",
                    "surah": surah,
                    "evidence": clause[:140],
                    "confidence": "blocked",
                    "selected": False,
                    "reason": "رُصدت أداة نفي مثل (لم / غير / بدون) — تم حجب استيرادها كإجازة لحماية الدقة العلمية.",
                })
            else:
                conf = "high" if (explicit_date and detected_q and not is_tentative) else "review"
                events.append({
                    "event_id": uuid.uuid4().hex[:10],
                    "type": "ijazah_granted",
                    "label": "منح إجازة بالسند",
                    "date": ev_date,
                    "date_inferred": date_inferred,
                    "riwayah": detected_q,
                    "qiraat_type": q_info["qiraat_type"] if q_info else "",
                    "surah": surah,
                    "evidence": clause[:140],
                    "confidence": conf,
                    "selected": (conf == "high"),
                    "reason": "صيغة إجازة صريحة مع تاريخ" if conf == "high" else ("صيغة إجازة مع استعارة التاريخ من الصف أو احتمال — يُرجى المراجعة" if not is_tentative else "صيغة مستقبلية/تأجيل — يُرجى المراجعة"),
                })

        # 2. فحص حدث إتمام / نهاية ختمة
        m_end = re.search(r"(نهايه ختم|الفراغ من ختم|انتهت الختم|انهي ختم|اليوم ختم|ختم بفضل|ختم ولم|ختم )", cn)
        if not m_end and has_khatm_kw and not has_start_kw and re.search(r"\bختم\b", cn):
            m_end = re.search(r"\bختم\b", cn)
        if m_end:
            incomplete = ("غير اتمام" in cn or "دون اتمام" in cn)
            neg_ij_in_same = bool(m_ij and _has_negation_near(cn, m_ij.start())) or bool(
                re.search(r"(لم اجز|لم يجاز|بدون اجاز|غير مجاز)", _norm(raw_note))
            )
            with_ij = bool(m_ij and not _has_negation_near(cn, m_ij.start()))
            conf = "high" if (ev_date and detected_q and not is_tentative and not incomplete) else "review"
            events.append({
                "event_id": uuid.uuid4().hex[:10],
                "type": "khatmah_completed",
                "label": "إتمام ختمة بإجازة" if with_ij else ("إيقاف ختمة قبل الإتمام" if incomplete else "إتمام ختمة بدون إجازة"),
                "date": ev_date,
                "date_inferred": date_inferred,
                "riwayah": detected_q,
                "qiraat_type": q_info["qiraat_type"] if q_info else "",
                "surah": surah,
                "with_ijazah": with_ij and not neg_ij_in_same,
                "evidence": clause[:140],
                "confidence": conf,
                "selected": (conf == "high"),
                "reason": "ختمة مكتملة مع تاريخ واضح" if conf == "high" else "تحتاج مراجعة التاريخ أو الرواية قبل الاعتماد",
            })

        # 3. فحص حدث بداية ختمة جديدة أو جمع
        m_st = re.search(r"(بدايه ختم|بدا ختم|بدايه جمع|بدا جمع|شرع في ختم|ابتدا ختم)", cn)
        if m_st:
            conf = "high" if (ev_date and detected_q and not is_tentative) else "review"
            events.append({
                "event_id": uuid.uuid4().hex[:10],
                "type": "khatmah_started",
                "label": "بداية ختمة جديدة",
                "date": ev_date,
                "date_inferred": date_inferred,
                "riwayah": detected_q,
                "qiraat_type": q_info["qiraat_type"] if q_info else "",
                "surah": surah,
                "evidence": clause[:140],
                "confidence": conf,
                "selected": (conf == "high"),
                "reason": "بداية مسار/ختمة واضحة" if conf == "high" else "تاريخ مستعار من الصف أو رواية غير محددة",
            })

    return events

def _detect_session_header_row(sample_rows: List[Tuple[Any, ...]]) -> Tuple[Optional[int], Dict[str, int]]:
    """البحث عن صف ترويسة جدول الجلسات داخل أول 12 صفاً (يدعم اختلاف القوالب داخل الملف نفسه)"""
    best_row_idx = None
    best_cols: Dict[str, int] = {}
    best_score = 0

    for r_idx, row in enumerate(sample_rows[:12]):
        cols: Dict[str, int] = {}
        score = 0
        for c_idx, cell in enumerate(row[:16]):
            cn = _norm(cell)
            if not cn:
                continue
            if "date" not in cols and _norm_key_match(cn, _SESS_DATE_KEYS):
                cols["date"] = c_idx
                score += 3
            elif "surah" not in cols and _norm_key_match(cn, _SESS_SURAH_KEYS):
                cols["surah"] = c_idx
                score += 3
            elif "ayah" not in cols and _norm_key_match(cn, _SESS_AYAH_KEYS):
                cols["ayah"] = c_idx
                score += 2
            elif "page" not in cols and _norm_key_match(cn, _SESS_PAGE_KEYS):
                cols["page"] = c_idx
                score += 1
            elif "ayah_text" not in cols and _norm_key_match(cn, _SESS_TEXT_KEYS):
                cols["ayah_text"] = c_idx
                score += 1
            elif "notes" not in cols and _norm_key_match(cn, _SESS_NOTES_KEYS):
                cols["notes"] = c_idx
                score += 2
            elif "errors" not in cols and _norm_key_match(cn, _SESS_ERRORS_KEYS):
                cols["errors"] = c_idx
                score += 1
            elif "riwayah_col" not in cols and _norm_key_match(cn, _SESS_RIWAYAH_KEYS):
                cols["riwayah_col"] = c_idx
                score += 1
            elif "err_harakat" not in cols and _norm_key_match(cn, _SESS_ERR_HARAKAT_KEYS):
                cols["err_harakat"] = c_idx
            elif "err_letters" not in cols and _norm_key_match(cn, _SESS_ERR_LETTERS_KEYS):
                cols["err_letters"] = c_idx
            elif "student" not in cols and _norm_key_match(cn, ("اسم الطالب", "الطالب", "student")):
                cols["student"] = c_idx
                score += 2

        if score > best_score and "surah" in cols and ("date" in cols or "ayah" in cols):
            best_score = score
            best_row_idx = r_idx
            best_cols = cols

    return best_row_idx, best_cols

def _extract_meta_from_top_rows(
    top_rows: List[Tuple[Any, ...]],
    parse_smart_date_fn,
) -> Dict[str, Any]:
    """استخراج الاسم والرواية وتواريخ البداية/النهاية من صفوف الترويسة بأي ترتيب"""
    meta = {
        "name": "",
        "riwayah": "",
        "country": "",
        "start_date": "",
        "end_date": "",
        "inline_khatmahs": [],
    }
    for row in top_rows:
        row_len = min(len(row), 14)
        for c_idx in range(row_len):
            label = _norm(row[c_idx])
            if not label:
                continue
            next_val = row[c_idx + 1] if (c_idx + 1 < row_len) else None
            next_txt = _clean_text(next_val)

            if not meta["name"] and _norm_key_match(label, _META_NAME_KEYS) and next_txt:
                meta["name"] = next_txt
            elif not meta["riwayah"] and _norm_key_match(label, _META_RIWAYAH_KEYS) and next_txt:
                meta["riwayah"] = next_txt
            elif not meta["country"] and label in ("البلد", "الدوله", "بلد الاقامه") and next_txt:
                meta["country"] = next_txt
            elif _norm_key_match(label, _META_START_KEYS):
                d = _parse_any_date(next_val, parse_smart_date_fn)
                if not d and c_idx > 0:
                    d = _parse_any_date(row[c_idx - 1], parse_smart_date_fn)
                if d:
                    if not meta["start_date"]:
                        meta["start_date"] = d
                    q_in_lbl = _detect_qiraat_in_text(str(row[c_idx]))
                    if q_in_lbl:
                        meta["inline_khatmahs"].append({"kind": "start", "riwayah": q_in_lbl, "date": d, "evidence": f"{row[c_idx]}: {d}"})
            elif _norm_key_match(label, _META_END_KEYS):
                d = _parse_any_date(next_val, parse_smart_date_fn)
                if not d and c_idx > 0:
                    d = _parse_any_date(row[c_idx - 1], parse_smart_date_fn)
                if d:
                    if not meta["end_date"]:
                        meta["end_date"] = d
                    q_in_lbl = _detect_qiraat_in_text(str(row[c_idx]))
                    if q_in_lbl:
                        meta["inline_khatmahs"].append({"kind": "end", "riwayah": q_in_lbl, "date": d, "evidence": f"{row[c_idx]}: {d}"})

    # إضافة تواريخ بداية/نهاية الختمة الصريحة من الترويسة العلوية بالاستعانة برواية الصف الثاني إن لم تكن مسجلة مع الرواية في نفس الخلية
    fallback_riw = meta["riwayah"] or ""
    if meta["start_date"] and not any(ik["kind"] == "start" and ik["date"] == meta["start_date"] for ik in meta["inline_khatmahs"]):
        meta["inline_khatmahs"].append({
            "kind": "start",
            "riwayah": fallback_riw or "حفص عن عاصم",
            "date": meta["start_date"],
            "evidence": f"بداية الختمة (الترويسة): {meta['start_date']}" + (f" — {fallback_riw}" if fallback_riw else ""),
        })
    if meta["end_date"] and not any(ik["kind"] == "end" and ik["date"] == meta["end_date"] for ik in meta["inline_khatmahs"]):
        meta["inline_khatmahs"].append({
            "kind": "end",
            "riwayah": fallback_riw or "حفص عن عاصم",
            "date": meta["end_date"],
            "evidence": f"نهاية الختمة (الترويسة): {meta['end_date']}" + (f" — {fallback_riw}" if fallback_riw else ""),
        })
    return meta

def is_multi_sheet_logbook_workbook(wb: openpyxl.Workbook) -> bool:
    """كشف تلقائي سريع: هل المصنّف عبارة عن دفتر إقراء متعدد الأوراق (ورقة لكل طالب)؟"""
    visible_sheets = [s for s in wb.sheetnames if _norm(s) not in _AUX_SHEET_NAMES and not s.startswith("_")]
    if len(visible_sheets) < 2:
        return False

    logbook_hits = 0
    for sname in visible_sheets[:6]:
        ws = wb[sname]
        sample = []
        for i, r in enumerate(ws.iter_rows(values_only=True)):
            sample.append(r[:14])
            if i >= 10:
                break
        if len(sample) < 3:
            continue
        meta = _extract_meta_from_top_rows(sample[:4], lambda v: (None, None))
        hdr_idx, cols = _detect_session_header_row(sample)
        if meta["name"] and (hdr_idx is not None or meta["riwayah"]):
            logbook_hits += 1
        elif hdr_idx is not None and "date" in cols and "surah" in cols:
            logbook_hits += 1
        if logbook_hits >= 2:
            return True
    return False

def _session_fingerprint(student_name_norm: str, s_date: str, surah: str, ayah: str, sheet_name: str, row_num: int) -> str:
    base = f"{student_name_norm}|{s_date}|{_norm(surah)}|{ayah}|{sheet_name}|{row_num}"
    return "imp_" + hashlib.sha256(base.encode("utf-8")).hexdigest()[:20]

def preview_multi_sheet_workbook(
    filename: str,
    file_bytes: bytes,
    target_sheikh_id: Optional[int],
    parse_smart_date_fn,
    classify_qiraat_fn,
    build_lookup_fn,
) -> Dict[str, Any]:
    """تحليل ومعاينة جافة كاملة لمصنّف دفتر إقراء متعدد الأوراق (.xlsx / .xlsm) دون تعديل القاعدة"""
    file_sha = hashlib.sha256(file_bytes).hexdigest()[:16]
    lookup = build_lookup_fn(target_sheikh_id)

    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True, keep_vba=False)
    try:
        students_draft: List[Dict[str, Any]] = []
        skipped_sheets: List[Dict[str, str]] = []
        name_occurrences: Dict[str, List[str]] = {}
        total_sessions = 0
        total_sessions_important = 0
        total_sessions_routine = 0
        total_events_high = 0
        total_events_review = 0
        total_events_blocked = 0

        for sname in wb.sheetnames:
            sn_norm = _norm(sname)
            if sn_norm in _AUX_SHEET_NAMES or sname.startswith("_"):
                skipped_sheets.append({"sheet": sname, "reason": "ورقة مرجعية/مساعدة (Lookup Data)"})
                continue

            ws = wb[sname]
            if getattr(ws, "sheet_state", "visible") == "hidden":
                skipped_sheets.append({"sheet": sname, "reason": "ورقة مخفية"})
                continue

            # قراءة أول 12 صفاً لتشخيص البصمة البنيوية للورقة
            rows_iter = ws.iter_rows(values_only=True)
            head_rows: List[Tuple[Any, ...]] = []
            for _ in range(12):
                try:
                    head_rows.append(next(rows_iter))
                except StopIteration:
                    break

            if not head_rows:
                skipped_sheets.append({"sheet": sname, "reason": "ورقة فارغة تماماً"})
                continue

            hdr_idx, cols = _detect_session_header_row(head_rows)
            meta_rows = head_rows[:hdr_idx] if (hdr_idx is not None and hdr_idx > 0) else head_rows[:4]
            meta = _extract_meta_from_top_rows(meta_rows, parse_smart_date_fn)

            student_name = meta["name"] or sname.replace("_", " ").strip()
            riwayah_raw = meta["riwayah"] or "حفص عن عاصم"
            q_info = classify_qiraat_fn("", riwayah_raw, "")

            # تجميع صفوف البيانات بعد الترويسة (مع قاطع الصفوف الفارغة المتتالية)
            data_start_rows = head_rows[hdr_idx + 1:] if hdr_idx is not None else []
            sessions_list: List[Dict[str, Any]] = []
            events_list: List[Dict[str, Any]] = []

            # إضافة تواريخ الترويسة العلوية إن وُجدت (مثل بداية/نهاية ختمة قالون في صف 3)
            for ik in meta["inline_khatmahs"]:
                events_list.append({
                    "event_id": uuid.uuid4().hex[:10],
                    "type": "khatmah_started" if ik["kind"] == "start" else "khatmah_completed",
                    "label": "بداية ختمة (من الترويسة)" if ik["kind"] == "start" else "نهاية ختمة (من الترويسة)",
                    "date": ik["date"],
                    "date_inferred": False,
                    "riwayah": ik["riwayah"],
                    "qiraat_type": classify_qiraat_fn("", ik["riwayah"], "")["qiraat_type"],
                    "surah": "",
                    "with_ijazah": False,
                    "evidence": ik["evidence"],
                    "confidence": "high",
                    "selected": True,
                    "reason": "تاريخ صريح في ترويسة ملف الطالب",
                })

            active_cols: Dict[str, int] = dict(cols)
            active_riwayah_box = [riwayah_raw]
            _EVENT_QUICK_RE = re.compile(r"(ختم|الفراغ|اجزت|أجزت|أجيز|اجيز|إجاز|اجاز|مجاز|بداية|بدايه|بدأ|بدا\s+ختم|نهاية|نهايه)")

            def _process_data_row(row_num: int, r: Tuple[Any, ...]) -> bool:
                # التحقق هل الصف فارغ فعلياً في الأعمدة الأساسية
                if not r:
                    return False

                # 1. كشف وتحديث خريطة الأعمدة تلقائياً عند مصادفة ترويسة جدول مكررة وسط الورقة (مثل صف 189 في Mostafa_Bode)
                c0_norm = _norm(r[0]) if len(r) > 0 else ""
                if c0_norm in ("ايام الاسبوع", "اليوم") or any(_norm(x) in ("السوره", "الملاحظات") for x in r[:10]):
                    new_hdr, new_cols = _detect_session_header_row([r])
                    if new_hdr is not None and new_cols:
                        active_cols.update(new_cols)
                        return False

                # 2. كشف صفوف الترويسة الداخلية للختمات الجديدة وسط الورقة (الاسم / الرواية / بداية الختمة / نهاية الختمة)
                if _norm_key_match(c0_norm, _META_RIWAYAH_KEYS) and len(r) > 1:
                    new_riw = _clean_text(r[1])
                    if new_riw:
                        active_riwayah_box[0] = new_riw
                    return False
                if _norm_key_match(c0_norm, _META_NAME_KEYS):
                    return False
                if _norm_key_match(c0_norm, _META_START_KEYS) or _norm_key_match(c0_norm, _META_END_KEYS):
                    for cell_v in r[2:12]:
                        cell_txt = _clean_text(cell_v)
                        if cell_txt and _EVENT_QUICK_RE.search(cell_txt):
                            evs = extract_events_from_note(
                                cell_txt, None, active_riwayah_box[0], "", parse_smart_date_fn, classify_qiraat_fn
                            )
                            events_list.extend(evs)
                    return False

                d_val = r[active_cols["date"]] if ("date" in active_cols and active_cols["date"] < len(r)) else None
                su_val = r[active_cols["surah"]] if ("surah" in active_cols and active_cols["surah"] < len(r)) else None
                ay_val = r[active_cols["ayah"]] if ("ayah" in active_cols and active_cols["ayah"] < len(r)) else None
                pg_val = r[active_cols["page"]] if ("page" in active_cols and active_cols["page"] < len(r)) else None
                nt_val = r[active_cols["notes"]] if ("notes" in active_cols and active_cols["notes"] < len(r)) else None
                er_val = r[active_cols["errors"]] if ("errors" in active_cols and active_cols["errors"] < len(r)) else None
                at_val = r[active_cols["ayah_text"]] if ("ayah_text" in active_cols and active_cols["ayah_text"] < len(r)) else None

                su_txt = _clean_text(su_val)
                nt_txt = _clean_text(nt_val)
                er_txt = _clean_text(er_val)
                ay_txt = _clean_text(ay_val)
                at_txt = _clean_text(at_val)
                d_iso = _parse_any_date(d_val, parse_smart_date_fn)

                if not (su_txt or d_iso or ay_txt or nt_txt or er_txt):
                    return False

                # تجاهل صفوف الترويسة المكررة أو عناوين الشهور الفارغة
                if su_txt in ("السورة", "سورة") or nt_txt == "الملاحظات":
                    return False

                # استخراج أحداث الختمات والإجازات من الملاحظات والأعمدة النصية الاحتياطية (أبرز الأخطاء + نص الآية عند حملها لحدث صريح)
                candidate_notes: List[str] = []
                if nt_txt:
                    candidate_notes.append(nt_txt)
                if er_txt and er_txt != nt_txt and _EVENT_QUICK_RE.search(er_txt):
                    candidate_notes.append(er_txt)
                if at_txt and at_txt not in (nt_txt, er_txt) and _EVENT_QUICK_RE.search(at_txt):
                    candidate_notes.append(at_txt)
                # احتياطي: إذا كان عمود الملاحظات غير معرّف في الترويسة الأولى، افحص الأعمدة C6..C9 لأي نص ختمة/إجازة صريح
                if "notes" not in active_cols:
                    for extra_c in range(5, min(len(r), 10)):
                        if extra_c in active_cols.values():
                            continue
                        ex_txt = _clean_text(r[extra_c])
                        if ex_txt and ex_txt not in candidate_notes and _EVENT_QUICK_RE.search(ex_txt):
                            candidate_notes.append(ex_txt)

                row_events: List[Dict[str, Any]] = []
                for c_note in candidate_notes:
                    evs = extract_events_from_note(
                        c_note, d_iso, active_riwayah_box[0], su_txt, parse_smart_date_fn, classify_qiraat_fn
                    )
                    row_events.extend(evs)
                    events_list.extend(evs)

                if su_txt or d_iso:
                    err_parts = [p for p in (nt_txt, er_txt) if p]
                    notes_joined = " | ".join(err_parts).strip()
                    is_imp = bool(
                        row_events
                        or (notes_joined and notes_joined not in ("-", "—", ".", "لا يوجد", "لايوجد"))
                    )
                    sessions_list.append({
                        "session_date": d_iso or "",
                        "surah": su_txt,
                        "ayah": ay_txt,
                        "page": _clean_text(pg_val),
                        "ayah_text": at_txt,
                        "notes": notes_joined,
                        "is_important": is_imp,
                        "riwayah": _clean_text(r[active_cols["riwayah_col"]]) if ("riwayah_col" in active_cols and active_cols["riwayah_col"] < len(r)) else active_riwayah_box[0],
                        "fp": _session_fingerprint(_norm(student_name), d_iso or "", su_txt, ay_txt, sname, row_num),
                    })
                return True

            row_counter = (hdr_idx + 2) if hdr_idx is not None else 5
            empty_streak = 0
            for r in data_start_rows:
                if _process_data_row(row_counter, r):
                    empty_streak = 0
                else:
                    empty_streak += 1
                row_counter += 1

            for r in rows_iter:
                if len(sessions_list) >= MAX_SESSIONS_PER_SHEET:
                    break
                if _process_data_row(row_counter, r):
                    empty_streak = 0
                else:
                    empty_streak += 1
                    if empty_streak >= EMPTY_STREAK_CUTOFF:
                        break
                row_counter += 1

            # تخطي الأوراق الفارغة فعلياً (مثل Kamal (2): صفر جلسات وصفر أحداث من صفوف البيانات)
            has_body_events = any("(الترويسة)" not in (ev.get("evidence") or "") and "(من الترويسة)" not in (ev.get("label") or "") for ev in events_list)
            if not sessions_list and not has_body_events:
                skipped_sheets.append({"sheet": sname, "reason": "ورقة طالب فارغة (0 جلسات و0 أحداث)"})
                continue

            # إزالة التكرار الواضح بين أحداث الترويسة والملاحظات (نفس النوع ونفس التاريخ)
            dedup_events: List[Dict[str, Any]] = []
            seen_ev = set()
            for ev in events_list:
                k = (ev["type"], ev["date"], _norm(ev["riwayah"])[:12])
                if k in seen_ev and ev["date"]:
                    continue
                seen_ev.add(k)
                dedup_events.append(ev)

            # حساب ثقة الأحداث
            for ev in dedup_events:
                if ev["confidence"] == "high":
                    total_events_high += 1
                elif ev["confidence"] == "review":
                    total_events_review += 1
                else:
                    total_events_blocked += 1

            st_norm = _norm(student_name)
            name_occurrences.setdefault(st_norm, []).append(sname)
            matched = lookup["by_name"].get(st_norm)
            from repositories.import_engine import find_student_match_candidates
            candidates = find_student_match_candidates(student_name, "", lookup.get("all_list", []))
            imp_cnt = sum(1 for s in sessions_list if s.get("is_important"))
            rt_cnt = len(sessions_list) - imp_cnt
            total_sessions += len(sessions_list)
            total_sessions_important += imp_cnt
            total_sessions_routine += rt_cnt

            is_arch_match = bool(matched and matched.get("is_archived"))
            students_draft.append({
                "sheet_name": sname,
                "name": student_name,
                "name_norm": st_norm,
                "country": meta["country"],
                "riwayah_raw": riwayah_raw,
                "qari": q_info["qari"],
                "rawi": q_info["rawi"],
                "tareeq": q_info["tareeq"],
                "qiraat_type": q_info["qiraat_type"],
                "target_qiraat": q_info["target_qiraat"],
                "start_date": meta["start_date"],
                "end_date": meta["end_date"],
                "matched_student_id": None if is_arch_match else (matched["id"] if matched else None),
                "is_archived_match": is_arch_match,
                "suggested_action": "skip" if is_arch_match else (str(matched["id"]) if matched else "new"),
                "suggested_candidates": candidates,
                "sessions_count": len(sessions_list),
                "important_sessions_count": imp_cnt,
                "routine_sessions_count": rt_cnt,
                "events": dedup_events,
                "sessions": sessions_list,
                "is_multi_sheet_same_name": False,
            })

        # وسم الطلاب الذين يملكون أكثر من ورقة لنفس الاسم (مثل IbnAbbas_H و IbnAbbas_M)
        for st in students_draft:
            if len(name_occurrences.get(st["name_norm"], [])) > 1:
                st["is_multi_sheet_same_name"] = True

        # بناء نسخة عرض خفيفة بدون إرسال آلاف الجلسات للواجهة
        preview_students = [
            {k: v for k, v in st.items() if k != "sessions"}
            for st in students_draft
        ]

        return {
            "archetype": "PER_STUDENT_LOGBOOK",
            "archetype_label": "دفتر إقراء متعدد الأوراق (ورقة لكل طالب)",
            "file_sha": file_sha,
            "students_draft": students_draft,
            "preview_students": preview_students,
            "existing_students": [
                {"id": e["id"], "name": e["name"], "nickname": e.get("nickname") or "", "student_number": e.get("student_number") or "", "is_archived": bool(e.get("is_archived"))}
                for e in lookup.get("all_list", [])
            ],
            "skipped_sheets": skipped_sheets,
            "counts": {
                "total": len(students_draft),
                "ready": sum(1 for s in students_draft if not s["matched_student_id"]),
                "duplicate": sum(1 for s in students_draft if s["matched_student_id"]),
                "warning": total_events_review,
                "error": total_events_blocked,
                "sessions": total_sessions,
                "sessions_important": total_sessions_important,
                "sessions_routine": total_sessions_routine,
                "events_high": total_events_high,
                "events_review": total_events_review,
                "events_blocked": total_events_blocked,
                "skipped_sheets": len(skipped_sheets),
            },
        }
    finally:
        wb.close()

def commit_adaptive_workbook(
    sess: Dict[str, Any],
    eff_sheikh_id: Optional[int],
    duplicate_policy: str,
    include_sessions: bool,
    selected_event_ids: Optional[List[str]],
    build_lookup_fn,
    apply_student_merge_fn,
    khatmah_exists_fn,
    ijazah_exists_fn,
    student_resolution: Optional[Dict[str, Any]] = None,
    import_sections: Optional[Dict[str, bool]] = None,
    session_mode: Optional[str] = None,
) -> Dict[str, Any]:
    """تنفيذ ذري آمن لدفتر الإقراء متعدد الأوراق مع مقابلة الأسماء والاختيار الانتقائي ومنع التكرار"""
    eff_sess_mode = session_mode
    if eff_sess_mode not in ("important_only", "all", "none"):
        want_sess = bool(include_sessions) if import_sections is None else bool(import_sections.get("sessions", include_sessions))
        eff_sess_mode = "all" if want_sess else "none"
    sec = {
        "profile": True if import_sections is None else bool(import_sections.get("profile", True)),
        "khatmahs": True if import_sections is None else bool(import_sections.get("khatmahs", True)),
        "ijazahs": True if import_sections is None else bool(import_sections.get("ijazahs", True)),
        "sessions": eff_sess_mode != "none",
    }
    res_map = student_resolution or {}
    stats = {
        "students_created": 0,
        "students_updated": 0,
        "students_skipped": 0,
        "khatmahs_created": 0,
        "khatmahs_skipped": 0,
        "ijazahs_created": 0,
        "ijazahs_skipped": 0,
        "sessions_created": 0,
        "sessions_skipped": 0,
        "protected_newer": 0,
        "errors_skipped": 0,
    }

    sel_set = set(selected_event_ids) if selected_event_ids is not None else None
    lookup = build_lookup_fn(eff_sheikh_id)

    # جلب بصمات الجلسات المستوردة مسبقاً دفعة واحدة لسرعة فائقة ومنع التكرار
    existing_fps = set()
    if sec["sessions"]:
        conn_fp = get_connection()
        try:
            for r in conn_fp.execute("SELECT sync_uuid FROM sessions WHERE sync_uuid LIKE 'imp_%'").fetchall():
                if r[0]:
                    existing_fps.add(r[0])
        finally:
            conn_fp.close()

    for st in sess.get("students_draft", []):
        st_norm = st["name_norm"]
        sh_key = st["sheet_name"]
        decision = res_map.get(sh_key)

        if decision == "skip":
            stats["students_skipped"] += 1
            continue
        elif decision == "new":
            stu_id = None
        elif decision is not None and str(decision).isdigit():
            stu_id = int(decision)
            # إذا كان الطالب المختار صراحةً مطويّ القيد نعيد قيده
            c_chk_a = get_connection()
            try:
                c_chk_a.execute(
                    "UPDATE students SET is_deleted = 0, restored_at = CURRENT_TIMESTAMP, deletion_reason = NULL WHERE id = ? AND COALESCE(is_deleted, 0) = 1",
                    (stu_id,),
                )
                c_chk_a.commit()
            finally:
                c_chk_a.close()
        else:
            matched = lookup["by_name"].get(st_norm)
            if matched and matched.get("is_archived"):
                stats["students_skipped"] += 1
                continue
            stu_id = matched["id"] if matched else st.get("matched_student_id")

        is_existing_student = bool(stu_id)
        if stu_id:
            if duplicate_policy == "skip" and not (decision is not None and str(decision).isdigit()):
                stats["students_skipped"] += 1
            elif sec["profile"]:
                changed, protected = apply_student_merge_fn(stu_id, {
                    "country": st.get("country") or "",
                    "target_qiraat": st.get("target_qiraat") or "",
                    "enrollment_date": st.get("start_date") or "",
                }, duplicate_policy)
                if changed:
                    stats["students_updated"] += 1
                else:
                    stats["students_skipped"] += 1
                if protected:
                    stats["protected_newer"] += 1
        else:
            new_st = db.create_student({
                "name": st["name"],
                "gender": "ذكر",
                "country": st.get("country") or "",
                "enrollment_date": st.get("start_date") or datetime.date.today().isoformat(),
                "reading_mode": "القراءة غيباً من الحفظ",
                "target_qiraat": st.get("target_qiraat") or "",
                "assigned_sheikh_id": eff_sheikh_id,
                "_skip_duplicate_check": True,
            })
            stu_id = new_st["id"] if isinstance(new_st, dict) else int(new_st)
            stats["students_created"] += 1
            lookup["by_name"][st_norm] = {"id": stu_id, "name": st["name"]}

        # حماية القائم الأحدث: لا نستبدل المسار القرائي الأساسي لطالب موجود إذا كان لديه مسار مثبّت بالفعل
        if sec["profile"]:
            should_set_path = not is_existing_student
            if is_existing_student:
                try:
                    existing_paths = db.get_student_reading_paths(stu_id) or []
                    should_set_path = (len(existing_paths) == 0)
                except Exception:
                    should_set_path = False
            if should_set_path:
                try:
                    db.set_student_primary_path(stu_id, {
                        "qari": st["qari"],
                        "rawi": st["rawi"],
                        "tareeq": st["tareeq"],
                        "path_display": st["target_qiraat"],
                    })
                except Exception:
                    pass

        # تجميع ودمج أحداث البداية والنهاية لنفس الختمة قبل الإدراج (لمنع تراكم ختمات جارية قديمة)
        chosen_events = []
        for ev in st.get("events", []):
            ev_id = ev.get("event_id")
            is_chosen = (ev_id in sel_set) if sel_set is not None else bool(ev.get("selected"))
            if is_chosen and ev.get("type") != "ijazah_withheld":
                chosen_events.append(ev)

        # مطابقة كل khatmah_completed مع أقرب khatmah_started سابقة لها بنفس المسار
        paired_start_ids = set()
        paired_start_dates: Dict[str, str] = {}
        starts = [e for e in chosen_events if e.get("type") == "khatmah_started"]
        ends = [e for e in chosen_events if e.get("type") == "khatmah_completed"]
        for end_ev in ends:
            end_d = str(end_ev.get("date") or "")
            end_r = _norm(end_ev.get("riwayah") or "")
            best_s = None
            for s_ev in starts:
                if s_ev.get("event_id") in paired_start_ids:
                    continue
                s_d = str(s_ev.get("date") or "")
                s_r = _norm(s_ev.get("riwayah") or "")
                if s_d and end_d and s_d <= end_d and (not end_r or not s_r or end_r == s_r or end_r in s_r or s_r in end_r):
                    if best_s is None or s_d > str(best_s.get("date") or ""):
                        best_s = s_ev
            if best_s:
                paired_start_ids.add(best_s["event_id"])
                paired_start_dates[end_ev["event_id"]] = str(best_s.get("date") or "")

        # إدراج الأحداث المختارة فقط (مع استنتاج القارئ الدقيق لكل ختمة وعزل الختمات التاريخية)
        for ev in chosen_events:
            ev_id = ev.get("event_id")
            if ev.get("type") == "khatmah_started" and ev_id in paired_start_ids:
                continue

            ev_date = ev.get("date") or st.get("start_date") or datetime.date.today().isoformat()
            ev_q_info = ev.get("riwayah") or st["target_qiraat"]
            qf = _resolve_event_qiraat_fields(ev_q_info, ev.get("evidence") or "", st)

            if ev["type"] == "khatmah_started" and sec["khatmahs"]:
                if khatmah_exists_fn(stu_id, None, "", ev_date):
                    stats["khatmahs_skipped"] += 1
                else:
                    db.record_student_khatmah({
                        "student_id": stu_id,
                        "sheikh_id": eff_sheikh_id,
                        "start_date": ev_date,
                        "completion_date": "",
                        "status": "in_progress",
                        "status_text": "ختمة قيد القراءة",
                        "qari": qf["qari"],
                        "rawi": qf["rawi"],
                        "tareeq": qf["tareeq"],
                        "qiraat_type": qf["qiraat_type"],
                        "notes": ev.get("evidence") or "",
                        "is_historical_import": is_existing_student,
                    })
                    stats["khatmahs_created"] += 1

            elif ev["type"] == "khatmah_completed" and sec["khatmahs"]:
                if khatmah_exists_fn(stu_id, None, ev_date, ""):
                    stats["khatmahs_skipped"] += 1
                else:
                    with_ij = bool(ev.get("with_ijazah"))
                    db.record_student_khatmah({
                        "student_id": stu_id,
                        "sheikh_id": eff_sheikh_id,
                        "start_date": paired_start_dates.get(ev_id) or st.get("start_date") or "",
                        "completion_date": ev_date,
                        "status": "completed_with_ijazah" if with_ij else "completed_no_ijazah",
                        "status_text": "إتمام ختمة مع منح إجازة بالسند المتصل" if with_ij else "إتمام ختمة تلاوة وعرض",
                        "qari": qf["qari"],
                        "rawi": qf["rawi"],
                        "tareeq": qf["tareeq"],
                        "qiraat_type": qf["qiraat_type"],
                        "notes": ev.get("evidence") or "",
                        "is_historical_import": is_existing_student,
                    })
                    stats["khatmahs_created"] += 1

            elif ev["type"] == "ijazah_granted" and sec["ijazahs"]:
                ij_type = f"إجازة في {ev_q_info}" if ev_q_info else "إجازة بالسند المتصل"
                if ijazah_exists_fn(stu_id, "", ev_date, ij_type):
                    stats["ijazahs_skipped"] += 1
                else:
                    db.create_ijazah({
                        "student_id": stu_id,
                        "sheikh_id": eff_sheikh_id,
                        "date_obtained": ev_date,
                        "ijazah_type": ij_type,
                        "qari": qf["qari"],
                        "rawi": qf["rawi"],
                        "tareeq": qf["tareeq"],
                        "qiraat_type": qf["qiraat_type"],
                        "start_date": st.get("start_date") or "",
                        "skip_auto_khatmah": True,
                    })
                    stats["ijazahs_created"] += 1

        # إدراج الجلسات اليومية دفعة واحدة عبر معاملة سريعة مع منع التكرار بالبصمة وفلترة الملاحظات/المعالم
        if sec["sessions"] and st.get("sessions"):
            batch = []
            for s in st["sessions"]:
                if eff_sess_mode == "important_only" and not s.get("is_important"):
                    stats["sessions_skipped"] += 1
                    continue
                fp = s["fp"]
                if fp in existing_fps:
                    stats["sessions_skipped"] += 1
                    continue
                existing_fps.add(fp)
                from_v = int(s["ayah"]) if str(s.get("ayah") or "").isdigit() else None
                pg_n = int(s["page"]) if str(s.get("page") or "").isdigit() else None
                batch.append((
                    stu_id,
                    eff_sheikh_id,
                    s.get("session_date") or "",
                    "present",
                    s.get("surah") or "",
                    from_v,
                    from_v,
                    pg_n,
                    s.get("notes") or "",
                    s.get("ayah_text") or "",
                    st["qari"],
                    s.get("riwayah") or st["rawi"],
                    st["tareeq"],
                    fp,
                ))
            if batch:
                conn_s = get_connection()
                try:
                    conn_s.executemany(
                        """
                        INSERT INTO sessions (
                            student_id, sheikh_id, session_date, attendance_status,
                            surah, from_verse, to_verse, page_number,
                            tajweed_errors_text, ayah_text, qari, rawi, tareeq, sync_uuid
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        batch,
                    )
                    conn_s.commit()
                    stats["sessions_created"] += len(batch)
                finally:
                    conn_s.close()

    return stats
