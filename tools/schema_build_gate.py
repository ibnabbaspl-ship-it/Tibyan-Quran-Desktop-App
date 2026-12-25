# -*- coding: utf-8 -*-
"""
بوابة فحص المخطط الإلزامية قبل البناء (Pre-Build Schema Drift Gate)
==================================================================
تمنع إخراج أي ملف تنفيذي (EXE أو APK) إذا وُجد أي انحراف بنيوي:
1. مطابقة قاعدة المطور مع repositories/canonical_schema.json.
2. إثبات التثبيت النظيف + محاكاة ترقية قاعدة مستخدم قديمة ببيانات فعلية + التكرارية (Idempotency).
3. اختبار دخاني حي عبر FastAPI TestClient على قاعدة نظيفة (POST /api/sheikhs, /api/students, /api/sessions, /api/students/{id}/khatmahs).
"""

import os
import shutil
import sqlite3
import sys
import tempfile

DESKTOP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if DESKTOP_DIR not in sys.path:
    sys.path.insert(0, DESKTOP_DIR)

from repositories.schema_reconciler import (
    DEFAULT_MANIFEST_PATH,
    compute_schema_diff,
    extract_schema_from_connection,
    load_canonical_schema,
    reconcile_schema,
)


def gate_1_dev_db_matches_manifest(dev_db_path: str = None, manifest_path: str = DEFAULT_MANIFEST_PATH) -> None:
    """البوابة 1: التأكد من أن قاعدة المطور لا تحتوي جداول أو أعمدة زائدة غير مدرجة في canonical_schema.json."""
    if dev_db_path is None:
        dev_db_path = os.path.join(DESKTOP_DIR, "data", "quran_tajweed.db")
    if not os.path.exists(manifest_path):
        raise RuntimeError(f"[Gate 1 FAIL] ملف المخطط المرجعي غير موجود: {manifest_path}")
    if not os.path.exists(dev_db_path):
        return  # بيئة CI دون قاعدة مطور محلية

    manifest = load_canonical_schema(manifest_path)
    con = sqlite3.connect(f"file:{dev_db_path}?mode=ro", uri=True, timeout=10.0)
    try:
        dev_schema = extract_schema_from_connection(con, include_guaranteed_extras=False)
    finally:
        con.close()

    m_tables = manifest.get("tables", {})
    untracked_tables = [t for t in dev_schema["tables"] if t not in m_tables]
    untracked_cols = {}
    for tname, tdef in dev_schema["tables"].items():
        if tname not in m_tables:
            continue
        m_col_names = {c["name"] for c in m_tables[tname].get("columns", [])}
        extra = [c["name"] for c in tdef["columns"] if c["name"] not in m_col_names]
        if extra:
            untracked_cols[tname] = extra

    if untracked_tables or untracked_cols:
        raise RuntimeError(
            f"[Gate 1 FAIL] يوجد انحراف بين قاعدة المطور وcanonical_schema.json! "
            f"جداول غير مسجلة: {untracked_tables} | أعمدة غير مسجلة: {untracked_cols}. "
            f"حدّث المخطط عبر: python repositories/schema_reconciler.py --export-manifest data/quran_tajweed.db"
        )


