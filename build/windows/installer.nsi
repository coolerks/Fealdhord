!include "MUI2.nsh"

!ifndef VERSION
  !define VERSION "0.1.0"
!endif
!ifndef ARCH
  !define ARCH "amd64"
!endif
!ifndef EXE_PATH
  !define EXE_PATH "Fealdhord.exe"
!endif
!ifndef ICON_PATH
  !define ICON_PATH "Fealdhord.ico"
!endif
!ifndef OUT_FILE
  !define OUT_FILE "Fealdhord-Setup.exe"
!endif

Name "折栈 ${VERSION}"
OutFile "${OUT_FILE}"
Unicode True
ManifestDPIAware true
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Fealdhord"
InstallDirRegKey HKCU "Software\Fealdhord" "InstallDir"

!define MUI_ICON "${ICON_PATH}"
!define MUI_UNICON "${ICON_PATH}"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Fealdhord.exe"
!define MUI_FINISHPAGE_RUN_TEXT "立即运行折栈"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "English"

; 安装前检测折栈是否正在运行，若在运行则弹窗询问用户是否关闭并继续。
Function ConfirmCloseRunningApp
  nsExec::ExecToStack 'cmd /C tasklist /FI "IMAGENAME eq Fealdhord.exe" /NH | find /I "Fealdhord.exe"'
  Pop $0
  Pop $1
  StrCmp $0 "0" 0 done
  MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "检测到「折栈」正在运行。$\r$\n$\r$\n点击「确定」将关闭折栈并继续安装，点击「取消」退出安装向导。" IDOK close_app
  Abort
close_app:
  nsExec::ExecToStack 'taskkill /IM Fealdhord.exe /T'
  Pop $0
  Pop $1
  Sleep 600
  nsExec::ExecToStack 'taskkill /F /IM Fealdhord.exe /T'
  Pop $0
  Pop $1
  Sleep 400
done:
FunctionEnd

Function un.ConfirmCloseRunningApp
  nsExec::ExecToStack 'cmd /C tasklist /FI "IMAGENAME eq Fealdhord.exe" /NH | find /I "Fealdhord.exe"'
  Pop $0
  Pop $1
  StrCmp $0 "0" 0 done
  MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "检测到「折栈」正在运行。$\r$\n$\r$\n点击「确定」将关闭折栈并继续卸载，点击「取消」中止卸载。" IDOK close_app
  Abort
close_app:
  nsExec::ExecToStack 'taskkill /IM Fealdhord.exe /T'
  Pop $0
  Pop $1
  Sleep 500
  nsExec::ExecToStack 'taskkill /F /IM Fealdhord.exe /T'
  Pop $0
  Pop $1
  Sleep 300
done:
FunctionEnd

Section "主程序" SecMain
  Call ConfirmCloseRunningApp

  SetOutPath "$INSTDIR"
  File "/oname=Fealdhord.exe" "${EXE_PATH}"

  WriteRegStr HKCU "Software\Fealdhord" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fealdhord" "DisplayName" "折栈"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fealdhord" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fealdhord" "Publisher" "Fealdhord"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fealdhord" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fealdhord" "DisplayIcon" "$INSTDIR\Fealdhord.exe"

  CreateDirectory "$SMPROGRAMS\折栈"
  CreateShortcut "$SMPROGRAMS\折栈\折栈.lnk" "$INSTDIR\Fealdhord.exe"
  CreateShortcut "$DESKTOP\折栈.lnk" "$INSTDIR\Fealdhord.exe"

  WriteUninstaller "$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
  Call un.ConfirmCloseRunningApp

  Delete "$DESKTOP\折栈.lnk"
  Delete "$DESKTOP\折栈 Fealdhord.lnk"
  Delete "$SMPROGRAMS\折栈\折栈.lnk"
  RMDir "$SMPROGRAMS\折栈"
  Delete "$SMPROGRAMS\Fealdhord\折栈.lnk"
  Delete "$SMPROGRAMS\Fealdhord\折栈 Fealdhord.lnk"
  RMDir "$SMPROGRAMS\Fealdhord"
  Delete "$INSTDIR\Fealdhord.exe"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fealdhord"
  DeleteRegKey HKCU "Software\Fealdhord"
SectionEnd
