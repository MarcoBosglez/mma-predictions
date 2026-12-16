@echo off
rem Weekly job, started by Windows Task Scheduler (see the README). Output goes to data\weekly.log
cd /d "%~dp0.."
set PYTHONUTF8=1
echo ==== %DATE% %TIME% >> data\weekly.log
.venv\Scripts\python.exe -m pipeline.predict_upcoming >> data\weekly.log 2>&1 || exit /b 1
.venv\Scripts\python.exe -m pipeline.publish >> data\weekly.log 2>&1 || exit /b 1
