# -*- coding: utf-8 -*-
"""
اختبارات الأمان، جلسات المقرئين، حماية SSRF، تشفير الخزنة، واستعادة النسخ الاحتياطية
Security, Signed Sessions, SSRF, Vault Encryption & Backup/Restore Test Suite
"""

import os
import sys
import unittest
from starlette.testclient import TestClient

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

from tests._test_env import setup_isolated_test_db
setup_isolated_test_db()

from app import app
import database as db
import encryption_utils as enc


class TestSecurityAndVault(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        conn = db.get_connection()
        try:
            db.run_migrations(conn)
        finally:
            conn.close()
        cls.client = TestClient(app)

    def test_signed_sheikh_session_enforced_when_pin_set(self):
        """التحقق من منع الوصول لبيانات مقرئ محمي بـ PIN بدون جلسة موقّعة"""
        sheikhs = self.client.get("/api/sheikhs").json()
        self.assertGreater(len(sheikhs), 0)
        sh_id = sheikhs[0]["id"]

        # تعيين PIN للمقرئ
        res_set = self.client.post(f"/api/sheikhs/{sh_id}/pin", json={"new_pin": "5678"})
        self.assertEqual(res_set.status_code, 200)

        try:
            # محاولة الوصول بدون التحقق من الـ PIN يجب أن تُرفض بـ 401
            unauth_client = TestClient(app)
            res_blocked = unauth_client.get("/api/students", headers={"X-Active-Sheikh-Id": str(sh_id)})
            self.assertEqual(res_blocked.status_code, 401)

            # التحقق من الـ PIN يمنح كوكي جلسة موقّعة ويسمح بالوصول
            res_verify = unauth_client.post(f"/api/sheikhs/{sh_id}/verify-pin", json={"pin": "5678"})
            self.assertEqual(res_verify.status_code, 200)
            self.assertIn("session_token", res_verify.json())

            res_allowed = unauth_client.get("/api/students", headers={"X-Active-Sheikh-Id": str(sh_id)})
            self.assertEqual(res_allowed.status_code, 200)
        finally:
            self.client.post(f"/api/sheikhs/{sh_id}/pin", json={"new_pin": "", "current_pin": "5678"})

    def test_lan_sync_blocks_ssrf_public_and_metadata_urls(self):
        """التحقق من حظر عناوين الإنترنت العامة وعناوين Cloud Metadata في المزامنة"""
        for bad_url in ("http://169.254.169.254/latest/meta-data", "http://8.8.8.8:8000", "https://example.com"):
            res = self.client.post("/api/sync/lan-sync", json={"peer_url": bad_url})
            self.assertEqual(res.status_code, 403, f"يجب حظر عنوان SSRF: {bad_url}")

    def test_host_header_rejects_external_dns_rebinding(self):
        """التحقق من رفض ترويسات Host الخارجية (DNS Rebinding)"""
        res = self.client.post("/api/system/shutdown", headers={"Host": "evil.example.com"})
        self.assertEqual(res.status_code, 403)

    def test_vault_encryption_enable_search_and_disable(self):
        """التحقق من تفعيل تشفير الخزنة، البحث في الذاكرة، ثم إيقافه بأمان"""
        if not enc.HAS_CRYPTOGRAPHY:
            self.skipTest("cryptography غير مثبتة")
        sheikhs = self.client.get("/api/sheikhs").json()
        sh_id = sheikhs[0]["id"]

        # تفعيل التشفير
        res_en = self.client.post("/api/system/encryption/enable", json={"passphrase": "StrongTestPass123"})
        self.assertEqual(res_en.status_code, 200)
        self.assertTrue(enc.is_vault_enabled())
        self.assertTrue(os.path.exists(enc._get_vault_meta_path()))

        try:
            # التحقق من عمل البحث أثناء التشفير
            students = db.get_all_students(sheikh_id=sh_id)
            if students:
                sample_name = students[0]["name"]
                if sample_name:
                    found = db.get_all_students(search=sample_name[:3], sheikh_id=sh_id)
                    self.assertGreater(len(found), 0, "يجب أن يعمل البحث حتى عند تفعيل تشفير الخزنة")
        finally:
            res_dis = self.client.post("/api/system/encryption/disable", json={"passphrase": "StrongTestPass123"})
            self.assertEqual(res_dis.status_code, 200)
            self.assertFalse(enc.is_vault_enabled())

    def test_backup_and_restore_lifecycle(self):
        """التحقق من إنشاء نسخة احتياطية واستعادتها بنجاح"""
        bk_path = db.create_automatic_startup_backup()
        self.assertIsNotNone(bk_path)
        self.assertTrue(os.path.exists(bk_path))

        res = self.client.post("/api/system/restore-backup", json={"filename": os.path.basename(bk_path)})
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json().get("success"))


if __name__ == "__main__":
    unittest.main()
