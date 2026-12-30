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
from repositories.students_repo import *
_REF_TEXT_CACHE_LOCK = threading.Lock()
_CACHED_RUB_TEXT_MAP: Optional[Dict[int, str]] = None
_CACHED_MUSHAF_BY_NUM: Optional[Dict[Tuple[int, int], str]] = None
_CACHED_MUSHAF_BY_NORM: Optional[Dict[Tuple[str, int], str]] = None

def _norm_surah_ref_key(name: str) -> str:
    s = (name or "").strip()
    if s.startswith("سورة "):
        s = s[5:].strip()
    return s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه")

def _ensure_reference_text_caches() -> Tuple[Dict[int, str], Dict[Tuple[int, int], str], Dict[Tuple[str, int], str]]:
    """تحميل كاش خفيف لمرة واحدة في الذاكرة لنصوص الأرباع (240 صفاً) وآيات المصحف من quran_reference.db"""
    global _CACHED_RUB_TEXT_MAP, _CACHED_MUSHAF_BY_NUM, _CACHED_MUSHAF_BY_NORM
    if _CACHED_RUB_TEXT_MAP is not None and _CACHED_MUSHAF_BY_NUM is not None and _CACHED_MUSHAF_BY_NORM is not None:
        return _CACHED_RUB_TEXT_MAP, _CACHED_MUSHAF_BY_NUM, _CACHED_MUSHAF_BY_NORM
    with _REF_TEXT_CACHE_LOCK:
        if _CACHED_RUB_TEXT_MAP is not None and _CACHED_MUSHAF_BY_NUM is not None and _CACHED_MUSHAF_BY_NORM is not None:
            return _CACHED_RUB_TEXT_MAP, _CACHED_MUSHAF_BY_NUM, _CACHED_MUSHAF_BY_NORM
        rub_map: Dict[int, str] = {}
        by_num: Dict[Tuple[int, int], str] = {}
        by_norm: Dict[Tuple[str, int], str] = {}
        try:
            rc = get_reference_connection()
            try:
                for r_ov, r_txt in rc.execute(
                    "SELECT rub_overall, start_text FROM quran_rub WHERE rub_overall IS NOT NULL;"
                ).fetchall():
                    if r_ov is not None and r_txt is not None:
                        rub_map[int(r_ov)] = r_txt
                for s_num, s_name, a_num, a_txt in rc.execute(
                    "SELECT surah_number, surah_name, ayah_number, ayah_text FROM quran_mushaf;"
                ).fetchall():
                    if a_num is None or a_txt is None:
                        continue
                    a_i = int(a_num)
                    if s_num is not None:
                        by_num[(int(s_num), a_i)] = a_txt
                    if s_name:
                        by_norm[(_norm_surah_ref_key(s_name), a_i)] = a_txt
            finally:
                rc.close()
        except Exception:
            pass
        _CACHED_RUB_TEXT_MAP = rub_map
        _CACHED_MUSHAF_BY_NUM = by_num
        _CACHED_MUSHAF_BY_NORM = by_norm
        return _CACHED_RUB_TEXT_MAP, _CACHED_MUSHAF_BY_NUM, _CACHED_MUSHAF_BY_NORM

def _lookup_canonical_ayah_text(surah: Optional[str], from_verse: Any) -> Optional[str]:
    if not surah or from_verse is None:
        return None
    try:
        v_i = int(from_verse)
    except (ValueError, TypeError):
        return None
    _, by_num, by_norm = _ensure_reference_text_caches()
    s_num, s_clean = clean_surah_name(surah)
    if s_num is not None:
        txt = by_num.get((int(s_num), v_i))
        if txt is not None:
            return txt
    if s_clean:
        return by_norm.get((_norm_surah_ref_key(s_clean), v_i))
    return None

def _strip_redundant_reference_texts_for_storage(
    surah: Optional[str],
    from_verse: Any,
    ayah_text: Optional[str],
    rub_overall: Any,
    rub_start_text: Optional[str],
) -> Tuple[Optional[str], Optional[str]]:
    """عدم تخزين النص القرآني المكرر في sessions إن كان يطابق النص المرجعي حرفياً (مع حفظ أي نص مخصص)"""
    if not os.path.exists(get_resolved_reference_db_path()):
        return ayah_text, rub_start_text
    rub_map, _, _ = _ensure_reference_text_caches()
    out_rub = rub_start_text
    if out_rub is not None and rub_overall is not None:
        try:
            ref_rub = rub_map.get(int(rub_overall))
            if ref_rub is not None and (out_rub.strip() == "" or out_rub.strip() == ref_rub.strip()):
                out_rub = None
        except (ValueError, TypeError):
            pass
    out_ayah = ayah_text
    if out_ayah is not None and surah and from_verse is not None:
        ref_ayah = _lookup_canonical_ayah_text(surah, from_verse)
        if ref_ayah is not None and (out_ayah.strip() == "" or out_ayah.strip() == ref_ayah.strip()):
            out_ayah = None
    return out_ayah, out_rub

def _hydrate_session_reference_texts(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """استكمال rub_start_text و ayah_text ديناميكياً من كاش quran_reference.db عند كونها NULL"""
    if not rows:
        return rows
    needs_any = any(
        (not r.get("rub_start_text") and r.get("rub_overall") is not None)
        or (not r.get("ayah_text") and r.get("surah") and r.get("from_verse") is not None)
        for r in rows
        if r
    )
    if not needs_any:
        return rows
    rub_map, by_num, by_norm = _ensure_reference_text_caches()
    for r in rows:
        if not r:
            continue
        if not r.get("rub_start_text") and r.get("rub_overall") is not None:
            try:
                ref_rub = rub_map.get(int(r["rub_overall"]))
                if ref_rub:
                    r["rub_start_text"] = ref_rub
            except (ValueError, TypeError):
                pass
        if not r.get("ayah_text") and r.get("surah") and r.get("from_verse") is not None:
            try:
                v_i = int(r["from_verse"])
                s_num, s_clean = clean_surah_name(r["surah"])
                ref_ayah = by_num.get((int(s_num), v_i)) if s_num is not None else None
                if ref_ayah is None and s_clean:
                    ref_ayah = by_norm.get((_norm_surah_ref_key(s_clean), v_i))
                if ref_ayah:
                    r["ayah_text"] = ref_ayah
            except (ValueError, TypeError):
                pass
    return rows

def get_all_absence_reasons() -> List[Dict[str, Any]]:
    """استرجاع أسباب الغياب مصنفة في أبوابها المهنية"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT id, category, reason_text, description, is_common

    FROM absence_reasons

    ORDER BY id ASC

    """)
    rows = cursor.fetchall()
    conn.close()
    grouped = {}
    for r in rows:
        cat = r["category"]
        if cat not in grouped:
            grouped[cat] = {
                "category": cat,
                "reasons": []
            }
        grouped[cat]["reasons"].append(dict(r))
    return list(grouped.values())

def get_sheikh_absence_reasons() -> List[Dict[str, Any]]:
    """استرجاع قائمة الأعذار الخاصة باعتذار المقرأة والشيخ المقرئ"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT id, category, reason_text, description, is_common

    FROM absence_reasons

    WHERE category = 'أعذار من جهة المقرأة والشيخ المقرئ'

    ORDER BY id ASC

    """)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def create_sheikh_absence_reason(reason_text: str, description: str = "") -> int:
    """إضافة عذر جديد لقائمة أعذار المقرأة والشيخ المقرئ"""
    clean_text = reason_text.strip()
    if not clean_text:
        raise ValueError("نص العذر مطلوب")
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    INSERT INTO absence_reasons (category, reason_text, description, is_common)

    VALUES ('أعذار من جهة المقرأة والشيخ المقرئ', ?, ?, 0)

    """, (clean_text, (description or "").strip()))
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return new_id

def delete_sheikh_absence_reason(reason_id: int) -> bool:
    """حذف عذر مخصص من قائمة أعذار المقرأة والشيخ المقرئ"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    DELETE FROM absence_reasons

    WHERE id = ? AND category = 'أعذار من جهة المقرأة والشيخ المقرئ'

    """, (reason_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted

def create_session(data: Dict[str, Any]) -> int:
    conn = get_connection()
    cursor = conn.cursor()
    student_id = int(data["student_id"])
    session_date = data["session_date"]
    attendance_status = data.get("attendance_status", "present")
    absence_reason = (data.get("absence_reason") or "").strip() if attendance_status == "absent" else None
    if attendance_status == "absent" and not absence_reason:
        absence_reason = "غياب بدون عذر"

    # إذا كان الطالب حاضراً ومتسمعاً، نلغي أي تسجيل غياب تلقائي بدون عذر مسجل سابقاً لهذا اليوم
    if attendance_status == "present":
        cursor.execute("""

        DELETE FROM sessions WHERE student_id = ? AND session_date = ? AND attendance_status = 'absent' AND (absence_reason IS NULL OR absence_reason LIKE '%بدون عذر%' OR absence_reason LIKE '%غير نشط%' OR absence_reason LIKE '%تخلف عن حلقة%')

        """, (student_id, session_date))

        # إنهاء العذر المؤقت للطالب تلقائياً بمجرد تسجيل حضوره للجلسة
        cursor.execute("""
        UPDATE students
        SET standing_excuse_type = NULL, standing_excuse_reason = NULL, standing_excuse_date = NULL
        WHERE id = ? AND standing_excuse_type = 'until_next_session'
        """, (student_id,))
    surah = (data.get("surah") or "").strip() or None if attendance_status == "present" else None
    to_surah = data.get("to_surah") if attendance_status == "present" and data.get("to_surah") else None
    if to_surah == surah or not to_surah:
        to_surah = None
    from_verse = data.get("from_verse") if attendance_status == "present" and data.get("from_verse") else None
    to_verse = data.get("to_verse") if attendance_status == "present" and data.get("to_verse") else None
    page_number = data.get("page_number") if attendance_status == "present" and data.get("page_number") else None
    ayah_text = data.get("ayah_text") if attendance_status == "present" else None
    tajweed_errors_text = (data.get("tajweed_errors_text") or "").strip() or None if attendance_status == "present" else None
    grade = data.get("grade").strip() if attendance_status == "present" and data.get("grade") and str(data.get("grade")).strip() else None

    # استعلام تلقائي عن نص الآية ورقم الصفحة من المصحف إن لم يتم توفيرها
    if attendance_status == "present" and surah:
        clean_surah = surah.strip()
        if clean_surah.startswith("سورة "):
            clean_surah = clean_surah[5:].strip()

        # أولوية تحديد رقم الصفحة تكون لآية النهاية (إلى آية) إن وُجدت، وإلا لآية البداية دائماً
        target_page_surah = (to_surah or surah).strip()
        if target_page_surah.startswith("سورة "):
            target_page_surah = target_page_surah[5:].strip()
        target_page_ayah = to_verse or from_verse
        ref_conn_mushaf = get_reference_connection()
        ref_cursor = ref_conn_mushaf.cursor()
        if not page_number and target_page_surah and target_page_ayah:
            s_num, s_clean = clean_surah_name(target_page_surah)
            p_match = None
            if s_num is not None:
                ref_cursor.execute("SELECT page_number FROM quran_mushaf WHERE surah_number = ? AND ayah_number = ? LIMIT 1", (s_num, int(target_page_ayah)))
                p_match = ref_cursor.fetchone()
            if not p_match and s_clean:
                ref_cursor.execute("SELECT page_number FROM quran_mushaf WHERE (surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?) AND ayah_number = ? LIMIT 1", (s_clean, s_clean, s_clean, int(target_page_ayah)))
                p_match = ref_cursor.fetchone()
            if not p_match and s_clean:
                norm_s = s_clean.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                ref_cursor.execute("SELECT page_number FROM quran_mushaf WHERE REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? AND ayah_number = ? LIMIT 1", (norm_s, int(target_page_ayah)))
                p_match = ref_cursor.fetchone()
            if p_match:
                page_number = p_match["page_number"]
        if from_verse and not ayah_text and surah:
            s_num, s_clean = clean_surah_name(surah)
            match = None
            if s_num is not None:
                ref_cursor.execute("SELECT ayah_text FROM quran_mushaf WHERE surah_number = ? AND ayah_number = ? LIMIT 1", (s_num, int(from_verse)))
                match = ref_cursor.fetchone()
            if not match and s_clean:
                ref_cursor.execute("SELECT ayah_text FROM quran_mushaf WHERE (surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?) AND ayah_number = ? LIMIT 1", (s_clean, s_clean, s_clean, int(from_verse)))
                match = ref_cursor.fetchone()
            if not match and s_clean:
                norm_s = s_clean.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                ref_cursor.execute("SELECT ayah_text FROM quran_mushaf WHERE REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? AND ayah_number = ? LIMIT 1", (norm_s, int(from_verse)))
                match = ref_cursor.fetchone()
            if match:
                ayah_text = match["ayah_text"]
        elif page_number and not from_verse and surah:
            s_num, s_clean = clean_surah_name(surah)
            match_p = None
            if s_num is not None:
                ref_cursor.execute("SELECT ayah_number, ayah_text FROM quran_mushaf WHERE surah_number = ? AND page_number = ? ORDER BY ayah_number ASC LIMIT 1", (s_num, int(page_number)))
                match_p = ref_cursor.fetchone()
            if not match_p and s_clean:
                ref_cursor.execute("SELECT ayah_number, ayah_text FROM quran_mushaf WHERE (surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?) AND page_number = ? ORDER BY ayah_number ASC LIMIT 1", (s_clean, s_clean, s_clean, int(page_number)))
                match_p = ref_cursor.fetchone()
            if match_p:
                from_verse = match_p["ayah_number"]
                if not ayah_text:
                    ayah_text = match_p["ayah_text"]
        ref_conn_mushaf.close()
    juz_number = data.get("juz_number") if attendance_status == "present" and data.get("juz_number") else None
    hizb_number = data.get("hizb_number") if attendance_status == "present" and data.get("hizb_number") else None
    rub_number = data.get("rub_number") if attendance_status == "present" and data.get("rub_number") else None
    rub_in_hizb = data.get("rub_in_hizb") if attendance_status == "present" and data.get("rub_in_hizb") else None
    rub_overall = data.get("rub_overall") if attendance_status == "present" and data.get("rub_overall") else None
    rub_start_text = data.get("rub_start_text") if attendance_status == "present" else None

    # استنتاج تلقائي دقيق للتقسيم القرآني بدلالة السورة والآية أو الصفحة
    if attendance_status == "present":
        target_s = to_surah or surah
        target_a = to_verse or from_verse
        div = get_quran_division(surah=target_s, ayah=target_a, page=page_number, conn=conn)
        if not div and surah and from_verse:
            div = get_quran_division(surah=surah, ayah=from_verse, page=page_number, conn=conn)
        if div:
            if not juz_number:
                juz_number = div.get("juz_number")
            if not hizb_number:
                hizb_number = div.get("hizb_number")
            if not rub_number:
                rub_number = div.get("rub_in_hizb")
            if not rub_in_hizb:
                rub_in_hizb = div.get("rub_in_hizb")
            if not rub_overall:
                rub_overall = div.get("rub_overall")
            if not rub_start_text:
                rub_start_text = div.get("start_text")
    ayah_text, rub_start_text = _strip_redundant_reference_texts_for_storage(
        surah, from_verse, ayah_text, rub_overall, rub_start_text
    )
    sheikh_id = data.get("sheikh_id")
    if sheikh_id:
        try:
            sheikh_id = int(sheikh_id)
        except (ValueError, TypeError):
            sheikh_id = None
    if not sheikh_id:
        sheikh_id = get_current_sheikh_id()
    if not sheikh_id:
        conn.close()
        raise ValueError("لا يمكن توثيق جلسة دون تحديد المقرئ المشرف.")

    # التحقق من ملكية الطالب للمقرئ المشرف ومنع تسجيل جلسات لطلاب مقرئين آخرين
    cursor.execute("SELECT id, assigned_sheikh_id FROM students WHERE id = ?", (student_id,))
    stu_curr = cursor.fetchone()
    if not stu_curr:
        conn.close()
        raise ValueError("الطالب المحدد غير موجود.")
    if stu_curr["assigned_sheikh_id"] and stu_curr["assigned_sheikh_id"] != sheikh_id:
        conn.close()
        raise PermissionError("غير مصرح: الطالب مسند إلى مقرئ آخر ولا يمكن لمقرئ آخر تسجيل جلسات أو معلومات له.")
    if not stu_curr["assigned_sheikh_id"] and sheikh_id:
        cursor.execute("UPDATE students SET assigned_sheikh_id = ? WHERE id = ?", (sheikh_id, student_id))
    reading_mode = (data.get("reading_mode") or "القراءة نظراً من المصحف").strip()
    qari = (data.get("qari") or "").strip() or None
    rawi = (data.get("rawi") or "").strip() or None
    tareeq = (data.get("tareeq") or "").strip() or None
    passage_status = (data.get("passage_status") or "").strip() or None
    revisit_notes = (data.get("revisit_notes") or "").strip() or None
    track_id = data.get("track_id")
    if track_id:
        try:
            track_id = int(track_id)
        except Exception:
            track_id = None
    else:
        try:
            cursor.execute("SELECT assigned_track_id FROM students WHERE id = ?", (student_id,))
            stu_row = cursor.fetchone()
            if stu_row and stu_row["assigned_track_id"]:
                track_id = int(stu_row["assigned_track_id"])
        except Exception:
            pass
    lesson_type = (data.get("lesson_type") or "").strip() or None

    # استخراج رقم الختمة الحالية للطالب لربط الجلسة بختمتها الصحيحة
    khatmah_number = data.get("khatmah_number")
    if not khatmah_number:
        try:
            cursor.execute("SELECT COALESCE(current_khatmah_number, 1) FROM students WHERE id = ?", (student_id,))
            k_row = cursor.fetchone()
            khatmah_number = k_row[0] if k_row else 1
        except Exception:
            khatmah_number = 1
    start_time = (data.get("start_time") or "").strip() or None
    end_time = (data.get("end_time") or "").strip() or None
    duration_minutes = data.get("duration_minutes")
    duration_display = (data.get("duration_display") or "").strip() or None
    cursor.execute("""
    INSERT INTO sessions (
        student_id, session_date, attendance_status, absence_reason, 
        surah, to_surah, from_verse, to_verse, page_number, ayah_text, tajweed_errors_text, grade,
        juz_number, hizb_number, rub_number, rub_in_hizb, rub_overall, rub_start_text, sheikh_id,
        reading_mode, qari, rawi, tareeq, passage_status, revisit_notes, track_id, lesson_type,
        khatmah_number, start_time, end_time, duration_minutes, duration_display
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        student_id, session_date, attendance_status, absence_reason,
        surah, to_surah, from_verse, to_verse, page_number, ayah_text, tajweed_errors_text, grade,
        juz_number, hizb_number, rub_number, rub_in_hizb, rub_overall, rub_start_text, sheikh_id,
        reading_mode, qari, rawi, tareeq, passage_status, revisit_notes, track_id, lesson_type,
        khatmah_number, start_time, end_time, duration_minutes, duration_display
    ))
    session_id = cursor.lastrowid

    # تسجيل الأخطاء في جدول session_errors إن وجدت
    if attendance_status == "present" and tajweed_errors_text:
        items = [item.strip() for item in tajweed_errors_text.replace("،", ",").split(",") if item.strip()]
        for item in items:
            cursor.execute("SELECT category_name FROM tajweed_rules WHERE rule_name = ? LIMIT 1", (item,))
            match = cursor.fetchone()
            cat_name = match["category_name"] if match else "تصحيحات التلاوة وضبط الأداء"
            cursor.execute("""

            INSERT INTO session_errors (session_id, student_id, error_rule, category)

            VALUES (?, ?, ?, ?)

            """, (session_id, student_id, item, cat_name))
    conn.commit()
    conn.close()
    return session_id

