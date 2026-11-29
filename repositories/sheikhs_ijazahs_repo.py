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

def create_ijazah(data: Dict[str, Any]) -> int:

    conn = get_connection()

    cursor = conn.cursor()

    sheikh_id = data.get("sheikh_id")

    if sheikh_id:

        try:

            sheikh_id = int(sheikh_id)

        except (ValueError, TypeError):

            sheikh_id = None

    if not sheikh_id:

        cursor.execute("SELECT id FROM sheikhs WHERE is_active = 1 ORDER BY id ASC LIMIT 1")

        sh_row = cursor.fetchone()

        if sh_row:

            sheikh_id = sh_row["id"]

    cursor.execute("""

    INSERT INTO ijazahs (student_id, date_obtained, ijazah_type, rawi_sanad, conditions, certificate_number, sheikh_id,

                         sanad_id, reading_mode, frame_id, qari, rawi, tareeq, witnesses, full_text)

    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

    """, (

        int(data["student_id"]),

        data.get("date_obtained", ""),

        data.get("ijazah_type", "").strip(),

        data.get("rawi_sanad", "").strip(),

        data.get("conditions", "").strip(),

        data.get("certificate_number", "").strip(),

        sheikh_id,

        data.get("sanad_id"),

        data.get("reading_mode"),

        data.get("frame_id"),

        data.get("qari"),

        data.get("rawi"),

        data.get("tareeq"),

        data.get("witnesses"),

        data.get("full_text")

    ))

    ijazah_id = cursor.lastrowid

    
    # توثيق إتمام الختمة تلقائياً في سجل ختمات الطالب مع تفاصيل الفترات والبدء في الختمة التالية
    try:
        from repositories.students_repo import analyze_student_khatmah_reading_modes
        stu_id_val = int(data["student_id"])
        cursor.execute("SELECT COALESCE(current_khatmah_number, 1) FROM students WHERE id = ?", (stu_id_val,))
        curr_k_row = cursor.fetchone()
        curr_k_num = curr_k_row[0] if curr_k_row else 1
        
        breakdown_data = analyze_student_khatmah_reading_modes(stu_id_val, khatmah_number=curr_k_num)
        breakdown_json = json.dumps(breakdown_data, ensure_ascii=False)
        
        q_type = "جمع بالقراءات" if data.get("tareeq") == "جمع" else "رواية مفردة"
        comp_date = data.get("date_obtained") or datetime.datetime.now().strftime("%Y-%m-%d")
        status_text = f"إتمام ختمة تلاوة وعرض مع منح إجازة بالسند المتصل ({data.get('ijazah_type', '').strip()})"
        
        cursor.execute("""
        INSERT INTO student_khatmahs 
        (student_id, khatmah_number, sheikh_id, completion_date, status, status_text, qari, rawi, tareeq, reading_mode, recommendations, notes, reading_mode_summary_json, qiraat_type)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            stu_id_val,
            curr_k_num,
            sheikh_id,
            comp_date,
            "completed_with_ijazah",
            status_text,
            data.get("qari"),
            data.get("rawi"),
            data.get("tareeq"),
            data.get("reading_mode") or "القراءة غيباً من الحفظ",
            data.get("conditions") or "",
            f"تم منح الإجازة برقم: {data.get('certificate_number', '')}",
            breakdown_json,
            q_type
        ))
        khatmah_id = cursor.lastrowid
        
        cursor.execute("""
        UPDATE sessions 
        SET khatmah_id = ?, khatmah_number = ?
        WHERE student_id = ? AND (khatmah_id IS NULL OR khatmah_id = ?)
        """, (khatmah_id, curr_k_num, stu_id_val, khatmah_id))
        
        next_khatmah_num = curr_k_num + 1
        cursor.execute("""
        UPDATE students 
        SET current_khatmah_number = ?
        WHERE id = ?
        """, (next_khatmah_num, stu_id_val))
    except Exception as e:
        print(f"Notice: Auto-khatmah record on ijazah creation: {e}")

    conn.commit()

    conn.close()

    try:
        from repositories.students_repo import refresh_student_academic_number
        refresh_student_academic_number(int(data["student_id"]))
    except Exception as e:
        print(f"Notice: Refresh academic number on ijazah creation: {e}")

    return ijazah_id


def get_all_ijazahs(student_id: Optional[int] = None, sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:

    if sheikh_id is None:
        sheikh_id = get_current_sheikh_id()
    if sheikh_id is None and student_id is None:
        return []

    conn = get_connection()

    cursor = conn.cursor()

    query = """

    SELECT ij.*, stu.name as student_name, stu.nickname as student_nickname, stu.gender as student_gender, stu.nationality, 

           sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.qiraat_sanad as sheikh_sanad,

           fr.name as frame_name, fr.border_style as frame_border_style, fr.preview_color as frame_preview_color

    FROM ijazahs ij

    JOIN students stu ON ij.student_id = stu.id

    LEFT JOIN sheikhs sh ON ij.sheikh_id = sh.id

    LEFT JOIN ijazah_frames fr ON ij.frame_id = fr.id

    WHERE 1=1

    """

    params = []

    if student_id:

        query += " AND ij.student_id = ?"

        params.append(student_id)

    if sheikh_id:

        query += " AND (ij.sheikh_id = ? OR stu.assigned_sheikh_id = ?)"

        params.extend([sheikh_id, sheikh_id])

    query += " ORDER BY ij.date_obtained DESC, ij.id DESC"

    cursor.execute(query, params)

    rows = cursor.fetchall()

    result = [_sanitize_sheikh_dict(dict(r)) for r in rows]

    conn.close()

    return result


def _sanitize_sheikh_dict(d: Dict[str, Any]) -> Dict[str, Any]:
    """إخفاء تجزئة الرمز السري وإرجاع مؤشر منطقي has_pin فقط"""
    pin_val = d.pop("pin_hash", None)
    d["has_pin"] = bool(pin_val and str(pin_val).strip())
    return d


def get_ijazah_by_id(ijazah_id: int) -> Optional[Dict[str, Any]]:

    """استرجاع بيانات إجازة معينة بالمعرف مع كافة تفاصيل الطالب والشيخ والإطار"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT ij.*, stu.name as student_name, stu.nickname as student_nickname, stu.gender as student_gender, stu.nationality, 

           stu.country as student_country, stu.address as student_address,

           sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.country as sheikh_country, sh.qiraat_sanad as sheikh_sanad,

           fr.name as frame_name, fr.border_style as frame_border_style, fr.preview_color as frame_preview_color

    FROM ijazahs ij

    JOIN students stu ON ij.student_id = stu.id

    LEFT JOIN sheikhs sh ON ij.sheikh_id = sh.id

    LEFT JOIN ijazah_frames fr ON ij.frame_id = fr.id

    WHERE ij.id = ?

    """, (ijazah_id,))

    row = cursor.fetchone()

    conn.close()

    return _sanitize_sheikh_dict(dict(row)) if row else None


def set_sheikh_pin(sheikh_id: int, new_pin: Optional[str], current_pin: Optional[str] = None) -> Dict[str, Any]:
    """تعيين أو تحديث أو إزالة الرمز السري الاختياري للمقرئ"""
    from security_utils import hash_pin, verify_pin

    conn = get_connection()
    try:
        cursor = conn.cursor()
        row = cursor.execute("SELECT id, pin_hash FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if not row:
            return {"found": False, "success": False, "message": "الشيخ المقرئ غير موجود"}

        existing_hash = row["pin_hash"]
        if existing_hash:
            if not current_pin or not verify_pin(str(current_pin), existing_hash):
                return {"found": True, "success": False, "unauthorized": True, "message": "الرمز السري الحالي غير صحيح"}

        clean_new = str(new_pin).strip() if new_pin is not None else ""
        if clean_new == "":
            cursor.execute("UPDATE sheikhs SET pin_hash = NULL WHERE id = ?", (sheikh_id,))
            conn.commit()
            return {"found": True, "success": True, "has_pin": False, "message": "تم إلغاء الرمز السري بنجاح"}

        if len(clean_new) < 4:
            return {"found": True, "success": False, "bad_request": True, "message": "يجب أن يتكون الرمز السري من 4 خانات على الأقل"}

        new_hash = hash_pin(clean_new)
        cursor.execute("UPDATE sheikhs SET pin_hash = ? WHERE id = ?", (new_hash, sheikh_id))
        conn.commit()
        return {"found": True, "success": True, "has_pin": True, "message": "تم حفظ الرمز السري للمقرئ بنجاح"}
    finally:
        conn.close()


def verify_sheikh_pin(sheikh_id: int, pin: str) -> Dict[str, Any]:
    """التحقق من الرمز السري للمقرئ عند تفعيل حسابه"""
    from security_utils import verify_pin

    conn = get_connection()
    try:
        row = conn.cursor().execute("SELECT id, pin_hash FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if not row:
            return {"found": False, "verified": False, "message": "الشيخ المقرئ غير موجود"}
        existing_hash = row["pin_hash"]
        if not existing_hash:
            return {"found": True, "verified": True, "has_pin": False}
        ok = verify_pin(str(pin or ""), existing_hash)
        return {"found": True, "verified": ok, "has_pin": True}
    finally:
        conn.close()


def update_ijazah(ijazah_id: int, data: Dict[str, Any]) -> bool:

    """تحديث بيانات إجازة قرآنية مسجلة"""

    conn = get_connection()

    cursor = conn.cursor()

    sheikh_id = data.get("sheikh_id")

    if sheikh_id is not None:

        try:

            sheikh_id = int(sheikh_id)

        except (ValueError, TypeError):

            sheikh_id = None

    cursor.execute("""

    UPDATE ijazahs

    SET student_id = ?, date_obtained = ?, ijazah_type = ?, rawi_sanad = ?, conditions = ?, certificate_number = ?,

        sheikh_id = COALESCE(?, sheikh_id),

        sanad_id = COALESCE(?, sanad_id),

        reading_mode = COALESCE(?, reading_mode),

        frame_id = COALESCE(?, frame_id),

        qari = COALESCE(?, qari),

        rawi = COALESCE(?, rawi),

        tareeq = COALESCE(?, tareeq),

        witnesses = COALESCE(?, witnesses),

        full_text = COALESCE(?, full_text)

    WHERE id = ?

    """, (

        int(data["student_id"]),

        (data.get("date_obtained") or "").strip(),

        (data.get("ijazah_type") or "").strip(),

        (data.get("rawi_sanad") or "").strip(),

        (data.get("conditions") or "").strip(),

        (data.get("certificate_number") or "").strip(),

        sheikh_id,

        data.get("sanad_id"),

        data.get("reading_mode"),

        data.get("frame_id"),

        data.get("qari"),

        data.get("rawi"),

        data.get("tareeq"),

        data.get("witnesses"),

        data.get("full_text"),

        ijazah_id

    ))

    updated = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return updated


def delete_ijazah(ijazah_id: int) -> bool:

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("SELECT student_id FROM ijazahs WHERE id = ?", (ijazah_id,))
    row = cursor.fetchone()
    student_id = row["student_id"] if row else None

    cursor.execute("DELETE FROM ijazahs WHERE id = ?", (ijazah_id,))

    deleted = cursor.rowcount > 0

    conn.commit()

    conn.close()

    if student_id:
        try:
            refresh_student_academic_number(student_id)
        except Exception:
            pass

    return deleted


def get_all_sheikhs(search: str = "") -> List[Dict[str, Any]]:

    conn = get_connection()

    cursor = conn.cursor()

    order_clause = """

    ORDER BY 

        CASE 

            WHEN sh.name LIKE '%ناصر%' OR sh.title_kunya LIKE '%ابن عباس%' THEN 0 

            ELSE 1 

        END ASC, 

        sh.is_active DESC, 

        sh.id ASC

    """

    if search:

        query = f"""

        SELECT sh.*,

               sh.title_kunya AS title,

               (SELECT COUNT(*) FROM sessions WHERE sheikh_id = sh.id) AS total_sessions,

               (SELECT COUNT(DISTINCT student_id) FROM sessions WHERE sheikh_id = sh.id) AS student_count,

               (SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = sh.id) AS total_ijazahs,

               (SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = sh.id) AS asanid_count

        FROM sheikhs sh

        WHERE sh.name LIKE ? OR sh.title_kunya LIKE ? OR sh.qiraat_sanad LIKE ? OR sh.country LIKE ? OR sh.notes LIKE ?

        {order_clause}

        """

        p = f"%{search}%"

        cursor.execute(query, (p, p, p, p, p))

    else:

        query = f"""

        SELECT sh.*,

               sh.title_kunya AS title,

               (SELECT COUNT(*) FROM sessions WHERE sheikh_id = sh.id) AS total_sessions,

               (SELECT COUNT(DISTINCT student_id) FROM sessions WHERE sheikh_id = sh.id) AS student_count,

               (SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = sh.id) AS total_ijazahs,

               (SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = sh.id) AS asanid_count

        FROM sheikhs sh

        {order_clause}

        """

        cursor.execute(query)

    rows = cursor.fetchall()

    result = [_sanitize_sheikh_dict(dict(r)) for r in rows]

    conn.close()

    return result


def _sanitize_sheikh_dict(d: Dict[str, Any]) -> Dict[str, Any]:
    """إخفاء تجزئة الرمز السري وإرجاع مؤشر منطقي has_pin فقط"""
    pin_val = d.pop("pin_hash", None)
    d["has_pin"] = bool(pin_val and str(pin_val).strip())
    return d


def get_sheikh_by_id(sheikh_id: int) -> Optional[Dict[str, Any]]:

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT sh.*,

           sh.title_kunya AS title,

           (SELECT COUNT(*) FROM sessions WHERE sheikh_id = sh.id) AS total_sessions,

           (SELECT COUNT(DISTINCT student_id) FROM sessions WHERE sheikh_id = sh.id) AS student_count,

           (SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = sh.id) AS total_ijazahs,

           (SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = sh.id) AS asanid_count

    FROM sheikhs sh

    WHERE sh.id = ?

    """, (sheikh_id,))

    row = cursor.fetchone()

    conn.close()

    return _sanitize_sheikh_dict(dict(row)) if row else None


