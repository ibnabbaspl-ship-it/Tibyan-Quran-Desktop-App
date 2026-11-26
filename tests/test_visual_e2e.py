# -*- coding: utf-8 -*-
"""
اختبارات المتصفح البصرية الآلية (E2E Playwright Visual & Responsive Suite)
تفحص الشاشات الثلاث (1280px / 768px / 375px) في الوضعين الفاتح والداكن
بالإضافة إلى التحقق من سلامة تجميع القوالب المجزأة (build_frontend.py).
"""

import os
import sys
import threading
import time
import unittest

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

try:
    from playwright.sync_api import sync_playwright
    HAS_PLAYWRIGHT = True
except ImportError:
    HAS_PLAYWRIGHT = False


class TestVisualE2EAndTemplates(unittest.TestCase):
    def test_frontend_partials_assemble_cleanly(self):
        """التحقق من وجود القوالب المجزأة وإمكانية تجميع static/index.html بدون أخطاء"""
        import build_frontend
        out_path = build_frontend.build_index_html()
        self.assertTrue(os.path.exists(out_path))
        with open(out_path, "r", encoding="utf-8") as f:
            html = f.read()
        self.assertIn('dir="rtl"', html)
        self.assertIn('id="modalStudentActivityReport"', html)
        self.assertIn('id="deviceSyncModal"', html)
        self.assertIn('id="albahesExplorerModal"', html)

    @unittest.skipUnless(HAS_PLAYWRIGHT, "Playwright غير مثبت في بيئة بايثون المدمجة (اختياري للخادم المحلي)")
    def test_responsive_light_and_dark_no_horizontal_overflow(self):
        """فحص المتصفح الآلي للشاشات الثلاث (1280 / 768 / 375) في الوضعين الفاتح والداكن"""
        import uvicorn
        from app import app

        port = 18765
        config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="error")
        server = uvicorn.Server(config)
        t = threading.Thread(target=server.run, daemon=True)
        t.start()
        time.sleep(1.5)

        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                page = browser.new_page()
                for width, height in [(1280, 800), (768, 1024), (375, 812)]:
                    page.set_viewport_size({"width": width, "height": height})
                    page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
                    for theme in ("light", "dark"):
                        page.evaluate(f"document.body.setAttribute('data-theme', '{theme}')")
                        for direction in ("rtl", "ltr"):
                            page.evaluate(f"document.documentElement.setAttribute('dir', '{direction}')")
                            overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
                            self.assertFalse(overflow, f"يوجد تمرير أفقي غير مقصود عند العرض {width}px في الوضع {theme} والاتجاه {direction}")
                browser.close()
        finally:
            server.should_exit = True
            t.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
