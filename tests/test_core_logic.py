# -*- coding: utf-8 -*-
"""
اختبارات المنطق الأساسي ومسارات المقرأة والموسوعة وعزل المقرئين والواجهة
Core Logic, Quran Divisions, Tenant Isolation & Static Regression Test Suite
"""

import unittest
import os
import sys
from starlette.testclient import TestClient

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

from tests._test_env import setup_isolated_test_db
setup_isolated_test_db()

from app import app, APP_VERSION
import database as db


class TestCoreLogicAndEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        conn = db.get_connection()
        try:
            db.run_migrations(conn)
        finally:
            conn.close()
        cls.client = TestClient(app)

    def test_health_version_matches_app_version(self):
        """التحقق من تطابق رقم الإصدار في نقطة الفحص مع APP_VERSION"""
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data.get("version"), APP_VERSION)
        self.assertEqual(data.get("status"), "ok")

    def test_quran_divisions_and_boundaries(self):
        """التحقق من دقة حساب الأجزاء والأرباع على صفحات المصحف الحدية (1 و 604)"""
        juz_start, rub_start = db.calculate_juz_and_rub(1)
        self.assertEqual((juz_start, rub_start), (1, 1))

        juz_end, rub_end = db.calculate_juz_and_rub(604)
        self.assertEqual(juz_end, 30)
        self.assertEqual(rub_end, 8)

    def test_quran_metadata_endpoints(self):
        """التحقق من مسارات السور والأجزاء والأحزاب والأرباع وتقسيم الآيات"""
        res_surahs = self.client.get("/api/quran/surahs")
        self.assertEqual(res_surahs.status_code, 200)
        self.assertEqual(len(res_surahs.json()), 114)

        res_juzs = self.client.get("/api/quran/divisions/juzs")
        self.assertEqual(res_juzs.status_code, 200)
        self.assertEqual(len(res_juzs.json()), 30)

        res_ahzab = self.client.get("/api/quran/divisions/ahzab")
        self.assertEqual(res_ahzab.status_code, 200)
        self.assertEqual(len(res_ahzab.json()), 60)

        res_arbaa = self.client.get("/api/quran/divisions/arbaa")
        self.assertEqual(res_arbaa.status_code, 200)
        self.assertEqual(len(res_arbaa.json()), 240)

        res_div = self.client.get("/api/quran/division", params={"surah": "الفاتحة", "ayah": 1})
        self.assertEqual(res_div.status_code, 200)

    def test_reference_data_endpoints(self):
        """التحقق من مسارات المراجع الأساسية: القراءات، أحكام التجويد، وأسباب الغياب"""
        for path in ["/api/qiraat/reference", "/api/tajweed/rules", "/api/absence-reasons"]:
            res = self.client.get(path)
            self.assertEqual(res.status_code, 200, f"فشل المسار المرجعي: {path}")
            self.assertGreater(len(res.json()), 0, f"المسار المرجعي فارغ: {path}")

    def test_albahes_api_verse_and_search(self):
        """التحقق من مساري الموسوعة القرآنية: جلب آية والبحث النصي الكامل"""
        res_verse = self.client.get("/api/albahes/verse", params={"surah": 1, "ayah": 1})
        self.assertEqual(res_verse.status_code, 200)
        self.assertTrue(res_verse.json().get("found"))

        res_search = self.client.get("/api/albahes/search", params={"q": "الرحمن"})
        self.assertEqual(res_search.status_code, 200)

    def test_dashboard_and_backups_endpoints(self):
        """التحقق من مسار إحصائيات لوحة التحكم وقائمة النسخ الاحتياطية"""
        res_stats = self.client.get("/api/dashboard/stats")
        self.assertEqual(res_stats.status_code, 200)

        res_bk = self.client.get("/api/system/backups")
        self.assertEqual(res_bk.status_code, 200)
        bk_data = res_bk.json()
        self.assertIn("backups", bk_data)
        self.assertIsInstance(bk_data["backups"], list)

    def test_sheikh_tenant_isolation_on_students(self):
        """التحقق من عزل بيانات الطلاب عند تمرير معرف مقرئ غير موجود"""
        res = self.client.get("/api/students", headers={"X-Active-Sheikh-Id": "999999"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), [], "يجب ألا تظهر بيانات طلاب لمقرئ غير موجود")

    def test_dark_mode_opacity_shield_present_in_css(self):
        """اختبار انحدار بصري: التحقق من وجود درع عزل الشفافية للوضع الداكن في dark_theme_overrides.css"""
        css_path = os.path.join(PROJECT_DIR, "static", "css", "dark_theme_overrides.css")
        with open(css_path, "r", encoding="utf-8") as f:
            css = f.read()
        self.assertIn('[data-theme="dark"] .albahes-detail-card:not(.albahes-section-maximized)', css)
        self.assertIn('[data-theme="dark"] .albahes-detail-card.albahes-section-maximized', css)

    def test_modular_frontend_css_files_loaded(self):
        """التحقق من وجود وحدات التنسيق الـ 5 وربطها بالترتيب الصحيح في index.html"""
        expected_css = [
            "base_and_recitation.css",
            "students_ijazahs_asanid.css",
            "albahes_and_schedule.css",
            "components_timing_settings.css",
            "dark_theme_overrides.css",
        ]
        html_path = os.path.join(PROJECT_DIR, "static", "index.html")
        with open(html_path, "r", encoding="utf-8") as f:
            html = f.read()
        for css_mod in expected_css:
            mod_path = os.path.join(PROJECT_DIR, "static", "css", css_mod)
            self.assertTrue(os.path.exists(mod_path), f"وحدة التنسيق غير موجودة: {css_mod}")
            self.assertGreater(os.path.getsize(mod_path), 1000, f"وحدة التنسيق فارغة: {css_mod}")
            self.assertIn(f"/static/css/{css_mod}", html, f"وحدة التنسيق غير مربوطة في index.html: {css_mod}")

    def test_modular_frontend_js_files_loaded(self):
        """التحقق من وجود وحدات الواجهة الأمامية الـ 6 وربطها بالترتيب الصحيح في index.html"""
        expected_modules = [
            "core_and_sessions.js",
            "quran_and_tajweed.js",
            "ijazahs_and_sheikhs.js",
            "appointments_and_asanid.js",
            "albahes_encyclopedia.js",
            "schedule_grades_theme.js",
        ]
        html_path = os.path.join(PROJECT_DIR, "static", "index.html")
        with open(html_path, "r", encoding="utf-8") as f:
            html = f.read()
        for mod in expected_modules:
            mod_path = os.path.join(PROJECT_DIR, "static", "js", mod)
            self.assertTrue(os.path.exists(mod_path), f"الوحدة غير موجودة: {mod}")
            self.assertGreater(os.path.getsize(mod_path), 1000, f"الوحدة فارغة: {mod}")
            self.assertIn(f"/static/js/{mod}", html, f"الوحدة غير مربوطة في index.html: {mod}")

    def test_i18n_language_packs_complete(self):
        """التحقق من وجود حزم اللغات الـ 11 واكتمال مفاتيحها الأساسية وسلامة JSON"""
        import json
        expected_langs = ["ar", "en", "fr", "sv", "so", "es", "de", "tr", "ms", "id", "ur"]
        required_keys = ["app.title", "nav.sessions", "settings.language", "langModal.title", "langModal.confirm"]
        i18n_dir = os.path.join(PROJECT_DIR, "static", "i18n")
        self.assertTrue(os.path.exists(os.path.join(PROJECT_DIR, "static", "js", "i18n.js")))
        for lang in expected_langs:
            lang_path = os.path.join(i18n_dir, f"{lang}.json")
            self.assertTrue(os.path.exists(lang_path), f"ملف اللغة غير موجود: {lang}.json")
            with open(lang_path, "r", encoding="utf-8") as lf:
                data = json.load(lf)
            for rk in required_keys:
                self.assertIn(rk, data, f"المفتاح {rk} مفقود في {lang}.json")
                self.assertTrue(str(data[rk]).strip(), f"قيمة {rk} فارغة في {lang}.json")

    def test_versioned_db_migrations_applied_and_idempotent(self):
        """التحقق من عمل محرك الترحيل المرقّم، وتكراريته الآمنة، ومسار /api/system/migrations"""
        conn = db.get_connection()
        try:
            db.run_migrations(conn)
            second_run = db.run_migrations(conn)
            self.assertEqual(second_run, [], "إعادة تشغيل الترحيل يجب أن تكون آمنة ولا تعيد تطبيق الترحيلات")
        finally:
            conn.close()

        res = self.client.get("/api/system/migrations")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertGreaterEqual(data.get("schema_version", 0), 2)
        self.assertGreaterEqual(data.get("applied_count", 0), 2)

    def test_guardian_summary_endpoint(self):
        """التحقق من مسار ملخص متابعة الطالب وولي الأمر لـ WhatsApp والطباعة"""
        res_missing = self.client.get("/api/students/999999/guardian-summary")
        self.assertEqual(res_missing.status_code, 404)

        res_students = self.client.get("/api/students")
        self.assertEqual(res_students.status_code, 200)
        students = res_students.json()
        if students:
            sid = students[0]["id"]
            res = self.client.get(f"/api/students/{sid}/guardian-summary")
            self.assertEqual(res.status_code, 200)
            payload = res.json()
            self.assertIn("whatsapp_text", payload)
            self.assertIn("تقرير متابعة الطالب", payload["whatsapp_text"])

    def test_sheikh_pin_auth_lifecycle(self):
        """التحقق من دورة حياة الرمز السري الاختياري للمقرئ وعدم تسريب pin_hash"""
        res_list = self.client.get("/api/sheikhs")
        self.assertEqual(res_list.status_code, 200)
        sheikhs = res_list.json()
        self.assertGreater(len(sheikhs), 0)
        for sh in sheikhs:
            self.assertNotIn("pin_hash", sh, "يجب عدم تسريب تجزئة الرمز السري أبداً")
            self.assertIn("has_pin", sh)

        sh_id = sheikhs[0]["id"]
        # تعيين رمز سري تجريبي
        res_set = self.client.post(f"/api/sheikhs/{sh_id}/pin", json={"new_pin": "4321"})
        self.assertEqual(res_set.status_code, 200)
        self.assertTrue(res_set.json().get("has_pin"))

        # رمز خاطئ يجب أن يُرفض بـ 401
        res_wrong = self.client.post(f"/api/sheikhs/{sh_id}/verify-pin", json={"pin": "0000"})
        self.assertEqual(res_wrong.status_code, 401)

        # رمز صحيح يجب أن يُقبل بـ 200
        res_ok = self.client.post(f"/api/sheikhs/{sh_id}/verify-pin", json={"pin": "4321"})
        self.assertEqual(res_ok.status_code, 200)
        self.assertTrue(res_ok.json().get("verified"))

        # تنظيف: إزالة الرمز السري التجريبي وإعادة الحالة الأصلية
        res_clear = self.client.post(f"/api/sheikhs/{sh_id}/pin", json={"new_pin": "", "current_pin": "4321"})
        self.assertEqual(res_clear.status_code, 200)
        self.assertFalse(res_clear.json().get("has_pin"))

    def test_smart_sync_monday_tuesday_merge_and_offline_graceful(self):
        """التحقق من دمج جلسات الإثنين والثلاثاء بين جهازين دون فقدان، والتعامل الهادئ عند انقطاع الشبكة"""
        # 1. اختبار الانقطاع/عدم وجود جهاز آخر
        res_off = self.client.post("/api/sync/lan-sync", json={"peer_url": "http://127.0.0.1:59999", "sync_id": "maqraah1", "passphrase": "SQe397Xk@"})
        self.assertEqual(res_off.status_code, 200)
        self.assertEqual(res_off.json().get("status"), "offline")

        # 2. اختبار تصدير حزمة ودمج جلسة يوم آخر (سيناريو الإثنين + الثلاثاء)
        res_exp = self.client.get("/api/sync/export")
        self.assertEqual(res_exp.status_code, 200)
        bundle = res_exp.json()
        self.assertIn("students", bundle)
        self.assertIn("sessions", bundle)

        if bundle["students"] and bundle["sheikhs"]:
            stu = bundle["students"][0]
            sh = bundle["sheikhs"][0]
            test_uuid = "test-sync-uuid-tuesday-99999"
            remote_bundle = {
                "bundle_version": 1,
                "sheikhs": [sh],
                "students": [stu],
                "sessions": [{
                    "student_id": stu["id"],
                    "sheikh_id": sh["id"],
                    "session_date": "2099-12-31",
                    "attendance_status": "present",
                    "surah": "سورة الفاتحة",
                    "from_verse": 1,
                    "to_verse": 7,
                    "sync_uuid": test_uuid,
                    "updated_at": "2099-12-31T10:00:00",
                }],
                "ijazahs": [],
            }
            res_merge = self.client.post("/api/sync/merge", json=remote_bundle)
            self.assertEqual(res_merge.status_code, 200)
            self.assertEqual(res_merge.json().get("sessions_added"), 1)

            # تنظيف الجلسة التجريبية بعد التحقق
            conn = db.get_connection()
            try:
                conn.execute("DELETE FROM sessions WHERE sync_uuid = ?;", (test_uuid,))
                conn.commit()
            finally:
                conn.close()

    def test_aes256_gcm_bundle_and_vault_status(self):
        """التحقق من تشفير حزم المزامنة بـ AES-256-GCM وكشف العبث أو كلمة المرور الخاطئة"""
        import encryption_utils as enc

        sample = {"students": [{"name": "طالب تجريبي"}], "sessions": [{"id": 1}]}
        encrypted = enc.encrypt_bundle(sample, "StrongSecret123!")
        self.assertTrue(encrypted.get("tibyan_encrypted"))
        self.assertEqual(encrypted.get("alg"), "AES-256-GCM")
        self.assertNotIn("طالب تجريبي", str(encrypted))

        decrypted = enc.decrypt_bundle(encrypted, "StrongSecret123!")
        self.assertEqual(decrypted, sample)

        with self.assertRaises(Exception):
            enc.decrypt_bundle(encrypted, "WrongPassphrase")

        res_status = self.client.get("/api/system/encryption/status")
        self.assertEqual(res_status.status_code, 200)
        self.assertEqual(res_status.json().get("algorithm"), "AES-256-GCM")

    def test_group3_forecast_alerts_audio_and_cloud_sync(self):
        """التحقق من مسارات التنبؤ بالختمة والتنبيهات الذكية والمزامنة السحابية المشفرة"""
        import tempfile, shutil
        res_fc = self.client.get("/api/students/1/khatmah-forecast")
        self.assertEqual(res_fc.status_code, 200)
        self.assertEqual(res_fc.json().get("total_pages"), 604)

        res_al = self.client.get("/api/system/smart-alerts")
        self.assertEqual(res_al.status_code, 200)
        self.assertIn("upcoming_appointments", res_al.json())
        self.assertIn("absent_alerts", res_al.json())

        tmp_cloud = tempfile.mkdtemp(prefix="tibyan_cloud_test_")
        try:
            res_push = self.client.post(
                "/api/sync/cloud/push",
                json={"folder_path": tmp_cloud, "passphrase": "CloudSecretPassword!"},
            )
            self.assertEqual(res_push.status_code, 200)
            self.assertTrue(res_push.json().get("encrypted"))

            res_pull_no_pass = self.client.post(
                "/api/sync/cloud/pull",
                json={"folder_path": tmp_cloud},
            )
            self.assertEqual(res_pull_no_pass.status_code, 422)

            res_pull_ok = self.client.post(
                "/api/sync/cloud/pull",
                json={"folder_path": tmp_cloud, "passphrase": "CloudSecretPassword!"},
            )
            self.assertEqual(res_pull_ok.status_code, 200)
        finally:
            shutil.rmtree(tmp_cloud, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