def set_sheikh_pin(sheikh_id: int, new_pin: Optional[str], current_pin: Optional[str] = None) -> Dict[str, Any]:
    """تعيين أو تحديث أو إزالة الرمز السري الاختياري للمقرئ"""
    from security_utils import hash_pin, verify_pin

    conn = get_connection()
    try:
        cursor = conn.cursor()
        row = cursor.execute("SELECT id, pin_hash FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if not row:
            return {"found": False, "success": False, "message": "الشيخ المقرئ غير موجود"}

        existing_hash = row["pin_hash"]
        if existing_hash:
            if not current_pin or not verify_pin(str(current_pin), existing_hash):
                return {"found": True, "success": False, "unauthorized": True, "message": "الرمز السري الحالي غير صحيح"}

        clean_new = str(new_pin).strip() if new_pin is not None else ""
        if clean_new == "":
            cursor.execute("UPDATE sheikhs SET pin_hash = NULL WHERE id = ?", (sheikh_id,))
            conn.commit()
            return {"found": True, "success": True, "has_pin": False, "message": "تم إلغاء الرمز السري بنجاح"}

        if len(clean_new) < 4:
            return {"found": True, "success": False, "bad_request": True, "message": "يجب أن يتكون الرمز السري من 4 خانات على الأقل"}

        new_hash = hash_pin(clean_new)
        cursor.execute("UPDATE sheikhs SET pin_hash = ? WHERE id = ?", (new_hash, sheikh_id))
        conn.commit()
        return {"found": True, "success": True, "has_pin": True, "message": "تم حفظ الرمز السري للمقرئ بنجاح"}
    finally:
        conn.close()


def verify_sheikh_pin(sheikh_id: int, pin: str) -> Dict[str, Any]:
    """التحقق من الرمز السري للمقرئ عند تفعيل حسابه"""
    from security_utils import verify_pin

    conn = get_connection()
    try:
        row = conn.cursor().execute("SELECT id, pin_hash FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if not row:
            return {"found": False, "verified": False, "message": "الشيخ المقرئ غير موجود"}
        existing_hash = row["pin_hash"]
        if not existing_hash:
            return {"found": True, "verified": True, "has_pin": False}
        ok = verify_pin(str(pin or ""), existing_hash)
        return {"found": True, "verified": ok, "has_pin": True}
    finally:
        conn.close()


def create_sheikh(data: Dict[str, Any]) -> int:

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    INSERT INTO sheikhs (name, title_kunya, qiraat_sanad, phone, email, country, notes, is_active, gender)

    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)

    """, (

        data.get("name", "").strip(),

        (data.get("title") or data.get("title_kunya") or "").strip() or None,

        (data.get("qiraat_sanad") or "").strip() or None,

        (data.get("phone") or "").strip() or None,

        (data.get("email") or "").strip() or None,

        (data.get("country") or "").strip() or None,

        (data.get("notes") or "").strip() or None,

            1 if data.get("is_active", 1) in (1, "1", True) else 0,
            (data.get("gender") or "شيخ").strip()

    ))

    sheikh_id = cursor.lastrowid

    conn.commit()

    conn.close()

    return sheikh_id


def update_sheikh(sheikh_id: int, data: Dict[str, Any]) -> bool:

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    UPDATE sheikhs

    SET name = ?, title_kunya = ?, qiraat_sanad = ?, phone = ?, email = ?, country = ?, notes = ?, is_active = ?, gender = ?

    WHERE id = ?

    """, (

        data.get("name", "").strip(),

        (data.get("title") or data.get("title_kunya") or "").strip() or None,

        (data.get("qiraat_sanad") or "").strip() or None,

        (data.get("phone") or "").strip() or None,

        (data.get("email") or "").strip() or None,

        (data.get("country") or "").strip() or None,

        (data.get("notes") or "").strip() or None,

        1 if data.get("is_active", 1) in (1, "1", True) else 0,

            (data.get("gender") or "شيخ").strip(),
        sheikh_id

    ))

    updated = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return updated


