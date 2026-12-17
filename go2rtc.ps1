# Loads camera passwords from .env (never committed) and starts go2rtc on http://127.0.0.1:1984
Set-Location $PSScriptRoot
foreach ($line in Get-Content .env -Encoding UTF8) {
    if ($line -match '^\s*([A-Z0-9_]+)\s*=(.*)$') {
        # URL-encode so characters like @ or # in a password do not break the camera address.
        Set-Item "env:$($Matches[1])" ([uri]::EscapeDataString($Matches[2].Trim()))
    }
}
& .\.tools\go2rtc\go2rtc_windows_amd64.exe -config go2rtc.yaml
