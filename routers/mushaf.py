# -*- coding: utf-8 -*-
"""
موجه مصحف التبيان الجامع للقراءات العشر (مصحف الكويت التفاعلي + الشواهد + الغريب + التجويد والمتشابهات)
100% Offline • 604 صفحات WebP فائقة النقاء • إحداثيات الكلمات الخلافية والآيات
"""

import json
import os
import sqlite3
import sys
import threading
from functools import lru_cache
from typing import Dict, List

from fastapi import APIRouter, HTTPException

router = APIRouter()

_mushaf_thread_local = threading.local()
_mushaf_all_conns = set()
_mushaf_lock = threading.Lock()

class _MushafReadOnlyProxy:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def close(self):
        pass

    def __getattr__(self, name):
        return getattr(self._conn, name)

def close_mushaf_connections():
    """إغلاق كافة اتصالات قاعدة المصحف التفاعلي عند إغلاق النظام"""
    with _mushaf_lock:
        conns = list(_mushaf_all_conns)
        _mushaf_all_conns.clear()
    for c in conns:
        try:
            c.close()
        except Exception:
            pass
    if hasattr(_mushaf_thread_local, "conn"):
        _mushaf_thread_local.conn = None

def _resolve_mushaf_packs_dir() -> str:
    """استكشاف مسار حزم المصحف ديناميكياً ليتوافق مع سطح المكتب والأندرويد والويب."""
    candidates = []
    env_dir = os.environ.get("STATIC_DIR")
    if env_dir:
        candidates.append(os.path.join(env_dir, "assets", "mushaf_packs"))
    meipass_dir = getattr(sys, "_MEIPASS", "")
    if meipass_dir:
        candidates.append(os.path.join(meipass_dir, "static", "assets", "mushaf_packs"))
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    candidates.append(os.path.join(base_dir, "static", "assets", "mushaf_packs"))
    candidates.append("/data/data/com.tibyan.quran/files/static/assets/mushaf_packs")
    for path in candidates:
        if os.path.isdir(path):
            return path
    return candidates[0] if candidates else os.path.join(base_dir, "static", "assets", "mushaf_packs")

MUSHAF_PACKS_DIR = _resolve_mushaf_packs_dir()
MUSHAF_TAJWEED_DB_PATH = os.path.join(MUSHAF_PACKS_DIR, "mushaf_tajweed.db")

