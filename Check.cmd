@echo off
setlocal
if not exist "%~dp0runtime\python.exe" (
    echo Missing the bundled runtime. Extract the complete ZIP first.
    pause
    exit /b 1
)
"%~dp0runtime\python.exe" -I -B -X utf8 "%~dp0theme\verify.py"
set "result=%ERRORLEVEL%"
echo.
pause
exit /b %result%
