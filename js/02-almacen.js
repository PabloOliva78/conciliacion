
const dbVacia=()=>({emp:[],sel:null,aj:{rep:'477',sop:'472',tol:0.01,mat:500}});
// Almacén local: IndexedDB con una ficha por empresa (sin el tope de 5 MB de localStorage). Sin IndexedDB (pruebas) usa localStorage.
const Almacen=(()=>{
 const hay=typeof indexedDB!=='undefined';const mem=new Map();let abierta=null,visto={},cola=Promise.resolve(),listo=!hay; // listo: no se guarda nada hasta haber cargado bien, para no pisar los datos con una lista vacía
 const abrir=()=>abierta??=new Promise((ok,ko)=>{const r=indexedDB.open('conc',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
 const tx=async(modo,fn)=>{const d=await abrir();return new Promise((ok,ko)=>{const t=d.transaction('kv',modo),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error)})};
 const viejo=()=>{try{return JSON.parse(localStorage.getItem('conc_db')||'null')}catch(e){return null}};
 /* Cada empresa se guarda en varias filas: la ficha base ('emp:ID') y un bloque por cada dato grande ('emp:ID:mayor', 'libro', 'sii', 'siiL').
    Así, al editar un asiento solo se cifra y escribe el bloque del mayor y no los 100 MB de la empresa. Todo se escribe en UNA transacción: o entra entero o no entra nada.
    Las fichas antiguas (enteras, sin bloques) se leen igual y se pasan al formato nuevo en el primer guardado completo. */
 const PARTES=['mayor','libro','sii','siiL'],nuevoFmt=new Set();
 const partir=e=>{const base={},partes={};for(const k of Object.keys(e)){if(PARTES.includes(k)&&e[k]!==undefined)partes[k]=e[k];else base[k]=e[k]}base.__partes=Object.keys(partes);return{base,partes}};
 /* de lo ya guardado solo se recuerda una huella (largo + dos sumas), no el texto entero: con muchos asientos eran cientos de MB de memoria repetidos */
 const huella=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return s.length+':'+(a>>>0)+':'+(b>>>0)};
 async function guardarIDB(d,hint){
  const ids=d.emp.map(e=>e.id),meta=JSON.stringify({sel:d.sel,aj:d.aj,ids}),cambios=[],borrarK=[],vistoNuevo=[];
  for(const e of d.emp){
   const h=hint&&nuevoFmt.has(e.id)?hint:null;if(hint&&h&&e.id!==d.sel)continue; // con aviso de qué se tocó, solo se mira la empresa abierta y esos bloques
   const{base,partes}=partir(e);
   if(!h||h.has('base')){const s=JSON.stringify(base),q=huella(s);if(visto[e.id+'|b']!==q)cambios.push(['emp:'+e.id,base,s,e.id+'|b',q])}
   for(const k of base.__partes){if(h&&!h.has(k))continue;const s=JSON.stringify(partes[k]),q=huella(s);if(visto[e.id+'|'+k]!==q)cambios.push(['emp:'+e.id+':'+k,partes[k],s,e.id+'|'+k,q])}
   if(!h)for(const k of PARTES)if(!base.__partes.includes(k)&&visto[e.id+'|'+k]!==undefined){borrarK.push('emp:'+e.id+':'+k);vistoNuevo.push([e.id+'|'+k,undefined])}
  }
  const idsVistos=[...new Set(Object.keys(visto).filter(k=>k!=='__meta').map(k=>k.split('|')[0]))],borrar=idsVistos.filter(k=>!ids.includes(k));
  if(!cambios.length&&!borrar.length&&!borrarK.length&&visto.__meta===meta)return;
  const enc=typeof Seg!=='undefined'&&Seg.cifrando(),filas=[];for(const[clave,v,s]of cambios)filas.push([clave,enc?await Seg.cifrar(s):v]);const metaV=enc?await Seg.cifrar(meta):JSON.parse(meta); // con usuarios, lo que se escribe va cifrado
  await tx('readwrite',s=>{for(const[clave,v]of filas)s.put(v,clave);for(const id of borrar){s.delete('emp:'+id);for(const k of PARTES)s.delete('emp:'+id+':'+k)}for(const c of borrarK)s.delete(c);s.put(metaV,'meta')});
  cambios.forEach(([clave,,,vk,q])=>{visto[vk]=q;nuevoFmt.add(vk.split('|')[0])});
  borrar.forEach(id=>{for(const k of Object.keys(visto))if(k!=='__meta'&&k.split('|')[0]===id)delete visto[k];nuevoFmt.delete(id)});
  vistoNuevo.forEach(([k])=>delete visto[k]);visto.__meta=meta} return{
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
   if(meta){const emp=[];for(const id of meta.ids){const e=await rd('emp:'+id);if(!e)continue;
    if(Array.isArray(e.__partes)){const lista=e.__partes;delete e.__partes;for(const k of lista){const v=await rd('emp:'+id+':'+k);if(v===undefined||v===null)throw new Error('falta el bloque «'+k+'» de la empresa '+id+'; no se carga para no perder datos');e[k]=v}
     const{base,partes}=partir(e);visto[id+'|b']=huella(JSON.stringify(base));for(const k of base.__partes)visto[id+'|'+k]=huella(JSON.stringify(partes[k]));nuevoFmt.add(id)}
    emp.push(e)}return{emp,sel:meta.sel,aj:meta.aj}}
   const d=viejo()||dbVacia();await guardarIDB(d);return d},
  guardar(d,hint){if(hay&&!listo)return Promise.resolve();if(typeof Seg!=='undefined'&&(Seg.soloLectura()||(Seg.activo()&&!Seg.sesion())))return Promise.resolve();if(!hay){try{localStorage.setItem('conc_db',JSON.stringify(d))}catch(e){alert('No cabe en el almacenamiento del navegador. Exporte una copia y elimine datos.')}return Promise.resolve()}
   cola=cola.then(()=>guardarIDB(d,hint)).catch(x=>{HINT_TODO=true;alert('No se pudo guardar en el almacén local: '+(x&&x.message||x)+'.\n\nCierre la app, ábrala de nuevo y compruebe el último cambio.')});return cola}}})(); // si falla, el siguiente guardado vuelve a mirar todo
