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


if __name__ == "__main__":
    unittest.main()
