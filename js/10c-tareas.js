/* Empresas › Ejecutar tareas: una tarjeta por tarea de D365 (libros de IVA, cuentas contables, sumas y saldos, pendientes de proveedores, SII e Intrastat) para la empresa elegida.
   Igual que en ContaGestión, cada botón pide al servicio local del PC (servidor-d365.js, 127.0.0.1) que abra D365 y deje los archivos en la carpeta de descargas de siempre.
   Dos botones por tarjeta: «Ejecutar ahora» descarga de D365 y «Cargar en la app» envía los archivos descargados a su sitio (libros de IVA, cuentas contables y SII; el resto, de momento, solo se descarga).
   La app solo puede hablar con 127.0.0.1:47831 (CSP connect-src). Funciona abierta desde la web pública (GitHub Pages) o desde http://127.0.0.1:47831/app/. */
const TZ_LOCAL='http://127.0.0.1:47831',TZ_INTRASTAT=['A18341404','B18361329','B91428995'];
const tzP2=n=>String(n).padStart(2,'0'),tzIso=d=>d.getFullYear()+'-'+tzP2(d.getMonth()+1)+'-'+tzP2(d.getDate());
const tzCif=e=>String((e&&e.cfg&&e.cfg.nif)||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function tzTareas(e){
 const h=new Date(),mA=h.getFullYear()+'-'+tzP2(h.getMonth()+1),a=new Date(h.getFullYear(),h.getMonth()-1,1),mP=a.getFullYear()+'-'+tzP2(a.getMonth()+1);
 const lu=new Date(h);lu.setDate(h.getDate()-((h.getDay()+6)%7)-7);const dom=new Date(lu);dom.setDate(lu.getDate()+6); // la semana terminada, como la tarea semanal
 return[
  {id:'libros',nombre:'Libros de IVA',desc:'Repercutido y soportado del mes, desde D365 (crea el libro, lo descarga y lo borra; no toca los meses ya liquidados).',campos:['mes'],mes:mA},
  {id:'cuentas',nombre:'Cuentas contables',desc:'Mayor de las cuentas 465, 470, 472, 475, 476, 477, 631, 640 y 642 en Excel, entre dos fechas.',campos:['desde','hasta'],desde:tzIso(lu),hasta:tzIso(dom)},
  {id:'sumas',nombre:'Sumas y saldos',desc:'Saldo de comprobación de D365 desde el 1 de enero hasta el último día del mes elegido.',campos:['mes'],mes:mP},
  {id:'pendientes',nombre:'Transacciones pendientes de liquidar · proveedores',desc:'Informe de transacciones de proveedor abiertas de D365, con vencimiento hasta el último día del mes elegido, exportado a Excel (deja el original y una copia de trabajo).',campos:['mes'],mes:mP},
  {id:'sii',nombre:'SII · libros registro',desc:'Facturas emitidas y recibidas del periodo, de la Sede de la AEAT con el certificado de la empresa (solo consulta).',campos:['mes'],mes:mP},
  {id:'intrastat',nombre:'Intrastat',desc:'Intrastat del mes, solo HER, ESP e HIS.',campos:['mes'],mes:mP,solo:TZ_INTRASTAT.includes(tzCif(e))}
 ].filter(t=>t.solo===undefined||t.solo)}
const TZ_CSS='<style>.tzg{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px;margin:10px 0}.tzc{border:2px solid #1a73e8;background:#e3eaf6;border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:6px}.tzc.am{border-color:#f9ab00;background:#fef7d8}.tzc.vd{border-color:#188038;background:#e6f4ea}.tzc.rj{border-color:#d93025;background:#fce8e6}.tzc b{font-size:15px}.tzc label{display:flex;gap:8px;align-items:center}.tzc .mut{white-space:normal}.tzc input{border-radius:12px}.tzc button.bv{background:#188038;border-color:#188038;color:#fff;opacity:1}.tzc button.br{background:#d93025;border-color:#d93025;color:#fff;opacity:1}</style>';
const TZ_CARGA={libros:1,cuentas:1,sii:1,intrastat:1};
const tzHora=ms=>new Date(ms).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
function vTareas(e){
 if(!e)return'<div class="empty">Primero crea o selecciona una empresa en la pestaña Lista: las tareas se lanzan de una en una, para la empresa elegida.</div>';
 const z=ui.tz??={vals:{},jobs:{}},val=(t,c)=>z.vals[t.id+'|'+c]??t[c];
 const tarjeta=t=>{const k=e.id+'|'+t.id,j=z.jobs[k],c=z.cargas?.[k],corre=j&&(j.estado==='cola'||j.estado==='en marcha'),carga=c==='en curso',vivo=corre||carga;let cls='',est='',bt='▶ Ejecutar ahora';
  // solo el color y una palabra de estado: amarillo mientras trabaja, verde si termina bien (y se carga bien), rojo si no
  if(vivo){cls=' am';est='⏳ '+(carga?'Cargando…':'En marcha…');if(corre)bt='En marcha…'}
  else if(c==='error'||j?.estado==='error'){cls=' rj';est='<b style="color:#d93025">✖ '+(c==='error'?'No se ha podido cargar':'No se ha podido')+'</b>'}
  else if(j?.estado==='hecho'){cls=' vd';est='<b style="color:#188038">✓ '+(c==='ok'?'Cargado'+(z.info&&z.info[k]?' · '+z.info[k]:''):'Descargado')+'</b>'}
  const puedeCargar=!vivo&&j?.estado==='hecho'&&(j.ficheros||[]).length>0&&c!=='ok';
  const campos=t.campos.map(c=>'<label>'+{mes:'Mes',desde:'Desde',hasta:'Hasta'}[c]+' <input '+(c==='mes'?'type="month"':'type="date"')+' data-tz="'+t.id+'|'+c+'" value="'+esc(val(t,c))+'"'+(vivo?' disabled':'')+'></label>').join('');
  return'<div class="tzc'+cls+'"><b>'+esc(t.nombre)+'</b><div class="mut">'+esc(t.desc)+'</div>'+campos+'<div class="mut">'+(est||'&nbsp;')+'</div><div class="row"><button class="p'+(vivo?'':j?.estado==='error'?' br':j?.estado==='hecho'?' bv':'')+'" data-tzl="'+t.id+'"'+(vivo?' disabled':'')+'>'+bt+'</button>'+(TZ_CARGA[t.id]?'<button'+(vivo?'':c==='error'?' class="br"':c==='ok'?' class="bv"':'')+' data-tzc="'+t.id+'"'+(puedeCargar?'':' disabled')+'>⬆ Cargar en la app</button><button data-tzd="'+t.id+'"'+(vivo?' disabled':'')+' title="Carga directa, sin esperar a D365: usa los archivos que la tarea semanal ya ha dejado en la carpeta">⚡ Cargar lo ya descargado</button>':'')+'</div></div>'};
 return TZ_CSS+'<div class="mar"><div class="mtop"><b>EJECUTAR TAREAS</b><span>Tareas de D365 · '+esc(e.nombre)+'</span><button data-tzall="1" style="margin-left:12px" title="Como «Traer de D365» de ContaGestión: carga de golpe, cada una en su empresa y sin duplicar, todo lo que las tareas de Windows han dejado en la carpeta desde la última vez. No espera a D365.">⚡ Traer todo lo nuevo de D365</button></div>'+
  '<div class="tzg" style="margin:0 14px">'+tzTareas(e).map(tarjeta).join('')+'</div>'+
  '<div class="mut" style="margin:6px 18px 14px">Cada botón abre D365 en el PC del trabajo, hace la tarea de esta empresa y deja los archivos en <b>G:\\Mi unidad\\LIBROS IVA D365</b> (las cuentas, en Excel y en su subcarpeta <b>cuentas</b>; los pendientes de proveedores, en <b>pendientes</b>). Si hay otra descarga en marcha, espera su turno. <b>Cargar en la app</b> envía lo descargado a su sitio: los libros a Libros IVA, las cuentas contables al mayor y el SII a Libros agregados SII. Solo funciona desde el PC donde corre el servicio «Servidor D365 local».</div></div>'}
async function tzPedir(ruta){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
 try{const r=await fetch(TZ_LOCAL+ruta,{signal:c.signal}),o=await r.json().catch(()=>({}));if(!r.ok)throw new Error(o.error||('El servicio contestó '+r.status));return o}
 catch(x){throw new Error(x.name==='AbortError'?'El servicio del PC no contestó a tiempo.':(x.message==='Failed to fetch'||x instanceof TypeError)?'No se pudo hablar con el servicio local del PC (127.0.0.1:47831).':x.message)}
 finally{clearTimeout(t)}}
async function tzBin(ruta){
 const r=await fetch(TZ_LOCAL+ruta);if(!r.ok)throw new Error('El servicio contestó '+r.status);return r.arrayBuffer()}
// envía a su sitio los archivos que dejó la tarea: libros de D365 (xlsx) a Libros IVA y CSV del SII a Libros agregados SII
async function tzCargar(id){
 const e=E();if(!e||!TZ_CARGA[id])return;const z=ui.tz,k=e.id+'|'+id,j=z&&z.jobs[k];if(!j||j.estado!=='hecho'||!(j.ficheros||[]).length)return;
 (z.cargas??={})[k]='en curso';render();const sel0=db.sel,tot={nuevas:0,yaEstaban:0},suma=r=>{tot.nuevas+=r.nuevas;tot.yaEstaban+=r.yaEstaban};
 const pg=Progreso.inicio('Cargando '+id+' de D365');let ip=0;try{for(const n of j.ficheros){await pg.paso(100*ip++/j.ficheros.length,n+' ('+ip+'/'+j.ficheros.length+')');const b=await tzBin(j.directo?'/fichero?n='+encodeURIComponent(n):'/descarga?id='+j.id+'&n='+encodeURIComponent(n)),d=empDe(n)||e;
   await Copia.archivo('descargas/'+((d.cfg&&d.cfg.sigla)||'empresa')+'/'+id+'/'+n,b);
   if(id==='libros'){db.sel=d.id;suma(sumarSinDuplicar('libro',importD365(await readXlsx(b),kindLibro(n,'R'))))}
   else if(id==='cuentas'){db.sel=d.id;suma(sumarSinDuplicar('mayor',importMayorXlsx(await readXlsx(b))))}
        else if(id==='intrastat'){db.sel=d.id;const sh=await readXlsx(b,true),filas=(sh.find(h=>h.some(r=>r&&String(r[0]==null?'':r[0]).trim().toLowerCase()==='fecha'))||sh[0]||[]),r=itAnadir(d,itCols(filas));suma({nuevas:r.nuevas,yaEstaban:r.rep})}
   else{d.sii??={E:[],R:[]};let tx=new TextDecoder('utf-8').decode(b);if(tx.includes('\uFFFD'))tx=new TextDecoder('windows-1252').decode(b);
    const cab=tx.split(/\r?\n/)[0]||'',tp=/emitid/i.test(n)?'E':/recibid/i.test(n)?'R':/Destinatario/.test(cab)?'E':/Emisor/.test(cab)?'R':'E',
     rows=parseSII(tx,tp).filter(r=>r.fac),ps=new Set(rows.map(r=>r.per));
    if(!rows.length)throw new Error('sin facturas');
    d.sii[tp]=d.sii[tp].filter(r=>!ps.has(r.per)).concat(rows);unirSII(d,tp,rawSII(tx))}}
  z.cargas[k]='ok';(z.info??={})[k]=id==='sii'?'':(tot.nuevas+' nuevas, '+tot.yaEstaban+' ya estaban')}
 catch(x){z.cargas[k]='error'}
 finally{db.sel=sel0;pg.fin()}
 save();render()}
/* «Traer de D365» (como en ContaGestión): lo que la tarea semanal de Windows ya ha dejado en la carpeta, de todas las empresas, se carga de golpe en la empresa de cada archivo y sin duplicar. No pasa por D365. */
async function tzTraerTodo(){
 const e0=E();if(!e0)return;let L;
 try{L=await tzPedir('/ficheros')}catch(x){return void alert('No se puede hablar con el servicio local de D365 de este PC ('+x.message+'). Comprueba que la tarea «Servidor D365 local» está en marcha.')}
 const desde=db.tzTraido||(Date.now()-45*864e5),re=/^D365_[A-Za-z0-9]+_(Repercutido|Soportado|Intrastat|Cuentas)_/i;
 const lista=(Array.isArray(L)?L:[]).filter(x=>re.test(x.n)&&x.mt>desde).sort((a,b)=>a.mt-b.mt);
 if(!lista.length)return void alert('No hay archivos nuevos de D365 en este PC desde el '+new Date(desde).toLocaleDateString('es-ES')+'.');
 if(!confirm('Hay '+lista.length+' archivo(s) de D365 desde el '+new Date(desde).toLocaleDateString('es-ES')+':\n'+lista.slice(0,12).map(x=>x.n).join('\n')+(lista.length>12?'\n…':'')+'\n\nSe cargan en la empresa de cada archivo, sin duplicar. ¿Continuar?'))return;
 const sel0=db.sel,pg=Progreso.inicio('Trayendo lo nuevo de D365');let n=0,nu=0,ya=0,mal=[],sin=[];
 try{for(const x of lista){await pg.paso(100*n++/lista.length,x.n+' ('+n+'/'+lista.length+')');
   try{const d=empDe(x.n);if(!d){sin.push(x.n);continue}const b=await tzBin('/fichero?n='+encodeURIComponent(x.n));db.sel=d.id;const t=/_Intrastat_/i.test(x.n)?'i':/_Cuentas_/i.test(x.n)?'c':'l';
    if(t==='l'){const r=sumarSinDuplicar('libro',importD365(await readXlsx(b),kindLibro(x.n,'R')));nu+=r.nuevas;ya+=r.yaEstaban}
    else if(t==='c'){const r=sumarSinDuplicar('mayor',importMayorXlsx(await readXlsx(b)));nu+=r.nuevas;ya+=r.yaEstaban}
    else{const sh=await readXlsx(b,true),filas=(sh.find(h=>h.some(r=>r&&String(r[0]==null?'':r[0]).trim().toLowerCase()==='fecha'))||sh[0]||[]),r=itAnadir(d,itCols(filas));nu+=r.nuevas;ya+=r.rep}}
   catch(err){mal.push(x.n+' ('+err.message+')')}}
  if(!mal.length)db.tzTraido=Math.max(...lista.map(x=>x.mt))}
 finally{db.sel=sel0;pg.fin()}
 save();render();alert((lista.length-mal.length-sin.length)+' archivo(s) cargados · '+nu+' líneas nuevas, '+ya+' ya estaban'+(sin.length?'\\n\\n'+sin.length+' archivo(s) de empresas que no tienes creadas en la app (se han saltado).':'')+(mal.length?'\n\nNo se han podido cargar:\n'+mal.slice(0,8).join('\n'):''))}
/* Carga directa (como en ContaGestión): la tarea semanal de Windows ya deja los archivos en la carpeta; esto los busca y los carga sin pasar por D365 */
async function tzDirecto(id){
 const e=E();if(!e)return;const z=ui.tz??={vals:{},jobs:{}},k=e.id+'|'+id,sg=String((e.cfg&&e.cfg.sigla)||'').toUpperCase().replace(/[^A-Z0-9]/g,''),t=tzTareas(e).find(x=>x.id===id),mes=z.vals[id+'|mes']??(t&&t.mes)??'';
 try{const L=await tzPedir('/ficheros'),lista=(Array.isArray(L)?L:[]).map(x=>x.n),pat=id==='libros'?/_(Repercutido|Soportado)_/i:id==='cuentas'?/_Cuentas_/i:id==='intrastat'?/_Intrastat_/i:/^SII_/i;
  const fs=lista.filter(n=>pat.test(n)&&(!sg||n.toUpperCase().includes('_'+sg+'_'))&&(id==='cuentas'||!mes||n.includes(mes)));
  if(!fs.length){z.jobs[k]={estado:'error',motivo:'No hay archivos ya descargados de esta empresa'+(mes&&id!=='cuentas'?' para '+mes:'')+'. Usa «Ejecutar ahora».',salida:[],ficheros:[]};render();return}
  z.jobs[k]={estado:'hecho',directo:true,salida:[],ficheros:fs};delete(z.cargas??={})[k];await tzCargar(id)}
 catch(x){z.jobs[k]={estado:'error',motivo:x.message,salida:[],ficheros:[]};render()}}
async function tzLanzar(id){
 const e=E();if(!e)return;const t=tzTareas(e).find(x=>x.id===id);if(!t)return;
 const z=ui.tz??={vals:{},jobs:{}},k=e.id+'|'+id,q=new URLSearchParams({tarea:id,cif:tzCif(e)});
 t.campos.forEach(c=>q.set(c,z.vals[id+'|'+c]??t[c]));
 z.jobs[k]={estado:'cola',salida:[],ficheros:[]};delete(z.cargas??={})[k];render();
 try{const o=await tzPedir('/lanzar?'+q);z.jobs[k].id=o.id;tzVigilar()}
 catch(x){z.jobs[k]={estado:'error',motivo:x.message,salida:[],ficheros:[]};render()}}
let tzTimer=null;
function tzVigilar(){
 clearTimeout(tzTimer);const z=ui.tz;if(!z)return;
 const vivos=Object.entries(z.jobs).filter(([,j])=>j.id&&(j.estado==='cola'||j.estado==='en marcha'));if(!vivos.length)return;
 tzTimer=setTimeout(async()=>{let cambio=false;
  for(const[k,j]of vivos){try{const o=await tzPedir('/trabajo?id='+j.id);if(o&&(o.estado!==j.estado||(o.salida||[]).length!==(j.salida||[]).length)){z.jobs[k]=o;cambio=true}}
   catch(x){z.jobs[k]={...j,estado:'error',motivo:x.message};cambio=true}}
  if(cambio)render();tzVigilar()},4000)}
if(typeof document!=='undefined'&&document.addEventListener){
 Acc.on('click',ev=>{const b=ev.target&&ev.target.closest&&ev.target.closest('[data-tzl]');if(b&&!b.disabled)tzLanzar(b.dataset.tzl);const c=ev.target&&ev.target.closest&&ev.target.closest('[data-tzc]');if(c&&!c.disabled)tzCargar(c.dataset.tzc);const ta=ev.target&&ev.target.closest&&ev.target.closest('[data-tzall]');if(ta)tzTraerTodo();const dd=ev.target&&ev.target.closest&&ev.target.closest('[data-tzd]');if(dd&&!dd.disabled)tzDirecto(dd.dataset.tzd);const g=ev.target&&ev.target.closest&&ev.target.closest('[data-tzm]');if(g&&!g.disabled)tzCambiarModo(g.dataset.tzm);const dc=ev.target&&ev.target.closest&&ev.target.closest('[data-tzd]');if(dc&&!dc.disabled)Copia.cambiar(dc.dataset.tzd).then(()=>render())});
 Acc.on('change',ev=>{const i=ev.target&&ev.target.closest&&ev.target.closest('[data-tz]');if(i){(ui.tz??={vals:{},jobs:{}}).vals[i.dataset.tz]=i.value}})}

/* Empresas › Configurar: dónde se usa la app. En local (la sirve el servicio del PC, http://127.0.0.1:47831/app/) o en la página web pública (repositorio de GitHub).
   Cada dirección guarda sus propios datos: al cambiar, activa «Copia en carpeta» y recupera la copia. */
const TZ_URL={local:'http://127.0.0.1:47831/app/index.html',web:'https://pablooliva78.github.io/conciliacion/'};
const tzModo=()=>typeof location==='undefined'||location.protocol==='file:'?'archivo':/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?'local':'web';
function vModo(){
 const dd=Copia.destino(),ed=Copia.estado(),opD=(k,tit,desc)=>'<div class="tzc'+(dd===k?(k==='servidor'&&ed==='error'?' rj':' vd'):'')+'"><b>'+tit+'</b><div class="mut">'+desc+'</div><div class="mut">'+(dd===k?(k==='servidor'&&ed==='error'?'<b style="color:#d93025">✖ El servidor no responde</b>':'<b style="color:#188038">✓ Destino actual</b>'):'&nbsp;')+'</div><div class="row"><button class="p" data-tzd="'+k+'"'+(dd===k?' disabled':'')+'>'+(dd===k?'En uso':'Guardar aquí')+'</button></div></div>';
 const m=tzModo(),mal=ui.tzm==='error',op=(k,tit,desc)=>'<div class="tzc'+(m===k?' vd':(mal&&k==='local'?' rj':''))+'"><b>'+tit+'</b><div class="mut">'+desc+'</div><div class="mut">'+(m===k?'<b style="color:#188038">✓ En uso ahora</b>':(mal&&k==='local'?'<b style="color:#d93025">✖ El servicio local no responde</b>':'&nbsp;'))+'</div><div class="row"><button class="p" data-tzm="'+k+'"'+(m===k?' disabled':'')+'>'+(m===k?'En uso':'Usar '+(k==='local'?'en local':'en la web'))+'</button></div></div>';
 return TZ_CSS+'<div class="mar"><div class="mtop"><b>CONFIGURAR</b><span>Dónde se usa la app</span></div><div class="tzg" style="margin:0 14px">'+
  op('local','En local','La sirve el servicio del PC en http://127.0.0.1:47831/app/. Necesita la tarea de Windows «Servidor D365 local» en marcha.')+
  op('web','En la página web (repositorio)','Se abre desde https://pablooliva78.github.io/conciliacion/. Las tareas de D365 también funcionan, porque hablan con el servicio del PC.')+'</div>'+
  (m==='archivo'?'<div class="mut" style="margin:0 18px 6px">Ahora está abierta como archivo (Abrir-Conciliacion.cmd): no puede lanzar tareas.</div>':'')+
  '<div class="mtop" style="margin-top:14px"><b>COPIA DE SEGURIDAD</b><span>Todo se guarda dentro de ella: los datos y los archivos de las tareas</span></div><div class="tzg" style="margin:0 14px">'+
  opD('carpeta','En local: una carpeta del PC','Elige usted la carpeta (puede estar dentro de Google Drive u OneDrive y se sincroniza sola). Necesita Edge o Chrome.')+
  opD('servidor','En el servidor (servicio del PC)','El servicio local la guarda en su carpeta de copias. La ven igual la app local y la web. Necesita el servicio en marcha.')+'</div>'+
  '<div style="margin:0 18px 6px">'+Copia.html()+'</div>'+
  '<div class="mut" style="margin:6px 18px 14px">Cada dirección guarda sus propios datos. Al cambiar, activa «Copia en carpeta» con la misma carpeta y recupera la copia.</div></div>'}
async function tzCambiarModo(k){
 if(!TZ_URL[k])return;try{localStorage.setItem('conc_modo',k)}catch(x){}
 if(k==='local'){const c=new AbortController(),t=setTimeout(()=>c.abort(),4000);
  try{const r=await fetch(TZ_URL.local,{signal:c.signal});if(!r.ok)throw new Error('sin app');ui.tzm='';location.href=TZ_URL.local}
  catch(x){ui.tzm='error';render()}finally{clearTimeout(t)}return}
 ui.tzm='';location.href=TZ_URL.web}
