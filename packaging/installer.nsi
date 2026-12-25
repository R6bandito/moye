Unicode true
ManifestDPIAware true
RequestExecutionLevel user
SetCompressor zlib
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"
!define APPKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Moye"
!define OPENAPP "Software\Classes\Applications\墨页.exe"
Name "墨页"
OutFile "@OUT@"
InstallDir "D:\Moye"
!define MUI_ICON "@ICON@"
!define MUI_UNICON "@ICON@"
VIProductVersion "@VER@.0"
VIAddVersionKey "ProductName" "墨页"
VIAddVersionKey "FileDescription" "墨页安装程序"
VIAddVersionKey "FileVersion" "@VER@"
VIAddVersionKey "LegalCopyright" "Moye"
!define MUI_WELCOMEPAGE_TITLE "安装墨页 @VER@"
!define MUI_WELCOMEPAGE_TEXT "墨页默认安装到 D:\Moye，下一步可以自选安装位置，并会创建桌面和开始菜单快捷方式。$\r$\n$\r$\n若旧版装在 C 盘，改装到 D 盘不会自动删除旧程序；文档、历史和设置保持原样。"
!insertmacro MUI_PAGE_WELCOME
!define MUI_DIRECTORYPAGE_TEXT_TOP "请选择墨页的安装目录。默认 D:\Moye，可点击浏览切换到其他磁盘或文件夹。若想原地升级，可选择已有墨页安装目录。"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\墨页.exe"
!insertmacro MUI_PAGE_FINISH
!define MUI_UNCONFIRMPAGE_TEXT_TOP "确认卸载墨页。仅删除本次安装的程序、专属快捷方式和对应注册信息；你的 Markdown 文档、图片、历史版本、恢复稿和个人设置都将保留。"
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

!macro CheckClosed
 IfFileExists "$INSTDIR\墨页.exe" 0 free
 ClearErrors
 FileOpen $2 "$INSTDIR\墨页.exe" a
 IfErrors busy
 FileClose $2
 Goto free
 busy:
 MessageBox MB_ICONSTOP "请先退出墨页再继续。" /SD IDOK
 Abort
 free:
!macroend

Section
 ${IfNot} ${RunningX64}
 Abort "需要 64 位 Windows。"
 ${EndIf}
 # Never use a drive root or overwrite an unrelated non-empty directory.
 ${GetRoot} $INSTDIR $0
 StrCmp $INSTDIR "$0" occupied
 StrCmp $INSTDIR "$0\" occupied
 IfFileExists "$INSTDIR\*.*" 0 ready
 ClearErrors
 FindFirst $R0 $R1 "$INSTDIR\*"
 IfErrors ready
 check_empty:
 StrCmp $R1 "." next_entry
 StrCmp $R1 ".." next_entry
 StrCmp $R1 "" dir_empty
 FindClose $R0
 IfFileExists "$INSTDIR\墨页.exe" 0 occupied
 IfFileExists "$INSTDIR\Uninstall.exe" 0 occupied
 IfFileExists "$INSTDIR\resources\app\package.json" ready occupied
 next_entry:
 ClearErrors
 FindNext $R0 $R1
 IfErrors dir_empty
 Goto check_empty
 dir_empty:
 FindClose $R0
 Goto ready
 occupied:
 MessageBox MB_ICONSTOP "请选择空文件夹或已安装墨页的目录，不能覆盖其他程序或磁盘根目录。" /SD IDOK
 Abort
 ready:
 # Isolated /NOINTEGRATION test installs do not affect the registered app.
 ${GetParameters} $0
 ClearErrors
 ${GetOptions} $0 "/NOINTEGRATION" $1
 IfErrors check_previous old_closed
 check_previous:
 # An older registered install may be running from a different drive.
 ReadRegStr $R2 HKCU "${APPKEY}" "InstallLocation"
 StrCmp $R2 "" old_closed
 StrCmp $R2 $INSTDIR old_closed
 IfFileExists "$R2\墨页.exe" 0 old_closed
 ClearErrors
 FileOpen $R3 "$R2\墨页.exe" a
 IfErrors old_busy
 FileClose $R3
 Goto old_closed
 old_busy:
 MessageBox MB_ICONSTOP "请先关闭原来安装的墨页，再继续安装新版。" /SD IDOK
 Abort
 old_closed:
 !insertmacro CheckClosed
 SetOverwrite on
 ClearErrors
