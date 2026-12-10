/* Copia automática en una carpeta del equipo (Edge/Chrome, File System Access). Los datos no salen del equipo.
   Escribe «conciliacion-actual.json» (la última) y «copia-AAAA-MM-DD.json» (una por día, se conservan 30).
   Nunca escribe si la app está vacía, para no pisar una copia buena. Si la app está vacía y la carpeta tiene copia, ofrece recuperarla. */
const Copia=(()=>{
 const ok=typeof indexedDB!=='undefined'&&typeof showDirectoryPicker==='function';
 let h=null,est=ok?'sin':'nosoporta',t=null,ult='';
 const kv=(modo,fn)=>new Promise((res,rej)=>{const q=indexedDB.open('conc-copia',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{const tx=q.result.transaction('kv',modo),r=fn(tx.objectStore('kv'));tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error)};q.onerror=()=>rej(q.error)});
 const perm=async pedir=>{if(!h)return false;const o={mode:'readwrite'};let p=await h.queryPermission(o);if(p!=='granted'&&pedir)p=await h.requestPermission(o);return p==='granted'};
 const html=()=>{if(!ok)return'<div class="copia" id="copiaBox">Copia en carpeta: abre la app en Edge o Chrome</div>';
  const m={sin:'<button id="copiaBtn">Activar copia en carpeta</button>',permiso:'<button id="copiaBtn">Reactivar copia en carpeta</button>',activa:'<span>✔ Copia en carpeta activa'+(ult?' · '+ult:'')+'</span><button id="copiaCambia">Cambiar carpeta</button>'};
  return'<div class="copia" id="copiaBox">'+m[est]+'</div>'};
 const pintar=()=>{if(typeof document==='undefined')return;const b=document.getElementById('copiaBox');if(b)b.outerHTML=html()};
 async function restaurarSiVacio(){if(db.emp.length)return;
  try{const f=await(await h.getFileHandle('conciliacion-actual.json')).getFile(),o=JSON.parse(await f.text());
   if(o&&Array.isArray(o.emp)&&o.emp.length&&confirm('La carpeta tiene una copia con '+o.emp.length+' empresas y la app está vacía. ¿Recuperarla?')){db=o;if(!db.emp.some(e=>e.id===db.sel))db.sel=db.emp[0].id;save();render()}}catch(e){}}
 async function escribir(){if(est!=='activa'||!h||!db.emp.length)return;
  const txt=JSON.stringify(db),hoy=new Date().toISOString().slice(0,10);
  for(const n of['conciliacion-actual.json','copia-'+hoy+'.json']){const w=await(await h.getFileHandle(n,{create:true})).createWritable();await w.write(txt);await w.close()}
  ult=new Date().toTimeString().slice(0,5);
  try{const lim=Date.now()-30*864e5;for await(const[n]of h.entries()){const m=/^copia-(\d{4}-\d{2}-\d{2})\.json$/.exec(n);if(m&&new Date(m[1]).getTime()<lim)await h.removeEntry(n)}}catch(e){}
  pintar()}
 function programar(){if(est!=='activa')return;clearTimeout(t);t=setTimeout(()=>escribir().catch(x=>{est='permiso';pintar()}),4000)}
 async function activar(cambiar){const prev=h;
  try{if(!h||cambiar){h=await showDirectoryPicker({id:'conc-copias',mode:'readwrite',startIn:'documents'});await kv('readwrite',s=>s.put(h,'dir'))}
   if(!await perm(true)){est='permiso';pintar();return}
   est='activa';await restaurarSiVacio();await escribir();pintar()}
  catch(e){h=prev;if(e.name!=='AbortError')alert('No se pudo activar la copia: '+e.message);pintar()}}
 async function arrancar(){if(!ok)return;try{h=await kv('readonly',s=>s.get('dir'))||null;est=h?(await perm(false)?'activa':'permiso'):'sin';if(est==='activa')await restaurarSiVacio()}catch(e){est='sin'}pintar()}
 if(typeof document!=='undefined')document.addEventListener('click',ev=>{if(ev.target.id==='copiaBtn')activar(false);else if(ev.target.id==='copiaCambia')activar(true)});
 return{html,programar,arrancar}})();
