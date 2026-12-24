# -*- coding: utf-8 -*-
"""
محرك ترحيل قواعد البيانات المرقّم (Versioned DB Migrations Engine)
يضمن تتبع إصدارات بنية قاعدة البيانات وتطبيق التحديثات المستقبلية بأمان وتكرارية (Idempotent)
"""

import datetime
import os
import shutil
import sqlite3
import uuid
from typing import Any, Callable, Dict, List, Optional, Tuple

from repositories.core import get_connection, get_resolved_reference_db_path

REF_TABLES = (
    "ayah_roots_summary",
    "roots",
    "qiraat_records",
    "quran_mushaf",
    "quran_rub",
    "quran_hizb",
    "quran_juz",
    "quran_surahs",
)

class _DeferredMigration(Exception):
    """استثناء داخلي لتأجيل الترحيل دون تسجيله كذباً في schema_migrations"""

def _verify_reference_db_healthy(ref_path: str) -> None:
    """التحقق الصارم من وجود وسلامة واكتمال الجداول المرجعية الثمانية في quran_reference.db"""
    if not ref_path or not os.path.exists(ref_path):
        raise _DeferredMigration("quran_reference.db غير موجودة حالياً؛ تم تأجيل الترحيل بأمان.")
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

def _create_internal_pre_migration_backup(conn: sqlite3.Connection, tag: str, keep: int = 3) -> Optional[str]:
    """أخذ نسخة أمان داخلية متسقة عبر SQLite Online Backup API مع فحص integrity_check وتدوير النسخ القديمة"""
    from repositories.core import AUTO_BACKUP_DIR, DB_PATH

    bak_dir = AUTO_BACKUP_DIR if os.path.isdir(AUTO_BACKUP_DIR) else os.path.dirname(os.path.abspath(DB_PATH))
    os.makedirs(bak_dir, exist_ok=True)
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    prefix = f"quran_tajweed_{tag}_"
    bak_path = os.path.join(bak_dir, f"{prefix}{ts}.db")
    dst_bak = sqlite3.connect(bak_path, timeout=10.0)
    try:
        conn.backup(dst_bak)
        ic = dst_bak.execute("PRAGMA integrity_check;").fetchone()[0]
        if ic != "ok":
            raise RuntimeError(f"النسخة الاحتياطية ({tag}) لم تجتز integrity_check: {ic}")
    finally:
        dst_bak.close()

    try:
        existing = [
            os.path.join(bak_dir, f) for f in os.listdir(bak_dir)
            if f.startswith(prefix) and f.endswith(".db")
        ]
        existing.sort(key=os.path.getmtime)
        while len(existing) > keep:
            oldest = existing.pop(0)
            try:
                os.remove(oldest)
            except OSError:
                pass
    except Exception:
        pass
    return bak_path

def _drop_reference_tables_safely(cursor: sqlite3.Cursor) -> bool:
    """حذف الجداول المرجعية الثمانية من quran_tajweed.db بعد التحقق الكامل وأخذ نسخة أمان. يرجع True إن حُذفت جداول."""
    existing_ref = [
        r[0]
        for r in cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table';"
        ).fetchall()
        if r[0] in REF_TABLES
    ]
    if not existing_ref:
        return False

    ref_path = get_resolved_reference_db_path()
    _verify_reference_db_healthy(ref_path)

    all_tables = [
        r[0]
        for r in cursor.execute("SELECT name FROM sqlite_master WHERE type='table';").fetchall()
        if r[0] not in REF_TABLES and not r[0].startswith("sqlite_")
    ]
    for utbl in all_tables:
        for fk in cursor.execute(f"PRAGMA foreign_key_list([{utbl}]);").fetchall():
            if fk[2] in REF_TABLES:
                raise RuntimeError(f"تعذر فصل {fk[2]} لوجود قيد FOREIGN KEY من جدول المستخدمين {utbl}")

    _create_internal_pre_migration_backup(cursor.connection, "pre_v005", keep=3)

    for tbl in REF_TABLES:
        cursor.execute(f"DROP TABLE IF EXISTS [{tbl}];")
    return True

