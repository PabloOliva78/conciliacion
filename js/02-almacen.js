
const dbVacia=()=>({emp:[],sel:null,aj:{rep:'477',sop:'472',tol:0.01,mat:500}});
// Almacén local: IndexedDB con una ficha por empresa (sin el tope de 5 MB de localStorage). Sin IndexedDB (pruebas) usa localStorage.
const Almacen=(()=>{
 const hay=typeof indexedDB!=='undefined';let abierta=null,visto={},cola=Promise.resolve(),listo=!hay; // listo: no se guarda nada hasta haber cargado bien, para no pisar los datos con una lista vacía
 const abrir=()=>abierta??=new Promise((ok,ko)=>{const r=indexedDB.open('conc',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
 const tx=async(modo,fn)=>{const d=await abrir();return new Promise((ok,ko)=>{const t=d.transaction('kv',modo),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error)})};
 const viejo=()=>{try{return JSON.parse(localStorage.getItem('conc_db')||'null')}catch(e){return null}};
 async function guardarIDB(d){
  const ids=d.emp.map(e=>e.id),meta=JSON.stringify({sel:d.sel,aj:d.aj,ids}),cambios=[];
  for(const e of d.emp){const s=JSON.stringify(e);if(visto[e.id]!==s)cambios.push([e.id,e,s])}
  const borrar=Object.keys(visto).filter(k=>k!=='__meta'&&!ids.includes(k));
  if(!cambios.length&&!borrar.length&&visto.__meta===meta)return;
  await tx('readwrite',s=>{for(const[id,e]of cambios)s.put(e,'emp:'+id);for(const id of borrar)s.delete('emp:'+id);s.put(JSON.parse(meta),'meta')});
  cambios.forEach(([id,,s])=>visto[id]=s);borrar.forEach(id=>delete visto[id]);visto.__meta=meta}
 return{
  asincrono:hay,
  inicial:()=>hay?dbVacia():(viejo()||dbVacia()),
  async cargar(){const r=await this.cargar0();listo=true;return r},
  async cargar0(){
   const meta=await tx('readonly',s=>s.get('meta'));
   if(meta){const emp=[];for(const id of meta.ids){const e=await tx('readonly',s=>s.get('emp:'+id));if(e){emp.push(e);visto[id]=JSON.stringify(e)}}return{emp,sel:meta.sel,aj:meta.aj}}
   const d=viejo()||dbVacia();await guardarIDB(d);return d},
  guardar(d){if(hay&&!listo)return Promise.resolve();if(!hay){try{localStorage.setItem('conc_db',JSON.stringify(d))}catch(e){alert('No cabe en el almacenamiento del navegador. Exporte una copia y elimine datos.')}return Promise.resolve()}
   cola=cola.then(()=>guardarIDB(d)).catch(x=>{alert('No se pudo guardar en el almacén local: '+(x&&x.message||x)+'. Exporte una copia de seguridad.')});return cola}}})();
let db=Almacen.inicial();
let ui={mod:'Conciliación',tab:0,per:'',open:{}};
let tGuardar=null;
const save=()=>{if(!Almacen.asincrono)return void Almacen.guardar(db);clearTimeout(tGuardar);tGuardar=setTimeout(()=>{tGuardar=null;Almacen.guardar(db);if(typeof Copia!=='undefined')Copia.programar()},300)};
const guardarYa=()=>{if(tGuardar){clearTimeout(tGuardar);tGuardar=null;Almacen.guardar(db)}};
if(typeof addEventListener==='function'){addEventListener('pagehide',guardarYa);addEventListener('beforeunload',guardarYa)}
