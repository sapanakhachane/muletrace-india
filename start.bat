@echo off
title MuleTrace India Launcher
echo ====================================================
echo   MuleTrace India — Starting Backend + Frontend
echo ====================================================
set "PATH=C:\Users\ASUS\.gemini\antigravity\scratch\nodejs22\node-v22.14.0-win-x64;%PATH%"

start "MuleTrace FastAPI Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
timeout /t 2 /nobreak >nul
start "MuleTrace React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo Backend:  http://127.0.0.1:8000/api/health
echo Frontend: http://localhost:5173
pause