def delete_sheikh(sheikh_id: int) -> bool:

    conn = get_connection()

    cursor = conn.cursor()

    

    # التحقق من وجود شيخ بديل نشط لنقل المشرف عليه إن وُجد

    cursor.execute("SELECT id FROM sheikhs WHERE id != ? AND is_active = 1 ORDER BY id ASC LIMIT 1", (sheikh_id,))

    fallback_row = cursor.fetchone()

    fallback_id = fallback_row["id"] if fallback_row else None

    # نقل أو حذف الأسانيد

    if fallback_id:

        cursor.execute("SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = ?", (fallback_id,))

        if cursor.fetchone()[0] == 0:

            cursor.execute("UPDATE sheikh_asanid SET sheikh_id = ? WHERE sheikh_id = ?", (fallback_id, sheikh_id))

    cursor.execute("DELETE FROM sheikh_asanid WHERE sheikh_id = ?", (sheikh_id,))

    # نقل أو تصفير الارتباطات في الجداول التابعة لتجنب انتهاك القيود الترجيعية

    cursor.execute("UPDATE students SET assigned_sheikh_id = ? WHERE assigned_sheikh_id = ?", (fallback_id, sheikh_id))

    cursor.execute("UPDATE sessions SET sheikh_id = ? WHERE sheikh_id = ?", (fallback_id, sheikh_id))

    cursor.execute("UPDATE student_khatmahs SET sheikh_id = ? WHERE sheikh_id = ?", (fallback_id, sheikh_id))

    cursor.execute("UPDATE reading_appointments SET sheikh_id = ? WHERE sheikh_id = ?", (fallback_id, sheikh_id))

    cursor.execute("UPDATE ijazahs SET sheikh_id = ? WHERE sheikh_id = ?", (fallback_id, sheikh_id))

    cursor.execute("DELETE FROM sheikhs WHERE id = ?", (sheikh_id,))

    deleted = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return deleted


