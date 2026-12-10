@echo off
rem Abre la aplicacion en su propia ventana (sin barra de direcciones).
rem Los datos se guardan SOLO en este equipo: %LOCALAPPDATA%\ConciliacionContable (fuera de Drive).
set "DATOS=%LOCALAPPDATA%\ConciliacionContable"
set "PAG=file:///%~dp0index.html"
set "PAG=%PAG:\=/%"
set "NAV="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "NAV=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined NAV if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "NAV=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined NAV if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "NAV=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined NAV if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "NAV=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined NAV (
  echo No se encuentra Edge ni Chrome.
  pause
  exit /b 1
)
start "" "%NAV%" --app="%PAG%" --user-data-dir="%DATOS%" --no-first-run --no-default-browser-check --disable-sync --disable-background-networking --disable-features=Translate --window-size=1400,900
