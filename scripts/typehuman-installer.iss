#ifndef MyAppVersion
  #define MyAppVersion "0.6.12"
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
DisableProgramGroupPage=yes
LicenseFile=..\LICENSE
OutputDir=..
OutputBaseFilename=TypeHuman-Setup-x64
SetupIconFile=typehuman.ico
UninstallDisplayIcon={app}\bin\th.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ChangesEnvironment=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Files]
Source: "..\th-windows-x64.exe"; DestDir: "{app}\bin"; DestName: "th.exe"; Flags: ignoreversion
Source: "..\th-windows-x64.exe"; DestDir: "{app}\bin"; DestName: "typehuman.exe"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Registry]
Root: HKCU; Subkey: "Environment"; ValueType: expandsz; ValueName: "Path"; ValueData: "{olddata};{app}\bin"; Check: NeedsAddPath(ExpandConstant('{app}\bin'))

[Run]
Filename: "cmd.exe"; Parameters: "/c ""{app}\bin\th.exe"" --version & pause"; Description: "Verify TypeHuman CLI (th --version)"; Flags: postinstall skipifsilent nowait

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
