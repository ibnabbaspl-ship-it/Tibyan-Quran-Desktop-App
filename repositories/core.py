# -*- coding: utf-8 -*-
import sqlite3
import threading
import os
import sys
import re
import json
import datetime
from typing import List, Dict, Any, Optional, Tuple, Union
from contextlib import contextmanager
from contextvars import ContextVar, Token
from tajweed_rules_data import TAJWEED_CATEGORIES
from absence_reasons_data import ABSENCE_CATEGORIES
current_sheikh_id: ContextVar[Optional[int]] = ContextVar("current_sheikh_id", default=None)

def set_current_sheikh_id(sheikh_id: Optional[int]) -> Token:
    return current_sheikh_id.set(sheikh_id)

def reset_current_sheikh_id(token: Token) -> None:
    try:
        current_sheikh_id.reset(token)
    except Exception:
        pass

def get_current_sheikh_id() -> Optional[int]:
    return current_sheikh_id.get()
DEFAULT_IJAZAH_TYPE_TEMPLATES = [
    "إجازة برواية حفص عن عاصم من طريق الشاطبية غيباً بالسند المتصل",
    "إجازة برواية شعبة عن عاصم من طريق الشاطبية غيباً بالسند المتصل",
    "إجازة بقراءة عاصم الكوفي بروايتيه (شعبة وحفص) من طريق الشاطبية",
    "إجازة برواية ورش عن نافع من طريق الأزرق بالسند المتصل",
    "إجازة برواية ورش عن نافع من طريق الأصبهاني بالسند المتصل",
    "إجازة برواية قالون عن نافع من طريق الشاطبية بالسند المتصل",
    "إجازة بقراءة الإمام نافع المدني بروايتيه (قالون وورش)",
    "إجازة برواية الدوري عن أبي عمرو البصري بالسند المتصل",
    "إجازة برواية السوسي عن أبي عمرو البصري بالسند المتصل",
    "إجازة بقراءة الإمام ابن كثير المكي بروايتيه (البزي وقنبل)",
    "إجازة بقراءة الإمام ابن عامر الشامي بروايتيه (هشام وابن ذكوان)",
    "إجازة بقراءة الإمام حمزة الكوفي بروايتيه (خلف وخلاد)",
    "إجازة بقراءة الإمام الكسائي الكوفي بروايتيه (أبي الحارث والدوري)",
    "إجازة بقراءة الإمام أبي جعفر المدني بروايتيه (ابن وردان وابن جماز)",
    "إجازة بقراءة الإمام يعقوب الحضرمي بروايتيه (رويس وروح)",
    "إجازة بقراءة الإمام خلف العاشر بروايتيه (إسحاق وإدريس)",
    "إجازة بالقراءات السبع من طريق الشاطبية (حرز الأماني)",
    "إجازة بالقراءات الثلاث المتممة للعشر من طريق الدرة المضية",
    "إجازة بالقراءات العشر الصغرى من طريقي الشاطبية والدرة",
    "إجازة بالقراءات العشر الكبرى من طريق طيبة النشر",
    "إجازة في متن تحفة الأطفال للجمزوري في علم التجويد",
    "إجازة في متن المقدمة الجزرية لابن الجزري في التجويد",
    "إجازة في متن الشاطبية (حرز الأماني ووجه التهاني) في القراءات"
]
DEFAULT_IJAZAH_CONDITIONS_TEMPLATES = [
    "أُجيز بقراءة وإقراء القرآن الكريم بعد عرضه كاملاً غيباً عن ظهر قلب برواية حفص عن عاصم بالسند المتصل إلى رسول الله ﷺ، وأذنتُ له أن يقرئ من شاء متى شاء بشرطه المعتبر عند أهل الأثر.",
    "أُجيز بقراءة القرآن الكريم كاملاً غيباً مع ضبط مخارج الحروف وصفاتها وأحكام التجويد وإتقان المتون المعتمدة.",
    "أُجيز بعد ختم القرآن الكريم كاملاً نظراً من المصحف الشريف وضبط أحكام التجويد نظرياً وتطبيقياً.",
    "أُجيز بقراءة وإقراء القراءات السبع بعد الختم بها جمعاً وإفراداً من طريق الشاطبية مع استحضار أوجه الخلاف والشواهد.",
    "أُجيز بالقراءات العشر الصغرى من طريقي الشاطبية والدرة بعد العرض التام والضبط والإتقان لجميع الأصول والفرش.",
    "أُجيز بعد حفظ وإتقان متن المنظومة الجزرية في التجويد وعرضها كاملة غيباً مع شرح غريبها وتطبيق أحكامها.",
    "أُجيز بعد حفظ وضبط منظومة تحفة الأطفال في تجويد كلمات القرآن الكريم غيباً مع التطبيق العملي الكامل.",
    "أُوصيه ونفسي بتقوى الله تعالى في السر والعلن، وتعاهد القرآن الكريم تلاوة وتدبراً وعملاً، وألا ينساني ومشايخي ووالديّ من صالح دعائه المبارك."
]
DEFAULT_QUICK_CHIPS = [
    {"name": "الإخفاء الحقيقي", "text": "الإخفاء الحقيقي (15 حرفاً)"},
    {"name": "الإدغام بغنة", "text": "الإدغام بغنة (يَنْمُو)"},
    {"name": "الإظهار الحلقي", "text": "الإظهار الحلقي"},
    {"name": "الإقلاب", "text": "الإقلاب (عند الباء)"},
    {"name": "قلقلة صغرى", "text": "قلقلة صغرى"},
    {"name": "قلقلة وسطى", "text": "قلقلة وسطى"},
    {"name": "المد المتصل", "text": "المد المتصل (واجب 4-5 حركات)"},
    {"name": "المد المنفصل", "text": "المد المنفصل (جائز 4-5 حركات)"},
    {"name": "تفخيم الراء", "text": "تفخيم: الراء المفتوحة أو المضمومة"},
    {"name": "غنة النون المشددة", "text": "غنة النون المشددة (حركتان)"},
]
CANONICAL_QIRAAT_REFERENCE = [
    {
        "qari": "نافع المدني",
        "ruwat": [
            {
                "rawi": "قالون",
                "turuq": ["طريق الشاطبية (أبي نشيط)", "طريق طيبة النشر"],
                "default_path": "رواية قالون عن نافع من طريق الشاطبية"
            },
            {
                "rawi": "ورش",
                "turuq": ["طريق الأزرق", "طريق الأصبهاني", "طريق الشاطبية"],
                "default_path": "رواية ورش عن نافع من طريق الأزرق"
            }
        ]
    },
    {
        "qari": "ابن كثير المكي",
        "ruwat": [
            {
                "rawi": "البزي",
                "turuq": ["طريق الشاطبية (أبي ربيعة)", "طريق طيبة النشر"],
                "default_path": "رواية البزي عن ابن كثير من طريق الشاطبية"
            },
            {
                "rawi": "قنبل",
                "turuq": ["طريق الشاطبية (ابن مجاهد)", "طريق طيبة النشر"],
                "default_path": "رواية قنبل عن ابن كثير من طريق الشاطبية"
            }
        ]
    },
    {
        "qari": "أبو عمرو البصري",
        "ruwat": [
            {
                "rawi": "الدوري عن أبي عمرو",
                "turuq": ["طريق الشاطبية (أبي الزعراء)", "طريق طيبة النشر"],
                "default_path": "رواية الدوري عن أبي عمرو البصري من طريق الشاطبية"
            },
            {
                "rawi": "السوسي",
                "turuq": ["طريق الشاطبية (ابن جرير)", "طريق طيبة النشر"],
                "default_path": "رواية السوسي عن أبي عمرو البصري من طريق الشاطبية"
            }
        ]
    },
    {
        "qari": "ابن عامر الشامي",
        "ruwat": [
            {
                "rawi": "هشام",
                "turuq": ["طريق الشاطبية (الحلواني)", "طريق طيبة النشر"],
                "default_path": "رواية هشام عن ابن عامر من طريق الشاطبية"
            },
            {
                "rawi": "ابن ذكوان",
                "turuq": ["طريق الشاطبية (الأخفش)", "طريق طيبة النشر"],
                "default_path": "رواية ابن ذكوان عن ابن عامر من طريق الشاطبية"
            }
        ]
    },
    {
        "qari": "عاصم الكوفي",
        "ruwat": [
            {
                "rawi": "حفص",
                "turuq": ["طريق الشاطبية", "طريق طيبة النشر (الفيل)", "طريق طيبة النشر (زرعان)"],
                "default_path": "رواية حفص عن عاصم من طريق الشاطبية"
            },
            {
                "rawi": "شعبة",
                "turuq": ["طريق الشاطبية (يحيى العليمي)", "طريق طيبة النشر"],
                "default_path": "رواية شعبة عن عاصم من طريق الشاطبية"
            }
        ]
    },
    {
        "qari": "حمزة الكوفي",
        "ruwat": [
            {
                "rawi": "خلف عن حمزة",
                "turuq": ["طريق الشاطبية (إدريس)", "طريق طيبة النشر"],
                "default_path": "رواية خلف عن حمزة من طريق الشاطبية"
            },
            {
                "rawi": "خلاد",
                "turuq": ["طريق الشاطبية (ابن شاذان)", "طريق طيبة النشر"],
                "default_path": "رواية خلاد عن حمزة من طريق الشاطبية"
            }
        ]
    },
    {
        "qari": "الكسائي الكوفي",
        "ruwat": [
            {
                "rawi": "أبو الحارث",
                "turuq": ["طريق الشاطبية (محمد بن يحيى)", "طريق طيبة النشر"],
                "default_path": "رواية أبي الحارث عن الكسائي من طريق الشاطبية"
            },
            {
                "rawi": "الدوري عن الكسائي",
                "turuq": ["طريق الشاطبية (جعفر بن محمد)", "طريق طيبة النشر"],
                "default_path": "رواية الدوري عن الكسائي من طريق الشاطبية"
            }
        ]
    },
    {
        "qari": "أبو جعفر المدني",
        "ruwat": [
            {
                "rawi": "ابن وردان",
                "turuq": ["طريق الدرة (الفضل بن شاذان)", "طريق طيبة النشر"],
                "default_path": "رواية ابن وردان عن أبي جعفر من طريق الدرة"
            },
            {
                "rawi": "ابن جماز",
                "turuq": ["طريق الدرة (الهاشمي)", "طريق طيبة النشر"],
                "default_path": "رواية ابن جماز عن أبي جعفر من طريق الدرة"
            }
        ]
    },
    {
        "qari": "يعقوب الحضرمي",
        "ruwat": [
            {
                "rawi": "رويس",
                "turuq": ["طريق الدرة (النخاس)", "طريق طيبة النشر"],
                "default_path": "رواية رويس عن يعقوب من طريق الدرة"
            },
            {
                "rawi": "روح",
                "turuq": ["طريق الدرة (ابن وهب)", "طريق طيبة النشر"],
                "default_path": "رواية روح عن يعقوب من طريق الدرة"
            }
        ]
    },
    {
        "qari": "خلف العاشر",
        "ruwat": [
            {
                "rawi": "إسحاق الوراق",
                "turuq": ["طريق الدرة", "طريق طيبة النشر"],
                "default_path": "رواية إسحاق عن خلف العاشر من طريق الدرة"
            },
            {
                "rawi": "إدريس الحداد",
                "turuq": ["طريق الدرة", "طريق طيبة النشر"],
                "default_path": "رواية إدريس عن خلف العاشر من طريق الدرة"
            }
        ]
    }
]
RUB_START_PAGES = [
    1, 5, 7, 9, 11, 14, 17, 19, 22, 24, 27, 29, 32, 34, 37, 39,
    42, 44, 46, 49, 51, 54, 56, 59, 62, 64, 67, 69, 72, 74, 77, 79,
    82, 84, 87, 89, 92, 94, 97, 100, 102, 104, 106, 109, 112, 114, 117, 119,
    121, 124, 126, 129, 132, 134, 137, 140, 142, 144, 146, 148, 151, 154, 156, 158,
    162, 164, 167, 170, 173, 175, 177, 179, 182, 184, 187, 189, 192, 194, 196, 199,
    201, 204, 206, 209, 212, 214, 217, 219, 222, 224, 226, 228, 231, 233, 236, 238,
    242, 244, 247, 249, 252, 254, 256, 259, 262, 264, 267, 270, 272, 275, 277, 280,
    282, 284, 287, 289, 292, 295, 297, 299, 302, 304, 306, 309, 312, 315, 317, 319,
    322, 324, 326, 329, 332, 334, 336, 339, 342, 344, 347, 350, 352, 354, 356, 359,
    362, 364, 367, 369, 371, 374, 377, 379, 382, 384, 386, 389, 392, 394, 396, 399,
    402, 404, 407, 410, 413, 415, 418, 420, 422, 425, 426, 429, 431, 433, 436, 439,
    442, 444, 446, 449, 451, 454, 456, 459, 462, 464, 467, 469, 472, 474, 477, 479,
    482, 484, 486, 488, 491, 493, 496, 499, 502, 505, 507, 510, 513, 515, 517, 519,
    522, 524, 526, 529, 531, 534, 536, 539, 542, 544, 547, 550, 553, 554, 558, 560,
    562, 564, 566, 569, 572, 575, 577, 579, 582, 585, 587, 589, 591, 594, 596, 599
]

