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

def _compute_student_k_j(cursor: sqlite3.Cursor, student_id: int) -> Tuple[int, int, int]:
    """
    حساب دقيق لكل طالب:
    - k_count: عدد الختمات المكتملة (status != 'in_progress') بغض النظر أُجيز أم لم يُجز.
    - j_count: عدد الإجازات الفعلي = الحد الأقصى بين جدول ijazahs والختمات الموثّقة بـ completed_with_ijazah.
    - curr_k_num: رقم الختمة الجارية (إن وُجد سجل in_progress يؤخذ رقمه، وإلا MAX(khatmah_number) + 1).
    """
    cursor.execute(
        "SELECT khatmah_number, status FROM student_khatmahs WHERE student_id = ? ORDER BY khatmah_number ASC, id ASC",
        (student_id,),
    )
    k_rows = cursor.fetchall()
    completed_count = 0
    khatmah_ijazah_count = 0
    in_progress_num = None
    max_num = 0
    for kr in k_rows:
        st = (kr["status"] or "").strip()
        kn = int(kr["khatmah_number"] or 0)
        if kn > max_num:
            max_num = kn
        if st == "in_progress":
            in_progress_num = kn if kn > 0 else (max_num + 1)
        else:
            completed_count += 1
            if st == "completed_with_ijazah":
                khatmah_ijazah_count += 1
    cursor.execute("SELECT COUNT(*) FROM ijazahs WHERE student_id = ?", (student_id,))
    jr = cursor.fetchone()
    ij_table_count = int(jr[0]) if jr else 0
    j_count = max(ij_table_count, khatmah_ijazah_count)
    min_next = completed_count + 1
    if in_progress_num is not None:
        curr_k_num = max(min_next, in_progress_num)
    else:
        curr_k_num = max(min_next, max_num + 1 if max_num > 0 else 1)
    return completed_count, j_count, curr_k_num

def _extract_two_digit_year(date_val: Any, fallback: str) -> str:
    if date_val:
        m = re.search(r'\b(19\d\d|20\d\d)\b', str(date_val))
        if m:
            return m.group(1)[-2:]
    return fallback

