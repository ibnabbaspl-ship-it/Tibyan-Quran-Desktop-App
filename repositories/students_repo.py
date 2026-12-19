# -*- coding: utf-8 -*-
import sqlite3
import threading
import os
import re
import json
import datetime
from typing import List, Dict, Any, Optional, Tuple, Union
from contextlib import contextmanager
from contextvars import ContextVar, Token
from tajweed_rules_data import TAJWEED_CATEGORIES
from absence_reasons_data import ABSENCE_CATEGORIES

from repositories.core import *
from repositories.quran_albahes_repo import *

AR_TO_LATIN = {

    'أ': 'A', 'إ': 'I', 'آ': 'A', 'ا': 'A', 'ء': 'A', 'ئ': 'Y', 'ؤ': 'W',

    'ب': 'B', 'ت': 'T', 'ة': 'T', 'ث': 'T',

    'ج': 'J', 'ح': 'H', 'خ': 'K',

    'د': 'D', 'ذ': 'Z', 'ر': 'R', 'ز': 'Z',

    'س': 'S', 'ش': 'S', 'ص': 'S', 'ض': 'D',

    'ط': 'T', 'ظ': 'Z', 'ع': 'A', 'غ': 'G',

    'ف': 'F', 'ق': 'Q', 'ك': 'K', 'ل': 'L',

    'م': 'M', 'ن': 'N', 'ه': 'H', 'و': 'W',

    'ي': 'Y', 'ى': 'Y'

}


def extract_student_initials(name: Optional[str] = None) -> str:

    """

    استخراج حرفين لاتينيين مميزين من اسم الطالب:

    - إذا كان الاسم يحتوي حروفاً لاتينية يُؤخذ أول حرفين.

    - إذا كان عربياً يتم تحويل الحروف الأولى بدقة، مثل (زهير -> ZH)، (علي إدريس -> AI)، (خالد -> KH).

    """

    if not name or not str(name).strip():

        return "ST"

    

    clean_name = str(name).strip()

    

    # 1. إذا كان الاسم يحتوي حروفاً لاتينية أصلاً

    latin_letters = re.findall(r'[A-Za-z]', clean_name)

    if len(latin_letters) >= 2:

        return (latin_letters[0] + latin_letters[1]).upper()

    elif len(latin_letters) == 1:

        return (latin_letters[0] + "X").upper()

    # 2. تنظيف التشكيل وبادئة التعريف "الـ"

    cleaned = re.sub(r'[ً-ٰٟ]', '', clean_name)

    words = cleaned.split()

    words = [re.sub(r'^ال(?=[^\s]{2,})', '', w) for w in words if w]

    words = [w for w in words if w]

    if not words:

        return "ST"

    # اسم مركب (كلمتان أو أكثر) مثل (علي إدريس) أو (محمد أحمد)

    if len(words) >= 2:

        c1 = AR_TO_LATIN.get(words[0][0], 'X')

        c2 = AR_TO_LATIN.get(words[1][0], 'X')

        return (c1 + c2).upper()

    

    # اسم مفرد (كلمة واحدة) مثل (زهير) أو (خالد)

    w = words[0]

    if w.startswith('خ'):

        return "KH"

    if w.startswith('ش'):

        return "SH"

    if w.startswith('ث'):

        return "TH"

    if w.startswith('ذ'):

        return "DH"

    

    c1 = AR_TO_LATIN.get(w[0], 'X')

    c2 = 'X'

    if len(w) > 1:

        c2 = AR_TO_LATIN.get(w[1], 'X')

    return (c1 + c2).upper()


def generate_student_number(name: Optional[str] = None, dob: Optional[str] = None, enrollment_date: Optional[str] = None, student_id: Optional[int] = None, sheikh_id: Optional[int] = None) -> str:
    """
    توليد رقم شخصي أكاديمي دلالي فريد لكل طالب وفق النمط القياسي المعتمد:
    [سنة الانتساب: رقمين][سنة الميلاد: رقمين]-[حرفين لاتينيين من الاسم]-[تسلسل خاص بالمقرئ 3 أرقام]-K[الختمات]-J[الإجازات]
    بحيث تكون مقرأة كل شيخ معزولة تماماً ويبدأ عداد طلابها من 001 مستقلاً.
    """
    import datetime

    # 1. استخراج سنة الانتساب (رقمين)
    enr_yy = None
    if enrollment_date:
        m = re.search(r'(19\d\d|20\d\d)', str(enrollment_date))
        if m:
            enr_yy = m.group(1)[-2:]
    if not enr_yy:
        enr_yy = str(datetime.datetime.now().year)[-2:]

    # 2. استخراج سنة الميلاد (رقمين)، وإذا لم تتوفر توضع "00"
    dob_yy = "00"
    if dob:
        m = re.search(r'(19\d\d|20\d\d)', str(dob))
        if m:
            dob_yy = m.group(1)[-2:]

    # 3. الحرفان اللاتينيان المشتقان من الاسم
    initials = extract_student_initials(name)
    prefix = f"{enr_yy}{dob_yy}-{initials}-"

    conn = get_connection()
    cursor = conn.cursor()

    # تحديد المقرئ المشرف بدقة لضمان العزل التام
    effective_sheikh_id = sheikh_id
    if not effective_sheikh_id and student_id:
        cursor.execute("SELECT assigned_sheikh_id FROM students WHERE id = ?", (student_id,))
        sh_row = cursor.fetchone()
        if sh_row and sh_row["assigned_sheikh_id"]:
            effective_sheikh_id = sh_row["assigned_sheikh_id"]
    if not effective_sheikh_id:
        effective_sheikh_id = get_current_sheikh_id()

    # 4. فحص إذا كان الطالب مسجلاً ولديه تسلسل سابق بالفعل للحفاظ عليه
    existing_seq = None
    if student_id:
        cursor.execute("SELECT student_number FROM students WHERE id = ?", (student_id,))
        s_row = cursor.fetchone()
        if s_row and s_row["student_number"]:
            m_s = re.search(r'-(\d{2,3})(?:-K\d+-J\d+)?$', s_row["student_number"])
            if m_s:
                existing_seq = int(m_s.group(1))

    # استخراج أعلى رقم تسلسلي خاص بمقرأة هذا المقرئ حصراً (Scoped Sequence)
    if existing_seq is not None:
        seq = existing_seq
    else:
        if effective_sheikh_id:
            cursor.execute("SELECT student_number FROM students WHERE assigned_sheikh_id = ? AND student_number IS NOT NULL AND student_number != ''", (effective_sheikh_id,))
        else:
            cursor.execute("SELECT student_number FROM students WHERE student_number IS NOT NULL AND student_number != ''")
        existing_nums = [r["student_number"] for r in cursor.fetchall() if r["student_number"]]
        max_seq = 0
        for num in existing_nums:
            m = re.search(r'-(\d{3,})-K\d+-J\d+$', num)
            if m:
                val = int(m.group(1))
                if val > max_seq:
                    max_seq = val
            else:
                m2 = re.search(r'-(\d{2,3})$', num)
                if m2:
                    val = int(m2.group(1))
                    if val > max_seq:
                        max_seq = val
        seq = max_seq + 1

    # استخراج عدد الختمات والإجازات الفعلية للطالب إن وُجد
    khatmah_count = 0
    ijazah_count = 0
    if student_id:
        try:
            cursor.execute("SELECT COUNT(*) FROM student_khatmahs WHERE student_id = ?", (student_id,))
            kr = cursor.fetchone()
            if kr:
                khatmah_count = kr[0]
            cursor.execute("SELECT COUNT(*) FROM ijazahs WHERE student_id = ?", (student_id,))
            jr = cursor.fetchone()
            if jr:
                ijazah_count = jr[0]
        except Exception:
            pass
    conn.close()

    return f"{prefix}{seq:03d}-K{khatmah_count}-J{ijazah_count}"


