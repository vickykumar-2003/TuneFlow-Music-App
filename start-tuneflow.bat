@echo off
title TuneFlow Local Launcher
echo ========================================
echo   Starting TuneFlow (Backend + Client)
echo ========================================

cd /d "%~dp0server"
if not exist "node_modules" (
  echo [1/4] Installing server dependencies...
  call npm install
)

cd /d "%~dp0client"
if not exist "node_modules" (
  echo [2/4] Installing client dependencies...
  call npm install
)

echo [3/4] Starting Backend API on http://localhost:5000 ...
start "TuneFlow Backend (Port 5000)" cmd /k "cd /d "%~dp0server" && npm run dev"

echo [4/4] Starting Frontend App on http://localhost:5173 ...
start "TuneFlow Frontend (Port 5173)" cmd /k "cd /d "%~dp0client" && npm run dev"

timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

echo TuneFlow is starting! Close the two server windows anytime to stop it.