def resequence_all_students_by_enrollment(sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:
    """
    إعادة ترقيم طلاب كل مقرئ ترقيماً تسلسلياً ذرياً على مرحلتين (BEGIN IMMEDIATE) لمنع أي تصادم UNIQUE:
    - الطلاب النشطون (is_deleted = 0) يُرتّبون حصراً حسب تاريخ الانتساب التصاعدي (enrollment_date ASC, created_at ASC, id ASC).
    - المحذوفون ناعماً (is_deleted = 1) يُعزلون بصيغة DEL-{id}-... كي لا يزاحموا تسلسل النشطين.
    - يتضمن التحديث سنة الانتساب وسنة الميلاد والحرفين والتسلسل وK (الختمات المكتملة) وJ (الإجازات) وcurrent_khatmah_number.
    """
    import datetime
    conn = get_connection()
    conn.isolation_level = None
    cursor = conn.cursor()
    updated_records: List[Dict[str, Any]] = []
    cur_yy = str(datetime.datetime.now().year)[-2:]
    try:
        cursor.execute("BEGIN IMMEDIATE")
        if sheikh_id is not None:
            sheikh_groups: List[Optional[int]] = [sheikh_id]
        else:
            cursor.execute("SELECT DISTINCT assigned_sheikh_id FROM students ORDER BY assigned_sheikh_id ASC")
            sheikh_groups = [r[0] for r in cursor.fetchall()]
        for sh_id in sheikh_groups:
            if sh_id is None:
                cursor.execute(
                    """
                    SELECT id, name, dob, enrollment_date, created_at, is_deleted
                    FROM students
                    WHERE assigned_sheikh_id IS NULL
                    ORDER BY is_deleted ASC,
                             COALESCE(NULLIF(TRIM(enrollment_date), ''), SUBSTR(created_at, 1, 10), '2099-12-31') ASC,
                             created_at ASC, id ASC
                    """
                )
            else:
                cursor.execute(
                    """
                    SELECT id, name, dob, enrollment_date, created_at, is_deleted
                    FROM students
                    WHERE assigned_sheikh_id = ?
                    ORDER BY is_deleted ASC,
                             COALESCE(NULLIF(TRIM(enrollment_date), ''), SUBSTR(created_at, 1, 10), '2099-12-31') ASC,
                             created_at ASC, id ASC
                    """,
                    (sh_id,),
                )
            students = cursor.fetchall()
            if not students:
                continue

            # المرحلة 1: إخلاء الفضاء بأرقام مؤقتة فريدة مضمونة
            for s in students:
                cursor.execute("UPDATE students SET student_number = ? WHERE id = ?", (f"TMP-RESEQ-{s['id']}", s["id"]))

            # المرحلة 2: الكتابة النهائية للنشطين بالتسلسل الزمني وعزل المحذوفين
            active_rank = 0
            for s in students:
                enr = s["enrollment_date"] or (s["created_at"][:10] if s["created_at"] else "")
                enr_yy = _extract_two_digit_year(enr, cur_yy)
                dob_yy = _extract_two_digit_year(s["dob"], "00")
                init = extract_student_initials(s["name"])
                k_cnt, j_cnt, curr_k_num = _compute_student_k_j(cursor, s["id"])
                if int(s["is_deleted"] or 0) == 1:
                    new_num = f"DEL-{s['id']}-{enr_yy}{dob_yy}-{init}"
                    rank_val = 0
                else:
                    active_rank += 1
                    rank_val = active_rank
                    new_num = f"{enr_yy}{dob_yy}-{init}-{active_rank:03d}-K{k_cnt}-J{j_cnt}"
                cursor.execute(
                    "UPDATE students SET student_number = ?, current_khatmah_number = ? WHERE id = ?",
                    (new_num, curr_k_num, s["id"]),
                )
                updated_records.append({
                    "id": s["id"],
                    "name": s["name"],
                    "sheikh_id": sh_id,
                    "rank": rank_val,
                    "new_student_number": new_num,
                    "current_khatmah_number": curr_k_num,
                })
        cursor.execute("COMMIT")
    except Exception:
        try:
            cursor.execute("ROLLBACK")
        except Exception:
            pass
        raise
    finally:
        conn.close()
    return updated_records

def ensure_all_students_academic_numbers(conn=None, sheikh_id: Optional[int] = None) -> bool:
    """
    فحص ذاتي تلقائي (Self-Healing Check):
    يتحقق من وجود أي طالب نشط برقم مفقود أو فارغ أو قديم (مثل STU-xxxx) أو غير مطابق للنمط الأكاديمي المعتمد.
    """
    close_at_end = False
    if conn is None:
        conn = get_connection()
        close_at_end = True
    cursor = conn.cursor()
    try:
        cursor.execute("""
            SELECT id FROM students
            WHERE is_deleted = 0
              AND (student_number IS NULL 
                OR student_number = ''
                OR student_number LIKE 'STU-%'
                OR student_number LIKE 'TMP-RESEQ-%'
                OR student_number NOT GLOB '[0-9][0-9][0-9][0-9]-[A-Za-z][A-Za-z]-[0-9][0-9][0-9]-K*-J*')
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
    تحديث شامل ودقيق للرقم الأكاديمي (سنة الانتساب، سنة الميلاد، الحرفين، التسلسل، K، J)
    ورقم الختمة الجارية (current_khatmah_number) للطالب.
    """
    if not student_id:
        return None
    try:
        import datetime
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT name, dob, enrollment_date, created_at, student_number, assigned_sheikh_id, is_deleted FROM students WHERE id = ?",
            (student_id,),
        )
        row = cursor.fetchone()
        if not row:
            conn.close()
            return None
        if int(row["is_deleted"] or 0) == 1:
            conn.close()
            return row["student_number"]
        k_cnt, j_cnt, curr_k_num = _compute_student_k_j(cursor, student_id)
        cur_yy = str(datetime.datetime.now().year)[-2:]
        enr = row["enrollment_date"] or (row["created_at"][:10] if row["created_at"] else "")
        enr_yy = _extract_two_digit_year(enr, cur_yy)
        dob_yy = _extract_two_digit_year(row["dob"], "00")
        init = extract_student_initials(row["name"])
        current_num = row["student_number"] or ""
        m = re.match(r'^(\d{4})-([A-Za-z]{2})-(\d{2,3})(?:-K\d+-J\d+)?$', current_num)
        if m:
            seq = int(m.group(3))
            new_num = f"{enr_yy}{dob_yy}-{init}-{seq:03d}-K{k_cnt}-J{j_cnt}"
        else:
            conn.close()
            resequence_all_students_by_enrollment(sheikh_id=row["assigned_sheikh_id"])
            c2 = get_connection()
            r2 = c2.execute("SELECT student_number FROM students WHERE id = ?", (student_id,)).fetchone()
            c2.close()
            return r2["student_number"] if r2 else None
        try:
            cursor.execute(
                "UPDATE students SET student_number = ?, current_khatmah_number = ? WHERE id = ?",
                (new_num, curr_k_num, student_id),
            )
            conn.commit()
            conn.close()
            return new_num
        except sqlite3.IntegrityError:
            conn.close()
            resequence_all_students_by_enrollment(sheikh_id=row["assigned_sheikh_id"])
            c2 = get_connection()
            r2 = c2.execute("SELECT student_number FROM students WHERE id = ?", (student_id,)).fetchone()
            c2.close()
            return r2["student_number"] if r2 else None
    except Exception as e:
        print(f"Error refreshing student academic number: {e}")
        return None

def sync_student_khatmah_and_academic_state(student_id: int) -> Optional[str]:
    """مزامنة فورية لرقم الختمة الجارية والرقم الأكاديمي بعد أي تعديل أو حذف في الختمات أو الإجازات."""
    return refresh_student_academic_number(student_id)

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

class DuplicateStudentError(Exception):
    """استثناء مُنظّم لمنع تسجيل نفس الطالب برقم أكاديمي ثانٍ"""
    def __init__(self, level: str, message: str, existing: dict):
        super().__init__(message)
        self.level = level
        self.message = message
        self.existing = existing

def _norm_ar_identity(text: str) -> str:
    if not text:
        return ""
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", str(text))
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا").replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"\s+", " ", s).strip().lower()

def _norm_phone_identity(phone: str) -> str:
    if not phone:
        return ""
    digits = re.sub(r"\D+", "", str(phone))
    if digits.startswith("00"):
        digits = digits[2:]
    return digits

def _find_duplicate_student_for_sheikh(conn, sheikh_id: int, name: str, phone: str, email: str, dob: str, nationality: str, country: str):
    """
    حارس منع التكرار ثنائي المستوى (النشطون + مطويّو القيد في الأرشيف):
    - Hard Block: تطابق رقم الهاتف، أو البريد الإلكتروني، أو الاسم الكامل مع تاريخ الميلاد/الجنسية/البلد.
    - Soft Guard: تطابق الاسم المجرّد فقط دون تطابق معرّف فريد.
    """
    from encryption_utils import decrypt_field_value
    nm_in = _norm_ar_identity(name)
    ph_in = _norm_phone_identity(phone)
    em_in = (email or "").strip().lower()
    dob_in = (dob or "").strip()[:10]
    nat_in = _norm_ar_identity(nationality)
    cnt_in = _norm_ar_identity(country)
    in_tokens = [t for t in nm_in.split(" ") if t]
    cur = conn.cursor()
    cur.execute(
        "SELECT id, name, student_number, phone, email, dob, nationality, country, COALESCE(is_deleted, 0) AS is_deleted, deletion_reason "
        "FROM students WHERE assigned_sheikh_id = ? ORDER BY COALESCE(is_deleted, 0) ASC, id ASC",
        (int(sheikh_id),),
    )
    soft_candidate = None
    for r in cur.fetchall():
        ex_name_raw = decrypt_field_value(r[1] or "")
        ex_name = _norm_ar_identity(ex_name_raw)
        ex_phone = _norm_phone_identity(decrypt_field_value(r[3] or ""))
        ex_email = decrypt_field_value(r[4] or "").strip().lower()
        ex_dob = (r[5] or "").strip()[:10]
        ex_nat = _norm_ar_identity(r[6] or "")
        ex_cnt = _norm_ar_identity(r[7] or "")
        is_arch = bool(int(r[8] or 0) == 1)
        del_reason = (r[9] or "").strip()
        def _pack(level: str, reason: str):
            status_txt = "مطوي القيد في ديوان الأرشيف" if is_arch else "نشط في القائمة الحالية"
            return {
                "level": level,
                "message": f"الطالب «{ex_name_raw}» مسجّل مسبقاً ({status_txt}) برقم أكاديمي ({r[2]}) — {reason}.",
                "existing": {
                    "id": int(r[0]),
                    "name": ex_name_raw,
                    "student_number": r[2] or "",
                    "is_archived": is_arch,
                    "deletion_reason": del_reason,
                    "match_reason": reason,
                },
            }

        # 1. Hard Block: تطابق رقم الهاتف
        if len(ph_in) >= 7 and len(ex_phone) >= 7 and (ph_in == ex_phone or ph_in[-9:] == ex_phone[-9:]):
            return _pack("hard", "تطابق رقم الهاتف")

        # 2. Hard Block: تطابق البريد الإلكتروني
        if em_in and "@" in em_in and ex_email and em_in == ex_email:
            return _pack("hard", "تطابق البريد الإلكتروني")

        # 3. تطابق الاسم المطبّع
        if nm_in and ex_name and nm_in == ex_name:
            same_dob = bool(dob_in and ex_dob and dob_in == ex_dob)
            same_nat = bool(nat_in and ex_nat and nat_in == ex_nat)
            same_cnt = bool(cnt_in and ex_cnt and cnt_in == ex_cnt)
            # Hard Block عند تطابق الاسم الكامل مع تاريخ الميلاد أو الجنسية+البلد أو اسم ثلاثي مع البلد/الجنسية
            if same_dob or (same_nat and same_cnt) or (len(in_tokens) >= 3 and (same_nat or same_cnt)):
                return _pack("hard", "تطابق الاسم الكامل وبيانات الهوية")
            if soft_candidate is None:
                soft_candidate = _pack("soft", "تشابه الاسم")
    return soft_candidate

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

    # حارس منع تسجيل نفس الطالب برقم أكاديمي ثانٍ (يشمل النشطين ومطويّي القيد في الأرشيف)
    if not data.get("_skip_duplicate_check"):
        dup = _find_duplicate_student_for_sheikh(
            conn,
            assigned_sheikh_id,
            _clean(data.get("name")),
            _clean(data.get("phone")),
            _clean(data.get("email")),
            dob,
            _clean(data.get("nationality")),
            _clean(data.get("country")),
        )
        if dup:
            if dup["level"] == "hard" or not bool(data.get("allow_homonym")):
                conn.close()
                raise DuplicateStudentError(dup["level"], dup["message"], dup["existing"])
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
    if updated:
        try:
            # إعادة الترقيم التسلسلي للمقرئ تلقائياً لضمان مطابقة سنة الانتساب وسنة الميلاد والتسلسل الزمني
            resequence_all_students_by_enrollment(sheikh_id=assigned_sheikh_id)
        except Exception:
            try:
                refresh_student_academic_number(student_id)
            except Exception:
                pass
    return updated

def update_student_standing_excuse(
    student_id: int,
    standing_excuse_type: Optional[str] = None,
    standing_excuse_reason: Optional[str] = None,
) -> Dict[str, Any]:
    """تحديث حالة العذر الاستثنائي المعتمد للطالب فقط بأمان دون المساس ببقية بياناته."""
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id, name, assigned_sheikh_id FROM students WHERE id = ? AND is_deleted = 0", (student_id,))
        stu_row = cursor.fetchone()
        if not stu_row:
            return {"updated": False}
        active_sh = get_current_sheikh_id()
        if active_sh is not None and stu_row["assigned_sheikh_id"] != active_sh:
            raise PermissionError("لا يمكنك تعديل العذر الاستثنائي لطالب يتبع لمقرئ آخر")
        raw_type = str(standing_excuse_type or "").strip()
        if raw_type in ("permanent", "until_next_session"):
            clean_type = raw_type
            clean_reason = str(standing_excuse_reason or "").strip() or None
            clean_date = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        else:
            clean_type = None
            clean_reason = None
            clean_date = None
        now_iso = datetime.datetime.now().isoformat(timespec="seconds")
        cursor.execute(
            """
            UPDATE students
            SET standing_excuse_type = ?,
                standing_excuse_reason = ?,
                standing_excuse_date = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (clean_type, clean_reason, clean_date, now_iso, student_id),
        )
        conn.commit()
        return {
            "updated": cursor.rowcount > 0,
            "student_id": student_id,
            "standing_excuse_type": clean_type,
            "standing_excuse_reason": clean_reason,
            "standing_excuse_date": clean_date,
        }
    finally:
        conn.close()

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
    if updated:
        try:
            # إعادة الترقيم التسلسلي للمقرئ تلقائياً لضمان مطابقة سنة الانتساب وسنة الميلاد والتسلسل الزمني
            resequence_all_students_by_enrollment(sheikh_id=assigned_sheikh_id)
        except Exception:
            try:
                refresh_student_academic_number(student_id)
            except Exception:
                pass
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

    SELECT s.id, s.name, s.enrollment_date, s.restored_at, s.created_at, s.standing_excuse_type,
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
        created_at = stu["created_at"]
        last_present = stu["last_present_date"]

        # صمام أمان الإضافة/الاستيراد والاستعادة: مهلة 30 يوماً لا يُؤرشف فيها الطالب تلقائياً
        in_grace_period = False
        for grace_ts in (restored_at, created_at):
            if grace_ts:
                try:
                    grace_dt = datetime.datetime.strptime(str(grace_ts).strip()[:10], "%Y-%m-%d").date()
                    if (today_dt - grace_dt).days < 30:
                        in_grace_period = True
                        break
                except Exception:
                    pass
        if in_grace_period:
            continue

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
    status = (data.get("status") or "completed_no_ijazah").strip()
    is_in_progress = (status == "in_progress")

    # حارس حتمي: الختمة الجارية لا يجوز أن تحمل تاريخ إتمام أبداً (سلسلة فارغة لاحترام قيد NOT NULL في الجدول)
    raw_comp = str(data.get("completion_date") or "").strip()
    comp_date = "" if is_in_progress else (raw_comp or datetime.datetime.now().strftime("%Y-%m-%d"))
    start_date = data.get("start_date") or None
    status_text = data.get("status_text") or (
        "ختمة قيد القراءة" if is_in_progress
        else "إتمام ختمة تلاوة وعرض (دون منح إجازة) - توجيه لبدء ختمة جديدة لمزيد من التمكين والإتقان"
    )

    # استخراج التحليل التتابعي لفترات القراءة غيباً ونظراً لهذه الختمة
    breakdown_data = analyze_student_khatmah_reading_modes(student_id, khatmah_number=khatmah_num)
    breakdown_json = json.dumps(breakdown_data, ensure_ascii=False)
    qiraat_type_val = data.get("qiraat_type") or ("جمع بالقراءات" if data.get("tareeq") == "جمع" else "رواية مفردة")
    reading_mode_val = (data.get("reading_mode") or "القراءة نظراً من المصحف").strip()
    ghaiban_surah = str(data.get("ghaiban_until_surah") or "").strip() or None
    raw_g_ayah = data.get("ghaiban_until_ayah")
    ghaiban_ayah = None
    if raw_g_ayah not in (None, "", 0, "0"):
        try:
            parsed_ay = int(raw_g_ayah)
            if parsed_ay > 0:
                ghaiban_ayah = parsed_ay
        except (TypeError, ValueError):
            ghaiban_ayah = None

    # عند إتمام الختمة الجارية: توريث توثيق التحوّل (غيباً إلى الآية ... من سورة ... ثم نظراً) إن وُجد في سجلها الجاري
    if not is_in_progress and not data.get("is_historical_import"):
        cursor.execute(
            """
            SELECT id, reading_mode, ghaiban_until_surah, ghaiban_until_ayah
            FROM student_khatmahs
            WHERE student_id = ? AND status = 'in_progress'
            ORDER BY khatmah_number DESC, id DESC
            LIMIT 1
            """,
            (student_id,),
        )
        active_ip = cursor.fetchone()
        if active_ip:
            ip_rm = str(active_ip["reading_mode"] or "")
            if ("غيب" in ip_rm and "نظر" in ip_rm) and not ("غيب" in reading_mode_val and "نظر" in reading_mode_val):
                reading_mode_val = ip_rm
            if not ghaiban_surah and active_ip["ghaiban_until_surah"]:
                ghaiban_surah = active_ip["ghaiban_until_surah"]
            if ghaiban_ayah is None and active_ip["ghaiban_until_ayah"]:
                ghaiban_ayah = active_ip["ghaiban_until_ayah"]

    if not ("غيب" in reading_mode_val and "نظر" in reading_mode_val):
        ghaiban_surah = None
        ghaiban_ayah = None

    cursor.execute("""
    INSERT INTO student_khatmahs 
    (student_id, khatmah_number, sheikh_id, start_date, completion_date, status, status_text, qari, rawi, tareeq, reading_mode, ghaiban_until_surah, ghaiban_until_ayah, recommendations, notes, reading_mode_summary_json, qiraat_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        student_id,
        khatmah_num,
        sheikh_id,
        start_date,
        comp_date,
        status,
        status_text,
        data.get("qari"),
        data.get("rawi"),
        data.get("tareeq"),
        reading_mode_val,
        ghaiban_surah,
        ghaiban_ayah,
        data.get("recommendations") or "",
        data.get("notes") or "",
        breakdown_json,
        qiraat_type_val
    ))
    khatmah_id = cursor.lastrowid

    # ربط جلسات هذه الختمة غير المربوطة فقط (يُتخطّى عند الاستيراد التاريخي لحماية الجلسات الحديثة)
    if not data.get("is_historical_import"):
        cursor.execute("""
        UPDATE sessions 
        SET khatmah_id = ?, khatmah_number = ?
        WHERE student_id = ? AND (khatmah_id IS NULL OR khatmah_id = ?)
        """, (khatmah_id, khatmah_num, student_id, khatmah_id))

    # إعادة حساب رقم الختمة الحالية حتمياً من الختمات المكتملة فقط (الختمة الجارية لا ترفع الرقم)
    cursor.execute("""
    SELECT COUNT(*) FROM student_khatmahs
    WHERE student_id = ?
      AND COALESCE(status, '') != 'in_progress'
      AND completion_date IS NOT NULL
      AND TRIM(completion_date) != ''
    """, (student_id,))
    completed_cnt = int(cursor.fetchone()[0] or 0)
    next_khatmah_num = completed_cnt + 1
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

def update_student_khatmah(khatmah_id: int, data: Dict[str, Any]) -> bool:
    """تعديل كافة بيانات ختمة مسجلة للطالب بأمان."""
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM student_khatmahs WHERE id = ?", (khatmah_id,))
        existing = cursor.fetchone()
        if not existing:
            return False
        def _val(key: str, default_val: Any) -> Any:
            if key in data and data[key] is not None:
                v = data[key]
                return v.strip() if isinstance(v, str) else v
            return default_val
        khatmah_num = existing["khatmah_number"]
        if data.get("khatmah_number") is not None and str(data.get("khatmah_number")).strip() != "":
            try:
                khatmah_num = int(data["khatmah_number"])
            except (TypeError, ValueError):
                pass
        sheikh_id = existing["sheikh_id"]
        if "sheikh_id" in data:
            raw_sh = data.get("sheikh_id")
            if raw_sh in (None, "", 0, "0"):
                sheikh_id = None
            else:
                try:
                    sheikh_id = int(raw_sh)
                except (TypeError, ValueError):
                    pass
        status = _val("status", existing["status"] or "completed_no_ijazah")
        status_text = _val("status_text", existing["status_text"] or (
            "إتمام مع منح الإجازة بالسند المتصل" if status == "completed_with_ijazah" else "إتمام ختمة تلاوة وعرض (دون منح إجازة)"
        ))
        reading_mode_summary_json = existing["reading_mode_summary_json"]
        if "reading_path_summary" in data:
            custom_path_txt = str(data.get("reading_path_summary") or "").strip()
            if custom_path_txt:
                reading_mode_summary_json = json.dumps({"custom_summary_text": custom_path_txt}, ensure_ascii=False)
            else:
                reading_mode_summary_json = None
        reading_mode_val = _val("reading_mode", existing["reading_mode"])
        is_mixed_mode = ("غيب" in str(reading_mode_val or "") and "نظر" in str(reading_mode_val or ""))
        existing_cols = existing.keys()
        if is_mixed_mode:
            if "ghaiban_until_surah" in data:
                ghaiban_until_surah = str(data.get("ghaiban_until_surah") or "").strip() or None
            else:
                ghaiban_until_surah = existing["ghaiban_until_surah"] if "ghaiban_until_surah" in existing_cols else None
            if "ghaiban_until_ayah" in data:
                raw_ay = data.get("ghaiban_until_ayah")
                ghaiban_until_ayah = None
                if raw_ay not in (None, "", 0, "0"):
                    try:
                        parsed_ay = int(raw_ay)
                        if parsed_ay > 0:
                            ghaiban_until_ayah = parsed_ay
                    except (TypeError, ValueError):
                        ghaiban_until_ayah = None
            else:
                ghaiban_until_ayah = existing["ghaiban_until_ayah"] if "ghaiban_until_ayah" in existing_cols else None
        else:
            ghaiban_until_surah = None
            ghaiban_until_ayah = None

        cursor.execute(
            """
            UPDATE student_khatmahs
            SET khatmah_number = ?,
                sheikh_id = ?,
                start_date = ?,
                completion_date = ?,
                status = ?,
                status_text = ?,
                qari = ?,
                rawi = ?,
                tareeq = ?,
                qiraat_type = ?,
                reading_mode = ?,
                ghaiban_until_surah = ?,
                ghaiban_until_ayah = ?,
                reading_mode_summary_json = ?,
                recommendations = ?,
                notes = ?
            WHERE id = ?
            """,
            (
                khatmah_num,
                sheikh_id,
                _val("start_date", existing["start_date"]),
                _val("completion_date", existing["completion_date"] or ""),
                status,
                status_text,
                _val("qari", existing["qari"]),
                _val("rawi", existing["rawi"]),
                _val("tareeq", existing["tareeq"]),
                _val("qiraat_type", existing["qiraat_type"]),
                reading_mode_val,
                ghaiban_until_surah,
                ghaiban_until_ayah,
                reading_mode_summary_json,
                _val("recommendations", existing["recommendations"]),
                _val("notes", existing["notes"]),
                khatmah_id,
            ),
        )
        # المزامنة العكسية (الختمة الجارية فقط -> الواجهة الرئيسية): لا تمسّ الختمات المكتملة السابقة
        if status == "in_progress" and reading_mode_val:
            active_stu_mode = (
                "القراءة غيباً من الحفظ"
                if ("غيب" in str(reading_mode_val) and "نظر" not in str(reading_mode_val))
                else "القراءة نظراً من المصحف"
            )
            cursor.execute(
                "UPDATE students SET reading_mode = ? WHERE id = ?",
                (active_stu_mode, existing["student_id"]),
            )
        conn.commit()
        updated_flag = cursor.rowcount > 0
        student_id_ref = existing["student_id"]
    finally:
        conn.close()
    if updated_flag and student_id_ref:
        try:
            sync_student_khatmah_and_academic_state(student_id_ref)
        except Exception:
            pass
    return updated_flag


MIXED_GHAIBAN_NAZARAN_MODE = "القراءة غيباً من الحفظ ثم إكمالاً نظراً من المصحف"


def sync_student_reading_mode_transition(
    student_id: int,
    new_mode: str,
    document_mixed: bool = False,
    ghaiban_until_surah: Optional[str] = None,
    ghaiban_until_ayah: Optional[int] = None,
    sheikh_id: Optional[int] = None,
) -> Dict[str, Any]:
    """
    مزامنة تغيير طريقة القراءة من الواجهة الرئيسية مع سجل الطالب والختمة الجارية (in_progress) فقط
    دون المساس بالختمات التاريخية المكتملة.
    """
    clean_mode = (
        "القراءة غيباً من الحفظ"
        if ("غيب" in str(new_mode or "") and "نظر" not in str(new_mode or ""))
        else "القراءة نظراً من المصحف"
    )
    surah_val = str(ghaiban_until_surah or "").strip() or None
    ayah_val = None
    if ghaiban_until_ayah not in (None, "", 0, "0"):
        try:
            parsed = int(ghaiban_until_ayah)
            if parsed > 0:
                ayah_val = parsed
        except (TypeError, ValueError):
            ayah_val = None

    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "SELECT id, assigned_sheikh_id, target_qiraat, current_khatmah_number FROM students WHERE id = ?",
            (student_id,),
        )
        stu = cursor.fetchone()
        if not stu:
            return {"updated": False, "error": "الطالب غير موجود"}

        # 1. تحديث طريقة القراءة النشطة للطالب في الواجهة الرئيسية
        cursor.execute("UPDATE students SET reading_mode = ? WHERE id = ?", (clean_mode, student_id))

        # 2. البحث عن الختمة الجارية (in_progress) فقط
        cursor.execute(
            """
            SELECT id, khatmah_number, reading_mode, ghaiban_until_surah, ghaiban_until_ayah
            FROM student_khatmahs
            WHERE student_id = ? AND status = 'in_progress'
            ORDER BY khatmah_number DESC, id DESC
            LIMIT 1
            """,
            (student_id,),
        )
        ip_row = cursor.fetchone()

        khatmah_id = None
        khatmah_mode_saved = None

        if document_mixed and clean_mode == "القراءة نظراً من المصحف":
            khatmah_mode_saved = MIXED_GHAIBAN_NAZARAN_MODE
            if ip_row:
                khatmah_id = ip_row["id"]
                cursor.execute(
                    """
                    UPDATE student_khatmahs
                    SET reading_mode = ?, ghaiban_until_surah = ?, ghaiban_until_ayah = ?
                    WHERE id = ?
                    """,
                    (khatmah_mode_saved, surah_val, ayah_val, khatmah_id),
                )
            else:
                # إنشاء سجل ختمة جارية تلقائياً حتى لا يضيع توثيق التحوّل (غيباً إلى الآية ... من سورة ...)
                eff_sheikh = sheikh_id or stu["assigned_sheikh_id"]
                cursor.execute(
                    "SELECT qari, rawi, tareeq FROM student_reading_paths WHERE student_id = ? ORDER BY is_primary DESC, id DESC LIMIT 1",
                    (student_id,),
                )
                path_row = cursor.fetchone()
                qari_v = path_row["qari"] if path_row else None
                rawi_v = path_row["rawi"] if path_row else (stu["target_qiraat"] or None)
                tareeq_v = path_row["tareeq"] if path_row else None
                cursor.execute(
                    """
                    SELECT MIN(session_date) FROM sessions
                    WHERE student_id = ? AND attendance_status = 'present' AND khatmah_id IS NULL
                    """,
                    (student_id,),
                )
                first_sess_date = (cursor.fetchone()[0] or datetime.datetime.now().strftime("%Y-%m-%d"))
                curr_k_num = int(stu["current_khatmah_number"] or 1)
                cursor.execute(
                    """
                    INSERT INTO student_khatmahs
                    (student_id, khatmah_number, sheikh_id, start_date, completion_date, status, status_text, qari, rawi, tareeq, reading_mode, ghaiban_until_surah, ghaiban_until_ayah, recommendations, notes)
                    VALUES (?, ?, ?, ?, '', 'in_progress', 'ختمة قيد القراءة', ?, ?, ?, ?, ?, ?, '', '')
                    """,
                    (
                        student_id,
                        curr_k_num,
                        eff_sheikh,
                        first_sess_date,
                        qari_v,
                        rawi_v,
                        tareeq_v,
                        khatmah_mode_saved,
                        surah_val,
                        ayah_val,
                    ),
                )
                khatmah_id = cursor.lastrowid
        else:
            khatmah_mode_saved = clean_mode
            if ip_row:
                khatmah_id = ip_row["id"]
                cursor.execute(
                    """
                    UPDATE student_khatmahs
                    SET reading_mode = ?, ghaiban_until_surah = NULL, ghaiban_until_ayah = NULL
                    WHERE id = ?
                    """,
                    (clean_mode, khatmah_id),
                )

        conn.commit()
        return {
            "updated": True,
            "student_reading_mode": clean_mode,
            "khatmah_id": khatmah_id,
            "khatmah_reading_mode": khatmah_mode_saved,
            "ghaiban_until_surah": surah_val if document_mixed else None,
            "ghaiban_until_ayah": ayah_val if document_mixed else None,
        }
    finally:
        conn.close()

