# -*- coding: utf-8 -*-
"""
محرك المزامنة الذكي بالدمج التزايدي بين الأجهزة (Smart Record-Level Merge Engine)
يدعم العمل المحلي أولاً (Offline-First) والدمج الآمن للسجلات بين الديسكتوب والتابلت دون فقدان أي تاريخ أو جلسة.
"""

import datetime
import os
import sqlite3
import uuid
from typing import Any, Dict, List, Optional

from repositories.core import DB_PATH, create_automatic_startup_backup, get_connection
from repositories.migrations import run_migrations


def _ensure_sync_uuids(conn: sqlite3.Connection) -> None:
    """ضمان امتلاك كافة السجلات الجديدة لبصمة sync_uuid ووقت التعديل قبل التصدير أو الدمج"""
    run_migrations(conn)
    cur = conn.cursor()
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    for tbl in ("sheikhs", "students", "sessions", "ijazahs"):
        rows = cur.execute(f"SELECT id FROM {tbl} WHERE sync_uuid IS NULL OR TRIM(sync_uuid) = '';").fetchall()
        for r in rows:
            cur.execute(
                f"UPDATE {tbl} SET sync_uuid = ?, updated_at = COALESCE(updated_at, ?) WHERE id = ?;",
                (str(uuid.uuid4()), now_iso, r[0]),
            )
    conn.commit()


def export_sync_bundle(sheikh_id: Optional[int] = None) -> Dict[str, Any]:
    """تصدير حزمة مزامنة ذكية بصيغة JSON تحوي بصمات السجلات وتستثني تجزئة كلمات المرور"""
    conn = get_connection()
    try:
        _ensure_sync_uuids(conn)
        cur = conn.cursor()

        if sheikh_id:
            sheikhs = [dict(r) for r in cur.execute("SELECT * FROM sheikhs WHERE id = ?;", (sheikh_id,)).fetchall()]
            students = [
                dict(r)
                for r in cur.execute(
                    """SELECT * FROM students
                       WHERE assigned_sheikh_id = ?
                          OR id IN (SELECT DISTINCT student_id FROM sessions WHERE sheikh_id = ?)
                          OR id IN (SELECT DISTINCT student_id FROM ijazahs WHERE sheikh_id = ?);""",
                    (sheikh_id, sheikh_id, sheikh_id),
                ).fetchall()
            ]
            sessions = [dict(r) for r in cur.execute("SELECT * FROM sessions WHERE sheikh_id = ?;", (sheikh_id,)).fetchall()]
            ijazahs = [dict(r) for r in cur.execute("SELECT * FROM ijazahs WHERE sheikh_id = ?;", (sheikh_id,)).fetchall()]
        else:
            sheikhs = [dict(r) for r in cur.execute("SELECT * FROM sheikhs;").fetchall()]
            students = [dict(r) for r in cur.execute("SELECT * FROM students;").fetchall()]
            sessions = [dict(r) for r in cur.execute("SELECT * FROM sessions;").fetchall()]
            ijazahs = [dict(r) for r in cur.execute("SELECT * FROM ijazahs;").fetchall()]

        for sh in sheikhs:
            sh.pop("pin_hash", None)

        return {
            "bundle_version": 2,
            "scoped_sheikh_id": sheikh_id,
            "exported_at": datetime.datetime.now().isoformat(timespec="seconds"),
            "sheikhs": sheikhs,
            "students": students,
            "sessions": sessions,
            "ijazahs": ijazahs,
        }
    finally:
        conn.close()


def _upsert_row(cur: sqlite3.Cursor, table: str, row_id: int, data: Dict[str, Any], allowed_cols: List[str]) -> None:
    cols = [c for c in allowed_cols if c in data and c != "id"]
    if not cols:
        return
    assignments = ", ".join(f"{c} = ?" for c in cols)
    vals = [data[c] for c in cols] + [row_id]
    cur.execute(f"UPDATE {table} SET {assignments} WHERE id = ?;", vals)


def _insert_row(cur: sqlite3.Cursor, table: str, data: Dict[str, Any], allowed_cols: List[str]) -> int:
    cols = [c for c in allowed_cols if c in data and c != "id"]
    placeholders = ", ".join("?" for _ in cols)
    col_names = ", ".join(cols)
    vals = [data[c] for c in cols]
    cur.execute(f"INSERT INTO {table} ({col_names}) VALUES ({placeholders});", vals)
    return cur.lastrowid


