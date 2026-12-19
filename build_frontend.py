# -*- coding: utf-8 -*-
"""
أداة تجميع قوالب الواجهة (Frontend Partial Assembler)
تجمع templates/index.shell.html مع القوالب المجزأة في templates/partials/
لإنتاج static/index.html الجاهز للعمل الفوري بدون أي اعتماديات خارجية.
"""

import os
import re

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")
SHELL_PATH = os.path.join(TEMPLATES_DIR, "index.shell.html")
OUTPUT_HTML_PATH = os.path.join(BASE_DIR, "static", "index.html")


def get_app_version() -> str:
    """قراءة رقم الإصدار المعتمد من security_utils.py كمصدر حقيقة وحيد."""
    sec_path = os.path.join(BASE_DIR, "security_utils.py")
    if os.path.exists(sec_path):
        with open(sec_path, "r", encoding="utf-8") as sf:
            for line in sf:
                if "APP_VERSION" in line and "=" in line:
                    m = re.search(r'["\']([^"\']+)["\']', line)
                    if m:
                        return m.group(1).lstrip("v")
    return "1.0.0"


def build_index_html() -> str:
    if not os.path.exists(SHELL_PATH):
        raise FileNotFoundError(f"القالب الرئيسي غير موجود: {SHELL_PATH}")

    with open(SHELL_PATH, "r", encoding="utf-8") as f:
        shell_content = f.read()

    def _replace_include(match: re.Match) -> str:
        rel_path = match.group(1).strip()
        partial_path = os.path.join(TEMPLATES_DIR, rel_path.replace("/", os.sep))
        if not os.path.exists(partial_path):
            raise FileNotFoundError(f"القالب الفرعي غير موجود: {partial_path}")
        with open(partial_path, "r", encoding="utf-8") as pf:
            return pf.read().rstrip("\n")

    assembled = re.sub(r"<!--\s*@include\s+([^\s]+)\s*-->", _replace_include, shell_content)
    assembled = assembled.replace("{{APP_VERSION}}", get_app_version())

    with open(OUTPUT_HTML_PATH, "w", encoding="utf-8") as out:
        out.write(assembled)

    return OUTPUT_HTML_PATH


def build_modular_js_bundles() -> list:
    """تجميع الوحدات الفرعية في frontend/ إلى ملفات static/js/ المستهدفة."""
    frontend_dir = os.path.join(BASE_DIR, "frontend")
    built = []
    if not os.path.isdir(frontend_dir):
        return built
    for entry in sorted(os.listdir(frontend_dir)):
        sub_dir = os.path.join(frontend_dir, entry)
        if not os.path.isdir(sub_dir):
            continue
        parts = sorted(f for f in os.listdir(sub_dir) if f.endswith(".js"))
        if not parts:
            continue
        chunks = []
        for part in parts:
            with open(os.path.join(sub_dir, part), "r", encoding="utf-8") as pf:
                chunks.append(pf.read())
        out_js = os.path.join(BASE_DIR, "static", "js", f"{entry}.js")
        with open(out_js, "w", encoding="utf-8") as out:
            out.write("\n".join(chunks))
        built.append(out_js)
    return built


if __name__ == "__main__":
    js_bundles = build_modular_js_bundles()
    out_path = build_index_html()
    print(f"[✓] تم تجميع {len(js_bundles)} حزمة JS وإنتاج {os.path.relpath(out_path, BASE_DIR)} بنجاح.")
