@echo off
setlocal
if not exist "%~dp0Mabel.exe" (
    echo Missing Mabel.exe. Extract the complete release ZIP first.
    pause
    exit /b 1
)
start "" "%~dp0Mabel.exe" --no-intro
