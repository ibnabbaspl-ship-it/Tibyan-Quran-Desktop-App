# -*- coding: utf-8 -*-
"""
وحدة بناء وفهرسة التقسيمات القرآنية الشريفة:
114 سورة، 30 جزءاً، 60 حزباً، 240 ربعاً (مع بداياتها ونهاياتها ونصوصها وأوصافها)
معتمدة رسمياً بنسبة 100% على كتاب:
(فتح الرحمن في جداول أرباع القرءان)
للدكتور أبوبكر الحنبلي (محمد بن بكر بن محمد آل عبدالهادي)
وتحديث جدول المصحف الشريف quran_mushaf وجدول الجلسات sessions
"""

import sys
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

from rebuild_from_fath_ar_rahman import rebuild_quran_divisions_from_fath_ar_rahman

def setup_quran_divisions():
    """تشغيل عملية البناء والتحديث المعتمدة على كتاب فتح الرحمن"""
    rebuild_quran_divisions_from_fath_ar_rahman()

if __name__ == "__main__":
    setup_quran_divisions()
