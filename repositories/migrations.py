# -*- coding: utf-8 -*-
"""
محرك ترحيل قواعد البيانات المرقّم (Versioned DB Migrations Engine)
يضمن تتبع إصدارات بنية قاعدة البيانات وتطبيق التحديثات المستقبلية بأمان وتكرارية (Idempotent)
"""

import datetime
import sqlite3
import uuid
from typing import Any, Callable, Dict, List, Tuple

from repositories.core import get_connection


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


MIGRATIONS: List[Tuple[int, str, Callable[[sqlite3.Cursor], None]]] = [
    (1, "v001_initial_schema_baseline", _m001_baseline),
    (2, "v002_performance_indexes", _m002_performance_indexes),
    (3, "v003_sheikh_pin_auth", _m003_sheikh_pin_auth),
    (4, "v004_sync_uuids", _m004_sync_uuids),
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
        fn(cursor)
        now_iso = datetime.datetime.now().isoformat(timespec="seconds")
        cursor.execute(
            "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);",
            (version, name, now_iso),
        )
        conn.commit()
        newly_applied.append(version)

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
