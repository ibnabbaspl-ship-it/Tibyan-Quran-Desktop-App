# -*- coding: utf-8 -*-
"""
تهيئة بيئة اختبار معزولة تماماً عن قاعدة البيانات الإنتاجية (Test DB Isolation).
"""

import atexit
import os
import shutil
import sys
import tempfile

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

_TEST_TMP_DIR = None


def setup_isolated_test_db() -> str:
    """إنشاء نسخة مؤقتة معزولة من قاعدة البيانات للاختبارات قبل استيراد database/app."""
    global _TEST_TMP_DIR
    if os.environ.get("TIBYAN_TEST_DB_INITIALIZED") == "1" and os.environ.get("QURAN_DB_PATH"):
        return os.environ["QURAN_DB_PATH"]

    _TEST_TMP_DIR = tempfile.mkdtemp(prefix="tibyan_test_db_")
    prod_data_dir = os.path.join(PROJECT_DIR, "data")
    prod_db = os.path.join(prod_data_dir, "quran_tajweed.db")
    prod_albahes = os.path.join(prod_data_dir, "quran_albahes.db")

    test_db = os.path.join(_TEST_TMP_DIR, "quran_tajweed.db")
    if os.path.exists(prod_db):
        shutil.copy2(prod_db, test_db)

    os.environ["QURAN_DB_PATH"] = test_db
    if os.path.exists(prod_albahes):
        os.environ["ALBAHES_DB_PATH"] = prod_albahes
    os.environ["TIBYAN_TEST_DB_INITIALIZED"] = "1"

    def _cleanup():
        try:
            import database as db
            db.close_all_active_connections()
        except Exception:
            pass
        shutil.rmtree(_TEST_TMP_DIR, ignore_errors=True)

    atexit.register(_cleanup)
    return test_db
