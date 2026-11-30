# -*- coding: utf-8 -*-
"""
أداة بناء النسخة الكاملة لسطح المكتب وحزمة التثبيت المستقلة (Full Standalone Installer Builder)
لمنظومة مقرأة التبيان لعلوم القرآن
يقوم هذا السكربت بـ:
1. التحقق من النسخة الحالية وبناء ملفات التشغيل المحدثة.
2. بناء حزمة التثبيت التنفيذية الشاملة (Setup.exe) باستخدام Inno Setup 6 متضمنة كافة محركات التشغيل وقواعد البيانات والموارد.
3. بناء النسخة المحمولة الشاملة (Portable ZIP) للتشغيل المباشر من الفلاشة بدون تثبيت.
"""

import os
import sys
import re
import shutil
import subprocess
import zipfile
import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DESKTOP_DIR = os.path.join(BASE_DIR, "TibyanQuranDesktopApp")
ISCC_PATH = r"C:\Users\LinuxOS\AppData\Local\Programs\Inno Setup 6\ISCC.exe"
CSC_PATH = r"C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

def get_app_version():
    sec_file = os.path.join(DESKTOP_DIR, "security_utils.py")
    if os.path.exists(sec_file):
        with open(sec_file, "r", encoding="utf-8") as f:
            for line in f:
                if "APP_VERSION" in line and "=" in line:
                    m = re.search(r'["\']([^"\']+)["\']', line)
                    if m:
                        return m.group(1)
    return "1.0.13"

def build_launcher(version):
    print("  [*] تجميع ملف التشغيل التنفيذي المباشر عبر C#...")
    icon_path = os.path.join(DESKTOP_DIR, "app.ico")
    prog_cs = os.path.join(DESKTOP_DIR, "Program.cs")
    out_exe = os.path.join(DESKTOP_DIR, f"TibyanQuran_v{version}.exe")
    cmd = [CSC_PATH, "/target:winexe", f"/win32icon:{icon_path}", f"/out:{out_exe}", prog_cs]
    subprocess.run(cmd, check=True, capture_output=True)
    shutil.copy2(out_exe, os.path.join(DESKTOP_DIR, "مقرأة_التبيان.exe"))
    shutil.copy2(out_exe, os.path.join(BASE_DIR, f"TibyanQuran_v{version}.exe"))
    shutil.copy2(out_exe, os.path.join(BASE_DIR, "مقرأة_التبيان.exe"))
    print(f"  [✓] تم تجهيز ملف التشغيل: TibyanQuran_v{version}.exe ومقرأة_التبيان.exe")

def generate_inno_script(version):
    iss_path = os.path.join(DESKTOP_DIR, "tibyan_installer.iss")
    clean_version = version.replace("v", "")
    
    iss_content = f"""; Inno Setup Script for Tibyan Quran Desktop Application
#define MyAppName "مقرأة التبيان لعلوم القرآن"
#define MyAppVersion "{clean_version}"
#define MyAppPublisher "منظومة مقرأة التبيان لعلوم القرآن"
#define MyAppExeName "مقرأة_التبيان.exe"

[Setup]
AppId={{{{E68F3B90-1122-4D90-95B8-TIBYANQURAN13}}}}
AppName={{#MyAppName}}
AppVersion={{#MyAppVersion}}
AppPublisher={{#MyAppPublisher}}
DefaultDirName={{autopf}}\\{{#MyAppName}}
DefaultGroupName={{#MyAppName}}
AllowNoIcons=yes
OutputDir={BASE_DIR}
OutputBaseFilename=تثبيت_مقرأة_التبيان_v{{#MyAppVersion}}
SetupIconFile={os.path.join(DESKTOP_DIR, "app.ico")}
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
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
Source: "{os.path.join(DESKTOP_DIR, "purge_and_seed.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "build_frontend.py")}"; DestDir: "{{app}}"; Flags: ignoreversion
Source: "{os.path.join(DESKTOP_DIR, "requirements.txt")}"; DestDir: "{{app}}"; Flags: ignoreversion

; Embedded Python Runtime (Isolated Engine)
Source: "{os.path.join(DESKTOP_DIR, "python_runtime")}\\*"; DestDir: "{{app}}\\python_runtime"; Flags: ignoreversion recursesubdirs createallsubdirs

; Core Application Directories
Source: "{os.path.join(DESKTOP_DIR, "static")}\\*"; DestDir: "{{app}}\\static"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "templates")}\\*"; DestDir: "{{app}}\\templates"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "frontend")}\\*"; DestDir: "{{app}}\\frontend"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "repositories")}\\*"; DestDir: "{{app}}\\repositories"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{os.path.join(DESKTOP_DIR, "routers")}\\*"; DestDir: "{{app}}\\routers"; Flags: ignoreversion recursesubdirs createallsubdirs

; Complete Encyclopedic and Operational Databases (Preserving data on re-install)
Source: "{os.path.join(DESKTOP_DIR, "data", "quran_tajweed.db")}"; DestDir: "{{app}}\\data"; Flags: onlyifdoesntexist
"""
    # Check if quran_albahes.db exists and include it
    albahes_db = os.path.join(DESKTOP_DIR, "data", "quran_albahes.db")
    if os.path.exists(albahes_db):
        iss_content += f"""Source: "{albahes_db}"; DestDir: "{{{{app}}}}\\data"; Flags: onlyifdoesntexist\n"""

    iss_content += f"""
[Dirs]
Name: "{{app}}\\data"; Permissions: users-modify
Name: "{{app}}\\backups"; Permissions: users-modify

[Icons]
Name: "{{group}}\\{{#MyAppName}}"; Filename: "{{app}}\\{{#MyAppExeName}}"; IconFilename: "{{app}}\\app.ico"
Name: "{{group}}\\{{cm:UninstallProgram,{{#MyAppName}}}}"; Filename: "{{uninstallexe}}"
Name: "{{autodesktop}}\\{{#MyAppName}}"; Filename: "{{app}}\\{{#MyAppExeName}}"; IconFilename: "{{app}}\\app.ico"; Tasks: desktopicon

[Run]
Filename: "{{app}}\\{{#MyAppExeName}}"; Description: "{{cm:LaunchProgram,{{#MyAppName}}}}"; Flags: nowait postinstall skipifsilent
"""
    with open(iss_path, "w", encoding="utf-8") as f:
        f.write(iss_content)
    return iss_path

