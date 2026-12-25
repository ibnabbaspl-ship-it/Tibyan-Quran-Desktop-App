# -*- coding: utf-8 -*-
"""
محرك التوفيق البنيوي الذاتي الآمن (Safe Declarative Schema Reconciler)
=======================================================================
مصدر الحقيقة الواحد لبنية قاعدة البيانات التشغيلية (repositories/canonical_schema.json):
- مسار سريع (< 2ms) بوضع القراءة فقط عند عدم وجود نواقص (صفر كتابة وصفر نسخ احتياطي).
- قاعدة الإضافة فقط (Strict Additive-Only): لا يحذف جدولاً ولا عموداً ولا سجلاً أبداً.
- نسخة احتياطية ذرية عبر SQLite Online Backup API + فحص PRAGMA integrity_check قبل أي تعديل.
- معاملات DDL ذرية حقيقية (isolation_level=None + BEGIN IMMEDIATE ... COMMIT / ROLLBACK).
- معالجة ذكية لقيود SQLite في ALTER TABLE ADD COLUMN (NOT NULL, CURRENT_TIMESTAMP, UNIQUE).
"""

import datetime
import hashlib
import json
import os
import re
import shutil
import sqlite3
import sys
from typing import Any, Dict, List, Optional, Tuple

DEFAULT_MANIFEST_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "canonical_schema.json")

REF_TABLES = frozenset({
    "ayah_roots_summary",
    "roots",
    "qiraat_records",
    "quran_mushaf",
    "quran_rub",
    "quran_hizb",
    "quran_juz",
    "quran_surahs",
})

EXCLUDED_TABLE_PREFIXES = ("sqlite_", "tmp_", "_tmp_", "bak_", "_bak_")
EXCLUDED_TABLE_SUFFIXES = ("_old", "_bak", "_tmp", "_backup")

NON_CONSTANT_DEFAULTS = frozenset({"CURRENT_TIMESTAMP", "CURRENT_DATE", "CURRENT_TIME"})

# أعمدة إضافية معروفة تُنشأ كسولاً في بعض المسارات ويجب ضمان وجودها دائماً في البيان المرجعي
GUARANTEED_EXTRA_COLUMNS: Dict[str, List[Dict[str, Any]]] = {
    "sessions": [
        {"name": "audio_note_path", "type": "TEXT", "notnull": 0, "dflt_value": None, "pk": 0},
        {"name": "track_id", "type": "INTEGER", "notnull": 0, "dflt_value": None, "pk": 0},
        {"name": "lesson_type", "type": "TEXT", "notnull": 0, "dflt_value": None, "pk": 0},
    ],
    "sheikhs": [
        {"name": "gender", "type": "TEXT", "notnull": 0, "dflt_value": "'ذكر'", "pk": 0},
    ],
    "students": [
        {"name": "assigned_track_id", "type": "INTEGER", "notnull": 0, "dflt_value": None, "pk": 0},
    ],
    "student_khatmahs": [
        {"name": "ghaiban_until_surah", "type": "TEXT", "notnull": 0, "dflt_value": None, "pk": 0},
        {"name": "ghaiban_until_ayah", "type": "INTEGER", "notnull": 0, "dflt_value": None, "pk": 0},
    ],
}


def _quote_ident(name: str) -> str:
    return '"' + str(name).replace('"', '""') + '"'


def _is_operational_table(name: str) -> bool:
    low = (name or "").lower()
    if not low or low in REF_TABLES:
        return False
    if any(low.startswith(p) for p in EXCLUDED_TABLE_PREFIXES):
        return False
    if any(low.endswith(s) for s in EXCLUDED_TABLE_SUFFIXES):
        return False
    return True


def _normalize_create_table_sql(sql: str) -> str:
    cleaned = re.sub(r"\s+", " ", (sql or "").strip())
    cleaned = re.sub(
        r"^CREATE\s+TABLE\s+(?!IF\s+NOT\s+EXISTS\b)",
        "CREATE TABLE IF NOT EXISTS ",
        cleaned,
        flags=re.IGNORECASE,
    )
    if not cleaned.endswith(";"):
        cleaned += ";"
    return cleaned


