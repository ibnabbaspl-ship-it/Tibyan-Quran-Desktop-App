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

def clean_surah_name(surah_input: Any) -> Tuple[Optional[int], str]:
    """

    تنظيف وتحديد هوية السورة القرآنية بشكل قطعي لا يقبل اللبس:

    يعيد (رقم السورة إن أمكن استخراجه 1-114، والاسم النظيف المجرد للسورة)

    """
    if not surah_input:
        return None, ""
    s = str(surah_input).strip()
    surah_num = None
    m = re.match(r'^(\d{1,3})[\.\-\s]*(.*)$', s)
    if m:
        try:
            val = int(m.group(1))
            if 1 <= val <= 114:
                surah_num = val
                rem = m.group(2).strip()
                if rem.startswith("."):
                    rem = rem[1:].strip()
                s = rem
        except ValueError:
            pass
    elif s.isdigit():
        val = int(s)
        if 1 <= val <= 114:
            return val, ""
    if s.startswith("سورة "):
        s = s[5:].strip()
    s = s.strip()
    return surah_num, s

def get_quran_division(surah: Optional[str] = None, ayah: Optional[int] = None, page: Optional[int] = None, conn: Optional[sqlite3.Connection] = None) -> Optional[Dict[str, Any]]:
    """

    استخراج التقسيم القرآني المعتمد والدقيق 100% (الجزء، الحزب، الربع في الحزب 1-4، الربع في الجزء 1-8، الربع العام 1-240، وبداية الربع)

    بدلالة السورة ورقم الآية، أو رقم الصفحة

    """

    # الجداول المرجعية (quran_mushaf و quran_rub) موجودة في quran_reference.db
    conn = get_reference_connection()
    should_close = True
    cursor = conn.cursor()
    row = None
    try:
        if surah and ayah:
            surah_num, clean_s = clean_surah_name(surah)
            if surah_num is not None:
                cursor.execute("""

                SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                       r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                       r.start_page as rub_start_page, r.rub_in_hizb_label,

                       r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                       r.verses_count, r.length_desc, r.length_desc_label

                FROM quran_mushaf m

                LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

                WHERE m.surah_number = ? AND m.ayah_number = ?

                LIMIT 1

                """, (surah_num, int(ayah)))
                row = cursor.fetchone()
            if not row and clean_s:
                cursor.execute("""

                SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                       r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                       r.start_page as rub_start_page, r.rub_in_hizb_label,

                       r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                       r.verses_count, r.length_desc, r.length_desc_label

                FROM quran_mushaf m

                LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

                WHERE (m.surah_name = ? OR TRIM(m.surah_name) = ? OR m.surah_name = 'سورة ' || ?) AND m.ayah_number = ?

                LIMIT 1

                """, (clean_s, clean_s, clean_s, int(ayah)))
                row = cursor.fetchone()
            if not row and clean_s:
                norm_s = clean_s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                cursor.execute("""

                SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                       r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                       r.start_page as rub_start_page, r.rub_in_hizb_label,

                       r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                       r.verses_count, r.length_desc, r.length_desc_label

                FROM quran_mushaf m

                LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

                WHERE REPLACE(REPLACE(REPLACE(REPLACE(m.surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? AND m.ayah_number = ?

                LIMIT 1

                """, (norm_s, int(ayah)))
                row = cursor.fetchone()
        if not row and surah and not ayah:
            surah_num, clean_s = clean_surah_name(surah)
            if surah_num is not None:
                cursor.execute("""

                SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                       r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                       r.start_page as rub_start_page, r.rub_in_hizb_label,

                       r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                       r.verses_count, r.length_desc, r.length_desc_label

                FROM quran_mushaf m

                LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

                WHERE m.surah_number = ?

                ORDER BY m.ayah_number ASC

                LIMIT 1

                """, (surah_num,))
                row = cursor.fetchone()
            if not row and clean_s:
                cursor.execute("""

                SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                       r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                       r.start_page as rub_start_page, r.rub_in_hizb_label,

                       r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                       r.verses_count, r.length_desc, r.length_desc_label

                FROM quran_mushaf m

                LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

                WHERE (m.surah_name = ? OR TRIM(m.surah_name) = ? OR m.surah_name = 'سورة ' || ?)

                ORDER BY m.ayah_number ASC

                LIMIT 1

                """, (clean_s, clean_s, clean_s))
                row = cursor.fetchone()
            if not row and clean_s:
                norm_s = clean_s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                cursor.execute("""

                SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                       r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                       r.start_page as rub_start_page, r.rub_in_hizb_label,

                       r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                       r.verses_count, r.length_desc, r.length_desc_label

                FROM quran_mushaf m

                LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

                WHERE REPLACE(REPLACE(REPLACE(REPLACE(m.surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ?

                ORDER BY m.ayah_number ASC

                LIMIT 1

                """, (norm_s,))
                row = cursor.fetchone()
        if not row and page:
            p_num = int(page)
            cursor.execute("""

            SELECT m.juz_number, m.hizb_number, m.rub_in_hizb, m.rub_in_juz, m.rub_overall,

                   r.start_text, r.surah_name as rub_surah_name, r.start_ayah as rub_start_ayah,

                   r.start_page as rub_start_page, r.rub_in_hizb_label,

                   r.end_surah_name, r.end_ayah, r.end_page, r.end_text,

                   r.verses_count, r.length_desc, r.length_desc_label

            FROM quran_mushaf m

            LEFT JOIN quran_rub r ON m.rub_overall = r.rub_overall

            WHERE m.page_number = ?

            ORDER BY m.ayah_number ASC

            LIMIT 1

            """, (p_num,))
            row = cursor.fetchone()
    finally:
        ruku_data = None
        if row:
            try:
                s_num = None
                a_num = int(ayah) if ayah else None
                if surah:
                    s_num, clean_s = clean_surah_name(surah)
                    if not s_num and clean_s:
                        norm_s = clean_s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
                        srow = cursor.execute(
                            "SELECT surah_number FROM quran_mushaf WHERE surah_name = ? OR TRIM(surah_name) = ? OR REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? LIMIT 1",
                            (clean_s, clean_s, norm_s),
                        ).fetchone()
                        if srow:
                            s_num = int(srow[0])
                if s_num and a_num:
                    rk = cursor.execute(
                        "SELECT ruku_number, surah_ruku_number, start_ayah, end_ayah, verses_count FROM quran_rukus WHERE surah = ? AND ? BETWEEN start_ayah AND end_ayah LIMIT 1",
                        (int(s_num), int(a_num)),
                    ).fetchone()
                    if rk:
                        ruku_data = {
                            "ruku_number": int(rk["ruku_number"]),
                            "surah_ruku_number": int(rk["surah_ruku_number"]),
                            "ruku_start_ayah": int(rk["start_ayah"]),
                            "ruku_end_ayah": int(rk["end_ayah"]),
                            "is_ruku_end": int(rk["end_ayah"]) == int(a_num),
                        }
            except Exception:
                ruku_data = None
        if should_close:
            conn.close()
    if not row:
        return None
    res = dict(row)
    if ruku_data:
        res.update(ruku_data)
    label = res.get("rub_in_hizb_label") or f"الربع {res['rub_in_hizb']}"
    desc_str = f" [{res['length_desc_label']}]" if res.get("length_desc_label") else ""
    res["display_text"] = f"الجزء {res['juz_number']} | الحزب {res['hizb_number']} | {label} (الربع {res['rub_in_juz']} من الجزء){desc_str}"
    return res