def resequence_all_students_by_enrollment(sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:
    """
    إعادة ترقيم طلاب كل مقرئ ترقيماً تسلسلياً شاملاً وتراكمياً بحسب أسبقية الانتساب،
    بحيث يبدأ كل شيخ من 001 مستقلاً تماماً عن غيره:
    1. تاريخ الانتساب الفعلي الأول فالأول (enrollment_date).
    2. وعند التعادل في نفس اليوم: وقت وتاريخ التسجيل بالثواني (created_at).
    3. ثم المفتاح التسلسلي الأصلي (id).
    """
    import datetime
    conn = get_connection()
    cursor = conn.cursor()

    if sheikh_id:
        sheikh_ids = [sheikh_id]
    else:
        cursor.execute("SELECT id FROM sheikhs ORDER BY id ASC")
        sheikh_ids = [r["id"] for r in cursor.fetchall()]

    updated_records = []

    for sh_id in sheikh_ids:
        cursor.execute("""
            SELECT s.id, s.name, s.dob, s.enrollment_date, s.created_at, s.assigned_sheikh_id,
                   (SELECT COUNT(*) FROM student_khatmahs k WHERE k.student_id = s.id) AS khatmahs,
                   (SELECT COUNT(*) FROM ijazahs ij WHERE ij.student_id = s.id) AS ijazahs
            FROM students s
            WHERE s.assigned_sheikh_id = ?
            ORDER BY COALESCE(s.enrollment_date, s.created_at) ASC, s.created_at ASC, s.id ASC
        """, (sh_id,))
        students = cursor.fetchall()

        for idx, s in enumerate(students, 1):
            enr = s['enrollment_date'] or (s['created_at'][:10] if s['created_at'] else '2026-01-01')
            dob = s['dob'] or ''
            init = extract_student_initials(s['name'])

            # استخراج سنة الانتساب (رقمين) بمرونة عبر regex
            enr_yy = None
            if enr:
                m_e = re.search(r'\b(19\d\d|20\d\d)\b', str(enr))
                if m_e:
                    enr_yy = m_e.group(1)[-2:]
            if not enr_yy:
                enr_yy = str(datetime.datetime.now().year)[-2:]

            # استخراج سنة الميلاد (رقمين) بمرونة عبر regex
            dob_yy = "00"
            if dob:
                m_d = re.search(r'\b(19\d\d|20\d\d)\b', str(dob))
                if m_d:
                    dob_yy = m_d.group(1)[-2:]

            new_num = f"{enr_yy}{dob_yy}-{init}-{idx:03d}-K{s['khatmahs']}-J{s['ijazahs']}"
            cursor.execute("UPDATE students SET student_number = ? WHERE id = ?", (new_num, s['id']))
            updated_records.append({
                "id": s['id'],
                "name": s['name'],
                "sheikh_id": sh_id,
                "rank": idx,
                "new_student_number": new_num
            })

    conn.commit()
    conn.close()
    return updated_records


def ensure_all_students_academic_numbers(conn=None, sheikh_id: Optional[int] = None) -> bool:
    """
    فحص ذاتي تلقائي (Self-Healing Check):
    يتحقق من وجود أي طالب برقم مفقود أو فارغ أو قديم (مثل STU-xxxx) أو غير مطابق للنمط الأكاديمي المعتمد:
    [سنة الانتساب: رقمين][سنة الميلاد: رقمين]-[حرفين لاتينيين]-[تسلسل خاص بالمقرئ 3 أرقام]-K[الختمات]-J[الإجازات]
    وعند العثور على أي شذوذ، يقوم بإعادة ترقيم وضبط الأرقام لجميع طلاب المقرأة تلقائياً وفق شروط الأسبقية.
    """
    close_at_end = False
    if conn is None:
        conn = get_connection()
        close_at_end = True
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT id FROM students
            WHERE student_number IS NULL 
               OR student_number = ''
               OR student_number LIKE 'STU-%'
               OR student_number NOT GLOB '[0-9][0-9][0-9][0-9]-[A-Za-z][A-Za-z]-[0-9][0-9][0-9]-K*-J*'
            LIMIT 1
        """)
        if cursor.fetchone():
            if close_at_end:
                conn.close()
                close_at_end = False
            resequence_all_students_by_enrollment(sheikh_id=sheikh_id)
            return True
        return False
    except Exception as e:
        print(f"Error in ensure_all_students_academic_numbers: {e}")
        return False
    finally:
        if close_at_end:
            try:
                conn.close()
            except Exception:
                pass


def refresh_student_academic_number(student_id: int) -> Optional[str]:
    """
    تحديث لاحقة الإنجاز القرآني (عدد الختمات K وعدد الإجازات J) في الرقم الشخصي للطالب
    مع الحفاظ الكامل على المعرف الأساسي وسنة التسجيل والميلاد والحرفين والتسلسل الثلاثي.
    """
    if not student_id:
        return None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT name, dob, enrollment_date, student_number FROM students WHERE id = ?", (student_id,))
        row = cursor.fetchone()
        if not row:
            conn.close()
            return None

        # حساب عدد الختمات
        cursor.execute("SELECT COUNT(*) FROM student_khatmahs WHERE student_id = ?", (student_id,))
        kr = cursor.fetchone()
        khatmah_count = kr[0] if kr else 0

        # حساب عدد الإجازات
        cursor.execute("SELECT COUNT(*) FROM ijazahs WHERE student_id = ?", (student_id,))
        jr = cursor.fetchone()
        ijazah_count = jr[0] if jr else 0

        current_num = row["student_number"] or ""
        m = re.match(r'^(\d{4}-[A-Z]{2})-(\d{2,3})(?:-K\d+-J\d+)?$', current_num)
        if m:
            base = m.group(1)
            seq = int(m.group(2))
            new_num = f"{base}-{seq:03d}-K{khatmah_count}-J{ijazah_count}"
        else:
            new_num = generate_student_number(name=row["name"], dob=row["dob"], enrollment_date=row["enrollment_date"], student_id=student_id)

        cursor.execute("UPDATE students SET student_number = ? WHERE id = ?", (new_num, student_id))
        conn.commit()
        conn.close()
        return new_num
    except Exception as e:
        print(f"Error refreshing student academic number: {e}")
        return None


def get_all_students(search: str = "", sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:
    # تحديد المقرئ من المعامل أو من سياق الطلب الحالي
    if sheikh_id is None:
        sheikh_id = get_current_sheikh_id()

    # القاعدة الصارمة: إذا لم يكن هناك مقرئ محدد أو مفعل، لا يظهر أي طالب إطلاقاً
    if sheikh_id is None:
        return []

    # التأكد الذاتي التلقائي من مطابقة كافة أرقام الطلاب للنمط الأكاديمي المعتمد
    try:
        ensure_all_students_academic_numbers(sheikh_id=sheikh_id)
    except Exception as _e_ensure:
        print(f"Warning in get_all_students ensure academic numbers: {_e_ensure}")

    # فحص وأرشفة الطلاب المنقطعين لأكثر من شهرين تلقائياً إلى قسم المحذوفات
    try:
        auto_archive_long_absent_students(threshold_days=60)
    except Exception:
        pass

    conn = get_connection()
    try:
        cursor = conn.cursor()
        import encryption_utils as enc
        vault_active = enc.is_vault_enabled() and enc.is_vault_unlocked()

        if search and not vault_active:
            query = """
            SELECT s.*, 
                   sh.name AS assigned_sheikh_name,
                   sh.title_kunya AS assigned_sheikh_title,
                   p.qari AS primary_qari,
                   p.rawi AS primary_rawi,
                   p.tareeq AS primary_tareeq,
                   p.path_display AS primary_path_display,
                   p.notes AS primary_path_notes,
                   (SELECT COUNT(*) FROM sessions WHERE student_id = s.id) AS total_sessions,
                   (SELECT COUNT(*) FROM sessions WHERE student_id = s.id AND attendance_status = 'present') AS present_count,
                   (SELECT COUNT(*) FROM ijazahs WHERE student_id = s.id) AS ijazah_count
            FROM students s
            LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
            LEFT JOIN (
                SELECT student_id, qari, rawi, tareeq, path_display, notes
                FROM student_reading_paths
                WHERE is_primary = 1
                GROUP BY student_id
            ) p ON s.id = p.student_id
            WHERE (s.is_deleted = 0 OR s.is_deleted IS NULL)
              AND (sh.id IS NULL OR COALESCE(sh.is_deleted, 0) = 0)
              AND s.assigned_sheikh_id = ?
              AND (s.name LIKE ? OR s.nickname LIKE ? OR s.nationality LIKE ? OR s.student_number LIKE ? OR s.country LIKE ? OR s.address LIKE ? OR s.enrollment_date LIKE ? OR s.gender LIKE ?)
            GROUP BY s.id
            ORDER BY 
                CASE WHEN s.gender IN ('ذكر', 'طالب', 'شيخ') THEN 0 ELSE 1 END ASC,
                present_count DESC,
                total_sessions DESC,
                s.name ASC
            """
            p = f"%{search}%"
            cursor.execute(query, (sheikh_id, p, p, p, p, p, p, p, p))
        else:
            query = """
            SELECT s.*, 
                   sh.name AS assigned_sheikh_name,
                   sh.title_kunya AS assigned_sheikh_title,
                   p.qari AS primary_qari,
                   p.rawi AS primary_rawi,
                   p.tareeq AS primary_tareeq,
                   p.path_display AS primary_path_display,
                   p.notes AS primary_path_notes,
                   (SELECT COUNT(*) FROM sessions WHERE student_id = s.id) AS total_sessions,
                   (SELECT COUNT(*) FROM sessions WHERE student_id = s.id AND attendance_status = 'present') AS present_count,
                   (SELECT COUNT(*) FROM ijazahs WHERE student_id = s.id) AS ijazah_count
            FROM students s
            LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
            LEFT JOIN (
                SELECT student_id, qari, rawi, tareeq, path_display, notes
                FROM student_reading_paths
                WHERE is_primary = 1
                GROUP BY student_id
            ) p ON s.id = p.student_id
            WHERE (s.is_deleted = 0 OR s.is_deleted IS NULL)
              AND (sh.id IS NULL OR COALESCE(sh.is_deleted, 0) = 0)
              AND s.assigned_sheikh_id = ?
            GROUP BY s.id
            ORDER BY 
                CASE WHEN s.gender IN ('ذكر', 'طالب', 'شيخ') THEN 0 ELSE 1 END ASC,
                present_count DESC,
                total_sessions DESC,
                s.name ASC
            """
            cursor.execute(query, (sheikh_id,))

        rows = cursor.fetchall()
        result = [_decrypt_student_dict(dict(row)) for row in rows]
        if search and vault_active:
            q_lower = search.strip().lower()
            search_cols = ("name", "nickname", "nationality", "student_number", "country", "address", "enrollment_date", "gender")
            result = [
                r for r in result
                if any(q_lower in str(r.get(c) or "").lower() for c in search_cols)
            ]
        return result
    finally:
        conn.close()


def _decrypt_student_dict(d: Dict[str, Any]) -> Dict[str, Any]:
    """فك تشفير حقول الطالب الحساسة عند تفعيل الخزنة وفتح قفلها."""
    import encryption_utils as enc
    if enc.is_vault_enabled() and enc.is_vault_unlocked():
        for col in enc.SENSITIVE_STUDENT_COLS:
            if col in d and isinstance(d[col], str):
                d[col] = enc.decrypt_field_value(d[col])
    return d


def get_deleted_students(sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:
    """استرجاع قائمة الطلاب المحذوفين مؤقتاً في قسم المحذوفات للمقرئ المختار"""
    if sheikh_id is None:
        sheikh_id = get_current_sheikh_id()
    if sheikh_id is None:
        return []

    conn = get_connection()
    cursor = conn.cursor()
    query = """
    SELECT s.*, 
           sh.name AS assigned_sheikh_name,
           sh.title_kunya AS assigned_sheikh_title,
           (SELECT COUNT(*) FROM sessions WHERE student_id = s.id) AS total_sessions,
           (SELECT COUNT(*) FROM sessions WHERE student_id = s.id AND attendance_status = 'present') AS present_count,
           (SELECT COUNT(*) FROM ijazahs WHERE student_id = s.id) AS ijazah_count
    FROM students s
    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
    WHERE s.is_deleted = 1
      AND s.assigned_sheikh_id = ?
    ORDER BY s.deleted_at DESC, s.id DESC
    """
    cursor.execute(query, (sheikh_id,))
    rows = cursor.fetchall()
    result = [_decrypt_student_dict(dict(row)) for row in rows]
    conn.close()
    return result


def get_student_by_id(student_id: int) -> Optional[Dict[str, Any]]:

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT s.*, 

           sh.name AS assigned_sheikh_name,

           sh.title_kunya AS assigned_sheikh_title,

           p.qari AS primary_qari,

           p.rawi AS primary_rawi,

           p.tareeq AS primary_tareeq,

           p.path_display AS primary_path_display,

           p.notes AS primary_path_notes

    FROM students s

    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id

    LEFT JOIN (

        SELECT student_id, qari, rawi, tareeq, path_display, notes

        FROM student_reading_paths

        WHERE is_primary = 1

        GROUP BY student_id

    ) p ON s.id = p.student_id

    WHERE s.id = ?

    LIMIT 1

    """, (student_id,))

    row = cursor.fetchone()

    conn.close()

    return dict(row) if row else None


