# -*- coding: utf-8 -*-
"""
اختبارات واجهة برمجة التطبيقات (API Endpoints & Anti-CSRF)
API Automated Test Suite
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

from app import app
import database as db


class TestApiEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_list_sheikhs(self):
        """التحقق من عمل مسار قائمة المشايخ"""
        response = self.client.get("/api/sheikhs")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIsInstance(data, list)
        self.assertGreater(len(data), 0, "يجب أن يحتوي النظام على مقرئ واحد على الأقل")

    def test_performance_grades_crud(self):
        """التحقق من مسارات جمل التقدير العام (إضافة، قراءة، حذف)"""
        # 1. قراءة التقديرات الحالية
        res_list = self.client.get("/api/grades")
        self.assertEqual(res_list.status_code, 200)
        initial_count = len(res_list.json())

        # 2. إضافة تقدير تجريبي
        unique_text = "تقدير تجريبي مميز للاختبار الآلي"
        res_create = self.client.post("/api/grades", json={"grade_text": unique_text})
        self.assertEqual(res_create.status_code, 200)
        grade_id = res_create.json().get("id")
        self.assertIsNotNone(grade_id)

        # 3. التأكد من الزيادة
        res_list2 = self.client.get("/api/grades")
        self.assertEqual(len(res_list2.json()), initial_count + 1)

        # 4. حذف التقدير التجريبي
        res_del = self.client.delete(f"/api/grades/{grade_id}")
        self.assertEqual(res_del.status_code, 200)

        # 5. التأكد من عودة العدد للأصل
        res_list3 = self.client.get("/api/grades")
        self.assertEqual(len(res_list3.json()), initial_count)

    def test_anti_csrf_protection_on_shutdown(self):
        """التحقق من أن الطلبات الخارجية الخبيثة من مواقع أخرى تُرفض برمز 403 Forbidden"""
        # طلب خارجي مع ترويسة Origin مشبوهة
        headers_evil = {"Origin": "https://malicious-website.com"}
        res_evil = self.client.post("/api/system/shutdown", headers=headers_evil)
        self.assertEqual(res_evil.status_code, 403, "يجب رفض أي طلب خارجي على مسارات التحكم الحساسة")

    def test_anti_csrf_protection_on_permanent_delete(self):
        """التحقق من حماية مسار الحذف النهائي ضد هجمات CSRF الخارجية"""
        headers_evil = {"Origin": "https://malicious-website.com"}
        res_evil = self.client.delete("/api/students/9999/permanent", headers=headers_evil)
        self.assertEqual(res_evil.status_code, 403, "يجب حظر الحذف النهائي للطلاب إذا كان مصدر الطلب موقعاً خارجياً")

    def test_health_check_endpoint(self):
        """التحقق من عمل نقطة فحص الصحة والجاهزية التشغيلية لكافة المنصات وتطبيقات المحمول"""
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data.get("status"), "ok")
        self.assertEqual(data.get("app"), "TibyanQuran")

    def test_local_requests_allowed(self):
        """التحقق من قبول الطلبات المحلية الطبيعية"""
        headers_local = {"Origin": "http://127.0.0.1:8000"}
        res_local = self.client.get("/api/grades", headers=headers_local)
        self.assertEqual(res_local.status_code, 200)


if __name__ == "__main__":
    unittest.main()
