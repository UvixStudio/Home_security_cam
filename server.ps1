# Keeps the two home servers running (go2rtc for video, Vite for the app), so the phone can connect
# at any time. Windows starts this at logon (scheduled task "HomeCam"). Restarts whichever one stops.
Set-Location $PSScriptRoot
$node = "$env:LOCALAPPDATA\nvm\v22.24.0\node.exe"
$logs = Join-Path $PSScriptRoot '.tools\logs'
New-Item -ItemType Directory -Force $logs | Out-Null

function Test-Listening($port) {
    # Only this computer's own address counts: Tailscale listens on the same port number on its address.
    [bool](Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

while ($true) {
    if (-not (Test-Listening 1984)) {
        Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSScriptRoot\go2rtc.ps1`""
    }
    if (-not (Test-Listening 5173)) {
        Start-Process $node -WindowStyle Hidden -ArgumentList 'node_modules\vite\bin\vite.js' -RedirectStandardOutput "$logs\app.log" -RedirectStandardError "$logs\app-errors.log"
    }
    Start-Sleep -Seconds 30
}
