@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==================================================
echo   How Life Evolves - Laptop Server ^& Online Mode
echo ==================================================

set "PG=backend\bin\pgsql\bin"
set "REDIS=backend\bin\redis\Redis-8.12.2-Windows-x64-cygwin\redis-server.exe"
for %%f in ("%PG%\postgres.exe" "%REDIS%" "backend\.venv\Scripts\uvicorn.exe" "backend\bin\cloudflared.exe" "backend\data\pgdata\PG_VERSION" "dist\index.html") do (
    if not exist %%f (
        echo [ERROR] %%~f not found.
        if "%%~f"=="dist\index.html" echo         Run "npm run build" first.
        pause
        exit /b 1
    )
)

REM A server that is already running may allow demo login, so never publish it.
call :port_open 4000
if not errorlevel 1 (
    echo [ERROR] Something is already running on port 4000.
    echo         Close it first, so this script can start the server with demo login turned off.
    pause
    exit /b 1
)

REM 1. PostgreSQL (5432) and Redis (6379)
call :port_open 5432
if errorlevel 1 (
    echo [1/4] Starting PostgreSQL on 127.0.0.1:5432...
    start "PostgreSQL (How Life Evolves)" /min "%PG%\postgres.exe" -D "%~dp0backend\data\pgdata" -h 127.0.0.1 -p 5432
)
call :port_open 6379
if errorlevel 1 (
    echo [1/4] Starting Redis on 127.0.0.1:6379...
    start "Redis (How Life Evolves)" /min "%REDIS%" --port 6379 --bind 127.0.0.1 --dir "backend\data\redis"
)
set /a TRIES=0
:wait_pg
"%PG%\pg_isready.exe" -h 127.0.0.1 -p 5432 >nul
if not errorlevel 1 goto pg_ready
set /a TRIES+=1
if %TRIES% geq 30 (
    echo [ERROR] PostgreSQL did not start. Check its minimized window.
    pause
    exit /b 1
)
"%SystemRoot%\System32\timeout.exe" /t 1 /nobreak >nul
goto wait_pg
:pg_ready

REM 2. Database schema
echo [2/4] Updating the database schema...
pushd backend
.venv\Scripts\python.exe -m alembic upgrade head
if errorlevel 1 (
    popd
    echo [ERROR] Database migration failed.
    pause
    exit /b 1
)
popd

REM 3. FastAPI + static site (4000). This overrides backend\.env.
echo [3/4] Starting FastAPI on port 4000 with demo login off...
set "ALLOW_DEMO_SWITCH=false"
start "FastAPI Server (How Life Evolves)" /min /d "%~dp0backend" .venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 4000
set /a TRIES=0
:wait_api
call :port_open 4000
if not errorlevel 1 goto api_ready
set /a TRIES+=1
if %TRIES% geq 30 (
    echo [ERROR] FastAPI did not start. Check its minimized window.
    pause
    exit /b 1
)
"%SystemRoot%\System32\timeout.exe" /t 1 /nobreak >nul
goto wait_api
:api_ready

set "LAN_IP="
for /f "delims=" %%i in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -match 'Wi-Fi|Ethernet' -and $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1 -ExpandProperty IPAddress)"') do set "LAN_IP=%%i"

echo.
echo   Local URL  : http://127.0.0.1:4000/
if defined LAN_IP echo   Wi-Fi LAN  : http://%LAN_IP%:4000/
echo.

REM 4. Cloudflare Quick Tunnel in the foreground for a public HTTPS URL
echo [4/4] Starting Cloudflare Quick Tunnel (copy the https://*.trycloudflare.com URL printed below)...
echo Keep this window open while testing online. Press Ctrl+C to close the tunnel.
echo.
"backend\bin\cloudflared.exe" tunnel --url http://127.0.0.1:4000
exit /b

:port_open
powershell -NoProfile -Command "$c = New-Object System.Net.Sockets.TcpClient; try { $c.Connect('127.0.0.1', %1); $c.Close(); exit 0 } catch { exit 1 }"
exit /b %errorlevel%
