/* Copia de seguridad: TODO se guarda dentro de ella (los datos y los archivos que bajan las tareas de D365). Los datos no salen del equipo.
   Dos destinos a elegir en Empresas › Configurar:
   · «carpeta»: una carpeta del PC que elige el usuario (Edge/Chrome, File System Access). Puede estar dentro de Google Drive u OneDrive.
   · «servidor»: el servicio local del PC (127.0.0.1:47831) la guarda en su carpeta de copias; así la ven igual la app local y la web.
   Hay UNA sola copia, «conciliacion-actual.json»: cada vez pisa a la anterior. Los archivos de las tareas van en «descargas/…».
   Nunca escribe si la app está vacía, para no pisar una copia buena. Si la app está vacía y la copia tiene datos, ofrece recuperarla. */
const Copia=(()=>{
 const SRV='http://127.0.0.1:47831',dest=()=>{try{return localStorage.getItem('conc_dest')==='servidor'?'servidor':'carpeta'}catch(e){return'carpeta'}};
 /* en la app local la copia la hace Windows una vez al día (a las 10, o al encender el PC) y es UNA sola: la app ya no escribe la suya (17/12/2026) */
 const DIARIA=typeof location!=='undefined'&&location.hostname==='127.0.0.1';
 const ok=typeof indexedDB!=='undefined'&&typeof showDirectoryPicker==='function';
 let h=null,est=ok?'sin':'nosoporta',t=null,ult='',errS='';
 const kv=(modo,fn)=>new Promise((res,rej)=>{const q=indexedDB.open('conc-copia',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{const tx=q.result.transaction('kv',modo),r=fn(tx.objectStore('kv'));tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error)};q.onerror=()=>rej(q.error)});
 const perm=async pedir=>{if(!h)return false;const o={mode:'readwrite'};let p=await h.queryPermission(o);if(p!=='granted'&&pedir)p=await h.requestPermission(o);return p==='granted'};
 const hora=()=>new Date().toTimeString().slice(0,5);
 const BKX='<button id="bkE">Exportar copia</button><button id="extXlsx" title="Baja un Excel por cada cuenta, más el de libros de IVA y el de libros del SII">Todo a Excel</button><button id="siiRXlsx" title="Baja solo el Excel del libro SII de recibidas">SII recibidas a Excel</button><button id="nomXlsx" title="Baja un Excel por cada mes de nóminas, de 2022 a 2026">Nóminas a Excel</button><label class="bkl">Restaurar copia<input type="file" id="bkI" accept=".json" hidden></label>';
 /* menú lateral: solo el estado; los botones están en Empresas › Copia de seguridad */
 const html=()=>DIARIA?'<div class="copia" id="copiaBox">Copia diaria a las 10:00</div>':html0().replace(/<button[^>]*>.*?<\/button>/g,'').replace('id="copiaBox"></div>','id="copiaBox">Copia en carpeta sin activar</div>');
 const panel=()=>'<div class="copia cp" id="copiaPanel">'+(DIARIA?'<div>Copia diaria a las 10:00, o al encender el PC: una sola, sustituye a la anterior.</div>':'')+html0().replace(/^<div[^>]*>/,'').replace(/<\/div>$/,'')+BKX+'</div>';
 const html0=()=>{
  if(dest()==='servidor')return'<div class="copia" id="copiaBox">'+(errS?'<span>✖ El servidor no responde</span><button id="copiaReint">Reintentar</button>':'<span>✔ Copia en el servidor'+(ult?' · '+ult:'')+'</span>')+'</div>';
  if(!ok)return'<div class="copia" id="copiaBox">Copia en carpeta: abre la app en Edge o Chrome</div>';
  const m={sin:'<button id="copiaBtn">Activar copia en carpeta</button>',permiso:'<button id="copiaBtn">Reactivar copia en carpeta</button>',activa:'<span>✔ Copia en carpeta activa'+(ult?' · '+ult:'')+'</span><button id="copiaCambia">Cambiar carpeta</button>'};
  return'<div class="copia" id="copiaBox">'+m[est]+'</div>'};
 const pintar=()=>{if(typeof document==='undefined')return;const b=document.getElementById('copiaBox');if(b)b.outerHTML=html();const q=document.getElementById('copiaPanel');if(q)q.outerHTML=panel()};
 async function recuperar(o){
  if(o&&Array.isArray(o.emp)&&o.emp.length&&confirm('La copia tiene '+o.emp.length+' empresas y la app está vacía. ¿Recuperarla?')){db=o;if(!db.emp.some(e=>e.id===db.sel))db.sel=db.emp[0].id;save();render()}}
 async function restaurarSiVacio(){if(db.emp.length)return;
  try{if(dest()==='servidor'){const r=await fetch(SRV+'/copia/leer?n=conciliacion-actual.json');if(r.ok)await recuperar(await Seg.abrirCopia(await r.json()));return}
   const f=await(await h.getFileHandle('conciliacion-actual.json')).getFile();await recuperar(await Seg.abrirCopia(JSON.parse(await f.text())))}catch(e){}}
 const nombres=()=>['conciliacion-actual.json'];
 async function escribirS(){if(DIARIA||!db.emp.length)return;const txt=await Seg.sellarTexto(JSON.stringify(db));
  for(const n of nombres()){const r=await fetch(SRV+'/copia/escribir?n='+n,{method:'POST',body:txt});if(!r.ok)throw new Error('servicio '+r.status)}
  errS='';ult=hora();pintar()}
 async function escribir(){if(DIARIA||est!=='activa'||!h||!db.emp.length)return;
   const txt=await Seg.sellarTexto(JSON.stringify(db));
   for(const n of nombres()){const w=await(await h.getFileHandle(n,{create:true})).createWritable();await w.write(txt);await w.close()}
  ult=hora();
   try{for await(const[n]of h.entries())if(/^copia-\d{4}-\d{2}-\d{2}\.json$/.test(n))await h.removeEntry(n)}catch(e){} // solo hay una copia: las fechadas de antes se quitan
  pintar()}
 /* la copia entera tarda varios segundos con muchos datos: entonces espera a un minuto sin tocar nada, o a salir de la ventana */
 let pend=null,oculta=null;
 const grande=()=>{try{return db.emp.reduce((s,e)=>s+(e.libro||[]).length+(e.mayor||[]).length,0)>20000}catch(x){return false}};
 const hacer=()=>{if(!pend)return;const f=pend;pend=null;clearTimeout(t);f()};
 function programar(){
  if(DIARIA)return;
  if(dest()==='servidor')pend=()=>escribirS().catch(x=>{errS='1';pintar()});
  else{if(est!=='activa')return;pend=()=>escribir().catch(x=>{est='permiso';pintar()})}
  const g=grande(),probar=()=>{if(g&&ocupado(60000)){t=setTimeout(probar,5000);return}hacer()};
  clearTimeout(t);t=setTimeout(probar,g?15000:4000)}
 if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{clearTimeout(oculta);if(document.visibilityState==='hidden')oculta=setTimeout(hacer,30000)}); // medio minuto fuera: cambiar un momento de ventana no para la app
 async function activar(cambiar){const prev=h;
  try{if(!h||cambiar){h=await showDirectoryPicker({id:'conc-copias',mode:'readwrite',startIn:'documents'});await kv('readwrite',s=>s.put(h,'dir'))}
   if(!await perm(true)){est='permiso';pintar();return}
   est='activa';await restaurarSiVacio();await escribir();pintar()}
  catch(e){h=prev;if(e.name!=='AbortError')alert('No se pudo activar la copia: '+e.message);pintar()}}
 async function arrancar(){
  if(dest()==='servidor'){try{await restaurarSiVacio();errS='';const r=await fetch(SRV+'/copia/leer?n=conciliacion-actual.json').catch(()=>null);if(!r)throw new Error('sin servicio')}catch(e){errS='1'}pintar();return}
  if(!ok)return;try{h=await kv('readonly',s=>s.get('dir'))||null;est=h?(await perm(false)?'activa':'permiso'):'sin';if(est==='activa')await restaurarSiVacio()}catch(e){est='sin'}pintar()}
 // elige el destino y escribe ya la copia allí
 async function cambiar(k){try{localStorage.setItem('conc_dest',k==='servidor'?'servidor':'carpeta')}catch(e){}errS='';ult='';await arrancar();if(k==='servidor'){try{await escribirS()}catch(e){errS='1';pintar()}}else if(est==='activa')await escribir().catch(()=>{});pintar()}
 // guarda DENTRO de la copia un archivo bajado por una tarea: rel = «descargas/SIGLA/tarea/nombre». Devuelve 'sin' si no hay copia activa; falla si la copia está activa y no se pudo escribir.
 const seg=s=>String(s).replace(/[^A-Za-z0-9._ -]/g,'_').replace(/^\.+/,'_').slice(0,120)||'_';
 async function archivo(rel,buf){
  const partes=rel.split('/').map(seg);
  if(dest()==='servidor'){const r=await fetch(SRV+'/copia/archivo?r='+encodeURIComponent(partes.join('/')),{method:'POST',body:buf});if(!r.ok)throw new Error('servicio '+r.status);return'ok'}
  if(est!=='activa'||!h)return'sin';
  let d=h;for(const p of partes.slice(0,-1))d=await d.getDirectoryHandle(p,{create:true});
  const w=await(await d.getFileHandle(partes[partes.length-1],{create:true})).createWritable();await w.write(buf);await w.close();return'ok'}
 if(typeof document!=='undefined')document.addEventListener('click',ev=>{if(ev.target.id==='copiaBtn')activar(false);else if(ev.target.id==='copiaCambia')activar(true);else if(ev.target.id==='copiaReint')arrancar()});
 return{html,panel,programar,arrancar,cambiar,archivo,destino:dest,estado:()=>dest()==='servidor'?(errS?'error':'activa'):est}})();
