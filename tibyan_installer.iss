; Inno Setup Script for Tibyan Quran Desktop Application
#define MyAppName "مقرأة التبيان لعلوم القرآن"
#define MyAppVersion "1.0.13"
#define MyAppPublisher "منظومة مقرأة التبيان لعلوم القرآن"
#define MyAppExeName "مقرأة_التبيان.exe"

[Setup]
AppId={{E68F3B90-1122-4D90-95B8-TIBYANQURAN13}}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=C:\Users\LinuxOS\Desktop\Tibyan_Project
OutputBaseFilename=تثبيت_مقرأة_التبيان_v{#MyAppVersion}
SetupIconFile=C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\app.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
DisableProgramGroupPage=yes

[Languages]
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
; Main Executable and Launchers
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\مقرأة_التبيان.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\TibyanQuran_v1.0.13.exe"; DestDir: "{app}"; Flags: ignoreversion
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
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\build_frontend.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\requirements.txt"; DestDir: "{app}"; Flags: ignoreversion

; Embedded Python Runtime (Isolated Engine)
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\python_runtime\*"; DestDir: "{app}\python_runtime"; Flags: ignoreversion recursesubdirs createallsubdirs

; Core Application Directories
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\static\*"; DestDir: "{app}\static"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\templates\*"; DestDir: "{app}\templates"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\frontend\*"; DestDir: "{app}\frontend"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\repositories\*"; DestDir: "{app}\repositories"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\routers\*"; DestDir: "{app}\routers"; Flags: ignoreversion recursesubdirs createallsubdirs

; Complete Encyclopedic and Operational Databases (Preserving data on re-install)
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\data\quran_tajweed.db"; DestDir: "{app}\data"; Flags: onlyifdoesntexist
Source: "C:\Users\LinuxOS\Desktop\Tibyan_Project\TibyanQuranDesktopApp\data\quran_albahes.db"; DestDir: "{{app}}\data"; Flags: onlyifdoesntexist

[Dirs]
Name: "{app}\data"; Permissions: users-modify
Name: "{app}\backups"; Permissions: users-modify

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\app.ico"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\app.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#MyAppName}}"; Flags: nowait postinstall skipifsilent