def _resolve_persistent_root_dir() -> str:
    """تحديد مسار البيانات الدائمة وحماية قواعد بيانات النسخ السابقة عند التشغيل كملف تنفيذي مستقل"""
    if getattr(sys, "frozen", False):
        exe_dir = os.path.dirname(os.path.abspath(sys.executable))
        if os.path.exists(os.path.join(exe_dir, "data", "quran_tajweed.db")):
            return exe_dir
        try:
            test_dir = os.path.join(exe_dir, "data")
            os.makedirs(test_dir, exist_ok=True)
            probe = os.path.join(test_dir, ".write_probe")
            with open(probe, "w", encoding="utf-8") as fh:
                fh.write("ok")
            os.remove(probe)
            return exe_dir
        except Exception:
            local_root = os.path.join(
                os.environ.get("LOCALAPPDATA", os.path.expanduser("~")),
                "TibyanQuranDesktopApp",
            )
            os.makedirs(local_root, exist_ok=True)
            return local_root
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_ROOT_DIR = _resolve_persistent_root_dir()
DB_DIR = os.path.join(PROJECT_ROOT_DIR, "data")
os.makedirs(DB_DIR, exist_ok=True)
DB_PATH = os.environ.get("QURAN_DB_PATH", os.path.join(DB_DIR, "quran_tajweed.db"))

