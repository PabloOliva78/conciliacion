// Conciliacion.exe: abre la app «Conciliación» en su propia ventana (Edge o Chrome, sin barra de direcciones).
// Si el servicio local del PC (127.0.0.1:47831) está en marcha, la abre desde él, para que «Ejecutar tareas» funcione.
// Si no responde, intenta arrancar la tarea de Windows «Servidor D365 local» y, si sigue sin responder, pregunta si abrirla como archivo.
// Los datos se guardan SOLO en este equipo: %LOCALAPPDATA%\ConciliacionContable. Uso: Conciliacion.exe [--probar fichero.txt]
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

static class Conciliacion
{
    const string Web = "http://127.0.0.1:47831/app/index.html";

    static bool Responde(string url)
    {
        try
        {
            var r = (HttpWebRequest)WebRequest.Create(url);
            r.Timeout = 2500;
            using (var s = (HttpWebResponse)r.GetResponse()) return (int)s.StatusCode == 200;
        }
        catch { return false; }
    }

    static string Navegador()
    {
        string x86 = Environment.GetEnvironmentVariable("ProgramFiles(x86)") ?? "", pf = Environment.GetEnvironmentVariable("ProgramFiles") ?? "";
        string[] c = {
            Path.Combine(x86, @"Microsoft\Edge\Application\msedge.exe"), Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"), Path.Combine(x86, @"Google\Chrome\Application\chrome.exe") };
        foreach (var f in c) if (File.Exists(f)) return f;
        return null;
    }

    [STAThread]
    static void Main(string[] args)
    {
        string probar = args.Length > 1 && args[0] == "--probar" ? args[1] : null;
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string pagina = Web;
        if (!Responde(Web))
        {
            if (probar == null)
            {
                try { Process.Start(new ProcessStartInfo("schtasks.exe", "/run /tn \"Servidor D365 local\"") { CreateNoWindow = true, UseShellExecute = false }); } catch { }
                for (int i = 0; i < 10 && !Responde(Web); i++) Thread.Sleep(1000);
            }
            if (!Responde(Web))
            {
                string archivo = new Uri(Path.Combine(dir, "index.html")).AbsoluteUri;
                if (probar != null) pagina = archivo;
                else if (MessageBox.Show("El servicio local del PC no responde, así que «Ejecutar tareas» no funcionará.\n\n¿Abrir la aplicación como archivo, con los datos de ese modo?",
                    "Conciliación", MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes) pagina = archivo;
                else return;
            }
        }
        string nav = Navegador();
        if (nav == null) { if (probar != null) File.WriteAllText(probar, pagina + "|sin navegador"); else MessageBox.Show("No se encuentra Edge ni Chrome.", "Conciliación", MessageBoxButtons.OK, MessageBoxIcon.Error); return; }
        string datos = Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA") ?? dir, "ConciliacionContable");
        string argumentos = "--app=\"" + pagina + "\" --user-data-dir=\"" + datos + "\" --no-first-run --no-default-browser-check --disable-sync --disable-background-networking --disable-features=Translate --window-size=1400,900";
        if (probar != null) { File.WriteAllText(probar, pagina + "|" + nav + "|" + argumentos); return; }
        Process.Start(nav, argumentos);
    }
}