def get_session_by_student_and_date(student_id: int, session_date: str) -> Optional[Dict[str, Any]]:
    """التحقق مما إذا كانت هناك جلسة مسجلة مسبقاً للطالب في نفس التاريخ"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname, stu.gender as student_gender,            sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.gender as sheikh_gender,

           (

               SELECT MAX(p.session_date) 

               FROM sessions p 

               WHERE p.student_id = sess.student_id 

                 AND p.attendance_status = 'present'

           ) AS last_recitation_date,

           CAST(

               ROUND(

                   JULIANDAY(sess.session_date) - 

                   JULIANDAY(

                       COALESCE(

                           (

                               SELECT MAX(p2.session_date) 

                               FROM sessions p2 

                               WHERE p2.student_id = sess.student_id 

                                 AND p2.attendance_status = 'present'

                           ),

                           stu.enrollment_date,

                           sess.session_date

                       )

                   )

               ) AS INTEGER

           ) AS days_absent

    FROM sessions sess

    JOIN students stu ON sess.student_id = stu.id

    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

    WHERE sess.student_id = ? AND sess.session_date = ?

    ORDER BY sess.id DESC

    LIMIT 1

    """, (student_id, session_date))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    item = dict(row)
    _hydrate_session_reference_texts([item])
    return item

def get_sessions(student_id: Optional[int] = None, limit: int = 50, exclude_long_absent: bool = False, prioritize_recitations: bool = False, sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:
    if sheikh_id is None:
        sheikh_id = get_current_sheikh_id()
    if sheikh_id is None and student_id is None:
        return []
    conn = get_connection()
    cursor = conn.cursor()

    # مسار فائق السرعة لجلب آخر الجلسات المسجلة عبر CTE واستغلال الفهرس المركب (session_date DESC, id DESC)
    if prioritize_recitations and not student_id:
        candidate_limit = max(limit * 8, 250)
        cte_params = []
        if sheikh_id:
            subquery = "SELECT * FROM sessions WHERE (sheikh_id = ? OR sheikh_id IS NULL) ORDER BY session_date DESC, id DESC LIMIT ?"
            cte_params.extend([sheikh_id, candidate_limit])
        else:
            subquery = "SELECT * FROM sessions ORDER BY session_date DESC, id DESC LIMIT ?"
            cte_params.append(candidate_limit)
        sheikh_where_clause = ""
        if sheikh_id:
            sheikh_where_clause = "AND (sess.sheikh_id = ? OR (sess.sheikh_id IS NULL AND stu.assigned_sheikh_id = ?))"
            cte_params.extend([1 if exclude_long_absent else 0, sheikh_id, sheikh_id, limit])
        else:
            cte_params.extend([1 if exclude_long_absent else 0, limit])
        cte_query = f"""

        WITH candidate_sessions AS (

            SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname, stu.enrollment_date, stu.gender as student_gender,

                   sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.gender as sheikh_gender

            FROM (

                {subquery}

            ) sess

            JOIN students stu ON sess.student_id = stu.id

            LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

            WHERE (

                sess.attendance_status = 'present'

                OR (

                    sess.attendance_status = 'absent'

                    AND (

                        NOT ? OR (

                            EXISTS (

                                SELECT 1 FROM sessions p_sess 

                                WHERE p_sess.student_id = sess.student_id 

                                  AND p_sess.attendance_status = 'present' 

                                  AND p_sess.session_date >= date('now', '-30 days')

                            )

                            OR (

                                NOT EXISTS (

                                    SELECT 1 FROM sessions p_sess2 

                                    WHERE p_sess2.student_id = sess.student_id 

                                      AND p_sess2.attendance_status = 'present'

                                )

                                AND stu.enrollment_date >= date('now', '-30 days')

                            )

                        )

                    )

                )

            )
            {sheikh_where_clause}

        ),

        active_students AS (

            SELECT DISTINCT student_id FROM candidate_sessions

        ),

        student_last_present AS (

            SELECT student_id, MAX(session_date) as last_pres_date

            FROM sessions

            WHERE student_id IN (SELECT student_id FROM active_students)

              AND attendance_status = 'present'

            GROUP BY student_id

        )

        SELECT 

            c.*,

            lp.last_pres_date AS last_recitation_date,

            CAST(

                ROUND(

                    JULIANDAY(c.session_date) - 

                    JULIANDAY(COALESCE(lp.last_pres_date, c.enrollment_date, c.session_date))

                ) AS INTEGER

            ) AS days_absent

        FROM candidate_sessions c

        LEFT JOIN student_last_present lp ON c.student_id = lp.student_id

        ORDER BY 

            c.session_date DESC,

            (CASE 
                WHEN c.attendance_status = 'present' THEN 0 
                WHEN c.absence_reason IS NOT NULL AND c.absence_reason != '' AND c.absence_reason NOT LIKE '%بدون عذر%' THEN 1 
                ELSE 2 
            END) ASC,

            c.id DESC

        LIMIT ?;

        """
        cursor.execute(cte_query, cte_params)
        rows = cursor.fetchall()
        if len(rows) >= limit or not exclude_long_absent:
            result = [dict(row) for row in rows]
            conn.close()
            return result
    query = """

    SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname, stu.gender as student_gender,            sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.gender as sheikh_gender,

           (

               SELECT MAX(p.session_date) 

               FROM sessions p 

               WHERE p.student_id = sess.student_id 

                 AND p.attendance_status = 'present'

           ) AS last_recitation_date,

           CAST(

               ROUND(

                   JULIANDAY(sess.session_date) - 

                   JULIANDAY(

                       COALESCE(

                           (

                               SELECT MAX(p2.session_date) 

                               FROM sessions p2 

                               WHERE p2.student_id = sess.student_id 

                                 AND p2.attendance_status = 'present'

                           ),

                           stu.enrollment_date,

                           sess.session_date

                       )

                   )

               ) AS INTEGER

           ) AS days_absent

    FROM sessions sess

    JOIN students stu ON sess.student_id = stu.id

    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

    """
    params = []
    where_clauses = []
    if student_id:
        where_clauses.append("sess.student_id = ?")
        params.append(student_id)
    if sheikh_id:
        where_clauses.append("(sess.sheikh_id = ? OR (sess.sheikh_id IS NULL AND stu.assigned_sheikh_id = ?))")
        params.extend([sheikh_id, sheikh_id])
    if exclude_long_absent:

        # استبعاد الطلاب المنقطعين الذين تجاوز غيابهم شهراً كاملاً (30 يوماً):

        # تظهر جلسات الحضور دائماً، وتظهر جلسات الغياب فقط للطلاب النشطين الذين سجلوا حضوراً وتلاوة خلال آخر 30 يوماً

        # أو الطلاب الجدد الذين انتسبوا خلال آخر 30 يوماً
        where_clauses.append("""(

            sess.attendance_status = 'present'

            OR (

                sess.attendance_status = 'absent'

                AND (

                    EXISTS (

                        SELECT 1 FROM sessions p_sess 

                        WHERE p_sess.student_id = sess.student_id 

                          AND p_sess.attendance_status = 'present' 

                          AND p_sess.session_date >= date('now', '-30 days')

                    )

                    OR (

                        NOT EXISTS (

                            SELECT 1 FROM sessions p_sess2 

                            WHERE p_sess2.student_id = sess.student_id 

                              AND p_sess2.attendance_status = 'present'

                        )

                        AND stu.enrollment_date >= date('now', '-30 days')

                    )

                )

            )

        )""")
    if where_clauses:
        query += " WHERE " + " AND ".join(where_clauses)
    if prioritize_recitations:
        query += """ ORDER BY 

            sess.session_date DESC,

            (CASE 
                WHEN sess.attendance_status = 'present' THEN 0 
                WHEN sess.absence_reason IS NOT NULL AND sess.absence_reason != '' AND sess.absence_reason NOT LIKE '%بدون عذر%' THEN 1 
                ELSE 2 
            END) ASC,

            sess.id DESC

        LIMIT ?"""
    else:
        query += " ORDER BY sess.session_date DESC, sess.id DESC LIMIT ?"
    params.append(limit)
    cursor.execute(query, params)
    rows = cursor.fetchall()
    result = [dict(row) for row in rows]
    conn.close()
    _hydrate_session_reference_texts(result)
    return result

def get_student_last_session(student_id: int) -> Optional[Dict[str, Any]]:
    """الحصول على بيانات آخر جلسة مسجلة للطالب لعرضها في مستطيلات المقارنة"""
    conn = get_connection()
    cursor = conn.cursor()

    # 1. آخر جلسة تلاوة (حاضر وبها سورة مسجلة)
    cursor.execute("""

    SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname

    FROM sessions sess

    JOIN students stu ON sess.student_id = stu.id

    WHERE sess.student_id = ? AND sess.attendance_status = 'present' AND sess.surah IS NOT NULL
      AND (sess.khatmah_number = COALESCE(stu.current_khatmah_number, 1) OR (sess.khatmah_number IS NULL AND COALESCE(stu.current_khatmah_number, 1) = 1))

    ORDER BY sess.session_date DESC, sess.id DESC

    LIMIT 1

    """, (student_id,))
    recitation_row = cursor.fetchone()

    # 1.ب احتياطي آمن: أحدث جلسة تلاوة فعلية للطالب عموماً (لضمان عدم ضياع آخر جلسة عند انحراف رقم الختمة)
    cursor.execute("""
    SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname
    FROM sessions sess
    JOIN students stu ON sess.student_id = stu.id
    WHERE sess.student_id = ? AND sess.attendance_status = 'present'
      AND sess.surah IS NOT NULL AND TRIM(sess.surah) != ''
    ORDER BY sess.session_date DESC, sess.id DESC
    LIMIT 1
    """, (student_id,))
    any_recitation_row = cursor.fetchone()

    # 2. آخر جلسة عموماً (سواء حضور أو غياب)
    cursor.execute("""

    SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname

    FROM sessions sess

    JOIN students stu ON sess.student_id = stu.id

    WHERE sess.student_id = ?

    ORDER BY sess.session_date DESC, sess.id DESC

    LIMIT 1

    """, (student_id,))
    latest_row = cursor.fetchone()

    # 3. آخر ختمة مكتملة فعلياً للطالب (يُمنع اعتبار الختمات الجارية in_progress ختمةً منتهية)
    cursor.execute("""

    SELECT k.*, sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM student_khatmahs k

    LEFT JOIN sheikhs sh ON k.sheikh_id = sh.id

    WHERE k.student_id = ?
      AND COALESCE(k.status, '') != 'in_progress'
      AND k.completion_date IS NOT NULL
      AND TRIM(k.completion_date) != ''

    ORDER BY k.completion_date DESC, k.id DESC

    LIMIT 1

    """, (student_id,))
    khatmah_row = cursor.fetchone()
    latest_khatmah = dict(khatmah_row) if khatmah_row else None

    # 4. استعلام آخر تقدير مسجل للطالب في الختمة الحالية
    cursor.execute("""
    SELECT sess.grade
    FROM sessions sess
    JOIN students stu ON sess.student_id = stu.id
    WHERE sess.student_id = ? AND sess.grade IS NOT NULL AND TRIM(sess.grade) != ''
      AND (sess.khatmah_number = COALESCE(stu.current_khatmah_number, 1) OR (sess.khatmah_number IS NULL AND COALESCE(stu.current_khatmah_number, 1) = 1))
    ORDER BY sess.session_date DESC, sess.id DESC
    LIMIT 1
    """, (student_id,))
    khatmah_grade_row = cursor.fetchone()
    current_khatmah_grade = khatmah_grade_row[0] if khatmah_grade_row else None

    # 5. استعلام كافة مواضع الإعادة والتثبيت المعلقة التي لم تُجز بعد في الختمة الحالية (سجل الملاحقة المستمرة)
    cursor.execute("""
    SELECT sess.id, sess.session_date, sess.surah, sess.to_surah, sess.from_verse, sess.to_verse,
           sess.page_number, sess.hizb_number, sess.juz_number, sess.revisit_notes, sess.tajweed_errors_text,
           sess.passage_status, sess.revisit_resolved_status,
           sh.name as sheikh_name, sh.title_kunya as sheikh_title
    FROM sessions sess
    JOIN students stu ON sess.student_id = stu.id
    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id
    WHERE sess.student_id = ?
      AND sess.passage_status = 'needs_revisit'
      AND (sess.revisit_resolved_status IS NULL OR sess.revisit_resolved_status = '' OR sess.revisit_resolved_status = 'needs_revisit')
      AND (sess.khatmah_number = COALESCE(stu.current_khatmah_number, 1) OR (sess.khatmah_number IS NULL AND COALESCE(stu.current_khatmah_number, 1) = 1))
    ORDER BY sess.session_date ASC, sess.id ASC
    """, (student_id,))
    pending_rows = cursor.fetchall()
    pending_revisits = [dict(r) for r in pending_rows]
    conn.close()
    if not latest_row:
        return None
    latest_dict = dict(latest_row)

    def _rec_sort_key(row):
        if not row:
            return ("", 0)
        return (str(row["session_date"] or "").strip()[:10], int(row["id"] or 0))

    # اختيار الأحدث تاريخياً دائماً بين جلسة الختمة الحالية وأحدث جلسة تلاوة فعلية للطالب
    # لمنع حجب جلسة أحدث (مثلاً في الختمة الجديدة) بسبب انحراف current_khatmah_number إلى ختمة قديمة
    if _rec_sort_key(any_recitation_row) > _rec_sort_key(recitation_row):
        effective_recitation_row = any_recitation_row
    else:
        effective_recitation_row = recitation_row or any_recitation_row
    recitation_dict = dict(effective_recitation_row) if effective_recitation_row else None

    # التأكد من استكمال أرقام الجزء والحزب والربع الدقيق 100% بدلالة آخر آية وصل إليها الطالب
    for item in [recitation_dict, latest_dict]:
        if item and item.get("surah"):
            target_surah = item.get("to_surah") or item.get("surah")
            target_ayah = item.get("to_verse") or item.get("from_verse")
            div = get_quran_division(surah=target_surah, ayah=target_ayah, page=item.get("page_number"))
            if div:
                item["juz_number"] = div.get("juz_number") or item.get("juz_number")
                item["hizb_number"] = div.get("hizb_number") or item.get("hizb_number")
                item["rub_number"] = div.get("rub_in_hizb") or item.get("rub_number")
                item["rub_in_hizb"] = div.get("rub_in_hizb")
                item["rub_in_hizb_label"] = div.get("rub_in_hizb_label")
                item["rub_overall"] = div.get("rub_overall")
                item["rub_start_text"] = div.get("start_text")
    _hydrate_session_reference_texts([x for x in (recitation_dict, latest_dict) if x])

    # فحص ما إذا كان الطالب يبدأ ختمة جديدة بعد إتمام ختمة مكتملة فعلياً أو طالب جديد تماماً (حظر المقارنة بـ created_at نهائياً)
    is_new_khatmah = False
    if not effective_recitation_row:
        is_new_khatmah = True
    elif latest_khatmah:
        comp_date_str = str(latest_khatmah.get("completion_date") or "").strip()[:10]
        rec_date_str = str((recitation_dict.get("session_date") if recitation_dict else "") or "").strip()[:10]
        # فقط إذا كانت الختمة المكتملة بتاريخ فعلي أحدث من آخر تلاوة (أو بنفس اليوم ولم تبدأ جلسة في الختمة الجديدة بعد)
        if comp_date_str and rec_date_str:
            if comp_date_str > rec_date_str:
                is_new_khatmah = True
            elif comp_date_str == rec_date_str and recitation_row is None:
                is_new_khatmah = True
    if is_new_khatmah:
        return {
            "student_id": student_id,
            "has_previous_session": False,
            "last_session": None,
            "last_recitation": None,
            "pending_revisits": pending_revisits,
            "latest_khatmah": latest_khatmah,
            "is_new_khatmah": True,
            "current_khatmah_grade": None,
            "previous_khatmah_last_session": latest_dict
        }
    return {
        "student_id": student_id,
        "has_previous_session": (recitation_dict is not None),
        "last_session": latest_dict,
        "last_recitation": recitation_dict,
        "pending_revisits": pending_revisits,
        "latest_khatmah": latest_khatmah,
        "is_new_khatmah": False,
        "current_khatmah_grade": current_khatmah_grade
    }

def get_student_pending_revisits(student_id: int) -> List[Dict[str, Any]]:
    """استرجاع كافة مواضع الإعادة والتثبيت المعلقة للطالب في ختمته الحالية"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT sess.id, sess.session_date, sess.surah, sess.to_surah, sess.from_verse, sess.to_verse,
           sess.page_number, sess.hizb_number, sess.juz_number, sess.revisit_notes, sess.tajweed_errors_text,
           sess.passage_status, sess.revisit_resolved_status,
           sh.name as sheikh_name, sh.title_kunya as sheikh_title
    FROM sessions sess
    JOIN students stu ON sess.student_id = stu.id
    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id
    WHERE sess.student_id = ?
      AND sess.passage_status = 'needs_revisit'
      AND (sess.revisit_resolved_status IS NULL OR sess.revisit_resolved_status = '' OR sess.revisit_resolved_status = 'needs_revisit')
      AND (sess.khatmah_number = COALESCE(stu.current_khatmah_number, 1) OR (sess.khatmah_number IS NULL AND COALESCE(stu.current_khatmah_number, 1) = 1))
    ORDER BY sess.session_date ASC, sess.id ASC
    """, (student_id,))
    rows = cursor.fetchall()
    res = [dict(r) for r in rows]
    conn.close()
    return res