def get_resolved_albahes_db_path() -> str:
    """
    استكشاف ديناميكي مرن لمسار قاعدة بيانات الباحث الموسوعية quran_albahes.db
    يدعم بيئات التشغيل المختلفة: سطح المكتب (Desktop)، تابلت وأندرويد (Chaquopy)، وبيئات الحاويات والسيرفر
    """
    # 1. متغير البيئة الصريح إن وُجد
    env_path = os.environ.get("ALBAHES_DB_PATH")
    if env_path and os.path.exists(env_path):
        return env_path

    # 2. المجلد الشقيق لقاعدة بيانات المصحف الرئيسية (المسار الفعلي في التابلت والأندرويد filesDir/data/)
    main_db = os.environ.get("QURAN_DB_PATH", DB_PATH)
    if main_db:
        sibling_path = os.path.join(os.path.dirname(os.path.abspath(main_db)), "quran_albahes.db")
        if os.path.exists(sibling_path):
            return sibling_path

    # 3. المجلد المحلي الافتراضي data/
    local_data_path = os.path.join(DB_DIR, "quran_albahes.db")
    if os.path.exists(local_data_path):
        return local_data_path

    # 4. المجلد المباشر بجوار جذر المشروع
    adjacent_path = os.path.join(PROJECT_ROOT_DIR, "quran_albahes.db")
    if os.path.exists(adjacent_path):
        return adjacent_path

    # 5. المسار المحلي الدائم للمستخدم على ويندوز (عند التثبيت في Program Files المحمي)
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        user_local_albahes = os.path.join(local_app_data, "TibyanQuranDesktopApp", "data", "quran_albahes.db")
        if os.path.exists(user_local_albahes):
            return user_local_albahes
    return os.path.join(os.path.dirname(os.path.abspath(main_db)), "quran_albahes.db") if main_db else local_data_path
