@echo off
cd /d "%~dp0"
title Studi Anak
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js belum terpasang. Silakan unduh dan pasang dari https://nodejs.org
  echo.
  pause
  exit /b
)
if not exist .env copy .env.example .env >nul
start "" http://localhost:3000
node server.js
pause
