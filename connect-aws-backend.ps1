# Connect Local Frontend Dev Server to Remote AWS Backend
# Usage: .\connect-aws-backend.ps1

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "    CONNECT LOCAL FRONTEND TO AWS BACKEND    " -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

$ServerIP = "13.233.229.32"
$PemPath = Join-Path $PSScriptRoot "aws\setu-key.pem"
$EnvPath = Join-Path $PSScriptRoot ".env"

if (-not (Test-Path $PemPath)) {
    Write-Error "SSH key PEM file not found at $PemPath"
}

# 1. Update local .env DATABASE_URL to use SSH tunnel on port 5433
$AwsDbUrl = 'DATABASE_URL="postgresql://postgres:g17PZFRP1GdP5rxb@localhost:5433/setu_portal?schema=public"'

Write-Host "[+] Updating local .env DATABASE_URL to point to AWS via SSH Tunnel (localhost:5433)..." -ForegroundColor Green
$envLines = Get-Content $EnvPath
$updatedLines = @()
$hasDbUrl = $false

foreach ($line in $envLines) {
    if ($line -match '^DATABASE_URL=') {
        $updatedLines += $AwsDbUrl
        $hasDbUrl = $true
    } else {
        $updatedLines += $line
    }
}

if (-not $hasDbUrl) {
    $updatedLines += $AwsDbUrl
}

$updatedLines | Set-Content $EnvPath -Encoding utf8
Write-Host "    .env DATABASE_URL successfully updated!" -ForegroundColor Green

# 2. Start SSH Tunnel in background
Write-Host "[+] Establishing secure SSH Tunnel to AWS ($ServerIP:5432 -> localhost:5433)..." -ForegroundColor Green

$tunnelProcess = Start-Process -FilePath "ssh" -ArgumentList "-i", "`"$PemPath`"", "-N", "-L", "5433:127.0.0.1:5432", "ubuntu@$ServerIP", "-o", "StrictHostKeyChecking=no" -PassThru -NoNewWindow

Start-Sleep -Seconds 2

if ($tunnelProcess.HasExited) {
    Write-Error "Failed to open SSH Tunnel to AWS server. Please check network/AWS status."
} else {
    Write-Host "    SSH Tunnel active! (Process ID: $($tunnelProcess.Id))" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " SUCCESS! Local frontend is now connected to AWS hosted database" -ForegroundColor Cyan
Write-Host " Running 'npm run dev' now..." -ForegroundColor Cyan
Write-Host " Press Ctrl+C in terminal to stop." -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Cyan

npm run dev
