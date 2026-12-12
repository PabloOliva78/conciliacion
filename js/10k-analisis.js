/* ===== Análisis (copiado de ContaGestión): análisis de diferencias entre lo presentado y la contabilidad, y diferencias explicadas por línea con dossier ===== */
const AN_M=1;
/* modelos que se analizan: presentado en Presentados frente a lo que sale de los libros */
const AN_MODS=[['m303','Modelo 303','IVA: resultado de la autoliquidación'],['m111','Modelo 111','Retenciones del trabajo y profesionales'],['m115','Modelo 115','Retenciones de alquileres'],['m123','Modelo 123','Retenciones de capital mobiliario']];
/* causa probable de una diferencia: línea del libro del periodo cuyo importe coincide con la diferencia */
function anCausa(e,k,p,d){const L=(e.libro||[]).filter(r=>enPeriodo(r,p)&&(k==='m303'?true:CODES[r.codigo]?.g===GRUPO_RET[k])),ab=Math.abs(d);
 const m=L.find(r=>Math.abs(Math.abs(num(r.cuota))-ab)<=AN_M)||L.find(r=>Math.abs(Math.abs(num(r.base))-ab)<=AN_M);
 if(m)return 'La diferencia coincide con la factura '+(m.factura||'sin número')+' de '+(m.tercero||'')+' ('+fes(m.fecha)+'): revisa si se declaró en otro periodo o si falta/sobra en el libro.';
 return d>0?'Lo presentado supera a lo contabilizado: puede haber facturas sin contabilizar o importes declarados de más.':'Lo contabilizado supera a lo presentado: puede haber facturas contabilizadas sin declarar o declaradas en otro periodo.'}
/* presentado frente a libros por periodo, con detección de desfase (lo contabilizado en periodos sin declarar y declarado después) */
function anFilas(e,k,y){const ps=perList(e,y),V=ps.map(p=>modelAmount(e,k,p)),pr=V.map(v=>v.presentado),lb=V.map(v=>v.libro==null?0:ngR(v.libro)),abs={};
 ps.forEach((p,i)=>{if(pr[i]==null)return;const d=ngR(pr[i]-lb[i]);if(Math.abs(d)<=AN_M)return;let suma=0;const ids=[];
  for(let j=i-1;j>=0&&pr[j]==null;j--){if(!lb[j])continue;suma=ngR(suma+lb[j]);ids.unshift(j);if(Math.abs(d-suma)<=AN_M){abs[i]=ids.slice();ids.forEach(x=>{abs[x]=i});break}}});
 return ps.map((p,i)=>{const hayP=pr[i]!=null,P=hayP?pr[i]:0,d=ngR(P-lb[i]),ko=Math.abs(d)>AN_M,ab=abs[i];let an='',est='ok';
  if(ko&&!hayP){est=typeof ab==='number'?'wa':'ko';an=typeof ab==='number'?'No se declaró en su mes; se declaró en '+perName(ps[ab]).toLowerCase():'Contabilizado sin declarar: no hay nada presentado en Presentados'}
  else if(ko&&Array.isArray(ab)){est='wa';an='Incluye lo contabilizado en '+ab.map(x=>perName(ps[x]).toLowerCase()+' ('+fmt(lb[x])+')').join(' y ')+', que no se declaró en su mes. Desfase de periodo: el total cuadra'}
  else if(ko){est='ko';an=anCausa(e,k,p,d)}
  return{p,l:perName(p).replace(' '+y,''),pr:hayP?P:null,lb:lb[i],d:hayP||lb[i]?d:0,est,an,hay:hayP||!!lb[i]}})}
