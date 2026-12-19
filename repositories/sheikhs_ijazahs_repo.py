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
        cursor.execute("SELECT id FROM sheikhs WHERE is_active = 1 AND COALESCE(is_deleted, 0) = 0 ORDER BY id ASC LIMIT 1")
        sh_row = cursor.fetchone()
        if sh_row:
            sheikh_id = sh_row["id"]

    # تجميد لقطة اسم المقرئ ونص السند وقت الإصدار (Immutable Scholarly Snapshot)
    sh_name_snap = None
    sanad_txt_snap = None
    sanad_id_val = data.get("sanad_id")
    if sheikh_id:
        sh_info = cursor.execute("SELECT name, qiraat_sanad FROM sheikhs WHERE id = ?", (sheikh_id,)).fetchone()
        if sh_info:
            sh_name_snap = sh_info["name"]
            sanad_txt_snap = sh_info["qiraat_sanad"]
        if sanad_id_val:
            sa_row = cursor.execute("SELECT sanad_text FROM sheikh_asanid WHERE id = ?", (sanad_id_val,)).fetchone()
            if sa_row and sa_row["sanad_text"]:
                sanad_txt_snap = sa_row["sanad_text"]
        if not sanad_txt_snap:
            sa_def = cursor.execute(
                "SELECT sanad_text FROM sheikh_asanid WHERE sheikh_id = ? ORDER BY is_default DESC, id ASC LIMIT 1",
                (sheikh_id,),
            ).fetchone()
            if sa_def and sa_def["sanad_text"]:
                sanad_txt_snap = sa_def["sanad_text"]

    ij_cols = {r[1] for r in cursor.execute("PRAGMA table_info(ijazahs)").fetchall()}
    if "sheikh_name_snapshot" in ij_cols and "sanad_text_snapshot" in ij_cols:
        cursor.execute("""
        INSERT INTO ijazahs (student_id, date_obtained, ijazah_type, rawi_sanad, conditions, certificate_number, sheikh_id,
                             sanad_id, reading_mode, frame_id, qari, rawi, tareeq, witnesses, full_text,
                             sheikh_name_snapshot, sanad_text_snapshot)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            int(data["student_id"]),
            data.get("date_obtained", ""),
            data.get("ijazah_type", "").strip(),
            data.get("rawi_sanad", "").strip(),
            data.get("conditions", "").strip(),
            data.get("certificate_number", "").strip(),
            sheikh_id,
            sanad_id_val,
            data.get("reading_mode"),
            data.get("frame_id"),
            data.get("qari"),
            data.get("rawi"),
            data.get("tareeq"),
            data.get("witnesses"),
            data.get("full_text"),
            sh_name_snap,
            sanad_txt_snap,
        ))
    else:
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
            sanad_id_val,
            data.get("reading_mode"),
            data.get("frame_id"),
            data.get("qari"),
            data.get("rawi"),
            data.get("tareeq"),
            data.get("witnesses"),
            data.get("full_text"),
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


def get_all_ijazahs(student_id: Optional[int] = None, sheikh_id: Optional[int] = None, include_archived: bool = False) -> List[Dict[str, Any]]:
    # عند طلب إجازات طالب محدد (مثل الملف التاريخي في الأرشيف)، لا نقيد بشيخ الواجهة النشط حتى تظهر كل إجازاته التاريخية
    if sheikh_id is None and student_id is None and not include_archived:
        sheikh_id = get_current_sheikh_id()
    if sheikh_id is None and student_id is None and not include_archived:
        return []

    conn = get_connection()
    cursor = conn.cursor()

    query = """
    SELECT ij.*, stu.name as student_name, stu.nickname as student_nickname, stu.gender as student_gender, stu.nationality,
           stu.student_number, COALESCE(stu.is_deleted, 0) as student_is_deleted,
           COALESCE(sh.name, ij.sheikh_name_snapshot) as sheikh_name,
           sh.title_kunya as sheikh_title,
           COALESCE(sh.qiraat_sanad, ij.sanad_text_snapshot) as sheikh_sanad,
           COALESCE(sh.is_deleted, 0) as sheikh_is_deleted,
           fr.name as frame_name, fr.border_style as frame_border_style, fr.border_style as frame_style, fr.preview_color as frame_preview_color
    FROM ijazahs ij
    JOIN students stu ON ij.student_id = stu.id
    LEFT JOIN sheikhs sh ON ij.sheikh_id = sh.id
    LEFT JOIN ijazah_frames fr ON ij.frame_id = fr.id
    WHERE 1=1
    """
    params = []
    if not include_archived and not student_id:
        query += " AND COALESCE(stu.is_deleted, 0) = 0 AND (sh.id IS NULL OR COALESCE(sh.is_deleted, 0) = 0)"
    if student_id:
        query += " AND ij.student_id = ?"
        params.append(student_id)
    if sheikh_id:
        query += " AND (ij.sheikh_id = ? OR stu.assigned_sheikh_id = ?)"
        params.extend([sheikh_id, sheikh_id])

    query += " ORDER BY ij.date_obtained DESC, ij.id DESC"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    from repositories.students_repo import _decrypt_student_dict
    result = []
    for r in rows:
        d = _sanitize_sheikh_dict(dict(r))
        stu_dec = _decrypt_student_dict({"name": d.get("student_name"), "nickname": d.get("student_nickname")})
        d["student_name"] = stu_dec.get("name")
        d["student_nickname"] = stu_dec.get("nickname")
        result.append(d)
    return result


def _sanitize_sheikh_dict(d: Dict[str, Any]) -> Dict[str, Any]:
    """إخفاء تجزئة الرمز السري وإرجاع مؤشر منطقي has_pin فقط"""
    pin_val = d.pop("pin_hash", None)
    d["has_pin"] = bool(pin_val and str(pin_val).strip())
    return d


def get_ijazah_by_id(ijazah_id: int) -> Optional[Dict[str, Any]]:
    """استرجاع بيانات إجازة معينة بالمعرف مع كافة تفاصيل الطالب والشيخ والإطار (يدعم السجلات المؤرشفة ولقطة السند الثابتة)"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT ij.*, stu.name as student_name, stu.nickname as student_nickname, stu.gender as student_gender, stu.nationality,
           stu.country as student_country, stu.address as student_address, stu.student_number,
           COALESCE(stu.is_deleted, 0) as student_is_deleted,
           COALESCE(sh.name, ij.sheikh_name_snapshot) as sheikh_name,
           sh.title_kunya as sheikh_title, sh.country as sheikh_country,
           COALESCE(ij.sanad_text_snapshot, sh.qiraat_sanad) as sheikh_sanad,
           COALESCE(sh.is_deleted, 0) as sheikh_is_deleted,
           fr.name as frame_name, fr.border_style as frame_border_style, fr.border_style as frame_style, fr.preview_color as frame_preview_color
    FROM ijazahs ij
    JOIN students stu ON ij.student_id = stu.id
    LEFT JOIN sheikhs sh ON ij.sheikh_id = sh.id
    LEFT JOIN ijazah_frames fr ON ij.frame_id = fr.id
    WHERE ij.id = ?
    """, (ijazah_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    d = _sanitize_sheikh_dict(dict(row))
    from repositories.students_repo import _decrypt_student_dict
    dec = _decrypt_student_dict({
        "name": d.get("student_name"),
        "nickname": d.get("student_nickname"),
        "country": d.get("student_country"),
        "address": d.get("student_address"),
    })
    d["student_name"] = dec.get("name")
    d["student_nickname"] = dec.get("nickname")
    d["student_country"] = dec.get("country")
    d["student_address"] = dec.get("address")
    return d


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


def get_all_sheikhs(search: str = "", include_deleted: bool = False) -> List[Dict[str, Any]]:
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
    del_filter = "" if include_deleted else "COALESCE(sh.is_deleted, 0) = 0"

    if search:
        where_clause = f"WHERE ({del_filter} AND " if del_filter else "WHERE ("
        query = f"""
        SELECT sh.*,
               sh.title_kunya AS title,
               (SELECT COUNT(*) FROM sessions WHERE sheikh_id = sh.id) AS total_sessions,
               (SELECT COUNT(*) FROM students WHERE assigned_sheikh_id = sh.id AND COALESCE(is_deleted, 0) = 0) AS active_students_count,
               (SELECT COUNT(DISTINCT student_id) FROM sessions WHERE sheikh_id = sh.id) AS student_count,
               (SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = sh.id) AS total_ijazahs,
               (SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = sh.id) AS asanid_count
        FROM sheikhs sh
        {where_clause}(sh.name LIKE ? OR sh.title_kunya LIKE ? OR sh.qiraat_sanad LIKE ? OR sh.country LIKE ? OR sh.notes LIKE ?))
        {order_clause}
        """
        p = f"%{search}%"
        cursor.execute(query, (p, p, p, p, p))
    else:
        where_clause = f"WHERE {del_filter}" if del_filter else ""
        query = f"""
        SELECT sh.*,
               sh.title_kunya AS title,
               (SELECT COUNT(*) FROM sessions WHERE sheikh_id = sh.id) AS total_sessions,
               (SELECT COUNT(*) FROM students WHERE assigned_sheikh_id = sh.id AND COALESCE(is_deleted, 0) = 0) AS active_students_count,
               (SELECT COUNT(DISTINCT student_id) FROM sessions WHERE sheikh_id = sh.id) AS student_count,
               (SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = sh.id) AS total_ijazahs,
               (SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = sh.id) AS asanid_count
        FROM sheikhs sh
        {where_clause}
        {order_clause}
        """
        cursor.execute(query)

    rows = cursor.fetchall()
    result = [_sanitize_sheikh_dict(dict(r)) for r in rows]
    conn.close()
    return result


def get_sheikh_by_id(sheikh_id: int, include_deleted: bool = True) -> Optional[Dict[str, Any]]:
    """استرجاع بيانات مقرئ بالمعرف (يبقى مفتوحاً افتراضياً لدعم عرض الأسانيد والشهادات التاريخية للمؤرشفين)"""
    conn = get_connection()
    cursor = conn.cursor()
    del_sql = "" if include_deleted else " AND COALESCE(sh.is_deleted, 0) = 0"
    cursor.execute(f"""
    SELECT sh.*,
           sh.title_kunya AS title,
           (SELECT COUNT(*) FROM sessions WHERE sheikh_id = sh.id) AS total_sessions,
           (SELECT COUNT(*) FROM students WHERE assigned_sheikh_id = sh.id AND COALESCE(is_deleted, 0) = 0) AS active_students_count,
           (SELECT COUNT(DISTINCT student_id) FROM sessions WHERE sheikh_id = sh.id) AS student_count,
           (SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = sh.id) AS total_ijazahs,
           (SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = sh.id) AS asanid_count
    FROM sheikhs sh
    WHERE sh.id = ?{del_sql}
    """, (sheikh_id,))
    row = cursor.fetchone()
    conn.close()
    return _sanitize_sheikh_dict(dict(row)) if row else None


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


def _normalize_arabic_search(text: str) -> str:
    if not text:
        return ""
    s = re.sub(r"[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]", "", str(text))
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
    s = s.replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"\s+", " ", s).strip().lower()


def get_sheikh_archive_impact(sheikh_id: int) -> Dict[str, Any]:
    """حساب الأثر الكمي الكامل لطي قيد مقرئ أو فحص طلابه الخالصين والمشتركين قبل الأرشفة"""
    from repositories.students_repo import _decrypt_student_dict

    conn = get_connection()
    try:
        cursor = conn.cursor()
        sh = cursor.execute(
            "SELECT id, name, title_kunya, COALESCE(is_deleted, 0) as is_deleted, is_active FROM sheikhs WHERE id = ?",
            (sheikh_id,),
        ).fetchone()
        if not sh:
            return {"found": False, "message": "المقرئ غير موجود"}

        active_sheikhs = [
            {"id": r["id"], "name": r["name"], "title_kunya": r["title_kunya"]}
            for r in cursor.execute(
                "SELECT id, name, title_kunya FROM sheikhs WHERE id != ? AND COALESCE(is_deleted, 0) = 0 ORDER BY id ASC",
                (sheikh_id,),
            ).fetchall()
        ]

        # فحص الطلاب النشطين المسندين لهذا المقرئ وتصنيفهم إلى: خالصين له، أو مشتركين مع مقرئ آخر نشط
        stu_rows = cursor.execute(
            "SELECT id, name, nickname, student_number FROM students WHERE assigned_sheikh_id = ? AND COALESCE(is_deleted, 0) = 0 ORDER BY id ASC",
            (sheikh_id,),
        ).fetchall()

        exclusive_students = []
        shared_students = []
        for sr in stu_rows:
            dec = _decrypt_student_dict(dict(sr))
            sid = dec["id"]
            other_sh = cursor.execute("""
                SELECT DISTINCT sh2.id, sh2.name
                FROM sheikhs sh2
                WHERE sh2.id != ? AND COALESCE(sh2.is_deleted, 0) = 0
                  AND (
                      EXISTS (SELECT 1 FROM sessions s WHERE s.student_id = ? AND s.sheikh_id = sh2.id)
                      OR EXISTS (SELECT 1 FROM ijazahs ij WHERE ij.student_id = ? AND ij.sheikh_id = sh2.id)
                      OR EXISTS (
                          SELECT 1 FROM student_circle_enrollments e
                          JOIN sheikh_session_tracks t ON e.track_id = t.id
                          WHERE e.student_id = ? AND t.sheikh_id = sh2.id
                      )
                  )
            """, (sheikh_id, sid, sid, sid)).fetchall()
            item = {
                "id": sid,
                "name": dec.get("name") or "",
                "student_number": dec.get("student_number") or "",
            }
            if other_sh:
                item["other_sheikh_id"] = other_sh[0]["id"]
                item["other_sheikh_name"] = other_sh[0]["name"]
                shared_students.append(item)
            else:
                exclusive_students.append(item)

        asanid_count = cursor.execute("SELECT COUNT(*) FROM sheikh_asanid WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]
        sessions_count = cursor.execute("SELECT COUNT(*) FROM sessions WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]
        ijazahs_count = cursor.execute("SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]
        appointments_count = cursor.execute("SELECT COUNT(*) FROM reading_appointments WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]
        tracks_count = cursor.execute("SELECT COUNT(*) FROM sheikh_session_tracks WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]

        has_archival_immunity = (sessions_count > 0 or ijazahs_count > 0)
        can_archive = len(active_sheikhs) >= 1 or int(sh["is_deleted"]) == 1

        return {
            "found": True,
            "sheikh": dict(sh),
            "can_archive": can_archive,
            "cannot_archive_reason": None if can_archive else "لا يمكن طي قيد المقرئ الوحيد النشط في المركز؛ يرجى إضافة مقرئ آخر أو استعادة مقرئ من الأرشيف أولاً.",
            "exclusive_students": exclusive_students,
            "exclusive_students_count": len(exclusive_students),
            "shared_students": shared_students,
            "shared_students_count": len(shared_students),
            "asanid_count": asanid_count,
            "sessions_count": sessions_count,
            "ijazahs_count": ijazahs_count,
            "appointments_count": appointments_count,
            "tracks_count": tracks_count,
            "has_archival_immunity": has_archival_immunity,
            "can_hard_delete": (not has_archival_immunity and len(exclusive_students) == 0),
            "other_active_sheikhs": active_sheikhs,
        }
    finally:
        conn.close()


def archive_sheikh_with_triage(
    sheikh_id: int,
    reason: str = "",
    student_action: str = "archive_with_sheikh",
    target_sheikh_id: Optional[int] = None,
) -> Dict[str, Any]:
    """
    طي قيد المقرئ ونقله إلى ديوان الأرشيف المؤسسي مع معالجة طلابه ذرياً:
    - الطلاب المشتركون مع مقرئ آخر نشط: ينتقل إسنادهم الحالي تلقائياً لمقرئهم النشط الآخر دون مساس بتاريخهم.
    - الطلاب الخالصون: إما يُطوى قيدهم مع مقرئهم بنفس batch_id (ليُستعادوا معه لاحقاً دون إحياء من أُرشِف قبله)،
      أو يُنقلون إلى مقرئ نشط آخر (student_action='transfer') مع بقاء كامل جلساتهم وإجازاتهم السابقة منسوبة تاريخياً لشيخهم الأول.
    """
    import uuid
    impact = get_sheikh_archive_impact(sheikh_id)
    if not impact.get("found"):
        return {"success": False, "not_found": True, "message": "المقرئ غير موجود"}
    if not impact.get("can_archive"):
        return {"success": False, "blocked": True, "message": impact.get("cannot_archive_reason")}

    other_sheikhs = impact.get("other_active_sheikhs") or []
    fallback_sheikh_id = other_sheikhs[0]["id"] if other_sheikhs else None

    if student_action == "transfer":
        if not target_sheikh_id or not any(int(s["id"]) == int(target_sheikh_id) for s in other_sheikhs):
            return {"success": False, "bad_request": True, "message": "يرجى تحديد المقرئ النشط المستقبِل لنقل الطلاب إليه."}

    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    batch_id = f"sh_{sheikh_id}_{uuid.uuid4().hex[:12]}"
    sh_name = impact["sheikh"]["name"]
    clean_reason = (reason or "").strip() or "طي قيد وحفظ في ديوان الأرشيف المؤسسي"

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("BEGIN IMMEDIATE;")

        # 1. أرشفة المقرئ دون حذف أي سجل ودون نقل أسانيده أو جلساته أو إجازاته التاريخية
        cursor.execute("""
            UPDATE sheikhs
            SET is_deleted = 1,
                is_active = 0,
                deleted_at = ?,
                deletion_reason = ?,
                archive_batch_id = ?,
                updated_at = ?
            WHERE id = ?
        """, (now_iso, clean_reason, batch_id, now_iso, sheikh_id))

        # 2. إيقاف حلقات المقرئ النشطة ومواعيده المستقبلية المعلقة حتى لا يولّد محرك الغياب غيابات بعد الأرشفة
        cursor.execute("UPDATE sheikh_session_tracks SET is_active = 0 WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute(
            "UPDATE reading_appointments SET status = 'cancelled' WHERE sheikh_id = ? AND status IN ('scheduled', 'pending')",
            (sheikh_id,),
        )

        # 3. حماية الطلاب المشتركين مع مقرئ آخر نشط: تحويل الإسناد التشغيلي للمقرئ النشط الآخر
        transferred_shared = 0
        for s_stu in impact.get("shared_students") or []:
            dest_id = int(target_sheikh_id) if (student_action == "transfer" and target_sheikh_id) else int(s_stu["other_sheikh_id"])
            cursor.execute("""
                UPDATE students
                SET assigned_sheikh_id = ?, assigned_track_id = NULL, updated_at = ?
                WHERE id = ?
            """, (dest_id, now_iso, s_stu["id"]))
            cursor.execute("""
                INSERT INTO student_teacher_history (student_id, from_sheikh_id, to_sheikh_id, action_type, effective_date, notes)
                VALUES (?, ?, ?, 'shared_student_continuity', ?, ?)
            """, (s_stu["id"], sheikh_id, dest_id, now_iso, f"استمرار الطالب المشترك بعد طي قيد المقرئ {sh_name}"))
            transferred_shared += 1

        # 4. معالجة الطلاب الخالصين للمقرئ حسب اختيار المشرف
        archived_students = 0
        transferred_exclusive = 0
        for ex_stu in impact.get("exclusive_students") or []:
            if student_action == "transfer" and target_sheikh_id:
                dest_id = int(target_sheikh_id)
                cursor.execute("""
                    UPDATE students
                    SET assigned_sheikh_id = ?, assigned_track_id = NULL, updated_at = ?
                    WHERE id = ?
                """, (dest_id, now_iso, ex_stu["id"]))
                cursor.execute("""
                    INSERT INTO student_teacher_history (student_id, from_sheikh_id, to_sheikh_id, action_type, effective_date, notes)
                    VALUES (?, ?, ?, 'transfer_on_sheikh_archive', ?, ?)
                """, (ex_stu["id"], sheikh_id, dest_id, now_iso, f"نقل الطالب لإكمال القراءة بعد طي قيد المقرئ {sh_name}"))
                transferred_exclusive += 1
            else:
                cursor.execute("""
                    UPDATE students
                    SET is_deleted = 1,
                        deleted_at = ?,
                        deletion_reason = ?,
                        archive_batch_id = ?,
                        archived_by_sheikh_id = ?,
                        updated_at = ?
                    WHERE id = ? AND COALESCE(is_deleted, 0) = 0
                """, (now_iso, f"طي قيد مع منظومة المقرئ: {sh_name}", batch_id, sheikh_id, now_iso, ex_stu["id"]))
                archived_students += 1

        # 5. ضمان وجود مقرئ نشط معتمد (is_active = 1) في النظام
        active_default = cursor.execute(
            "SELECT id FROM sheikhs WHERE COALESCE(is_deleted, 0) = 0 AND is_active = 1 ORDER BY id ASC LIMIT 1"
        ).fetchone()
        if not active_default and fallback_sheikh_id:
            cursor.execute("UPDATE sheikhs SET is_active = 1 WHERE id = ?", (fallback_sheikh_id,))
            next_active_id = fallback_sheikh_id
        else:
            next_active_id = active_default["id"] if active_default else fallback_sheikh_id

        conn.commit()
        return {
            "success": True,
            "sheikh_id": sheikh_id,
            "archive_batch_id": batch_id,
            "archived_students_count": archived_students,
            "transferred_students_count": transferred_shared + transferred_exclusive,
            "fallback_active_sheikh_id": next_active_id,
            "message": f"تم طي قيد المقرئ ({sh_name}) وحفظ سجله وأسانيده في ديوان الأرشيف المؤسسي بأمان.",
        }
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()


def delete_sheikh(sheikh_id: int) -> bool:
    """توافق خلفي: استدعاء delete_sheikh ينفذ طي القيد الآمن في ديوان الأرشيف المؤسسي بدلاً من الحذف المدمر"""
    res = archive_sheikh_with_triage(sheikh_id)
    return bool(res.get("success"))


def restore_archived_sheikh(sheikh_id: int, restore_students: bool = True) -> Dict[str, Any]:
    """استعادة المقرئ من ديوان الأرشيف للعمل النشط، مع استعادة طلاب دفعته (دون إحياء من أُرشِف منفرداً قبله)"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        sh = cursor.execute(
            "SELECT id, name, COALESCE(is_deleted, 0) as is_deleted, archive_batch_id FROM sheikhs WHERE id = ?",
            (sheikh_id,),
        ).fetchone()
        if not sh:
            return {"success": False, "not_found": True, "message": "المقرئ غير موجود"}
        if int(sh["is_deleted"]) == 0:
            return {"success": True, "already_active": True, "message": "المقرئ نشط بالفعل"}

        now_iso = datetime.datetime.now().isoformat(timespec="seconds")
        batch_id = sh["archive_batch_id"]
        cursor.execute("BEGIN IMMEDIATE;")

        cursor.execute("""
            UPDATE sheikhs
            SET is_deleted = 0,
                is_active = 1,
                deleted_at = NULL,
                restored_at = ?,
                archive_batch_id = NULL,
                updated_at = ?
            WHERE id = ?
        """, (now_iso, now_iso, sheikh_id))

        cursor.execute("UPDATE sheikh_session_tracks SET is_active = 1 WHERE sheikh_id = ?", (sheikh_id,))

        restored_students = 0
        if restore_students and batch_id:
            cursor.execute("""
                UPDATE students
                SET is_deleted = 0,
                    deleted_at = NULL,
                    restored_at = ?,
                    deletion_reason = NULL,
                    archive_batch_id = NULL,
                    archived_by_sheikh_id = NULL,
                    updated_at = ?
                WHERE assigned_sheikh_id = ? AND archive_batch_id = ? AND COALESCE(is_deleted, 0) = 1
            """, (now_iso, now_iso, sheikh_id, batch_id))
            restored_students = cursor.rowcount

        conn.commit()
        return {
            "success": True,
            "sheikh_id": sheikh_id,
            "restored_students_count": restored_students,
            "message": f"تمت استعادة المقرئ ({sh['name']}) للعمل النشط" + (f" مع ({restored_students}) من طلابه." if restored_students else "."),
        }
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()


