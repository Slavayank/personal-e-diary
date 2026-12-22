# Diary Widget for Windows 10/11 x64

For macOS or Linux, see the [optional Rust tracker porting guide](PORTING.md). Only Windows builds are included.

## Install and connect

1. Use desktop/windows/DiaryWidgetSetup.msi for English or desktop/windows/ru/DiaryWidgetSetup.msi for Russian. Both packages are unsigned. Compare Get-FileHash with SHA256SUMS.txt in the matching directory and use a trusted copy. Install for the current user. To switch languages, exit the tray app and uninstall before installing the other package. The website selector affects the web interface only.
2. Open Settings from the tray or at the end of installation. Enter the HTTPS origin without credentials, paths, query or fragment. Local development can use http://127.0.0.1:8000.
3. Open the site and sign in. In Settings → Windows widget, create the summary key and paste it directly into the first protected field. For uploads, issue a separate tracker write key and paste it into the second field. Each key appears once. Keep both out of chat, files and command arguments. Blank fields retain keys for the same origin. Changing servers requires fresh keys and isolates previous summaries.
4. Choose tracking, startup and reminder options and save. Verify the title, greeting, steps, sleep and open tasks. Work in another app for a minute or two and check Daily activity and PC time after sync. Show widget requests a refresh. Offline mode uses cached data.

## Privacy and control

- Total time can be collected without application names. Optional app details store executable names without paths. Optional site detection uses browser titles to approximate known sites. Full URLs and titles are discarded. Browser time already includes site time.
- Upload sends daily totals including pending days for this profile at the selected detail level. Turning it off leaves existing server data in place. GET /api/v1/widget/summary and POST /api/v1/activity use separate keys. Revoke them on the website if needed.
- The idle threshold is 1–120 minutes, initially 3. Locking, sleep and display off pause tracking. Reminders at 23:00 and 23:50 use the last known server offset or Windows time before connection and check for a confirmed day closure.
- Startup uses PersonalDiaryWidget in HKCU\Software\Microsoft\Windows\CurrentVersion\Run. Clear the checkbox and save to disable it.
- %LOCALAPPDATA%\PersonalDiaryWidget holds DPAPI-protected credentials and settings plus unencrypted JSON summaries and aggregates. There is no automatic history cleanup. A confirmed reset clears local data and disables startup. Normal uninstall via Windows Installed apps keeps personal data. Exit from the tray first.

## Customize and build

The server supplies title and greeting. Edit src/ui.rs, src/schedule.rs and src/activity.rs for layout, timing and site detection. An optional public HTTPS origin in server.txt prefills the editable address. Keep distributed templates blank. For a new release bump the version and change Product Id in installer/Diary.wxs while preserving UpgradeCode.

Use Rust for x86_64-pc-windows-msvc, MSVC Build Tools, Windows SDK and WiX 3.14.1 with WixUIExtension.dll. From a fresh source copy, run the following for English.

~~~powershell
Set-Location desktop/widget
./build.ps1 -WixTools 'C:\path\to\wix\tools'
~~~

For Russian, run python localize.py in a separate fresh copy of desktop/widget before building. This applies ru.json in place and redirects the output into windows/ru. For another language translate the same strings, format placeholders and WiX culture and identifiers. Verify results and renew checksums. The build script tests Rust and creates the MSI. Running diary-widget.exe --diagnose uses synthetic data for DPAPI and schedule checks and writes diagnostics.txt beside the executable. Slint information is available under About. The Viaoda Libre license ships beside the executable.
