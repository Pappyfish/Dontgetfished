@echo off
setlocal
chcp 65001 >nul
echo Building standalone DontGetFished_Mobile.html...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build_mobile_html.ps1"
if errorlevel 1 exit /b %errorlevel%
echo.
echo You can now send DontGetFished_Mobile.html directly to your phone or tablet!
pause
