# MongoDB Local Setup Guide

This guide helps you set up MongoDB locally for the QUEUE project on Windows, macOS, and Linux.

## Table of Contents

1. [Installation](#installation)
2. [Starting MongoDB](#starting-mongodb)
3. [Verifying Connection](#verifying-connection)
4. [Troubleshooting](#troubleshooting)
5. [Using MongoDB Compass](#using-mongodb-compass)

---

## Installation

### Windows

1. **Download MongoDB Community Edition:**
   - Visit: https://www.mongodb.com/try/download/community
   - Select:
     - Version: Latest (7.0 or 6.0 recommended)
     - Platform: Windows
     - Package: MSI
   - Click "Download"

2. **Run the Installer:**
   - Run the downloaded `.msi` file
   - Choose "Complete" installation
   - **Important:** Check "Install MongoDB as a Service"
   - Check "Install MongoDB Compass" (optional but recommended)
   - Click "Install"

3. **Verify Installation:**
   ```powershell
   # Check if MongoDB service exists
   sc query MongoDB
   
   # Check if mongod.exe exists
   Test-Path "C:\Program Files\MongoDB\Server\*\bin\mongod.exe"
   ```

### macOS

1. **Using Homebrew (Recommended):**
   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   ```

2. **Manual Installation:**
   - Download from: https://www.mongodb.com/try/download/community
   - Follow the installation instructions

### Linux (Ubuntu/Debian)

```bash
# Import MongoDB public GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Update and install
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB service
sudo systemctl start mongod
sudo systemctl enable mongod
```

---

## Starting MongoDB

### Windows

#### Option 1: Start as Windows Service (Recommended)

```powershell
# Check service status
sc query MongoDB

# Start the service
net start MongoDB

# Stop the service
net stop MongoDB
```

#### Option 2: Run Manually

Use the provided script:
```powershell
cd backend
.\scripts\run-mongod-windows.ps1
```

Or manually:
```powershell
# Create data directory
mkdir C:\data\db -ErrorAction SilentlyContinue

# Start MongoDB (adjust version path as needed)
"C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe" --dbpath "C:\data\db" --bind_ip 127.0.0.1,::1 --port 27017
```

**Note:** The `--bind_ip 127.0.0.1,::1` flag ensures MongoDB listens on both IPv4 (127.0.0.1) and IPv6 (::1) localhost addresses, preventing connection issues.

### macOS

#### Option 1: Start as Service (Homebrew)

```bash
# Start MongoDB
brew services start mongodb-community

# Stop MongoDB
brew services stop mongodb-community

# Check status
brew services list
```

#### Option 2: Run Manually

```bash
# Create data directory
mkdir -p /usr/local/var/mongodb

# Start MongoDB
mongod --dbpath /usr/local/var/mongodb --bind_ip 127.0.0.1,::1 --port 27017
```

### Linux

```bash
# Start MongoDB service
sudo systemctl start mongod

# Enable MongoDB to start on boot
sudo systemctl enable mongod

# Check status
sudo systemctl status mongod

# View logs
sudo journalctl -u mongod -f
```

---

## Verifying Connection

### Check if MongoDB is Running

#### Windows

```powershell
# Check if port 27017 is listening
netstat -aon | findstr ":27017"

# Check MongoDB service
sc query MongoDB

# Test connection with mongosh
mongosh "mongodb://localhost:27017"
```

#### macOS/Linux

```bash
# Check if port 27017 is listening
lsof -i :27017
# OR
netstat -an | grep 27017

# Check MongoDB service
systemctl status mongod  # Linux
brew services list       # macOS

# Test connection with mongosh
mongosh "mongodb://localhost:27017"
```

### Test Connection from Node.js

```javascript
const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/queue')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ Connection error:', err));
```

### Use the Health Check Endpoint

Once the backend is running:

```powershell
# Windows
curl http://localhost:4000/health

# macOS/Linux
curl http://localhost:4000/health
```

Expected response when connected:
```json
{
  "status": "ok",
  "db": "connected",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

---

## Troubleshooting

### Error: ECONNREFUSED 127.0.0.1:27017

**Cause:** MongoDB is not running or not listening on the expected address.

**Solutions:**

1. **Check if MongoDB is running:**
   ```powershell
   # Windows
   netstat -aon | findstr ":27017"
   sc query MongoDB
   
   # macOS/Linux
   lsof -i :27017
   systemctl status mongod
   ```

2. **Start MongoDB:**
   ```powershell
   # Windows - Service
   net start MongoDB
   
   # Windows - Manual
   .\backend\scripts\run-mongod-windows.ps1
   
   # macOS
   brew services start mongodb-community
   
   # Linux
   sudo systemctl start mongod
   ```

3. **Check bind IP configuration:**
   - Ensure MongoDB is bound to `127.0.0.1` and `::1`
   - Check firewall settings (Windows Firewall may block connections)

### Error: Address already in use

**Cause:** Another process is using port 27017.

**Solutions:**

1. **Find the process:**
   ```powershell
   # Windows
   netstat -aon | findstr ":27017"
   # Note the PID, then:
   taskkill /PID <PID> /F
   
   # macOS/Linux
   lsof -i :27017
   kill <PID>
   ```

2. **Stop MongoDB service:**
   ```powershell
   # Windows
   net stop MongoDB
   
   # macOS
   brew services stop mongodb-community
   
   # Linux
   sudo systemctl stop mongod
   ```

### Error: Data directory not found

**Cause:** MongoDB data directory doesn't exist.

**Solutions:**

```powershell
# Windows
mkdir C:\data\db

# macOS
mkdir -p /usr/local/var/mongodb

# Linux
sudo mkdir -p /var/lib/mongodb
sudo chown mongodb:mongodb /var/lib/mongodb
```

### IPv6/IPv4 Connection Issues

**Problem:** Node.js may try to connect via IPv6 (::1) while MongoDB only listens on IPv4 (127.0.0.1), or vice versa.

**Solution:** Start MongoDB with both addresses:

```powershell
# Windows
mongod.exe --dbpath "C:\data\db" --bind_ip 127.0.0.1,::1 --port 27017

# macOS/Linux
mongod --dbpath /usr/local/var/mongodb --bind_ip 127.0.0.1,::1 --port 27017
```

### Firewall Issues (Windows)

If MongoDB is running but connections fail:

1. **Check Windows Firewall:**
   - Open Windows Defender Firewall
   - Check if MongoDB is allowed
   - If not, add an exception for `mongod.exe`

2. **Temporarily disable firewall for testing:**
   ```powershell
   # Run as Administrator
   netsh advfirewall set allprofiles state off
   # Remember to re-enable after testing!
   ```

---

## Using MongoDB Compass

MongoDB Compass is a GUI tool for managing MongoDB databases.

### Installation

- **Windows:** Included in MongoDB installer (check "Install MongoDB Compass")
- **Standalone:** Download from https://www.mongodb.com/try/download/compass

### Connection

1. Open MongoDB Compass
2. **Connection String:** `mongodb://localhost:27017`
3. Click "Connect"
4. No authentication needed for local development

### Viewing Data

- Navigate to the `queue` database
- View collections: `users`, `tickets`
- Browse documents and run queries

---

## Manual Debugging Commands

### Windows (PowerShell)

```powershell
# 1. Check if MongoDB is listening
netstat -aon | findstr ":27017"

# 2. Check MongoDB service status
sc query MongoDB

# 3. Start MongoDB service
net start MongoDB

# 4. Start MongoDB manually (if service not available)
mkdir C:\data\db -ErrorAction SilentlyContinue
"C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe" --dbpath "C:\data\db" --bind_ip 127.0.0.1,::1 --port 27017

# 5. Test connection with mongosh
mongosh "mongodb://localhost:27017"

# 6. Check backend health endpoint
curl http://localhost:4000/health
```

### macOS/Linux

```bash
# 1. Check if MongoDB is listening
lsof -i :27017
# OR
netstat -an | grep 27017

# 2. Check MongoDB service status
systemctl status mongod  # Linux
brew services list       # macOS

# 3. Start MongoDB service
sudo systemctl start mongod  # Linux
brew services start mongodb-community  # macOS

# 4. Start MongoDB manually
mongod --dbpath /usr/local/var/mongodb --bind_ip 127.0.0.1,::1 --port 27017

# 5. Test connection with mongosh
mongosh "mongodb://localhost:27017"

# 6. Check backend health endpoint
curl http://localhost:4000/health
```

---

## Additional Resources

- **MongoDB Documentation:** https://docs.mongodb.com/
- **MongoDB Community Forums:** https://developer.mongodb.com/community/forums/
- **MongoDB Compass:** https://www.mongodb.com/products/compass

---

## Quick Reference

| Task | Windows | macOS | Linux |
|------|---------|-------|-------|
| **Install** | Download MSI installer | `brew install mongodb-community` | `apt-get install mongodb-org` |
| **Start Service** | `net start MongoDB` | `brew services start mongodb-community` | `sudo systemctl start mongod` |
| **Stop Service** | `net stop MongoDB` | `brew services stop mongodb-community` | `sudo systemctl stop mongod` |
| **Check Status** | `sc query MongoDB` | `brew services list` | `sudo systemctl status mongod` |
| **Manual Start** | `.\backend\scripts\run-mongod-windows.ps1` | `mongod --dbpath /usr/local/var/mongodb` | `sudo mongod --dbpath /var/lib/mongodb` |
| **Test Connection** | `mongosh "mongodb://localhost:27017"` | `mongosh "mongodb://localhost:27017"` | `mongosh "mongodb://localhost:27017"` |

---

**Need Help?** Run the diagnostic script:
```powershell
.\backend\scripts\check-mongo.ps1
```