def _m005_split_reference_db(cursor: sqlite3.Cursor) -> None:
    """فصل الجداول المرجعية القرآنية الثابتة عن قاعدة بيانات المقرئين والطلاب بعد التحقق الكامل وأخذ نسخة أمان"""
    _drop_reference_tables_safely(cursor)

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

def _norm_surah_key(name: str) -> str:
    s = (name or "").strip()
    if s.startswith("سورة "):
        s = s[5:].strip()
    return s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه")

def _m007_compact_sessions_and_dedup_indexes(cursor: sqlite3.Cursor) -> None:
    """
    حذف الفهارس المكررة على sessions وتقليص التكرار المطابق حرفياً فقط في rub_start_text و ayah_text
    مع الحفاظ التام على أي نص مخصص (صفر فقدان بيانات) وتوفير ~6–8 MB في القواعد الكبيرة.
    """
    # 1. حذف الفهارس الثلاثة مكررة البادئة (مغطاة بالفهارس المركبة)
    cursor.execute("DROP INDEX IF EXISTS idx_sessions_student_id;")
    cursor.execute("DROP INDEX IF EXISTS idx_sessions_date;")
    cursor.execute("DROP INDEX IF EXISTS idx_sessions_passage_status;")

    # 2. فحص توفر القاعدة المرجعية قبل تنظيف النصوص المكررة
    ref_path = get_resolved_reference_db_path()
    if not ref_path or not os.path.exists(ref_path):
        return
    try:
        _verify_reference_db_healthy(ref_path)
    except Exception as e:
        print(f"[Migrations] v007 skipped text dedup (ref DB unavailable): {e}")
        return

    # 3. التحقق من وجود صفوف بها نصوص قابلة للتنظيف قبل أخذ نسخة الأمان
    has_candidates = cursor.execute(
        "SELECT 1 FROM sessions WHERE rub_start_text IS NOT NULL OR ayah_text IS NOT NULL LIMIT 1;"
    ).fetchone()
    if not has_candidates:
        return

    _create_internal_pre_migration_backup(cursor.connection, "pre_v007", keep=2)

    ref_conn = sqlite3.connect(f"file:{ref_path}?mode=ro", uri=True, timeout=15.0)
    try:
        rub_map: Dict[int, str] = {}
        for r_ov, r_txt in ref_conn.execute(
            "SELECT rub_overall, start_text FROM quran_rub WHERE rub_overall IS NOT NULL;"
        ).fetchall():
            if r_ov is not None and r_txt is not None:
                rub_map[int(r_ov)] = r_txt.strip()

        mushaf_by_num: Dict[Tuple[int, int], str] = {}
        mushaf_by_norm: Dict[Tuple[str, int], str] = {}
        for s_num, s_name, a_num, a_txt in ref_conn.execute(
            "SELECT surah_number, surah_name, ayah_number, ayah_text FROM quran_mushaf;"
        ).fetchall():
            if a_num is None or a_txt is None:
                continue
            a_i = int(a_num)
            t_clean = a_txt.strip()
            if s_num is not None:
                mushaf_by_num[(int(s_num), a_i)] = t_clean
            if s_name:
                mushaf_by_norm[(_norm_surah_key(s_name), a_i)] = t_clean
    finally:
        ref_conn.close()

    from repositories.quran_albahes_repo import clean_surah_name

    rows = cursor.execute(
        "SELECT id, surah, from_verse, rub_overall, rub_start_text, ayah_text "
        "FROM sessions WHERE rub_start_text IS NOT NULL OR ayah_text IS NOT NULL;"
    ).fetchall()

    clear_both: List[Tuple[int]] = []
    clear_rub_only: List[Tuple[int]] = []
    clear_ayah_only: List[Tuple[int]] = []

    for r in rows:
        sid = r[0]
        surah = r[1]
        from_v = r[2]
        rub_ov = r[3]
        r_txt = r[4]
        a_txt = r[5]

        can_clear_rub = False
        if r_txt is not None and rub_ov is not None:
            try:
                ref_rub = rub_map.get(int(rub_ov))
                if ref_rub is not None and (r_txt.strip() == "" or r_txt.strip() == ref_rub):
                    can_clear_rub = True
            except (ValueError, TypeError):
                pass

        can_clear_ayah = False
        if a_txt is not None and surah and from_v is not None:
            try:
                v_i = int(from_v)
                s_num, s_clean = clean_surah_name(surah)
                ref_ayah = None
                if s_num is not None:
                    ref_ayah = mushaf_by_num.get((int(s_num), v_i))
                if ref_ayah is None and s_clean:
                    ref_ayah = mushaf_by_norm.get((_norm_surah_key(s_clean), v_i))
                if ref_ayah is not None and (a_txt.strip() == "" or a_txt.strip() == ref_ayah):
                    can_clear_ayah = True
            except (ValueError, TypeError):
                pass

        if can_clear_rub and can_clear_ayah:
            clear_both.append((sid,))
        elif can_clear_rub:
            clear_rub_only.append((sid,))
        elif can_clear_ayah:
            clear_ayah_only.append((sid,))

    if clear_both:
        cursor.executemany("UPDATE sessions SET rub_start_text = NULL, ayah_text = NULL WHERE id = ?;", clear_both)
    if clear_rub_only:
        cursor.executemany("UPDATE sessions SET rub_start_text = NULL WHERE id = ?;", clear_rub_only)
    if clear_ayah_only:
        cursor.executemany("UPDATE sessions SET ayah_text = NULL WHERE id = ?;", clear_ayah_only)

