@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto start
where py >nul 2>nul
if errorlevel 1 (
    python -m venv .venv
) else (
    py -3 -m venv .venv
)
if errorlevel 1 goto fail
:start
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto fail
start "" "http://localhost:8501"
".venv\Scripts\python.exe" -m streamlit run src/app.py --server.address localhost --server.port 8501 --server.runOnSave=true
if errorlevel 1 goto fail
exit /b 0
:fail
echo AREI could not start. Check the message above and your Python installation.
pause
exit /b 1