def permanent_delete_sheikh(sheikh_id: int) -> Dict[str, Any]:
    """
    إزالة نهائية لمقرئ مؤرشف فارغ/تجريبي فقط.
    تُطبَّق قاعدة الحصانة الأرشيفية: يُرفض الحذف النهائي لأي مقرئ له إجازات موثقة أو جلسات معتمدة حفاظاً على تاريخ الطلاب.
    """
    conn = get_connection()
    try:
        cursor = conn.cursor()
        sh = cursor.execute(
            "SELECT id, name, COALESCE(is_deleted, 0) as is_deleted FROM sheikhs WHERE id = ?",
            (sheikh_id,),
        ).fetchone()
        if not sh:
            return {"success": False, "not_found": True, "message": "المقرئ غير موجود"}
        if int(sh["is_deleted"]) == 0:
            return {"success": False, "bad_request": True, "message": "لا يمكن الإزالة النهائية لمقرئ نشط؛ يجب نقله للأرشيف أولاً."}

        ij_cnt = cursor.execute("SELECT COUNT(*) FROM ijazahs WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]
        sess_cnt = cursor.execute("SELECT COUNT(*) FROM sessions WHERE sheikh_id = ?", (sheikh_id,)).fetchone()[0]
        if ij_cnt > 0 or sess_cnt > 0:
            return {
                "success": False,
                "protected": True,
                "message": f"حصانة أرشيفية دائمة: المقرئ ({sh['name']}) يمتلك سجلاً علمياً موثقاً ({ij_cnt} إجازة و {sess_cnt} جلسة)؛ يُحفظ في ديوان الأرشيف للمركز ولا يُمحى نهائياً حفاظاً على شهادات الطلاب وتاريخهم.",
            }

        stu_with_history = cursor.execute("""
            SELECT COUNT(*) FROM students st
            WHERE st.assigned_sheikh_id = ?
              AND (
                  EXISTS (SELECT 1 FROM sessions s WHERE s.student_id = st.id)
                  OR EXISTS (SELECT 1 FROM ijazahs ij WHERE ij.student_id = st.id)
              )
        """, (sheikh_id,)).fetchone()[0]
        if stu_with_history > 0:
            return {
                "success": False,
                "protected": True,
                "message": f"حصانة أرشيفية: يوجد ({stu_with_history}) طلاب مرتبطون بهذا المقرئ يمتلكون جلسات أو إجازات تاريخية؛ انقلهم لمقرئ آخر أولاً.",
            }

        # نسخة احتياطية وقائية إلزامية قبل الإزالة النهائية للمسودة الفارغة
        try:
            os.makedirs(AUTO_BACKUP_DIR, exist_ok=True)
            ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            bak_p = os.path.join(AUTO_BACKUP_DIR, f"quran_tajweed_pre_purge_sheikh_{sheikh_id}_{ts}.db")
            dst_b = sqlite3.connect(bak_p, timeout=10.0)
            try:
                conn.backup(dst_b)
            finally:
                dst_b.close()
        except Exception as e:
            print(f"[تحذير] نسخة قبل إزالة مسودة المقرئ: {e}")

        cursor.execute("PRAGMA foreign_keys = ON;")
        cursor.execute("BEGIN IMMEDIATE;")

        empty_stu_ids = [
            r[0] for r in cursor.execute("SELECT id FROM students WHERE assigned_sheikh_id = ?", (sheikh_id,)).fetchall()
        ]
        for sid in empty_stu_ids:
            cursor.execute("DELETE FROM reading_appointments WHERE student_id = ?", (sid,))
            cursor.execute("DELETE FROM student_circle_enrollments WHERE student_id = ?", (sid,))
            cursor.execute("DELETE FROM student_reading_paths WHERE student_id = ?", (sid,))
            cursor.execute("DELETE FROM student_khatmahs WHERE student_id = ?", (sid,))
            cursor.execute("DELETE FROM students WHERE id = ?", (sid,))

        cursor.execute("DELETE FROM reading_appointments WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute("DELETE FROM sheikh_asanid WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute("DELETE FROM sheikh_session_tracks WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute("DELETE FROM sheikh_workdays_config WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute("DELETE FROM custom_holidays WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute("DELETE FROM sync_saved_credentials WHERE sheikh_id = ?", (sheikh_id,))
        cursor.execute("DELETE FROM sheikhs WHERE id = ? AND COALESCE(is_deleted, 0) = 1", (sheikh_id,))

        fk_violations = cursor.execute("PRAGMA foreign_key_check;").fetchall()
        if fk_violations:
            conn.rollback()
            raise RuntimeError(f"فشل فحص سلامة العلاقات المرجعية: {fk_violations}")

        conn.commit()
        return {"success": True, "message": f"تمت إزالة المسودة الفارغة للمقرئ ({sh['name']}) نهائياً."}
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()


def get_deleted_sheikhs() -> List[Dict[str, Any]]:
    """استرجاع المقرئين المحفوظين في ديوان الأرشيف المؤسسي مع إحصاءاتهم الكاملة"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        rows = cursor.execute("""
            SELECT sh.*,
                   sh.title_kunya AS title,
                   (SELECT COUNT(*) FROM students st WHERE st.assigned_sheikh_id = sh.id) AS archived_students_count,
                   (SELECT COUNT(*) FROM sheikh_asanid sa WHERE sa.sheikh_id = sh.id) AS asanid_count,
                   (SELECT COUNT(*) FROM sessions s WHERE s.sheikh_id = sh.id) AS total_sessions,
                   (SELECT COUNT(*) FROM ijazahs ij WHERE ij.sheikh_id = sh.id) AS total_ijazahs
            FROM sheikhs sh
            WHERE COALESCE(sh.is_deleted, 0) = 1
            ORDER BY sh.deleted_at DESC, sh.id DESC
        """).fetchall()
        res = []
        for r in rows:
            d = _sanitize_sheikh_dict(dict(r))
            d["has_archival_immunity"] = (d.get("total_sessions", 0) > 0 or d.get("total_ijazahs", 0) > 0)
            res.append(d)
        return res
    finally:
        conn.close()


def get_institutional_archive_overview(search: str = "", category: str = "all") -> Dict[str, Any]:
    """
    محرك ديوان الأرشيف المؤسسي الشامل للمركز:
    - يبحث فورياً (مع تطبيع عربي وفك تشفير آمن في الذاكرة) عبر جميع الطلاب المؤرشفين أو التابعين لمقرئ مؤرشف،
      والمقرئين المؤرشفين، بل وحتى الطلاب المُجازين النشطين عند البحث عن إجازة/طالب في سجل المركز!
    """
    from repositories.students_repo import _decrypt_student_dict

    q_norm = _normalize_arabic_search(search)
    sheikhs_archived = get_deleted_sheikhs()

    conn = get_connection()
    try:
        cursor = conn.cursor()
        # الطلاب المؤرشفون (إما stu.is_deleted = 1 أو شيخهم sh.is_deleted = 1)، وعند وجود نص بحث نشمل أيضاً أي طالب مُجاز في المركز لتسهيل استخراج بدل فاقد!
        include_graduated_active = bool(q_norm) or category == "graduates"
        stu_where = """
            WHERE (
                COALESCE(s.is_deleted, 0) = 1
                OR COALESCE(sh.is_deleted, 0) = 1
        """ + (" OR EXISTS (SELECT 1 FROM ijazahs ij2 WHERE ij2.student_id = s.id)" if include_graduated_active else "") + ")"

        stu_rows = cursor.execute(f"""
            SELECT s.*,
                   sh.name AS sheikh_name,
                   sh.title_kunya AS sheikh_title,
                   COALESCE(sh.is_deleted, 0) AS sheikh_is_deleted,
                   (SELECT COUNT(*) FROM sessions ss WHERE ss.student_id = s.id) AS total_sessions,
                   (SELECT COUNT(*) FROM sessions ss WHERE ss.student_id = s.id AND ss.attendance_status = 'present') AS present_sessions,
                   (SELECT COUNT(*) FROM ijazahs ij WHERE ij.student_id = s.id) AS ijazahs_count,
                   (SELECT COUNT(*) FROM student_khatmahs sk WHERE sk.student_id = s.id) AS khatmahs_count,
                   (SELECT GROUP_CONCAT( COALESCE(ij.ijazah_type, '') || ' ' || COALESCE(ij.certificate_number, '') || ' ' || COALESCE(ij.qari, '') || ' ' || COALESCE(ij.rawi, ''), ' | ')
                    FROM ijazahs ij WHERE ij.student_id = s.id) AS ijazahs_search_blob,
                   (SELECT MAX(ss.session_date) FROM sessions ss WHERE ss.student_id = s.id) AS last_session_date
            FROM students s
            LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
            {stu_where}
            ORDER BY COALESCE(s.deleted_at, s.updated_at, s.created_at) DESC, s.id DESC
        """).fetchall()

        students_out = []
        for r in stu_rows:
            d = _decrypt_student_dict(dict(r))
            d["has_archival_immunity"] = (d.get("total_sessions", 0) > 0 or d.get("ijazahs_count", 0) > 0)
            d["is_graduated"] = d.get("ijazahs_count", 0) > 0
            d["is_effectively_archived"] = bool(d.get("is_deleted") or d.get("sheikh_is_deleted"))

            if q_norm:
                hay = _normalize_arabic_search(" ".join([
                    str(d.get("name") or ""),
                    str(d.get("nickname") or ""),
                    str(d.get("student_number") or ""),
                    str(d.get("phone") or ""),
                    str(d.get("sheikh_name") or ""),
                    str(d.get("target_qiraat") or ""),
                    str(d.get("ijazahs_search_blob") or ""),
                ]))
                if q_norm not in hay:
                    continue

            if category == "graduates" and not d["is_graduated"]:
                continue
            if category == "students" and not d["is_effectively_archived"]:
                continue
            if category == "drafts" and (d["has_archival_immunity"] or not d["is_effectively_archived"]):
                continue

            students_out.append(d)

        filtered_sheikhs = []
        for sh in sheikhs_archived:
            if q_norm:
                hay_sh = _normalize_arabic_search(" ".join([
                    str(sh.get("name") or ""),
                    str(sh.get("title_kunya") or ""),
                    str(sh.get("country") or ""),
                    str(sh.get("qiraat_sanad") or ""),
                ]))
                if q_norm not in hay_sh:
                    continue
            if category == "graduates" and sh.get("total_ijazahs", 0) == 0:
                continue
            if category == "drafts" and sh.get("has_archival_immunity"):
                continue
            filtered_sheikhs.append(sh)

        if category == "sheikhs":
            students_final = []
            sheikhs_final = filtered_sheikhs
        elif category == "students":
            students_final = students_out
            sheikhs_final = []
        else:
            students_final = students_out
            sheikhs_final = filtered_sheikhs

        active_sheikhs_list = [
            {"id": r["id"], "name": r["name"], "title_kunya": r["title_kunya"]}
            for r in cursor.execute(
                "SELECT id, name, title_kunya FROM sheikhs WHERE COALESCE(is_deleted, 0) = 0 ORDER BY id ASC"
            ).fetchall()
        ]

        return {
            "counts": {
                "archived_sheikhs": len(sheikhs_archived),
                "archived_students": sum(1 for x in students_out if x["is_effectively_archived"]) if not q_norm and category == "all" else cursor.execute(
                    "SELECT COUNT(*) FROM students s LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id WHERE COALESCE(s.is_deleted, 0) = 1 OR COALESCE(sh.is_deleted, 0) = 1"
                ).fetchone()[0],
                "total_center_ijazahs": cursor.execute("SELECT COUNT(*) FROM ijazahs").fetchone()[0],
                "drafts_count": sum(1 for x in sheikhs_archived if not x["has_archival_immunity"]) + cursor.execute(
                    """SELECT COUNT(*) FROM students s
                       WHERE COALESCE(s.is_deleted, 0) = 1
                         AND NOT EXISTS (SELECT 1 FROM sessions ss WHERE ss.student_id = s.id)
                         AND NOT EXISTS (SELECT 1 FROM ijazahs ij WHERE ij.student_id = s.id)"""
                ).fetchone()[0],
            },
            "sheikhs": sheikhs_final,
            "students": students_final,
            "active_sheikhs": active_sheikhs_list,
        }
    finally:
        conn.close()


def get_archived_student_dossier(student_id: int) -> Optional[Dict[str, Any]]:
    """
    الملف الأكاديمي التاريخي الكامل للطالب في ديوان المركز (قراءة فقط، بدون حد 30 جلسة، وبدون اشتراط تفعيل المقرئ):
    يعرض كل جلسة قرأها، متى قرأها، على أي مقرئ، ختماته، سجل تنقلاته، وإجازاته الجاهزة للطباعة بسندها الأصلي.
    """
    from repositories.students_repo import _decrypt_student_dict

    conn = get_connection()
    try:
        cursor = conn.cursor()
        stu = cursor.execute("""
            SELECT s.*,
                   sh.name AS sheikh_name,
                   sh.title_kunya AS sheikh_title,
                   COALESCE(sh.is_deleted, 0) AS sheikh_is_deleted
            FROM students s
            LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id
            WHERE s.id = ?
        """, (student_id,)).fetchone()
        if not stu:
            return None
        student_data = _decrypt_student_dict(dict(stu))

        sessions = [
            dict(r) for r in cursor.execute("""
                SELECT sess.*,
                       sh.name AS sheikh_name,
                       sh.title_kunya AS sheikh_title
                FROM sessions sess
                LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id
                WHERE sess.student_id = ?
                ORDER BY sess.session_date DESC, sess.id DESC
            """, (student_id,)).fetchall()
        ]

        ijazahs = get_all_ijazahs(student_id=student_id, include_archived=True)

        khatmahs = [
            dict(r) for r in cursor.execute("""
                SELECT sk.*, sh.name AS sheikh_name
                FROM student_khatmahs sk
                LEFT JOIN sheikhs sh ON sk.sheikh_id = sh.id
                WHERE sk.student_id = ?
                ORDER BY sk.khatmah_number DESC, sk.id DESC
            """, (student_id,)).fetchall()
        ]

        transfers = [
            dict(r) for r in cursor.execute("""
                SELECT h.*,
                       sh1.name AS from_sheikh_name,
                       sh2.name AS to_sheikh_name
                FROM student_teacher_history h
                LEFT JOIN sheikhs sh1 ON h.from_sheikh_id = sh1.id
                LEFT JOIN sheikhs sh2 ON h.to_sheikh_id = sh2.id
                WHERE h.student_id = ?
                ORDER BY h.id DESC
            """, (student_id,)).fetchall()
        ]

        present_cnt = sum(1 for x in sessions if x.get("attendance_status") == "present")
        student_data["has_archival_immunity"] = (len(sessions) > 0 or len(ijazahs) > 0)

        return {
            "student": student_data,
            "stats": {
                "total_sessions": len(sessions),
                "present_sessions": present_cnt,
                "absent_sessions": len(sessions) - present_cnt,
                "ijazahs_count": len(ijazahs),
                "khatmahs_count": len(khatmahs),
            },
            "ijazahs": ijazahs,
            "khatmahs": khatmahs,
            "sessions": sessions,
            "teacher_history": transfers,
        }
    finally:
        conn.close()


def get_archived_sheikh_dossier(sheikh_id: int) -> Optional[Dict[str, Any]]:
    """الملف التاريخي الكامل للمقرئ في ديوان المركز: أسانيده، الطلاب الذين قرؤوا عليه، والإجازات التي منحها"""
    from repositories.students_repo import _decrypt_student_dict

    sh = get_sheikh_by_id(sheikh_id, include_deleted=True)
    if not sh:
        return None
    asanid = get_sheikh_asanid(sheikh_id)

    conn = get_connection()
    try:
        cursor = conn.cursor()
        ijazahs = [
            dict(r) for r in cursor.execute("""
                SELECT ij.*, stu.name AS student_name, stu.student_number
                FROM ijazahs ij
                JOIN students stu ON ij.student_id = stu.id
                WHERE ij.sheikh_id = ?
                ORDER BY ij.date_obtained DESC, ij.id DESC
            """, (sheikh_id,)).fetchall()
        ]
        for ij in ijazahs:
            dec = _decrypt_student_dict({"name": ij.get("student_name")})
            ij["student_name"] = dec.get("name")

        students_rows = cursor.execute("""
            SELECT s.id, s.name, s.student_number, COALESCE(s.is_deleted, 0) AS is_deleted,
                   s.assigned_sheikh_id,
                   sh_cur.name AS current_sheikh_name,
                   (SELECT COUNT(*) FROM sessions ss WHERE ss.student_id = s.id AND ss.sheikh_id = ?) AS sessions_with_sheikh,
                   (SELECT COUNT(*) FROM ijazahs ij WHERE ij.student_id = s.id AND ij.sheikh_id = ?) AS ijazahs_with_sheikh
            FROM students s
            LEFT JOIN sheikhs sh_cur ON s.assigned_sheikh_id = sh_cur.id
            WHERE s.assigned_sheikh_id = ?
               OR EXISTS (SELECT 1 FROM sessions ss2 WHERE ss2.student_id = s.id AND ss2.sheikh_id = ?)
               OR EXISTS (SELECT 1 FROM ijazahs ij2 WHERE ij2.student_id = s.id AND ij2.sheikh_id = ?)
            ORDER BY ijazahs_with_sheikh DESC, sessions_with_sheikh DESC, s.id ASC
        """, (sheikh_id, sheikh_id, sheikh_id, sheikh_id, sheikh_id)).fetchall()
        students_list = []
        for r in students_rows:
            d = _decrypt_student_dict(dict(r))
            students_list.append(d)

        return {
            "sheikh": sh,
            "asanid": asanid,
            "ijazahs": ijazahs,
            "students": students_list,
        }
    finally:
        conn.close()


def restore_or_transfer_archived_student(student_id: int, target_sheikh_id: Optional[int] = None) -> Dict[str, Any]:
    """إعادة قيد طالب من ديوان الأرشيف وتوجيهه إلى مقرئ نشط (أو إعادته لمقرئه الأصلي إن كان نشطاً) مع حفظ تاريخه السابق كاملاً"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        stu = cursor.execute(
            "SELECT id, name, assigned_sheikh_id, COALESCE(is_deleted, 0) AS is_deleted FROM students WHERE id = ?",
            (student_id,),
        ).fetchone()
        if not stu:
            return {"success": False, "not_found": True, "message": "الطالب غير موجود"}

        old_sh_id = stu["assigned_sheikh_id"]
        dest_sh_id = int(target_sheikh_id) if target_sheikh_id else old_sh_id
        if dest_sh_id:
            sh_chk = cursor.execute(
                "SELECT id, name, COALESCE(is_deleted, 0) AS is_deleted FROM sheikhs WHERE id = ?",
                (dest_sh_id,),
            ).fetchone()
            if not sh_chk or int(sh_chk["is_deleted"]) == 1:
                return {
                    "success": False,
                    "requires_active_sheikh": True,
                    "message": "المقرئ السابق لهذا الطالب مطوي القيد في الأرشيف؛ يرجى اختيار مقرئ نشط حالياً لإلحاق الطالب به أو استعادة مقرئه أولاً.",
                }
        else:
            return {"success": False, "requires_active_sheikh": True, "message": "يرجى تحديد المقرئ النشط لإلحاق الطالب به."}

        now_iso = datetime.datetime.now().isoformat(timespec="seconds")
        cursor.execute("BEGIN IMMEDIATE;")
        cursor.execute("""
            UPDATE students
            SET is_deleted = 0,
                deleted_at = NULL,
                restored_at = ?,
                deletion_reason = NULL,
                archive_batch_id = NULL,
                archived_by_sheikh_id = NULL,
                assigned_sheikh_id = ?,
                assigned_track_id = CASE WHEN assigned_sheikh_id = ? THEN assigned_track_id ELSE NULL END,
                updated_at = ?
            WHERE id = ?
        """, (now_iso, dest_sh_id, dest_sh_id, now_iso, student_id))

        if old_sh_id != dest_sh_id:
            cursor.execute("""
                INSERT INTO student_teacher_history (student_id, from_sheikh_id, to_sheikh_id, action_type, effective_date, notes)
                VALUES (?, ?, ?, 'restore_and_transfer', ?, 'إعادة قيد من ديوان الأرشيف وتوجيه لمقرئ نشط')
            """, (student_id, old_sh_id, dest_sh_id, now_iso))

        conn.commit()
        return {"success": True, "student_id": student_id, "assigned_sheikh_id": dest_sh_id, "message": "تمت إعادة قيد الطالب وتوجيهه للمقرئ النشط بنجاح."}
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()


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