def compile_installer(iss_path, version):
    print("  [*] جاري تجميع ملف التثبيت الاحترافي الشامل عبر Inno Setup 6...")
    cmd = [ISCC_PATH, iss_path]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print("  [!] خطأ أثناء تجميع Inno Setup:")
        print(result.stderr or result.stdout)
        raise RuntimeError("Inno Setup Compilation Failed")
    
    clean_version = version.replace("v", "")
    ar_exe = os.path.join(BASE_DIR, f"تثبيت_مقرأة_التبيان_v{clean_version}.exe")
    en_exe = os.path.join(BASE_DIR, f"TibyanQuran_Setup_v{clean_version}.exe")
    if os.path.exists(ar_exe):
        shutil.copy2(ar_exe, en_exe)
        sz_mb = os.path.getsize(ar_exe) / (1024 * 1024)
        print(f"  [✓] تم بناء واستخراج ملف التثبيت الشامل بنجاح: {os.path.basename(ar_exe)} ({sz_mb:.1f} MB)")
        print(f"  [✓] نسخة إنجليزية مطابقة جاهزة للتوزيع: {os.path.basename(en_exe)}")
        return ar_exe
    return None

def build_portable_zip(version):
    print("  [*] جاري بناء حزمة النسخة المحمولة (Portable ZIP) الشاملة...")
    clean_version = version.replace("v", "")
    zip_name = f"مقرأة_التبيان_نسخة_محمولة_v{clean_version}.zip"
    zip_path = os.path.join(BASE_DIR, zip_name)

    exclude_dirs = {'.git', 'backups', 'node_modules', 'tests', '__pycache__', '.app_profile'}
    exclude_extensions = {'.log', '.tmp', '.apk', '.docx', '.zip'}

    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for root, dirs, files in os.walk(DESKTOP_DIR):
            dirs[:] = [d for d in dirs if d not in exclude_dirs]
            for file in files:
                ext = os.path.splitext(file)[1].lower()
                if ext in exclude_extensions:
                    continue
                if file.startswith("TibyanQuranDesktopApp_v"):
                    continue
                if file.startswith("TibyanQuran_v") and not file.startswith(f"TibyanQuran_v{clean_version}"):
                    continue
                if file.startswith("TibyanUpdater_v"):
                    continue

                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, DESKTOP_DIR)
                arc_name = os.path.join("TibyanQuran", rel_path)
                zf.write(full_path, arc_name)

    sz_mb = os.path.getsize(zip_path) / (1024 * 1024)
    print(f"  [✓] تم إنشاء حزمة النسخة المحمولة بنجاح: {zip_name} ({sz_mb:.1f} MB)")
    return zip_path

def main():
    print("=================================================================")
    print("  استخراج النسخة الكاملة لسطح المكتب وحزم التثبيت والتوزيع الشاملة")
    print("=================================================================")
    version = get_app_version()
    print(f"رقم الإصدار الحالي: v{version}")

    # 1. بناء الواجهة
    build_fe = os.path.join(DESKTOP_DIR, "build_frontend.py")
    if os.path.exists(build_fe):
        subprocess.run([os.path.join(DESKTOP_DIR, "python_runtime", "python.exe"), build_fe], check=True)

    # 2. بناء ملف التشغيل التنفيذي C#
    build_launcher(version)

    # 3. بناء Inno Setup Script وتجميعه
    iss_file = generate_inno_script(version)
    installer_exe = compile_installer(iss_file, version)

    # 4. بناء النسخة المحمولة (Portable ZIP)
    portable_zip = build_portable_zip(version)

    print("\n=================================================================")
    print("  [اكتمل بنجاح] حزم سطح المكتب المستقلة جاهزة للعمل على أي جهاز:")
    print(f"  1. ملف التثبيت التنفيذي المباشر: {os.path.basename(installer_exe)}")
    print(f"  2. النسخة الإنجليزية المرادفة: TibyanQuran_Setup_v{version}.exe")
    print(f"  3. النسخة المحمولة بدون تثبيت: {os.path.basename(portable_zip)}")
    print("=================================================================\n")

if __name__ == "__main__":
    main()