ALBAHES_DB_PATH = get_resolved_albahes_db_path()

def get_resolved_reference_db_path() -> str:
    """استكشاف ديناميكي مرن لمسار القاعدة المرجعية القرآنية quran_reference.db"""
    env_path = os.environ.get("REFERENCE_DB_PATH")
    if env_path and os.path.exists(env_path):
        return env_path
    main_db = os.environ.get("QURAN_DB_PATH", DB_PATH)
    if main_db:
        sibling_path = os.path.join(os.path.dirname(os.path.abspath(main_db)), "quran_reference.db")
        if os.path.exists(sibling_path):
            return sibling_path
    local_data_path = os.path.join(DB_DIR, "quran_reference.db")
    if os.path.exists(local_data_path):
        return local_data_path
    adjacent_path = os.path.join(PROJECT_ROOT_DIR, "quran_reference.db")
    if os.path.exists(adjacent_path):
        return adjacent_path
    return os.path.join(os.path.dirname(os.path.abspath(main_db)), "quran_reference.db") if main_db else local_data_path
REFERENCE_DB_PATH = get_resolved_reference_db_path()
BACKUP_ROOT_DIR = os.path.join(PROJECT_ROOT_DIR, "backups")
AUTO_BACKUP_DIR = os.path.join(BACKUP_ROOT_DIR, "auto_backups")

