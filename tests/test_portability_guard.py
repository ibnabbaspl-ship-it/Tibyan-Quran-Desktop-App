import os
import re
import unittest

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {"python_runtime", ".venv", "venv", "node_modules", ".git", "backups", "data", "__pycache__", "build", "dist"}
TARGET_EXTS = {".py", ".cs", ".html", ".js", ".css", ".bat", ".ps1", ".yml", ".yaml"}


class TestPortabilityGuard(unittest.TestCase):
    """Ensure the codebase contains zero hardcoded developer machine paths."""

    def test_no_hardcoded_developer_paths_in_source(self):
        offenders = []
        pattern = re.compile(r"(?:LinuxOS|C:\\Users\\(?!\.\.\.)|C:/Users/(?!\.\.\.))", re.IGNORECASE)
        self_path = os.path.abspath(__file__)

        for root, dirs, files in os.walk(BASE_DIR):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for fname in files:
                if os.path.splitext(fname)[1].lower() not in TARGET_EXTS:
                    continue
                fpath = os.path.join(root, fname)
                if os.path.abspath(fpath) == self_path:
                    continue
                with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
                    for lineno, line in enumerate(f, 1):
                        if pattern.search(line):
                            rel = os.path.relpath(fpath, BASE_DIR)
                            offenders.append(f"{rel}:{lineno}: {line.strip()}")

        self.assertEqual(offenders, [], f"Found hardcoded developer paths:\n" + "\n".join(offenders))

    def test_purge_and_seed_excluded_from_installer(self):
        installer_path = os.path.join(BASE_DIR, "build_full_installer.py")
        with open(installer_path, "r", encoding="utf-8") as f:
            content = f.read()
        self.assertNotIn("purge_and_seed.py", content)


if __name__ == "__main__":
    unittest.main()
