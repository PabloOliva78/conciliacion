/* Barra de progreso común para cualquier carga de documentos (Excel, CSV, PDF, copias…).
   Sale arriba en el centro con el % y desaparece sola al terminar. Todo es local: no se envía nada a ningún sitio.
   · Progreso.con(texto, async paso => {…})  → paso(porcentaje, mensaje?) actualiza la barra; devuelve lo que devuelva la función.
   · Progreso.inicio(texto) → {paso, fin(ya?)} para cargas que no caben en una sola función (FileReader, bucles).
   · Progreso.leer(fichero, paso, desde, hasta) → ArrayBuffer leyendo con % real entre «desde» y «hasta».
   Si el trabajo no informa del avance, la barra sube sola hasta el 90 % para que se vea que sigue viva. */
const Progreso=(()=>{
 let el=null,activas=0,pc=0,txt='',tick=null,real=false;
 const hayDoc=typeof document!=='undefined';
 const dib=()=>{if(!hayDoc)return;if(!el){el=document.createElement('div');el.id='prog';el.setAttribute('role','progressbar');el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');document.body.appendChild(el)}
  const p=Math.round(pc);el.setAttribute('aria-valuenow',p);
  el.innerHTML='<div class="pt"><b>'+String(txt).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</b><span>'+p+' %</span></div><div class="pb"><i style="width:'+p+'%"></i></div>'};
 const quitar=()=>{if(el){el.remove();el=null}};
 function inicio(t){
  activas++;if(activas===1){pc=2;real=false}txt=t;dib();
  if(!tick&&typeof setInterval==='function')tick=setInterval(()=>{if(!real&&pc<90){pc+=(90-pc)*.06;dib()}},120);
  let cerrada=false;
  return{
   /* devuelve una promesa corta para que el navegador alcance a pintar antes de un trabajo pesado: await paso(45,'…') */
   paso(p,m){real=true;if(m)txt=m;pc=Math.max(pc,Math.min(99,p));dib();return hayDoc?new Promise(r=>setTimeout(r,20)):undefined},
   async fin(ya){if(cerrada)return;cerrada=true;if(!ya&&hayDoc){pc=100;dib();await new Promise(r=>setTimeout(r,350))}
    activas--;if(!activas){if(tick){clearInterval(tick);tick=null}quitar()}}}}
 async function con(t,fn){const g=inicio(t);try{return await fn(g.paso)}finally{await g.fin()}}
 function leer(f,paso,desde=0,hasta=50){
  if(typeof FileReader==='undefined')return f.arrayBuffer();
  return new Promise((ok,ko)=>{const r=new FileReader();
   r.onprogress=ev=>{if(ev.lengthComputable&&paso)paso(desde+(hasta-desde)*ev.loaded/ev.total)};
   r.onload=()=>ok(r.result);r.onerror=()=>ko(r.error||new Error('No se pudo leer el fichero'));r.readAsArrayBuffer(f)})}
 return{inicio,con,leer,activas:()=>activas}})();
