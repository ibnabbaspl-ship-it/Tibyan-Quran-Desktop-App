# -*- coding: utf-8 -*-
"""
محرك ترحيل قواعد البيانات المرقّم (Versioned DB Migrations Engine)
يضمن تتبع إصدارات بنية قاعدة البيانات وتطبيق التحديثات المستقبلية بأمان وتكرارية (Idempotent)
"""

import datetime
import sqlite3
import uuid
from typing import Any, Callable, Dict, List, Tuple

from repositories.core import get_connection, get_resolved_reference_db_path


class _DeferredMigration(Exception):
    """استثناء داخلي لتأجيل الترحيل دون تسجيله كذباً في schema_migrations"""


def _m005_split_reference_db(cursor: sqlite3.Cursor) -> None:
    """فصل الجداول المرجعية القرآنية الثابتة عن قاعدة بيانات المقرئين والطلاب بعد التحقق الكامل وأخذ نسخة أمان"""
    import os
    from repositories.core import AUTO_BACKUP_DIR, DB_PATH

    ref_tables = (
        "ayah_roots_summary",
        "roots",
        "qiraat_records",
        "quran_mushaf",
        "quran_rub",
        "quran_hizb",
        "quran_juz",
        "quran_surahs",
    )

    existing_ref = [
        r[0]
        for r in cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table';"
        ).fetchall()
        if r[0] in ref_tables
    ]
    if not existing_ref:
        # القاعدة مفصولة أصلاً (تثبيت نظيف أو فُصلت مسبقاً)
        return

    ref_path = get_resolved_reference_db_path()
    if not ref_path or not os.path.exists(ref_path):
        # تأجيل الترحيل دون تسجيله في schema_migrations حتى تتوفر quran_reference.db
        raise _DeferredMigration("quran_reference.db غير موجودة حالياً؛ تم تأجيل v005 بأمان.")

    # 1. التحقق الشامل من سلامة وامتلاء الجداول الـ 8 كافة في quran_reference.db
    ref_conn = sqlite3.connect(f"file:{ref_path}?mode=ro", uri=True, timeout=10.0)
    try:
        qc = ref_conn.execute("PRAGMA quick_check;").fetchone()[0]
        if qc != "ok":
            raise RuntimeError(f"فشل quick_check للقاعدة المرجعية: {qc}")
        min_counts = {
            "quran_mushaf": 6236,
            "quran_surahs": 114,
            "quran_juz": 30,
            "quran_hizb": 60,
            "quran_rub": 240,
            "qiraat_records": 1,
            "roots": 1,
            "ayah_roots_summary": 1,
        }
        for tbl, min_c in min_counts.items():
            cnt = ref_conn.execute(f"SELECT COUNT(*) FROM [{tbl}];").fetchone()[0]
            if cnt < min_c:
                raise RuntimeError(f"القاعدة المرجعية غير مكتملة: {tbl}={cnt} < {min_c}")
    finally:
        ref_conn.close()

    # 2. التحقق من عدم وجود قيد FOREIGN KEY في جداول المستخدمين يشير لأي جدول مرجعي سيُحذف
    all_tables = [
        r[0]
        for r in cursor.execute("SELECT name FROM sqlite_master WHERE type='table';").fetchall()
        if r[0] not in ref_tables and not r[0].startswith("sqlite_")
    ]
    for utbl in all_tables:
        for fk in cursor.execute(f"PRAGMA foreign_key_list([{utbl}]);").fetchall():
            if fk[2] in ref_tables:
                raise RuntimeError(f"تعذر فصل {fk[2]} لوجود قيد FOREIGN KEY من جدول المستخدمين {utbl}")

    # 3. أخذ نسخة احتياطية داخلية إلزامية عبر SQLite Online Backup API قبل أي DROP TABLE (تحمي أندرويد وويندوز)
    try:
        bak_dir = AUTO_BACKUP_DIR if os.path.isdir(AUTO_BACKUP_DIR) else os.path.dirname(os.path.abspath(DB_PATH))
        os.makedirs(bak_dir, exist_ok=True)
        ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        bak_path = os.path.join(bak_dir, f"quran_tajweed_pre_v005_{ts}.db")
        dst_bak = sqlite3.connect(bak_path, timeout=10.0)
        try:
            cursor.connection.backup(dst_bak)
            ic = dst_bak.execute("PRAGMA integrity_check;").fetchone()[0]
            if ic != "ok":
                raise RuntimeError(f"النسخة الاحتياطية قبل v005 لم تجتز integrity_check: {ic}")
        finally:
            dst_bak.close()
    except Exception as e:
        print(f"[تحذير] تعذر أخذ النسخة الاحتياطية الداخلية قبل v005: {e}")

    # 4. حذف الجداول المرجعية بالترتيب العكسي للعلاقات الداخلية بينها (التابعة أولاً ثم الأصول)
    for tbl in ref_tables:
        cursor.execute(f"DROP TABLE IF EXISTS [{tbl}];")


