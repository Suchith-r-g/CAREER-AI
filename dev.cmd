@echo off
setlocal
cd /d "%~dp0"
start "CareerPilot API" cmd /k ""C:\Program Files\nodejs\node.exe" server\src\index.js"
