@echo off
rem Started by Windows Task Scheduler (see the README): every Monday, and with --fight-night from Friday to Sunday.
rem Output goes to data\weekly.log, or data\fight-night.log
cd /d "%~dp0.."
set PYTHONUTF8=1
set LOG=data\weekly.log
if "%~1"=="--fight-night" set LOG=data\fight-night.log
echo ==== %DATE% %TIME% >> %LOG%
.venv\Scripts\python.exe -m pipeline.predict_upcoming %* >> %LOG% 2>&1
rem 3 = no card this weekend, so there's nothing to publish
if %ERRORLEVEL% EQU 3 exit /b 0
if %ERRORLEVEL% NEQ 0 exit /b 1
.venv\Scripts\python.exe -m pipeline.publish >> %LOG% 2>&1 || exit /b 1