def create_automatic_startup_backup(max_backups: int = 10) -> Optional[str]:
    """
    أخذ نسخة احتياطية صامتة وتلقائية متسقة لقاعدة البيانات عند بدء التشغيل
    باستخدام واجهة النسخ الرسمية لـ SQLite، وحفظها في backups/auto_backups/
    مع تدوير النسخ القديمة والاحتفاظ بآخر max_backups نسخة فقط لحفظ مساحة القرص.
    """
    active_db_path = os.environ.get("QURAN_DB_PATH", DB_PATH)
    if not active_db_path or not os.path.exists(active_db_path):
        return None
    try:
        os.makedirs(AUTO_BACKUP_DIR, exist_ok=True)
        now_str = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_filename = f"quran_tajweed_auto_{now_str}.db"
        backup_path = os.path.join(AUTO_BACKUP_DIR, backup_filename)
        src_conn = sqlite3.connect(active_db_path, timeout=10.0)
        dst_conn = sqlite3.connect(backup_path)
        try:
            src_conn.backup(dst_conn)
        finally:
            dst_conn.close()
            src_conn.close()

        # تدوير وتنظيف النسخ القديمة
        try:
            existing = [
                os.path.join(AUTO_BACKUP_DIR, f) for f in os.listdir(AUTO_BACKUP_DIR)
                if f.startswith("quran_tajweed_auto_") and f.endswith(".db")
            ]
            existing.sort(key=os.path.getmtime)
            while len(existing) > max_backups:
                oldest = existing.pop(0)
                try:
                    os.remove(oldest)
                except OSError:
                    pass
        except Exception:
            pass
        return backup_path
    except Exception as e:
        print(f"[تحذير] تعذر أخذ نسخة احتياطية تلقائية عند الإقلاع: {e}")
        return None