def safe_vacuum_and_checkpoint(
    conn: sqlite3.Connection,
    force: bool = False,
    min_freelist_bytes: int = 1_048_576,
    min_dead_ratio: float = 0.20,
    min_ratio_bytes: int = 524_288,
) -> Dict[str, Any]:
    """
    ضغط وتقليص آمن لقاعدة البيانات بوضع autocommit (isolation_level=None) مع فحص مساحة القرص
    وتصفير ملف WAL قبل وبعد VACUUM وتفعيل auto_vacuum=INCREMENTAL للمستقبل.
    """
    result: Dict[str, Any] = {
        "vacuumed": False,
        "skipped_reason": None,
        "before_bytes": 0,
        "after_bytes": 0,
        "freelist_before": 0,
        "freelist_after": 0,
    }
    try:
        db_list = conn.execute("PRAGMA database_list;").fetchall()
        db_file = ""
        for row in db_list:
            if row[1] == "main":
                db_file = row[2] or ""
                break

        page_count = conn.execute("PRAGMA page_count;").fetchone()[0]
        page_size = conn.execute("PRAGMA page_size;").fetchone()[0]
        freelist_count = conn.execute("PRAGMA freelist_count;").fetchone()[0]
        auto_vacuum = conn.execute("PRAGMA auto_vacuum;").fetchone()[0]

        reclaimable_bytes = freelist_count * page_size
        dead_ratio = freelist_count / max(page_count, 1)
        before_bytes = os.path.getsize(db_file) if db_file and os.path.exists(db_file) else (page_count * page_size)

        result["before_bytes"] = before_bytes
        result["freelist_before"] = freelist_count

        should_vacuum = (
            force
            or (reclaimable_bytes >= min_freelist_bytes)
            or (dead_ratio >= min_dead_ratio and reclaimable_bytes >= min_ratio_bytes)
        )
        if not should_vacuum:
            if auto_vacuum == 2 and freelist_count > 0:
                try:
                    conn.execute("PRAGMA incremental_vacuum(64);")
                except Exception:
                    pass
            result["skipped_reason"] = "below_threshold"
            result["after_bytes"] = before_bytes
            result["freelist_after"] = freelist_count
            return result

        # التحقق من توفر مساحة حرة كافية على القرص (2.5x حجم الملف)
        if db_file and os.path.exists(db_file):
            disk_dir = os.path.dirname(os.path.abspath(db_file)) or "."
            free_space = shutil.disk_usage(disk_dir).free
            required_space = max(int(before_bytes * 2.5), 10 * 1024 * 1024)
            if free_space < required_space:
                result["skipped_reason"] = "insufficient_disk_space"
                print(f"[Migrations] Skipped VACUUM: low disk space ({free_space} < {required_space})")
                return result

        if conn.in_transaction:
            conn.commit()

        orig_iso = conn.isolation_level
        try:
            conn.isolation_level = None
            chk_pre = conn.execute("PRAGMA wal_checkpoint(TRUNCATE);").fetchone()
            if chk_pre and chk_pre[0] != 0:
                print(f"[Migrations] Warning: pre-VACUUM wal_checkpoint busy={chk_pre[0]}, continuing cautiously.")

            if auto_vacuum != 2:
                conn.execute("PRAGMA auto_vacuum = INCREMENTAL;")

            conn.execute("VACUUM;")
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            qc = conn.execute("PRAGMA quick_check;").fetchone()[0]
            if qc != "ok":
                print(f"[Migrations] Warning: post-VACUUM quick_check returned {qc}")
            result["vacuumed"] = True
        finally:
            conn.isolation_level = orig_iso

        result["freelist_after"] = conn.execute("PRAGMA freelist_count;").fetchone()[0]
        result["after_bytes"] = os.path.getsize(db_file) if db_file and os.path.exists(db_file) else before_bytes
        print(
            f"[Migrations] Compacted DB: {before_bytes / 1048576:.2f} MB -> "
            f"{result['after_bytes'] / 1048576:.2f} MB "
            f"(freelist {freelist_count} -> {result['freelist_after']})"
        )
    except Exception as e:
        result["skipped_reason"] = f"error: {e}"
        print(f"[Migrations] Warning during safe_vacuum_and_checkpoint: {e}")
    return result

