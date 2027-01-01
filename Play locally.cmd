@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js first, or play the published page. & pause & exit /b 1)
echo Leave this window open while playing. Open http://127.0.0.1:18766 in Chrome.
node serve.js
pause
