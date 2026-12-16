# Conciliación contable y fiscal

App web local de conciliación (libros de IVA, SII, nóminas, cuentas contables, modelos). Sin servidor propio: los datos se guardan solo en el navegador de quien la usa y nunca se suben a ningún sitio.

Tres formas de abrirla:

1. **Web pública (GitHub Pages):** https://pablooliva78.github.io/conciliacion/
2. **Con el servicio local del PC:** `Abrir-Conciliacion-con-tareas.cmd` (abre http://127.0.0.1:47831/app/).
3. **Ejecutable:** `Conciliacion.exe` (con su icono) hace lo del punto 2 y, si el servicio no responde, intenta arrancarlo. Se crea con `ejecutable\Crear-Ejecutable.ps1 -Logo imagen.png` (usa el compilador de Windows; no se sube al repositorio).
4. **Como archivo:** `Abrir-Conciliacion.cmd` (abre `index.html` directamente; «Ejecutar tareas» no funciona así).

La pestaña **Empresas › Ejecutar tareas** lanza las tareas de D365 en el PC del trabajo a través del servicio local (127.0.0.1:47831) y envía lo descargado a su sitio. La app solo puede hablar con esa dirección (CSP `connect-src`).

Pruebas: `node pruebas/pruebas.js` (lógica) y `node pruebas/navegador.js` (pantallas, necesita Playwright y Edge). Solo con datos inventados.

**Copia de seguridad:** todo (los datos y los archivos que bajan las tareas) se guarda dentro de ella, en una carpeta del PC que elige el usuario o en el servicio local. Se elige en Empresas › Configurar. Hay una sola copia: cada vez pisa a la anterior.
