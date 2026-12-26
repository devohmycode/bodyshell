; The app's installer for Windows. installer\build.ps1 compiles it, with the values it reads in the project: nothing here
; names the app. It installs for the current user only, without administrator rights.
;
; Options without a window: /S, and /D=<folder>, last and without quotes.

Unicode true
ManifestDPIAware true

!include MUI2.nsh
!include LogicLib.nsh
!include FileFunc.nsh

; This file is UTF-8: read in the PC's own code page, its French would come out wrong.
!if "é" != "${U+E9}"
  !error "makensis must read this file as UTF-8: run installer\build.ps1"
!endif

!macro Needs VALUE
  !ifndef ${VALUE}
    !error "${VALUE} is missing: run installer\build.ps1"
  !endif
!macroend
!insertmacro Needs PRODUCT      ; the app's name, as people read it
!insertmacro Needs FILE_NAME    ; the same as a file name, for its folder and its shortcuts
!insertmacro Needs KEY          ; its name in code, for the list of installed apps
!insertmacro Needs PUBLISHER
!insertmacro Needs VERSION
!insertmacro Needs FILE_VERSION ; the version, in four numbers
!insertmacro Needs PROGRAM      ; the executable that cargo built
!insertmacro Needs EXE          ; its file name
!insertmacro Needs ICON
!insertmacro Needs OUTFILE      ; the installer to write

!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${KEY}"
; (on a button or a label, "&" underlines the next letter and "&&" shows an "&")
!searchreplace PRODUCT_LABEL "${PRODUCT}" "&" "&&"

Name "${PRODUCT}" "${PRODUCT_LABEL}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${FILE_NAME}"
InstallDirRegKey HKCU "${UNINSTALL_KEY}" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "${PRODUCT_LABEL} ${VERSION}"

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
; The desktop shortcut is the person's choice: a box on the last page, not ticked.
!define MUI_FINISHPAGE_SHOWREADME ""
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED
!define MUI_FINISHPAGE_SHOWREADME_TEXT "$(DesktopShortcut)"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION CreateDesktopShortcut
; (NSIS's own French is too long for this label)
!define MUI_UNCONFIRMPAGE_TEXT_LOCATION "$(InstalledIn)"

!insertmacro MUI_PAGE_WELCOME
; (for terms to accept, add here: !insertmacro MUI_PAGE_LICENSE "..\LICENSE")
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

; (NSIS takes the language of Windows, else the first one)
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "French"

LangString StillOpen ${LANG_ENGLISH} "${PRODUCT} is still open. Close it, then try again."
LangString StillOpen ${LANG_FRENCH} "Le programme ${PRODUCT} est encore ouvert. Fermez-le, puis réessayez."
LangString DesktopShortcut ${LANG_ENGLISH} "Create a desktop shortcut"
LangString DesktopShortcut ${LANG_FRENCH} "Créer un raccourci sur le Bureau"
LangString InstalledIn ${LANG_ENGLISH} "Installed in:"
LangString InstalledIn ${LANG_FRENCH} "Installé dans :"

; The installer's own properties (where "$$", a "$" in any other text, stays as it is written).
!searchreplace SHOWN_PRODUCT "${PRODUCT}" "$$" "$"
!searchreplace SHOWN_PUBLISHER "${PUBLISHER}" "$$" "$"
VIProductVersion "${FILE_VERSION}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "CompanyName" "${SHOWN_PUBLISHER}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "ProductName" "${SHOWN_PRODUCT}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "FileDescription" "${SHOWN_PRODUCT} Setup"
VIAddVersionKey /LANG=${LANG_ENGLISH} "LegalCopyright" "${SHOWN_PUBLISHER}"

; Waits for the person to close the app: there may be work in it, so it is never stopped from here. One that is closing
; is waited for a moment first.
!macro WaitClosed FILE
  !define WAIT_ID ${__LINE__}
  StrCpy $1 0
  wait_${WAIT_ID}:
  ${If} ${FileExists} "$INSTDIR\${FILE}"
    ClearErrors
    FileOpen $2 "$INSTDIR\${FILE}" a
    ${If} ${Errors}
      IntOp $1 $1 + 1
      ${If} $1 < 10
        Sleep 500
        Goto wait_${WAIT_ID}
      ${EndIf}
      StrCpy $1 0
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(StillOpen)" /SD IDCANCEL IDRETRY wait_${WAIT_ID}
      SetErrorLevel 2
      Quit
    ${EndIf}
    FileClose $2
  ${EndIf}
  !undef WAIT_ID
!macroend

Function CreateDesktopShortcut
  CreateShortcut "$DESKTOP\${FILE_NAME}.lnk" "$INSTDIR\${EXE}"
FunctionEnd

Section "App"
  SectionIn RO
  !insertmacro WaitClosed "${EXE}"

  ; The licences travel with the app. What else your app needs beside it goes here, and in "Uninstall" below.
  SetOutPath "$INSTDIR\licenses"
  File "..\assets\fonts\*-OFL.txt"
  File "/oname=gpui-ce-APACHE-2.0.txt" "..\vendor\gpui_ce_windows\LICENSE-APACHE"
  SetOutPath "$INSTDIR"
  File "/oname=LICENSE.txt" "..\LICENSE"
  File "/oname=THIRD_PARTY_NOTICES.txt" "..\THIRD_PARTY_NOTICES.md"
  File "/oname=${EXE}" "${PROGRAM}"

  WriteUninstaller "$INSTDIR\uninstall.exe"
  CreateShortcut "$SMPROGRAMS\${FILE_NAME}.lnk" "$INSTDIR\${EXE}"
  ; (one that is there already follows the app, which may change folder)
  ${If} ${FileExists} "$DESKTOP\${FILE_NAME}.lnk"
    Call CreateDesktopShortcut
  ${EndIf}

  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "${PRODUCT}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" '"$INSTDIR\${EXE}"'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "QuietUninstallString" '"$INSTDIR\uninstall.exe" /S'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "EstimatedSize" "$0"
SectionEnd

Section "Uninstall"
  !insertmacro WaitClosed "${EXE}"

  Delete "$SMPROGRAMS\${FILE_NAME}.lnk"
  Delete "$DESKTOP\${FILE_NAME}.lnk"
  Delete "$INSTDIR\licenses\*-OFL.txt"
  Delete "$INSTDIR\licenses\gpui-ce-APACHE-2.0.txt"
  RMDir "$INSTDIR\licenses"
  Delete "$INSTDIR\LICENSE.txt"
  Delete "$INSTDIR\THIRD_PARTY_NOTICES.txt"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  ; What the person did with the app stays: its folders in %APPDATA% and %LOCALAPPDATA%.
SectionEnd