def resolve_student_revisit(session_id: int, resolved_status: str, resolving_session_id: Optional[int] = None) -> bool:
    """تحديث حالة موضع الإعادة والتثبيت المعلق (passed أو corrected أو needs_revisit)"""
    conn = get_connection()
    cursor = conn.cursor()
    import datetime
    today_iso = datetime.date.today().isoformat()
    if resolved_status in ('passed', 'corrected'):
        cursor.execute("""
        UPDATE sessions
        SET revisit_resolved_status = ?,
            revisit_resolved_date = ?,
            revisit_resolved_by_session_id = ?
        WHERE id = ?
        """, (resolved_status, today_iso, resolving_session_id, session_id))
    else:
        cursor.execute("""
        UPDATE sessions
        SET revisit_resolved_status = 'needs_revisit',
            revisit_resolved_date = NULL,
            revisit_resolved_by_session_id = NULL
        WHERE id = ?
        """, (session_id,))
    affected = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return affected

def get_session_by_id(session_id: int) -> Optional[Dict[str, Any]]:
    """استرجاع بيانات جلسة محددة بالتفصيل للتعديل"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT sess.*, stu.name as student_name, stu.nickname as student_nickname, stu.student_number, stu.gender as student_gender,

           sh.name as sheikh_name, sh.title_kunya as sheikh_title, sh.gender as sheikh_gender

    FROM sessions sess

    JOIN students stu ON sess.student_id = stu.id

    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

    WHERE sess.id = ?

    """, (session_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    item = dict(row)
    _hydrate_session_reference_texts([item])
    return item

def update_session(session_id: int, data: Dict[str, Any]) -> bool:
    """تعديل وحفظ بيانات جلسة مسجلة مسبقاً وتحديث أخطاء التجويد المرتبطة بها"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, student_id, session_date FROM sessions WHERE id = ?", (session_id,))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return False

    # تثبيت ملكية الجلسة للطالب الأصلي ومنع نقلها لطالب آخر أثناء التعديل
    student_id = existing["student_id"]
    session_date = data.get("session_date") or existing["session_date"]
    attendance_status = data.get("attendance_status", "present")
    absence_reason = (data.get("absence_reason") or "").strip() if attendance_status == "absent" else None
    if attendance_status == "absent" and not absence_reason:
        absence_reason = "غياب بدون عذر"
    surah = (data.get("surah") or "").strip() or None if attendance_status == "present" else None
    to_surah = data.get("to_surah") if attendance_status == "present" and data.get("to_surah") else None
    if to_surah == surah or not to_surah:
        to_surah = None
    from_verse = data.get("from_verse") if attendance_status == "present" else None
    to_verse = data.get("to_verse") if attendance_status == "present" else None
    page_number = data.get("page_number") if attendance_status == "present" else None
    ayah_text = data.get("ayah_text") if attendance_status == "present" else None
    tajweed_errors_text = data.get("tajweed_errors_text") if attendance_status == "present" else None
    grade = data.get("grade").strip() if attendance_status == "present" and data.get("grade") and str(data.get("grade")).strip() else None
    sheikh_id = data.get("sheikh_id")
    if sheikh_id is not None:
        try:
            sheikh_id = int(sheikh_id)
        except (ValueError, TypeError):
            sheikh_id = None
    reading_mode = (data.get("reading_mode") or "").strip() or None
    qari = (data.get("qari") or "").strip() or None
    rawi = (data.get("rawi") or "").strip() or None
    tareeq = (data.get("tareeq") or "").strip() or None
    passage_status = (data.get("passage_status") or "").strip() or None
    revisit_notes = data.get("revisit_notes")
    if revisit_notes is not None:
        revisit_notes = str(revisit_notes).strip() or None
    juz_number = data.get("juz_number") if attendance_status == "present" else None
    hizb_number = data.get("hizb_number") if attendance_status == "present" else None
    rub_number = data.get("rub_number") if attendance_status == "present" else None
    rub_in_hizb = data.get("rub_in_hizb") if attendance_status == "present" else None
    rub_overall = data.get("rub_overall") if attendance_status == "present" else None
    rub_start_text = data.get("rub_start_text") if attendance_status == "present" else None

    # استنتاج تلقائي دقيق للأرقام والنصوص في حال لم ترسل بالكامل
    if attendance_status == "present":
        target_s = to_surah or surah
        target_a = to_verse or from_verse

        # التأكد من ملء رقم الصفحة بدلالة آية النهاية إن وُجدت إن لم يُرسل رقم الصفحة
        ref_conn_upd = get_reference_connection()
        ref_cur_upd = ref_conn_upd.cursor()
        if not page_number and target_s and target_a:
            s_num, s_clean = clean_surah_name(target_s)
            pm = None
            if s_num is not None:
                ref_cur_upd.execute("SELECT page_number FROM quran_mushaf WHERE surah_number = ? AND ayah_number = ? LIMIT 1", (s_num, int(target_a)))
                pm = ref_cur_upd.fetchone()
            if not pm and s_clean:
                ref_cur_upd.execute("SELECT page_number FROM quran_mushaf WHERE (surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?) AND ayah_number = ? LIMIT 1", (s_clean, s_clean, s_clean, int(target_a)))
                pm = ref_cur_upd.fetchone()
            if not pm and s_clean:
                norm_s = s_clean.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                ref_cur_upd.execute("SELECT page_number FROM quran_mushaf WHERE REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? AND ayah_number = ? LIMIT 1", (norm_s, int(target_a)))
                pm = ref_cur_upd.fetchone()
            if pm:
                page_number = pm["page_number"]
        div = get_quran_division(surah=target_s, ayah=target_a, page=page_number)
        if not div and surah and from_verse:
            div = get_quran_division(surah=surah, ayah=from_verse, page=page_number)
        if div:
            juz_number = juz_number or div.get("juz_number")
            hizb_number = hizb_number or div.get("hizb_number")
            rub_number = rub_number or div.get("rub_in_hizb")
            rub_in_hizb = rub_in_hizb or div.get("rub_in_hizb")
            rub_overall = rub_overall or div.get("rub_overall")
            rub_start_text = rub_start_text or div.get("start_text")
            if not ayah_text and surah and from_verse:
                s_num, s_clean = clean_surah_name(surah)
                ay_m = None
                if s_num is not None:
                    ref_cur_upd.execute("SELECT ayah_text FROM quran_mushaf WHERE surah_number = ? AND ayah_number = ? LIMIT 1", (s_num, int(from_verse)))
                    ay_m = ref_cur_upd.fetchone()
                if not ay_m and s_clean:
                    ref_cur_upd.execute("SELECT ayah_text FROM quran_mushaf WHERE (surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?) AND ayah_number = ? LIMIT 1", (s_clean, s_clean, s_clean, int(from_verse)))
                    ay_m = ref_cur_upd.fetchone()
                if not ay_m and s_clean:
                    norm_s = s_clean.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                    ref_cur_upd.execute("SELECT ayah_text FROM quran_mushaf WHERE REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? AND ayah_number = ? LIMIT 1", (norm_s, int(from_verse)))
                    ay_m = ref_cur_upd.fetchone()
                if ay_m:
                    ayah_text = ay_m["ayah_text"]
        ref_conn_upd.close()
    ayah_text, rub_start_text = _strip_redundant_reference_texts_for_storage(
        surah, from_verse, ayah_text, rub_overall, rub_start_text
    )
    start_time = (data.get("start_time") or "").strip() or None if "start_time" in data else None
    end_time = (data.get("end_time") or "").strip() or None if "end_time" in data else None
    duration_minutes = data.get("duration_minutes") if "duration_minutes" in data else None
    duration_display = (data.get("duration_display") or "").strip() or None if "duration_display" in data else None
    cursor.execute("""
    UPDATE sessions
    SET student_id = ?, session_date = ?, attendance_status = ?, absence_reason = ?,
        surah = ?, to_surah = ?, from_verse = ?, to_verse = ?, page_number = ?, ayah_text = ?,
        tajweed_errors_text = ?, grade = ?, juz_number = ?, hizb_number = ?,
        rub_number = ?, rub_in_hizb = ?, rub_overall = ?, rub_start_text = ?,
        sheikh_id = COALESCE(?, sheikh_id),
        reading_mode = COALESCE(?, reading_mode),
        qari = COALESCE(?, qari),
        rawi = COALESCE(?, rawi),
        tareeq = COALESCE(?, tareeq),
        passage_status = COALESCE(?, passage_status),
        revisit_notes = COALESCE(?, revisit_notes),
        start_time = COALESCE(?, start_time),
        end_time = COALESCE(?, end_time),
        duration_minutes = COALESCE(?, duration_minutes),
        duration_display = COALESCE(?, duration_display)
    WHERE id = ?
    """, (
        student_id, session_date, attendance_status, absence_reason,
        surah, to_surah, from_verse, to_verse, page_number, ayah_text,
        tajweed_errors_text, grade, juz_number, hizb_number,
        rub_number, rub_in_hizb, rub_overall, rub_start_text,
        sheikh_id,
        reading_mode, qari, rawi, tareeq, passage_status, revisit_notes,
        start_time, end_time, duration_minutes, duration_display,
        session_id
    ))

    # تحديث أخطاء التجويد في جدول session_errors
    if attendance_status == "present":
        # إنهاء العذر المؤقت للطالب تلقائياً بمجرد تسجيل حضوره للجلسة
        cursor.execute("""
        UPDATE students
        SET standing_excuse_type = NULL, standing_excuse_reason = NULL, standing_excuse_date = NULL
        WHERE id = ? AND standing_excuse_type = 'until_next_session'
        """, (student_id,))
    cursor.execute("DELETE FROM session_errors WHERE session_id = ?", (session_id,))
    if attendance_status == "present" and tajweed_errors_text:
        items = [item.strip() for item in tajweed_errors_text.replace("،", ",").split(",") if item.strip()]
        for item in items:
            cursor.execute("SELECT category_name FROM tajweed_rules WHERE rule_name = ? LIMIT 1", (item,))
            match = cursor.fetchone()
            cat_name = match["category_name"] if match else "تصحيحات التلاوة وضبط الأداء"
            cursor.execute("""

            INSERT INTO session_errors (session_id, student_id, error_rule, category)

            VALUES (?, ?, ?, ?)

            """, (session_id, student_id, item, cat_name))
    conn.commit()
    conn.close()
    return True

def delete_session(session_id: int) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted
DAYS_AR_MAP = {
    0: "الإثنين",
    1: "الثلاثاء",
    2: "الأربعاء",
    3: "الخميس",
    4: "الجمعة",
    5: "السبت",
    6: "الأحد"
}

def get_day_name_ar(date_str: str) -> str:
    """إرجاع اسم اليوم بالعربية"""
    import datetime
    try:
        dt = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        return DAYS_AR_MAP.get(dt.weekday(), "")
    except Exception:
        return ""

def get_sheikh_workdays_config(sheikh_id: Optional[int] = None) -> Dict[str, Any]:
    """

    جلب إعداد أيام العمل والعطلة لشيخ محدد، أو الإعداد العام للمقرأة إذا لم يتوفر إعداد خاص.

    """
    import json
    conn = get_connection()
    cursor = conn.cursor()
    row = None
    if sheikh_id is not None:
        cursor.execute("""

        SELECT id, sheikh_id, off_days_json, require_weekly_activity, notes, updated_at

        FROM sheikh_workdays_config

        WHERE sheikh_id = ?

        """, (int(sheikh_id),))
        row = cursor.fetchone()
    if not row:
        cursor.execute("""

        SELECT id, sheikh_id, off_days_json, require_weekly_activity, notes, updated_at

        FROM sheikh_workdays_config

        WHERE sheikh_id IS NULL

        LIMIT 1

        """)
        row = cursor.fetchone()
    conn.close()
    if row:
        try:
            off_days = json.loads(row["off_days_json"])
        except Exception:
            off_days = [5, 6]
        return {
            "id": row["id"],
            "sheikh_id": row["sheikh_id"],
            "off_days": off_days,
            "off_day_names": [DAYS_AR_MAP.get(d, str(d)) for d in off_days],
            "require_weekly_activity": int(row["require_weekly_activity"] or 1),
            "notes": row["notes"] or "",
            "updated_at": row["updated_at"]
        }
    return {
        "id": None,
        "sheikh_id": sheikh_id,
        "off_days": [5, 6],
        "off_day_names": ["السبت", "الأحد"],
        "require_weekly_activity": 1,
        "notes": "الإعداد العام الافتراضي (السبت والأحد)",
        "updated_at": None
    }

def get_all_sheikh_workdays_configs() -> Dict[str, Any]:
    """

    جلب الإعداد العام وقوائم إعدادات جميع المشايخ المسجلين مع تفاصيل أسماء الأيام.

    """
    import json
    conn = get_connection()
    cursor = conn.cursor()

    # 1. جلب الإعداد العام
    cursor.execute("""

    SELECT id, sheikh_id, off_days_json, require_weekly_activity, notes, updated_at

    FROM sheikh_workdays_config

    WHERE sheikh_id IS NULL

    LIMIT 1

    """)
    global_row = cursor.fetchone()
    def parse_cfg(row):
        if not row:
            return {
                "id": None,
                "sheikh_id": None,
                "off_days": [5, 6],
                "off_day_names": ["السبت", "الأحد"],
                "require_weekly_activity": 1,
                "notes": "الافتراضي العام للمقرأة",
                "updated_at": None
            }
        try:
            offs = json.loads(row["off_days_json"])
        except Exception:
            offs = [5, 6]
        return {
            "id": row["id"],
            "sheikh_id": row["sheikh_id"],
            "off_days": offs,
            "off_day_names": [DAYS_AR_MAP.get(d, str(d)) for d in offs],
            "require_weekly_activity": int(row["require_weekly_activity"] or 1),
            "notes": row["notes"] or "",
            "updated_at": row["updated_at"]
        }
    global_config = parse_cfg(global_row)

    # 2. جلب جميع المشايخ
    cursor.execute("""

    SELECT s.id, s.name, s.title_kunya, c.id AS config_id, c.off_days_json, c.require_weekly_activity, c.notes, c.updated_at

    FROM sheikhs s

    LEFT JOIN sheikh_workdays_config c ON s.id = c.sheikh_id

    WHERE s.is_active = 1 OR s.is_active IS NULL

    ORDER BY s.id ASC

    """)
    sheikhs_rows = cursor.fetchall()
    sheikh_configs = []
    for sr in sheikhs_rows:
        sh_prefix = (sr["title_kunya"] + " ") if sr["title_kunya"] else ""
        sh_display = sh_prefix + sr["name"]
        if sr["config_id"]:
            try:
                offs = json.loads(sr["off_days_json"])
            except Exception:
                offs = [5, 6]
            req_act = int(sr["require_weekly_activity"] or 1)
            notes = sr["notes"] or ""
            up_at = sr["updated_at"]
            is_customized = True
        else:
            offs = global_config["off_days"]
            req_act = global_config["require_weekly_activity"]
            notes = "يتبع الإعداد العام للمقرأة"
            up_at = None
            is_customized = False
        sheikh_configs.append({
            "sheikh_id": sr["id"],
            "sheikh_name": sh_display,
            "config_id": sr["config_id"],
            "is_customized": is_customized,
            "off_days": offs,
            "off_day_names": [DAYS_AR_MAP.get(d, str(d)) for d in offs],
            "require_weekly_activity": req_act,
            "notes": notes,
            "updated_at": up_at
        })
    conn.close()
    return {
        "success": True,
        "global_config": global_config,
        "sheikh_configs": sheikh_configs,
        "days_reference": [{"day": d, "name": name} for d, name in DAYS_AR_MAP.items()]
    }

def save_sheikh_workdays_config(
    sheikh_id: Optional[int],
    off_days: List[int],
    require_weekly_activity: int = 1,
    notes: Optional[str] = None
) -> Dict[str, Any]:
    """

    حفظ أو تحديث جدول أيام العطلة الأسبوعية للشيخ أو للمقرأة عامة.

    """
    import json
    conn = get_connection()
    cursor = conn.cursor()
    clean_off_days = sorted(list(set([int(d) for d in off_days if 0 <= int(d) <= 6])))
    off_days_json = json.dumps(clean_off_days)
    req_act = 1 if int(require_weekly_activity or 0) > 0 else 0
    if sheikh_id is None:
        cursor.execute("SELECT id FROM sheikh_workdays_config WHERE sheikh_id IS NULL")
        existing = cursor.fetchone()
        if existing:
            cursor.execute("""

            UPDATE sheikh_workdays_config

            SET off_days_json = ?, require_weekly_activity = ?, notes = ?, updated_at = CURRENT_TIMESTAMP

            WHERE sheikh_id IS NULL

            """, (off_days_json, req_act, notes or "الإعداد العام المعتمد للمقرأة"))
        else:
            cursor.execute("""

            INSERT INTO sheikh_workdays_config (sheikh_id, off_days_json, require_weekly_activity, notes)

            VALUES (NULL, ?, ?, ?)

            """, (off_days_json, req_act, notes or "الإعداد العام المعتمد للمقرأة"))
    else:
        cursor.execute("SELECT id FROM sheikh_workdays_config WHERE sheikh_id = ?", (int(sheikh_id),))
        existing = cursor.fetchone()
        if existing:
            cursor.execute("""

            UPDATE sheikh_workdays_config

            SET off_days_json = ?, require_weekly_activity = ?, notes = ?, updated_at = CURRENT_TIMESTAMP

            WHERE sheikh_id = ?

            """, (off_days_json, req_act, notes, int(sheikh_id)))
        else:
            cursor.execute("""

            INSERT INTO sheikh_workdays_config (sheikh_id, off_days_json, require_weekly_activity, notes)

            VALUES (?, ?, ?, ?)

            """, (int(sheikh_id), off_days_json, req_act, notes))
    conn.commit()
    conn.close()
    return {
        "success": True,
        "message": "تم حفظ وتحديث جدول أيام العطلة بنجاح.",
        "sheikh_id": sheikh_id,
        "off_days": clean_off_days,
        "require_weekly_activity": req_act
    }
CATEGORY_MAP_AR = {
    'adults': 'حلقة الكبار والمتقدمين',
    'kids': 'حلقة الصغار والبراعم',
    'women': 'حلقة الأخوات والنساء',
    'matn': 'مجلس المتون والتجويد النظري',
    'general': 'حلقة عامة للمقرئ',
    'special': 'حلقة تخصصية وإجازات بالسند'
}
CIRCLE_TYPE_MAP_AR = {
    'memorization': 'تحفيظ وتلقين',
    'revision': 'تثبيت ومراجعة',
    'tajweed_matn': 'متون وتجويد نظري',
    'ijazah_sanad': 'إقراء وإجازة بالسند',
    'recitation_correction': 'تصحيح وتدبر',
    'women_circle': 'مقرأة نسائية',
    'general': 'حلقة عامة'
}
GENDER_TARGET_MAP_AR = {
    'all': 'للجميع (ذكور وإناث)',
    'male': 'للذكور فقط',
    'female': 'للإناث فقط'
}

def get_sheikh_session_tracks(sheikh_id: Optional[int] = None, include_inactive: bool = False) -> List[Dict[str, Any]]:
    """
    استرجاع قائمة مسارات وحلقات المشايخ مع تفاصيل أيام الانعقاد والمنهج وعدد الطلاب المسجلين بكل حلقة.
    """
    import json
    conn = get_connection()
    cursor = conn.cursor()
    where_parts = []
    params = []
    if sheikh_id is not None:
        where_parts.append("t.sheikh_id = ?")
        params.append(int(sheikh_id))
    if not include_inactive:
        where_parts.append("t.is_active = 1")
    where_sql = ("WHERE " + " AND ".join(where_parts)) if where_parts else ""
    cursor.execute(f"""
    SELECT t.*, s.name AS sheikh_name, s.title_kunya,
           (SELECT COUNT(DISTINCT student_id) FROM (
               SELECT student_id FROM student_circle_enrollments WHERE track_id = t.id
               UNION
               SELECT id AS student_id FROM students WHERE assigned_track_id = t.id AND (is_deleted = 0 OR is_deleted IS NULL)
           )) AS student_count
    FROM sheikh_session_tracks t
    JOIN sheikhs s ON t.sheikh_id = s.id
    {where_sql}
    ORDER BY t.sheikh_id ASC, COALESCE(t.display_order, 0) ASC, t.id ASC
    """, params)
    rows = cursor.fetchall()
    conn.close()
    tracks = []
    for r in rows:
        sh_prefix = (r["title_kunya"] + " ") if r["title_kunya"] else ""
        sh_display = sh_prefix + r["sheikh_name"]
        try:
            w_days = json.loads(r["work_days_json"])
        except Exception:
            w_days = [0, 2, 4]
        try:
            o_days = json.loads(r["off_days_json"])
        except Exception:
            o_days = [1, 3, 5, 6]
        c_type = r["circle_type"] if "circle_type" in r.keys() and r["circle_type"] else "memorization"
        curriculum = r["lesson_curriculum"] if "lesson_curriculum" in r.keys() and r["lesson_curriculum"] else ""
        t_gender = r["target_gender"] if "target_gender" in r.keys() and r["target_gender"] else "all"
        d_order = int(r["display_order"]) if "display_order" in r.keys() and r["display_order"] is not None else 0
        tracks.append({
            "id": r["id"],
            "sheikh_id": r["sheikh_id"],
            "sheikh_name": sh_display,
            "track_name": r["track_name"],
            "track_category": r["track_category"],
            "track_category_name": CATEGORY_MAP_AR.get(r["track_category"], r["track_category"]),
            "circle_type": c_type,
            "circle_type_name": CIRCLE_TYPE_MAP_AR.get(c_type, c_type),
            "lesson_curriculum": curriculum,
            "target_gender": t_gender,
            "target_gender_name": GENDER_TARGET_MAP_AR.get(t_gender, t_gender),
            "display_order": d_order,
            "work_days": w_days,
            "work_day_names": [DAYS_AR_MAP.get(d, str(d)) for d in w_days],
            "off_days": o_days,
            "off_day_names": [DAYS_AR_MAP.get(d, str(d)) for d in o_days],
            "require_weekly_activity": int(r["require_weekly_activity"] or 1),
            "target_period": r["target_period"] or "",
            "notes": r["notes"] or "",
            "is_active": int(r["is_active"] or 1),
            "student_count": r["student_count"],
            "created_at": r["created_at"],
            "updated_at": r["updated_at"]
        })
    return tracks

def get_sheikh_session_track_by_id(track_id: int) -> Optional[Dict[str, Any]]:
    """جلب تفاصيل مسار قرآني محدد بمعرفه"""
    tracks = get_sheikh_session_tracks(include_inactive=True)
    for t in tracks:
        if t["id"] == int(track_id):
            return t
    return None

def create_sheikh_session_track(
    sheikh_id: int,
    track_name: str,
    track_category: str = 'adults',
    circle_type: str = 'memorization',
    lesson_curriculum: Optional[str] = None,
    target_gender: str = 'all',
    display_order: int = 0,
    work_days: Optional[List[int]] = None,
    off_days: Optional[List[int]] = None,
    require_weekly_activity: int = 1,
    target_period: Optional[str] = None,
    notes: Optional[str] = None
) -> Dict[str, Any]:
    """إنشاء حلقة/جلسة جديدة للشيخ بأيامها وقوانينها ونوع منهجها الخاص"""
    import json
    clean_name = (track_name or "").strip()
    if not clean_name:
        clean_name = "حلقة تسميع مخصصة"
    if work_days is None:
        work_days = [0, 2, 4]
    clean_work_days = sorted(list(set([int(d) for d in work_days if 0 <= int(d) <= 6])))
    if off_days is None:
        clean_off_days = [d for d in range(7) if d not in clean_work_days]
    else:
        clean_off_days = sorted(list(set([int(d) for d in off_days if 0 <= int(d) <= 6])))
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO sheikh_session_tracks (
        sheikh_id, track_name, track_category, circle_type, lesson_curriculum,
        target_gender, display_order, work_days_json, off_days_json,
        require_weekly_activity, target_period, notes, is_active
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    """, (
        int(sheikh_id), clean_name, track_category or 'adults',
        circle_type or 'memorization', (lesson_curriculum or "").strip(),
        target_gender or 'all', int(display_order or 0),
        json.dumps(clean_work_days), json.dumps(clean_off_days),
        1 if require_weekly_activity else 0,
        (target_period or "").strip(),
        (notes or "").strip()
    ))
    track_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return {
        "success": True,
        "message": f"تم إنشاء حلقة/مسار ({clean_name}) بنجاح.",
        "track_id": track_id
    }