def get_available_backups_metadata() -> List[Dict[str, Any]]:
    """
    استرجاع قائمة النسخ الاحتياطية المتاحة مرتبة من الأحدث إلى الأقدم
    مع استخراج تاريخ ووقت كل نسخة، وحجمها، وعدد الطلاب والمقرئين والجلسات بداخلها.
    """
    if not os.path.exists(AUTO_BACKUP_DIR):
        return []
    backups = []
    files = [f for f in os.listdir(AUTO_BACKUP_DIR) if f.endswith('.db')]
    for f in files:
        full_path = os.path.join(AUTO_BACKUP_DIR, f)
        if not os.path.isfile(full_path):
            continue
        try:
            stat = os.stat(full_path)
            mtime = stat.st_mtime
            size_mb = round(stat.st_size / (1024 * 1024), 2)
            dt = datetime.datetime.fromtimestamp(mtime)
            dt_str = dt.strftime("%Y-%m-%d %H:%M:%S")
            summary = {"students": 0, "sheikhs": 0, "sessions": 0}
            try:
                conn = sqlite3.connect(full_path, timeout=2.0)
                cur = conn.cursor()
                try:
                    cur.execute("SELECT COUNT(*) FROM students")
                    summary["students"] = cur.fetchone()[0]
                except Exception: pass
                try:
                    cur.execute("SELECT COUNT(*) FROM sheikhs")
                    summary["sheikhs"] = cur.fetchone()[0]
                except Exception: pass
                try:
                    cur.execute("SELECT COUNT(*) FROM sessions")
                    summary["sessions"] = cur.fetchone()[0]
                except Exception: pass
                conn.close()
            except Exception:
                pass
            backups.append({
                "filename": f,
                "datetime_str": dt_str,
                "timestamp": mtime,
                "size_mb": size_mb,
                "summary": summary,
                "is_pre_restore": f.startswith("quran_tajweed_pre_restore_")
            })
        except Exception:
            pass
    backups.sort(key=lambda x: x["timestamp"], reverse=True)
    if backups:
        backups[0]["is_recommended"] = True
    return backups