@FILES@
 IfErrors 0 success
 Abort "写入失败，请检查磁盘空间。"
 success:
 SetOutPath "$INSTDIR"
 ClearErrors
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 IfErrors install_metadata_failed
 WriteINIStr "$INSTDIR\.moye-install.ini" "Install" "Product" "Moye"
 IfErrors install_metadata_failed
 WriteINIStr "$INSTDIR\.moye-install.ini" "Install" "Location" "$INSTDIR"
 IfErrors install_metadata_failed
 WriteINIStr "$INSTDIR\.moye-install.ini" "Install" "Version" "@VER@"
 IfErrors install_metadata_failed
 Goto install_metadata_ok
 install_metadata_failed:
 MessageBox MB_ICONSTOP "无法创建卸载程序或安装记录，请检查目录权限。" /SD IDOK
 Abort
 install_metadata_ok:
 ${GetParameters} $0
 ClearErrors
 ${GetOptions} $0 "/NOINTEGRATION" $1
 ${If} ${Errors}
 SetShellVarContext current
 CreateShortCut "$SMPROGRAMS\墨页.lnk" "$INSTDIR\墨页.exe"
 CreateShortCut "$SMPROGRAMS\卸载墨页.lnk" "$INSTDIR\Uninstall.exe"
 CreateShortCut "$DESKTOP\墨页.lnk" "$INSTDIR\墨页.exe"
 WriteRegStr HKCU "${APPKEY}" "DisplayName" "墨页"
 WriteRegStr HKCU "${APPKEY}" "DisplayVersion" "@VER@"
 WriteRegStr HKCU "${APPKEY}" "InstallLocation" "$INSTDIR"
 WriteRegStr HKCU "${APPKEY}" "DisplayIcon" "$INSTDIR\墨页.exe"
 WriteRegStr HKCU "${APPKEY}" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
 WriteRegDWORD HKCU "${APPKEY}" "NoModify" 1
 WriteRegDWORD HKCU "${APPKEY}" "NoRepair" 1
 # Register the chosen executable as an Open with application. Do not
 # overwrite extension defaults or Windows UserChoice.
 WriteRegStr HKCU "${OPENAPP}" "FriendlyAppName" "墨页"
 WriteRegStr HKCU "${OPENAPP}\shell\open\command" "" '$\"$INSTDIR\墨页.exe$\" $\"%1$\"'
 WriteRegStr HKCU "${OPENAPP}\SupportedTypes" ".md" ""
 WriteRegStr HKCU "${OPENAPP}\SupportedTypes" ".markdown" ""
 ${EndIf}
SectionEnd

Section "Uninstall"
 # The uninstaller only operates on the directory recorded by this installation.
 ReadINIStr $R4 "$INSTDIR\.moye-install.ini" "Install" "Product"
 StrCmp $R4 "Moye" 0 invalid_install
 ReadINIStr $R4 "$INSTDIR\.moye-install.ini" "Install" "Location"
 StrCmp $R4 $INSTDIR 0 invalid_install
 ${GetRoot} $INSTDIR $0
 StrCmp $INSTDIR "$0" invalid_install
 StrCmp $INSTDIR "$0\" invalid_install
 Goto verified_install
 invalid_install:
 MessageBox MB_ICONSTOP "卸载记录不存在或安装路径不匹配。为避免误删，已停止。" /SD IDOK
 SetErrorLevel 1
 Abort
 verified_install:
 # Refuse directory junctions/symlinks before touching any bundled file.
@CHECKDIRS@
 Goto safe_install
 unsafe_reparse:
 MessageBox MB_ICONSTOP "安装目录中出现目录链接。为避免误删链接目标，已停止卸载。" /SD IDOK
 SetErrorLevel 1
 Abort
 safe_install:
 !insertmacro CheckClosed
 SetOutPath "$TEMP"
 # Generated list contains only shipped files; RMDir is non-recursive.
@REMOVE@
 Goto removed_files
 remove_failed:
 MessageBox MB_ICONSTOP "部分程序文件仍被占用或无法删除。卸载入口已保留，请关闭墨页后重试。" /SD IDOK
 SetErrorLevel 1
 Abort
 removed_files:
 SetShellVarContext current
 ReadRegStr $0 HKCU "${APPKEY}" "InstallLocation"
 ${If} $0 == $INSTDIR
 Delete "$SMPROGRAMS\墨页.lnk"
 Delete "$SMPROGRAMS\卸载墨页.lnk"
 Delete "$DESKTOP\墨页.lnk"
 ReadRegStr $1 HKCU "${OPENAPP}\shell\open\command" ""
 StrCmp $1 '$\"$INSTDIR\墨页.exe$\" $\"%1$\"' 0 skip_openapp
 DeleteRegValue HKCU "${OPENAPP}\shell\open\command" ""
 DeleteRegValue HKCU "${OPENAPP}" "FriendlyAppName"
 DeleteRegValue HKCU "${OPENAPP}\SupportedTypes" ".md"
 DeleteRegValue HKCU "${OPENAPP}\SupportedTypes" ".markdown"
 DeleteRegKey /ifempty HKCU "${OPENAPP}\shell\open\command"
 DeleteRegKey /ifempty HKCU "${OPENAPP}\shell\open"
 DeleteRegKey /ifempty HKCU "${OPENAPP}\shell"
 DeleteRegKey /ifempty HKCU "${OPENAPP}\SupportedTypes"
 DeleteRegKey /ifempty HKCU "${OPENAPP}"
 skip_openapp:
 DeleteRegKey HKCU "${APPKEY}"
 ${EndIf}
 Delete "$INSTDIR\.moye-install.ini"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
