@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe goto failed
.venv\Scripts\python server.py
if errorlevel 1 goto failed
exit /b 0
:failed
echo Run Setup_Workshop.bat first. Close another workshop server if port 8765 is occupied.
pause