def merge_sync_bundle(bundle: Dict[str, Any]) -> Dict[str, Any]:
    """
    دمج حزمة مزامنة قادمة من جهاز آخر داخل معاملة ذرية واحدة مع أخذ نسخة احتياطية قبل الدمج.
    يحافظ على كافة الجلسات والتواريخ المختلفة بين الجهازين دون أي فقدان.
    """
    if not isinstance(bundle, dict) or "students" not in bundle or "sessions" not in bundle:
        raise ValueError("صيغة حزمة المزامنة غير صالحة")

    db_path = os.environ.get("QURAN_DB_PATH", DB_PATH)
    backup_path = create_automatic_startup_backup()
    if os.path.exists(db_path) and os.path.getsize(db_path) > 0 and not backup_path:
        raise RuntimeError("تعذر أخذ نسخة احتياطية أمانية قبل الدمج؛ تم إيقاف المزامنة لحماية البيانات.")

    conn = get_connection()
    _ensure_sync_uuids(conn)
    stats = {
        "status": "success",
        "backup_created": bool(backup_path),
        "sheikhs_added": 0,
        "students_added": 0,
        "students_updated": 0,
        "sessions_added": 0,
        "sessions_updated": 0,
        "ijazahs_added": 0,
    }

    try:
        cur = conn.cursor()

        def table_cols(tbl: str) -> List[str]:
            return [r[1] for r in cur.execute(f"PRAGMA table_info({tbl});").fetchall()]

        sheikh_cols = [c for c in table_cols("sheikhs") if c != "pin_hash"]
        student_cols = table_cols("students")
        session_cols = table_cols("sessions")
        ijazah_cols = table_cols("ijazahs")

        # 1. خريطة ربط المشايخ (remote_id -> local_id)
        sheikh_id_map: Dict[int, int] = {}
        for r_sh in bundle.get("sheikhs", []):
            r_id = r_sh.get("id")
            suuid = r_sh.get("sync_uuid")
            local = None
            if suuid:
                local = cur.execute("SELECT * FROM sheikhs WHERE sync_uuid = ?;", (suuid,)).fetchone()
            if not local and r_sh.get("name"):
                local = cur.execute("SELECT * FROM sheikhs WHERE name = ?;", (r_sh["name"],)).fetchone()
            if local:
                sheikh_id_map[r_id] = local["id"]
                if (r_sh.get("updated_at") or "") > (local["updated_at"] or ""):
                    _upsert_row(cur, "sheikhs", local["id"], r_sh, sheikh_cols)
            else:
                new_id = _insert_row(cur, "sheikhs", r_sh, sheikh_cols)
                if r_id is not None:
                    sheikh_id_map[r_id] = new_id
                stats["sheikhs_added"] += 1

        # 2. خريطة ربط الطلاب (remote_id -> local_id)
        student_id_map: Dict[int, int] = {}
        for r_stu in bundle.get("students", []):
            r_id = r_stu.get("id")
            suuid = r_stu.get("sync_uuid")
            stu_copy = dict(r_stu)
            if stu_copy.get("assigned_sheikh_id") in sheikh_id_map:
                stu_copy["assigned_sheikh_id"] = sheikh_id_map[stu_copy["assigned_sheikh_id"]]
            stu_copy["assigned_track_id"] = None  # تصفير مرجع الحلقة المحلي لتفادي تضارب مفاتيح الحلقات

            local = None
            if suuid:
                local = cur.execute("SELECT * FROM students WHERE sync_uuid = ?;", (suuid,)).fetchone()
            if not local and stu_copy.get("student_number"):
                local = cur.execute(
                    "SELECT * FROM students WHERE student_number = ? AND name = ?;",
                    (stu_copy["student_number"], stu_copy.get("name")),
                ).fetchone()

            if local:
                student_id_map[r_id] = local["id"]
                if bundle.get("scoped_sheikh_id") and local["assigned_sheikh_id"]:
                    stu_copy["assigned_sheikh_id"] = local["assigned_sheikh_id"]
                if (stu_copy.get("updated_at") or "") > (local["updated_at"] or ""):
                    _upsert_row(cur, "students", local["id"], stu_copy, student_cols)
                    stats["students_updated"] += 1
            else:
                new_id = _insert_row(cur, "students", stu_copy, student_cols)
                if r_id is not None:
                    student_id_map[r_id] = new_id
                stats["students_added"] += 1

        # 3. دمج الجلسات والتواريخ (الإثنين + الثلاثاء معاً دون ضياع)
        for r_sess in bundle.get("sessions", []):
            sess_copy = dict(r_sess)
            r_stu_id = sess_copy.get("student_id")
            if r_stu_id not in student_id_map:
                continue
            local_stu_id = student_id_map[r_stu_id]
            sess_copy["student_id"] = local_stu_id
            if sess_copy.get("sheikh_id") in sheikh_id_map:
                sess_copy["sheikh_id"] = sheikh_id_map[sess_copy["sheikh_id"]]
            sess_copy["appointment_id"] = None
            sess_copy["track_id"] = None

            suuid = sess_copy.get("sync_uuid")
            sdate = sess_copy.get("session_date")
            local = None
            if suuid:
                local = cur.execute("SELECT * FROM sessions WHERE sync_uuid = ?;", (suuid,)).fetchone()
            if not local and sdate:
                local = cur.execute(
                    """SELECT * FROM sessions
                       WHERE student_id = ?
                         AND COALESCE(sheikh_id, 0) = COALESCE(?, 0)
                         AND session_date = ?
                         AND COALESCE(qari, '') = COALESCE(?, '')
                         AND COALESCE(rawi, '') = COALESCE(?, '')
                         AND COALESCE(tareeq, '') = COALESCE(?, '');""",
                    (
                        local_stu_id,
                        sess_copy.get("sheikh_id"),
                        sdate,
                        sess_copy.get("qari") or "",
                        sess_copy.get("rawi") or "",
                        sess_copy.get("tareeq") or "",
                    ),
                ).fetchone()

            if local:
                # هرم الأولوية الصارم: الحضور/التلاوة (3) > العذر (2) > الغياب (1)
                # لا يُحتكم للتوقيت الأحدث إلا عند تساوي المرتبة فقط
                local_rank = _session_priority_rank(local)
                remote_rank = _session_priority_rank(sess_copy)
                remote_newer = (sess_copy.get("updated_at") or "") > (local["updated_at"] or "")
                should_update = (remote_rank > local_rank) or (remote_rank == local_rank and remote_newer)
                if should_update:
                    _upsert_row(cur, "sessions", local["id"], sess_copy, session_cols)
                    stats["sessions_updated"] += 1
            else:
                _insert_row(cur, "sessions", sess_copy, session_cols)
                stats["sessions_added"] += 1

        # 4. دمج الإجازات
        for r_ij in bundle.get("ijazahs", []):
            ij_copy = dict(r_ij)
            r_stu_id = ij_copy.get("student_id")
            if r_stu_id not in student_id_map:
                continue
            ij_copy["student_id"] = student_id_map[r_stu_id]
            if ij_copy.get("sheikh_id") in sheikh_id_map:
                ij_copy["sheikh_id"] = sheikh_id_map[ij_copy["sheikh_id"]]
            ij_copy["sanad_id"] = None
            ij_copy["frame_id"] = None

            suuid = ij_copy.get("sync_uuid")
            local = cur.execute("SELECT * FROM ijazahs WHERE sync_uuid = ?;", (suuid,)).fetchone() if suuid else None
            if not local:
                _insert_row(cur, "ijazahs", ij_copy, ijazah_cols)
                stats["ijazahs_added"] += 1

        conn.commit()
        return stats
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _session_priority_rank(row: Any) -> int:
    """حساب مرتبة الأولوية للجلسة: الحضور/التلاوة (3) > العذر (2) > الغياب التلقائي/بدون عذر (1)."""
    def _val(key: str) -> str:
        try:
            v = row[key] if isinstance(row, sqlite3.Row) else row.get(key)
            return str(v or "").strip()
        except Exception:
            return ""

    status = _val("attendance_status").lower()
    surah = _val("surah")
    reason = _val("absence_reason")
    if status == "present" or bool(surah):
        return 3
    if status == "excused" or (status == "absent" and bool(reason) and "بدون عذر" not in reason):
        return 2
    return 1