def restore_database_from_backup(filename: str) -> Dict[str, Any]:
    """
    استعادة قاعدة البيانات من نسخة احتياطية محددة.
    يأخذ أولاً وبشكل إجباري نسخة أمان وقائية للحالة الحالية قبل البدء.
    مع تحرير وتقليص سجلات الـ WAL وحذف ملفات الصحف القديمة لمنع أي تلف للبيانات.
    """
    safe_filename = os.path.basename(filename)
    target_backup_path = os.path.join(AUTO_BACKUP_DIR, safe_filename)
    if not os.path.exists(target_backup_path):
        raise FileNotFoundError(f"ملف النسخة الاحتياطية غير موجود: {safe_filename}")
    now_str = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    pre_restore_filename = f"quran_tajweed_pre_restore_{now_str}.db"
    pre_restore_path = os.path.join(AUTO_BACKUP_DIR, pre_restore_filename)

    # 1. إفراغ سجلات WAL الحالية وحفظ نسخة أمان قبل الاسترجاع
    if os.path.exists(DB_PATH):
        try:
            c_chk = sqlite3.connect(DB_PATH, timeout=10.0)
            c_chk.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            c_chk.close()
        except Exception:
            pass
        try:
            src_cur = sqlite3.connect(DB_PATH, timeout=10.0)
            dst_cur = sqlite3.connect(pre_restore_path)
            src_cur.backup(dst_cur)
            dst_cur.close()
            src_cur.close()
        except Exception as e:
            print(f"[تحذير] تعذر حفظ نسخة ما قبل الاسترجاع عبر backup API: {e}")
            import shutil
            shutil.copy2(DB_PATH, pre_restore_path)

        # تدوير نسخ ما قبل الاسترجاع والاحتفاظ بآخر 5 نسخ فقط لحفظ مساحة القرص
        try:
            pre_existing = [
                os.path.join(AUTO_BACKUP_DIR, f) for f in os.listdir(AUTO_BACKUP_DIR)
                if f.startswith("quran_tajweed_pre_restore_") and f.endswith(".db")
            ]
            pre_existing.sort(key=os.path.getmtime)
            while len(pre_existing) > 5:
                oldest_pre = pre_existing.pop(0)
                try:
                    os.remove(oldest_pre)
                except OSError:
                    pass
        except Exception:
            pass

    # 0. التحقق المسبق من سلامة ملف النسخة الاحتياطية قبل المساس بالقاعدة الحية
    try:
        chk_src = sqlite3.connect(f"file:{target_backup_path}?mode=ro", uri=True, timeout=10.0)
        try:
            ic_src = chk_src.execute("PRAGMA integrity_check;").fetchone()[0]
            if ic_src != "ok":
                raise ValueError(f"ملف النسخة الاحتياطية تالف (integrity_check={ic_src})")
        finally:
            chk_src.close()
    except Exception as e:
        raise ValueError(f"تعذر التحقق من سلامة النسخة الاحتياطية: {e}")

    # 2. إغلاق كافة الاتصالات النشطة وإعادة تهيئة حالة WAL للمسار
    close_all_active_connections()
    with _connections_lock:
        _wal_initialized_paths.discard(DB_PATH)

    # 3. إزالة ملفات WAL القديمة إن وجدت لمنع تداخل الصفحات مع القاعدة المستعادة
    for ext in ["-wal", "-shm", "-journal"]:
        p = DB_PATH + ext
        if os.path.exists(p):
            try:
                os.remove(p)
            except Exception:
                pass

    # 4. استعادة قاعدة البيانات عبر واجهة النسخ الرسمية لـ SQLite
    src_b = sqlite3.connect(target_backup_path, timeout=10.0)
    dst_b = sqlite3.connect(DB_PATH)
    src_b.backup(dst_b)
    dst_b.close()
    src_b.close()

    # 5. ترقية النسخة المستعادة تلقائياً (بما في ذلك النسخ القديمة بحجم 30 MB ما قبل v005) وضبط الوضع المتسق
    try:
        c_post = sqlite3.connect(DB_PATH, timeout=15.0)
        try:
            c_post.execute("PRAGMA journal_mode=WAL;")
            c_post.execute("PRAGMA synchronous=NORMAL;")
            c_post.execute("PRAGMA foreign_keys=ON;")
            from repositories.schema_reconciler import reconcile_schema
            from repositories.migrations import run_migrations, safe_vacuum_and_checkpoint
            reconcile_schema(c_post, create_backup=False)
            run_migrations(c_post)
            safe_vacuum_and_checkpoint(c_post, force=False, min_freelist_bytes=131072)
            c_post.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            c_post.execute("PRAGMA optimize;")
        finally:
            c_post.close()
    except Exception as e:
        print(f"[تحذير] خطأ غير قاتل أثناء ترقية القاعدة بعد الاستعادة: {e}")
    return {
        "success": True,
        "restored_from": safe_filename,
        "pre_restore_backup": pre_restore_filename
    }
_active_connections = set()
_connections_lock = threading.Lock()
_wal_initialized_paths = set()
_ref_thread_local = threading.local()
_ref_all_connections = set()
_ref_lock = threading.Lock()

class _ReadOnlyProxyConnection:
    """غلاف اتصال خفيف للقراءة فقط يمنع إغلاقه الفردي لإعادة استخدامه بكفاءة داخل الخيط نفسه"""
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn
    def close(self):
        pass
    def __getattr__(self, name):
        return getattr(self._conn, name)

def close_reference_connections():
    """إغلاق كافة اتصالات القاعدة المرجعية quran_reference.db عند الإغلاق التام للنظام"""
    with _ref_lock:
        conns = list(_ref_all_connections)
        _ref_all_connections.clear()
    for c in conns:
        try:
            c.close()
        except Exception:
            pass
    if hasattr(_ref_thread_local, "conn"):
        _ref_thread_local.conn = None
    if hasattr(_ref_thread_local, "path"):
        _ref_thread_local.path = None

