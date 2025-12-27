# MongoDB Connection Check Script
# This script helps diagnose MongoDB connection issues

Write-Host "=== MongoDB Connection Diagnostic ===" -ForegroundColor Cyan
Write-Host ""

# Check if port 27017 is listening
Write-Host "1. Checking if MongoDB is listening on port 27017..." -ForegroundColor Yellow
$portCheck = netstat -aon | findstr ":27017"
if ($portCheck) {
    Write-Host "✓ Port 27017 is in use:" -ForegroundColor Green
    Write-Host $portCheck
    Write-Host ""
} else {
    Write-Host "❌ Port 27017 is NOT in use - MongoDB is not running" -ForegroundColor Red
    Write-Host ""
}

# Check MongoDB Windows Service
Write-Host "2. Checking MongoDB Windows Service..." -ForegroundColor Yellow
$service = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue
if ($service) {
    Write-Host "✓ MongoDB service found:" -ForegroundColor Green
    Write-Host "  Status: $($service.Status)" -ForegroundColor White
    Write-Host "  Display Name: $($service.DisplayName)" -ForegroundColor White
    Write-Host ""
    
    if ($service.Status -eq "Stopped") {
        Write-Host "⚠ Service is stopped. To start it, run:" -ForegroundColor Yellow
        Write-Host "  net start MongoDB" -ForegroundColor Cyan
        Write-Host ""
    }
} else {
    Write-Host "⚠ MongoDB service not found (this is OK if running manually)" -ForegroundColor Yellow
    Write-Host ""
}

# Check for mongod.exe
Write-Host "3. Checking for MongoDB installation..." -ForegroundColor Yellow
$mongoVersions = @("7.0", "6.0", "5.0", "4.4")
$found = $false

foreach ($version in $mongoVersions) {
    $testPath = "C:\Program Files\MongoDB\Server\$version\bin\mongod.exe"
    if (Test-Path $testPath) {
        Write-Host "✓ Found MongoDB at: $testPath" -ForegroundColor Green
        $found = $true
        break
    }
}

if (-not $found) {
    Write-Host "❌ MongoDB not found in standard installation paths" -ForegroundColor Red
    Write-Host ""
    Write-Host "To install MongoDB:" -ForegroundColor Yellow
    Write-Host "  1. Download from: https://www.mongodb.com/try/download/community" -ForegroundColor Cyan
    Write-Host "  2. Run the installer" -ForegroundColor Cyan
    Write-Host "  3. Choose 'Install MongoDB as a Service' during setup" -ForegroundColor Cyan
    Write-Host ""
}

# Test connection with mongosh (if available)
Write-Host "4. Testing MongoDB connection..." -ForegroundColor Yellow
$mongoshPath = Get-Command mongosh -ErrorAction SilentlyContinue
if ($mongoshPath) {
    Write-Host "✓ mongosh found, testing connection..." -ForegroundColor Green
    $testResult = mongosh "mongodb://localhost:27017" --eval "db.adminCommand('ping')" --quiet 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ MongoDB connection successful!" -ForegroundColor Green
    } else {
        Write-Host "❌ MongoDB connection failed" -ForegroundColor Red
        Write-Host $testResult
    }
} else {
    Write-Host "⚠ mongosh not found in PATH (optional, not required)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Next Steps ===" -ForegroundColor Cyan
Write-Host ""

if (-not $portCheck) {
    Write-Host "MongoDB is not running. Choose one:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Option 1: Start MongoDB Service (if installed as service):" -ForegroundColor Cyan
    Write-Host "  net start MongoDB" -ForegroundColor White
    Write-Host ""
    Write-Host "Option 2: Start MongoDB manually:" -ForegroundColor Cyan
    Write-Host "  .\backend\scripts\run-mongod-windows.ps1" -ForegroundColor White
    Write-Host ""
    Write-Host "Option 3: Start MongoDB manually (if you know the path):" -ForegroundColor Cyan
    Write-Host "  mkdir C:\data\db -ErrorAction SilentlyContinue" -ForegroundColor White
    Write-Host "  `"C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe`" --dbpath `"C:\data\db`" --bind_ip 127.0.0.1,::1 --port 27017" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host "✓ MongoDB appears to be running. You can now start the backend server:" -ForegroundColor Green
    Write-Host "  cd backend" -ForegroundColor Cyan
    Write-Host "  npm run dev" -ForegroundColor Cyan
    Write-Host ""
}

Write-Host "For more information, see: docs/MONGODB-LOCAL-SETUP.md" -ForegroundColor Yellow