def update_sheikh_session_track(
    track_id: int,
    track_name: Optional[str] = None,
    track_category: Optional[str] = None,
    circle_type: Optional[str] = None,
    lesson_curriculum: Optional[str] = None,
    target_gender: Optional[str] = None,
    display_order: Optional[int] = None,
    work_days: Optional[List[int]] = None,
    off_days: Optional[List[int]] = None,
    require_weekly_activity: Optional[int] = None,
    target_period: Optional[str] = None,
    notes: Optional[str] = None,
    is_active: Optional[int] = None
) -> Dict[str, Any]:
    """تحديث بيانات مسار قرآني وأيامه وقوانينه ونوع منهجه"""
    import json
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM sheikh_session_tracks WHERE id = ?", (int(track_id),))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return {"success": False, "message": "المسار غير موجود"}
    new_name = track_name.strip() if track_name is not None else existing["track_name"]
    new_cat = track_category if track_category is not None else existing["track_category"]
    new_circle_type = circle_type if circle_type is not None else (existing["circle_type"] if "circle_type" in existing.keys() else "memorization")
    new_curriculum = lesson_curriculum if lesson_curriculum is not None else (existing["lesson_curriculum"] if "lesson_curriculum" in existing.keys() else "")
    new_target_gender = target_gender if target_gender is not None else (existing["target_gender"] if "target_gender" in existing.keys() else "all")
    new_display_order = display_order if display_order is not None else (existing["display_order"] if "display_order" in existing.keys() else 0)
    if work_days is not None:
        clean_work_days = sorted(list(set([int(d) for d in work_days if 0 <= int(d) <= 6])))
        new_w_json = json.dumps(clean_work_days)
    else:
        new_w_json = existing["work_days_json"]
    if off_days is not None:
        clean_off_days = sorted(list(set([int(d) for d in off_days if 0 <= int(d) <= 6])))
        new_o_json = json.dumps(clean_off_days)
    else:
        new_o_json = existing["off_days_json"]
    new_req = (1 if require_weekly_activity else 0) if require_weekly_activity is not None else existing["require_weekly_activity"]
    new_period = target_period if target_period is not None else existing["target_period"]
    new_notes = notes if notes is not None else existing["notes"]
    new_active = is_active if is_active is not None else existing["is_active"]
    cursor.execute("""
    UPDATE sheikh_session_tracks
    SET track_name = ?, track_category = ?, circle_type = ?, lesson_curriculum = ?,
        target_gender = ?, display_order = ?, work_days_json = ?, off_days_json = ?,
        require_weekly_activity = ?, target_period = ?, notes = ?, is_active = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
    """, (new_name, new_cat, new_circle_type, new_curriculum, new_target_gender, new_display_order,
            new_w_json, new_o_json, new_req, new_period, new_notes, new_active, int(track_id)))
    conn.commit()
    conn.close()
    return {
        "success": True,
        "message": f"تم تحديث إعدادات المسار ({new_name}) بنجاح."
    }