MIGRATIONS: List[Tuple[int, str, Callable[[sqlite3.Cursor], None]]] = [
    (1, "v001_initial_schema_baseline", _m001_baseline),
    (2, "v002_performance_indexes", _m002_performance_indexes),
    (3, "v003_sheikh_pin_auth", _m003_sheikh_pin_auth),
    (4, "v004_sync_uuids", _m004_sync_uuids),
    (5, "v005_split_reference_db", _m005_split_reference_db),
    (6, "v006_institutional_archive", _m006_institutional_archive),
    (7, "v007_compact_sessions_and_dedup_indexes", _m007_compact_sessions_and_dedup_indexes),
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
    """تطبيق كافة الترحيلات غير المنفذة بالترتيب التسلسلي مع شفاء ذاتي وضغط آمن مبني على الحالة الفعلية"""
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

    # الشفاء الذاتي المبني على الحالة الفعلية (State-Based Self-Healing):
    # حتى لو كان v005 مسجلاً مسبقاً، نتحقق إن كانت الجداول المرجعية قد عادت لأي سبب ونفصلها بأمان
    healed_ref_tables = False
    try:
        healed_ref_tables = _drop_reference_tables_safely(cursor)
        if healed_ref_tables:
            conn.commit()
            print("[Migrations] Self-healed leftover reference tables from quran_tajweed.db.")
    except _DeferredMigration:
        conn.rollback()
    except Exception as e:
        conn.rollback()
        print(f"[Migrations] Warning during self-healing reference split: {e}")

    # ضغط وتقليص آمن عند تطبيق v005/v007 أو شفاء الجداول المرجعية أو تجاوز freelist عتبة الهدر
    force_compact = (5 in newly_applied) or (7 in newly_applied) or healed_ref_tables
    safe_vacuum_and_checkpoint(conn, force=force_compact)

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