def get_ijazah_templates(template_type: Optional[str] = None) -> List[Dict[str, Any]]:

    """استرجاع قوالب الإجازات (أنواع الإجازات أو شروط الإجازة)"""

    conn = get_connection()

    cursor = conn.cursor()

    if template_type:

        cursor.execute("""

        SELECT * FROM ijazah_templates

        WHERE template_type = ?

        ORDER BY is_default DESC, id ASC

        """, (template_type,))

    else:

        cursor.execute("""

        SELECT * FROM ijazah_templates

        ORDER BY template_type ASC, is_default DESC, id ASC

        """)

    rows = cursor.fetchall()

    conn.close()

    return [dict(r) for r in rows]


def create_ijazah_template(data: Dict[str, Any]) -> int:

    """إضافة قالب / نموذج جديد لنوع الإجازة أو صيغة الشروط"""

    conn = get_connection()

    cursor = conn.cursor()

    t_type = (data.get("template_type") or "ijazah_type").strip()

    content = (data.get("content") or "").strip()

    title = (data.get("title") or "").strip()

    if not title:

        title = content[:60] + ("..." if len(content) > 60 else "")

    cursor.execute("""

    INSERT INTO ijazah_templates (template_type, title, content, is_default)

    VALUES (?, ?, ?, 0)

    """, (t_type, title, content))

    template_id = cursor.lastrowid

    conn.commit()

    conn.close()

    return template_id


