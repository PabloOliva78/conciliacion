
const dbVacia=()=>({emp:[],sel:null,aj:{rep:'477',sop:'472',tol:0.01,mat:500}});
// Almacén local: IndexedDB con una ficha por empresa (sin el tope de 5 MB de localStorage). Sin IndexedDB (pruebas) usa localStorage.
const Almacen=(()=>{
 const hay=typeof indexedDB!=='undefined';const mem=new Map();let abierta=null,visto={},cola=Promise.resolve(),listo=!hay; // listo: no se guarda nada hasta haber cargado bien, para no pisar los datos con una lista vacía
 const abrir=()=>abierta??=new Promise((ok,ko)=>{const r=indexedDB.open('conc',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
 const tx=async(modo,fn)=>{const d=await abrir();return new Promise((ok,ko)=>{const t=d.transaction('kv',modo),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error)})};
 const viejo=()=>{try{return JSON.parse(localStorage.getItem('conc_db')||'null')}catch(e){return null}};
 async function guardarIDB(d){
  const ids=d.emp.map(e=>e.id),meta=JSON.stringify({sel:d.sel,aj:d.aj,ids}),cambios=[];
  for(const e of d.emp){const s=JSON.stringify(e);if(visto[e.id]!==s)cambios.push([e.id,e,s])}
  const borrar=Object.keys(visto).filter(k=>k!=='__meta'&&!ids.includes(k));
  if(!cambios.length&&!borrar.length&&visto.__meta===meta)return;
  const enc=typeof Seg!=='undefined'&&Seg.cifrando(),filas=[];for(const[id,e,s]of cambios)filas.push([id,enc?await Seg.cifrar(s):e]);const metaV=enc?await Seg.cifrar(meta):JSON.parse(meta); // con usuarios, lo que se escribe va cifrado
  await tx('readwrite',s=>{for(const[id,v]of filas)s.put(v,'emp:'+id);for(const id of borrar)s.delete('emp:'+id);s.put(metaV,'meta')});
  cambios.forEach(([id,,s])=>visto[id]=s);borrar.forEach(id=>delete visto[id]);visto.__meta=meta}
 return{
  asincrono:hay,
  /* archivos grandes (PDF) en el mismo almacén local, con clave propia: no entran en las fichas ni en las copias JSON */
  async guardarArchivo(id,buf){if(!hay){mem.set(id,buf);return}if(typeof Seg!=='undefined'&&Seg.soloLectura())return;const v=typeof Seg!=='undefined'&&Seg.cifrando()?await Seg.cifrarBuf(buf):buf;await tx('readwrite',s=>s.put(v,'pdf:'+id))},
  async leerArchivo(id){if(!hay)return mem.get(id)||null;const v=await tx('readonly',s=>s.get('pdf:'+id));return v?(typeof Seg!=='undefined'?await Seg.abrir(v):v):null},
  async borrarArchivo(id){if(!hay){mem.delete(id);return}if(typeof Seg!=='undefined'&&Seg.soloLectura())return;await tx('readwrite',s=>s.delete('pdf:'+id))},
  /* valores sueltos sin cifrar (la lista de usuarios y sus claves envueltas): sin IndexedDB van a localStorage */
  async kvGet(k){if(!hay){try{return JSON.parse(localStorage.getItem('conc_'+k)||'null')}catch(e){return null}}return (await tx('readonly',s=>s.get('seg:'+k)))??null},
  async kvPut(k,v){if(!hay){localStorage.setItem('conc_'+k,JSON.stringify(v));return}await tx('readwrite',s=>s.put(v,'seg:'+k))},
  esperar:()=>cola,
  /* cifra lo que ya había sin cifrar (fichas, meta y PDF). Cada valor se cifra, se COMPRUEBA que se abre igual y solo entonces se sustituye; si algo falla se para sin perder nada */
  async cifrarTodo(){if(!hay)return;const claves=await tx('readonly',s=>s.getAllKeys());
   for(const k of claves){if(String(k).startsWith('seg:'))continue;const v=await tx('readonly',s=>s.get(k));if(!v||v.__enc)continue;
    const buf=v instanceof ArrayBuffer||ArrayBuffer.isView(v);const n=buf?await Seg.cifrarBuf(v):await Seg.cifrar(JSON.stringify(v));const c=await Seg.abrir(n);
    if(buf?c.byteLength!==(v.byteLength):JSON.stringify(c)!==JSON.stringify(v))throw new Error('la comprobación de '+k+' no coincide');
    await tx('readwrite',s=>s.put(n,k))}
   await Seg.marcarMigrado()},
  inicial:()=>hay?dbVacia():(viejo()||dbVacia()),
  async cargar(){const r=await this.cargar0();listo=true;return r},
  async cargar0(){
   const rd=async k=>{const v=await tx('readonly',s=>s.get(k));return typeof Seg!=='undefined'?await Seg.abrir(v):v};
   const meta=await rd('meta');
   if(meta){const emp=[];for(const id of meta.ids){const e=await rd('emp:'+id);if(e){emp.push(e);visto[id]=JSON.stringify(e)}}return{emp,sel:meta.sel,aj:meta.aj}}
   const d=viejo()||dbVacia();await guardarIDB(d);return d},
  guardar(d){if(hay&&!listo)return Promise.resolve();if(typeof Seg!=='undefined'&&(Seg.soloLectura()||(Seg.activo()&&!Seg.sesion())))return Promise.resolve();if(!hay){try{localStorage.setItem('conc_db',JSON.stringify(d))}catch(e){alert('No cabe en el almacenamiento del navegador. Exporte una copia y elimine datos.')}return Promise.resolve()}
   cola=cola.then(()=>guardarIDB(d)).catch(x=>{alert('No se pudo guardar en el almacén local: '+(x&&x.message||x)+'. Exporte una copia de seguridad.')});return cola}}})();
let db=Almacen.inicial();
let ui={mod:'Conciliación',tab:0,per:'',open:{}};
let tGuardar=null,ULT_GUARDADO=0;const marcaGuardado=()=>{ULT_GUARDADO=Date.now();if(typeof document!=='undefined'&&document.getElementById){const h=document.getElementById('segHora');if(h)h.textContent=horaGuardado()}};const horaGuardado=()=>ULT_GUARDADO?'Guardado a las '+new Date(ULT_GUARDADO).toLocaleTimeString('es-ES'):'Guardado automático'
let VER_DATOS=0;
/* con muchos asientos o líneas, guardar cifra y escribe toda la empresa (segundos con la pantalla parada): se espera a que dejes de editar */
const demoraGuardar=()=>{try{const e=db.emp.find(x=>x.id===db.sel);return e&&((e.mayor?e.mayor.length:0)+(e.libro?e.libro.length:0))>20000?3000:300}catch(x){return 300}};
const save=()=>{if(typeof Seg!=='undefined'&&Seg.soloLectura()){Seg.avisoLectura();return}VER_DATOS++;if(!Almacen.asincrono){Almacen.guardar(db);marcaGuardado();return}clearTimeout(tGuardar);tGuardar=setTimeout(()=>{tGuardar=null;Almacen.guardar(db);marcaGuardado();if(typeof Copia!=='undefined')Copia.programar()},demoraGuardar())};
const guardarYa=()=>{if(tGuardar){clearTimeout(tGuardar);tGuardar=null;Almacen.guardar(db);marcaGuardado()}};
if(typeof addEventListener==='function'){addEventListener('pagehide',guardarYa);addEventListener('beforeunload',guardarYa)}