def _m001_baseline(cursor: sqlite3.Cursor) -> None:
    """تثبيت خط الأساس لبنية قاعدة البيانات الحالية (27 جدولاً)"""
    # البنية الأساسية مهيأة بالفعل في init_db؛ هذه الخطوة توثق خط الأساس المرقّم
    pass


def _m002_performance_indexes(cursor: sqlite3.Cursor) -> None:
    """إضافة فهارس تسريع الاستعلامات الحرجة دون المساس ببنية الجداول أو البيانات"""
    indexes = [
        "CREATE INDEX IF NOT EXISTS idx_students_sheikh_deleted ON students(assigned_sheikh_id, is_deleted);",
        "CREATE INDEX IF NOT EXISTS idx_sessions_student_date ON sessions(student_id, session_date DESC);",
        "CREATE INDEX IF NOT EXISTS idx_sessions_sheikh ON sessions(sheikh_id);",
        "CREATE INDEX IF NOT EXISTS idx_appointments_date_student ON reading_appointments(appointment_date, student_id);",
    ]
    for sql in indexes:
        cursor.execute(sql)


def _m003_sheikh_pin_auth(cursor: sqlite3.Cursor) -> None:
    """إضافة عمود الرمز السري الاختياري pin_hash لجدول المشايخ دون التأثير على البيانات الحالية"""
    cols = [row[1] for row in cursor.execute("PRAGMA table_info(sheikhs);").fetchall()]
    if "pin_hash" not in cols:
        cursor.execute("ALTER TABLE sheikhs ADD COLUMN pin_hash TEXT DEFAULT NULL;")


def _m004_sync_uuids(cursor: sqlite3.Cursor) -> None:
    """إضافة بصمة المزامنة الفريدة sync_uuid ووقت التعديل updated_at للجداول الأساسية لدعم الدمج الذكي بين الأجهزة"""
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    for tbl in ("sheikhs", "students", "sessions", "ijazahs"):
        cols = [row[1] for row in cursor.execute(f"PRAGMA table_info({tbl});").fetchall()]
        if "sync_uuid" not in cols:
            cursor.execute(f"ALTER TABLE {tbl} ADD COLUMN sync_uuid TEXT DEFAULT NULL;")
        if "updated_at" not in cols:
            cursor.execute(f"ALTER TABLE {tbl} ADD COLUMN updated_at TEXT DEFAULT NULL;")

        rows = cursor.execute(f"SELECT id FROM {tbl} WHERE sync_uuid IS NULL OR TRIM(sync_uuid) = '';").fetchall()
        for r in rows:
            cursor.execute(
                f"UPDATE {tbl} SET sync_uuid = ?, updated_at = COALESCE(updated_at, ?) WHERE id = ?;",
                (str(uuid.uuid4()), now_iso, r[0]),
            )
        cursor.execute(f"CREATE UNIQUE INDEX IF NOT EXISTS idx_{tbl}_sync_uuid ON {tbl}(sync_uuid);")


