# -*- coding: utf-8 -*-
"""
أداة بناء مثبّت سطح المكتب الشامل والذكي (Smart Standalone Desktop Installer Builder)
لمنظومة مقرأة التبيان لعلوم القرآن — متوافق مع Windows 10 و Windows 11
يجمع بين:
1. التثبيت النظيف على جهاز جديد لا يوجد فيه أي إصدار سابق أو أي اعتماديات خارجية.
2. الاكتشاف التلقائي للنسخ السابقة وتحديثها مع أخذ نسخة احتياطية فورية وحماية كاملة للبيانات (Zero Data Loss).
3. إخراج ملف التثبيت التنفيذي حصراً في:
   <BASE_DIR>\\[All executable files for various devices]
"""

import os
import re
import shutil
import subprocess
import sys

DESKTOP_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(DESKTOP_DIR)
EXECUTABLES_OUTPUT_DIR = os.path.join(BASE_DIR, "[All executable files for various devices]")
ISCC_PATH = (
    os.environ.get("ISCC_PATH")
    or shutil.which("ISCC")
    or next(
        (
            p for p in [
                os.path.join(os.path.expanduser("~"), "AppData", "Local", "Programs", "Inno Setup 6", "ISCC.exe"),
                r"C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
                r"C:\Program Files\Inno Setup 6\ISCC.exe",
            ]
            if os.path.exists(p)
        ),
        "ISCC.exe",
    )
)
CSC_PATH = r"C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

def get_app_version() -> str:
    sec_file = os.path.join(DESKTOP_DIR, "security_utils.py")
    if os.path.exists(sec_file):
        with open(sec_file, "r", encoding="utf-8") as f:
            for line in f:
                if "APP_VERSION" in line and "=" in line:
                    m = re.search(r'["\']([^"\']+)["\']', line)
                    if m:
                        return m.group(1).lstrip("v")
    return "1.0.13"

def build_launcher(version: str) -> str:
    """تجميع مشغّل سطح المكتب التنفيذي الداخلي (C#) ليُضمَّن داخل المثبّت."""
    clean_version = version.lstrip("v")
    icon_path = os.path.join(DESKTOP_DIR, "app.ico")
    prog_cs = os.path.join(DESKTOP_DIR, "Program.cs")
    out_exe = os.path.join(DESKTOP_DIR, f"TibyanQuran_v{clean_version}.exe")
    cmd = [CSC_PATH, "/target:winexe", "/r:System.Web.Extensions.dll", "/r:System.Windows.Forms.dll", "/r:System.Drawing.dll", f"/win32icon:{icon_path}", f"/out:{out_exe}", prog_cs]
    subprocess.run(cmd, check=True, capture_output=True)
    shutil.copy2(out_exe, os.path.join(DESKTOP_DIR, "مقرأة_التبيان.exe"))
    return out_exe

