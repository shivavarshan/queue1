# MongoDB Manual Start Script for Windows
# This script helps start MongoDB manually if the service is not running

Write-Host "=== MongoDB Manual Start Script ===" -ForegroundColor Cyan
Write-Host ""

# Check for MongoDB installation in common locations
$mongoVersions = @("7.0", "6.0", "5.0", "4.4")
$mongodPath = $null

foreach ($version in $mongoVersions) {
    $testPath = "C:\Program Files\MongoDB\Server\$version\bin\mongod.exe"
    if (Test-Path $testPath) {
        $mongodPath = $testPath
        Write-Host "✓ Found MongoDB at: $mongodPath" -ForegroundColor Green
        break
    }
}

if (-not $mongodPath) {
    Write-Host "❌ MongoDB not found in standard installation paths." -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install MongoDB Community Edition from:" -ForegroundColor Yellow
    Write-Host "  https://www.mongodb.com/try/download/community" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Or if MongoDB is installed elsewhere, update this script with the correct path." -ForegroundColor Yellow
    exit 1
}

# Create data directory if it doesn't exist
$dataPath = "C:\data\db"
if (-not (Test-Path $dataPath)) {
    Write-Host "Creating data directory: $dataPath" -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $dataPath -Force | Out-Null
    Write-Host "✓ Data directory created" -ForegroundColor Green
} else {
    Write-Host "✓ Data directory exists: $dataPath" -ForegroundColor Green
}

# Check if MongoDB is already running
$portCheck = netstat -aon | findstr ":27017"
if ($portCheck) {
    Write-Host ""
    Write-Host "⚠ MongoDB appears to be already running on port 27017" -ForegroundColor Yellow
    Write-Host "Port check output:" -ForegroundColor Yellow
    Write-Host $portCheck
    Write-Host ""
    Write-Host "If you want to start a new instance, stop the existing one first:" -ForegroundColor Yellow
    Write-Host "  net stop MongoDB" -ForegroundColor Cyan
    Write-Host "  OR kill the process using the PID shown above" -ForegroundColor Cyan
    exit 0
}

Write-Host ""
Write-Host "Starting MongoDB with:" -ForegroundColor Cyan
Write-Host "  Path: $mongodPath" -ForegroundColor White
Write-Host "  Data: $dataPath" -ForegroundColor White
Write-Host "  Bind: 127.0.0.1,::1" -ForegroundColor White
Write-Host "  Port: 27017" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop MongoDB" -ForegroundColor Yellow
Write-Host ""

# Start MongoDB
& $mongodPath --dbpath $dataPath --bind_ip 127.0.0.1,::1 --port 27017

