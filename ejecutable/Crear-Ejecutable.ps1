# Crea Conciliacion.exe (con icono) en la carpeta de la app. Usa el compilador que trae Windows: no descarga nada.
# Uso:  powershell -ExecutionPolicy Bypass -File ejecutable\Crear-Ejecutable.ps1 [-Logo ruta\a\imagen.png]
# El logo es una imagen cuadrada (PNG o JPG). Por defecto: ejecutable\logo.png
param([string]$Logo = (Join-Path $PSScriptRoot 'logo.png'))
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$ico = Join-Path $PSScriptRoot 'icono.ico'
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { throw 'No encuentro el compilador de C# de Windows (.NET Framework 4).' }
if (-not (Test-Path $Logo)) { throw "No encuentro el logo: $Logo" }

# icono .ico con varios tamanos (PNG dentro del .ico)
Add-Type -AssemblyName System.Drawing
$src = [Drawing.Image]::FromFile((Resolve-Path $Logo))
$tam = 16, 32, 48, 256; $imgs = @()
foreach ($s in $tam) {
  $bmp = New-Object Drawing.Bitmap($s, $s); $g = [Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'HighQuality'; $g.DrawImage($src, 0, 0, $s, $s); $g.Dispose()
  $m = New-Object IO.MemoryStream; $bmp.Save($m, [Drawing.Imaging.ImageFormat]::Png); $imgs += , $m.ToArray(); $bmp.Dispose()
}
$src.Dispose()
$ms = New-Object IO.MemoryStream; $bw = New-Object IO.BinaryWriter($ms)
$bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]$tam.Count)
$off = 6 + 16 * $tam.Count
for ($i = 0; $i -lt $tam.Count; $i++) {
  $b = if ($tam[$i] -ge 256) { 0 } else { $tam[$i] }
  $bw.Write([byte]$b); $bw.Write([byte]$b); $bw.Write([byte]0); $bw.Write([byte]0); $bw.Write([uint16]1); $bw.Write([uint16]32)
  $bw.Write([uint32]$imgs[$i].Length); $bw.Write([uint32]$off); $off += $imgs[$i].Length
}
foreach ($d in $imgs) { $bw.Write($d) }
$bw.Flush(); [IO.File]::WriteAllBytes($ico, $ms.ToArray())

$exe = Join-Path $raiz 'Conciliacion.exe'
& $csc /nologo /target:winexe /codepage:65001 "/win32icon:$ico" "/out:$exe" /reference:System.Windows.Forms.dll (Join-Path $PSScriptRoot 'Conciliacion.cs')
if ($LASTEXITCODE) { throw 'No se pudo compilar.' }
"Creado: $exe"