def _build_clean_operational_db(build_dir: str) -> str:
    """توليد قاعدة بيانات تشغيلية نظيفة 100% للمثبّت (0 مقرئين، 0 طلاب، 0 جلسات) مع بوابة فحص خصوصية إلزامية"""
    import sqlite3
    clean_db = os.path.join(build_dir, "quran_tajweed.db")
    for sfx in ("", "-wal", "-shm", "-journal"):
        p = clean_db + sfx
        if os.path.exists(p):
            os.remove(p)

    py_exe = os.path.join(DESKTOP_DIR, "python_runtime", "python.exe")
    if not os.path.exists(py_exe):
        py_exe = sys.executable
    init_code = (
        "import os, sys; "
        f"sys.path.insert(0, {DESKTOP_DIR!r}); "
        f"os.environ['QURAN_DB_PATH'] = {clean_db!r}; "
        "os.environ['TIBYAN_SKIP_DEMO_SEED'] = '1'; "
        "import database as db; from repositories.core import get_connection, close_all_active_connections; "
        "from repositories.migrations import run_migrations; "
        "db.init_db(); c = get_connection(); run_migrations(c); c.close(); close_all_active_connections()"
    )
    subprocess.run([py_exe, "-c", init_code], check=True)

    personal_tables = (
        "session_errors", "sessions", "student_khatmahs", "ijazahs", "reading_appointments",
        "student_reading_paths", "student_circles", "student_circle_enrollments",
        "student_teacher_history", "student_notes", "student_grades", "student_attendance",
        "sheikh_session_tracks", "sheikh_tracks", "sheikh_workdays_config", "custom_holidays",
        "sync_lockouts", "sync_saved_credentials", "reading_tracks", "asanid", "sheikh_asanid", "sanad_narrators",
        "archive_batches", "audit_log", "students", "sheikhs",
    )
    con = sqlite3.connect(clean_db)
    try:
        con.execute("PRAGMA foreign_keys = OFF;")
        existing_tbls = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        for t in personal_tables:
            if t in existing_tbls:
                con.execute(f"DELETE FROM {t}")
        if "sqlite_sequence" in existing_tbls:
            for t in personal_tables:
                con.execute("DELETE FROM sqlite_sequence WHERE name = ?", (t,))
        con.commit()
        con.execute("PRAGMA foreign_keys = ON;")
        con.execute("VACUUM;")
        ic = con.execute("PRAGMA integrity_check;").fetchone()[0]
        if ic != "ok":
            raise RuntimeError(f"فشل فحص سلامة القاعدة النظيفة: {ic}")
        for must_be_empty in ("sheikhs", "students", "sessions", "student_khatmahs", "ijazahs", "reading_appointments"):
            if must_be_empty in existing_tbls:
                cnt = con.execute(f"SELECT COUNT(*) FROM {must_be_empty}").fetchone()[0]
                if cnt != 0:
                    raise RuntimeError(f"بوابة الخصوصية أوقفت البناء: الجدول {must_be_empty} يحتوي {cnt} سجلاً!")
        # بوابة التحقق من تطابق القاعدة النظيفة 100% مع المخطط المرجعي قبل استصدار أي مثبّت
        if DESKTOP_DIR not in sys.path:
            sys.path.insert(0, DESKTOP_DIR)
        from repositories.schema_reconciler import compute_schema_diff, load_canonical_schema
        _diff = compute_schema_diff(con, load_canonical_schema())
        if _diff["has_diff"]:
            raise RuntimeError(f"بوابة المخطط أوقفت البناء: القاعدة النظيفة تفتقد عناصر من canonical_schema.json: {_diff}")
    finally:
        con.close()
    for sfx in ("-wal", "-shm", "-journal"):
        p = clean_db + sfx
        if os.path.exists(p):
            os.remove(p)
    print(f"[✓] تم توليد قاعدة بيانات المثبّت النظيفة واجتياز بوابة الخصوصية (0 سجلات شخصية): {clean_db}")
    return clean_db

