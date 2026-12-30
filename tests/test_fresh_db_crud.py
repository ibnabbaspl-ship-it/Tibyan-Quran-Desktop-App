# -*- coding: utf-8 -*-
import os
import sys
import unittest

DESKTOP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if DESKTOP_DIR not in sys.path:
    sys.path.insert(0, DESKTOP_DIR)

from tools.schema_build_gate import (
    gate_1_dev_db_matches_manifest,
    gate_2_clean_and_old_db_upgrade,
    gate_3_fresh_db_live_api_smoke,
)


class TestFreshDbAndSchemaReconciler(unittest.TestCase):
    def test_gate_1_dev_db_matches_canonical_manifest(self):
        gate_1_dev_db_matches_manifest()

    def test_gate_2_old_user_db_auto_heals_without_data_loss(self):
        gate_2_clean_and_old_db_upgrade()

    def test_gate_3_fresh_db_crud_sheikh_student_session_khatmah(self):
        gate_3_fresh_db_live_api_smoke()

    def test_last_session_never_shadowed_by_older_khatmah_number_drift(self):
        import shutil
        import sqlite3
        import tempfile
        import repositories.core as rc
        import database as db
        from repositories.sessions_schedule_repo import get_student_last_session
        from repositories.students_repo import _compute_student_k_j

        tmp_dir = tempfile.mkdtemp(prefix="tibyan_last_sess_test_")
        orig_rc = rc.DB_PATH
        orig_db = db.DB_PATH
        orig_skip = os.environ.get("TIBYAN_SKIP_DEMO_SEED")
        try:
            tmp_db = os.path.join(tmp_dir, "test.db")
            rc.DB_PATH = tmp_db
            db.DB_PATH = tmp_db
            os.environ["TIBYAN_SKIP_DEMO_SEED"] = "1"
            db.init_db()

            con = sqlite3.connect(tmp_db)
            con.row_factory = sqlite3.Row
            con.execute("INSERT INTO sheikhs (name, title_kunya, gender) VALUES ('الشيخ المختبر', 'الشيخ', 'شيخ')")
            sh_id = con.execute("SELECT last_insert_rowid()").fetchone()[0]
            # محاكاة حالة انحراف current_khatmah_number = 1 مع وجود ختمة مكتملة رقم 2 وختمة قديمة in_progress رقم 1
            con.execute(
                "INSERT INTO students (name, assigned_sheikh_id, current_khatmah_number) VALUES ('أبو أسامة اختبار', ?, 1)",
                (sh_id,),
            )
            stu_id = con.execute("SELECT last_insert_rowid()").fetchone()[0]
            con.execute(
                "INSERT INTO student_khatmahs (student_id, khatmah_number, sheikh_id, start_date, completion_date, status, status_text) "
                "VALUES (?, 1, ?, '2017-10-16', '', 'in_progress', 'ختمة قيد القراءة')",
                (stu_id, sh_id),
            )
            con.execute(
                "INSERT INTO student_khatmahs (student_id, khatmah_number, sheikh_id, completion_date, status, status_text) "
                "VALUES (?, 2, ?, '2026-12-10', 'completed_with_ijazah', 'إتمام مع إجازة')",
                (stu_id, sh_id),
            )
            # جلسة قديمة من الختمة الأولى قبل تاريخ الإتمام
            con.execute(
                "INSERT INTO sessions (student_id, sheikh_id, session_date, attendance_status, surah, from_verse, to_verse, page_number, khatmah_number) "
                "VALUES (?, ?, '2026-12-09', 'present', 'العاديات', 1, 11, 599, 1)",
                (stu_id, sh_id),
            )
            # جلسة حديثة في الختمة الجديدة (الصفحة 9) مع غياب بعدها
            con.execute(
                "INSERT INTO sessions (student_id, sheikh_id, session_date, attendance_status, surah, from_verse, to_verse, page_number, khatmah_number) "
                "VALUES (?, ?, '2026-12-24', 'present', 'البقرة', 58, 61, 9, 2)",
                (stu_id, sh_id),
            )
            con.execute(
                "INSERT INTO sessions (student_id, sheikh_id, session_date, attendance_status, khatmah_number) "
                "VALUES (?, ?, '2026-12-28', 'absent', 1)",
                (stu_id, sh_id),
            )
            con.commit()

            k_cnt, j_cnt, curr_k = _compute_student_k_j(con.cursor(), stu_id)
            con.close()

            self.assertEqual(k_cnt, 1)
            self.assertGreaterEqual(curr_k, 2)

            res = get_student_last_session(stu_id)
            self.assertIsNotNone(res)
            self.assertTrue(res["has_previous_session"])
            self.assertFalse(res["is_new_khatmah"])
            self.assertEqual(res["last_recitation"]["surah"], "البقرة")
            self.assertEqual(res["last_recitation"]["from_verse"], 58)
            self.assertEqual(res["last_recitation"]["to_verse"], 61)
            self.assertEqual(res["last_recitation"]["page_number"], 9)
        finally:
            rc.DB_PATH = orig_rc
            db.DB_PATH = orig_db
            if orig_skip is not None:
                os.environ["TIBYAN_SKIP_DEMO_SEED"] = orig_skip
            else:
                os.environ.pop("TIBYAN_SKIP_DEMO_SEED", None)
            shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