def create_student(data: Dict[str, Any]) -> int:

    import datetime

    conn = get_connection()

    cursor = conn.cursor()

    

    def _clean(v):

        return str(v).strip() if v is not None else ""

    dob = _clean(data.get("dob"))

    enrollment_date = _clean(data.get("enrollment_date")) or datetime.date.today().isoformat()

    assigned_sheikh_id = data.get("assigned_sheikh_id")
    if assigned_sheikh_id is not None and str(assigned_sheikh_id).strip() != "":
        try:
            assigned_sheikh_id = int(assigned_sheikh_id)
        except (ValueError, TypeError):
            assigned_sheikh_id = None
    else:
        assigned_sheikh_id = None

    if not assigned_sheikh_id:
        assigned_sheikh_id = get_current_sheikh_id()
    if not assigned_sheikh_id:
        conn.close()
        raise ValueError("لا يمكن إضافة طالب دون تحديد وإسناد المقرئ المشرف.")

    student_number = _clean(data.get("student_number"))
    if not student_number or student_number.startswith("STU-") or not re.match(r'^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$', student_number):
        student_number = generate_student_number(name=data.get("name"), dob=dob, enrollment_date=enrollment_date, sheikh_id=assigned_sheikh_id)
    else:
        # التأكد من عدم التكرار لنفس المقرئ إطلاقاً
        cursor.execute("SELECT id FROM students WHERE student_number = ? AND assigned_sheikh_id = ?", (student_number, assigned_sheikh_id))
        if cursor.fetchone():
            student_number = generate_student_number(name=data.get("name"), dob=dob, enrollment_date=enrollment_date, sheikh_id=assigned_sheikh_id)

    gender = _clean(data.get("gender")) or "طالب"

    student_level = _clean(data.get("student_level")) or "متوسط (ضبط الرواية والأحكام)"

    reading_mode = _clean(data.get("reading_mode")) or "القراءة نظراً من المصحف"

    target_qiraat = _clean(data.get("target_qiraat")) or "رواية حفص عن عاصم من طريق الشاطبية"

    import json
    extra_contacts_val = data.get("extra_contacts")
    if isinstance(extra_contacts_val, (dict, list)):
        extra_contacts_str = json.dumps(extra_contacts_val, ensure_ascii=False)
    else:
        extra_contacts_str = _clean(extra_contacts_val)

    standing_excuse_type = _clean(data.get("standing_excuse_type")) or None
    standing_excuse_reason = _clean(data.get("standing_excuse_reason")) or None
    standing_excuse_date = _clean(data.get("standing_excuse_date")) or (datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") if standing_excuse_type else None)
    if standing_excuse_type in ("none", "", "null", "NULL"):
        standing_excuse_type = None
        standing_excuse_reason = None
        standing_excuse_date = None

    cursor.execute("""
    INSERT INTO students (name, nickname, student_number, gender, nationality, country, address, dob, enrollment_date, phone, notes, student_level, reading_mode, target_qiraat, assigned_sheikh_id, assigned_track_id, email, extra_contacts, standing_excuse_type, standing_excuse_reason, standing_excuse_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        _clean(data.get("name")),
        _clean(data.get("nickname")),
        student_number,
        gender,
        _clean(data.get("nationality")),
        _clean(data.get("country")),
        _clean(data.get("address")),
        dob,
        enrollment_date,
        _clean(data.get("phone")),
        _clean(data.get("notes")),
        student_level,
        reading_mode,
        target_qiraat,
        assigned_sheikh_id,
        int(data.get("assigned_track_id")) if data.get("assigned_track_id") else None,
        _clean(data.get("email")),
        extra_contacts_str,
        standing_excuse_type,
        standing_excuse_reason,
        standing_excuse_date
    ))
    student_id = cursor.lastrowid

    # ربط المسار القرائي المعتمد للطالب الجديد تلقائياً

    q = "عاصم الكوفي"

    r = "حفص"

    t = "طريق الشاطبية"

    if "ورش" in target_qiraat:

        q = "نافع المدني"

        r = "ورش"

        t = "طريق الأصبهاني" if "الأصبهاني" in target_qiraat else "طريق الأزرق"

    elif "قالون" in target_qiraat:

        q = "نافع المدني"

        r = "قالون"

        t = "طريق الشاطبية"

    elif "شعبة" in target_qiraat:

        q = "عاصم الكوفي"

        r = "شعبة"

        t = "طريق الشاطبية"

    elif "الدوري" in target_qiraat:

        q = "أبو عمرو البصري"

        r = "الدوري عن أبي عمرو"

        t = "طريق الشاطبية"

    elif "السوسي" in target_qiraat:

        q = "أبو عمرو البصري"

        r = "السوسي"

        t = "طريق الشاطبية"

    cursor.execute("DELETE FROM student_reading_paths WHERE student_id = ?", (student_id,))

    cursor.execute("""

    INSERT INTO student_reading_paths (student_id, qari, rawi, tareeq, path_display, is_primary)

    VALUES (?, ?, ?, ?, ?, 1)

    """, (student_id, q, r, t, target_qiraat))

    conn.commit()

    conn.close()

    return student_id


def update_student(student_id: int, data: Dict[str, Any]) -> bool:

    import datetime

    conn = get_connection()

    cursor = conn.cursor()

    

    def _clean(v):

        return str(v).strip() if v is not None else ""

    dob = _clean(data.get("dob"))

    gender = _clean(data.get("gender")) or "طالب"

    student_level = _clean(data.get("student_level")) or "متوسط (ضبط الرواية والأحكام)"

    reading_mode = _clean(data.get("reading_mode")) or "القراءة نظراً من المصحف"

    target_qiraat = _clean(data.get("target_qiraat")) or "رواية حفص عن عاصم من طريق الشاطبية"

    enrollment_date = _clean(data.get("enrollment_date"))

    if not enrollment_date:

        cursor.execute("SELECT enrollment_date, created_at FROM students WHERE id = ?", (student_id,))

        r = cursor.fetchone()

        if r and r["enrollment_date"]:

            enrollment_date = r["enrollment_date"]

        elif r and r["created_at"]:

            enrollment_date = str(r["created_at"])[:10]

        else:

            enrollment_date = datetime.date.today().isoformat()

    # التحقق من ملكية الطالب للمقرئ المشرف النشط ومنع التعديل المتبادل
    cursor.execute("SELECT assigned_sheikh_id, student_number FROM students WHERE id = ?", (student_id,))
    curr_stu_rec = cursor.fetchone()
    if not curr_stu_rec:
        conn.close()
        return False

    acting_sh = get_current_sheikh_id()
    if acting_sh is not None and curr_stu_rec["assigned_sheikh_id"] != acting_sh:
        conn.close()
        raise PermissionError("غير مصرح: لا يمكن تعديل بيانات طالب مسند إلى مقرئ آخر.")

    sh_id_target = curr_stu_rec["assigned_sheikh_id"]

    student_number = _clean(data.get("student_number"))
    if not student_number or student_number.startswith("STU-") or not re.match(r'^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$', student_number):
        student_number = generate_student_number(name=data.get("name"), dob=dob, enrollment_date=enrollment_date, student_id=student_id, sheikh_id=sh_id_target)
    else:
        cursor.execute("SELECT id FROM students WHERE student_number = ? AND assigned_sheikh_id = ? AND id != ?", (student_number, sh_id_target, student_id))
        if cursor.fetchone():
            student_number = generate_student_number(name=data.get("name"), dob=dob, enrollment_date=enrollment_date, student_id=student_id, sheikh_id=sh_id_target)

    assigned_sheikh_id = curr_stu_rec["assigned_sheikh_id"]
    if "assigned_sheikh_id" in data and data.get("assigned_sheikh_id"):
        try:
            req_sh_id = int(data["assigned_sheikh_id"])
            if assigned_sheikh_id and req_sh_id != assigned_sheikh_id:
                conn.close()
                raise PermissionError("غير مصرح: لا يمكن تحويل الطالب أو تغيير مقرئه المشرف.")
            assigned_sheikh_id = req_sh_id
        except (ValueError, TypeError):
            pass

    import json
    extra_contacts_val = data.get("extra_contacts")
    if isinstance(extra_contacts_val, (dict, list)):
        extra_contacts_str = json.dumps(extra_contacts_val, ensure_ascii=False)
    elif extra_contacts_val is not None:
        extra_contacts_str = _clean(extra_contacts_val)
    else:
        extra_contacts_str = ""

    has_excuse_field = ("standing_excuse_type" in data)
    standing_excuse_type = None
    standing_excuse_reason = None
    standing_excuse_date = None
    if has_excuse_field:
        raw_excuse = _clean(data.get("standing_excuse_type"))
        if raw_excuse and raw_excuse not in ("none", "", "null", "NULL"):
            standing_excuse_type = raw_excuse
            standing_excuse_reason = _clean(data.get("standing_excuse_reason")) or None
            standing_excuse_date = _clean(data.get("standing_excuse_date")) or datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        else:
            standing_excuse_type = None
            standing_excuse_reason = None
            standing_excuse_date = None

    if has_excuse_field:
        cursor.execute("""
        UPDATE students
        SET name = ?, nickname = ?, student_number = ?, gender = ?, nationality = ?, country = ?, address = ?, dob = ?, enrollment_date = ?, phone = ?, notes = ?,
            student_level = ?, reading_mode = ?, target_qiraat = ?, assigned_sheikh_id = ?, email = ?, extra_contacts = ?,
            standing_excuse_type = ?, standing_excuse_reason = ?, standing_excuse_date = ?
        WHERE id = ?
        """, (
            _clean(data.get("name")),
            _clean(data.get("nickname")),
            student_number,
            gender,
            _clean(data.get("nationality")),
            _clean(data.get("country")),
            _clean(data.get("address")),
            dob,
            enrollment_date,
            _clean(data.get("phone")),
            _clean(data.get("notes")),
            student_level,
            reading_mode,
            target_qiraat,
            assigned_sheikh_id,
            _clean(data.get("email")),
            extra_contacts_str,
            standing_excuse_type,
            standing_excuse_reason,
            standing_excuse_date,
            student_id
        ))
    else:
        cursor.execute("""
        UPDATE students
        SET name = ?, nickname = ?, student_number = ?, gender = ?, nationality = ?, country = ?, address = ?, dob = ?, enrollment_date = ?, phone = ?, notes = ?,
            student_level = ?, reading_mode = ?, target_qiraat = ?, assigned_sheikh_id = ?, email = ?, extra_contacts = ?
        WHERE id = ?
        """, (
            _clean(data.get("name")),
            _clean(data.get("nickname")),
            student_number,
            gender,
            _clean(data.get("nationality")),
            _clean(data.get("country")),
            _clean(data.get("address")),
            dob,
            enrollment_date,
            _clean(data.get("phone")),
            _clean(data.get("notes")),
            student_level,
            reading_mode,
            target_qiraat,
            assigned_sheikh_id,
            _clean(data.get("email")),
            extra_contacts_str,
            student_id
        ))
    updated = cursor.rowcount > 0

    if target_qiraat:

        cursor.execute("SELECT id FROM student_reading_paths WHERE student_id = ? AND is_primary = 1", (student_id,))

        p_row = cursor.fetchone()

        if p_row:

            cursor.execute("UPDATE student_reading_paths SET path_display = ? WHERE id = ?", (target_qiraat, p_row["id"]))

        else:

            cursor.execute("""

            INSERT INTO student_reading_paths (student_id, qari, rawi, tareeq, path_display, is_primary)

            VALUES (?, ?, ?, ?, ?, 1)

            """, (student_id, "عاصم الكوفي", "حفص", "طريق الشاطبية", target_qiraat))

    conn.commit()

    conn.close()

    return updated


def soft_delete_student(student_id: int, reason: str = "حذف يدوي بواسطة الشيخ") -> bool:

    """نقل الطالب إلى قسم المحذوفات (حذف ناعم / استرجاعي)"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("SELECT assigned_sheikh_id FROM students WHERE id = ?", (student_id,))
    _st = cursor.fetchone()
    if not _st:
        conn.close()
        return False
    _acting_sh = get_current_sheikh_id()
    if _acting_sh is not None and _st["assigned_sheikh_id"] != _acting_sh:
        conn.close()
        raise PermissionError("غير مصرح: لا يمكن حذف أو أرشفة طالب تابع لمقرئ آخر.")

    cursor.execute("""

    UPDATE students 

    SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP, deletion_reason = ? 

    WHERE id = ? AND (is_deleted = 0 OR is_deleted IS NULL)

    """, (reason, student_id))

    updated = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return updated


def restore_student(student_id: int) -> bool:

    """استعادة الطالب من قسم المحذوفات إلى قائمة الطلاب النشطين مع تسجيل تاريخ الاستعادة لحمايته من الحذف التلقائي"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    UPDATE students 

    SET is_deleted = 0, deleted_at = NULL, restored_at = CURRENT_TIMESTAMP 

    WHERE id = ? AND is_deleted = 1

    """, (student_id,))

    restored = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return restored


def auto_archive_long_absent_students(threshold_days: int = 60) -> Dict[str, Any]:

    """

    نقل الطلاب الذين تجاوز غيابهم وانقطاعهم شهرين (60 يوماً) إلى قسم المحذوفات تلقائياً،

    مع حفظ كامل بياناتهم وسجلاتهم ليبقى القرار النهائي بيد الشيخ (إبقاء / استعادة / حذف نهائي).

    مع صمام أمان يمنح الطالب المستعاد مهلة 30 يوماً من تاريخ استعادته.

    """

    import datetime

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("SELECT date('now')")

    today_row = cursor.fetchone()

    today_str = today_row[0] if today_row and today_row[0] else datetime.date.today().isoformat()

    today_dt = datetime.datetime.strptime(today_str, "%Y-%m-%d").date()

    cursor.execute("""

    SELECT s.id, s.name, s.enrollment_date, s.restored_at, s.standing_excuse_type,
           (
               SELECT MAX(sess.session_date)
               FROM sessions sess
               WHERE sess.student_id = s.id AND sess.attendance_status = 'present'
           ) as last_present_date
    FROM students s
    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
    WHERE (s.is_deleted = 0 OR s.is_deleted IS NULL)
      AND (sh.id IS NULL OR COALESCE(sh.is_deleted, 0) = 0)
    """)

    students = cursor.fetchall()

    archived_students = []

    for stu in students:

        s_id = stu["id"]

        s_name = stu["name"]

        enr_date = stu["enrollment_date"]

        restored_at = stu["restored_at"]

        last_present = stu["last_present_date"]

        # صمام أمان الاستعادة: مهلة 30 يوماً للطالب المستعاد

        if restored_at:

            try:

                rest_date_str = str(restored_at).split()[0]

                rest_dt = datetime.datetime.strptime(rest_date_str, "%Y-%m-%d").date()

                if (today_dt - rest_dt).days < 30:

                    continue

            except Exception:

                pass

        # استثناء الطلاب ذوي الأعذار الاستثنائية المعتمدة (الدائمة أو المؤقتة) من النقل التلقائي لقسم المحذوفات
        if stu["standing_excuse_type"] in ('permanent', 'until_next_session'):
            continue

        ref_date_str = last_present or enr_date

        if not ref_date_str:

            continue

        try:

            ref_dt = datetime.datetime.strptime(str(ref_date_str).split()[0], "%Y-%m-%d").date()

            diff_days = (today_dt - ref_dt).days

        except Exception:

            continue

        if diff_days > threshold_days:

            reason = f"طُوي القيد تلقائياً في ديوان الأرشيف لتجاوز الانقطاع شهرين ({diff_days} يوماً) - آخر تلاوة: {last_present or 'لم يسجل تلاوة'}"

            cursor.execute("""

            UPDATE students 

            SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP, deletion_reason = ?

            WHERE id = ?

            """, (reason, s_id))

            archived_students.append({

                "id": s_id,

                "name": s_name,

                "diff_days": diff_days,

                "last_present": last_present,

                "reason": reason

            })

    conn.commit()

    conn.close()

    return {

        "success": True,

        "archived_count": len(archived_students),

        "archived_students": archived_students

    }


def permanent_delete_student(student_id: int) -> bool:
    """إزالة مسودة طالب فارغة نهائياً (مع تطبيق الحصانة الأرشيفية التلقائية لأي طالب له جلسات أو إجازات)"""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT assigned_sheikh_id, name FROM students WHERE id = ?", (student_id,))
    _st = cursor.fetchone()
    if not _st:
        conn.close()
        return False
    _acting_sh = get_current_sheikh_id()
    if _acting_sh is not None and _st["assigned_sheikh_id"] and _st["assigned_sheikh_id"] != _acting_sh:
        # السماح للمشرف من ديوان الأرشيف إذا كان مقرئ الطالب مطوي القيد
        sh_del = cursor.execute("SELECT COALESCE(is_deleted, 0) FROM sheikhs WHERE id = ?", (_st["assigned_sheikh_id"],)).fetchone()
        if not sh_del or int(sh_del[0]) == 0:
            conn.close()
            raise PermissionError("غير مصرح: لا يمكن إزالة طالب تابع لمقرئ آخر.")

    ij_cnt = cursor.execute("SELECT COUNT(*) FROM ijazahs WHERE student_id = ?", (student_id,)).fetchone()[0]
    sess_cnt = cursor.execute("SELECT COUNT(*) FROM sessions WHERE student_id = ?", (student_id,)).fetchone()[0]
    if ij_cnt > 0 or sess_cnt > 0:
        conn.close()
        raise PermissionError(
            f"حصانة أرشيفية دائمة: الطالب يمتلك سجلاً علمياً موثقاً ({ij_cnt} إجازة و {sess_cnt} جلسة)؛ يُحفظ في ديوان الأرشيف للمركز ولا يُمحى نهائياً حفاظاً على تاريخه وشهاداته."
        )

    cursor.execute("DELETE FROM student_circle_enrollments WHERE student_id = ?", (student_id,))
    cursor.execute("DELETE FROM student_reading_paths WHERE student_id = ?", (student_id,))
    cursor.execute("DELETE FROM student_khatmahs WHERE student_id = ?", (student_id,))
    cursor.execute("DELETE FROM reading_appointments WHERE student_id = ?", (student_id,))
    cursor.execute("DELETE FROM students WHERE id = ?", (student_id,))

    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def delete_student(student_id: int, permanent: bool = False) -> bool:

    """حذف الطالب: افتراضياً نقل لقسم المحذوفات، أو حذف نهائي إذا طُلب صراحة"""

    if permanent:

        return permanent_delete_student(student_id)

    return soft_delete_student(student_id)


def get_student_profile(student_id: int) -> Optional[Dict[str, Any]]:

    conn = get_connection()

    cursor = conn.cursor()

    

    cursor.execute("""

    SELECT s.*, 

           sh.name AS assigned_sheikh_name,

           sh.title_kunya AS assigned_sheikh_title,

           p.qari AS primary_qari,

           p.rawi AS primary_rawi,

           p.tareeq AS primary_tareeq,

           p.path_display AS primary_path_display,

           p.notes AS primary_path_notes

    FROM students s

    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id

    LEFT JOIN student_reading_paths p ON s.id = p.student_id AND p.is_primary = 1

    WHERE s.id = ?

    """, (student_id,))

    stu_row = cursor.fetchone()

    if not stu_row:

        conn.close()

        return None

    student_data = dict(stu_row)

    cursor.execute("""

    SELECT 

        COUNT(*) as total_sessions,

        SUM(CASE WHEN attendance_status = 'present' THEN 1 ELSE 0 END) as present_count,

        SUM(CASE WHEN attendance_status = 'absent' THEN 1 ELSE 0 END) as absent_count,

        SUM(CASE WHEN attendance_status = 'present' AND (passage_status = 'passed' OR (passage_status IS NULL AND (tajweed_errors_text IS NULL OR tajweed_errors_text = ''))) THEN 1 ELSE 0 END) as passed_count,

        SUM(CASE WHEN attendance_status = 'present' AND (passage_status = 'corrected' OR (passage_status IS NULL AND tajweed_errors_text IS NOT NULL AND tajweed_errors_text != '')) THEN 1 ELSE 0 END) as corrected_count,

        SUM(CASE WHEN attendance_status = 'present' AND passage_status = 'needs_revisit' THEN 1 ELSE 0 END) as revisit_count

    FROM sessions

    WHERE student_id = ?

    """, (student_id,))

    stats = dict(cursor.fetchone())

    total = stats["total_sessions"] or 0

    present = stats["present_count"] or 0

    rate = round((present / total * 100), 1) if total > 0 else 100.0

    stats["attendance_rate"] = rate

    passed = stats["passed_count"] or 0

    corrected = stats["corrected_count"] or 0

    stats["revisit_count"] = stats["revisit_count"] or 0

    mastery_rate = round(((passed + corrected) / present * 100), 1) if present > 0 else 100.0

    stats["mastery_rate"] = mastery_rate

    # استعلام المواضع التي تحتاج إلى إعادة العرض على الشيخ والتثبيت

    cursor.execute("""

    SELECT sess.id, sess.session_date, sess.surah, sess.to_surah, sess.from_verse, sess.to_verse,

           sess.page_number, sess.juz_number, sess.hizb_number, sess.rub_in_hizb,

           sess.qari, sess.rawi, sess.tareeq, sess.revisit_notes, sess.tajweed_errors_text,

           sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM sessions sess

    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

    WHERE sess.student_id = ? AND sess.attendance_status = 'present' AND sess.passage_status = 'needs_revisit'

    ORDER BY sess.session_date DESC, sess.id DESC

    """, (student_id,))

    revisit_passages = [dict(r) for r in cursor.fetchall()]

    # استعلام المسارات القرائية المسجلة للطالب

    cursor.execute("""

    SELECT * FROM student_reading_paths

    WHERE student_id = ?

    ORDER BY is_primary DESC, id ASC

    """, (student_id,))

    reading_paths = [dict(r) for r in cursor.fetchall()]

    cursor.execute("""

    SELECT ij.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.qiraat_sanad as sheikh_sanad

    FROM ijazahs ij

    LEFT JOIN sheikhs sh ON ij.sheikh_id = sh.id

    WHERE ij.student_id = ?

    ORDER BY ij.date_obtained DESC

    """, (student_id,))

    ijazahs = [dict(r) for r in cursor.fetchall()]

    cursor.execute("""

    SELECT sess.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM sessions sess

    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

    WHERE sess.student_id = ?

    ORDER BY sess.session_date DESC, sess.id DESC LIMIT 30

    """, (student_id,))

    recent_sessions = [dict(r) for r in cursor.fetchall()]

    cursor.execute("""

    SELECT error_rule, category, COUNT(*) as frequency

    FROM session_errors

    WHERE student_id = ?

    GROUP BY error_rule

    ORDER BY frequency DESC

    LIMIT 10

    """, (student_id,))

    frequent_errors = [dict(r) for r in cursor.fetchall()]

    # استعلام الختمات والمراحل القرآنية للطالب

    cursor.execute("""

    SELECT k.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM student_khatmahs k

    LEFT JOIN sheikhs sh ON k.sheikh_id = sh.id

    WHERE k.student_id = ?

    ORDER BY k.khatmah_number DESC, k.completion_date DESC, k.id DESC

    """, (student_id,))

    khatmahs = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return {

        "student": student_data,
        "stats": stats,

        "ijazahs": ijazahs,

        "recent_sessions": recent_sessions,

        "frequent_errors": frequent_errors,

        "revisit_passages": revisit_passages,

        "reading_paths": reading_paths,

        "khatmahs": khatmahs

    }


def record_student_khatmah(data: Dict[str, Any]) -> int:

    """توثيق ختمة تلاوة وعرض للطالب (سواء دون إجازة أو بإجازة) وبدء ختمة جديدة"""

    conn = get_connection()

    cursor = conn.cursor()

    student_id = int(data["student_id"])

    sheikh_id = data.get("sheikh_id")

    if sheikh_id:

        try:

            sheikh_id = int(sheikh_id)

        except (ValueError, TypeError):

            sheikh_id = None

            

    cursor.execute("SELECT COALESCE(MAX(khatmah_number), 0) + 1 FROM student_khatmahs WHERE student_id = ?", (student_id,))

    next_num = cursor.fetchone()[0] or 1

    khatmah_num = data.get("khatmah_number") or next_num

    

    comp_date = data.get("completion_date") or datetime.now().strftime("%Y-%m-%d")

    status = data.get("status") or "completed_no_ijazah"

    status_text = data.get("status_text") or "إتمام ختمة تلاوة وعرض (دون منح إجازة) - توجيه لبدء ختمة جديدة لمزيد من التمكين والإتقان"

    

        # استخراج التحليل التتابعي لفترات القراءة غيباً ونظراً لهذه الختمة
    breakdown_data = analyze_student_khatmah_reading_modes(student_id, khatmah_number=khatmah_num)
    breakdown_json = json.dumps(breakdown_data, ensure_ascii=False)
    qiraat_type_val = data.get("qiraat_type") or ("جمع بالقراءات" if data.get("tareeq") == "جمع" else "رواية مفردة")

    cursor.execute("""
    INSERT INTO student_khatmahs 
    (student_id, khatmah_number, sheikh_id, completion_date, status, status_text, qari, rawi, tareeq, reading_mode, recommendations, notes, reading_mode_summary_json, qiraat_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        student_id,
        khatmah_num,
        sheikh_id,
        comp_date,
        status,
        status_text,
        data.get("qari"),
        data.get("rawi"),
        data.get("tareeq"),
        data.get("reading_mode") or "القراءة نظراً من المصحف",
        data.get("recommendations") or "",
        data.get("notes") or "",
        breakdown_json,
        qiraat_type_val
    ))
    khatmah_id = cursor.lastrowid

    # ربط جلسات هذه الختمة بالمعرف والرقم
    cursor.execute("""
    UPDATE sessions 
    SET khatmah_id = ?, khatmah_number = ?
    WHERE student_id = ? AND (khatmah_id IS NULL OR khatmah_id = ?)
    """, (khatmah_id, khatmah_num, student_id, khatmah_id))

    # زيادة رقم الختمة الحالية للطالب وتجهيز ملفه للختمة الجديدة
    next_khatmah_num = khatmah_num + 1
    cursor.execute("""
    UPDATE students 
    SET current_khatmah_number = ?
    WHERE id = ?
    """, (next_khatmah_num, student_id))

    conn.commit()
    conn.close()
    try:
        refresh_student_academic_number(student_id)
    except Exception:
        pass
    return khatmah_id


def get_student_khatmahs(student_id: int) -> List[Dict[str, Any]]:

    """استعلام جميع الختمات والمراحل الموثقة للطالب"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT k.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM student_khatmahs k

    LEFT JOIN sheikhs sh ON k.sheikh_id = sh.id

    WHERE k.student_id = ?

    ORDER BY k.khatmah_number DESC, k.completion_date DESC, k.id DESC

    """, (student_id,))

    rows = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return rows


def delete_student_khatmah(khatmah_id: int) -> bool:

    """حذف توثيق ختمة للطالب"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("DELETE FROM student_khatmahs WHERE id = ?", (khatmah_id,))

    count = cursor.rowcount

    conn.commit()

    conn.close()

    return count > 0


def get_student_reading_paths(student_id: int) -> List[Dict[str, Any]]:

    """جلب المسارات القرائية المعتمدة لطالب معين"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT * FROM student_reading_paths

    WHERE student_id = ?

    ORDER BY is_primary DESC, id ASC;

    """, (student_id,))

    rows = cursor.fetchall()

    conn.close()

    return [dict(r) for r in rows]


def create_student_reading_path(student_id: int, data: Dict[str, Any]) -> int:

    """إضافة مسار قرائي جديد للطالب"""

    conn = get_connection()

    cursor = conn.cursor()

    

    is_primary = 1 if data.get("is_primary") else 0

    if is_primary:

        # إلغاء المسار الأساسي السابق

        cursor.execute("UPDATE student_reading_paths SET is_primary = 0 WHERE student_id = ?", (student_id,))

        

    cursor.execute("""

    INSERT INTO student_reading_paths (

        student_id, qari, rawi, tareeq, path_display, is_primary, notes

    ) VALUES (?, ?, ?, ?, ?, ?, ?)

    """, (

        student_id,

        data.get("qari", "").strip(),

        data.get("rawi", "").strip(),

        data.get("tareeq", "").strip() or None,

        data.get("path_display", "").strip() or f"رواية {data.get('rawi', '').strip()} عن {data.get('qari', '').strip()}",

        is_primary,

        data.get("notes", "").strip() or None

    ))

    path_id = cursor.lastrowid

    conn.commit()

    conn.close()

    return path_id


def delete_student_reading_path(path_id: int) -> bool:

    """حذف مسار قرائي لطالب"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("DELETE FROM student_reading_paths WHERE id = ?", (path_id,))

    deleted = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return deleted


def set_student_primary_path(student_id: int, qari: str, rawi: str, tareeq: str = None, path_display: str = None, notes: str = None):

    """تحديد المسار القرائي الأساسي المعتمد لختمة الطالب"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("UPDATE student_reading_paths SET is_primary = 0 WHERE student_id = ?", (student_id,))

    

    display = path_display or f"رواية {rawi or ''} عن {qari or ''}".strip()

    clean_rawi = (rawi or "").split("(")[0].strip()

    

    cursor.execute("""

    SELECT id FROM student_reading_paths 

    WHERE student_id = ? AND (

        (qari = ? AND (rawi = ? OR rawi LIKE ? OR ? LIKE '%' || rawi || '%' OR rawi IS NULL OR rawi = ''))

        OR (qari = ? AND qari != '')

    )

    ORDER BY is_primary DESC, id DESC

    LIMIT 1

    """, (student_id, qari or "", rawi or "", f"%{clean_rawi}%", rawi or "", qari or ""))

    row = cursor.fetchone()

    

    if row:

        cursor.execute("""

        UPDATE student_reading_paths 

        SET is_primary = 1, qari = ?, rawi = ?, tareeq = ?, path_display = ?, notes = CASE WHEN ? IS NOT NULL THEN ? ELSE notes END

        WHERE id = ?

        """, (qari or "", rawi or "", tareeq, display, notes, notes, row["id"]))

    else:

        cursor.execute("""

        INSERT INTO student_reading_paths (student_id, qari, rawi, tareeq, path_display, is_primary, notes)

        VALUES (?, ?, ?, ?, ?, 1, ?)

        """, (student_id, qari or "", rawi or "", tareeq, display, notes))

        

    conn.commit()

    conn.close()


def update_student_target_qiraat(student_id: int, target_qiraat: str):

    """تحديث الرواية والقراءة المعتمدة في ملف الطالب"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("UPDATE students SET target_qiraat = ? WHERE id = ?", (target_qiraat, student_id))

    conn.commit()

    conn.close()


def analyze_student_khatmah_reading_modes(student_id: int, khatmah_number: Optional[int] = None, khatmah_id: Optional[int] = None) -> Dict[str, Any]:
    """تحليل فترات القراءة (نظراً وغيباً) تفصيلياً مع المقاطع ونسب الإنجاز للختمة"""
    import json
    conn = get_connection()
    cursor = conn.cursor()

    if khatmah_id:
        cursor.execute("SELECT khatmah_number, reading_mode_summary_json FROM student_khatmahs WHERE id = ?", (khatmah_id,))
        k_row = cursor.fetchone()
        if k_row and k_row["reading_mode_summary_json"]:
            try:
                cached = json.loads(k_row["reading_mode_summary_json"])
                conn.close()
                return cached
            except Exception:
                pass
        if k_row and k_row["khatmah_number"]:
            khatmah_number = k_row["khatmah_number"]

    if not khatmah_number:
        cursor.execute("SELECT current_khatmah_number FROM students WHERE id = ?", (student_id,))
        s_row = cursor.fetchone()
        khatmah_number = s_row["current_khatmah_number"] if s_row and s_row["current_khatmah_number"] else 1

    query = """
    SELECT id, session_date, surah, to_surah, from_verse, to_verse, page_number, juz_number, reading_mode, attendance_status
    FROM sessions
    WHERE student_id = ? AND attendance_status = 'present'
    """
    params = [student_id]
    if khatmah_id:
        query += " AND khatmah_id = ?"
        params.append(khatmah_id)
    else:
        query += " AND (khatmah_number = ? OR (khatmah_number IS NULL AND ? = 1))"
        params.extend([khatmah_number, khatmah_number])

    query += " ORDER BY session_date ASC, id ASC"
    cursor.execute(query, params)
    sessions = cursor.fetchall()
    conn.close()

    total_sessions = len(sessions)
    if total_sessions == 0:
        return {
            "student_id": student_id,
            "khatmah_number": khatmah_number,
            "total_present_sessions": 0,
            "ghaiban_count": 0,
            "nazaran_count": 0,
            "ghaiban_percentage": 0.0,
            "nazaran_percentage": 0.0,
            "intervals": [],
            "summary_text": "لا توجد جلسات تسميع مسجلة لهذه الختمة حتى الآن."
        }

    ghaiban_count = 0
    nazaran_count = 0
    intervals = []
    current_interval = None

    for sess in sessions:
        raw_mode = sess["reading_mode"] or "القراءة نظراً من المصحف"
        mode_type = "غيباً من الحفظ" if ("غيب" in raw_mode) else "نظراً من المصحف"

        if mode_type == "غيباً من الحفظ":
            ghaiban_count += 1
        else:
            nazaran_count += 1

        surah_disp = sess["surah"] or "موضع تلاوة"
        v_num = str(sess["from_verse"] or "")
        pos_str = f"{surah_disp} {v_num}".strip()

        if current_interval is None or current_interval["mode"] != mode_type:
            if current_interval:
                intervals.append(current_interval)
            current_interval = {
                "mode": mode_type,
                "start_date": sess["session_date"],
                "end_date": sess["session_date"],
                "start_position": pos_str,
                "end_position": pos_str,
                "start_surah": sess["surah"] or "",
                "end_surah": sess["to_surah"] or sess["surah"] or "",
                "start_verse": sess["from_verse"] or 1,
                "end_verse": sess["to_verse"] or sess["from_verse"] or 1,
                "session_count": 1
            }
        else:
            current_interval["end_date"] = sess["session_date"]
            current_interval["end_position"] = pos_str
            current_interval["end_surah"] = sess["to_surah"] or sess["surah"] or current_interval["end_surah"]
            current_interval["end_verse"] = sess["to_verse"] or sess["from_verse"] or current_interval["end_verse"]
            current_interval["session_count"] += 1

    if current_interval:
        intervals.append(current_interval)

    ghaiban_pct = round((ghaiban_count / total_sessions) * 100, 1)
    nazaran_pct = round((nazaran_count / total_sessions) * 100, 1)
    summary_text = f"أتم الطالب {ghaiban_pct}% من جلسات الختمة غيباً عن ظهر قلب ({ghaiban_count} جلسة)، و{nazaran_pct}% نظراً من المصحف الشريف ({nazaran_count} جلسة)."

    return {
        "student_id": student_id,
        "khatmah_number": khatmah_number,
        "total_present_sessions": total_sessions,
        "ghaiban_count": ghaiban_count,
        "nazaran_count": nazaran_count,
        "ghaiban_percentage": ghaiban_pct,
        "nazaran_percentage": nazaran_pct,
        "intervals": intervals,
        "summary_text": summary_text
    }


def get_student_activity_report(student_id: int) -> Dict[str, Any]:
    """تقرير نشاط الطالب الشامل والمفصل للشيخ والمقرأة بكافة الختمات ومؤشرات الإتقان"""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    SELECT s.*, sh.name AS sheikh_name, tr.track_name
    FROM students s
    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
    LEFT JOIN sheikh_session_tracks tr ON s.assigned_track_id = tr.id
    WHERE s.id = ?
    """, (student_id,))
    student = cursor.fetchone()
    if not student:
        conn.close()
        return {"error": "الطالب غير موجود"}

    # الختمات المكتملة
    cursor.execute("""
    SELECT k.*, sh.name AS sheikh_name
    FROM student_khatmahs k
    LEFT JOIN sheikhs sh ON k.sheikh_id = sh.id
    WHERE k.student_id = ?
    ORDER BY k.khatmah_number DESC, k.completion_date DESC
    """, (student_id,))
    khatmahs_raw = cursor.fetchall()
    
    khatmahs = []
    for k in khatmahs_raw:
        k_dict = dict(k)
        if k["reading_mode_summary_json"]:
            try:
                k_dict["breakdown"] = json.loads(k["reading_mode_summary_json"])
            except Exception:
                k_dict["breakdown"] = None
        else:
            k_dict["breakdown"] = analyze_student_khatmah_reading_modes(student_id, khatmah_number=k["khatmah_number"], khatmah_id=k["id"])
        khatmahs.append(k_dict)

    curr_khatmah_num = student["current_khatmah_number"] or (len(khatmahs) + 1)
    current_breakdown = analyze_student_khatmah_reading_modes(student_id, khatmah_number=curr_khatmah_num)

    # إحصائيات الحضور والغياب الإجمالية
    cursor.execute("""
    SELECT 
        COUNT(*) AS total_sessions,
        SUM(CASE WHEN attendance_status = 'present' THEN 1 ELSE 0 END) AS present_count,
        SUM(CASE WHEN attendance_status = 'absent' AND (absence_reason IS NULL OR absence_reason LIKE '%بدون عذر%') THEN 1 ELSE 0 END) AS unexcused_absent_count,
        SUM(CASE WHEN attendance_status = 'absent' AND absence_reason IS NOT NULL AND absence_reason NOT LIKE '%بدون عذر%' THEN 1 ELSE 0 END) AS excused_absent_count,
        MIN(session_date) AS first_session_date,
        MAX(session_date) AS last_session_date
    FROM sessions
    WHERE student_id = ?
    """, (student_id,))
    stats_row = cursor.fetchone()

    # الإجازات الموثقة
    cursor.execute("""
    SELECT i.*, sh.name AS sheikh_name
    FROM ijazahs i
    LEFT JOIN sheikhs sh ON i.sheikh_id = sh.id
    WHERE i.student_id = ?
    ORDER BY i.date_obtained DESC
    """, (student_id,))
    ijazahs = [dict(r) for r in cursor.fetchall()]

    conn.close()

    total_s = stats_row["total_sessions"] or 0
    pres_s = stats_row["present_count"] or 0
    att_rate = round((pres_s / total_s * 100), 1) if total_s > 0 else 100.0

    return {
        "student": dict(student),
                "current_khatmah_number": curr_khatmah_num,
        "current_khatmah_breakdown": current_breakdown,
        "completed_khatmahs": khatmahs,
        "ijazahs": ijazahs,
        "statistics": {
            "total_sessions": total_s,
            "present_count": pres_s,
            "unexcused_absent_count": stats_row["unexcused_absent_count"] or 0,
            "excused_absent_count": stats_row["excused_absent_count"] or 0,
            "attendance_rate": att_rate,
            "first_session_date": stats_row["first_session_date"],
            "last_session_date": stats_row["last_session_date"]
        }
    }