def _normalize_create_index_sql(sql: str) -> str:
    cleaned = re.sub(r"\s+", " ", (sql or "").strip())
    cleaned = re.sub(
        r"^CREATE\s+(UNIQUE\s+)?INDEX\s+(?!IF\s+NOT\s+EXISTS\b)",
        lambda m: f"CREATE {m.group(1) or ''}INDEX IF NOT EXISTS ",
        cleaned,
        flags=re.IGNORECASE,
    )
    if not cleaned.endswith(";"):
        cleaned += ";"
    return cleaned


def _compute_manifest_hash(tables: Dict[str, Any], indexes: Dict[str, Any]) -> str:
    canonical = json.dumps({"tables": tables, "indexes": indexes}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def extract_schema_from_connection(conn: sqlite3.Connection, include_guaranteed_extras: bool = True) -> Dict[str, Any]:
    """استخراج المخطط التشغيلي المطبّع من اتصال SQLite مع استبعاد الجداول المرجعية والداخلية."""
    cur = conn.cursor()
    tables: Dict[str, Any] = {}
    rows = cur.execute(
        "SELECT name, sql FROM sqlite_master WHERE type='table' AND sql IS NOT NULL ORDER BY name ASC;"
    ).fetchall()
    for r in rows:
        tname = r[0]
        tsql = r[1]
        if not _is_operational_table(tname):
            continue
        col_rows = cur.execute(f"PRAGMA table_info({_quote_ident(tname)});").fetchall()
        columns: List[Dict[str, Any]] = []
        existing_col_names = set()
        for c in col_rows:
            cname = c[1]
            existing_col_names.add(cname)
            columns.append({
                "name": cname,
                "type": (c[2] or "").strip(),
                "notnull": int(c[3] or 0),
                "dflt_value": c[4],
                "pk": int(c[5] or 0),
            })
        if include_guaranteed_extras and tname in GUARANTEED_EXTRA_COLUMNS:
            for extra in GUARANTEED_EXTRA_COLUMNS[tname]:
                if extra["name"] not in existing_col_names:
                    columns.append(dict(extra))
                    existing_col_names.add(extra["name"])
        tables[tname] = {
            "create_sql": _normalize_create_table_sql(tsql),
            "columns": columns,
        }

    indexes: Dict[str, Any] = {}
    idx_rows = cur.execute(
        "SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY name ASC;"
    ).fetchall()
    for r in idx_rows:
        iname, tbl_name, isql = r[0], r[1], r[2]
        if not _is_operational_table(tbl_name):
            continue
        if iname.startswith("sqlite_autoindex_"):
            continue
        norm_sql = _normalize_create_index_sql(isql)
        indexes[iname] = {
            "table": tbl_name,
            "unique": bool(re.match(r"^CREATE\s+UNIQUE\s+INDEX\b", norm_sql, flags=re.IGNORECASE)),
            "create_sql": norm_sql,
        }

    schema_hash = _compute_manifest_hash(tables, indexes)
    return {
        "manifest_version": 1,
        "schema_hash": schema_hash,
        "table_count": len(tables),
        "index_count": len(indexes),
        "tables": tables,
        "indexes": indexes,
    }


def export_canonical_schema(db_path: str, out_path: str = DEFAULT_MANIFEST_PATH) -> Dict[str, Any]:
    """توليد ملف canonical_schema.json الحتمي من قاعدة البيانات المرجعية."""
    if not os.path.exists(db_path):
        raise FileNotFoundError(f"قاعدة البيانات غير موجودة: {db_path}")
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=10.0)
    try:
        manifest = extract_schema_from_connection(conn, include_guaranteed_extras=True)
    finally:
        conn.close()

    # فحص استباقي لقيود الأعمدة المولدة STORED
    for tname, tdef in manifest["tables"].items():
        if re.search(r"\bGENERATED\s+ALWAYS\s+AS\b.*\bSTORED\b", tdef["create_sql"], flags=re.IGNORECASE):
            raise RuntimeError(f"الجدول {tname} يحتوي عموداً مولداً STORED غير مدعوم في ALTER TABLE بـ SQLite.")

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2, sort_keys=False)
        f.write("\n")
    return manifest


def load_canonical_schema(manifest_path: str = DEFAULT_MANIFEST_PATH) -> Dict[str, Any]:
    with open(manifest_path, "r", encoding="utf-8") as f:
        return json.load(f)