def generate_inno_script(version: str) -> str:
    """توليد مخطط Inno Setup 6 الذكي داخل مجلد build/ المتجاهل في Git (تثبيت نظيف + تحديث تلقائي)."""
    clean_version = version.lstrip("v")
    build_dir = os.path.join(DESKTOP_DIR, "build")
    os.makedirs(build_dir, exist_ok=True)
    clean_op_db = _build_clean_operational_db(build_dir)
    iss_path = os.path.join(build_dir, "tibyan_installer.iss")
    os.makedirs(EXECUTABLES_OUTPUT_DIR, exist_ok=True)

    # تضمين قاعدة بيانات موسوعة الباحث (quran_albahes.db) مباشرة داخل المثبّت ليعمل البرنامج فوراً دون أي تحميل إضافي
    albahes_db = os.path.join(DESKTOP_DIR, "data", "quran_albahes.db")
    albahes_line = ""
    if os.path.exists(albahes_db):
        albahes_line = f'Source: "{albahes_db}"; DestDir: "{{app}}\\data"; Flags: ignoreversion\n'

    ref_db = os.path.join(DESKTOP_DIR, "data", "quran_reference.db")
    ref_line = ""
    if os.path.exists(ref_db):
        ref_line = f'Source: "{ref_db}"; DestDir: "{{app}}\\data"; Flags: ignoreversion\n'

    iss_content = f"""; Inno Setup 6 Smart Installer Script for Tibyan Quran Desktop Application
; Compatible with Windows 10 & Windows 11 (Clean Install + Auto-Detect Upgrade with Zero Data Loss)
#define MyAppName "مقرأة التبيان لعلوم القرآن"
#define MyAppVersion "{clean_version}"
#define MyAppPublisher "منظومة مقرأة التبيان لعلوم القرآن"
#define MyAppExeName "مقرأة_التبيان.exe"

[Setup]
AppId={{{{E68F3B90-1122-4D90-95B8-TIBYANQURAN01}}}}
AppName={{#MyAppName}}
AppVersion={{#MyAppVersion}}
AppPublisher={{#MyAppPublisher}}
DefaultDirName={{autopf}}\\{{#MyAppName}}
DefaultGroupName={{#MyAppName}}
UsePreviousAppDir=yes
AllowNoIcons=yes
MinVersion=10.0
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
CloseApplications=yes
RestartApplications=no
OutputDir={EXECUTABLES_OUTPUT_DIR}
OutputBaseFilename=TibyanQuran_Setup_v{{#MyAppVersion}}
SetupIconFile={os.path.join(DESKTOP_DIR, "app.ico")}
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "arabic"; MessagesFile: "compiler:Languages\\Arabic.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{{cm:CreateDesktopIcon}}"; GroupDescription: "{{cm:AdditionalIcons}}"

[Files]
; Main Executable and Launchers
Source: "{os.path.join(DESKTOP_DIR, "مقرأة_التبيان.exe")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, f"TibyanQuran_v{clean_version}.exe")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "app.ico")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "app.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "database.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "security_utils.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "encryption_utils.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "excel_exporter.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "tajweed_rules_data.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "absence_reasons_data.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "populate_quran_divisions.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "sheikh_sanad_seed.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "arabic_tashkeel.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "build_frontend.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "requirements.txt")}"; DestDir: "{{app}}"; Flags: ignoreversion

; Embedded Isolated Python Runtime
Source: "{os.path.join(DESKTOP_DIR, "python_runtime")}\\*"; DestDir: "{{app}}\\python_runtime"; Flags: ignoreversion recursesubdirs createallsubdirs

; Core Application Directories
Source: "{os.path.join(DESKTOP_DIR, "static")}\\*"; DestDir: "{{app}}\\static"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "templates")}\\*"; DestDir: "{{app}}\\templates"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "frontend")}\\*"; DestDir: "{{app}}\\frontend"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "repositories")}\\*"; DestDir: "{{app}}\\repositories"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "routers")}\\*"; DestDir: "{{app}}\\routers"; Flags: ignoreversion recursesubdirs createallsubdirs

; Complete Operational & Encyclopedic Databases (Operational DB is freshly generated 100% clean & protected via onlyifdoesntexist)
Source: "{clean_op_db}"; DestDir: "{{app}}\\data"; Flags: onlyifdoesntexist
{ref_line}{albahes_line}
[InstallDelete]
; حذف أي ملفات WAL/SHM/JOURNAL عالقة بجوار القواعد المرجعية قبل استبدالها منعاً لـ SQLITE_CORRUPT
Type: files; Name: "{{app}}\\data\\quran_reference.db-wal"
Type: files; Name: "{{app}}\\data\\quran_reference.db-shm"
Type: files; Name: "{{app}}\\data\\quran_reference.db-journal"
Type: files; Name: "{{app}}\\static\\assets\\mushaf_packs\\mushaf_tajweed.db-wal"
Type: files; Name: "{{app}}\\static\\assets\\mushaf_packs\\mushaf_tajweed.db-shm"
Type: files; Name: "{{app}}\\static\\assets\\mushaf_packs\\mushaf_tajweed.db-journal"

[Dirs]
Name: "{{app}}\\data"; Permissions: users-modify
Name: "{{app}}\\backups"; Permissions: users-modify

[Icons]
Name: "{{group}}\\{{#MyAppName}}"; Filename: "{{app}}\\{{#MyAppExeName}}"; IconFilename: "{{app}}\\app.ico"
Name: "{{group}}\\{{cm:UninstallProgram,{{#MyAppName}}}}"; Filename: "{{uninstallexe}}"
Name: "{{autodesktop}}\\{{#MyAppName}}"; Filename: "{{app}}\\{{#MyAppExeName}}"; IconFilename: "{{app}}\\app.ico"; Tasks: desktopicon

[Run]
Filename: "{{app}}\\{{#MyAppExeName}}"; Description: "{{cm:LaunchProgram,{{#MyAppName}}}}"; Flags: nowait postinstall skipifsilent

[Code]
function IsExistingInstallation(TargetDir: string): Boolean;
var
  DbPath: string;
begin
  DbPath := AddBackslash(TargetDir) + 'data\\quran_tajweed.db';
  Result := FileExists(DbPath) or FileExists(AddBackslash(TargetDir) + 'app.py');
end;

function UpdateReadyMemo(Space, NewLine, MemoUserInfoInfo, MemoDirInfo, MemoTypeInfo, MemoComponentsInfo, MemoGroupInfo, MemoTasksInfo: String): String;
var
  S: String;
begin
  S := '';
  if IsExistingInstallation(WizardDirValue) then
  begin
    S := S + 'وضع التثبيت المكتشف: تحديث نسخة قائمة (Upgrade)' + NewLine;
    S := S + Space + '• تم اكتشاف نسخة سابقة من مقرأة التبيان في المسار المحدد.' + NewLine;
    S := S + Space + '• سيتم أخذ نسخة احتياطية فورية لقاعدة البيانات قبل التحديث.' + NewLine;
    S := S + Space + '• سيتم الحفاظ الكامل على بيانات الطلاب والجلسات دون مساس (Zero Data Loss).' + NewLine + NewLine;
  end
  else
  begin
    S := S + 'وضع التثبيت المكتشف: تثبيت جديد نظيف (Clean Install)' + NewLine;
    S := S + Space + '• سيتم تثبيت المنظومة كاملة مع محرك التشغيل وقواعد البيانات على ويندوز 10 / 11.' + NewLine + NewLine;
  end;

  if MemoDirInfo <> '' then
    S := S + MemoDirInfo + NewLine + NewLine;
  if MemoTasksInfo <> '' then
    S := S + MemoTasksInfo + NewLine;
  Result := S;
end;

procedure StopRunningAppProcesses();
var
  ResultCode: Integer;
begin
  Exec('taskkill.exe', '/F /IM "مقرأة_التبيان.exe"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM "TibyanQuranApp.exe"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

procedure BackupExistingDatabase(AppDir: string);
var
  DbPath, WalPath, ShmPath, BackupDir, Stamp, BackupBase: string;
begin
  DbPath := AddBackslash(AppDir) + 'data\\quran_tajweed.db';
  if FileExists(DbPath) then
  begin
    BackupDir := AddBackslash(AppDir) + 'backups\\pre_upgrade_backups';
    ForceDirectories(BackupDir);
    Stamp := GetDateTimeString('yyyy-mm-dd_hh-nn-ss', '-', '-');
    BackupBase := AddBackslash(BackupDir) + 'quran_tajweed_pre_v{{#MyAppVersion}}_' + Stamp + '.db';
    FileCopy(DbPath, BackupBase, False);

    WalPath := DbPath + '-wal';
    if FileExists(WalPath) then
      FileCopy(WalPath, BackupBase + '-wal', False);

    ShmPath := DbPath + '-shm';
    if FileExists(ShmPath) then
      FileCopy(ShmPath, BackupBase + '-shm', False);
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then
  begin
    StopRunningAppProcesses();
    BackupExistingDatabase(ExpandConstant('{{app}}'));
  end;
end;
"""
    with open(iss_path, "w", encoding="utf-8-sig") as f:
        f.write(iss_content)
    return iss_path