def get_student_guardian_summary(student_id: int) -> Dict[str, Any]:
    """توليد ملخص متابعة مختصر ومرتب لولي الأمر والطالب جاهز للمشاركة عبر WhatsApp والطباعة"""
    report = get_student_activity_report(student_id)
    if report.get("error"):
        return report

    stu = report.get("student") or {}
    stats = report.get("statistics") or {}
    khatmahs = report.get("completed_khatmahs") or []
    ijazahs = report.get("ijazahs") or []

    conn = get_connection()
    try:
        cur = conn.cursor()
        latest_row = cur.execute("""
            SELECT session_date, surah, to_surah, from_verse, to_verse, page_number,
                   grade, reading_mode, tajweed_errors_text, revisit_notes
            FROM sessions
            WHERE student_id = ? AND attendance_status = 'present' AND surah IS NOT NULL AND TRIM(surah) != ''
            ORDER BY session_date DESC, id DESC
            LIMIT 1
        """, (student_id,)).fetchone()
        latest_session = dict(latest_row) if latest_row else None
    finally:
        conn.close()

    # بناء نص الملخص المنسق للمشاركة عبر WhatsApp
    lines = [
        "📖 *تقرير متابعة الطالب — مقرأة التبيان لعلوم القرآن*",
        "━━━━━━━━━━━━━━━━━━━━",
        f"👤 *الطالب:* {stu.get('name', '-')}",
    ]
    if stu.get("sheikh_name"):
        lines.append(f"🕌 *المقرئ المشرف:* {stu.get('sheikh_name')}")
    if stu.get("target_qiraat"):
        lines.append(f"📜 *الرواية/المسار:* {stu.get('target_qiraat')}")

    lines.append("")
    lines.append("📊 *مؤشرات الحضور والإنجاز:*")
    lines.append(f"• إجمالي الجلسات: {stats.get('total_sessions', 0)} (حضور: {stats.get('present_count', 0)} | نسبة الالتزام: {stats.get('attendance_rate', 100)}%)")
    lines.append(f"• الختمة الحالية: رقم {report.get('current_khatmah_number', 1)} | الختمات المتمّة: {len(khatmahs)} | الإجازات: {len(ijazahs)}")

    if latest_session:
        lines.append("")
        lines.append("📌 *آخر تسميع مسجّل:*")
        to_s = f" ← {latest_session['to_surah']}" if latest_session.get("to_surah") and latest_session["to_surah"] != latest_session.get("surah") else ""
        verses = ""
        if latest_session.get("from_verse") and latest_session.get("to_verse"):
            verses = f" (الآيات {latest_session['from_verse']} - {latest_session['to_verse']})"
        lines.append(f"• التاريخ: {latest_session.get('session_date', '-')}")
        lines.append(f"• الموضع: {latest_session.get('surah', '-')}{to_s}{verses}")
        if latest_session.get("grade"):
            lines.append(f"• التقدير: {latest_session.get('grade')}")
        if latest_session.get("revisit_notes"):
            lines.append(f"• ملاحظة المراجعة: {latest_session.get('revisit_notes')}")

    lines.append("━━━━━━━━━━━━━━━━━━━━")
    lines.append("نسأل الله أن يبارك في حفظه وتلاوته ويجعله من أهل القرآن.")

    return {
        "student": {
            "id": stu.get("id"),
            "name": stu.get("name"),
            "phone": stu.get("phone"),
            "sheikh_name": stu.get("sheikh_name"),
            "target_qiraat": stu.get("target_qiraat"),
        },
        "statistics": stats,
        "current_khatmah_number": report.get("current_khatmah_number", 1),
        "completed_khatmahs_count": len(khatmahs),
        "ijazahs_count": len(ijazahs),
        "latest_session": latest_session,
        "whatsapp_text": "\n".join(lines),
    }

