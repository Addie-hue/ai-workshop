@echo off
cd /d "%~dp0"
py -3.11 -m venv .venv || goto failed
.venv\Scripts\python -m pip install -r requirements.txt || goto failed
.venv\Scripts\python setup.py || goto failed
echo Ready. Open Start_Workshop.bat
pause
exit /b 0
:failed
echo Install 64-bit Python 3.11 with the Windows Python launcher, check internet, then retry.
pause
exit /b 1