def get_reference_connection() -> sqlite3.Connection:
    """
    الحصول على اتصال للقراءة فقط (Read-Only) للقاعدة المرجعية quran_reference.db
    معزولاً بالخيط (threading.local) لتفادي تعارض المؤشرات في FastAPI.
    عند عدم توفر quran_reference.db (مثلاً في بيئة اختبارية معزولة)، يتم الرجوع لـ get_connection().
    """
    resolved = get_resolved_reference_db_path()
    if not os.path.exists(resolved):
        return get_connection()
    cur_conn = getattr(_ref_thread_local, "conn", None)
    cur_path = getattr(_ref_thread_local, "path", None)
    if cur_conn is not None and cur_path == resolved:
        try:
            cur_conn.execute("SELECT 1;")
            return _ReadOnlyProxyConnection(cur_conn)
        except Exception:
            _ref_thread_local.conn = None
    conn = sqlite3.connect(f"file:{resolved}?mode=ro", uri=True, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA query_only = ON;")
    conn.execute("PRAGMA cache_size = -16000;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    with _ref_lock:
        _ref_all_connections.add(conn)
    _ref_thread_local.conn = conn
    _ref_thread_local.path = resolved
    return _ReadOnlyProxyConnection(conn)

class TrackedConnection(sqlite3.Connection):
    """اتصال مخصص يتعقب نفسه لضمان تحرير كافة أقفال ويندوز ومنع تسريب الموارد"""
    def close(self):
        with _connections_lock:
            _active_connections.discard(self)
        super().close()

def close_all_active_connections():
    """إغلاق جبري لكافة الاتصالات المفتوحة وتحرير أقفال ملفات ويندوز"""
    global _active_connections
    with _connections_lock:
        conns = list(_active_connections)
        _active_connections.clear()
    for c in conns:
        try:
            c.close()
        except Exception:
            pass

def get_connection() -> sqlite3.Connection:
    """الحصول على اتصال بقاعدة البيانات مع تفعيل المفاتيح الأجنبية وقواميس الصفوف ووضع WAL التزامني لمنع الإقفال"""
    os.makedirs(DB_DIR, exist_ok=True)
    db_path = os.environ.get("QURAN_DB_PATH", DB_PATH)
    conn = sqlite3.connect(db_path, timeout=60.0, factory=TrackedConnection)
    with _connections_lock:
        if db_path not in _wal_initialized_paths:
            conn.execute("PRAGMA journal_mode = WAL;")
            conn.execute("PRAGMA synchronous = NORMAL;")
            _wal_initialized_paths.add(db_path)
        _active_connections.add(conn)
    conn.execute("PRAGMA busy_timeout = 60000;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    conn.row_factory = sqlite3.Row
    return conn

def get_db():
    """مدير سياق آمن يضمن إغلاق الاتصال وتحرير الموارد تحت أي ظرف"""
    conn = get_connection()
    try:
        yield conn
    finally:
        try:
            conn.close()
        except Exception:
            pass

def checkpoint_and_close_all_databases() -> Dict[str, Any]:
    """
    تحرير كامل لكافة ملفات وقواعد بيانات ويندوز عبر إغلاق جميع اتصالات القراءة فقط
    وتقليص سجلات WAL لقاعدة النشاط اليومي القابلة للكتابة فقط (PRAGMA wal_checkpoint(TRUNCATE)).
    """
    close_all_active_connections()
    close_reference_connections()
    try:
        from repositories.quran_albahes_repo import close_albahes_connection
        close_albahes_connection()
    except Exception:
        pass
    try:
        from routers.mushaf import close_mushaf_connections
        close_mushaf_connections()
    except Exception:
        pass
    results = {}
    active_rw_path = os.environ.get("QURAN_DB_PATH", DB_PATH)
    if active_rw_path and os.path.exists(active_rw_path):
        try:
            c = sqlite3.connect(active_rw_path, timeout=5.0)
            c.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            c.execute("PRAGMA optimize;")
            c.close()
            results[os.path.basename(active_rw_path)] = "checkpointed_and_released"
        except Exception as e:
            results[os.path.basename(active_rw_path)] = f"error: {str(e)}"
    return results