def compile_installer(iss_path: str, version: str) -> str:
    """تجميع ملف التثبيت الشامل وإخراجه في المجلد الموحد."""
    if not os.path.exists(ISCC_PATH):
        raise FileNotFoundError(f"لم يتم العثور على Inno Setup 6 في المسار: {ISCC_PATH}")

    cmd = [ISCC_PATH, iss_path]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"فشل تجميع Inno Setup:\n{result.stderr or result.stdout}")

    clean_version = version.lstrip("v")
    out_exe = os.path.join(EXECUTABLES_OUTPUT_DIR, f"TibyanQuran_Setup_v{clean_version}.exe")
    if not os.path.exists(out_exe):
        raise FileNotFoundError(f"لم يتم العثور على ملف التثبيت الناتج: {out_exe}")

    sz_mb = os.path.getsize(out_exe) / (1024 * 1024)
    print(f"  [✓] تم بناء واستخراج مثبّت سطح المكتب الشامل (Win 10/11): {os.path.basename(out_exe)} ({sz_mb:.1f} MB)")
    return out_exe

def build_desktop_installer(version: str = None) -> str:
    if not version:
        version = get_app_version()
    build_launcher(version)
    iss_path = generate_inno_script(version)
    return compile_installer(iss_path, version)

def main():
    print("=================================================================")
    print("  بناء مثبّت سطح المكتب الذكي والشامل (Windows 10 & 11)")
    print("=================================================================")
    version = get_app_version()
    print(f"رقم الإصدار الحالي: v{version}")
    print(f"مسار الإخراج الموحد: {EXECUTABLES_OUTPUT_DIR}")

    build_fe = os.path.join(DESKTOP_DIR, "build_frontend.py")
    if os.path.exists(build_fe):
        subprocess.run([os.path.join(DESKTOP_DIR, "python_runtime", "python.exe"), build_fe], check=True)

    out_exe = build_desktop_installer(version)
    print(f"\n[✓] اكتمل الاستخراج بنجاح: {out_exe}")

if __name__ == "__main__":
    main()