def batch_update_sheikh_tracks(sheikh_id: int, tracks_data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    حفظ وتحديث جميع حقول وحلقات الشيخ دفعة واحدة داخل معاملة ذرية موحدة.
    """
    import json
    if not tracks_data:
        return {"success": True, "message": "لا توجد مسارات للتحديث", "updated_count": 0}
    conn = get_connection()
    cursor = conn.cursor()
    updated_count = 0
    try:
        with conn:
            for item in tracks_data:
                track_id = item.get("id")
                if not track_id:
                    continue
                cursor.execute("SELECT * FROM sheikh_session_tracks WHERE id = ? AND sheikh_id = ?", (int(track_id), int(sheikh_id)))
                existing = cursor.fetchone()
                if not existing:
                    continue
                raw_name = item.get("track_name")
                new_name = raw_name.strip() if (raw_name is not None and raw_name.strip()) else existing["track_name"]
                raw_cat = item.get("track_category")
                new_cat = raw_cat if raw_cat is not None else existing["track_category"]
                raw_circle_type = item.get("circle_type")
                new_circle_type = raw_circle_type if raw_circle_type is not None else (existing["circle_type"] if "circle_type" in existing.keys() else "memorization")
                raw_curriculum = item.get("lesson_curriculum")
                new_curriculum = raw_curriculum.strip() if raw_curriculum is not None else (existing["lesson_curriculum"] if "lesson_curriculum" in existing.keys() else "")
                raw_gender = item.get("target_gender")
                new_gender = raw_gender if raw_gender is not None else (existing["target_gender"] if "target_gender" in existing.keys() else "all")
                raw_order = item.get("display_order")
                new_order = int(raw_order) if raw_order is not None else int(existing["display_order"] if "display_order" in existing.keys() and existing["display_order"] is not None else 0)
                if "work_days" in item and item["work_days"] is not None:
                    clean_w = sorted(list(set([int(d) for d in item["work_days"] if 0 <= int(d) <= 6])))
                    new_w_json = json.dumps(clean_w)
                else:
                    new_w_json = existing["work_days_json"]
                if "off_days" in item and item["off_days"] is not None:
                    clean_o = sorted(list(set([int(d) for d in item["off_days"] if 0 <= int(d) <= 6])))
                    new_o_json = json.dumps(clean_o)
                else:
                    new_o_json = existing["off_days_json"]
                raw_req = item.get("require_weekly_activity")
                new_req = int(raw_req) if raw_req is not None else int(existing["require_weekly_activity"] or 1)
                raw_period = item.get("target_period")
                new_period = raw_period.strip() if raw_period is not None else (existing["target_period"] or "")
                raw_notes = item.get("notes")
                new_notes = raw_notes.strip() if raw_notes is not None else (existing["notes"] or "")
                raw_active = item.get("is_active")
                new_active = int(raw_active) if raw_active is not None else int(existing["is_active"] or 1)
                cursor.execute("""
                UPDATE sheikh_session_tracks
                SET track_name = ?, track_category = ?, circle_type = ?, lesson_curriculum = ?,
                    target_gender = ?, display_order = ?, work_days_json = ?, off_days_json = ?,
                    require_weekly_activity = ?, target_period = ?, notes = ?, is_active = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND sheikh_id = ?
                """, (new_name, new_cat, new_circle_type, new_curriculum, new_gender, new_order,
                      new_w_json, new_o_json, new_req, new_period, new_notes, new_active,
                      int(track_id), int(sheikh_id)))
                updated_count += 1
        conn.close()
        return {
            "success": True,
            "message": f"تم حفظ وتحديث جميع حقول ({updated_count}) حلقات دفعة واحدة بنجاح ✅",
            "updated_count": updated_count
        }
    except Exception as e:
        conn.close()
        return {
            "success": False,
            "message": f"حدث خطأ أثناء الحفظ المجمع: {str(e)}",
            "updated_count": 0
        }

def delete_sheikh_session_track(track_id: int, target_transfer_track_id: Optional[int] = None) -> Dict[str, Any]:
    """تعطيل أو حذف مسار ونقل طلابه لمسار آخر أو فك ارتباطهم بأمان"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, track_name, sheikh_id FROM sheikh_session_tracks WHERE id = ?", (int(track_id),))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return {"success": False, "message": "المسار غير موجود"}
    sheikh_id = existing["sheikh_id"]
    cursor.execute("SELECT COUNT(id) as cnt FROM sheikh_session_tracks WHERE sheikh_id = ?", (int(sheikh_id),))
    count_row = cursor.fetchone()
    if count_row and count_row["cnt"] <= 1:
        conn.close()
        return {"success": False, "message": "لا يمكن حذف هذه الحلقة لأنها الحلقة الوحيدة المتبقية لفضيلة الشيخ."}
    if target_transfer_track_id:
        cursor.execute("UPDATE students SET assigned_track_id = ? WHERE assigned_track_id = ?", (int(target_transfer_track_id), int(track_id)))
        cursor.execute("UPDATE OR IGNORE student_circle_enrollments SET track_id = ? WHERE track_id = ?", (int(target_transfer_track_id), int(track_id)))
        cursor.execute("DELETE FROM student_circle_enrollments WHERE track_id = ?", (int(track_id),))
    else:
        cursor.execute("UPDATE students SET assigned_track_id = NULL WHERE assigned_track_id = ?", (int(track_id),))
        cursor.execute("DELETE FROM student_circle_enrollments WHERE track_id = ?", (int(track_id),))
    cursor.execute("DELETE FROM sheikh_session_tracks WHERE id = ?", (int(track_id),))
    conn.commit()
    conn.close()
    return {
        "success": True,
        "message": f"تم حذف مسار ({existing['track_name']}) بنجاح."
    }

def assign_student_track(student_id: int, track_id: Optional[int]) -> Dict[str, Any]:
    """تعيين حلقة/مسار الطالب بنقرة واحدة مع مزامنة جدول الانتساب"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name FROM students WHERE id = ?", (int(student_id),))
    stu = cursor.fetchone()
    if not stu:
        conn.close()
        return {"success": False, "message": "الطالب غير موجود"}
    if track_id is not None:
        cursor.execute("SELECT id, track_name FROM sheikh_session_tracks WHERE id = ?", (int(track_id),))
        tr = cursor.fetchone()
        if not tr:
            conn.close()
            return {"success": False, "message": "المسار غير موجود"}
    cursor.execute("UPDATE students SET assigned_track_id = ? WHERE id = ?", (int(track_id) if track_id else None, int(student_id)))
    if track_id:
        cursor.execute("""
        INSERT INTO student_circle_enrollments (student_id, track_id, enrollment_type)
        VALUES (?, ?, 'primary')
        ON CONFLICT(student_id, track_id) DO UPDATE SET enrollment_type = 'primary'
        """, (int(student_id), int(track_id)))
    conn.commit()
    conn.close()
    return {
        "success": True,
        "message": "تم تحديث حلقة/مسار الطالب بنجاح"
    }

def enroll_student_in_circle(
    student_id: int,
    track_id: int,
    enrollment_type: str = 'primary',
    notes: Optional[str] = None
) -> Dict[str, Any]:
    """تسجيل أو ربط طالب في حلقة/درس للشيخ (أساسي أو إضافي)"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO student_circle_enrollments (student_id, track_id, enrollment_type, notes)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(student_id, track_id) DO UPDATE SET
        enrollment_type = excluded.enrollment_type,
        notes = excluded.notes
    """, (int(student_id), int(track_id), enrollment_type or 'primary', (notes or "").strip()))
    if enrollment_type == 'primary':
        cursor.execute("UPDATE students SET assigned_track_id = ? WHERE id = ?", (int(track_id), int(student_id)))
    conn.commit()
    conn.close()
    return {"success": True, "message": "تم تسجيل الطالب في الحلقة بنجاح"}

def unenroll_student_from_circle(student_id: int, track_id: int) -> Dict[str, Any]:
    """إلغاء قيد طالب من حلقة محددة مع الحفاظ على حلقته الأساسية إن كانت غيرها"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM student_circle_enrollments WHERE student_id = ? AND track_id = ?", (int(student_id), int(track_id)))
    cursor.execute("UPDATE students SET assigned_track_id = NULL WHERE id = ? AND assigned_track_id = ?", (int(student_id), int(track_id)))
    conn.commit()
    conn.close()
    return {"success": True, "message": "تم إلغاء قيد الطالب من الحلقة"}

def get_student_circles(student_id: int) -> List[Dict[str, Any]]:
    """جلب قائمة الحلقات والدروس المسجل بها الطالب مع نوع القيد (أساسي أو إضافي)"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT e.enrollment_type, e.notes as enrollment_notes, e.created_at as enrolled_at,
           t.*, s.name as sheikh_name, s.title_kunya
    FROM student_circle_enrollments e
    JOIN sheikh_session_tracks t ON e.track_id = t.id
    JOIN sheikhs s ON t.sheikh_id = s.id
    WHERE e.student_id = ? AND t.is_active = 1
    ORDER BY CASE WHEN e.enrollment_type = 'primary' THEN 0 ELSE 1 END, t.id ASC
    """, (int(student_id),))
    rows = cursor.fetchall()
    conn.close()
    res = []
    for r in rows:
        c_type = r["circle_type"] or "memorization"
        sh_display = ((r["title_kunya"] + " ") if r["title_kunya"] else "") + r["sheikh_name"]
        res.append({
            "track_id": r["id"],
            "track_name": r["track_name"],
            "track_category": r["track_category"],
            "circle_type": c_type,
            "circle_type_name": CIRCLE_TYPE_MAP_AR.get(c_type, c_type),
            "lesson_curriculum": r["lesson_curriculum"] or "",
            "sheikh_id": r["sheikh_id"],
            "sheikh_name": sh_display,
            "enrollment_type": r["enrollment_type"],
            "target_period": r["target_period"] or "",
            "enrolled_at": r["enrolled_at"]
        })
    return res

