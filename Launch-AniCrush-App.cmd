@echo off
title AniCrush Launcher
cd /d "%~dp0"
echo Starting AniCrush local server...
start /min "" cmd /c "npm.cmd run dev"
timeout /t 2 /nobreak >nul
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5173
) else if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://localhost:5173
) else (
  start "" http://localhost:5173
)