function vAnalisis(e){const y=presYear(e),R=AN_MODS.map(([k,n,desc])=>({k,n,desc,F:anFilas(e,k,y)}));
 const resumen=tablaRes([['Modelo','l'],['Descripción','l'],'Periodos con diferencia',['Estado','l']],R.map(x=>{const ko=x.F.filter(f=>f.est==='ko').length,wa=x.F.filter(f=>f.est==='wa').length,hay=x.F.some(f=>f.hay);
  return '<tr><td class="l">'+x.n+'</td><td class="l">'+x.desc+'</td><td>'+(ko+wa||'-')+'</td><td class="l">'+(!hay?'<span class="bd">Sin datos</span>':ko?'<span class="bd r">'+ko+' diferencia(s)</span>':wa?'<span class="bd">'+wa+' por desfase</span>':'<span class="bd g">Cuadra</span>')+'</td></tr>'}).join(''));
 const det=R.map(x=>{const hay=x.F.some(f=>f.hay),T={p:ngR(x.F.reduce((s,f)=>s+(f.pr||0),0)),l:ngR(x.F.reduce((s,f)=>s+f.lb,0))};T.d=ngR(T.p-T.l);
  return ngCaja(x.n+' · presentado frente a contabilizado, periodo a periodo · '+y,hay?tablaRes([['Periodo','l'],'Presentado','Libros / contabilidad','Diferencia',['Análisis del periodo','l']],x.F.map(f=>'<tr><td class="l">'+esc(f.l)+'</td><td>'+(f.pr==null?'—':fmt(f.pr))+'</td><td>'+fmt(f.lb)+'</td><td class="'+(f.est==='ko'?'rd':f.est==='wa'?'':'gn')+'" style="font-weight:700'+(f.est==='wa'?';color:#8a5a00;background:#fff3cd':'')+'">'+fmt(f.d)+'</td><td class="l">'+(f.an?esc(f.an):'<span class="bd g">Cuadra</span>')+'</td></tr>').join('')
   +'<tr class="tt"><td class="l">TOTAL '+y+'</td><td>'+fmt(T.p)+'</td><td>'+fmt(T.l)+'</td><td class="'+(Math.abs(T.d)>AN_M?'rd':'gn')+'" style="font-weight:700">'+fmt(T.d)+'</td><td></td></tr>'):'<div class="mut">Sin datos: no hay importes presentados ni libros de IVA de '+y+'.</div>')}).join('');
 return ngTop(e,'ANÁLISIS DE DIFERENCIAS','Lo presentado frente a la contabilidad, con la causa probable')
  +ngNota('Para cada modelo, lo presentado (pestaña Presentados) frente a lo que sale de los libros de IVA, periodo a periodo. En ámbar, el desfase: lo contabilizado en un periodo sin declarar que aparece declarado en uno posterior (el total cuadra). Margen de ±1 €. Pulsa 💬 en una línea para explicarla.')
  +ngCaja('Resumen por modelo · '+y,resumen)+det+'</div>'}

/* ----- diferencias explicadas: notas por línea (e.explic) y dossier ----- */
const exClave=()=>ui.mod+':'+ui.tab;
const exLimpio=s=>String(s??'').replace(/\s+/g,' ').trim();
const exNotas=e=>(e&&e.explic)||{};
const EX_MODS=()=>['Conciliaciones fiscales','Conciliaciones contables','Análisis'];
const exEs=()=>EX_MODS().includes(ui.mod)&&!(ui.mod==='Análisis'&&ui.tab===1);
let exReloj=null,exMarcando=false;
function exMarcar(){const e=E();if(!e||!exEs())return;exMarcando=true;try{const N=exNotas(e),raiz=document.getElementById('mn');if(!raiz)return;
 raiz.querySelectorAll('table').forEach(t=>{if(t.closest('.exp-pop'))return;const cab=exLimpio(t.querySelector('thead th')&&t.querySelector('thead th').textContent).slice(0,24),
  filas=[...t.querySelectorAll('tbody tr')].map(tr=>({tr,tds:tr.querySelectorAll(':scope > td'),marca:tr.querySelector('.exp-b')})),txt=(f,i)=>exLimpio(f.tds[i]&&f.tds[i].textContent).slice(0,40),
  base=f=>[exClave(),ui.eje||'',ui.per||'',cab,txt(f,0),txt(f,1)].join('|'),cuenta=new Map(),ocup=new Set(filas.filter(f=>f.marca).map(f=>f.marca.dataset.exp));
  filas.forEach(f=>{if(!f.marca&&f.tds.length>=2){const k=base(f);cuenta.set(k,(cuenta.get(k)||0)+1)}});
  filas.forEach(f=>{const{tr,tds}=f;if(tds.length<2||f.marca)return;if(!txt(f,0)&&!txt(f,1))return;if(tr.classList.contains('tt'))return;
   const b0=base(f),rep=(cuenta.get(b0)||0)>1||ocup.has(b0),key=rep?[b0,...[2,3,4,5,6,7].map(i=>txt(f,i))].join('|'):b0,n=N[key],b=document.createElement('button');
   b.className='exp-b'+(n?' on '+(n.e==='x'?'ok':'pend'):'');b.type='button';b.dataset.exp=key;b.dataset.lbl=(rep?[0,1,2,3,4]:[0,1]).map(i=>txt(f,i)).filter(Boolean).join(' · ');b.title=n?(n.e==='x'?'Explicada: ':'Pendiente: ')+n.t:'Explicar esta línea';b.textContent='💬';tds[0].append(b);
   if(n){const s=document.createElement('span');s.className='exp-n '+(n.e==='x'?'ok':'pend');s.textContent=(n.e==='x'?'✓ ':'⏳ ')+n.t;tds[0].append(s)}})})}finally{exMarcando=false}}
