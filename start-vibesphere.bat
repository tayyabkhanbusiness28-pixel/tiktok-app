@echo off
title VibeSphere - Starting...
cd /d "%~dp0"
echo Starting VibeSphere dev server...
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"
npm run dev
pause
