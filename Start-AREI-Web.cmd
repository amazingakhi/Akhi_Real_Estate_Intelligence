@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto ready
where py >nul 2>nul
if errorlevel 1 (
  python -m venv .venv
) else (
  py -3 -m venv .venv
)
if errorlevel 1 goto fail
:ready
set "PY=.venv\Scripts\python.exe"
"%PY%" -c "import pandas" >nul 2>nul
if not errorlevel 1 goto preview
"%PY%" -m pip install "pandas>=2,<3"
if errorlevel 1 goto fail
:preview
"%PY%" web\preview.py --open %*
if not errorlevel 1 exit /b 0
:fail
echo Check Python, pip and whether port 8080 is already in use.
pause
exit /b 1