let db=Almacen.inicial();
let ui={mod:'Conciliación',tab:0,per:'',open:{}};
let tGuardar=null,ULT_GUARDADO=0;const marcaGuardado=()=>{ULT_GUARDADO=Date.now();if(typeof document!=='undefined'&&document.getElementById){const h=document.getElementById('segHora');if(h)h.textContent=horaGuardado()}};const horaGuardado=()=>ULT_GUARDADO?'Guardado a las '+new Date(ULT_GUARDADO).toLocaleTimeString('es-ES'):'Guardado automático'
let VER_DATOS=0;
/* con muchos asientos o líneas, guardar cifra y escribe toda la empresa (segundos con la pantalla parada): se espera a que dejes de editar */
const demoraGuardar=()=>{try{const e=db.emp.find(x=>x.id===db.sel);return e&&((e.mayor?e.mayor.length:0)+(e.libro?e.libro.length:0))>20000?3000:300}catch(x){return 300}};
let HINT_TODO=false;const HINT_SET=new Set();const tomaAviso=()=>{const h=HINT_TODO||!HINT_SET.size?null:new Set(HINT_SET);HINT_TODO=false;HINT_SET.clear();return h};
/* save('mayor'): avisa de que solo ha cambiado ese bloque (mayor, libro, sii, siiL); save() sin nada = puede haber cambiado cualquier cosa */
const save=parte=>{if(typeof Seg!=='undefined'&&Seg.soloLectura()){Seg.avisoLectura();return}VER_DATOS++;if(parte===undefined)HINT_TODO=true;else HINT_SET.add(parte);if(!Almacen.asincrono){tomaAviso();Almacen.guardar(db);marcaGuardado();return}clearTimeout(tGuardar);const alTerminar=()=>{if(demoraGuardar()>1000&&ocupado(2500)){tGuardar=setTimeout(alTerminar,1000);return}tGuardar=null;Almacen.guardar(db,tomaAviso());marcaGuardado();if(typeof Copia!=='undefined')Copia.programar()};tGuardar=setTimeout(alTerminar,demoraGuardar())};
/* última vez que se tocó el teclado o el ratón: con muchos datos no se guarda ni se copia mientras se está trabajando */
let ULT_ACT=0;const ocupado=ms=>Date.now()-ULT_ACT<ms;
if(typeof document!=='undefined'&&document.addEventListener)for(const ev of['keydown','pointerdown','wheel','input'])document.addEventListener(ev,()=>{ULT_ACT=Date.now()},{capture:true,passive:true});
const guardarYa=()=>{if(tGuardar){clearTimeout(tGuardar);tGuardar=null;Almacen.guardar(db,tomaAviso());marcaGuardado()}};
if(typeof addEventListener==='function'){addEventListener('pagehide',guardarYa);addEventListener('beforeunload',guardarYa)}