def get_circle_students(track_id: int) -> List[Dict[str, Any]]:
    """جلب قائمة الطلاب المقيدين في حلقة معينة للشيخ"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT s.id, s.name, s.student_number, s.nickname, s.gender, s.student_level,
           s.reading_mode, s.target_qiraat, s.phone,
           COALESCE(e.enrollment_type, 'primary') AS enrollment_type,
           (SELECT COUNT(*) FROM sessions WHERE student_id = s.id AND attendance_status = 'present') AS present_count,
           (SELECT COUNT(*) FROM sessions WHERE student_id = s.id) AS total_sessions
    FROM students s
    LEFT JOIN student_circle_enrollments e ON e.student_id = s.id AND e.track_id = ?
    WHERE (e.track_id = ? OR s.assigned_track_id = ?)
      AND (s.is_deleted = 0 OR s.is_deleted IS NULL)
    ORDER BY s.gender DESC, s.name ASC
    """, (int(track_id), int(track_id), int(track_id)))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_custom_holidays(sheikh_id: Optional[int] = None, track_id: Optional[int] = None, limit: int = 50) -> List[Dict[str, Any]]:
    """

    استرجاع سجل الإجازات والعطلات الاستثنائية المسجلة مع تفاصيل المسار والشيخ.

    """
    conn = get_connection()
    cursor = conn.cursor()
    where_clauses = []
    params = []
    if track_id is not None:
        where_clauses.append("(h.track_id = ? OR (h.track_id IS NULL AND (h.sheikh_id = ? OR h.sheikh_id IS NULL)))")
        params.extend([int(track_id), int(sheikh_id) if sheikh_id else -1])
    elif sheikh_id is not None:
        where_clauses.append("(h.sheikh_id = ? OR h.sheikh_id IS NULL)")
        params.append(int(sheikh_id))
    where_sql = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
    params.append(int(limit))
    cursor.execute(f"""

    SELECT h.id, h.holiday_date, h.sheikh_id, h.track_id, h.title, h.apply_to_active_only, h.notes, h.created_at,

           s.name AS sheikh_name, s.title_kunya,

           t.track_name, t.track_category

    FROM custom_holidays h

    LEFT JOIN sheikhs s ON h.sheikh_id = s.id

    LEFT JOIN sheikh_session_tracks t ON h.track_id = t.id

    {where_sql}

    ORDER BY h.holiday_date DESC, h.id DESC

    LIMIT ?

    """, params)
    rows = cursor.fetchall()
    conn.close()
    holidays = []
    for r in rows:
        if r["track_id"] and r["track_name"]:
            sh_prefix = (r["title_kunya"] + " ") if r["title_kunya"] else ""
            sh_display = f"حلقة: {r['track_name']} ({sh_prefix}{r['sheikh_name']})"
        elif r["sheikh_id"]:
            prefix = (r["title_kunya"] + " ") if r["title_kunya"] else ""
            sh_display = f"كافة حلقات فضيلة الشيخ {prefix}{r['sheikh_name']}"
        else:
            sh_display = "كافة حلقات المقرأة بأكملها"
        holidays.append({
            "id": r["id"],
            "holiday_date": r["holiday_date"],
            "sheikh_id": r["sheikh_id"],
            "track_id": r["track_id"],
            "track_name": r["track_name"],
            "sheikh_name": sh_display,
            "title": r["title"],
            "apply_to_active_only": int(r["apply_to_active_only"] or 1),
            "notes": r["notes"] or "",
            "created_at": r["created_at"],
            "day_name": get_day_name_ar(r["holiday_date"])
        })
    return holidays

def preview_custom_holiday(holiday_date: str, sheikh_id: Optional[int] = None, track_id: Optional[int] = None, apply_to_active_only: int = 1) -> Dict[str, Any]:
    """

    معاينة الطلاب المشمولين بالإجازة قبل تطبيقها رسمياً مع دعم فلترة المسار القرآني.

    """
    import datetime
    try:
        dt = datetime.datetime.strptime(holiday_date, "%Y-%m-%d").date()
    except Exception:
        dt = datetime.date.today()
        holiday_date = dt.isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    where_sql = "WHERE (s.is_deleted = 0 OR s.is_deleted IS NULL)"
    params = []
    if track_id is not None:
        where_sql += " AND s.assigned_track_id = ?"
        params.append(int(track_id))
    elif sheikh_id is not None:
        where_sql += " AND s.assigned_sheikh_id = ?"
        params.append(int(sheikh_id))
    cursor.execute(f"""

    SELECT s.id, s.name, s.student_number, s.assigned_sheikh_id, s.assigned_track_id, s.enrollment_date,

           sh.name AS sheikh_name, sh.title_kunya,

           t.track_name, t.track_category

    FROM students s

    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id

    LEFT JOIN sheikh_session_tracks t ON s.assigned_track_id = t.id

    {where_sql}

    ORDER BY s.id ASC

    """, params)
    all_students = cursor.fetchall()
    to_excuse = []
    protected_present = []
    ineligible_inactive = []
    for stu in all_students:
        stu_id = stu["id"]
        enr_date = stu["enrollment_date"]
        cursor.execute("SELECT MIN(session_date) FROM sessions WHERE student_id = ?", (stu_id,))
        min_s = cursor.fetchone()
        min_date = min_s[0] if min_s and min_s[0] else None
        start_date = min_date if (min_date and (not enr_date or min_date < enr_date)) else enr_date
        if start_date and holiday_date < start_date:
            continue
        cursor.execute("""

        SELECT id, attendance_status, absence_reason, surah, grade

        FROM sessions

        WHERE student_id = ? AND session_date = ?

        ORDER BY id DESC LIMIT 1

        """, (stu_id, holiday_date))
        today_sess = cursor.fetchone()
        if today_sess and today_sess["attendance_status"] == "present":
            protected_present.append({
                "student_id": stu_id,
                "name": stu["name"],
                "student_number": stu["student_number"],
                "track_name": stu["track_name"] or "عام",
                "surah": today_sess["surah"],
                "grade": today_sess["grade"]
            })
            continue
        if int(apply_to_active_only or 0) > 0:
            cursor.execute("""

            SELECT COUNT(*) FROM sessions

            WHERE student_id = ?

              AND attendance_status = 'present'

              AND session_date >= date(?, '-7 days')

              AND session_date < ?

            """, (stu_id, holiday_date, holiday_date))
            active_sessions_count = cursor.fetchone()[0]
            if active_sessions_count == 0:
                ineligible_inactive.append({
                    "student_id": stu_id,
                    "name": stu["name"],
                    "student_number": stu["student_number"],
                    "track_name": stu["track_name"] or "عام",
                    "reason": "لم يسجل حضوراً خلال الأسبوع الأخير"
                })
                continue
        sess_id = today_sess["id"] if today_sess else None
        curr_reason = today_sess["absence_reason"] if today_sess else None
        action = "update" if sess_id else "create"
        to_excuse.append({
            "student_id": stu_id,
            "name": stu["name"],
            "student_number": stu["student_number"],
            "track_name": stu["track_name"] or "عام",
            "session_id": sess_id,
            "action": action,
            "current_reason": curr_reason
        })
    conn.close()
    return {
        "holiday_date": holiday_date,
        "day_name": get_day_name_ar(holiday_date),
        "sheikh_id": sheikh_id,
        "track_id": track_id,
        "apply_to_active_only": apply_to_active_only,
        "total_evaluated": len(all_students),
        "to_excuse_count": len(to_excuse),
        "protected_present_count": len(protected_present),
        "ineligible_inactive_count": len(ineligible_inactive),
        "to_excuse_students": to_excuse,
        "protected_present": protected_present,
        "ineligible_inactive": ineligible_inactive
    }

def add_custom_holiday(
    holiday_date: str,
    sheikh_id: Optional[int],
    title: str,
    apply_to_active_only: int = 1,
    notes: Optional[str] = None,
    track_id: Optional[int] = None
) -> Dict[str, Any]:
    """

    إضافة إجازة مخصصة وتطبيق جلسات العذر التلقائية على الطلاب المؤهلين.

    """
    clean_title = (title or "").strip()
    if not clean_title:
        clean_title = "إجازة رسمية للمقرأة"
    conn = get_connection()
    cursor = conn.cursor()

    # 1. إدراج في custom_holidays
    cursor.execute("""

    INSERT INTO custom_holidays (holiday_date, sheikh_id, track_id, title, apply_to_active_only, notes)

    VALUES (?, ?, ?, ?, ?, ?)

    """, (holiday_date, sheikh_id, track_id, clean_title, int(apply_to_active_only or 1), notes))
    holiday_id = cursor.lastrowid
    conn.commit()
    conn.close()

    # 2. تطبيق المعاينة ورصد العذر
    preview = preview_custom_holiday(holiday_date=holiday_date, sheikh_id=sheikh_id, track_id=track_id, apply_to_active_only=apply_to_active_only)
    to_excuse = preview["to_excuse_students"]
    conn = get_connection()
    cursor = conn.cursor()
    created_count = 0
    updated_count = 0
    for stu in to_excuse:
        s_id = stu["student_id"]
        sess_id = stu["session_id"]
        full_excuse_reason = clean_title
        if notes and notes.strip():
            full_excuse_reason += f" - {notes.strip()}"
        if sess_id:
            cursor.execute("""

            UPDATE sessions

            SET attendance_status = 'absent',

                absence_reason = ?,

                updated_at = CURRENT_TIMESTAMP

            WHERE id = ?

            """, (full_excuse_reason, sess_id))
            updated_count += 1
        else:
            cursor.execute("""

            INSERT INTO sessions (

                student_id, session_date, attendance_status, absence_reason

            )

            VALUES (?, ?, 'absent', ?)

            """, (s_id, holiday_date, full_excuse_reason))
            created_count += 1
    conn.commit()
    conn.close()
    return {
        "success": True,
        "holiday_id": holiday_id,
        "holiday_date": holiday_date,
        "day_name": preview["day_name"],
        "title": clean_title,
        "sheikh_id": sheikh_id,
        "track_id": track_id,
        "to_excuse_count": len(to_excuse),
        "created_count": created_count,
        "updated_count": updated_count,
        "protected_count": preview["protected_present_count"],
        "ineligible_count": preview["ineligible_inactive_count"],
        "message": f"تم اعتماد إجازة ({clean_title}) ورصد عذر رسمي لـ {len(to_excuse)} من الطلاب المؤهلين بنجاح."
    }