LOCKOUT_STAGE_MINUTES = {1: 60, 2: 180, 3: 1440}


def _ensure_sync_lockout_table(cur: sqlite3.Cursor) -> None:
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS sync_lockouts (
            scope_key TEXT PRIMARY KEY,
            failed_count INTEGER NOT NULL DEFAULT 0,
            stage INTEGER NOT NULL DEFAULT 0,
            locked_until TEXT,
            last_failed_at TEXT
        );
        """
    )


def get_sync_lockout_status(scope_key: str, now_dt: Optional[datetime.datetime] = None) -> Dict[str, Any]:
    """قراءة حالة القفل التصاعدي للمزامنة وحساب الثواني المتبقية."""
    now = now_dt or datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    conn = get_connection()
    try:
        cur = conn.cursor()
        _ensure_sync_lockout_table(cur)
        conn.commit()
        row = cur.execute("SELECT * FROM sync_lockouts WHERE scope_key = ?;", (scope_key,)).fetchone()
        if not row:
            return {"locked": False, "failed_count": 0, "stage": 0, "remaining_seconds": 0, "locked_until": None}
        locked_until_str = row["locked_until"]
        remaining = 0
        is_locked = False
        if locked_until_str:
            try:
                until_dt = datetime.datetime.fromisoformat(locked_until_str)
                diff = int((until_dt - now).total_seconds())
                if diff > 0:
                    is_locked = True
                    remaining = diff
            except Exception:
                pass
        return {
            "locked": is_locked,
            "failed_count": int(row["failed_count"] or 0),
            "stage": int(row["stage"] or 0),
            "remaining_seconds": remaining,
            "locked_until": locked_until_str if is_locked else None,
        }
    finally:
        conn.close()


def record_sync_failure(scope_key: str, now_dt: Optional[datetime.datetime] = None) -> Dict[str, Any]:
    """تسجيل محاولة مزامنة فاشلة وتطبيق القفل التصاعدي: 5 أخطاء ← 60 دقيقة ← 3 ساعات ← 24 ساعة."""
    now = now_dt or datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    now_iso = now.isoformat()
    conn = get_connection()
    try:
        cur = conn.cursor()
        _ensure_sync_lockout_table(cur)
        row = cur.execute("SELECT * FROM sync_lockouts WHERE scope_key = ?;", (scope_key,)).fetchone()
        if not row:
            cur.execute(
                "INSERT INTO sync_lockouts (scope_key, failed_count, stage, locked_until, last_failed_at) VALUES (?, 1, 0, NULL, ?);",
                (scope_key, now_iso),
            )
            conn.commit()
            return {"locked": False, "failed_count": 1, "stage": 0, "remaining_seconds": 0, "locked_until": None}

        failed_count = int(row["failed_count"] or 0)
        stage = int(row["stage"] or 0)
        locked_until_str = row["locked_until"]
        if locked_until_str:
            try:
                until_dt = datetime.datetime.fromisoformat(locked_until_str)
                rem = int((until_dt - now).total_seconds())
                if rem > 0:
                    return {
                        "locked": True,
                        "failed_count": failed_count,
                        "stage": stage,
                        "remaining_seconds": rem,
                        "locked_until": locked_until_str,
                    }
            except Exception:
                pass

        if stage == 0:
            failed_count += 1
            if failed_count >= 5:
                stage = 1
                until_dt = now + datetime.timedelta(minutes=LOCKOUT_STAGE_MINUTES[1])
                locked_until_str = until_dt.isoformat()
        elif stage == 1:
            failed_count += 1
            stage = 2
            until_dt = now + datetime.timedelta(minutes=LOCKOUT_STAGE_MINUTES[2])
            locked_until_str = until_dt.isoformat()
        else:
            failed_count += 1
            stage = 3
            until_dt = now + datetime.timedelta(minutes=LOCKOUT_STAGE_MINUTES[3])
            locked_until_str = until_dt.isoformat()

        cur.execute(
            "UPDATE sync_lockouts SET failed_count = ?, stage = ?, locked_until = ?, last_failed_at = ? WHERE scope_key = ?;",
            (failed_count, stage, locked_until_str, now_iso, scope_key),
        )
        conn.commit()
        rem = 0
        is_locked = False
        if locked_until_str:
            rem = max(0, int((datetime.datetime.fromisoformat(locked_until_str) - now).total_seconds()))
            is_locked = rem > 0
        return {
            "locked": is_locked,
            "failed_count": failed_count,
            "stage": stage,
            "remaining_seconds": rem,
            "locked_until": locked_until_str if is_locked else None,
        }
    finally:
        conn.close()


def reset_sync_lockout(scope_key: str) -> None:
    """تصفير عداد ومراحل القفل التصاعدي عند نجاح المصادقة والمزامنة."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        _ensure_sync_lockout_table(cur)
        cur.execute("DELETE FROM sync_lockouts WHERE scope_key = ?;", (scope_key,))
        conn.commit()
    finally:
        conn.close()


