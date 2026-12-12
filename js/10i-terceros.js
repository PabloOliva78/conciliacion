/* ===== Terceros (copiado de ContaGestión): NIF-IVA europeos contra el censo VIES de la Comisión Europea =====
   La consulta la hace el servicio local del PC (127.0.0.1:47831/vies): el navegador no puede llamar al VIES. Solo salen el país y el nº de IVA. */
const VIES_PAISES=['AT','BE','BG','CY','CZ','DE','DK','EE','EL','FI','FR','HR','HU','IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK','XI'];
const viesLimpiar=n=>String(n??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const viesNormal=n=>{const s=viesLimpiar(n);return s.startsWith('GR')?'EL'+s.slice(2):s};
const viesEsUE=s=>/^[A-Z]{2}[A-Z0-9]{2,12}$/.test(s)&&VIES_PAISES.includes(s.slice(0,2));
const viesFIso=f=>{const m=String(f||'').match(/^(\d{2})\/(\d{2})\/(\d{4})/);return m?m[3]+m[2]+m[1]:''};
/* NIF europeos (no españoles) de los libros del ejercicio, con sus líneas */
function viesNifs(e,y){const M=new Map();
 (e.libro||[]).forEach(l=>{if(String(mes(l.fecha)).slice(0,4)!==String(y))return;const n=viesNormal(l.nif);if(!viesEsUE(n))return;
  const g=M.get(n)??M.set(n,{nif:n,nombre:l.tercero||'',lados:new Set(),lineas:0,base:0,fecha:''}).get(n);
  g.lados.add(l.libro==='R'?'Emitidas':'Recibidas');g.lineas++;g.base+=num(l.base);if(viesFIso(l.fecha)>viesFIso(g.fecha))g.fecha=l.fecha});
 return[...M.values()]}
const viesEstado=r=>(!r||r.e)?'pend':r.v?'ok':'ko';
/* una consulta: devuelve {v,n} o {err} si el VIES no pudo responder (eso no cuenta como inválido) */
async function viesUna(nif){
 try{const r=await fetch(TZ_LOCAL+'/vies?pais='+nif.slice(0,2)+'&nif='+nif.slice(2));
  if(r.status===403)return{err:'abre la app desde http://127.0.0.1:47831/app/ o desde la web: desde un archivo local el servicio no la acepta'};
  if(r.status===404)return{err:'el servicio local del PC aún no tiene la consulta VIES: reinicia la tarea «Servidor D365 local»'};
  const j=await r.json();
  if(typeof j.valid==='boolean'&&!j.errorWrappers&&j.actionSucceed!==false)return{v:j.valid,n:j.valid?String(j.name||'').trim():''};
  return{err:j.errorWrappers?.[0]?.error||j.error||'sin respuesta del VIES'}}
 catch{return{err:'no se pudo hablar con el servicio local del PC (127.0.0.1:47831)'}}}
/* errores pasajeros del VIES (país caído, saturado, tiempo agotado): hasta 3 intentos con espera; los demás no se repiten */
const VIES_PASAJERO=/UNAVAILABLE|MAX_CONCURRENT|TIMEOUT|BUSY|SERVICE|no se pudo|sin respuesta/i,VIES_ESPERAS=[2500,6000];
async function viesConsultar(nif,espera=ms=>new Promise(ok=>setTimeout(ok,ms))){let r=await viesUna(nif);
 for(let i=0;r.err&&VIES_PASAJERO.test(r.err)&&i<VIES_ESPERAS.length;i++){await espera(VIES_ESPERAS[i]);r=await viesUna(nif)}return r}
let viesEnCurso=false,viesVerTodos=false;
async function viesComprobar(lista){const e=E();if(!e||viesEnCurso||!lista.length)return;viesEnCurso=true;let fallos=0,primero='';
 try{await Progreso.con('Comprobando NIF-IVA en el VIES',async p=>{let i=0;const hoy=new Date().toISOString().slice(0,10);
  for(const nif of lista){await p(100*i/lista.length,nif+' ('+(i+1)+'/'+lista.length+')');i++;
   const r=await viesConsultar(nif);(e.vies??={res:{}}).res=e.vies.res||{};
   if(r.err){fallos++;primero=primero||r.err;e.vies.res[nif]={e:r.err,f:hoy}}else e.vies.res[nif]={v:r.v,n:r.n,f:hoy};
   if(i%10===0)save();await new Promise(ok=>setTimeout(ok,250))}
  await p(98,'Guardando…');save()})}
 finally{viesEnCurso=false;render()}
 if(fallos)alert(fallos+' NIF no se pudieron consultar.\n'+primero+'\nVuelve a pulsar «Comprobar pendientes» más tarde.')}
function vVies(e){const y=presYear(e),L=viesNifs(e,y),R=(e.vies&&e.vies.res)||{},est=n=>viesEstado(R[n]),
 pend=L.filter(x=>est(x.nif)==='pend'),ko=L.filter(x=>est(x.nif)==='ko'),ok=L.filter(x=>est(x.nif)==='ok'),orden={ko:0,pend:1,ok:2},fd=f=>String(f||'').split('-').reverse().join('/');
 const intro=ngNota('Comprueba contra el censo VIES de la Comisión Europea los NIF-IVA de clientes y proveedores de otros países de la UE que aparecen en los libros de IVA del ejercicio. Una entrega exenta a la UE exige que el NIF del cliente esté vigente en el VIES. Cada consulta guarda su fecha y los ya comprobados no se repiten salvo que lo pidas. <b>De tu PC solo salen el país y el nº de IVA, directos al VIES.</b>');
 if(!L.length)return ngTop(e,'NIF-IVA EUROPEOS (VIES)','Comprobación en el censo de la UE')+intro+'<div class="empty">No hay NIF de otros países de la UE en los libros de '+y+'.</div></div>';
 const filas=L.slice().sort((a,b)=>orden[est(a.nif)]-orden[est(b.nif)]||String(a.nombre).localeCompare(String(b.nombre))).filter(x=>viesVerTodos||est(x.nif)!=='ok');
 const celda=x=>{const r=R[x.nif],s=est(x.nif);return s==='ok'?'<span class="bd g">Válido</span> <span class="mut">'+esc(fd(r.f))+'</span>':s==='ko'?'<span class="bd r">No figura en el VIES</span> <span class="mut">'+esc(fd(r.f))+'</span>':'<span class="bd">'+(r&&r.e?'Sin respuesta · '+esc(r.e):'Sin comprobar')+'</span>'};
 const barra='<div class="row" style="margin:0 18px 8px;gap:6px;flex-wrap:wrap"><button data-vies="comp"'+(viesEnCurso||!pend.length?' disabled':'')+'>Comprobar pendientes ('+pend.length+')</button><button data-vies="recomp"'+(viesEnCurso?' disabled':'')+'>Volver a comprobar todos</button><button data-vies="ver">'+(viesVerTodos?'Ocultar los válidos':'Ver también los válidos')+'</button></div>';
 const resumen=(ko.length?'<span class="bd r">'+ko.length+' no figuran</span> ':'')+(pend.length?'<span class="bd">'+pend.length+' sin comprobar</span> ':'')+'<span class="bd g">'+ok.length+' válidos</span> · '+L.length+' NIF europeos';
 return ngTop(e,'NIF-IVA EUROPEOS (VIES)','Comprobación en el censo de la UE')+intro+barra
  +ngCaja(resumen,filas.length?tablaRes([['NIF-IVA','l'],['Nombre en los libros','l'],['Nombre en el VIES','l'],['Libro','l'],'Líneas','Base '+y,'Última factura',['Estado','l'],''],filas.map(x=>'<tr><td class="l">'+esc(x.nif)+'</td><td class="l">'+esc(x.nombre)+'</td><td class="l">'+esc((R[x.nif]&&R[x.nif].n)||'')+'</td><td class="l">'+esc([...x.lados].join(' y '))+'</td><td>'+x.lineas+'</td><td>'+fmt(x.base)+'</td><td>'+esc(fes(x.fecha))+'</td><td class="l">'+celda(x)+'</td><td><button data-vies="uno" data-k="'+esc(x.nif)+'"'+(viesEnCurso?' disabled':'')+'>Consultar</button></td></tr>').join('')):'<div class="mut">Todos los NIF europeos están comprobados y son válidos.</div>')
  +ngNota('«No figura en el VIES» significa que el censo no lo reconoce como operador intracomunitario en la fecha de la consulta: revisa el NIF con el cliente o proveedor antes de aplicar la exención. Si el VIES de un país no responde, el NIF queda «sin respuesta» y se reintenta con el botón.')+'</div>'}
Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-vies]');if(!t||t.disabled)return;const e=E();if(!e)return;const y=presYear(e),L=viesNifs(e,y),R=(e.vies&&e.vies.res)||{},a=t.dataset.vies;
 if(a==='comp')viesComprobar(L.filter(x=>viesEstado(R[x.nif])==='pend').map(x=>x.nif));
 else if(a==='recomp'){if(L.length&&confirm('Se volverán a consultar los '+L.length+' NIF al VIES. ¿Continuar?'))viesComprobar(L.map(x=>x.nif))}
 else if(a==='uno')viesComprobar([t.dataset.k]);
 else if(a==='ver'){viesVerTodos=!viesVerTodos;render()}});

nuevoMod('Terceros',['NIF-IVA europeos (VIES)'],(e,t)=>vVies(e));