def update_ijazah_template(template_id: int, data: Dict[str, Any]) -> bool:

    """تعديل عنوان أو نص قالب محفوظ"""

    conn = get_connection()

    cursor = conn.cursor()

    content = (data.get("content") or "").strip()

    title = (data.get("title") or "").strip()

    if not title:

        title = content[:60] + ("..." if len(content) > 60 else "")

    cursor.execute("""

    UPDATE ijazah_templates

    SET title = ?, content = ?

    WHERE id = ?

    """, (title, content, template_id))

    updated = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return updated


def delete_ijazah_template(template_id: int) -> bool:

    """حذف قالب محفوظ من القائمة"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("DELETE FROM ijazah_templates WHERE id = ?", (template_id,))

    deleted = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return deleted


def _normalize_sanad_dict(d: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:

    if not d:

        return d

    res = dict(d)

    res["sanad_chain"] = res.get("sanad_text") or res.get("sanad_chain") or ""

    res["wasiyyah"] = res.get("wasiyyah_text") or res.get("wasiyyah") or ""

    res["is_primary"] = res.get("is_default") if res.get("is_default") is not None else res.get("is_primary", 0)

    return res


def get_sheikh_asanid(sheikh_id: int) -> List[Dict[str, Any]]:

    """استرجاع كافة الأسانيد المعتمدة للشيخ المقرئ"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT sa.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM sheikh_asanid sa

    JOIN sheikhs sh ON sa.sheikh_id = sh.id

    WHERE sa.sheikh_id = ?

    ORDER BY sa.is_default DESC, sa.id ASC

    """, (sheikh_id,))

    rows = cursor.fetchall()

    res = [_normalize_sanad_dict(dict(r)) for r in rows]

    conn.close()

    return res


def get_sanad_by_id(sanad_id: int) -> Optional[Dict[str, Any]]:

    """استرجاع سند محدد بالمعرف مع بيانات الشيخ"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    SELECT sa.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.country as sheikh_country

    FROM sheikh_asanid sa

    JOIN sheikhs sh ON sa.sheikh_id = sh.id

    WHERE sa.id = ?

    """, (sanad_id,))

    row = cursor.fetchone()

    conn.close()

    return _normalize_sanad_dict(dict(row)) if row else None


def find_matching_sanad(sheikh_id: int, qari: Optional[str] = None, rawi: Optional[str] = None, tareeq: Optional[str] = None) -> Optional[Dict[str, Any]]:

    """البحث الذكي عن السند المطابق لقراءة أو رواية الطالب لجلسة الإجازة"""

    conn = get_connection()

    cursor = conn.cursor()

    query = "SELECT * FROM sheikh_asanid WHERE sheikh_id = ?"

    params = [sheikh_id]

    if qari:

        query += " AND (qari LIKE ? OR title LIKE ?)"

        params.extend([f"%{qari}%", f"%{qari}%"])

    query += " ORDER BY is_default DESC, id ASC LIMIT 1"

    cursor.execute(query, params)

    row = cursor.fetchone()

    if not row:

        # الرجوع للسند الافتراضي للشيخ إن لم يوجد تطابق حرفي

        cursor.execute("SELECT * FROM sheikh_asanid WHERE sheikh_id = ? ORDER BY is_default DESC, id ASC LIMIT 1", (sheikh_id,))

        row = cursor.fetchone()

    conn.close()

    return _normalize_sanad_dict(dict(row)) if row else None


def create_sheikh_sanad(data: Dict[str, Any]) -> int:

    """إضافة سند إقرائي جديد للشيخ مع عزله حصرياً للشيخ المحدد"""

    conn = get_connection()

    cursor = conn.cursor()

    title = data.get("title") or f"{data.get('qari', '')} - {data.get('rawi', '')}".strip() or "سند متصل"

    sanad_text = data.get("sanad_text") or data.get("sanad_chain") or ""

    wasiyyah_text = data.get("wasiyyah_text") or data.get("wasiyyah") or ""

    is_default = data.get("is_default") if data.get("is_default") is not None else data.get("is_primary", 0)

    sheikh_id = int(data["sheikh_id"])

    # إذا تم تعيين هذا السند كرئيسي/افتراضي، نلغي الافتراضي عن باقي أسانيد هذا الشيخ فقط

    if is_default:

        cursor.execute("UPDATE sheikh_asanid SET is_default = 0 WHERE sheikh_id = ?", (sheikh_id,))

    cursor.execute("""

    INSERT INTO sheikh_asanid (sheikh_id, title, qari, rawi, tareeq, direct_shuyookh, sanad_text, wasiyyah_text, is_default)

    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)

    """, (

        sheikh_id,

        str(title).strip(),

        data.get("qari", "").strip(),

        data.get("rawi", "").strip(),

        data.get("tareeq", "").strip(),

        data.get("direct_shuyookh", "").strip(),

        str(sanad_text).strip(),

        str(wasiyyah_text).strip(),

        int(is_default or 0)

    ))

    sanad_id = cursor.lastrowid

    conn.commit()

    conn.close()

    return sanad_id


def update_sheikh_sanad(sanad_id: int, data: Dict[str, Any]) -> bool:

    """تعديل بيانات سند مقرئ محفوظ مع الحفاظ على عزل أسانيد الشيخ"""

    conn = get_connection()

    cursor = conn.cursor()

    title = data.get("title") or f"{data.get('qari', '')} - {data.get('rawi', '')}".strip() or "سند متصل"

    sanad_text = data.get("sanad_text") or data.get("sanad_chain") or ""

    wasiyyah_text = data.get("wasiyyah_text") or data.get("wasiyyah") or ""

    is_default = data.get("is_default") if data.get("is_default") is not None else data.get("is_primary", 0)

    # إذا كان السند معيناً كافتراضي، نلغي الافتراضي عن أسانيد هذا الشيخ الأخرى فقط

    if is_default:

        cursor.execute("SELECT sheikh_id FROM sheikh_asanid WHERE id = ?", (sanad_id,))

        row = cursor.fetchone()

        if row:

            cursor.execute("UPDATE sheikh_asanid SET is_default = 0 WHERE sheikh_id = ?", (row["sheikh_id"],))

    cursor.execute("""

    UPDATE sheikh_asanid

    SET title = ?, qari = ?, rawi = ?, tareeq = ?, direct_shuyookh = ?, sanad_text = ?, wasiyyah_text = ?, is_default = ?

    WHERE id = ?

    """, (

        str(title).strip(),

        data.get("qari", "").strip(),

        data.get("rawi", "").strip(),

        data.get("tareeq", "").strip(),

        data.get("direct_shuyookh", "").strip(),

        str(sanad_text).strip(),

        str(wasiyyah_text).strip(),

        int(is_default or 0),

        sanad_id

    ))

    updated = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return updated


def set_default_sheikh_sanad(sanad_id: int) -> bool:

    """تعيين سند معين كسند رئيسي معتمد للشيخ وإلغاء الافتراضي عن باقي أسانيده"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("SELECT sheikh_id FROM sheikh_asanid WHERE id = ?", (sanad_id,))

    row = cursor.fetchone()

    if not row:

        conn.close()

        return False

    sheikh_id = row["sheikh_id"]

    cursor.execute("UPDATE sheikh_asanid SET is_default = 0 WHERE sheikh_id = ?", (sheikh_id,))

    cursor.execute("UPDATE sheikh_asanid SET is_default = 1 WHERE id = ?", (sanad_id,))

    conn.commit()

    conn.close()

    return True


