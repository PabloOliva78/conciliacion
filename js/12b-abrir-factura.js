/* Libros de IVA · botón «Esker» (soportados) y «D365» (repercutidos) en cada línea con nº de factura.
   · Soportados: abre la lista de facturas de proveedor de Esker (la dirección se puede cambiar en localStorage «conc_eskerUrl») con #hgfac=<nº> y deja el nº copiado en el portapapeles.
   · Repercutidos: pide al servicio local del PC (127.0.0.1:47831/abrir, el mismo de la app antigua) que busque la factura en el diario de D365 y abra su vista previa.
   Solo viaja el nº de factura (y la sigla de la empresa al servicio local del PC); no sale ningún otro dato. */
const ESKER_URL='https://as1.ondemand.esker.com/ondemand/webaccess/ase/documents.aspx?Target=adminList&ViewId=101747698&tab=1580987142',ABRIR_LOCAL='http://127.0.0.1:47831/abrir';
function avisoFactura(t){const d=Object.assign(document.createElement('div'),{className:'no-print',textContent:t});d.style.cssText='position:fixed;right:18px;bottom:18px;z-index:99999;background:#16355f;color:#fff;padding:10px 16px;border-radius:12px;font:15px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.3);max-width:420px';document.body.appendChild(d);setTimeout(()=>d.remove(),6000)}
document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-lbf]');if(!b)return;ev.preventDefault();const e=E();if(!e)return;
 const r=e.libro&&e.libro[+b.dataset.lbf],n=String((r&&r.factura)??'').trim();if(!n)return;
 if(b.dataset.lado==='S'){let url=ESKER_URL;try{url=localStorage.getItem('conc_eskerUrl')||ESKER_URL}catch(x){}
  const w=window.open(url.split('#')[0]+'#hgfac='+encodeURIComponent(n),'esker','noopener');let copiada=true;
  try{await navigator.clipboard.writeText(n)}catch(x){copiada=false}
  avisoFactura(w===null?'El navegador ha bloqueado la ventana de Esker: permite las ventanas emergentes de esta página. Factura '+n:'Esker abierto. Factura '+n+(copiada?' copiada: pégala con Ctrl+V en el buscador si no se rellena sola.':''));return}
 const sg=String((e.cfg&&e.cfg.sigla)||'').toUpperCase().replace(/[^A-Z]/g,'');
 if(!/^[A-Z]{2,5}$/.test(sg)){avisoFactura('Esta empresa no tiene la sigla de D365 (Empresas › Configurar): no sé en qué empresa buscar la factura '+n+'.');return}
 if(!/^[\w./ -]{1,40}$/.test(n)){avisoFactura('El nº de factura '+n+' lleva caracteres que D365 no admite en la búsqueda automática.');return}
 try{const x=await fetch(ABRIR_LOCAL+'?tipo=fac&c='+encodeURIComponent(n)+'&cmp='+encodeURIComponent(sg));if(!x.ok)throw new Error('rechazada');
  avisoFactura('Abriendo D365: factura '+n+'… tarda unos segundos en buscarla y abrir su vista previa.')}
 catch(x){avisoFactura('No se pudo hablar con el servicio local del PC (127.0.0.1:47831). Comprueba que está en marcha la tarea «Servidor D365 local».')}});
