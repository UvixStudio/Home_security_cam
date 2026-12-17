# Scans the local /24 network for camera ports. No credentials, TCP connect only.
$ports = 554, 8554, 80, 443, 2020, 8800, 8899, 9800, 5000

$cfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
$myIp = $cfg.IPv4Address[0].IPAddress
$base = $myIp -replace '\.\d+$', ''
"Scanning $base.0/24 (this computer: $myIp, router: $($cfg.IPv4DefaultGateway[0].NextHop))"

$jobs = foreach ($i in 1..254) {
    foreach ($port in $ports) {
        $client = [Net.Sockets.TcpClient]::new()
        [pscustomobject]@{ Ip = "$base.$i"; Port = $port; Client = $client; Task = $client.ConnectAsync("$base.$i", $port) }
    }
}
Start-Sleep -Seconds 4

$open = $jobs | Where-Object { $_.Task.Status -eq 'RanToCompletion' }
$jobs | ForEach-Object { $_.Client.Dispose() }

$macs = @{}
Get-NetNeighbor -AddressFamily IPv4 | ForEach-Object { $macs[$_.IPAddress] = $_.LinkLayerAddress }

$open | Group-Object Ip | Sort-Object { [version]$_.Name } | ForEach-Object {
    [pscustomobject]@{ IP = $_.Name; MAC = $macs[$_.Name]; OpenPorts = ($_.Group.Port | Sort-Object) -join ', ' }
} | Format-Table -AutoSize
