@echo off
title Jev Web - TypeSafe
cd /d "%~dp0"

echo.
echo   Jev Web  -  http://127.0.0.1:4321
echo   Cierra esta ventana para detener el servidor.
echo.

start "" /b cmd /c "timeout /t 2 >nul & start "" http://127.0.0.1:4321"
node server.js

echo.
echo El servidor se detuvo.
pause
