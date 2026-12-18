import os
import re
import subprocess
import unittest

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {"python_runtime", ".venv", "venv", "node_modules", ".git", ".agent", "backups", "data", "__pycache__", "build", "dist"}
TARGET_EXTS = {".py", ".cs", ".html", ".js", ".css", ".bat", ".ps1", ".yml", ".yaml", ".iss", ".md"}

FORBIDDEN_GIT_TRACKED = {
    "tibyan_installer.iss",
    "static/index.html",
    "static/js/quran_and_tajweed.js",
    "static/app.js",
    "static/style.css",
}
FORBIDDEN_GIT_PREFIXES = (".agent/", "backups/", "data/", "build/", "dist/")
FORBIDDEN_GIT_SUFFIXES = (".iss", ".db-wal", ".db-shm", ".db-journal", ".bak", ".tmp")


class TestPortabilityGuard(unittest.TestCase):
    """Ensure the codebase contains zero hardcoded developer machine paths or generated/local Git artifacts."""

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

        self.assertEqual(offenders, [], "Found hardcoded developer paths:\n" + "\n".join(offenders))

    def test_no_generated_or_local_artifacts_tracked_in_git(self):
        if not os.path.isdir(os.path.join(BASE_DIR, ".git")):
            return
        res = subprocess.run(["git", "ls-files"], cwd=BASE_DIR, capture_output=True, text=True)
        if res.returncode != 0:
            return
        tracked = [line.strip().replace("\\", "/") for line in res.stdout.splitlines() if line.strip()]
        bad = []
        for path in tracked:
            if (
                path in FORBIDDEN_GIT_TRACKED
                or path.startswith(FORBIDDEN_GIT_PREFIXES)
                or path.endswith(FORBIDDEN_GIT_SUFFIXES)
                or os.path.basename(path).startswith(".env")
            ):
                bad.append(path)
        self.assertEqual(bad, [], "Forbidden generated/local files tracked in Git:\n" + "\n".join(bad))

    def test_purge_and_seed_excluded_from_installer(self):
        installer_path = os.path.join(BASE_DIR, "build_full_installer.py")
        with open(installer_path, "r", encoding="utf-8") as f:
            content = f.read()
        self.assertNotIn("purge_and_seed.py", content)

    def test_index_html_matches_app_version(self):
        from security_utils import APP_VERSION
        index_path = os.path.join(BASE_DIR, "static", "index.html")
        if not os.path.exists(index_path):
            import build_frontend
            build_frontend.build_modular_js_bundles()
            build_frontend.build_index_html()
        with open(index_path, "r", encoding="utf-8") as f:
            html = f.read()
        self.assertNotIn("{{APP_VERSION}}", html)
        self.assertIn(f"الإصدار {APP_VERSION}", html)
        self.assertIn(f"(v{APP_VERSION})", html)
        self.assertIn(f"?v={APP_VERSION}", html)


if __name__ == "__main__":
    unittest.main()
