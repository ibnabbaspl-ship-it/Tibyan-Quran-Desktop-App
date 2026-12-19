import datetime
import os
import tempfile
import unittest

from fastapi import HTTPException

import database as db
import encryption_utils as enc
from repositories import sync_repo
from security_utils import compute_sync_id_token, derive_sync_secret, validate_sync_credentials


class TestSyncSecurityAndPriority(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp.close()
        self.old_db_env = os.environ.get("QURAN_DB_PATH")
        os.environ["QURAN_DB_PATH"] = self.tmp.name
        sync_repo.DB_PATH = self.tmp.name
        import repositories.core as core_repo
        core_repo.DB_PATH = self.tmp.name
        db.init_db()

    def tearDown(self):
        if self.old_db_env is not None:
            os.environ["QURAN_DB_PATH"] = self.old_db_env
        else:
            os.environ.pop("QURAN_DB_PATH", None)
        try:
            os.unlink(self.tmp.name)
        except Exception:
            pass

    def _seed_sheikh_and_student(self):
        conn = db.get_connection()
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO sheikhs (name, sync_uuid, updated_at) VALUES (?, ?, ?);",
            ("الشيخ التجريبي", "sh-uuid-1", "2026-12-01T08:00:00"),
        )
        sh_id = cur.lastrowid
        cur.execute(
            "INSERT INTO students (name, sync_uuid, updated_at) VALUES (?, ?, ?);",
            ("طالب تجريبي", "stu-uuid-1", "2026-12-01T08:00:00"),
        )
        stu_id = cur.lastrowid
        conn.commit()
        conn.close()
        return sh_id, stu_id

    def test_present_beats_newer_absent_on_merge(self):
        sh_id, stu_id = self._seed_sheikh_and_student()
        conn = db.get_connection()
        cur = conn.cursor()
        cur.execute(
            """INSERT INTO sessions (student_id, sheikh_id, session_date, attendance_status, surah, sync_uuid, updated_at)
               VALUES (?, ?, ?, 'present', 'البقرة', 'sess-uuid-1', '2026-12-01T10:00:00');""",
            (stu_id, sh_id, "2026-12-01"),
        )
        conn.commit()
        conn.close()

        bundle = {
            "sheikhs": [{"id": 1, "name": "الشيخ التجريبي", "sync_uuid": "sh-uuid-1", "updated_at": "2026-12-01T08:00:00"}],
            "students": [{"id": 1, "name": "طالب تجريبي", "sync_uuid": "stu-uuid-1", "updated_at": "2026-12-01T08:00:00"}],
            "sessions": [{
                "id": 1,
                "student_id": 1,
                "sheikh_id": 1,
                "session_date": "2026-12-01",
                "attendance_status": "absent",
                "surah": "",
                "sync_uuid": "sess-uuid-1",
                "updated_at": "2026-12-02T12:00:00",  # newer timestamp, but absent!
            }],
            "ijazahs": [],
        }
        stats = sync_repo.merge_sync_bundle(bundle)
        self.assertEqual(stats["sessions_updated"], 0)
        conn = db.get_connection()
        row = conn.execute("SELECT attendance_status, surah FROM sessions WHERE sync_uuid = 'sess-uuid-1';").fetchone()
        conn.close()
        self.assertEqual(row["attendance_status"], "present")
        self.assertEqual(row["surah"], "البقرة")

    def test_excused_beats_newer_absent_on_merge(self):
        sh_id, stu_id = self._seed_sheikh_and_student()
        conn = db.get_connection()
        cur = conn.cursor()
        cur.execute(
            """INSERT INTO sessions (student_id, sheikh_id, session_date, attendance_status, surah, sync_uuid, updated_at)
               VALUES (?, ?, ?, 'absent', '', 'sess-uuid-2', '2026-12-02T12:00:00');""",
            (stu_id, sh_id, "2026-12-01"),
        )
        conn.commit()
        conn.close()

        bundle = {
            "sheikhs": [{"id": 1, "name": "الشيخ التجريبي", "sync_uuid": "sh-uuid-1", "updated_at": "2026-12-01T08:00:00"}],
            "students": [{"id": 1, "name": "طالب تجريبي", "sync_uuid": "stu-uuid-1", "updated_at": "2026-12-01T08:00:00"}],
            "sessions": [{
                "id": 1,
                "student_id": 1,
                "sheikh_id": 1,
                "session_date": "2026-12-01",
                "attendance_status": "absent",
                "absence_reason": "عذر مسبق - سفر",
                "surah": "",
                "sync_uuid": "sess-uuid-2",
                "updated_at": "2026-12-01T09:00:00",  # older timestamp, but excused > unexcused absent!
            }],
            "ijazahs": [],
        }
        stats = sync_repo.merge_sync_bundle(bundle)
        self.assertEqual(stats["sessions_updated"], 1)
        conn = db.get_connection()
        row = conn.execute("SELECT attendance_status, absence_reason FROM sessions WHERE sync_uuid = 'sess-uuid-2';").fetchone()
        conn.close()
        self.assertEqual(row["attendance_status"], "absent")
        self.assertEqual(row["absence_reason"], "عذر مسبق - سفر")

    def test_credential_strength_and_encryption_binding(self):
        cid, cpass = validate_sync_credentials("maqraah1", "SQe397Xk@")
        self.assertEqual(cid, "maqraah1")
        self.assertEqual(cpass, "SQe397Xk@")
        with self.assertRaises(HTTPException):
            validate_sync_credentials("maqraah1", "weakpass")
        with self.assertRaises(HTTPException):
            validate_sync_credentials("maqraah1", "NoSymbol123")

        secret1 = derive_sync_secret("maqraah1", "SQe397Xk@")
        secret_wrong_id = derive_sync_secret("other", "SQe397Xk@")
        encrypted = enc.encrypt_bundle({"students": [], "sessions": []}, secret1)
        self.assertEqual(enc.decrypt_bundle(encrypted, secret1)["students"], [])
        with self.assertRaises(Exception):
            enc.decrypt_bundle(encrypted, secret_wrong_id)
        self.assertEqual(compute_sync_id_token("maqraah1"), compute_sync_id_token("MAQRAAH1"))

    def test_progressive_lockout_60m_3h_24h_and_reset(self):
        t0 = datetime.datetime(2026, 12, 3, 12, 0, 0)
        scope = "peer:192.168.1.50"
        for i in range(4):
            st = sync_repo.record_sync_failure(scope, now_dt=t0 + datetime.timedelta(seconds=i))
            self.assertFalse(st["locked"])

        # 5th failure -> Stage 1: 60 minutes
        st5 = sync_repo.record_sync_failure(scope, now_dt=t0 + datetime.timedelta(seconds=5))
        self.assertTrue(st5["locked"])
        self.assertEqual(st5["stage"], 1)
        self.assertEqual(st5["remaining_seconds"], 60 * 60)

        # Failure after 60m expires -> Stage 2: 3 hours
        t_after_60m = t0 + datetime.timedelta(minutes=61)
        st_s2 = sync_repo.record_sync_failure(scope, now_dt=t_after_60m)
        self.assertTrue(st_s2["locked"])
        self.assertEqual(st_s2["stage"], 2)
        self.assertEqual(st_s2["remaining_seconds"], 180 * 60)

        # Failure after 3h expires -> Stage 3: 24 hours
        t_after_3h = t_after_60m + datetime.timedelta(minutes=181)
        st_s3 = sync_repo.record_sync_failure(scope, now_dt=t_after_3h)
        self.assertTrue(st_s3["locked"])
        self.assertEqual(st_s3["stage"], 3)
        self.assertEqual(st_s3["remaining_seconds"], 1440 * 60)

        # Other peer IP is NOT locked (isolated!)
        self.assertFalse(sync_repo.get_sync_lockout_status("peer:192.168.1.99", now_dt=t_after_3h)["locked"])

        # Reset clears lockout
        sync_repo.reset_sync_lockout(scope)
        self.assertFalse(sync_repo.get_sync_lockout_status(scope, now_dt=t_after_3h)["locked"])


    def test_same_riwayah_two_sheikhs_and_different_riwayat_isolated(self):
        conn = db.get_connection()
        cur = conn.cursor()
        cur.execute("INSERT INTO sheikhs (name, sync_uuid, updated_at) VALUES ('الشيخ الأول', 'sh-1', '2026-12-01T08:00:00');")
        sh1 = cur.lastrowid
        cur.execute("INSERT INTO sheikhs (name, sync_uuid, updated_at) VALUES ('الشيخ الثاني', 'sh-2', '2026-12-01T08:00:00');")
        sh2 = cur.lastrowid
        cur.execute(
            "INSERT INTO students (name, assigned_sheikh_id, sync_uuid, updated_at) VALUES ('سلمان المشترك', ?, 'stu-shared', '2026-12-01T08:00:00');",
            (sh1,),
        )
        stu_id = cur.lastrowid
        # Session 1: Sheikh 1, Hafs, 2026-12-03
        cur.execute(
            """INSERT INTO sessions (student_id, sheikh_id, session_date, attendance_status, surah, qari, rawi, tareeq, sync_uuid, updated_at)
               VALUES (?, ?, '2026-12-03', 'present', 'البقرة', 'عاصم', 'حفص', 'الشاطبية', 's-sh1-hafs', '2026-12-03T09:00:00');""",
            (stu_id, sh1),
        )
        conn.commit()
        conn.close()

        # Incoming bundle from Sheikh 2 (same day, SAME riwayah Hafs, WITHOUT sync_uuid -> composite key fallback)
        bundle_sh2 = {
            "scoped_sheikh_id": sh2,
            "sheikhs": [{"id": sh2, "name": "الشيخ الثاني", "sync_uuid": "sh-2", "updated_at": "2026-12-01T08:00:00"}],
            "students": [{"id": 99, "name": "سلمان المشترك", "assigned_sheikh_id": sh2, "sync_uuid": "stu-shared", "updated_at": "2026-12-03T10:00:00"}],
            "sessions": [
                {
                    "id": 10,
                    "student_id": 99,
                    "sheikh_id": sh2,
                    "session_date": "2026-12-03",
                    "attendance_status": "present",
                    "surah": "آل عمران",
                    "qari": "عاصم",
                    "rawi": "حفص",
                    "tareeq": "الشاطبية",
                    "updated_at": "2026-12-03T11:00:00",
                },
                {
                    "id": 11,
                    "student_id": 99,
                    "sheikh_id": sh2,
                    "session_date": "2026-12-03",
                    "attendance_status": "present",
                    "surah": "النساء",
                    "qari": "نافع",
                    "rawi": "ورش",
                    "tareeq": "الأزرق",
                    "updated_at": "2026-12-03T12:00:00",
                },
            ],
            "ijazahs": [],
        }
        stats = sync_repo.merge_sync_bundle(bundle_sh2)
        self.assertEqual(stats["sessions_added"], 2)

        conn = db.get_connection()
        rows = conn.execute("SELECT sheikh_id, rawi, surah FROM sessions WHERE student_id = ? ORDER BY id;", (stu_id,)).fetchall()
        stu_row = conn.execute("SELECT assigned_sheikh_id FROM students WHERE id = ?;", (stu_id,)).fetchone()
        conn.close()
        self.assertEqual(len(rows), 3)
        self.assertEqual(stu_row["assigned_sheikh_id"], sh1)

        # Export scoped to Sheikh 2 must include shared student Salman and ONLY Sheikh 2's 2 sessions
        exp_sh2 = sync_repo.export_sync_bundle(sheikh_id=sh2)
        self.assertEqual(len(exp_sh2["students"]), 1)
        self.assertEqual(len(exp_sh2["sessions"]), 2)

    def test_encrypted_saved_sync_credentials_per_sheikh(self):
        sync_repo.save_local_sync_credentials(1, "MaqraaAhmed", "SQe397Xk@")
        sync_repo.save_local_sync_credentials(2, "MaqraaAbdo", "Abc123!@")
        conn = db.get_connection()
        raw_row = conn.execute("SELECT encrypted_payload FROM sync_saved_credentials WHERE sheikh_id = 1;").fetchone()
        conn.close()
        self.assertNotIn("SQe397Xk@", raw_row["encrypted_payload"])

        loaded1 = sync_repo.load_local_sync_credentials(1)
        self.assertEqual(len(loaded1), 1)
        self.assertEqual(loaded1[0]["sync_id"], "MaqraaAhmed")
        self.assertEqual(loaded1[0]["passphrase"], "SQe397Xk@")

        sync_repo.clear_local_sync_credentials(1)
        self.assertEqual(sync_repo.load_local_sync_credentials(1), [])
        self.assertEqual(len(sync_repo.load_local_sync_credentials(2)), 1)

    def test_stdlib_aead_fallback_when_no_cryptography(self):
        orig = enc.HAS_CRYPTOGRAPHY
        try:
            enc.HAS_CRYPTOGRAPHY = False
            envelope = enc.encrypt_bundle({"students": [{"name": "علي"}], "sessions": []}, "SQe397Xk@")
            self.assertEqual(envelope["alg"], "STDLIB-AEAD-V1")
            decrypted = enc.decrypt_bundle(envelope, "SQe397Xk@")
            self.assertEqual(decrypted["students"][0]["name"], "علي")
            with self.assertRaises(ValueError):
                enc.decrypt_bundle(envelope, "WrongPass1!")
        finally:
            enc.HAS_CRYPTOGRAPHY = orig


if __name__ == "__main__":
    unittest.main()
