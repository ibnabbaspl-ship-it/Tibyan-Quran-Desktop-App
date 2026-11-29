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
            students = [dict(r) for r in cur.execute("SELECT * FROM students WHERE assigned_sheikh_id = ?;", (sheikh_id,)).fetchall()]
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
            "bundle_version": 1,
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
                    "SELECT * FROM sessions WHERE student_id = ? AND session_date = ?;",
                    (local_stu_id, sdate),
                ).fetchone()

            if local:
                # تقديم جلسة التلاوة الحاضرة على الغياب التلقائي أو اعتماد التعديل الأحدث زمنياً
                local_is_absent = local["attendance_status"] == "absent" or not local["surah"]
                remote_is_present = sess_copy.get("attendance_status") == "present" and bool(sess_copy.get("surah"))
                remote_newer = (sess_copy.get("updated_at") or "") > (local["updated_at"] or "")
                if (local_is_absent and remote_is_present) or remote_newer:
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