def compute_schema_diff(conn: sqlite3.Connection, manifest: Dict[str, Any]) -> Dict[str, Any]:
    """حساب الفرق بوضع القراءة فقط بين قاعدة البيانات الحية والمخطط المرجعي (Additive-Only)."""
    cur = conn.cursor()
    live_tables = {
        r[0]
        for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table';").fetchall()
    }
    live_indexes = {
        r[0]
        for r in cur.execute("SELECT name FROM sqlite_master WHERE type='index';").fetchall()
    }

    missing_tables: List[str] = []
    missing_columns: Dict[str, List[Dict[str, Any]]] = {}
    missing_indexes: List[str] = []

    for tname, tdef in manifest.get("tables", {}).items():
        if tname not in live_tables:
            missing_tables.append(tname)
            continue
        live_cols = {c[1] for c in cur.execute(f"PRAGMA table_info({_quote_ident(tname)});").fetchall()}
        m_cols = [col for col in tdef.get("columns", []) if col["name"] not in live_cols]
        if m_cols:
            missing_columns[tname] = m_cols

    for iname in manifest.get("indexes", {}):
        if iname not in live_indexes:
            missing_indexes.append(iname)

    has_diff = bool(missing_tables or missing_columns or missing_indexes)
    return {
        "has_diff": has_diff,
        "missing_tables": missing_tables,
        "missing_columns": missing_columns,
        "missing_indexes": missing_indexes,
    }


def _safe_default_for_type(col_type: str) -> str:
    t = (col_type or "").upper()
    if any(k in t for k in ("INT", "BOOL")):
        return "0"
    if any(k in t for k in ("REAL", "FLOA", "DOUB", "NUM", "DEC")):
        return "0.0"
    return "''"


def _build_add_column_sql(table_name: str, col: Dict[str, Any]) -> Tuple[str, Optional[str]]:
    """
    بناء أمر ALTER TABLE ADD COLUMN متوافق 100% مع قيود SQLite الصارمة.
    يرجع: (alter_sql, optional_backfill_sql)
    """
    qt = _quote_ident(table_name)
    qc = _quote_ident(col["name"])
    ctype = (col.get("type") or "TEXT").strip() or "TEXT"
    notnull = int(col.get("notnull") or 0)
    dflt = col.get("dflt_value")

    backfill_sql: Optional[str] = None
    dflt_str = None if dflt is None else str(dflt).strip()
    is_non_const = bool(
        dflt_str
        and (
            dflt_str.upper() in NON_CONSTANT_DEFAULTS
            or (dflt_str.startswith("(") and dflt_str.endswith(")"))
        )
    )

    if is_non_const:
        # SQLite ترفض القيم الافتراضية غير الثابتة في ALTER TABLE؛ نضيفه بـ DEFAULT NULL ثم نعبّئ الصفوف القائمة
        alter_sql = f"ALTER TABLE {qt} ADD COLUMN {qc} {ctype} DEFAULT NULL;"
        backfill_sql = f"UPDATE {qt} SET {qc} = {dflt_str} WHERE {qc} IS NULL;"
        return alter_sql, backfill_sql

    parts = [f"ALTER TABLE {qt} ADD COLUMN {qc} {ctype}"]
    if notnull:
        eff_default = dflt_str if dflt_str is not None else _safe_default_for_type(ctype)
        parts.append(f"NOT NULL DEFAULT {eff_default}")
    elif dflt_str is not None:
        parts.append(f"DEFAULT {dflt_str}")
    return " ".join(parts) + ";", None