def delete_student_khatmah(khatmah_id: int) -> bool:
    """حذف توثيق ختمة للطالب مع مزامنة رقم الختمة الجارية والرقم الأكاديمي تلقائياً"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT student_id FROM student_khatmahs WHERE id = ?", (khatmah_id,))
    k_row = cursor.fetchone()
    stu_id = k_row["student_id"] if k_row else None
    cursor.execute("DELETE FROM student_khatmahs WHERE id = ?", (khatmah_id,))
    count = cursor.rowcount
    conn.commit()
    conn.close()
    if count > 0 and stu_id:
        try:
            sync_student_khatmah_and_academic_state(stu_id)
        except Exception:
            pass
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

def analyze_student_khatmah_reading_modes(
    student_id: int,
    khatmah_number: Optional[int] = None,
    khatmah_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    khatmah_reading_mode: Optional[str] = None,
    is_current: bool = False,
) -> Dict[str, Any]:
    """
    تحليل فترات القراءة (نظراً وغيباً) تفصيلياً من سجلات التدوين الفعلية (sessions)
    مع نطاق الصفحات والسور (من صفحة X إلى صفحة Y) وفض اشتباك يوم الانتقال المشترك.
    """
    import json
    conn = get_connection()
    cursor = conn.cursor()
    k_row = None
    if khatmah_id:
        cursor.execute(
            "SELECT id, khatmah_number, start_date, completion_date, reading_mode, status, reading_mode_summary_json FROM student_khatmahs WHERE id = ?",
            (khatmah_id,),
        )
        k_row = cursor.fetchone()
        if k_row:
            if not khatmah_number and k_row["khatmah_number"]:
                khatmah_number = k_row["khatmah_number"]
            if not start_date and k_row["start_date"]:
                start_date = k_row["start_date"]
            if not end_date and k_row["completion_date"] and (k_row["status"] or "") != "in_progress":
                end_date = k_row["completion_date"]
            if not khatmah_reading_mode and k_row["reading_mode"]:
                khatmah_reading_mode = k_row["reading_mode"]
    if not khatmah_number:
        cursor.execute("SELECT current_khatmah_number FROM students WHERE id = ?", (student_id,))
        s_row = cursor.fetchone()
        khatmah_number = s_row["current_khatmah_number"] if s_row and s_row["current_khatmah_number"] else 1

    # 1. جلب الجلسات المربوطة صراحةً بـ khatmah_id أو khatmah_number
    sessions = []
    used_date_fallback = False
    if khatmah_id:
        cursor.execute(
            """
            SELECT id, session_date, surah, to_surah, from_verse, to_verse, page_number, juz_number, reading_mode, attendance_status, khatmah_id
            FROM sessions
            WHERE student_id = ? AND attendance_status = 'present' AND khatmah_id = ?
            ORDER BY session_date ASC, id ASC
            """,
            (student_id, khatmah_id),
        )
        sessions = cursor.fetchall()

    # 2. Fallback ذكي عبر النطاق الزمني لختمة مسجلة (start_date .. end_date) مع فض اشتباك يوم الانتقال المشترك
    if not sessions and (start_date or end_date):
        used_date_fallback = True
        q = """
        SELECT id, session_date, surah, to_surah, from_verse, to_verse, page_number, juz_number, reading_mode, attendance_status, khatmah_id
        FROM sessions
        WHERE student_id = ? AND attendance_status = 'present' AND session_date IS NOT NULL AND TRIM(session_date) != ''
        """
        p: List[Any] = [student_id]
        if start_date:
            q += " AND session_date >= ?"
            p.append(str(start_date)[:10])
        if end_date:
            q += " AND session_date <= ?"
            p.append(str(end_date)[:10])
        q += " ORDER BY session_date ASC, id ASC"
        raw_sessions = cursor.fetchall() if False else cursor.execute(q, p).fetchall()

        # فض اشتباك اليوم المشترك بين ختمة منتهية وختمة جديدة (نهاية المصحف >= 300 للختمة السابقة، بداية المصحف < 300 للختمة الجديدة)
        st_day = str(start_date)[:10] if start_date else ""
        en_day = str(end_date)[:10] if end_date else ""
        filtered = []
        for s in raw_sessions:
            sd = str(s["session_date"] or "")[:10]
            pg = s["page_number"]
            if st_day and sd == st_day and len(raw_sessions) > 1 and pg is not None and int(pg) >= 450 and khatmah_number and int(khatmah_number) > 1:
                # جلسة في آخر المصحف في نفس يوم بداية ختمة جديدة -> تخص الختمة السابقة
                continue
            if en_day and sd == en_day and len(raw_sessions) > 1 and pg is not None and int(pg) <= 30 and not is_current:
                # جلسة في أوائل المصحف في نفس يوم إتمام ختمة -> تخص الختمة التالية
                continue
            filtered.append(s)
        sessions = filtered

    # 3. Fallback للختمة الجارية (إن لم تُربط بعد): الجلسات المسجلة بـ khatmah_number أو بعد آخر تاريخ إتمام ختمة مكتملة
    if not sessions and not khatmah_id:
        cursor.execute(
            """
            SELECT id, session_date, surah, to_surah, from_verse, to_verse, page_number, juz_number, reading_mode, attendance_status, khatmah_id
            FROM sessions
            WHERE student_id = ? AND attendance_status = 'present'
              AND (khatmah_number = ? OR (khatmah_number IS NULL AND ? = 1))
            ORDER BY session_date ASC, id ASC
            """,
            (student_id, khatmah_number, khatmah_number),
        )
        sessions = cursor.fetchall()
        if not sessions and is_current:
            cursor.execute(
                "SELECT MAX(completion_date) FROM student_khatmahs WHERE student_id = ? AND (status IS NULL OR status != 'in_progress') AND completion_date IS NOT NULL AND TRIM(completion_date) != ''",
                (student_id,),
            )
            last_comp = cursor.fetchone()
            last_comp_date = last_comp[0] if last_comp and last_comp[0] else None
            if last_comp_date:
                used_date_fallback = True
                cursor.execute(
                    """
                    SELECT id, session_date, surah, to_surah, from_verse, to_verse, page_number, juz_number, reading_mode, attendance_status, khatmah_id
                    FROM sessions
                    WHERE student_id = ? AND attendance_status = 'present' AND session_date > ?
                    ORDER BY session_date ASC, id ASC
                    """,
                    (student_id, str(last_comp_date)[:10]),
                )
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
            "summary_text": "لا توجد جلسات قراءة مسجلة لهذه الختمة حتى الآن.",
        }

    # كشف تعارض reading_mode الإرثي (جلسات مستوردة تحمل كلها قيمة افتراضية واحدة بينما الختمة مسجلة بأسلوب صريح مختلف)
    distinct_sess_modes = {("غيب" if "غيب" in (s["reading_mode"] or "") else "نظر") for s in sessions}
    override_mode_with_khatmah = None
    if used_date_fallback and len(distinct_sess_modes) == 1 and khatmah_reading_mode:
        kh_is_gh = "غيب" in khatmah_reading_mode
        sess_is_gh = "غيب" in next(iter(distinct_sess_modes))
        if kh_is_gh != sess_is_gh:
            override_mode_with_khatmah = "غيباً من الحفظ" if kh_is_gh else "نظراً من المصحف"
    ghaiban_count = 0
    nazaran_count = 0
    intervals = []
    current_interval = None
    for sess in sessions:
        if override_mode_with_khatmah:
            mode_type = override_mode_with_khatmah
        else:
            raw_mode = sess["reading_mode"] or khatmah_reading_mode or "القراءة نظراً من المصحف"
            mode_type = "غيباً من الحفظ" if ("غيب" in raw_mode) else "نظراً من المصحف"
        if mode_type == "غيباً من الحفظ":
            ghaiban_count += 1
        else:
            nazaran_count += 1
        surah_disp = sess["surah"] or "موضع قراءة"
        v_num = str(sess["from_verse"] or "")
        pg_num = sess["page_number"]
        pos_str = f"{surah_disp} {v_num}".strip()
        if current_interval is None or current_interval["mode"] != mode_type:
            if current_interval:
                intervals.append(current_interval)
            current_interval = {
                "mode": mode_type,
                "start_date": sess["session_date"] or "",
                "end_date": sess["session_date"] or "",
                "start_position": pos_str,
                "end_position": pos_str,
                "start_surah": sess["surah"] or "",
                "end_surah": sess["to_surah"] or sess["surah"] or "",
                "start_verse": sess["from_verse"] or 1,
                "end_verse": sess["to_verse"] or sess["from_verse"] or 1,
                "start_page": int(pg_num) if pg_num is not None and str(pg_num).isdigit() else None,
                "end_page": int(pg_num) if pg_num is not None and str(pg_num).isdigit() else None,
                "session_count": 1,
            }
        else:
            current_interval["end_date"] = sess["session_date"] or current_interval["end_date"]
            current_interval["end_position"] = pos_str
            current_interval["end_surah"] = sess["to_surah"] or sess["surah"] or current_interval["end_surah"]
            current_interval["end_verse"] = sess["to_verse"] or sess["from_verse"] or current_interval["end_verse"]
            if pg_num is not None and str(pg_num).isdigit():
                pg_int = int(pg_num)
                if current_interval["start_page"] is None:
                    current_interval["start_page"] = pg_int
                current_interval["end_page"] = pg_int
            current_interval["session_count"] += 1
    if current_interval:
        intervals.append(current_interval)

    # بناء ملخص بشري واضح بنطاق الصفحات لكل فترة (مثلاً: من ص 2 إلى ص 100 غيباً • ومن ص 101 إلى ص 604 نظراً)
    range_parts = []
    for inv in intervals:
        short_mode = "غيباً" if "غيب" in inv["mode"] else "نظراً"
        if inv.get("start_page") and inv.get("end_page"):
            range_parts.append(f"من صفحة {inv['start_page']} إلى {inv['end_page']} {short_mode} ({inv['session_count']} جلسة)")
        else:
            range_parts.append(f"من {inv['start_position']} إلى {inv['end_position']} {short_mode} ({inv['session_count']} جلسة)")
    ghaiban_pct = round((ghaiban_count / total_sessions) * 100, 1)
    nazaran_pct = round((nazaran_count / total_sessions) * 100, 1)
    summary_text = " • ".join(range_parts)
    return {
        "student_id": student_id,
        "khatmah_number": khatmah_number,
        "total_present_sessions": total_sessions,
        "ghaiban_count": ghaiban_count,
        "nazaran_count": nazaran_count,
        "ghaiban_percentage": ghaiban_pct,
        "nazaran_percentage": nazaran_pct,
        "intervals": intervals,
        "summary_text": summary_text,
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

    # الختمات المسجلة (المكتملة والجارية)
    cursor.execute("""
    SELECT k.*, sh.name AS sheikh_name
    FROM student_khatmahs k
    LEFT JOIN sheikhs sh ON k.sheikh_id = sh.id
    WHERE k.student_id = ?
    ORDER BY k.khatmah_number DESC, k.completion_date DESC
    """, (student_id,))
    khatmahs_raw = cursor.fetchall()
    khatmahs = []
    in_progress_khatmah = None
    completed_khatmahs_count = 0
    khatmah_ijazah_count = 0
    readings_seen: List[str] = []
    mode_counts = {"ghaiban": 0, "nazaran": 0}
    for k in khatmahs_raw:
        k_dict = dict(k)
        k_status = (k["status"] or "").strip()
        is_in_prog = (k_status == "in_progress")
        if is_in_prog:
            in_progress_khatmah = k_dict
        else:
            completed_khatmahs_count += 1
            if k_status == "completed_with_ijazah":
                khatmah_ijazah_count += 1
        riw_label = (k["rawi"] or k["qari"] or "").strip()
        if riw_label and riw_label not in readings_seen:
            readings_seen.append(riw_label)
        rm = (k["reading_mode"] or "").strip()
        if "غيب" in rm:
            mode_counts["ghaiban"] += 1
        elif "نظر" in rm:
            mode_counts["nazaran"] += 1

        # حساب فترات القراءة الفعلية من سجلات التدوين (sessions) مع دعم التعديل اليدوي لملخص مسار القراءة
        bd = analyze_student_khatmah_reading_modes(
            student_id,
            khatmah_number=k["khatmah_number"],
            khatmah_id=k["id"],
            start_date=k["start_date"],
            end_date=None if is_in_prog else k["completion_date"],
            khatmah_reading_mode=k["reading_mode"],
            is_current=is_in_prog,
        )
        custom_summary_txt = ""
        if k["reading_mode_summary_json"]:
            try:
                parsed_sum = json.loads(k["reading_mode_summary_json"])
                if isinstance(parsed_sum, dict) and parsed_sum.get("custom_summary_text"):
                    custom_summary_txt = str(parsed_sum["custom_summary_text"]).strip()
            except Exception:
                pass
        if custom_summary_txt:
            bd["summary_text"] = custom_summary_txt
            bd["is_custom_summary"] = True
        k_dict["custom_reading_path_summary"] = custom_summary_txt
        k_dict["breakdown"] = bd
        khatmahs.append(k_dict)

    # حساب رقم الختمة الجارية بدقة
    if in_progress_khatmah is not None:
        curr_khatmah_num = int(in_progress_khatmah.get("khatmah_number") or (completed_khatmahs_count + 1))
        current_breakdown = in_progress_khatmah["breakdown"]
        current_riwayah = in_progress_khatmah.get("rawi") or in_progress_khatmah.get("qari") or student["target_qiraat"] or "حفص عن عاصم"
        current_reading_mode = in_progress_khatmah.get("reading_mode") or student["reading_mode"] or "القراءة نظراً من المصحف"
    else:
        max_kh_num = max([int(k.get("khatmah_number") or 0) for k in khatmahs], default=0)
        curr_khatmah_num = max_kh_num + 1 if max_kh_num > 0 else 1
        current_breakdown = analyze_student_khatmah_reading_modes(
            student_id,
            khatmah_number=curr_khatmah_num,
            is_current=True,
        )
        current_riwayah = student["target_qiraat"] or (readings_seen[0] if readings_seen else "حفص عن عاصم")
        current_reading_mode = student["reading_mode"] or "القراءة نظراً من المصحف"

    # تلخيص أساليب القراءة عبر الختمات بدقة دون تعميم مضلل
    mode_parts = []
    if mode_counts["ghaiban"] > 0:
        mode_parts.append(f"غيباً ({mode_counts['ghaiban']} ختمة)")
    if mode_counts["nazaran"] > 0:
        mode_parts.append(f"نظراً ({mode_counts['nazaran']} ختمة)")
    reading_mode_summary = " • ".join(mode_parts) if mode_parts else current_reading_mode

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
    effective_ijazah_count = max(len(ijazahs), khatmah_ijazah_count)
    return {
        "student": dict(student),
        "current_khatmah_number": curr_khatmah_num,
        "completed_khatmahs_count": completed_khatmahs_count,
        "effective_ijazah_count": effective_ijazah_count,
        "reading_summary": {
            "current_riwayah": current_riwayah,
            "current_reading_mode": current_reading_mode,
            "reading_mode_summary": reading_mode_summary,
            "readings_list": readings_seen,
        },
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
            "last_session_date": stats_row["last_session_date"],
        },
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
