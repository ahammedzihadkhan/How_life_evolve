@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==================================================
echo   How Life Evolves - Laptop Server ^& Online Mode
echo ==================================================

REM 1. Ensure local MongoDB (port 27017) is running
powershell -NoProfile -Command "$c = New-Object System.Net.Sockets.TcpClient; try { $c.Connect('127.0.0.1', 27017); $c.Close(); exit 0 } catch { exit 1 }"
if errorlevel 1 (
    if not exist "backend\bin\mongod.exe" (
        echo [ERROR] backend\bin\mongod.exe not found.
        pause
        exit /b 1
    )
    if not exist "backend\data\mongodb" mkdir "backend\data\mongodb"
    echo [1/3] Starting persistent MongoDB on 127.0.0.1:27017...
    start "MongoDB (How Life Evolves)" /min "backend\bin\mongod.exe" --dbpath "%~dp0backend\data\mongodb" --bind_ip 127.0.0.1 --port 27017
    timeout /t 3 /nobreak >nul
) else (
    echo [1/3] MongoDB already listening on 127.0.0.1:27017.
)

REM 2. Ensure Python FastAPI + static server (port 4000) is running
powershell -NoProfile -Command "$c = New-Object System.Net.Sockets.TcpClient; try { $c.Connect('127.0.0.1', 4000); $c.Close(); exit 0 } catch { exit 1 }"
if errorlevel 1 (
    if not exist "backend\.venv\Scripts\uvicorn.exe" (
        echo [ERROR] backend\.venv\Scripts\uvicorn.exe not found.
        pause
        exit /b 1
    )
    echo [2/3] Starting FastAPI backend on 0.0.0.0:4000...
    start "FastAPI Server (How Life Evolves)" /min cmd /c "cd /d ""%~dp0backend"" && .venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 4000"
    timeout /t 4 /nobreak >nul
) else (
    echo [2/3] FastAPI server already listening on port 4000.
)

set "LAN_IP="
for /f "delims=" %%i in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -match 'Wi-Fi|Ethernet' -and $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1 -ExpandProperty IPAddress)"') do set "LAN_IP=%%i"

echo.
echo   Local URL  : http://127.0.0.1:4000/
if defined LAN_IP echo   Wi-Fi LAN  : http://%LAN_IP%:4000/
echo.

REM 3. Launch Cloudflare Quick Tunnel in foreground for public HTTPS URL
if not exist "backend\bin\cloudflared.exe" (
    echo [ERROR] backend\bin\cloudflared.exe not found.
    pause
    exit /b 1
)
echo [3/3] Starting Cloudflare Quick Tunnel (copy the https://*.trycloudflare.com URL printed below)...
echo Keep this window open while testing online. Press Ctrl+C to close the tunnel.
echo.
"backend\bin\cloudflared.exe" tunnel --url http://127.0.0.1:4000
