@echo off
rem Abre la aplicacion DESDE el servicio local del PC (http://127.0.0.1:47831/app/), para que «Ejecutar tareas» pueda lanzar las tareas de D365.
rem Necesita que este en marcha la tarea de Windows «Servidor D365 local». Los datos se guardan SOLO en este equipo.
rem Esta direccion guarda sus propios datos, distintos de los de Abrir-Conciliacion.cmd: activa la copia en carpeta y recuperala.
set "DATOS=%LOCALAPPDATA%\ConciliacionContable"
set "PAG=http://127.0.0.1:47831/app/index.html"
curl.exe -s -m 3 -o nul -f "%PAG%"
if errorlevel 1 (
  echo El servicio local no responde. Arranca la tarea de Windows "Servidor D365 local" y vuelve a abrir esto.
  pause
  exit /b 1
)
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