def _ensure_sync_credentials_table(cur: sqlite3.Cursor) -> None:
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS sync_saved_credentials (
            sheikh_id INTEGER PRIMARY KEY,
            sync_id TEXT NOT NULL,
            encrypted_payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """
    )


def _local_cred_wrap_key() -> str:
    import hashlib
    db_marker = os.path.basename(os.path.abspath(os.environ.get("QURAN_DB_PATH", DB_PATH)))
    return hashlib.sha256(f"tibyan-local-cred-wrap::{db_marker}".encode("utf-8")).hexdigest()


def save_local_sync_credentials(sheikh_id: int, sync_id: str, passphrase: str) -> None:
    """حفظ معرّف المزامنة وكلمة المرور مشفرين بـ AES-256-GCM لكل مقرئ على هذا الجهاز."""
    import json
    import encryption_utils as enc

    sid = int(sheikh_id or 0)
    encrypted = enc.encrypt_bundle(
        {"sheikh_id": sid, "sync_id": str(sync_id).strip(), "passphrase": str(passphrase).strip()},
        _local_cred_wrap_key(),
    )
    now_iso = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat()
    conn = get_connection()
    try:
        cur = conn.cursor()
        _ensure_sync_credentials_table(cur)
        cur.execute(
            """INSERT INTO sync_saved_credentials (sheikh_id, sync_id, encrypted_payload, updated_at)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(sheikh_id) DO UPDATE SET
                   sync_id = excluded.sync_id,
                   encrypted_payload = excluded.encrypted_payload,
                   updated_at = excluded.updated_at;""",
            (sid, str(sync_id).strip(), json.dumps(encrypted, ensure_ascii=False), now_iso),
        )
        conn.commit()
    finally:
        conn.close()


def load_local_sync_credentials(sheikh_id: Optional[int] = None) -> List[Dict[str, Any]]:
    """استرجاع وفك تشفير بيانات المزامنة المحفوظة على هذا الجهاز."""
    import json
    import encryption_utils as enc

    conn = get_connection()
    try:
        cur = conn.cursor()
        _ensure_sync_credentials_table(cur)
        conn.commit()
        if sheikh_id is not None:
            rows = cur.execute("SELECT * FROM sync_saved_credentials WHERE sheikh_id = ?;", (int(sheikh_id),)).fetchall()
        else:
            rows = cur.execute("SELECT * FROM sync_saved_credentials ORDER BY updated_at DESC;").fetchall()
        result: List[Dict[str, Any]] = []
        wrap_key = _local_cred_wrap_key()
        for r in rows:
            try:
                dec = enc.decrypt_bundle(json.loads(r["encrypted_payload"]), wrap_key)
                result.append({
                    "sheikh_id": int(dec.get("sheikh_id") or 0),
                    "sync_id": str(dec.get("sync_id") or ""),
                    "passphrase": str(dec.get("passphrase") or ""),
                    "updated_at": r["updated_at"],
                })
            except Exception:
                continue
        return result
    finally:
        conn.close()


def clear_local_sync_credentials(sheikh_id: Optional[int] = None) -> None:
    """حذف بيانات المزامنة المحفوظة لمقرئ محدد أو للجميع."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        _ensure_sync_credentials_table(cur)
        if sheikh_id is not None:
            cur.execute("DELETE FROM sync_saved_credentials WHERE sheikh_id = ?;", (int(sheikh_id),))
        else:
            cur.execute("DELETE FROM sync_saved_credentials;")
        conn.commit()
    finally:
        conn.close()