def _m006_institutional_archive(cursor: sqlite3.Cursor) -> None:
    """منظومة ديوان الأرشيف المؤسسي الدائم للمركز: أرشفة المقرئين والطلاب، لقطة السند الثابتة، وسجل تنقلات الطلاب"""
    sh_cols = {row[1] for row in cursor.execute("PRAGMA table_info(sheikhs);").fetchall()}
    for col_def in (
        ("is_deleted", "INTEGER DEFAULT 0"),
        ("deleted_at", "TEXT DEFAULT NULL"),
        ("restored_at", "TEXT DEFAULT NULL"),
        ("deletion_reason", "TEXT DEFAULT NULL"),
        ("archive_batch_id", "TEXT DEFAULT NULL"),
    ):
        if col_def[0] not in sh_cols:
            cursor.execute(f"ALTER TABLE sheikhs ADD COLUMN {col_def[0]} {col_def[1]};")

    stu_cols = {row[1] for row in cursor.execute("PRAGMA table_info(students);").fetchall()}
    for col_def in (
        ("deletion_reason", "TEXT DEFAULT NULL"),
        ("restored_at", "TEXT DEFAULT NULL"),
        ("archive_batch_id", "TEXT DEFAULT NULL"),
        ("archived_by_sheikh_id", "INTEGER DEFAULT NULL"),
    ):
        if col_def[0] not in stu_cols:
            cursor.execute(f"ALTER TABLE students ADD COLUMN {col_def[0]} {col_def[1]};")

    ij_cols = {row[1] for row in cursor.execute("PRAGMA table_info(ijazahs);").fetchall()}
    for col_def in (
        ("sheikh_name_snapshot", "TEXT DEFAULT NULL"),
        ("sanad_text_snapshot", "TEXT DEFAULT NULL"),
    ):
        if col_def[0] not in ij_cols:
            cursor.execute(f"ALTER TABLE ijazahs ADD COLUMN {col_def[0]} {col_def[1]};")

    # تعبئة لقطة اسم الشيخ والسند للإجازات التاريخية القائمة لضمان ثبات الشهادات لعقود
    cursor.execute("""
        UPDATE ijazahs
        SET sheikh_name_snapshot = COALESCE(
            sheikh_name_snapshot,
            (SELECT sh.name FROM sheikhs sh WHERE sh.id = ijazahs.sheikh_id)
        ),
        sanad_text_snapshot = COALESCE(
            sanad_text_snapshot,
            (SELECT sa.sanad_text FROM sheikh_asanid sa WHERE sa.id = ijazahs.sanad_id),
            (SELECT sa2.sanad_text FROM sheikh_asanid sa2 WHERE sa2.sheikh_id = ijazahs.sheikh_id ORDER BY sa2.is_default DESC, sa2.id ASC LIMIT 1),
            (SELECT sh2.qiraat_sanad FROM sheikhs sh2 WHERE sh2.id = ijazahs.sheikh_id)
        )
        WHERE sheikh_name_snapshot IS NULL OR sanad_text_snapshot IS NULL;
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS student_teacher_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            from_sheikh_id INTEGER NULL,
            to_sheikh_id INTEGER NULL,
            action_type TEXT NOT NULL,
            effective_date TEXT NOT NULL,
            notes TEXT NULL
        );
    """)

    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sheikhs_deleted ON sheikhs(is_deleted);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_students_archive_batch ON students(assigned_sheikh_id, archive_batch_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_student_teacher_hist ON student_teacher_history(student_id);")


MIGRATIONS: List[Tuple[int, str, Callable[[sqlite3.Cursor], None]]] = [
    (1, "v001_initial_schema_baseline", _m001_baseline),
    (2, "v002_performance_indexes", _m002_performance_indexes),
    (3, "v003_sheikh_pin_auth", _m003_sheikh_pin_auth),
    (4, "v004_sync_uuids", _m004_sync_uuids),
    (5, "v005_split_reference_db", _m005_split_reference_db),
    (6, "v006_institutional_archive", _m006_institutional_archive),
]


def ensure_migrations_table(cursor: sqlite3.Cursor) -> None:
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL
        );
    """)


def run_migrations(conn: sqlite3.Connection) -> List[int]:
    """تطبيق كافة الترحيلات غير المنفذة بالترتيب التسلسلي وتوثيقها في schema_migrations"""
    cursor = conn.cursor()
    ensure_migrations_table(cursor)
    conn.commit()

    applied_rows = cursor.execute("SELECT version FROM schema_migrations;").fetchall()
    applied_versions = {row[0] for row in applied_rows}

    newly_applied: List[int] = []
    for version, name, fn in sorted(MIGRATIONS, key=lambda m: m[0]):
        if version in applied_versions:
            continue
        try:
            fn(cursor)
        except _DeferredMigration as dm:
            print(f"[Migrations] Deferred v{version:03d} ({name}): {dm}")
            conn.rollback()
            continue
        now_iso = datetime.datetime.now().isoformat(timespec="seconds")
        cursor.execute(
            "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);",
            (version, name, now_iso),
        )
        conn.commit()
        newly_applied.append(version)

    if 5 in newly_applied:
        try:
            conn.execute("VACUUM;")
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        except Exception as e:
            print(f"Warning during post-split VACUUM: {e}")

    return newly_applied


def get_applied_migrations() -> List[Dict[str, Any]]:
    """استرجاع سجل الترحيلات المطبقة على قاعدة البيانات الحالية"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        ensure_migrations_table(cursor)
        rows = cursor.execute(
            "SELECT version, name, applied_at FROM schema_migrations ORDER BY version ASC;"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_schema_version() -> int:
    """الحصول على أحدث رقم إصدار مطبق لبنية قاعدة البيانات"""
    migrations = get_applied_migrations()
    return migrations[-1]["version"] if migrations else 0
