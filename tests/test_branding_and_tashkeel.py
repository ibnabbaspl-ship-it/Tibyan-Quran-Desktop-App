# -*- coding: utf-8 -*-
import unittest
from starlette.testclient import TestClient

from arabic_tashkeel import auto_diacritize_arabic
from app import app


class TestBrandingAndTashkeel(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def tearDown(self):
        self.client.post("/api/system/branding", json={"reset": True})

    def test_auto_diacritize_maqraah_names(self):
        self.assertEqual(
            auto_diacritize_arabic("مقرأة التبيان لعلوم القرآن"),
            "مَقْرَأَةُ التِّبْيَانِ لِعُلُومِ القُرْآنِ",
        )
        res = auto_diacritize_arabic("مقرأة النور لتعليم القرآن الكريم")
        self.assertIn("مَقْرَأَةُ", res)
        self.assertIn("النُّورِ", res)
        self.assertIn("لِتَعْلِيمِ", res)
        self.assertIn("القُرْآنِ", res)

    def test_branding_api_save_and_one_click_reset(self):
        r1 = self.client.post("/api/system/tashkeel", json={"text": "دار الهدى للقرآن"})
        self.assertEqual(r1.status_code, 200)
        self.assertIn("دَارُ", r1.json()["diacritized"])

        tiny_png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        r2 = self.client.post(
            "/api/system/branding",
            json={
                "title": "مقرأة النور",
                "icon_data_url": tiny_png,
                "auto_tashkeel": True,
                "reset": False,
            },
        )
        self.assertEqual(r2.status_code, 200)
        d2 = r2.json()
        self.assertTrue(d2["is_custom"])
        self.assertEqual(d2["title"], "مَقْرَأَةُ النُّورِ")
        self.assertEqual(d2["icon_data_url"], tiny_png)

        r3 = self.client.get("/api/system/branding")
        self.assertEqual(r3.status_code, 200)
        self.assertEqual(r3.json()["title"], "مَقْرَأَةُ النُّورِ")

        r4 = self.client.post("/api/system/branding", json={"reset": True})
        self.assertEqual(r4.status_code, 200)
        d4 = r4.json()
        self.assertFalse(d4["is_custom"])
        self.assertEqual(d4["title"], "")
        self.assertEqual(d4["icon_data_url"], "")