def _get_db_conn() -> sqlite3.Connection:
    if not os.path.isfile(MUSHAF_TAJWEED_DB_PATH):
        raise HTTPException(status_code=404, detail="قاعدة بيانات المصحف العلمي غير موجودة")
    cur_conn = getattr(_mushaf_thread_local, "conn", None)
    if cur_conn is not None:
        try:
            cur_conn.execute("SELECT 1;")
            return _MushafReadOnlyProxy(cur_conn)
        except Exception:
            _mushaf_thread_local.conn = None
    conn = sqlite3.connect(f"file:{MUSHAF_TAJWEED_DB_PATH}?mode=ro", uri=True, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA query_only = ON;")
    conn.execute("PRAGMA cache_size = -16000;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    with _mushaf_lock:
        _mushaf_all_conns.add(conn)
    _mushaf_thread_local.conn = conn
    return _MushafReadOnlyProxy(conn)

@lru_cache(maxsize=1)
def _load_surahs_map() -> Dict[int, str]:
    conn = _get_db_conn()
    try:
        rows = conn.execute("SELECT id, name_arabic FROM surahs").fetchall()
        return {int(r["id"]): r["name_arabic"] for r in rows}
    finally:
        conn.close()

@lru_cache(maxsize=1)
def _load_surahs_catalog() -> List[Dict]:
    conn = _get_db_conn()
    try:
        rows = conn.execute(
            "SELECT id, name_arabic, ayah_count, page_start FROM surahs ORDER BY id ASC"
        ).fetchall()
        return [
            {
                "id": int(r["id"]),
                "name_arabic": r["name_arabic"],
                "ayah_count": int(r["ayah_count"]),
                "page_start": int(r["page_start"]),
            }
            for r in rows
        ]
    finally:
        conn.close()

@router.get("/api/mushaf/surahs")
def get_mushaf_surahs_catalog():
    """جلب فهرس السور الكامل (114 سورة مع عدد الآيات وصفحة البداية) لقوائم التنقل السريع في عارض المصحف."""
    return {"surahs": _load_surahs_catalog()}

@router.get("/api/mushaf/locate")
def locate_mushaf_ayah(surah: int, ayah: int = 1):
    """تحديد رقم صفحة المصحف بدقة لسورة وآية محددتين للانتقال المباشر من الشريط العلوي."""
    if surah < 1 or surah > 114:
        raise HTTPException(status_code=400, detail="رقم السورة غير صالح")
    conn = _get_db_conn()
    try:
        s_row = conn.execute(
            "SELECT id, name_arabic, ayah_count, page_start FROM surahs WHERE id = ?",
            (surah,),
        ).fetchone()
        if not s_row:
            raise HTTPException(status_code=404, detail="السورة غير موجودة")
        max_ayah = int(s_row["ayah_count"])
        clamped_ayah = max(1, min(int(ayah), max_ayah))
        a_row = conn.execute(
            "SELECT page, juz FROM ayahs_tajweed WHERE surah = ? AND ayah = ?",
            (surah, clamped_ayah),
        ).fetchone()
        page_num = int(a_row["page"]) if a_row else int(s_row["page_start"])
        juz_num = int(a_row["juz"]) if a_row else 1
        return {
            "surah": int(s_row["id"]),
            "surah_name": s_row["name_arabic"],
            "ayah": clamped_ayah,
            "ayah_count": max_ayah,
            "page": page_num,
            "juz": juz_num,
        }
    finally:
        conn.close()

def _build_page_osoul(conn: sqlite3.Connection, page_number: int) -> List[Dict]:
    """استخلاص وتصنيف أصول القراءات في الصفحة بدقة من encyclopedia_qiraat مع الكلمة القرآنية ورقم الآية."""
    categories = [
        ("الممال والمقلل", ["إمالة", "إماله", "امالة", "اماله", "تقليل", "مقلل"]),
        ("مدّ البدل والمدود", ["مد البدل", "قصر البدل", "توسط البدل", "إشباع البدل", "البدل"]),
        ("الهمزتان من كلمة / كلمتين", ["الهمزة الثانية", "إدخال ألف", "ادخال ألف", "بإدخال", "الهمزتين"]),
        ("تغيير الهمز (الإبدال والتسهيل والحذف)", ["ابدال", "إبدال", "تسهيل", "حذف الهمز", "نقل حركة", "مُسْتَهْزُون"]),
        ("الإدغام والسكت والغنة", ["ادغام", "إدغام", "السكت", "سكت", "ترك الغنة", "بلا غنة"]),
        ("صلة ميم الجمع وهاء الكناية", ["صلة الميم", "صلة ميم", "بضم الهاء", "هاء الضمير", "صلة هاء"]),
    ]

    # الكلمات الدالة على الأصل العام (استبعاد الأوجه الاعتيادية مثل "بالفتح" أو "التحقيق" فقط ما لم يكن معها قيد أصولي)
    routine_only = ("بالفتح", "فتح الألف", "دون سكت", "بلا إدخال", "دون إدخال", "إسكان الميم", "باقي الرواة")

    grouped: Dict[str, List[Dict]] = {name: [] for name, _ in categories}

    rows = conn.execute(
        "SELECT surah, ayah, items_json FROM encyclopedia_qiraat WHERE page = ? ORDER BY surah ASC, ayah ASC",
        (page_number,),
    ).fetchall()

    for r in rows:
        ayah_num = int(r["ayah"])
        try:
            items = json.loads(r["items_json"]) if r["items_json"] else []
        except Exception:
            items = []

        for it in items:
            word = (it.get("word") or "").strip()
            if not word:
                continue
            readings = it.get("readings") or []
            per_cat_notes: Dict[str, List[str]] = {name: [] for name, _ in categories}

            for rd in readings:
                txt = (rd.get("text") or "").strip()
                riwayat = [str(rw).strip() for rw in (rd.get("riwayat") or []) if str(rw).strip()]
                if not txt:
                    continue

                for cat_name, keywords in categories:
                    if any(kw in txt for kw in keywords):
                        # تجنب إدراج أوجه الفتح/التحقيق المحضة تحت الإمالة أو التغيير إن لم تتضمن الأصل نفسه
                        if cat_name == "الممال والمقلل" and not any(k in txt for k in ["إمالة", "إماله", "امالة", "اماله", "تقليل", "مقلل"]):
                            continue
                        if cat_name == "الإدغام والسكت والغنة" and ("دون سكت" in txt and "ادغام" not in txt and "إدغام" not in txt):
                            continue
                        if cat_name == "تغيير الهمز (الإبدال والتسهيل والحذف)" and "الهمزة الثانية" in txt:
                            continue
                        if cat_name == "مدّ البدل والمدود" and "بقصر البدل" in txt and len(riwayat) > 5:
                            continue
                        if cat_name == "صلة ميم الجمع وهاء الكناية" and "إسكان الميم" in txt and "صلة" not in txt and "بضم الهاء" not in txt:
                            continue

                        readers_str = "، ".join(riwayat)
                        note_line = f"{txt} ({readers_str})" if readers_str else txt
                        if note_line not in per_cat_notes[cat_name]:
                            per_cat_notes[cat_name].append(note_line)

            for cat_name, notes in per_cat_notes.items():
                if notes:
                    grouped[cat_name].append({
                        "word": word,
                        "ayah": ayah_num,
                        "notes": notes,
                    })

    result: List[Dict] = []

    # 0. باب «عدّ الآي» من كتاب «البيان في عد آي القرآن» للإمام الداني
    try:
        vc_rows = conn.execute(
            "SELECT ayah, word_text, ruling_text FROM dani_verse_counting WHERE page = ? ORDER BY surah ASC, ayah ASC, id ASC",
            (page_number,),
        ).fetchall()
        if vc_rows:
            vc_items = [
                {
                    "word": r["word_text"],
                    "ayah": int(r["ayah"]),
                    "notes": [r["ruling_text"]],
                }
                for r in vc_rows
            ]
            result.append({
                "key": "عدّ الآي",
                "items": vc_items,
                "value": " • ".join(f"﴿{x['word']}﴾ (آية {x['ayah']}): {x['notes'][0]}" for x in vc_items),
            })
    except sqlite3.OperationalError:
        pass

    for cat_name, _ in categories:
        cat_items = grouped[cat_name]
        if cat_items:
            summary_parts = [f"﴿{x['word']}﴾ (آية {x['ayah']}): " + " / ".join(x["notes"]) for x in cat_items]
            result.append({
                "key": cat_name,
                "items": cat_items,
                "value": " • ".join(summary_parts),
            })
    return result

@router.get("/api/mushaf/kuwait/{page_number}")
def get_kuwait_mushaf_page(page_number: int):
    """جلب بيانات صفحة مصحف الكويت الكاملة: الصورة، إحداثيات الكلمات الخلافية والآيات، القراءات، الأصول، الهوامش، الشواهد، الغريب، والمتشابهات."""
    if page_number < 1 or page_number > 604:
        raise HTTPException(status_code=400, detail="رقم الصفحة يجب أن يكون بين 1 و 604")

    conn = _get_db_conn()
    try:
        surahs_map = _load_surahs_map()

        # 1. الآيات والسور والجزء وعدد المتشابهات في هذه الصفحة
        ayah_rows = conn.execute(
            """
            SELECT a.surah, s.name_arabic AS surah_name, a.ayah, a.juz, a.text_arabic,
                   (SELECT COUNT(*) FROM similar_ayahs sm
                    WHERE sm.surah = a.surah AND sm.ayah = a.ayah) AS similar_count
            FROM ayahs_tajweed a
            JOIN surahs s ON s.id = a.surah
            WHERE a.page = ?
            ORDER BY a.surah ASC, a.ayah ASC
            """,
            (page_number,),
        ).fetchall()

        juz_num = int(ayah_rows[0]["juz"]) if ayah_rows else 1
        surahs_seen = []
        seen_ids = set()
        mutashabihat_ayahs = []
        for r in ayah_rows:
            sid = int(r["surah"])
            if sid not in seen_ids:
                seen_ids.add(sid)
                surahs_seen.append({"id": sid, "name_arabic": r["surah_name"]})
            sim_cnt = int(r["similar_count"] or 0)
            if sim_cnt > 0:
                mutashabihat_ayahs.append({
                    "surah": sid,
                    "surah_name": r["surah_name"],
                    "ayah": int(r["ayah"]),
                    "text": r["text_arabic"],
                    "similar_count": sim_cnt,
                })

        # 2. إحداثيات الكلمات الخلافية الحمراء مع قراءاتها الأصلية المربوطة 1-إلى-1
        hotspots = []
        try:
            hs_rows = conn.execute(
                "SELECT word_order, word_text, x, y, w, h, readings_json, title_rich_json, readings_rich_json FROM kuwait_hotspots WHERE page = ? ORDER BY word_order ASC",
                (page_number,),
            ).fetchall()
            has_rich_hs = True
        except sqlite3.OperationalError:
            hs_rows = conn.execute(
                "SELECT word_order, word_text, x, y, w, h, readings_json FROM kuwait_hotspots WHERE page = ? ORDER BY word_order ASC",
                (page_number,),
            ).fetchall()
            has_rich_hs = False
        for r in hs_rows:
            try:
                rd = json.loads(r["readings_json"]) if r["readings_json"] else []
            except Exception:
                rd = []
            try:
                title_rich = json.loads(r["title_rich_json"]) if (has_rich_hs and r["title_rich_json"]) else []
            except Exception:
                title_rich = []
            try:
                rd_rich = json.loads(r["readings_rich_json"]) if (has_rich_hs and r["readings_rich_json"]) else []
            except Exception:
                rd_rich = []
            hotspots.append({
                "word_order": int(r["word_order"]),
                "word_text": r["word_text"],
                "x": float(r["x"]),
                "y": float(r["y"]),
                "w": float(r["w"]),
                "h": float(r["h"]),
                "readings": rd,
                "title_rich": title_rich,
                "readings_rich": rd_rich,
            })

        # 3. إحداثيات الآيات على الصورة
        ayah_coords = []
        for r in conn.execute(
            "SELECT surah, ayah, segs_json FROM kuwait_ayah_coords WHERE page = ? ORDER BY surah ASC, ayah ASC",
            (page_number,),
        ).fetchall():
            try:
                segs = json.loads(r["segs_json"]) if r["segs_json"] else []
            except Exception:
                segs = []
            ayah_coords.append({"surah": int(r["surah"]), "ayah": int(r["ayah"]), "segs": segs})

        # 4. الأصول والهوامش والشواهد (الأصول دون تغيير + الشواهد والهوامش المنسقة من kuwait_page_scholarly)
        try:
            sch = conn.execute(
                "SELECT hawamesh_json, shawahed_json, hawamesh_rich_json, shawahed_rich_json FROM kuwait_page_scholarly WHERE page = ?",
                (page_number,),
            ).fetchone()
            has_rich_sch = True
        except sqlite3.OperationalError:
            sch = conn.execute(
                "SELECT hawamesh_json, shawahed_json FROM kuwait_page_scholarly WHERE page = ?",
                (page_number,),
            ).fetchone()
            has_rich_sch = False
        scholarly = {
            "osoul": _build_page_osoul(conn, page_number),
            "hawamesh": [],
            "shawahed": [],
            "hawamesh_rich": [],
            "shawahed_rich": [],
        }
        if sch:
            try:
                scholarly["hawamesh"] = json.loads(sch["hawamesh_json"]) if sch["hawamesh_json"] else []
                scholarly["shawahed"] = json.loads(sch["shawahed_json"]) if sch["shawahed_json"] else []
                if has_rich_sch:
                    scholarly["hawamesh_rich"] = json.loads(sch["hawamesh_rich_json"]) if sch["hawamesh_rich_json"] else []
                    scholarly["shawahed_rich"] = json.loads(sch["shawahed_rich_json"]) if sch["shawahed_rich_json"] else []
            except Exception:
                pass

        # 5. أوجه القراءات العشر النصية الصافية (الموسوعة القرآنية)
        qiraat_list = []
        for r in conn.execute(
            "SELECT surah, ayah, items_json FROM encyclopedia_qiraat WHERE page = ? ORDER BY surah ASC, ayah ASC",
            (page_number,),
        ).fetchall():
            sid = int(r["surah"])
            try:
                items = json.loads(r["items_json"]) if r["items_json"] else []
            except Exception:
                items = []
            qiraat_list.append({
                "surah": sid,
                "surah_name": surahs_map.get(sid, f"سورة {sid}"),
                "ayah": int(r["ayah"]),
                "items": items,
            })

        # 6. غريب القرآن (السراج في بيان غريب القرآن)
        meanings_list = []
        for r in conn.execute(
            "SELECT surah, ayah, items_json FROM encyclopedia_meanings WHERE page = ? ORDER BY surah ASC, ayah ASC",
            (page_number,),
        ).fetchall():
            sid = int(r["surah"])
            try:
                items = json.loads(r["items_json"]) if r["items_json"] else []
            except Exception:
                items = []
            meanings_list.append({
                "surah": sid,
                "surah_name": surahs_map.get(sid, f"سورة {sid}"),
                "ayah": int(r["ayah"]),
                "items": items,
            })

        # 7. توجيه القراءات العشر على مستوى الكلمة
        tawjih_list = []
        try:
            for r in conn.execute(
                """
                SELECT DISTINCT t.surah, t.ayah, t.word_text, t.tawjih_text
                FROM tawjih_qiraat t
                JOIN ayahs_tajweed a ON a.surah = t.surah AND a.ayah = t.ayah
                WHERE a.page = ?
                ORDER BY t.surah ASC, t.ayah ASC, t.word_text ASC
                """,
                (page_number,),
            ).fetchall():
                sid = int(r["surah"])
                tawjih_list.append({
                    "surah": sid,
                    "surah_name": surahs_map.get(sid, f"سورة {sid}"),
                    "ayah": int(r["ayah"]),
                    "word": r["word_text"],
                    "text": r["tawjih_text"],
                })
        except sqlite3.OperationalError:
            tawjih_list = []

        # 8. معلومات السور المثرية (مقاصد السورة، أسماؤها، فضائلها، والبيان في عد آي القرآن للداني)
        surah_info_list = []
        try:
            surah_ids = [s["id"] for s in surahs_seen]
            if surah_ids:
                placeholders = ",".join(["?"] * len(surah_ids))
                for r in conn.execute(
                    f"SELECT surah, surah_name, maqased, fadael, asmaa, dani_summary FROM surah_enriched_info WHERE surah IN ({placeholders}) ORDER BY surah ASC",
                    surah_ids,
                ).fetchall():
                    surah_info_list.append({
                        "surah": int(r["surah"]),
                        "surah_name": r["surah_name"],
                        "maqased": r["maqased"] or "",
                        "fadael": r["fadael"] or "",
                        "asmaa": r["asmaa"] or "",
                        "dani_summary": r["dani_summary"] or "",
                    })
        except sqlite3.OperationalError:
            surah_info_list = []

        return {
            "page_number": page_number,
            "juz": juz_num,
            "surahs": surahs_seen,
            "surah_info": surah_info_list,
            "image_url": f"/static/assets/mushaf_kuwait/P_{page_number:03d}.webp",
            "ayahs": [
                {
                    "surah": int(r["surah"]),
                    "surah_name": r["surah_name"],
                    "ayah": int(r["ayah"]),
                    "text": r["text_arabic"],
                    "similar_count": int(r["similar_count"] or 0),
                }
                for r in ayah_rows
            ],
            "hotspots": hotspots,
            "ayah_coords": ayah_coords,
            "scholarly": scholarly,
            "qiraat": qiraat_list,
            "tawjih_qiraat": tawjih_list,
            "meanings": meanings_list,
            "mutashabihat_ayahs": mutashabihat_ayahs,
        }
    finally:
        conn.close()

@router.get("/api/mushaf/page/{page_number}/tajweed")
def get_mushaf_page_tajweed(page_number: int):
    """جلب آيات صفحة المصحف مع تلوين التجويد المحسوب مسبقاً وعدد المتشابهات لكل آية."""
    if page_number < 1 or page_number > 604:
        raise HTTPException(status_code=400, detail="رقم الصفحة يجب أن يكون بين 1 و 604")

    conn = _get_db_conn()
    try:
        try:
            rows = conn.execute(
                """
                SELECT a.surah, s.name_arabic AS surah_name, a.ayah, a.page, a.juz,
                       a.text_arabic, a.annotations_json,
                       (SELECT COUNT(*) FROM similar_ayahs sm
                        WHERE sm.surah = a.surah AND sm.ayah = a.ayah) AS similar_count,
                       rk.ruku_number, rk.surah_ruku_number,
                       CASE WHEN rk.end_ayah = a.ayah THEN 1 ELSE 0 END AS is_ruku_end
                FROM ayahs_tajweed a
                JOIN surahs s ON s.id = a.surah
                LEFT JOIN quran_rukus rk ON rk.surah = a.surah AND a.ayah BETWEEN rk.start_ayah AND rk.end_ayah
                WHERE a.page = ?
                ORDER BY a.surah ASC, a.ayah ASC
                """,
                (page_number,),
            ).fetchall()
        except sqlite3.OperationalError:
            rows = conn.execute(
                """
                SELECT a.surah, s.name_arabic AS surah_name, a.ayah, a.page, a.juz,
                       a.text_arabic, a.annotations_json,
                       (SELECT COUNT(*) FROM similar_ayahs sm
                        WHERE sm.surah = a.surah AND sm.ayah = a.ayah) AS similar_count,
                       NULL AS ruku_number, NULL AS surah_ruku_number, 0 AS is_ruku_end
                FROM ayahs_tajweed a
                JOIN surahs s ON s.id = a.surah
                WHERE a.page = ?
                ORDER BY a.surah ASC, a.ayah ASC
                """,
                (page_number,),
            ).fetchall()

        ayahs: List[dict] = []
        surahs_seen: List[dict] = []
        seen_ids = set()
        juz_num = 1

        for r in rows:
            juz_num = r["juz"]
            if r["surah"] not in seen_ids:
                seen_ids.add(r["surah"])
                surahs_seen.append({"id": r["surah"], "name_arabic": r["surah_name"]})
            try:
                anns = json.loads(r["annotations_json"]) if r["annotations_json"] else []
            except Exception:
                anns = []
            ayahs.append({
                "surah": r["surah"],
                "surah_name": r["surah_name"],
                "ayah": r["ayah"],
                "page": r["page"],
                "juz": r["juz"],
                "text": r["text_arabic"],
                "annotations": anns,
                "similar_count": int(r["similar_count"] or 0),
                "ruku_number": int(r["ruku_number"]) if r["ruku_number"] is not None else None,
                "surah_ruku_number": int(r["surah_ruku_number"]) if r["surah_ruku_number"] is not None else None,
                "is_ruku_end": bool(r["is_ruku_end"]),
            })

        # 8. معلومات السور المثرية (مقاصد السورة، أسماؤها، فضائلها، والبيان في عد آي القرآن للداني)
        surah_info_list = []
        try:
            surah_ids = [s["id"] for s in surahs_seen]
            if surah_ids:
                placeholders = ",".join(["?"] * len(surah_ids))
                for r in conn.execute(
                    f"SELECT surah, surah_name, maqased, fadael, asmaa, dani_summary FROM surah_enriched_info WHERE surah IN ({placeholders}) ORDER BY surah ASC",
                    surah_ids,
                ).fetchall():
                    surah_info_list.append({
                        "surah": int(r["surah"]),
                        "surah_name": r["surah_name"],
                        "maqased": r["maqased"] or "",
                        "fadael": r["fadael"] or "",
                        "asmaa": r["asmaa"] or "",
                        "dani_summary": r["dani_summary"] or "",
                    })
        except sqlite3.OperationalError:
            surah_info_list = []

        return {
            "page_number": page_number,
            "juz": juz_num,
            "surahs": surahs_seen,
            "surah_info": surah_info_list,
            "ayahs": ayahs,
        }
    finally:
        conn.close()

def _arabicize_similar_reasons(reasons: List[str]) -> List[str]:
    """ترجمة أو تنظيف وسوم التشابه الإنجليزية لضمان واجهة عربية نقية."""
    mapping = {
        "Shared phrase": "عبارة مشتركة",
        "Description of Paradise": "وصف الجنة",
        "Description of Hellfire": "وصف النار",
        "Faith": "الإيمان",
        "Belief in the Unseen": "الإيمان بالغيب",
        "Covenant with Allah": "الميثاق مع الله",
        "Creation of the Heavens and Earth": "خلق السماوات والأرض",
        "Creation of Humans": "خلق الإنسان",
        "Day and Night": "الليل والنهار",
        "Death": "الموت والبعث",
        "Denial of Truth": "تكذيب الحق",
        "Angels": "الملائكة",
        "Adam": "قصة آدم عليه السلام",
        "Al-Khidr": "قصة الخضر وموسى",
        "Arrogance": "الاستكبار",
        "Consciousness of Allah": "التقوى",
        "Comforting the Prophet": "تسلية النبي ﷺ",
        "Celestial Signs": "الآيات الكونية",
        "Certainty of Faith": "اليقين",
    }
    out = []
    for r in reasons or []:
        if not isinstance(r, str):
            continue
        s = r.strip()
        if not s:
            continue
        if s in mapping:
            out.append(mapping[s])
        elif s.startswith("Root "):
            out.append("جذر لغوي مشترك")
        elif any("\u0600" <= ch <= "\u06FF" for ch in s):
            out.append(s)
    # إزالة التكرار مع الحفاظ على الترتيب
    return list(dict.fromkeys(out))

def get_ayah_ruku_and_phrases(surah: int, ayah: int) -> dict:
    """دالة مساعدة قابلة لإعادة الاستخدام لجلب الركوع ومتشابهات العبارات لآية محددة."""
    conn = _get_db_conn()
    try:
        ruku_info = None
        try:
            rk = conn.execute(
                """
                SELECT ruku_number, surah_ruku_number, start_ayah, end_ayah, verses_count
                FROM quran_rukus
                WHERE surah = ? AND ? BETWEEN start_ayah AND end_ayah
                LIMIT 1
                """,
                (surah, ayah),
            ).fetchone()
            if rk:
                ruku_info = {
                    "ruku_number": int(rk["ruku_number"]),
                    "surah_ruku_number": int(rk["surah_ruku_number"]),
                    "start_ayah": int(rk["start_ayah"]),
                    "end_ayah": int(rk["end_ayah"]),
                    "verses_count": int(rk["verses_count"]),
                    "is_ruku_end": int(rk["end_ayah"]) == int(ayah),
                }
        except sqlite3.OperationalError:
            ruku_info = None

        phrase_items = []
        try:
            p_rows = conn.execute(
                """
                SELECT p.phrase_id, p.phrase_text, p.word_count, p.occurrences_count, p.is_ending,
                       v.start_word, v.end_word
                FROM mutashabihat_phrase_verses v
                JOIN mutashabihat_phrases p ON p.phrase_id = v.phrase_id
                WHERE v.surah = ? AND v.ayah = ?
                ORDER BY p.word_count DESC, p.occurrences_count DESC
                LIMIT 12
                """,
                (surah, ayah),
            ).fetchall()
            for pr in p_rows:
                others = conn.execute(
                    """
                    SELECT ov.surah, s.name_arabic AS surah_name, ov.ayah, ov.page,
                           ov.start_word, ov.end_word, a.text_arabic
                    FROM mutashabihat_phrase_verses ov
                    JOIN surahs s ON s.id = ov.surah
                    JOIN ayahs_tajweed a ON a.surah = ov.surah AND a.ayah = ov.ayah
                    WHERE ov.phrase_id = ? AND NOT (ov.surah = ? AND ov.ayah = ?)
                    ORDER BY ov.surah ASC, ov.ayah ASC
                    LIMIT 20
                    """,
                    (pr["phrase_id"], surah, ayah),
                ).fetchall()
                if not others:
                    continue
                phrase_items.append({
                    "phrase_id": int(pr["phrase_id"]),
                    "phrase_text": pr["phrase_text"],
                    "word_count": int(pr["word_count"]),
                    "occurrences_count": int(pr["occurrences_count"]),
                    "is_ending": bool(pr["is_ending"]),
                    "start_word": int(pr["start_word"]),
                    "end_word": int(pr["end_word"]),
                    "other_verses": [
                        {
                            "surah": int(o["surah"]),
                            "surah_name": o["surah_name"],
                            "ayah": int(o["ayah"]),
                            "page": int(o["page"]),
                            "start_word": int(o["start_word"]),
                            "end_word": int(o["end_word"]),
                            "text": o["text_arabic"],
                        }
                        for o in others
                    ],
                })
        except sqlite3.OperationalError:
            phrase_items = []

        return {"ruku": ruku_info, "phrase_mutashabihat": phrase_items}
    finally:
        conn.close()

@router.get("/api/mushaf/mutashabihat/{surah}/{ayah}")
def get_ayah_mutashabihat(surah: int, ayah: int):
    """جلب المتشابهات القرآنية (عبارات + آيات) وبيانات الركوع لآية محددة مع أرقام صفحاتها للانتقال الفوري."""
    if surah < 1 or surah > 114 or ayah < 1:
        raise HTTPException(status_code=400, detail="رقم السورة أو الآية غير صالح")

    conn = _get_db_conn()
    try:
        src = conn.execute(
            """
            SELECT a.surah, s.name_arabic AS surah_name, a.ayah, a.page, a.text_arabic
            FROM ayahs_tajweed a
            JOIN surahs s ON s.id = a.surah
            WHERE a.surah = ? AND a.ayah = ?
            """,
            (surah, ayah),
        ).fetchone()
        if not src:
            raise HTTPException(status_code=404, detail="الآية غير موجودة")

        matches = conn.execute(
            """
            SELECT sm.target_surah, ts.name_arabic AS target_surah_name,
                   sm.target_ayah, ta.page AS target_page, ta.text_arabic AS target_text,
                   sm.reasons_json
            FROM similar_ayahs sm
            JOIN ayahs_tajweed ta ON ta.surah = sm.target_surah AND ta.ayah = sm.target_ayah
            JOIN surahs ts ON ts.id = sm.target_surah
            WHERE sm.surah = ? AND sm.ayah = ?
            ORDER BY sm.target_surah ASC, sm.target_ayah ASC
            """,
            (surah, ayah),
        ).fetchall()

        items = []
        for m in matches:
            try:
                reasons = _arabicize_similar_reasons(json.loads(m["reasons_json"]) if m["reasons_json"] else [])
            except Exception:
                reasons = []
            items.append({
                "surah": m["target_surah"],
                "surah_name": m["target_surah_name"],
                "ayah": m["target_ayah"],
                "page": m["target_page"],
                "text": m["target_text"],
                "reasons": reasons,
            })

        extra = get_ayah_ruku_and_phrases(surah, ayah)
        phrases = extra["phrase_mutashabihat"]

        return {
            "source": {
                "surah": src["surah"],
                "surah_name": src["surah_name"],
                "ayah": src["ayah"],
                "page": src["page"],
                "text": src["text_arabic"],
            },
            "ruku": extra["ruku"],
            "phrase_count": len(phrases),
            "phrase_mutashabihat": phrases,
            "count": len(items),
            "matches": items,
        }
    finally:
        conn.close()