def delete_custom_holiday(holiday_id: int) -> Dict[str, Any]:
    """حذف إجازة مخصصة من السجل"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, holiday_date FROM custom_holidays WHERE id = ?", (int(holiday_id),))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return {"success": False, "message": "الإجازة غير موجودة."}
    cursor.execute("DELETE FROM custom_holidays WHERE id = ?", (int(holiday_id),))
    conn.commit()
    conn.close()
    return {
        "success": True,
        "message": f"تم إلغاء وحذف إجازة '{row['title']}' بتاريخ {row['holiday_date']} بنجاح."
    }

def is_maqraah_weekday(date_str: str, sheikh_id: Optional[int] = None) -> bool:
    """

    يفحص ما إذا كان التاريخ يقع في أيام التسميع والعمل الأسبوعية.

    """
    import datetime
    try:
        dt = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        w_day = dt.weekday()
        cfg = get_sheikh_workdays_config(sheikh_id)
        off_days = cfg.get("off_days", [5, 6])
        return w_day not in off_days
    except Exception:
        return False

def auto_mark_weekday_absences(target_date: str) -> Dict[str, Any]:
    """

    تسجيل غياب الطلاب بدقة متناهية وفق معمارية المسارات المتعددة والجداول المعتمدة:

    1. إذا كان الطالب مخصصاً لمسار محدد (كبار، صغار، نساء...): يُحتكم لأيام عمل وعطلة ذلك المسار.

    2. أيام عطلة المسار إجازة رسمية للنشطين أسبوعياً، بينما غير النشط يستمر غيابه.

    3. أيام عمل وانعقاد المسار التي يتخلف فيها الطالب عن التسميع يُرصد له غياب بدون عذر.

    4. دعم الإجازات المخصصة على مستوى المسار أو الشيخ أو المقرأة بأكملها.

    5. حماية تامة لمن قرأ اليوم ومنع أي مساس به.

    """
    import datetime
    import json
    try:
        auto_archive_long_absent_students(threshold_days=60)
    except Exception:
        pass
    day_name = get_day_name_ar(target_date)
    dt = datetime.datetime.strptime(target_date, "%Y-%m-%d").date()
    target_wday = dt.weekday()
    conn = get_connection()
    cursor = conn.cursor()

    # جلب جميع الطلاب النشطين مع بيانات مساراتهم ومشايخهم
    cursor.execute("""

    SELECT s.id, s.name, s.enrollment_date, s.assigned_sheikh_id, s.assigned_track_id,

           t.track_name, t.track_category, t.work_days_json, t.off_days_json, t.require_weekly_activity AS track_require_weekly_activity,

           t.is_active AS track_is_active,
           s.standing_excuse_type, s.standing_excuse_reason

    FROM students s

    LEFT JOIN sheikh_session_tracks t ON s.assigned_track_id = t.id

    LEFT JOIN sheikhs sh ON s.assigned_sheikh_id = sh.id

    WHERE COALESCE(s.is_deleted, 0) = 0
      AND (sh.id IS NULL OR COALESCE(sh.is_deleted, 0) = 0)

    ORDER BY s.id ASC

    """)
    active_students = cursor.fetchall()

    # جلب الإجازات المخصصة لهذا اليوم
    cursor.execute("""

    SELECT id, holiday_date, sheikh_id, track_id, title, apply_to_active_only, notes

    FROM custom_holidays

    WHERE holiday_date = ?

    """, (target_date,))
    holidays_today = cursor.fetchall()
    marked_count = 0
    marked_students = []
    exempt_count = 0
    for stu in active_students:
        s_id = stu["id"]
        s_name = stu["name"]
        enr_date = stu["enrollment_date"]
        sh_id = stu["assigned_sheikh_id"]
        tr_id = stu["assigned_track_id"]
        tr_name = stu["track_name"]

        # تحديد بداية نشاط الطالب
        cursor.execute("SELECT MIN(session_date) FROM sessions WHERE student_id = ?", (s_id,))
        min_sess_row = cursor.fetchone()
        min_sess_date = min_sess_row[0] if min_sess_row and min_sess_row[0] else None
        start_date = min_sess_date if (min_sess_date and (not enr_date or min_sess_date < enr_date)) else enr_date
        if start_date and target_date < start_date:
            continue
        # فحص هل لدى الطالب جلسة مسجلة في هذا اليوم
        cursor.execute("""
        SELECT id, attendance_status, absence_reason 
        FROM sessions 
        WHERE student_id = ? AND session_date = ?
        LIMIT 1
        """, (s_id, target_date))
        existing_sess = cursor.fetchone()

        # فحص نشاط الطالب خلال آخر 7 أيام
        cursor.execute("""
        SELECT COUNT(*) FROM sessions
        WHERE student_id = ?
          AND attendance_status = 'present'
          AND session_date >= date(?, '-7 days')
          AND session_date < ?
        """, (s_id, target_date, target_date))
        weekly_activity_count = cursor.fetchone()[0]
        has_weekly_activity = (weekly_activity_count > 0)

        # 1. فحص الإجازات المخصصة الشاملة لهذا الطالب (مسار ثم شيخ ثم عام)
        applicable_holiday = None
        for h in holidays_today:
            # مطابقة على مستوى المسار أولاً
            if h["track_id"] is not None and h["track_id"] == tr_id:
                applicable_holiday = h
                break
            # مطابقة على مستوى الشيخ
            elif h["track_id"] is None and h["sheikh_id"] is not None and h["sheikh_id"] == sh_id:
                applicable_holiday = h
                break
            # مطابقة عامة للمقرأة
            elif h["track_id"] is None and h["sheikh_id"] is None:
                applicable_holiday = h
                break

        # 2. فحص جدول الانعقاد وفق المسار القرآني الخاص بالطالب أو جدول الشيخ أو الإجازة
        if applicable_holiday:
            req_act = int(applicable_holiday["apply_to_active_only"] or 1)
            is_offday = True
            is_workday = False
        elif tr_id and stu["work_days_json"]:
            try:
                w_days = json.loads(stu["work_days_json"])
            except Exception:
                w_days = [0, 2, 4]
            try:
                o_days = json.loads(stu["off_days_json"])
            except Exception:
                o_days = [1, 3, 5, 6]
            req_act = int(stu["track_require_weekly_activity"] or 1)
            is_workday = (target_wday in w_days)
            is_offday = (target_wday in o_days) or (not is_workday)
        else:
            sh_cfg = get_sheikh_workdays_config(sh_id)
            off_days = sh_cfg.get("off_days", [5, 6])
            req_act = sh_cfg.get("require_weekly_activity", 1)
            is_offday = (target_wday in off_days)
            is_workday = not is_offday

        # 3. إذا كان الطالب حاضراً بتسميع أو لديه عذر رسمي مخصص، نحميه بشكل قطعي
        if existing_sess:
            status = existing_sess["attendance_status"]
            reason = existing_sess["absence_reason"] or ""
            if status == 'present':
                continue
            if status == 'excused' or (status == 'absent' and 'بدون عذر' not in reason and reason != ''):
                continue

        # فحص الأعذار الاستثنائية المعتمدة للطالب (الدائمة أو المؤقتة)
        stu_excuse_type = stu["standing_excuse_type"]
        stu_excuse_reason = (stu["standing_excuse_reason"] or "").strip()
        if stu_excuse_type in ('permanent', 'until_next_session'):
            excuse_label = "عذر دائم مستمر" if stu_excuse_type == "permanent" else "عذر مؤقت حتى الحضور القادم"
            full_excuse_text = f"عذر استثنائي ({excuse_label})" + (f": {stu_excuse_reason}" if stu_excuse_reason else "")
            if is_offday:
                # في يوم العطلة، الطالب المعذور بريء الذمة تماماً من الغياب
                if existing_sess and existing_sess["attendance_status"] == 'absent':
                    cursor.execute("DELETE FROM sessions WHERE id = ?", (existing_sess["id"],))
                exempt_count += 1
                continue
            else:
                # في يوم العمل والانعقاد: يسجل رسمياً كـ معتذر بدلاً من غياب بدون عذر
                if existing_sess:
                    if existing_sess["attendance_status"] == 'absent':
                        cursor.execute("""
                        UPDATE sessions 
                        SET attendance_status = 'absent', absence_reason = ? 
                        WHERE id = ?
                        """, (full_excuse_text, existing_sess["id"]))
                else:
                    cursor.execute("""
                    INSERT INTO sessions (student_id, session_date, attendance_status, absence_reason)
                    VALUES (?, ?, 'absent', ?)
                    """, (s_id, target_date, full_excuse_text))
                    marked_count += 1
                    marked_students.append({"id": s_id, "name": s_name, "reason": full_excuse_text})
                continue
        # 4. تطبيق القانون الشرطي للعطلات الأسبوعية وأيام الإجازات
        if is_offday:
            if req_act == 1 and not has_weekly_activity:
                # طالب غير نشط خلال الأسبوع الأخير: لا يستحق إجازة العطلة، ويستمر رصد غيابه لحفظ عداد الانقطاع
                reason_inactive = "غياب بدون عذر - غير نشط خلال الأسبوع الأخير"
                if existing_sess:
                    cursor.execute("""
                    UPDATE sessions 
                    SET absence_reason = ?, attendance_status = 'absent'
                    WHERE id = ?
                    """, (reason_inactive, existing_sess["id"]))
                else:
                    cursor.execute("""
                    INSERT INTO sessions (student_id, session_date, attendance_status, absence_reason)
                    VALUES (?, ?, 'absent', ?)
                    """, (s_id, target_date, reason_inactive))
                    marked_count += 1
                    marked_students.append({"id": s_id, "name": s_name, "reason": "غياب لعدم النشاط الأسبوعي"})
            else:
                # طالب نشط أسبوعياً: يستحق إجازة العطلة بالكامل وبراءة الذمة من أي غياب
                # المصالحة الذاتية التلقائية: حذف أي تسجيل غياب تلقائي كان قد رُصد له بالخطأ في هذا اليوم المعطل
                if existing_sess and existing_sess["attendance_status"] == 'absent':
                    cursor.execute("DELETE FROM sessions WHERE id = ?", (existing_sess["id"],))
                exempt_count += 1
                continue
        else:
            # يوم عمل وانعقاد معتمد للمسار/الشيخ
            if existing_sess:
                # مسجل بالفعل كغياب، نحافظ عليه دون تكرار
                continue
            else:
                track_lbl = f" ({tr_name})" if tr_name else ""
                reason_missed = f"غياب بدون عذر - تخلف عن حلقة{track_lbl}"
                cursor.execute("""
                INSERT INTO sessions (student_id, session_date, attendance_status, absence_reason)
                VALUES (?, ?, 'absent', ?)
                """, (s_id, target_date, reason_missed))
                marked_count += 1
                marked_students.append({"id": s_id, "name": s_name, "reason": f"تخلف عن حلقة{track_lbl}"})

    # إحصائيات شاملة لليوم لتقديم تقرير شفاف ودقيق للمقرئ
    cursor.execute("""
    SELECT 
        SUM(CASE WHEN attendance_status = 'present' THEN 1 ELSE 0 END) AS pres_cnt,
        SUM(CASE WHEN attendance_status != 'present' AND absence_reason IS NOT NULL AND absence_reason NOT LIKE '%بدون عذر%' AND absence_reason != '' THEN 1 ELSE 0 END) AS exc_cnt,
        SUM(CASE WHEN attendance_status = 'absent' AND (absence_reason LIKE '%بدون عذر%' OR absence_reason IS NULL OR absence_reason = '') THEN 1 ELSE 0 END) AS abs_cnt,
        COUNT(*) AS total_sess
    FROM sessions 
    WHERE session_date = ?
    """, (target_date,))
    stats_row = cursor.fetchone()
    pres_cnt = stats_row[0] if stats_row and stats_row[0] is not None else 0
    exc_cnt = stats_row[1] if stats_row and stats_row[1] is not None else 0
    abs_cnt = stats_row[2] if stats_row and stats_row[2] is not None else 0
    total_sess_cnt = stats_row[3] if stats_row and stats_row[3] is not None else 0
    total_active_stu = len(active_students)
    conn.commit()
    conn.close()
    if marked_count > 0:
        summary_msg = f"تم بنجاح رصد غياب {marked_count} طالباً ليوم {day_name} ({target_date}). إجمالي اليوم: {pres_cnt} حضور، {exc_cnt} بعذر، {abs_cnt} غياب، {exempt_count} عطلة مسار."
    else:
        summary_msg = f"اكتمل رصد جميع طلاب اليوم ({day_name} {target_date}): {pres_cnt} حضور، {exc_cnt} بعذر، {abs_cnt} غياب مرصود، {exempt_count} عطلة مسار معتمدة (لا توجد حالات معلقة)."
    return {
        "success": True,
        "status": "completed",
        "message": summary_msg,
        "marked_count": marked_count,
        "exempt_count": exempt_count,
        "present_count": pres_cnt,
        "excused_count": exc_cnt,
        "absent_count": abs_cnt,
        "total_today_sessions": total_sess_cnt,
        "total_active_students": total_active_stu,
        "marked_students": marked_students,
        "date": target_date,
        "day_name": day_name
    }

def sync_all_active_weekday_absences(limit_days: int = 60) -> Dict[str, Any]:
    """

    مزامنة تلقائية شاملة لأيام الحلقات السابقة:

    تطبيق قواعد الجدول والعطل الأسبوعية والنشاط الأسبوعي بدقة.

    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT DISTINCT session_date 

    FROM sessions 

    WHERE session_date >= date('now', ?)

    ORDER BY session_date DESC

    """, (f"-{limit_days} days",))
    dates = [r[0] for r in cursor.fetchall()]
    conn.close()
    total_marked = 0
    synced_dates = []
    for d in dates:
        res = auto_mark_weekday_absences(d)
        if res.get("marked_count", 0) > 0:
            total_marked += res["marked_count"]
            synced_dates.append({"date": d, "count": res["marked_count"], "day_name": res.get("day_name")})
    return {
        "success": True,
        "total_marked": total_marked,
        "synced_dates": synced_dates
    }

def get_batch_sheikh_apology_preview(target_date: Optional[str] = None, days_window: int = 7, sheikh_id: Optional[int] = None) -> Dict[str, Any]:
    """

    معاينة حية للطلاب المؤهلين للغياب بعذر عند غياب أو اعتذار المقرئ:

    - محصورة حصرياً بطلاب الشيخ المعني (assigned_sheikh_id) لمنع التداخل مع طلاب المشايخ الآخرين

    - الطلاب النشطون فقط (is_deleted = 0)

    - الذين سجلوا حضوراً (attendance_status = 'present') خلال آخر 7 أيام

    - حماية واستثناء من قرأ اليوم (present) ومنع استبداله بغياب

    - تصنيف الطلاب إلى: من سيتم تحديث عذره في مكانه (إن كان مسجلاً كغائب مسبقاً)، ومن سيتم إنشاء جلسة غياب جديدة له

    """
    import datetime
    if not target_date:
        target_date = datetime.date.today().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    sheikh_name = None
    if sheikh_id is not None:
        cursor.execute("SELECT name, title_kunya FROM sheikhs WHERE id = ?", (int(sheikh_id),))
        sh_row = cursor.fetchone()
        if sh_row:
            prefix = (sh_row["title_kunya"] + " ") if sh_row["title_kunya"] else ""
            sheikh_name = prefix + sh_row["name"]

    # 1. الطلاب النشطون التابعون لهذا الشيخ الذين حضروا جلسة واحدة على الأقل خلال آخر (days_window) أيام
    where_sql = """

    WHERE (s.is_deleted = 0 OR s.is_deleted IS NULL)

      AND sess.attendance_status = 'present'

      AND sess.session_date >= date(?, '-' || ? || ' days')

      AND sess.session_date <= ?

    """
    params = [target_date, int(days_window), target_date]
    if sheikh_id is not None:
        where_sql += " AND s.assigned_sheikh_id = ?"
        params.append(int(sheikh_id))
    cursor.execute(f"""

    SELECT DISTINCT s.id, s.name, s.student_number, s.assigned_sheikh_id, s.reading_mode

    FROM students s

    JOIN sessions sess ON s.id = sess.student_id

    {where_sql}

    ORDER BY s.id ASC

    """, params)
    candidates = [dict(r) for r in cursor.fetchall()]
    protected_present = []
    to_excuse = []
    for c in candidates:
        cursor.execute("""

        SELECT id, attendance_status, absence_reason, surah, grade

        FROM sessions

        WHERE student_id = ? AND session_date = ?

        ORDER BY id DESC LIMIT 1

        """, (c["id"], target_date))
        today_sess = cursor.fetchone()
        if today_sess and today_sess["attendance_status"] == "present":
            protected_present.append({
                "student_id": c["id"],
                "name": c["name"],
                "student_number": c["student_number"],
                "session_id": today_sess["id"],
                "surah": today_sess["surah"],
                "grade": today_sess["grade"]
            })
        else:
            sess_id = today_sess["id"] if today_sess else None
            curr_reason = today_sess["absence_reason"] if today_sess else None
            action = "update" if sess_id else "create"
            to_excuse.append({
                "student_id": c["id"],
                "name": c["name"],
                "student_number": c["student_number"],
                "session_id": sess_id,
                "action": action,
                "current_reason": curr_reason
            })
    conn.close()
    return {
        "target_date": target_date,
        "days_window": int(days_window),
        "sheikh_id": sheikh_id,
        "sheikh_name": sheikh_name,
        "total_candidates": len(candidates),
        "to_excuse_count": len(to_excuse),
        "protected_count": len(protected_present),
        "to_excuse_students": to_excuse,
        "protected_students": protected_present
    }

def execute_batch_sheikh_apology(target_date: Optional[str] = None, absence_reason: str = "", days_window: int = 7, sheikh_id: Optional[int] = None) -> Dict[str, Any]:
    """

    تطبيق الغياب بعذر لجميع الطلاب النشطين التابعين للشيخ المعني بأمر واحد:

    - العملية تجري داخل معاملة ذرية متكاملة (Transaction)

    - قصر النطاق حصرياً على طلاب الشيخ المحدد (assigned_sheikh_id)

    - حماية تامة للطلاب الذين سجلوا حضوراً اليوم وتسميعاً

    - تحديث مباشر لمن لديه غياب مسبق اليوم دون تكرار أو صراع

    - إنشاء جلسة جديدة لمن ليس لديه جلسة مسجلة اليوم

    """
    import datetime
    if not target_date:
        target_date = datetime.date.today().isoformat()
    clean_reason = (absence_reason or "").strip()
    if not clean_reason:
        clean_reason = "اعتذار من فضيلة الشيخ المقرئ لظرف طارئ"
    preview = get_batch_sheikh_apology_preview(target_date=target_date, days_window=days_window, sheikh_id=sheikh_id)
    to_excuse = preview["to_excuse_students"]
    target_sheikh_name = preview.get("sheikh_name")
    if not to_excuse:
        sheikh_desc = f" لطلاب فضيلة الشيخ ({target_sheikh_name})" if target_sheikh_name else ""
        return {
            "success": True,
            "applied_count": 0,
            "updated_count": 0,
            "created_count": 0,
            "protected_count": preview["protected_count"],
            "target_date": target_date,
            "sheikh_id": sheikh_id,
            "sheikh_name": target_sheikh_name,
            "message": f"لا يوجد طلاب مؤهلون لتطبيق العذر اليوم{sheikh_desc} (إما أنهم سجلوا حضوراً جميعاً أو لم يسجلوا تواجداً خلال الأسبوع الأخير)."
        }
    conn = get_connection()
    cursor = conn.cursor()
    updated_count = 0
    created_count = 0
    try:

        # استخراج المعرف الافتراضي للشيخ إن لم يكن محدداً
        effective_sheikh_id = sheikh_id
        if not effective_sheikh_id:
            cursor.execute("SELECT id FROM sheikhs WHERE is_active = 1 ORDER BY id ASC LIMIT 1")
            sh_row = cursor.fetchone()
            effective_sheikh_id = sh_row["id"] if sh_row else None
        for item in to_excuse:
            stu_id = item["student_id"]
            sess_id = item["session_id"]
            if sess_id:
                cursor.execute("""

                UPDATE sessions

                SET attendance_status = 'absent',

                    absence_reason = ?,

                    sheikh_id = COALESCE(?, sheikh_id)

                WHERE id = ?

                """, (clean_reason, effective_sheikh_id, sess_id))
                updated_count += 1
            else:
                cursor.execute("SELECT reading_mode, assigned_sheikh_id FROM students WHERE id = ?", (stu_id,))
                s_info = cursor.fetchone()
                r_mode = s_info["reading_mode"] if s_info and s_info["reading_mode"] else "القراءة غيباً من الحفظ"
                s_sheikh = effective_sheikh_id if effective_sheikh_id else (s_info["assigned_sheikh_id"] if s_info and s_info["assigned_sheikh_id"] else None)
                cursor.execute("""

                INSERT INTO sessions (

                    student_id, session_date, attendance_status, absence_reason,

                    sheikh_id, reading_mode

                ) VALUES (?, ?, 'absent', ?, ?, ?)

                """, (stu_id, target_date, clean_reason, s_sheikh, r_mode))
                created_count += 1
        conn.commit()
    except Exception as e:
        conn.rollback()
        conn.close()
        raise e
    conn.close()
    sheikh_msg = f" لطلاب الشيخ ({target_sheikh_name})" if target_sheikh_name else ""
    return {
        "success": True,
        "applied_count": updated_count + created_count,
        "updated_count": updated_count,
        "created_count": created_count,
        "protected_count": preview["protected_count"],
        "target_date": target_date,
        "sheikh_id": sheikh_id,
        "sheikh_name": target_sheikh_name,
        "absence_reason": clean_reason,
        "message": f"تم بنجاح رصد غياب بعذر لـ {updated_count + created_count} طالباً{sheikh_msg} بأمر واحد (مع حماية {preview['protected_count']} طالباً قرأوا اليوم)."
    }

def get_attendance_report(student_id: Optional[int] = None, status: Optional[str] = None,
                          from_date: Optional[str] = None, to_date: Optional[str] = None,
                          limit: Optional[int] = None, offset: int = 0,
                          sheikh_id: Optional[int] = None) -> Dict[str, Any]:
    if sheikh_id is None:
        sheikh_id = get_current_sheikh_id()

    # إذا لم يكن هناك مقرئ محدد، تقرير الحضور والغياب يكون فارغاً تماماً
    if sheikh_id is None and student_id is None:
        return {
            "summary": {
                "total_records": 0,
                "present_count": 0,
                "absent_count": 0,
                "attendance_rate": 0.0
            },
            "records": []
        }
    conn = get_connection()
    cursor = conn.cursor()
    where_clauses = ["1=1"]
    if sheikh_id:
        where_clauses.append("(sess.sheikh_id = ? OR (sess.sheikh_id IS NULL AND stu.assigned_sheikh_id = ?))")
    params = []
    if student_id:
        where_clauses.append("sess.student_id = ?")
        params.append(student_id)
    if status and status in ('present', 'absent'):
        where_clauses.append("sess.attendance_status = ?")
        params.append(status)
    if from_date:
        where_clauses.append("sess.session_date >= ?")
        params.append(from_date)
    if to_date:
        where_clauses.append("sess.session_date <= ?")
        params.append(to_date)
    where_sql = " AND ".join(where_clauses)

    # 1. استعلام إحصائيات الحضور والغياب فائقة السرعة عبر SQL مباشرة
    summary_params = list(params)
    if sheikh_id:
        summary_params.extend([sheikh_id, sheikh_id])
    summary_sql = f"""
    SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN sess.attendance_status = 'present' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN sess.attendance_status = 'absent' THEN 1 ELSE 0 END) as absent_count
    FROM sessions sess
    JOIN students stu ON sess.student_id = stu.id
    WHERE {where_sql}
    """
    cursor.execute(summary_sql, summary_params)
    sum_row = cursor.fetchone()
    total = sum_row["total_records"] if sum_row and sum_row["total_records"] else 0
    present_cnt = sum_row["present_count"] if sum_row and sum_row["present_count"] else 0
    absent_cnt = sum_row["absent_count"] if sum_row and sum_row["absent_count"] else 0
    rate = round((present_cnt / total * 100), 1) if total > 0 else 0.0

    # 2. استعلام السجلات مع تطبيق limit و offset لمنع تجميد المتصفح
    query = f"""

    SELECT sess.*,
           stu.name as student_name, stu.nickname as student_nickname,            sh.name as sheikh_name, sh.title_kunya as sheikh_title

    FROM sessions sess

    JOIN students stu ON sess.student_id = stu.id

    LEFT JOIN sheikhs sh ON sess.sheikh_id = sh.id

    WHERE {where_sql}

    ORDER BY sess.session_date DESC, sess.id DESC

    """
    query_params = list(params)
    if sheikh_id:
        query_params.extend([sheikh_id, sheikh_id])
    if limit is not None and limit > 0:
        query += " LIMIT ? OFFSET ?"
        query_params.extend([limit, offset])
    cursor.execute(query, query_params)
    records = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return {
        "summary": {
            "total_records": total,
            "present_count": present_cnt,
            "absent_count": absent_cnt,
            "attendance_rate": rate
        },
        "records": records,
        "limit": limit,
        "offset": offset,
        "has_more": (offset + len(records)) < total
    }

def get_appointments(
    date_str: Optional[str] = None,
    student_id: Optional[int] = None,
    sheikh_id: Optional[int] = None,
    rawi: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None
) -> List[Dict[str, Any]]:
    """جلب قائمة مواعيد القراءة وفق الفلاتر المحددة مع حصر مواعيد المقرئ النشط"""
    if sheikh_id is None:
        sheikh_id = get_current_sheikh_id()
    if sheikh_id is None and student_id is None:
        return []
    conn = get_connection()
    cursor = conn.cursor()
    query = """

    SELECT 

        ra.*,

        s.name as student_name,

        s.student_number as student_number,

        s.gender as student_gender,

        sh.name as sheikh_name,

        sh.title_kunya as sheikh_title,

        sess.surah as session_surah,

        sess.from_verse as session_from_verse,

        sess.to_verse as session_to_verse,

        sess.grade as session_grade

    FROM reading_appointments ra

    JOIN students s ON ra.student_id = s.id

    LEFT JOIN sheikhs sh ON ra.sheikh_id = sh.id

    LEFT JOIN sessions sess ON ra.session_id = sess.id

    WHERE s.is_deleted = 0

    """
    params = []
    if date_str:
        query += " AND ra.appointment_date = ?"
        params.append(date_str)
    if student_id:
        query += " AND ra.student_id = ?"
        params.append(student_id)
    if sheikh_id:
        query += " AND (ra.sheikh_id = ? OR s.assigned_sheikh_id = ?)"
        params.extend([sheikh_id, sheikh_id])
    if rawi and rawi.strip():
        query += " AND ra.rawi LIKE ?"
        params.append(f"%{rawi.strip()}%")
    if status and status != 'all':
        query += " AND ra.status = ?"
        params.append(status)
    if search and search.strip():
        query += " AND (s.name LIKE ? OR s.student_number LIKE ? OR ra.rawi LIKE ? OR ra.notes LIKE ?)"
        s_term = f"%{search.strip()}%"
        params.extend([s_term, s_term, s_term, s_term])
    query += " ORDER BY ra.appointment_date ASC, ra.start_time ASC, ra.id ASC;"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_appointment_by_id(appointment_id: int) -> Optional[Dict[str, Any]]:
    """جلب تفاصيل موعد قراءة محدد"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT 

        ra.*,

        s.name as student_name,

        s.student_number as student_number,

        s.gender as student_gender,

        sh.name as sheikh_name,

        sh.title_kunya as sheikh_title

    FROM reading_appointments ra

    JOIN students s ON ra.student_id = s.id

    LEFT JOIN sheikhs sh ON ra.sheikh_id = sh.id

    WHERE ra.id = ?

    """, (appointment_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    item = dict(row)
    _hydrate_session_reference_texts([item])
    return item

def create_appointment(data: Dict[str, Any]) -> int:
    """إضافة موعد قراءة وإقراء جديد"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    INSERT INTO reading_appointments (

        student_id, sheikh_id, appointment_date, start_time, end_time,

        qari, rawi, tareeq, path_display, status, notes

    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

    """, (
        int(data["student_id"]),
        int(data["sheikh_id"]) if data.get("sheikh_id") else None,
        data.get("appointment_date", "").strip(),
        data.get("start_time", "").strip(),
        data.get("end_time", "").strip() or None,
        data.get("qari", "").strip() or None,
        data.get("rawi", "").strip(),
        data.get("tareeq", "").strip() or None,
        data.get("path_display", "").strip() or None,
        data.get("status", "scheduled").strip(),
        data.get("notes", "").strip() or None
    ))
    appt_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return appt_id

def update_appointment(appointment_id: int, data: Dict[str, Any]) -> bool:
    """تعديل موعد قراءة وإقراء"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    UPDATE reading_appointments

    SET student_id = ?,

        sheikh_id = ?,

        appointment_date = ?,

        start_time = ?,

        end_time = ?,

        qari = ?,

        rawi = ?,

        tareeq = ?,

        path_display = ?,

        status = ?,

        notes = ?,

        updated_at = CURRENT_TIMESTAMP

    WHERE id = ?

    """, (
        int(data["student_id"]),
        int(data["sheikh_id"]) if data.get("sheikh_id") else None,
        data.get("appointment_date", "").strip(),
        data.get("start_time", "").strip(),
        data.get("end_time", "").strip() or None,
        data.get("qari", "").strip() or None,
        data.get("rawi", "").strip(),
        data.get("tareeq", "").strip() or None,
        data.get("path_display", "").strip() or None,
        data.get("status", "scheduled").strip(),
        data.get("notes", "").strip() or None,
        appointment_id
    ))
    success = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return success

def delete_appointment(appointment_id: int) -> bool:
    """حذف موعد قراءة"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reading_appointments WHERE id = ?", (appointment_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted

def update_appointment_status(appointment_id: int, status: str) -> bool:
    """تحديث حالة موعد قراءة (scheduled, in_progress, completed, cancelled)"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    UPDATE reading_appointments

    SET status = ?, updated_at = CURRENT_TIMESTAMP

    WHERE id = ?

    """, (status, appointment_id))
    updated = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return updated

