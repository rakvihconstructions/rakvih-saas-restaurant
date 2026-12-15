$ErrorActionPreference = "Stop"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Install Node.js 24 LTS, then run this setup again." }
$counterAddress = Read-Host "Static LAN IP of this counter PC, for example 192.168.1.20"
$counterIp = $null
if (-not [System.Net.IPAddress]::TryParse($counterAddress,[ref]$counterIp)) { throw "Enter a valid LAN IP address." }
$env:LOCAL_OUTLET_ID = Read-Host "Restaurant outlet ID from the owner portal"
$counterData = Join-Path $env:LOCALAPPDATA "RakovihCounter"
New-Item -ItemType Directory -Path $counterData -Force | Out-Null
$counterPfxPassword = Read-Host "Password for the counter TLS certificate" -AsSecureString
if (-not (Test-Path (Join-Path $counterData "counter.pfx"))) {
 $counterCert = New-SelfSignedCertificate -Subject "CN=Restaurant Counter" -TextExtension @("2.5.29.17={text}IPAddress=$counterAddress&DNS=localhost") -CertStoreLocation "Cert:\CurrentUser\My" -KeyExportPolicy Exportable -KeyAlgorithm RSA -KeyLength 2048 -NotAfter (Get-Date).AddYears(1)
 Export-PfxCertificate -Cert $counterCert -FilePath (Join-Path $counterData "counter.pfx") -Password $counterPfxPassword | Out-Null
 Export-Certificate -Cert $counterCert -FilePath (Join-Path $counterData "counter.cer") | Out-Null
}
$env:LOCAL_PRINTER_NAME = Read-Host "Installed Windows receipt printer queue name, or leave blank"
$env:LOCAL_TLS_PFX = Join-Path $counterData "counter.pfx"
$env:LOCAL_TLS_PASSWORD = [System.Net.NetworkCredential]::new("",$counterPfxPassword).Password
$env:LOCAL_MANAGER_PASSWORD = [System.Net.NetworkCredential]::new("",(Read-Host "Choose the local manager password, at least 12 characters" -AsSecureString)).Password
$env:LOCAL_DATA_DIR = $counterData
Write-Host ("Counter address is https://{0}:4780" -f $counterAddress)
Write-Host "Trust counter.cer on the counter PC and each tablet. Allow inbound TCP 4780 on the Windows Private network profile only. Do not expose this port to the internet."
Write-Host "Keep this window open while the restaurant is using the counter. Back up the counter folder only after stopping the service."
node (Join-Path $PSScriptRoot "server.mjs")
