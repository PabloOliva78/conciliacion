@echo off
rem Pasa las pruebas de la app (datos inventados). Necesita Node.js instalado.
cd /d "%~dp0.."
node pruebas\pruebas.js
echo.
pause