def delete_sheikh_sanad(sanad_id: int) -> bool:

    """حذف سند مقرئ من السجل"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("DELETE FROM sheikh_asanid WHERE id = ?", (sanad_id,))

    deleted = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return deleted


def get_all_ijazah_frames() -> List[Dict[str, Any]]:

    """استرجاع كافة الأطر والزخارف القرآنية المتاحة للإجازة"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("SELECT * FROM ijazah_frames ORDER BY is_default DESC, id ASC")

    rows = cursor.fetchall()

    res = [dict(r) for r in rows]

    conn.close()

    return res


def get_frame_by_id(frame_id: int) -> Optional[Dict[str, Any]]:

    """استرجاع بيانات إطار محدد"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("SELECT * FROM ijazah_frames WHERE id = ?", (frame_id,))

    row = cursor.fetchone()

    conn.close()

    return _sanitize_sheikh_dict(dict(row)) if row else None


def set_sheikh_pin(sheikh_id: int, new_pin: Optional[str], current_pin: Optional[str] = None) -> Dict[str, Any]:
    """تعيين أو تحديث أو إزالة الرمز السري الاختياري للمقرئ"""
    from security_utils import hash_pin, verify_pin

    conn = get_connection()
    try:
        cursor = conn.cursor()
        row = cursor.execute("SELECT id, pin_hash FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if not row:
            return {"found": False, "success": False, "message": "الشيخ المقرئ غير موجود"}

        existing_hash = row["pin_hash"]
        if existing_hash:
            if not current_pin or not verify_pin(str(current_pin), existing_hash):
                return {"found": True, "success": False, "unauthorized": True, "message": "الرمز السري الحالي غير صحيح"}

        clean_new = str(new_pin).strip() if new_pin is not None else ""
        if clean_new == "":
            cursor.execute("UPDATE sheikhs SET pin_hash = NULL WHERE id = ?", (sheikh_id,))
            conn.commit()
            return {"found": True, "success": True, "has_pin": False, "message": "تم إلغاء الرمز السري بنجاح"}

        if len(clean_new) < 4:
            return {"found": True, "success": False, "bad_request": True, "message": "يجب أن يتكون الرمز السري من 4 خانات على الأقل"}

        new_hash = hash_pin(clean_new)
        cursor.execute("UPDATE sheikhs SET pin_hash = ? WHERE id = ?", (new_hash, sheikh_id))
        conn.commit()
        return {"found": True, "success": True, "has_pin": True, "message": "تم حفظ الرمز السري للمقرئ بنجاح"}
    finally:
        conn.close()


def verify_sheikh_pin(sheikh_id: int, pin: str) -> Dict[str, Any]:
    """التحقق من الرمز السري للمقرئ عند تفعيل حسابه"""
    from security_utils import verify_pin

    conn = get_connection()
    try:
        row = conn.cursor().execute("SELECT id, pin_hash FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if not row:
            return {"found": False, "verified": False, "message": "الشيخ المقرئ غير موجود"}
        existing_hash = row["pin_hash"]
        if not existing_hash:
            return {"found": True, "verified": True, "has_pin": False}
        ok = verify_pin(str(pin or ""), existing_hash)
        return {"found": True, "verified": ok, "has_pin": True}
    finally:
        conn.close()


def create_ijazah_frame(data: Dict[str, Any]) -> int:

    """إضافة إطار زخرفي جديد للإجازات"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("""

    INSERT INTO ijazah_frames (name, frame_type, preview_color, border_style, frame_image, is_system, is_default)

    VALUES (?, ?, ?, ?, ?, 0, ?)

    """, (

        data.get("name", "إطار مخصص").strip(),

        data.get("frame_type", "css"),

        data.get("preview_color", "#c59b27"),

        data.get("border_style", "gold-royal"),

        data.get("frame_image", ""),

        int(data.get("is_default", 0))

    ))

    frame_id = cursor.lastrowid

    conn.commit()

    conn.close()

    return frame_id


def delete_ijazah_frame(frame_id: int) -> bool:

    """حذف إطار مخصص (مع حماية الأطر النظامية المدمجة)"""

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute("DELETE FROM ijazah_frames WHERE id = ? AND is_system = 0", (frame_id,))

    deleted = cursor.rowcount > 0

    conn.commit()

    conn.close()

    return deleted

