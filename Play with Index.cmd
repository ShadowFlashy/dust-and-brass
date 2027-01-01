@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js first. & pause & exit /b 1)
where python >nul 2>nul || (echo Install Python 3 or use Play locally.cmd. & pause & exit /b 1)
if not exist ".build\valve\openvr\__init__.py" (
  echo Installing OpenVR for finger tracking in this project folder.
  python -m pip install --no-deps --target .build\valve openvr==2.18.401 || (pause & exit /b 1)
)
echo Start SteamVR with both controllers, then open http://127.0.0.1:18766/?index in Chrome.
echo Close this window to stop. No finger data is recorded.
node serve.js --index
pause
