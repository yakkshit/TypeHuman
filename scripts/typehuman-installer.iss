#ifndef MyAppVersion
  #define MyAppVersion "0.6.13"
#endif

[Setup]
AppId={{8D6E3B74-3A2C-4F5A-9D48-2E1A0B9C7E12}
AppName=TypeHuman (.th)
AppVersion={#MyAppVersion}
AppPublisher=CedzLabs
AppPublisherURL=https://typehuman.cedzlabs.com
AppSupportURL=https://github.com/yakkshit/TypeHuman/issues
AppUpdatesURL=https://github.com/yakkshit/TypeHuman/releases
DefaultDirName={localappdata}\Programs\TypeHuman
DefaultGroupName=TypeHuman
PrivilegesRequired=lowest
LicenseFile=..\LICENSE
OutputDir=..
OutputBaseFilename=TypeHuman-Setup-x64
SetupIconFile=typehuman.ico
UninstallDisplayIcon={app}\typehuman.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ChangesEnvironment=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\th-windows-x64.exe"; DestDir: "{app}\bin"; DestName: "th.exe"; Flags: ignoreversion
Source: "..\th-windows-x64.exe"; DestDir: "{app}\bin"; DestName: "typehuman.exe"; Flags: ignoreversion
Source: "typehuman.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\TypeHuman Studio IDE"; Filename: "{app}\bin\th.exe"; Parameters: "ide"; IconFilename: "{app}\typehuman.ico"; Comment: "Launch TypeHuman Studio IDE & Terminal Runner"
Name: "{group}\TypeHuman REPL"; Filename: "{app}\bin\th.exe"; Parameters: "repl"; IconFilename: "{app}\typehuman.ico"; Comment: "Launch TypeHuman Interactive Terminal"
Name: "{group}\Uninstall TypeHuman"; Filename: "{uninstallexe}"
Name: "{autodesktop}\TypeHuman Studio IDE"; Filename: "{app}\bin\th.exe"; Parameters: "ide"; IconFilename: "{app}\typehuman.ico"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Environment"; ValueType: expandsz; ValueName: "Path"; ValueData: "{olddata};{app}\bin"; Check: NeedsAddPath(ExpandConstant('{app}\bin'))

[Run]
Filename: "{app}\bin\th.exe"; Parameters: "ide"; Description: "Launch TypeHuman Studio IDE"; Flags: postinstall skipifsilent nowait

[Code]
function NeedsAddPath(Param: string): boolean;
var
  OrigPath: string;
begin
  if not RegQueryStringValue(HKEY_CURRENT_USER, 'Environment', 'Path', OrigPath) then
  begin
    Result := True;
    exit;
  end;
  Result := Pos(';' + Uppercase(Param) + ';', ';' + Uppercase(OrigPath) + ';') = 0;
end;