def link_appointment_to_session(appointment_id: int, session_id: int) -> bool:
    """ربط الموعد بالجلسة المنفذة وتحويل حالته إلى مكتملة"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    UPDATE reading_appointments

    SET session_id = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP

    WHERE id = ?

    """, (session_id, appointment_id))
    updated = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return updated

def get_quick_tajweed_chips() -> List[Dict[str, Any]]:
    """جلب جميع مستطيلات الأحكام السريعة مرتبة"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT id, display_name, rule_text, sort_order

    FROM quick_tajweed_chips

    ORDER BY sort_order ASC, id ASC;

    """)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def add_quick_tajweed_chip(display_name: str, rule_text: str) -> Dict[str, Any]:
    """إضافة مستطيل حكم تجويدي سريع جديد"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COALESCE(MAX(sort_order), 0) + 1 FROM quick_tajweed_chips;")
    next_order = cursor.fetchone()[0]
    cursor.execute("""

    INSERT INTO quick_tajweed_chips (display_name, rule_text, sort_order)

    VALUES (?, ?, ?);

    """, (display_name.strip(), rule_text.strip(), next_order))
    chip_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return {"id": chip_id, "display_name": display_name.strip(), "rule_text": rule_text.strip(), "sort_order": next_order}

def update_quick_tajweed_chip(chip_id: int, display_name: str, rule_text: str) -> bool:
    """تعديل مستطيل حكم تجويدي سريع"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    UPDATE quick_tajweed_chips

    SET display_name = ?, rule_text = ?

    WHERE id = ?;

    """, (display_name.strip(), rule_text.strip(), chip_id))
    affected = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return affected

def delete_quick_tajweed_chip(chip_id: int) -> bool:
    """حذف مستطيل حكم تجويدي سريع"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM quick_tajweed_chips WHERE id = ?;", (chip_id,))
    affected = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return affected

def reset_quick_tajweed_chips() -> List[Dict[str, Any]]:
    """استعادة مستطيلات الأحكام السريعة الافتراضية"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM quick_tajweed_chips;")
    for idx, chip in enumerate(DEFAULT_QUICK_CHIPS):
        cursor.execute("""

        INSERT INTO quick_tajweed_chips (display_name, rule_text, sort_order)

        VALUES (?, ?, ?);

        """, (chip["name"], chip["text"], idx + 1))
    conn.commit()
    conn.close()
    return get_quick_tajweed_chips()

def get_all_performance_grades() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, grade_text, display_order, is_default FROM performance_grades ORDER BY display_order ASC, id ASC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def add_performance_grade(grade_text: str) -> Optional[Dict[str, Any]]:
    clean = (grade_text or "").strip()
    if not clean:
        return None
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT MAX(display_order) FROM performance_grades")
    max_order = cursor.fetchone()[0] or 0
    try:
        cursor.execute("INSERT INTO performance_grades (grade_text, display_order, is_default) VALUES (?, ?, 0)", (clean, max_order + 1))
        new_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return {"id": new_id, "grade_text": clean, "display_order": max_order + 1, "is_default": 0}
    except Exception:
        conn.close()
        return None

def update_performance_grade(grade_id: int, grade_text: str) -> bool:
    clean = (grade_text or "").strip()
    if not clean:
        return False
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("UPDATE performance_grades SET grade_text = ? WHERE id = ?", (clean, grade_id))
        affected = cursor.rowcount > 0
        conn.commit()
        conn.close()
        return affected
    except Exception:
        conn.close()
        return False

def delete_performance_grade(grade_id: int) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM performance_grades WHERE id = ?", (grade_id,))
    affected = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return affected

def reset_default_performance_grades() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM performance_grades")
    default_grades = [
        "ممتاز (إتقان تام مع الضبط)",
        "جيد جداً (أخطاء يسيرة في المد أو الغنة)",
        "جيد (يحتاج لمزيد تثبيت)",
        "مقبول",
        "يحتاج إعادة ومراجعة"
    ]
    for idx, g in enumerate(default_grades):
        cursor.execute("""
        INSERT INTO performance_grades (grade_text, display_order, is_default)
        VALUES (?, ?, 1)
        """, (g, idx + 1))
    conn.commit()
    conn.close()
    return get_all_performance_grades()

def reorder_performance_grades(ordered_ids: List[int]) -> bool:
    if not ordered_ids:
        return False
    conn = get_connection()
    cursor = conn.cursor()
    try:
        for idx, gid in enumerate(ordered_ids):
            cursor.execute("UPDATE performance_grades SET display_order = ? WHERE id = ?", (idx + 1, gid))
        conn.commit()
        conn.close()
        return True
    except Exception:
        conn.close()
        return False