def calculate_juz_and_rub(page_number: Optional[int], conn: Optional[sqlite3.Connection] = None) -> Tuple[Optional[int], Optional[int]]:
    """حساب رقم الجزء (1-30) ورقم الربع داخل الجزء (1-8) والربع في الحزب (1-4) من قاعدة البيانات مع توافق مع الكود السابق"""
    if not page_number or int(page_number) < 1:
        return None, None
    div = get_quran_division(page=page_number, conn=conn)
    if div and div.get("juz_number") and div.get("rub_in_juz"):
        return div["juz_number"], div["rub_in_juz"]
    page = min(604, max(1, int(page_number)))
    quarter = 1
    for idx, p_start in enumerate(RUB_START_PAGES):
        if page >= p_start:
            quarter = idx + 1
        else:
            break
    juz = ((quarter - 1) // 8) + 1
    rub_in_juz = ((quarter - 1) % 8) + 1
    return juz, rub_in_juz

def lookup_quran_ayah(surah_name: str, ayah_number: int) -> Optional[Dict[str, Any]]:
    """البحث الفوري عن نص الآية ورقم الصفحة والجزء والحزب والربع بدلالة اسم السورة ورقم الآية"""
    if not surah_name or not ayah_number:
        return None
    conn = get_reference_connection()
    cursor = conn.cursor()
    surah_num, clean_surah = clean_surah_name(surah_name)
    row = None
    if surah_num is not None:
        cursor.execute("""

        SELECT surah_number, surah_name, ayah_number, page_number, ayah_text,

               juz_number, hizb_number, rub_in_hizb, rub_in_juz, rub_overall

        FROM quran_mushaf

        WHERE surah_number = ? AND ayah_number = ?

        LIMIT 1

        """, (surah_num, int(ayah_number)))
        row = cursor.fetchone()
    if not row and clean_surah:
        cursor.execute("""

        SELECT surah_number, surah_name, ayah_number, page_number, ayah_text,

               juz_number, hizb_number, rub_in_hizb, rub_in_juz, rub_overall

        FROM quran_mushaf

        WHERE (surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?) AND ayah_number = ?

        LIMIT 1

        """, (clean_surah, clean_surah, clean_surah, int(ayah_number)))
        row = cursor.fetchone()
    if not row and clean_surah:
        norm_surah = clean_surah.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
        cursor.execute("""

        SELECT surah_number, surah_name, ayah_number, page_number, ayah_text,

               juz_number, hizb_number, rub_in_hizb, rub_in_juz, rub_overall

        FROM quran_mushaf

        WHERE REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ?

          AND ayah_number = ?

        LIMIT 1

        """, (norm_surah, int(ayah_number)))
        row = cursor.fetchone()
    if not row:
        conn.close()
        return None
    res = dict(row)

    # جلب تفاصيل بداية الربع ونهايته ومسماه من جدول quran_rub
    if res.get("rub_overall"):
        cursor.execute("""

        SELECT start_text, surah_name as rub_surah_name, start_ayah as rub_start_ayah, start_page as rub_start_page, rub_in_hizb_label,

               end_surah_name, end_ayah, end_page, end_text, verses_count, length_desc, length_desc_label

        FROM quran_rub

        WHERE rub_overall = ?

        LIMIT 1

        """, (res["rub_overall"],))
        r_meta = cursor.fetchone()
        if r_meta:
            res["rub_start_text"] = r_meta["start_text"]
            res["rub_surah_name"] = r_meta["rub_surah_name"]
            res["rub_start_ayah"] = r_meta["rub_start_ayah"]
            res["rub_start_page"] = r_meta["rub_start_page"]
            res["rub_in_hizb_label"] = r_meta["rub_in_hizb_label"]
            res["end_surah_name"] = r_meta["end_surah_name"]
            res["end_ayah"] = r_meta["end_ayah"]
            res["end_page"] = r_meta["end_page"]
            res["end_text"] = r_meta["end_text"]
            res["verses_count"] = r_meta["verses_count"]
            res["length_desc"] = r_meta["length_desc"]
            res["length_desc_label"] = r_meta["length_desc_label"]
    conn.close()

    # رقم الربع الأساسي هو ربع الحزب (1-4) كما هو معتاد بالمقارئ القرآنية
    res["rub_number"] = res.get("rub_in_hizb") or 1
    label = res.get("rub_in_hizb_label") or f"الربع {res['rub_number']}"
    desc_str = f" [{res['length_desc_label']}]" if res.get("length_desc_label") else ""
    res["division_display"] = f"الجزء {res['juz_number']} | الحزب {res['hizb_number']} | {label} (الربع {res.get('rub_in_juz')} من الجزء / ربع {res.get('rub_overall')} عام){desc_str}"
    return res

def get_quran_page_ayahs(page_number: int) -> List[Dict[str, Any]]:
    """الحصول على جميع الآيات الموجودة في صفحة معينة من المصحف مع بيانات الجزء والحزب والربع الدقيقة"""
    conn = get_reference_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT surah_number, surah_name, ayah_number, page_number, ayah_text,

           juz_number, hizb_number, rub_in_hizb, rub_in_juz, rub_overall

    FROM quran_mushaf

    WHERE page_number = ?

    ORDER BY id ASC

    """, (int(page_number),))
    rows = cursor.fetchall()
    result = []
    for r in rows:
        d = dict(r)
        d["rub_number"] = d.get("rub_in_hizb") or 1
        result.append(d)
    conn.close()
    return result

def get_surah_stats(surah_name: str) -> Optional[Dict[str, Any]]:
    """الحصول على إحصائيات السورة (عدد آياتها، وأول وآخر صفحة لها مع الجزء والحزب والربع)"""
    conn = get_reference_connection()
    cursor = conn.cursor()
    surah_num, clean_surah = clean_surah_name(surah_name)
    row = None
    if surah_num is not None:
        cursor.execute("""

        SELECT surah_number, surah_name, MAX(ayah_number) as total_ayahs, MIN(page_number) as start_page, MAX(page_number) as end_page,

               MIN(juz_number) as start_juz, MIN(hizb_number) as start_hizb, MIN(rub_in_hizb) as start_rub_in_hizb, MIN(rub_overall) as start_rub_overall

        FROM quran_mushaf

        WHERE surah_number = ?

        GROUP BY surah_number, surah_name

        LIMIT 1

        """, (surah_num,))
        row = cursor.fetchone()
    if not row and clean_surah:
        cursor.execute("""

        SELECT surah_number, surah_name, MAX(ayah_number) as total_ayahs, MIN(page_number) as start_page, MAX(page_number) as end_page,

               MIN(juz_number) as start_juz, MIN(hizb_number) as start_hizb, MIN(rub_in_hizb) as start_rub_in_hizb, MIN(rub_overall) as start_rub_overall

        FROM quran_mushaf

        WHERE surah_name = ? OR TRIM(surah_name) = ? OR surah_name = 'سورة ' || ?

        GROUP BY surah_number, surah_name

        LIMIT 1

        """, (clean_surah, clean_surah, clean_surah))
        row = cursor.fetchone()
    if not row and clean_surah:
        norm_surah = clean_surah.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
        cursor.execute("""

        SELECT surah_number, surah_name, MAX(ayah_number) as total_ayahs, MIN(page_number) as start_page, MAX(page_number) as end_page,

               MIN(juz_number) as start_juz, MIN(hizb_number) as start_hizb, MIN(rub_in_hizb) as start_rub_in_hizb, MIN(rub_overall) as start_rub_overall

        FROM quran_mushaf

        WHERE REPLACE(REPLACE(REPLACE(REPLACE(surah_name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ?

        GROUP BY surah_number, surah_name

        LIMIT 1

        """, (norm_surah,))
        row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    res = dict(row)
    res["juz_number"] = res.get("start_juz")
    res["hizb_number"] = res.get("start_hizb")
    res["rub_number"] = res.get("start_rub_in_hizb") or 1
    res["rub_in_hizb"] = res.get("start_rub_in_hizb") or 1
    res["rub_overall"] = res.get("start_rub_overall")
    return res

def get_ayah_irab_and_tawjeeh(surah_identifier: Union[int, str], ayah_number: int) -> Optional[Dict[str, Any]]:
    """استرجاع الإعراب المفصل، إعراب الجمل، توجيه القراءات، وجذور الكلمات للآية الكريمة بدقة وسرعة فائقة"""
    if not surah_identifier or not ayah_number:
        return None
    surah_num = None
    surah_name = ""

    # تحديد رقم واسم السورة
    if isinstance(surah_identifier, int) or (isinstance(surah_identifier, str) and surah_identifier.strip().isdigit()):
        surah_num = int(surah_identifier)

        # جلب اسم السورة المقابل
        conn = get_reference_connection()
        c = conn.cursor()
        c.execute("SELECT name FROM quran_surahs WHERE surah_number = ? LIMIT 1", (surah_num,))
        r = c.fetchone()
        conn.close()
        if r:
            surah_name = r[0]
    else:
        s_num, clean_s = clean_surah_name(surah_identifier)
        conn = get_reference_connection()
        c = conn.cursor()
        r = None
        if s_num is not None:
            c.execute("SELECT surah_number, name FROM quran_surahs WHERE surah_number = ? LIMIT 1", (s_num,))
            r = c.fetchone()
        if not r and clean_s:
            c.execute("SELECT surah_number, name FROM quran_surahs WHERE name = ? OR TRIM(name) = ? OR name = 'سورة ' || ? LIMIT 1", (clean_s, clean_s, clean_s))
            r = c.fetchone()
        if not r and clean_s:
            norm_s = clean_s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
            c.execute("SELECT surah_number, name FROM quran_surahs WHERE REPLACE(REPLACE(REPLACE(REPLACE(name, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ة', 'ه') = ? LIMIT 1", (norm_s,))
            r = c.fetchone()
        conn.close()
        if r:
            surah_num = r[0]
            surah_name = r[1]
    if not surah_num:
        return None
    result: Dict[str, Any] = {
        "found": False,
        "surah_number": surah_num,
        "surah_name": surah_name,
        "ayah_number": int(ayah_number),
        "words_irab": [],
        "qiraat_tawjeeh": [],
        "words_roots": []
    }

    # 1. جلب بيانات الآية الأساسية من المصحف (النص، الصفحة، الجزء، الحزب)
    ayah_info = lookup_quran_ayah(surah_name or str(surah_num), int(ayah_number))
    if ayah_info:
        result["found"] = True
        result["surah_name"] = ayah_info.get("surah_name", surah_name)
        result["ayah_text"] = ayah_info.get("ayah_text", "")
        result["page_number"] = ayah_info.get("page_number")
        result["juz_number"] = ayah_info.get("juz_number")
        result["hizb_number"] = ayah_info.get("hizb_number")
        result["rub_overall"] = ayah_info.get("rub_overall")
        result["rub_number"] = ayah_info.get("rub_number") or ayah_info.get("rub_in_hizb")

    # 2. استعلام الإعراب الشامل والكلمات من quran_albahes.db أو الجداول المدمجة
    albahes_conn = get_albahes_connection()
    if albahes_conn:
        try:
            irab_row = albahes_conn.execute(
                "SELECT irabAyah1 FROM ayah_content_irab WHERE surahNo = ? AND ayahNo = ?",
                (surah_num, int(ayah_number))
            ).fetchone()
            if irab_row and irab_row["irabAyah1"]:
                result["found"] = True
                raw_irab = irab_row["irabAyah1"]
                result["irab_text"] = raw_irab
                result["irab_html"] = "".join(f"<p>{p.strip()}</p>" for p in raw_irab.split("\n") if p.strip())

            # إعراب المفردات كلمة بكلمة
            words_rows = albahes_conn.execute(
                "SELECT w.wordNo, r.word, w.irabMushakkal FROM word_content_irab w LEFT JOIN word_content_rasm r ON w.surahNo = r.surahNo AND w.ayahNo = r.ayahNo AND w.wordNo = r.wordNo WHERE w.surahNo = ? AND w.ayahNo = ? ORDER BY w.wordNo ASC",
                (surah_num, int(ayah_number))
            ).fetchall()
            if words_rows:
                result["words_irab"] = [{"word_text": r["word"] or f"كلمة {r['wordNo']}", "irab_text": r["irabMushakkal"]} for r in words_rows]
        except Exception as e:
            print("Error querying albahes irab:", e)
        finally:
            albahes_conn.close()

    # 3. استعلام جذور الكلمات وتلخيصها من القاعدة المرجعية quran_reference.db
    conn_t = get_reference_connection()
    try:
        summary_row = conn_t.execute(
            "SELECT roots_list, roots_count FROM ayah_roots_summary WHERE surah_number = ? AND ayah_number = ?",
            (surah_num, int(ayah_number))
        ).fetchone()
        if summary_row:
            result["roots_summary"] = dict(summary_row)
    except Exception as e:
        pass

    # استعلام صرف وجذور المفردات من albahes إن وجد
    albahes_conn2 = get_albahes_connection()
    if albahes_conn2:
        try:
            sarf_rows = albahes_conn2.execute(
                "SELECT w.wordNo, r.word, s.root, s.sarf FROM word_content_sarf s JOIN word_content_rasm r ON s.surahNo = r.surahNo AND s.ayahNo = r.ayahNo AND s.wordNo = r.wordNo LEFT JOIN words_statistics st ON s.surahNo = st.surahNo AND s.ayahNo = st.ayahNo AND s.wordNo = st.wordNo WHERE s.surahNo = ? AND s.ayahNo = ? ORDER BY s.wordNo ASC",
                (surah_num, int(ayah_number))
            ).fetchall()
            if sarf_rows:
                result["words_roots"] = [{
                    "word_number": r["wordNo"],
                    "word_text": r["word"],
                    "root": r["root"] if "root" in r.keys() else "",
                    "lemma": r["word"],
                    "pos_ar": r["sarf"][:60] if r["sarf"] else ""
                } for r in sarf_rows]
        except Exception:
            # مسار بديل من الجدول الصرفي في albahes مباشرة
            try:
                sarf_rows2 = albahes_conn2.execute(
                    "SELECT s.wordNo, r.word, s.sarf FROM word_content_sarf s JOIN word_content_rasm r ON s.surahNo = r.surahNo AND s.ayahNo = r.ayahNo AND s.wordNo = r.wordNo WHERE s.surahNo = ? AND s.ayahNo = ? ORDER BY s.wordNo ASC",
                    (surah_num, int(ayah_number))
                ).fetchall()
                if sarf_rows2:
                    result["words_roots"] = [{
                        "word_number": r["wordNo"],
                        "word_text": r["word"],
                        "root": "",
                        "lemma": r["word"],
                        "pos_ar": r["sarf"][:60] if r["sarf"] else ""
                    } for r in sarf_rows2]
            except Exception as e:
                print("Error querying albahes sarf:", e)
        finally:
            albahes_conn2.close()

    # 4. توجيه القراءات وروابط الصوتيات للأوجه الخلافية من الجدول المدمج qiraat_records في quran_tajweed.db
    try:
        q_records = conn_t.execute(
            "SELECT word, reading_text, reciters, audio_urls FROM qiraat_records WHERE surah_number = ? AND ayah_number = ? ORDER BY id ASC",
            (surah_num, int(ayah_number))
        ).fetchall()
        tawjeeh_list = []
        for qr in q_records:
            urls = [u.strip() for u in (qr["audio_urls"] or "").split(";") if u.strip()]
            tawjeeh_list.append({
                "word": qr["word"],
                "tawjeeh_text": qr["reading_text"],
                "reciters": qr["reciters"],
                "audio_url": urls[0] if urls else None
            })
        result["qiraat_tawjeeh"] = tawjeeh_list
    except Exception as e:
        print("Error querying merged qiraat_records:", e)
    finally:
        conn_t.close()
    return result
_albahes_thread_local = threading.local()
_albahes_all_conns = set()
_albahes_lock = threading.Lock()

class PersistentReadOnlyConnection:
    """غلاف اتصال خفيف وآمن يمنع إغلاق الاتصال المشترك لقاعدة الباحث القرآني للقراءة فقط ويضمن بقاءه عالي الأداء"""
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn
    def close(self):
        pass
    def __getattr__(self, name):
        return getattr(self._conn, name)

def close_albahes_connection():
    """تحرير كافة اتصالات قاعدة الباحث القرآني عند الإغلاق التام للنظام"""
    with _albahes_lock:
        conns = list(_albahes_all_conns)
        _albahes_all_conns.clear()
    for c in conns:
        try:
            c.close()
        except Exception:
            pass
    if hasattr(_albahes_thread_local, "conn"):
        _albahes_thread_local.conn = None
    if hasattr(_albahes_thread_local, "path"):
        _albahes_thread_local.path = None

def get_albahes_connection() -> Optional[Any]:
    """الاتصال بقاعدة بيانات الباحث الموسوعية quran_albahes.db باتصال قراءة معزول بالخيط عالي الأداء"""
    global ALBAHES_DB_PATH
    resolved_path = get_resolved_albahes_db_path()
    ALBAHES_DB_PATH = resolved_path
    if not os.path.exists(resolved_path):
        return None
    cur_conn = getattr(_albahes_thread_local, "conn", None)
    cur_path = getattr(_albahes_thread_local, "path", None)
    if cur_conn is not None and cur_path == resolved_path:
        try:
            cur_conn.execute("SELECT 1;")
            return PersistentReadOnlyConnection(cur_conn)
        except Exception:
            _albahes_thread_local.conn = None
    try:
        conn = sqlite3.connect(
            f"file:{resolved_path}?mode=ro",
            uri=True,
            timeout=15.0,
        )
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA query_only = ON;")
        conn.execute("PRAGMA cache_size = -64000;")
        conn.execute("PRAGMA temp_store = MEMORY;")
        with _albahes_lock:
            _albahes_all_conns.add(conn)
        _albahes_thread_local.conn = conn
        _albahes_thread_local.path = resolved_path
        return PersistentReadOnlyConnection(conn)
    except Exception as e:
        print("Error connecting to quran_albahes.db:", e)
        return None

def resolve_surah_num(surah_input: Any) -> int:
    """تحويل أي مدخل لرقم السورة (سواء كان رقماً، أو اسماً بالعربية) إلى رقم صحيح 1-114"""
    if not surah_input:
        return 1
    try:
        val = int(surah_input)
        if 1 <= val <= 114:
            return val
    except (ValueError, TypeError):
        pass
    surah_num, clean = clean_surah_name(str(surah_input))
    if surah_num and 1 <= surah_num <= 114:
        return surah_num
    info = lookup_quran_ayah(clean, 1)
    if info and info.get("surah_number"):
        return int(info["surah_number"])
    return 1

def get_albahes_verse_data(surah_input: Any, ayah_input: Any) -> Dict[str, Any]:
    """جلب البيانات الموسوعية للآية من quran_albahes.db (الكلمات، الجذور، الصرف، الإعراب، القراءات، التجويد، والتفاسير الستة)"""
    surah_no = resolve_surah_num(surah_input)
    try:
        ayah_no = max(1, int(ayah_input))
    except (ValueError, TypeError):
        ayah_no = 1
    conn = get_albahes_connection()
    if not conn:
        return {"found": False, "error": "قاعدة بيانات الباحث القرآني غير موجودة أو غير متاحة."}
    try:
        s_stats = conn.execute("SELECT * FROM surah_stats WHERE surahNo = ?", (surah_no,)).fetchone()
        s_content = conn.execute("SELECT * FROM surah_content WHERE surahNo = ?", (surah_no,)).fetchone()
        surah_data = {
            "number": surah_no,
            "name": s_stats["surahName"] if s_stats else f"سورة {surah_no}",
            "makki_madani": s_stats["makkiMadani"] if s_stats else "مكية",
            "revelation_seq": s_stats["revelationSeq"] if s_stats else None,
            "ayah_count": s_stats["ayahCount"] if s_stats else 0,
            "word_count": s_stats["wordCount"] if s_stats else 0,
            "char_count": s_stats["charCount"] if (s_stats and "charCount" in s_stats.keys()) else 0,
            "longest_word": s_stats["longestWord"] if (s_stats and "longestWord" in s_stats.keys()) else "",
            "most_freq_word": s_stats["mostFreqWord"] if (s_stats and "mostFreqWord" in s_stats.keys()) else "",
            "most_freq_char": s_stats["mostFreqChar"] if (s_stats and "mostFreqChar" in s_stats.keys()) else "",
            "sujud": s_stats["sujud"] if (s_stats and "sujud" in s_stats.keys()) else "",
            "goals": s_content["surahGoals"] if s_content and s_content["surahGoals"] else "",
            "fadael": s_content["surahFadael"] if s_content and s_content["surahFadael"] else "",
            "nujool_info": s_content["surahNujoolInfo"] if s_content and s_content["surahNujoolInfo"] else "",
            "name_info": re.sub(r'<\s*br\s*/?>', '\n', str(s_content["surahNameInfo"]), flags=re.I).strip() if (s_content and "surahNameInfo" in s_content.keys() and s_content["surahNameInfo"]) else ""
        }
        ayah_info = lookup_quran_ayah(str(surah_no), ayah_no)
        ayah_text = ayah_info.get("ayah_text", "") if ayah_info else ""
        page_num = ayah_info.get("page_number", 1) if ayah_info else 1
        juz_num = ayah_info.get("juz_number", 1) if ayah_info else 1
        hizb_num = ayah_info.get("hizb_number", 1) if ayah_info else 1
        rub_num = (ayah_info.get("rub_in_hizb") or ayah_info.get("rub_overall", 1)) if ayah_info else 1
        if not ayah_text:
            fts_row = conn.execute("SELECT text_original FROM ayah_fts WHERE surahNo = ? AND ayahNo = ?", (surah_no, ayah_no)).fetchone()
            if fts_row:
                ayah_text = fts_row["text_original"]
        words_rows = conn.execute("""

            SELECT w.wordNo, w.wordText, w.root,

                   w.repeatitionCount, w.rootRepeatitionCount,

                   w.wordNoInSurah, w.wordNoInAyah,

                   w.sequenceInSimilarWords, w.sequenceInSimilarRoots,

                   m.meaning,

                   s.sarf,

                   i.irabMushakkal,

                   q.content AS qeraat_content, q.note AS qeraat_note,

                   loc.location AS location_url,

                   r.rasm AS rasm_text

            FROM word_statistics w

            LEFT JOIN word_content_meaning m ON w.surahNo = m.surahNo AND w.ayahNo = m.ayahNo AND w.wordNo = m.wordNo

            LEFT JOIN word_content_sarf s ON w.surahNo = s.surahNo AND w.ayahNo = s.ayahNo AND w.wordNo = s.wordNo

            LEFT JOIN word_content_irab i ON w.surahNo = i.surahNo AND w.ayahNo = i.ayahNo AND w.wordNo = i.wordNo

            LEFT JOIN qeraat_info q ON w.surahNo = q.surahNo AND w.ayahNo = q.ayahNo AND w.wordNo = q.wordNo

            LEFT JOIN word_content_locations loc ON w.surahNo = loc.surahNo AND w.ayahNo = loc.ayahNo AND w.wordNo = loc.wordNo

            LEFT JOIN word_content_rasm r ON w.surahNo = r.surahNo AND w.ayahNo = r.ayahNo AND w.wordNo = r.wordNo

            WHERE w.surahNo = ? AND w.ayahNo = ?

            ORDER BY w.wordNo ASC

        """, (surah_no, ayah_no)).fetchall()
        words_list = []
        for w in words_rows:
            words_list.append({
                "word_no": w["wordNo"],
                "text": w["wordText"],
                "root": w["root"] or "",
                "meaning": w["meaning"] or "",
                "sarf": w["sarf"] or "",
                "irab": w["irabMushakkal"] or "",
                "word_repeats": w["repeatitionCount"] if w["repeatitionCount"] is not None else 0,
                "root_repeats": w["rootRepeatitionCount"] if w["rootRepeatitionCount"] is not None else 0,
                "word_no_in_surah": w["wordNoInSurah"] if w["wordNoInSurah"] is not None else 0,
                "word_no_in_ayah": w["wordNoInAyah"] if w["wordNoInAyah"] is not None else 0,
                "qeraat": w["qeraat_content"] or "",
                "qeraat_note": w["qeraat_note"] or "",
                "location_url": w["location_url"] or "",
                "rasm": w["rasm_text"] or ""
            })
        def safe_query_one(sql: str, params: tuple) -> Optional[Any]:
            try:
                return conn.execute(sql, params).fetchone()
            except Exception:
                return None
        def safe_query_all(sql: str, params: tuple) -> list:
            try:
                return conn.execute(sql, params).fetchall()
            except Exception:
                return []
        saadi_r = safe_query_one("SELECT tafsir FROM tafsir_saadi WHERE sura = ? AND aya = ?", (surah_no, ayah_no))
        katheer_r = safe_query_one("SELECT tafsir FROM tafsir_katheer WHERE sura = ? AND aya = ?", (surah_no, ayah_no))
        tabary_r = safe_query_one("SELECT tafsir FROM tafsir_tabary WHERE sura = ? AND aya = ?", (surah_no, ayah_no))
        baghawy_r = safe_query_one("SELECT tafsir FROM tafsir_baghawy WHERE sura = ? AND aya = ?", (surah_no, ayah_no))
        moyassar_r = safe_query_one("SELECT tafsir FROM tafsir_moyassar WHERE sura = ? AND aya = ?", (surah_no, ayah_no))
        mukhtasar_r = safe_query_one("SELECT Mukhtasarar FROM QuranTafseer WHERE surahNo = ? AND ayahNo = ?", (surah_no, ayah_no))
        tafsirs = {
            "mukhtasar": {
                "key": "mukhtasar",
                "name": "المختصر في التفسير",
                "author": "مركز تفسير للدراسات القرآنية",
                "text": mukhtasar_r["Mukhtasarar"] if mukhtasar_r and mukhtasar_r["Mukhtasarar"] else ""
            },
            "saadi": {
                "key": "saadi",
                "name": "تفسير السعدي",
                "author": "تيسير الكريم الرحمن - الشيخ عبد الرحمن بن ناصر السعدي",
                "text": saadi_r["tafsir"] if saadi_r and saadi_r["tafsir"] else ""
            },
            "katheer": {
                "key": "katheer",
                "name": "تفسير ابن كثير",
                "author": "تفسير القرآن العظيم - الحافظ ابن كثير",
                "text": katheer_r["tafsir"] if katheer_r and katheer_r["tafsir"] else ""
            },
            "tabary": {
                "key": "tabary",
                "name": "تفسير الطبري",
                "author": "جامع البيان - الإمام ابن جرير الطبري",
                "text": tabary_r["tafsir"] if tabary_r and tabary_r["tafsir"] else ""
            },
            "baghawy": {
                "key": "baghawy",
                "name": "تفسير البغوي",
                "author": "معالم التنزيل - الإمام الحسين البغوي",
                "text": baghawy_r["tafsir"] if baghawy_r and baghawy_r["tafsir"] else ""
            },
            "moyassar": {
                "key": "moyassar",
                "name": "التفسير الميسر",
                "author": "مجمع الملك فهد لطباعة المصحف الشريف",
                "text": moyassar_r["tafsir"] if moyassar_r and moyassar_r["tafsir"] else ""
            }
        }
        irab_all = safe_query_one("SELECT irabAyah1 FROM ayah_content_irab WHERE surahNo = ? AND ayahNo = ?", (surah_no, ayah_no))
        nozool_r = safe_query_one("SELECT nozoolInfo FROM ayah_content_nozool WHERE surahNo = ? AND ayahNo = ?", (surah_no, ayah_no))
        tajweed_r = safe_query_one("SELECT tajweed FROM ayah_content_tajweed WHERE surahNo = ? AND ayahNo = ?", (surah_no, ayah_no))
        fawaed_rows = safe_query_all("SELECT content FROM mokhtasar_fawaed WHERE page = ?", (page_num,))
        fawaed_list = [r["content"] for r in fawaed_rows if r["content"]]
        def _clean_text(val: Any) -> str:
            if not val:
                return ""
            s = str(val)
            s = re.sub(r'<\s*br\s*/?>', '\n', s, flags=re.IGNORECASE)
            s = re.sub(r'</?(?:p|div)[^>]*>', '\n', s, flags=re.IGNORECASE)
            s = re.sub(r'&nbsp;', ' ', s, flags=re.IGNORECASE)
            return s.strip()
        def _clean_tajweed_text(val: Any) -> str:
            if not val:
                return ""
            s = str(val)
            # حماية الفواصل المقصودة الصريحة من وسوم HTML والفقرات
            s = re.sub(r'<\s*br\s*/?>', '\n\n', s, flags=re.IGNORECASE)
            s = re.sub(r'</?(?:p|div)[^>]*>', '\n\n', s, flags=re.IGNORECASE)
            s = re.sub(r'&nbsp;', ' ', s, flags=re.IGNORECASE)
            s = s.replace('\r\n', '\n').replace('\r', '\n')
            # الأسطر المزدوجة المتتالية هي فواصل فقرات مقصودة
            s = re.sub(r'\n\s*\n+', '__INTENTIONAL_BR__', s)
            # فواصل الأسطر المفردة في نصوص التجويد هي التفافات طرفية (70-75 حرفاً) في منتصف الجمل
            s = s.replace('\n', ' ')
            s = re.sub(r'[ \t]+', ' ', s)
            s = s.replace('__INTENTIONAL_BR__', '\n\n')
            return s.strip()

        # تنظيف نصوص التفاسير من أي وسوم متبقية
        for t_k, t_val in tafsirs.items():
            if isinstance(t_val, dict) and "text" in t_val:
                t_val["text"] = _clean_text(t_val["text"])
        conn.close()
        return {
            "found": True,
            "surah": surah_data,
            "ayah": {
                "number": ayah_no,
                "text": ayah_text,
                "page": page_num,
                "juz": juz_num,
                "hizb": hizb_num,
                "rub": rub_num
            },
            "words": words_list,
            "tafsirs": tafsirs,
            "enrichments": {
                "overall_irab": _clean_text(irab_all["irabAyah1"] if irab_all and irab_all["irabAyah1"] else ""),
                "nozool": _clean_text(nozool_r["nozoolInfo"] if nozool_r and nozool_r["nozoolInfo"] else ""),
                "tajweed": _clean_tajweed_text(tajweed_r["tajweed"] if tajweed_r and tajweed_r["tajweed"] else ""),
                "fawaed": [_clean_text(f) for f in fawaed_list]
            }
        }
    except Exception as e:
        print("Error in get_albahes_verse_data:", e)
        if conn:
            conn.close()
        return {"found": False, "error": str(e)}

_ALBAHES_DIACRITICS_RE = re.compile(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
_ALBAHES_SEARCH_INDEX_CACHE: Optional[List[Tuple[int, str, int, str, str]]] = None

def _normalize_albahes_search_text(text: str) -> str:
    """تطبيع عربي ذكي للبحث القرآني: يوحّد الألفات والألف المقصورة والتاء المربوطة ويُزيل التشكيل مع الإبقاء على الهمزة المنفردة (ء)."""
    if not text:
        return ""
    s = _ALBAHES_DIACRITICS_RE.sub("", text)
    s = (
        s.replace("أ", "ا")
         .replace("إ", "ا")
         .replace("آ", "ا")
         .replace("ٱ", "ا")
         .replace("ى", "ي")
         .replace("ة", "ه")
    )
    return re.sub(r"\s+", " ", s).strip()

def _get_albahes_search_index() -> List[Tuple[int, str, int, str, str]]:
    """تحميل وتخزين فهرس آيات القرآن (6,236 آية) مرة واحدة في الذاكرة لبحث جزئي فائق السرعة (< 2ms)."""
    global _ALBAHES_SEARCH_INDEX_CACHE
    if _ALBAHES_SEARCH_INDEX_CACHE is not None:
        return _ALBAHES_SEARCH_INDEX_CACHE
    conn = get_albahes_connection()
    if not conn:
        return []
    try:
        surah_names = {
            int(r["surahNo"]): r["surahName"]
            for r in conn.execute("SELECT surahNo, surahName FROM surah_stats").fetchall()
        }
        voweled_map: Dict[Tuple[int, int], str] = {}
        try:
            ref_conn = get_reference_connection()
            try:
                for vr in ref_conn.execute(
                    "SELECT surah_number, ayah_number, ayah_text FROM quran_mushaf WHERE ayah_number > 0"
                ).fetchall():
                    if vr["ayah_text"]:
                        voweled_map[(int(vr["surah_number"]), int(vr["ayah_number"]))] = vr["ayah_text"]
            finally:
                ref_conn.close()
        except Exception:
            voweled_map = {}

        rows = conn.execute(
            "SELECT surahNo, ayahNo, text_original FROM ayah_fts ORDER BY CAST(surahNo AS INTEGER), CAST(ayahNo AS INTEGER)"
        ).fetchall()
        index = []
        for r in rows:
            s_no = int(r["surahNo"])
            a_no = int(r["ayahNo"])
            orig = r["text_original"] or ""
            display_text = voweled_map.get((s_no, a_no)) or orig
            index.append((s_no, surah_names.get(s_no, f"سورة {s_no}"), a_no, display_text, _normalize_albahes_search_text(orig)))
        _ALBAHES_SEARCH_INDEX_CACHE = index
        return index
    except Exception as e:
        print("Albahes search index error:", e)
        return []
    finally:
        conn.close()

def search_albahes(query: str, limit: int = 30) -> List[Dict[str, Any]]:
    """بحث نصي ذكي في القرآن الكريم يشمل الكلمة المجردة والمتصلة بالسوابق واللواحق مع الحفاظ على دقة الهمزة (ء)."""
    if not query or not query.strip():
        return []
    norm_q = _normalize_albahes_search_text(query)
    if not norm_q:
        return []
    index = _get_albahes_search_index()
    if not index:
        return []
    exact_matches: List[Dict[str, Any]] = []
    partial_matches: List[Dict[str, Any]] = []
    padded_q = f" {norm_q} "
    for s_no, s_name, a_no, orig, norm_text in index:
        if norm_q in norm_text:
            item = {
                "surah_no": s_no,
                "surah_name": s_name,
                "ayah_no": a_no,
                "text": orig,
            }
            if padded_q in f" {norm_text} ":
                exact_matches.append(item)
            else:
                partial_matches.append(item)
    return (exact_matches + partial_matches)[:max(1, int(limit or 30))]

def get_all_quran_surahs() -> List[Dict[str, Any]]:
    """استرجاع قائمة سور القرآن الكريم الـ 114 كاملة من القاعدة المرجعية"""
    conn = get_reference_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT surah_number, name, english_name, transliteration, ayas_count, revelation_type, revelation_order, start_page, end_page

    FROM quran_surahs

    ORDER BY surah_number ASC

    """)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_all_quran_juz() -> List[Dict[str, Any]]:
    """استرجاع أجزاء القرآن الكريم الـ 30 مع بداياتها ونهاياتها ونصوصها"""
    conn = get_reference_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT juz_number, name, start_surah_number, start_surah_name, start_ayah, start_page, start_text,

           end_surah_number, end_surah_name, end_ayah, end_page

    FROM quran_juz

    ORDER BY juz_number ASC

    """)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_all_quran_ahzab() -> List[Dict[str, Any]]:
    """استرجاع أحزاب القرآن الكريم الـ 60 مع بداياتها ونهاياتها ونصوصها"""
    conn = get_reference_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT hizb_number, juz_number, hizb_in_juz, name, start_surah_number, start_surah_name, start_ayah, start_page, start_text,

           end_surah_number, end_surah_name, end_ayah, end_page

    FROM quran_hizb

    ORDER BY hizb_number ASC

    """)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_all_quran_arbaa(juz_number: Optional[int] = None, hizb_number: Optional[int] = None, rub_overall: Optional[int] = None) -> List[Dict[str, Any]]:
    """استرجاع أرباع القرآن الكريم الـ 240 مفصلة بدقة مع إمكانية التصفية بالجزء أو الحزب أو رقم الربع التسلسلي"""
    conn = get_reference_connection()
    cursor = conn.cursor()
    query = """

    SELECT rub_overall, juz_number, hizb_number, rub_in_hizb, rub_in_hizb_label, rub_in_juz,

           surah_number, surah_name, start_ayah, start_page, start_text,

           end_surah_number, end_surah_name, end_ayah, end_page, end_text,

           verses_count, book_verses_count, length_desc, length_desc_label

    FROM quran_rub

    """
    params = []
    clauses = []
    if juz_number:
        clauses.append("juz_number = ?")
        params.append(int(juz_number))
    if hizb_number:
        clauses.append("hizb_number = ?")
        params.append(int(hizb_number))
    if rub_overall:
        clauses.append("rub_overall = ?")
        params.append(int(rub_overall))
    if clauses:
        query += " WHERE " + " AND ".join(clauses)
    query += " ORDER BY rub_overall ASC"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_tajweed_rules_grouped() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""

    SELECT category_id, category_name, rule_name, details, example

    FROM tajweed_rules

    ORDER BY id ASC

    """)
    rows = cursor.fetchall()
    conn.close()
    grouped = {}
    for r in rows:
        c_name = r["category_name"]
        if c_name not in grouped:
            grouped[c_name] = {
                "category_name": c_name,
                "category_id": r["category_id"],
                "rules": []
            }
        grouped[c_name]["rules"].append({
            "name": r["rule_name"],
            "details": r["details"],
            "example": r["example"]
        })
    return list(grouped.values())

def get_qiraat_reference() -> List[Dict[str, Any]]:
    """استرجاع قائمة القراء العشرة ورواتهم العشرين وطرقهم المعتمدة"""
    return CANONICAL_QIRAAT_REFERENCE