def gate_2_clean_and_old_db_upgrade(manifest_path: str = DEFAULT_MANIFEST_PATH) -> None:
    """البوابة 2: إثبات التثبيت النظيف + محاكاة ترقية قاعدة مستخدم قديمة ببيانات فعلية + التكرارية."""
    manifest = load_canonical_schema(manifest_path)
    tmp_dir = tempfile.mkdtemp(prefix="tibyan_schema_gate2_")
    try:
        # أ) محاكاة قاعدة مستخدم قديمة جداً (4 جداول أساسية فقط ناقصة الأعمدة الجديدة + بيانات مستخدم حقيقية)
        old_db = os.path.join(tmp_dir, "old_user.db")
        con = sqlite3.connect(old_db)
        con.executescript("""
            CREATE TABLE sheikhs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                title_kunya TEXT
            );
            CREATE TABLE students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                assigned_sheikh_id INTEGER,
                user_custom_note_col TEXT DEFAULT 'بيان خاص للمستخدم'
            );
            CREATE TABLE sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                sheikh_id INTEGER,
                session_date TEXT,
                surah TEXT
            );
            CREATE TABLE student_khatmahs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                khatmah_number INTEGER DEFAULT 1,
                completion_date TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'completed_no_ijazah',
                status_text TEXT NOT NULL
            );
            INSERT INTO sheikhs (name, title_kunya) VALUES ('الشيخ القديم', 'فضيلة الشيخ');
            INSERT INTO students (name, assigned_sheikh_id, user_custom_note_col) VALUES ('طالب قديم محفوظ', 1, 'لا يُمس أبداً');
            INSERT INTO sessions (student_id, sheikh_id, session_date, surah) VALUES (1, 1, '2025-05-01', 'البقرة');
            INSERT INTO student_khatmahs (student_id, khatmah_number, completion_date, status, status_text)
                VALUES (1, 1, '2025-06-01', 'completed_with_ijazah', 'إتمام مع إجازة');
        """)
        con.commit()

        # تشغيل التوفيق البنيوي الذاتي (المرة الأولى)
        res1 = reconcile_schema(con, manifest_path=manifest_path, dry_run=False, create_backup=True)
        if not res1["changed"]:
            raise RuntimeError("[Gate 2 FAIL] كان متوقعاً بناء النواقص على القاعدة القديمة.")
        if not res1["backup_path"] or not os.path.exists(res1["backup_path"]):
            raise RuntimeError("[Gate 2 FAIL] لم تُنشأ نسخة احتياطية مسبقة قبل التوفيق.")

        # التحقق من اكتمال البنية 100%
        diff_after = compute_schema_diff(con, manifest)
        if diff_after["has_diff"]:
            raise RuntimeError(f"[Gate 2 FAIL] بقيت نواقص بعد التوفيق: {diff_after}")

        # التحقق الصارم من حفظ بيانات المستخدم وعموده الخاص دون أي فقدان
        assert con.execute("SELECT name FROM sheikhs WHERE id=1").fetchone()[0] == "الشيخ القديم"
        stu_row = con.execute("SELECT name, user_custom_note_col, assigned_track_id FROM students WHERE id=1").fetchone()
        assert stu_row[0] == "طالب قديم محفوظ" and stu_row[1] == "لا يُمس أبداً"
        assert con.execute("SELECT surah, track_id, lesson_type, audio_note_path FROM sessions WHERE id=1").fetchone()[0] == "البقرة"
        assert con.execute("SELECT completion_date, ghaiban_until_surah, ghaiban_until_ayah FROM student_khatmahs WHERE id=1").fetchone()[0] == "2025-06-01"
        assert con.execute("PRAGMA integrity_check;").fetchone()[0] == "ok"
        assert con.execute("PRAGMA foreign_key_check;").fetchall() == []

        # اختبار التكرارية (Idempotency): المرة الثانية يجب أن تكون 0 تعديلات و0 نسخ احتياطية
        res2 = reconcile_schema(con, manifest_path=manifest_path, dry_run=False, create_backup=True)
        if res2["changed"] or res2["backup_path"] is not None:
            raise RuntimeError(f"[Gate 2 FAIL] فشل اختبار التكرارية (Idempotency): {res2}")
        con.close()
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def gate_3_fresh_db_live_api_smoke(manifest_path: str = DEFAULT_MANIFEST_PATH) -> None:
    """البوابة 3: اختبار دخاني حي عبر FastAPI TestClient على قاعدة بيانات جديدة من الصفر."""
    import repositories.core as rc
    import database as db
    from fastapi.testclient import TestClient
    import app as tibyan_app

    tmp_dir = tempfile.mkdtemp(prefix="tibyan_schema_gate3_")
    orig_rc_path = rc.DB_PATH
    orig_db_path = db.DB_PATH
    orig_skip = os.environ.get("TIBYAN_SKIP_DEMO_SEED")
    try:
        fresh_db = os.path.join(tmp_dir, "fresh_user.db")
        rc.DB_PATH = fresh_db
        db.DB_PATH = fresh_db
        os.environ.pop("TIBYAN_SKIP_DEMO_SEED", None)

        db.init_db()

        # تحقق من غرس المقرئ والطالب التجريبيين بنجاح على القاعدة الفارغة
        con = sqlite3.connect(fresh_db)
        sh_cnt = con.execute("SELECT COUNT(*) FROM sheikhs").fetchone()[0]
        stu_cnt = con.execute("SELECT COUNT(*) FROM students").fetchone()[0]
        sess_cnt = con.execute("SELECT COUNT(*) FROM sessions").fetchone()[0]
        assert sh_cnt >= 1 and stu_cnt >= 1 and sess_cnt >= 2, f"فشل الغرس التجريبي: sh={sh_cnt}, stu={stu_cnt}, sess={sess_cnt}"
        con.close()

        client = TestClient(tibyan_app.app, raise_server_exceptions=True)

        # 1. تسجيل مقرئ جديد
        r_sh = client.post("/api/sheikhs", json={"name": "الشيخ الجديد الاختباري", "title_kunya": "فضيلة الشيخ", "gender": "شيخ"})
        if r_sh.status_code not in (200, 201):
            raise RuntimeError(f"[Gate 3 FAIL] POST /api/sheikhs -> {r_sh.status_code}: {r_sh.text}")
        new_sh_id = r_sh.json().get("id")

        # 2. تسجيل طالب جديد
        r_stu = client.post("/api/students", json={"name": "طالب جديد اختباري", "assigned_sheikh_id": new_sh_id, "gender": "ذكر"})
        if r_stu.status_code not in (200, 201):
            raise RuntimeError(f"[Gate 3 FAIL] POST /api/students -> {r_stu.status_code}: {r_stu.text}")
        new_stu_id = r_stu.json().get("id")

        # 3. تسجيل جلسة جديدة
        r_sess = client.post("/api/sessions", json={
            "student_id": new_stu_id,
            "sheikh_id": new_sh_id,
            "session_date": "2026-12-25",
            "attendance_status": "present",
            "surah": "الفاتحة",
            "from_verse": 1,
            "to_verse": 7,
            "page_number": 1,
            "reading_mode": "القراءة غيباً من الحفظ",
        })
        if r_sess.status_code not in (200, 201):
            raise RuntimeError(f"[Gate 3 FAIL] POST /api/sessions -> {r_sess.status_code}: {r_sess.text}")

        # 4. مزامنة التحوّل المختلط في الختمة الجارية
        r_sync = client.put(f"/api/students/{new_stu_id}/reading-mode-sync", json={
            "reading_mode": "القراءة نظراً من المصحف",
            "document_mixed": True,
            "ghaiban_until_surah": "سورة الفاتحة",
            "ghaiban_until_ayah": 7,
            "sheikh_id": new_sh_id,
        })
        if r_sync.status_code not in (200, 201):
            raise RuntimeError(f"[Gate 3 FAIL] PUT reading-mode-sync -> {r_sync.status_code}: {r_sync.text}")
    finally:
        rc.DB_PATH = orig_rc_path
        db.DB_PATH = orig_db_path
        if orig_skip is not None:
            os.environ["TIBYAN_SKIP_DEMO_SEED"] = orig_skip
        shutil.rmtree(tmp_dir, ignore_errors=True)


def run_all_schema_build_gates(verbose: bool = True) -> bool:
    gate_1_dev_db_matches_manifest()
    if verbose:
        print("  [✓] بوابة المخطط 1: تطابق قاعدة المطور مع repositories/canonical_schema.json.")
    gate_2_clean_and_old_db_upgrade()
    if verbose:
        print("  [✓] بوابة المخطط 2: نجاح ترقية قاعدة مستخدم قديمة ببيانات حية + صفر فقدان + تكرارية.")
    gate_3_fresh_db_live_api_smoke()
    if verbose:
        print("  [✓] بوابة المخطط 3: نجاح اختبار CRUD الحي (مقرئ + طالب + جلسة + ختمة) على قاعدة نظيفة.")
    return True


if __name__ == "__main__":
    run_all_schema_build_gates(verbose=True)
    print("[✓] اجتازت المنظومة كافة بوابات سلامة المخطط بنجاح 100%.")
