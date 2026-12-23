@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 가 필요해요. https://nodejs.org & pause & exit /b)
start "" http://localhost:4321
node server.mjs
pause
