# Starts the dev server with Node 22, without changing the machine-wide Node version.
$env:Path = "$env:LOCALAPPDATA\nvm\v22.24.0;$env:Path"
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"

Set-Location $PSScriptRoot
# Lets the phone (USB) reach the dev server as its own localhost. Re-run after replugging the cable.
& $adb reverse tcp:5173 tcp:5173
& $adb reverse tcp:1984 tcp:1984

# Start the camera server too, unless it is already running.
if (-not (Get-NetTCPConnection -LocalPort 1984 -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process powershell -WindowStyle Minimized -ArgumentList '-ExecutionPolicy', 'Bypass', '-File', "`"$PSScriptRoot\go2rtc.ps1`""
}
npm run dev