if(typeof MutationObserver!=='undefined'&&typeof document!=='undefined'&&document.getElementById){const o=document.body;if(o)new MutationObserver(ms=>{if(exMarcando||ms.every(m=>[...m.addedNodes,...m.removedNodes].every(n=>n.classList&&(n.classList.contains('exp-b')||n.classList.contains('exp-n')))))return;clearTimeout(exReloj);exReloj=setTimeout(exMarcar,60)}).observe(o,{childList:true,subtree:true})}
const exCerrar=()=>{const p=document.querySelector('.exp-pop');if(p)p.remove()};
function exAbrir(btn){exCerrar();const e=E(),key=btn.dataset.exp,n=exNotas(e)[key]||{},p=document.createElement('div');p.className='exp-pop';
 p.innerHTML='<b>Explicar esta línea</b><small>'+esc(btn.dataset.lbl||'')+'</small><textarea rows="4" placeholder="Por qué hay diferencia (p. ej. factura de diciembre contabilizada en enero)">'+esc(n.t||'')+'</textarea><label>Estado <select><option value="p"'+(n.e!=='x'?' selected':'')+'>Pendiente</option><option value="x"'+(n.e==='x'?' selected':'')+'>Explicada</option></select></label><div class="exp-bt"><button data-expok="1">Guardar</button>'+(n.t?'<button data-expdel="1">Quitar</button>':'')+'<button data-expno="1">Cerrar</button></div><small class="exp-err"></small>';
 document.body.append(p);const r=btn.getBoundingClientRect();p.style.left=Math.max(8,Math.min(window.innerWidth-p.offsetWidth-8,r.left))+'px';p.style.top=Math.max(8,Math.min(window.innerHeight-p.offsetHeight-8,r.bottom+4))+'px';p.dataset.key=key;p.dataset.lbl=btn.dataset.lbl||'';p.querySelector('textarea').focus()}
document.addEventListener('click',ev=>{const t=ev.target,b=t.closest&&t.closest('.exp-b');
 if(b){ev.preventDefault();ev.stopPropagation();exAbrir(b);return}
 const pop=t.closest&&t.closest('.exp-pop');
 if(pop){ev.stopPropagation();if(t.closest('[data-expno]'))return exCerrar();const e=E(),key=pop.dataset.key;
  if(t.closest('[data-expdel]')||t.closest('[data-expok]')){const borrar=!!t.closest('[data-expdel]'),tx=exLimpio(pop.querySelector('textarea').value);
   if(!borrar&&!tx){pop.querySelector('.exp-err').textContent='Escribe la explicación (o pulsa Quitar).';return}
   e.explic=e.explic||{};if(borrar)delete e.explic[key];else{const[tab,ej,per]=key.split('|');e.explic[key]={t:tx,e:pop.querySelector('select').value==='x'?'x':'p',f:new Date().toISOString().slice(0,10),tab,ej,per,r:pop.dataset.lbl}}
   save();exCerrar();render()}return}
 if(!(t.closest&&t.closest('.exp-b')))exCerrar();
 const del=t.closest&&t.closest('[data-explist-del]');if(del){ev.stopPropagation();const e=E();if(!e||!confirm('¿Quitar esta explicación?'))return;delete(e.explic||{})[del.dataset.explistDel];save();render();return}
 if(t.closest&&t.closest('[data-dossier]')){ev.stopPropagation();exDossier()}},true);
