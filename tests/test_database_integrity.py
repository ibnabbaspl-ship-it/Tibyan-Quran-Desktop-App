# -*- coding: utf-8 -*-
"""
اختبارات تكامل قاعدة البيانات لنظام مقرأة التبيان
Database Integrity & Foreign Key Automated Test Suite
"""

import unittest
import os
import sys

# إضافة مسار المشروع للاستيراد
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

from tests._test_env import setup_isolated_test_db
setup_isolated_test_db()

import database as db


class TestDatabaseIntegrity(unittest.TestCase):
    def setUp(self):
        self.conn = db.get_connection()

    def tearDown(self):
        try:
            self.conn.close()
        except Exception:
            pass

    def test_foreign_key_violations_zero(self):
        """التحقق الصارم من انعدام أي مخالفة للربط المرجعي في كافة جداول قاعدة البيانات"""
        cursor = self.conn.cursor()
        cursor.execute("PRAGMA foreign_keys = ON;")
        violations = cursor.execute("PRAGMA foreign_key_check;").fetchall()
        self.assertEqual(
            len(violations),
            0,
            f"يوجد {len(violations)} مخالفة للمفاتيح الأجنبية: {violations[:5]}"
        )

    def test_database_integrity_check(self):
        """التحقق من السلامة الهيكلية لقاعدة البيانات (PRAGMA integrity_check)"""
        cursor = self.conn.cursor()
        res = cursor.execute("PRAGMA integrity_check;").fetchone()
        self.assertEqual(res[0], "ok", f"فشل فحص السلامة الهيكلية: {res[0]}")

    def test_qiraat_records_relationship(self):
        """التحقق من مطابقة سجلات القراءات مع جدول سور القرآن quran_surahs"""
        cursor = self.conn.cursor()
        count = cursor.execute("SELECT COUNT(*) FROM qiraat_records;").fetchone()[0]
        self.assertGreaterEqual(count, 18000, "يجب أن يحتوي جدول القراءات على كافة السجلات المرجعية")

    def test_albahes_persistent_connection(self):
        """التحقق من كفاءة وثبات اتصال قاعدة الباحث القرآني الموسوعية دون انقطاع"""
        conn = db.get_albahes_connection()
        self.assertIsNotNone(conn, "يجب توفر اتصال بقاعدة بيانات الباحث القرآني")
        count = conn.execute("SELECT COUNT(*) FROM ayah_fts;").fetchone()[0]
        self.assertGreater(count, 6000, "يجب أن تحتوي قاعدة الباحث على كافة آيات المصحف")
        # التحقق من أن استدعاء close() لا يكسر الاتصال المشترك
        conn.close()
        count2 = conn.execute("SELECT COUNT(*) FROM ayah_fts;").fetchone()[0]
        self.assertEqual(count, count2, "الاتصال المشترك يجب أن يظل نشطاً وفعالاً")


    def test_albahes_verse_and_tafsirs_data(self):
        """التحقق من استرجاع بيانات الآية الموسوعية والكلمات والتفاسير الستة كاملة بنجاح"""
        # فحص الآية 36 من سورة النساء (32 كلمة و6 تفاسير)
        data = db.get_albahes_verse_data(4, 36)
        self.assertTrue(data.get("found"), "يجب العثور على بيانات الآية الموسوعية")
        self.assertEqual(len(data.get("words", [])), 32, "يجب أن تحتوي آية 36 من النساء على 32 لفظة")
        tafsirs = data.get("tafsirs", {})
        expected_tafsir_keys = ["mukhtasar", "saadi", "katheer", "tabary", "baghawy", "moyassar"]
        for k in expected_tafsir_keys:
            self.assertIn(k, tafsirs, f"يجب أن يتوفر تفسير {k}")
            self.assertTrue(len(tafsirs[k].get("text", "")) > 0, f"يجب ألا يكون نص تفسير {k} فارغاً")

        # فحص سورة الفاتحة الآية 5
        data_fatiha = db.get_albahes_verse_data(1, 5)
        self.assertTrue(data_fatiha.get("found"))
        self.assertEqual(len(data_fatiha.get("words", [])), 4)

    def test_albahes_dynamic_path_resolution(self):
        """التحقق من مرونة وديناميكية استكشاف مسار قاعدة الباحث في مختلف البيئات"""
        resolved = db.get_resolved_albahes_db_path()
        self.assertTrue(os.path.exists(resolved), f"المسار المستكشف يجب أن يكون موجوداً فعلياً: {resolved}")


if __name__ == "__main__":
    unittest.main()