def _create_pre_reconcile_backup(conn: sqlite3.Connection, keep: int = 5) -> Optional[str]:
    """أخذ نسخة احتياطية متسقة عبر SQLite Online Backup API مع التحقق من سلامتها قبل أي تعديل."""
    db_file = ""
    try:
        for row in conn.execute("PRAGMA database_list;").fetchall():
            if row[1] == "main":
                db_file = row[2] or ""
                break
    except Exception:
        db_file = ""

    if not db_file or db_file == ":memory:" or not os.path.exists(db_file):
        return None

    db_size = os.path.getsize(db_file)
    if db_size == 0:
        return None

    parent_dir = os.path.dirname(os.path.abspath(db_file))
    # مجلد النسخ الاحتياطية بجانب مجلد data/ أو داخل backups/pre_reconcile_backups/
    app_root = os.path.dirname(parent_dir) if os.path.basename(parent_dir).lower() == "data" else parent_dir
    bak_dir = os.path.join(app_root, "backups", "pre_reconcile_backups")
    os.makedirs(bak_dir, exist_ok=True)

    # فحص المساحة الحرة قبل النسخ
    try:
        free_bytes = shutil.disk_usage(bak_dir).free
        needed_bytes = max(int(db_size * 2.5), 10 * 1024 * 1024)
        if free_bytes < needed_bytes:
            raise RuntimeError(
                f"مساحة القرص غير كافية لأخذ نسخة أمان قبل ترقية البنية "
                f"(المتاح {free_bytes // (1024*1024)} MB، المطلوب {needed_bytes // (1024*1024)} MB)."
            )
    except RuntimeError:
        raise
    except Exception:
        pass

    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    bak_path = os.path.join(bak_dir, f"quran_tajweed_pre_reconcile_{ts}.db")
    dst_conn = sqlite3.connect(bak_path, timeout=15.0)
    try:
        conn.backup(dst_conn)
        ic = dst_conn.execute("PRAGMA integrity_check;").fetchone()[0]
        if ic != "ok":
            raise RuntimeError(f"فشل فحص سلامة النسخة الاحتياطية قبل التوفيق البنيوي: {ic}")
    finally:
        dst_conn.close()

    # تدوير النسخ القديمة للاحتفاظ بأحدث `keep` نسخ فقط
    try:
        existing = [
            os.path.join(bak_dir, f)
            for f in os.listdir(bak_dir)
            if f.startswith("quran_tajweed_pre_reconcile_") and f.endswith(".db")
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


def reconcile_schema(
    conn: sqlite3.Connection,
    manifest_path: str = DEFAULT_MANIFEST_PATH,
    dry_run: bool = False,
    create_backup: bool = True,
) -> Dict[str, Any]:
    """
    التوفيق البنيوي الذاتي الآمن (Additive-Only + Transactional DDL + Pre-Backup + Integrity Check).
    لا يحذف أي جدول أو عمود أو صف، ويخرج في < 2ms عند عدم وجود نواقص.
    """
    if not os.path.exists(manifest_path):
        return {"changed": False, "skipped": True, "reason": "manifest_not_found", "actions": [], "warnings": []}

    manifest = load_canonical_schema(manifest_path)
    diff = compute_schema_diff(conn, manifest)
    if not diff["has_diff"]:
        return {
            "changed": False,
            "schema_hash": manifest.get("schema_hash"),
            "actions": [],
            "warnings": [],
            "backup_path": None,
        }

    if dry_run:
        return {
            "changed": False,
            "dry_run": True,
            "schema_hash": manifest.get("schema_hash"),
            "diff": diff,
            "actions": [],
            "warnings": [],
            "backup_path": None,
        }

    # تأمين نسخة احتياطية موثّقة قبل أي تعديل DDL
    backup_path = _create_pre_reconcile_backup(conn) if create_backup else None

    actions: List[str] = []
    warnings: List[str] = []
    orig_iso = conn.isolation_level
    in_tx = False
    try:
        # إغلاق أي معاملة ضمنية مفتوحة قبل التبديل إلى وضع التحكم الصريح بالمعاملات
        if conn.in_transaction:
            conn.commit()
        conn.isolation_level = None
        conn.execute("PRAGMA busy_timeout = 15000;")
        conn.execute("BEGIN IMMEDIATE;")
        in_tx = True

        # 1. إنشاء الجداول الناقصة + ضمان الأعمدة الإضافية داخلها
        for tname in diff["missing_tables"]:
            tdef = manifest["tables"][tname]
            conn.execute(tdef["create_sql"])
            actions.append(f"CREATE TABLE {tname}")
            # التحقق إن كان في البيان أعمدة إضافية غير موجودة في نص CREATE TABLE الأصلي
            created_cols = {c[1] for c in conn.execute(f"PRAGMA table_info({_quote_ident(tname)});").fetchall()}
            for col in tdef.get("columns", []):
                if col["name"] not in created_cols:
                    alter_sql, backfill_sql = _build_add_column_sql(tname, col)
                    conn.execute(alter_sql)
                    if backfill_sql:
                        conn.execute(backfill_sql)
                    actions.append(f"ADD COLUMN {tname}.{col['name']}")

        # 2. إضافة الأعمدة الناقصة للجداول القائمة
        for tname, cols in diff["missing_columns"].items():
            for col in cols:
                alter_sql, backfill_sql = _build_add_column_sql(tname, col)
                conn.execute(alter_sql)
                if backfill_sql:
                    conn.execute(backfill_sql)
                actions.append(f"ADD COLUMN {tname}.{col['name']}")

        # 3. إنشاء الفهارس الناقصة (مع حماية الفهارس الفريدة ضد تكرار بيانات مستخدم قديم)
        for iname in diff["missing_indexes"]:
            idef = manifest["indexes"][iname]
            isql = idef["create_sql"]
            try:
                conn.execute(isql)
                actions.append(f"CREATE INDEX {iname}")
            except sqlite3.IntegrityError as ie:
                if idef.get("unique"):
                    non_unique_sql = re.sub(
                        r"^CREATE\s+UNIQUE\s+INDEX\b",
                        "CREATE INDEX",
                        isql,
                        flags=re.IGNORECASE,
                    )
                    conn.execute(non_unique_sql)
                    warnings.append(f"أُنشئ الفهرس {iname} غير فريد لوجود تكرارات تاريخية في بيانات المستخدم ({ie}).")
                    actions.append(f"CREATE INDEX (non-unique fallback) {iname}")
                else:
                    raise

        # 4. فحص السلامة الصارم قبل الاعتماد (COMMIT)
        ic = conn.execute("PRAGMA integrity_check;").fetchone()[0]
        if ic != "ok":
            raise RuntimeError(f"فشل PRAGMA integrity_check بعد التوفيق البنيوي: {ic}")
        fk_errors = conn.execute("PRAGMA foreign_key_check;").fetchall()
        if fk_errors:
            raise RuntimeError(f"فشل PRAGMA foreign_key_check بعد التوفيق البنيوي ({len(fk_errors)} مخالفة).")

        conn.execute("COMMIT;")
        in_tx = False
    except Exception as exc:
        if in_tx:
            try:
                conn.execute("ROLLBACK;")
            except Exception:
                pass
        raise RuntimeError(
            f"فشل التوفيق البنيوي الذاتي وتم التراجع الكامل (ROLLBACK) دون مساس ببياناتك. "
            f"النسخة الاحتياطية: {backup_path or 'لا توجد'}. السبب: {exc}"
        ) from exc
    finally:
        try:
            conn.isolation_level = orig_iso
        except Exception:
            pass

    return {
        "changed": bool(actions),
        "schema_hash": manifest.get("schema_hash"),
        "actions": actions,
        "warnings": warnings,
        "backup_path": backup_path,
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="أداة إدارة المخطط المرجعي والتوفيق البنيوي الذاتي لمقرأة التبيان")
    parser.add_argument("--export-manifest", metavar="DB_PATH", help="توليد repositories/canonical_schema.json من قاعدة البيانات")
    parser.add_argument("--out", default=DEFAULT_MANIFEST_PATH, help="مسار حفظ المخطط المرجعي")
    parser.add_argument("--check", metavar="DB_PATH", help="فحص الفروقات (Dry-Run) على قاعدة بيانات دون تعديلها")
    parser.add_argument("--reconcile", metavar="DB_PATH", help="تشغيل التوفيق الآمن على قاعدة بيانات")
    args = parser.parse_args()

    if args.export_manifest:
        m = export_canonical_schema(args.export_manifest, args.out)
        print(f"[✓] تم توليد المخطط المرجعي: {args.out}")
        print(f"    الجداول: {m['table_count']} | الفهارس: {m['index_count']} | SHA-256: {m['schema_hash'][:16]}...")
    elif args.check:
        c = sqlite3.connect(args.check, timeout=10.0)
        try:
            res = reconcile_schema(c, manifest_path=args.out, dry_run=True, create_backup=False)
            print(json.dumps(res, ensure_ascii=False, indent=2))
        finally:
            c.close()
    elif args.reconcile:
        c = sqlite3.connect(args.reconcile, timeout=15.0)
        try:
            res = reconcile_schema(c, manifest_path=args.out, dry_run=False, create_backup=True)
            print(json.dumps(res, ensure_ascii=False, indent=2))
        finally:
            c.close()
    else:
        parser.print_help()