const exNomTab=k=>{const[m,t]=String(k).split('|')[0].split(':'),M=NUEVOS[m];return M?m+' · '+(M.t[+t]||''):k};
function vExplic(e){const L=Object.entries(exNotas(e)).map(([k,v])=>({k,...v})).sort((a,b)=>String(a.tab).localeCompare(String(b.tab))||String(a.ej).localeCompare(String(b.ej))||String(a.r).localeCompare(String(b.r))),pend=L.filter(x=>x.e!=='x').length;
 return ngTop(e,'DIFERENCIAS EXPLICADAS','Notas por línea y dossier para imprimir')
  +'<div class="row" style="margin:0 18px 8px;gap:8px;align-items:center"><span class="bd g">'+(L.length-pend)+' explicadas</span><span class="bd">'+pend+' pendientes</span><button data-dossier="1" title="Abre un documento con todas las conciliaciones de la empresa y sus explicaciones. Elige «Guardar como PDF» al imprimir">Dossier de todas las conciliaciones</button></div>'
  +ngCaja('Explicaciones de '+e.nombre,L.length?tablaRes([['Conciliación','l'],['Ejercicio','l'],['Periodo','l'],['Línea','l'],['Explicación','l'],['Estado','l'],['Fecha','l'],''],L.map(x=>'<tr><td class="l">'+esc(exNomTab(x.k))+'</td><td class="l">'+esc(x.ej)+'</td><td class="l">'+esc(x.per||'Anual')+'</td><td class="l">'+esc(x.r)+'</td><td class="l">'+esc(x.t)+'</td><td class="l"><span class="bd '+(x.e==='x'?'g':'')+'">'+(x.e==='x'?'Explicada':'Pendiente')+'</span></td><td class="l">'+esc(x.f||'')+'</td><td><button data-explist-del="'+esc(x.k)+'">Quitar</button></td></tr>').join('')):'<div class="mut">Aún no hay explicaciones. En cualquier conciliación, pulsa 💬 en una línea para explicar su diferencia.</div>')
  +ngNota('Cada explicación está ligada a una línea concreta de una conciliación, ejercicio y periodo. Si cambian los datos y la línea cambia de texto, deja de aparecer en su sitio pero sigue en esta lista. Las notas se guardan en este equipo, dentro de la empresa.')+'</div>'}
/* dossier: todas las conciliaciones de la empresa en un documento apaisado (sin servicios externos) */
function exDossier(){const e=E();if(!e)return alert('Elige una empresa.');const w=window.open('','_blank');if(!w)return alert('Permite las ventanas emergentes para ver el dossier.');
 const guardar=[ui.mod,ui.tab],css=[...document.querySelectorAll('style')].map(s=>s.outerHTML).join(''),N=exNotas(e),secs=[];
 try{for(const m of EX_MODS()){const M=NUEVOS[m];if(!M)continue;M.t.forEach((nom,i)=>{if(m==='Análisis'&&i===1)return;ui.mod=m;ui.tab=i;let h='';try{h=M.v(e,i)}catch(x){h='<p>No se pudo generar esta pestaña: '+esc(x.message)+'</p>'}
   const L=Object.values(N).filter(n=>String(n.tab).startsWith(m+':'+i+'|')||n.tab===m+':'+i);secs.push({m,nom,h,L})})}}finally{ui.mod=guardar[0];ui.tab=guardar[1]}
 const resumen=secs.map(s=>'<tr><td>'+esc(s.m)+' · '+esc(s.nom)+'</td><td>'+s.L.filter(n=>n.e==='x').length+'</td><td>'+s.L.filter(n=>n.e!=='x').length+'</td></tr>').join('');
 const cuerpo=secs.map(s=>'<section class="dos-sec"><h2>'+esc(s.m)+' · '+esc(s.nom)+'</h2>'+s.h+(s.L.length?'<h4>Explicaciones de las diferencias</h4><table class="res"><thead><tr><th>Ejercicio</th><th>Periodo</th><th>Línea</th><th>Explicación</th><th>Estado</th></tr></thead><tbody>'+s.L.map(n=>'<tr><td>'+esc(n.ej)+'</td><td>'+esc(n.per||'Anual')+'</td><td>'+esc(n.r)+'</td><td>'+esc(n.t)+'</td><td>'+(n.e==='x'?'Explicada':'Pendiente')+'</td></tr>').join('')+'</tbody></table>':'')+'</section>').join('');
 w.document.open();w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Dossier de conciliaciones · '+esc(e.nombre)+'</title>'+css+'<style>@page{size:A4 landscape;margin:8mm}body{background:#fff;margin:0;padding:12px;zoom:.68;color:#000;display:block}.dos-sec{page-break-before:always;margin-bottom:18px}.exp-b{display:none}.mar{margin:0}.barra{position:sticky;top:0;background:#fff;padding:6px 0}@media print{.barra{display:none}}</style></head><body><div class="barra"><button onclick="print()">Imprimir / guardar PDF (apaisado)</button></div><section><h1>Dossier de conciliaciones fiscal–contables</h1><p><b>'+esc(e.nombre)+'</b> · Ejercicio '+esc(ui.eje||presYear(e))+' · generado el '+new Date().toLocaleDateString('es-ES')+'</p><table class="res"><thead><tr><th>Conciliación</th><th>Explicadas</th><th>Pendientes</th></tr></thead><tbody>'+resumen+'</tbody></table></section>'+cuerpo+'</body></html>');w.document.close()}

nuevoMod('Análisis',['Análisis de diferencias','Diferencias explicadas'],(e,t)=>t===0?vAnalisis(e):vExplic(e));
