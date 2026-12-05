@echo off
setlocal EnableExtensions
title Atercord
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Install Node.js 20 or newer from https://nodejs.org/en/download
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js and try again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies. This only happens the first time...
  call npm install
  if errorlevel 1 (
    echo.
    echo npm install failed. Check the message above.
    pause
    exit /b 1
  )
)

set "BOT_TOKEN="
set /p "BOT_TOKEN=Paste your Discord bot token: "
if not defined BOT_TOKEN (
  echo.
  echo No token was entered.
  pause
  exit /b 1
)

echo.
echo Starting Atercord. The invite link will appear below after it connects.
echo Keep this window open while the bot is running.
echo.
call npm start

echo.
echo Atercord stopped.
pause