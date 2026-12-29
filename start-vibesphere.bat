@echo off
title VibeSphere Dev Server
cd /d "%~dp0"
echo Starting VibeSphere...
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"
npm run dev
