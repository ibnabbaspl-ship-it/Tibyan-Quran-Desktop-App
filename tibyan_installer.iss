; Inno Setup 6 Smart Installer Script for Tibyan Quran Desktop Application
; Compatible with Windows 10 & Windows 11 (Clean Install + Auto-Detect Upgrade with Zero Data Loss)
#define MyAppName "مقرأة التبيان لعلوم القرآن"
#define MyAppVersion "1.0.21"
#define MyAppPublisher "منظومة مقرأة التبيان لعلوم القرآن"
#define MyAppExeName "مقرأة_التبيان.exe"

[Setup]
AppId={{E68F3B90-1122-4D90-95B8-TIBYANQURAN01}}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
UsePreviousAppDir=yes
AllowNoIcons=yes
MinVersion=10.0
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
CloseApplications=yes
RestartApplications=no
OutputDir=C:\Users\LinuxOS\Desktop\Tibyan_Project\[All executable files for various devices]
OutputBaseFilename=TibyanQuran_Setup_v{#MyAppVersion}
SetupIconFile=C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\app.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
; Main Executable and Launchers
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\مقرأة_التبيان.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\TibyanQuran_v1.0.21.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\app.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\app.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\database.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\security_utils.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\encryption_utils.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\excel_exporter.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\tajweed_rules_data.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\absence_reasons_data.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\populate_quran_divisions.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\sheikh_sanad_seed.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\purge_and_seed.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\arabic_tashkeel.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\build_frontend.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\requirements.txt"; DestDir: "{app}"; Flags: ignoreversion

; Embedded Isolated Python Runtime
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\python_runtime\*"; DestDir: "{app}\python_runtime"; Flags: ignoreversion recursesubdirs createallsubdirs

; Core Application Directories
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\static\*"; DestDir: "{app}\static"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\templates\*"; DestDir: "{app}\templates"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\frontend\*"; DestDir: "{app}\frontend"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\repositories\*"; DestDir: "{app}\repositories"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\routers\*"; DestDir: "{app}\routers"; Flags: ignoreversion recursesubdirs createallsubdirs

; Complete Operational & Encyclopedic Databases (Protected on Upgrade via onlyifdoesntexist)
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\data\quran_tajweed.db"; DestDir: "{app}\data"; Flags: onlyifdoesntexist
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\data\quran_albahes.db"; DestDir: "{app}\data"; Flags: onlyifdoesntexist

[Dirs]
Name: "{app}\data"; Permissions: users-modify
Name: "{app}\backups"; Permissions: users-modify

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\app.ico"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\app.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#MyAppName}}"; Flags: nowait postinstall skipifsilent

[Code]
function IsExistingInstallation(TargetDir: string): Boolean;
var
  DbPath: string;
begin
  DbPath := AddBackslash(TargetDir) + 'data\quran_tajweed.db';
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
  DbPath := AddBackslash(AppDir) + 'data\quran_tajweed.db';
  if FileExists(DbPath) then
  begin
    BackupDir := AddBackslash(AppDir) + 'backups\pre_upgrade_backups';
    ForceDirectories(BackupDir);
    Stamp := GetDateTimeString('yyyy-mm-dd_hh-nn-ss', '-', '-');
    BackupBase := AddBackslash(BackupDir) + 'quran_tajweed_pre_v{#MyAppVersion}_' + Stamp + '.db';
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
    BackupExistingDatabase(ExpandConstant('{app}'));
  end;
end;
