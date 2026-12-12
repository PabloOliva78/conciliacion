/* ===== Códigos D365 dentro de Empresas: lista editable de los códigos de impuesto (libro, tipo y grupo). Los cambios se guardan en db.codes y se aplican a todos los cálculos ===== */
const CODES_BASE=JSON.parse(JSON.stringify(CODES));let _codV='';
/* mezcla los valores originales con lo editado por el usuario (db.codes: código → datos, o null si se quitó) */
function aplicarCodigos(){const o=(typeof db!=='undefined'&&db&&db.codes)||{},k=JSON.stringify(o);if(k===_codV)return;_codV=k;
 Object.keys(CODES).forEach(c=>delete CODES[c]);Object.entries(CODES_BASE).forEach(([c,v])=>{CODES[c]={...v}});
 Object.entries(o).forEach(([c,v])=>{if(v===null)delete CODES[c];else CODES[c]={...v}});
 Object.values(CODES).forEach(v=>{if(!TIPOS_IMP.includes(v.ti))v.ti=tiDef(v)})}
/* tipo de impuesto: por defecto sale del grupo y del libro; el usuario puede cambiarlo en cada código */
const TIPOS_IMP=['repercutido','soportado','autorepercutido','retención','no sujeto'];
const tiDef=v=>/^Retenciones/.test(v.g)?'retención':/^Autorrepercutido/i.test(v.g)?'autorepercutido':/no sujeto/i.test(v.g)?'no sujeto':v.l==='R'?'repercutido':'soportado';
const codIn='border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px;font:inherit';
/* COMPROBACIÓN (no calcula nada): contrasta cada línea cargada con el «Tipo de impuesto» de su código */
function compCodigos(e){const S={},desc=[];
 for(const r of(e&&e.libro)||[]){const k=r.codigo||'(vacío)',c=CODES[r.codigo],s=S[k]??={n:0,mal:0,motivos:{}},lado=r.orig||r.libro;s.n++;let m='';
  if(!c)m='el código no está en la lista';
  else if(c.ti==='repercutido'&&lado==='S')m='es repercutido y viene en el libro de soportados';
  else if(c.ti==='soportado'&&lado==='R')m='es soportado y viene en el libro de repercutidos';
  else if(c.ti==='retención'&&num(r.cuota)>0)m='es retención y la cuota sale positiva';
  if(m){s.mal++;(s.motivos[m]??={n:0,ej:[]}).n++;const x=s.motivos[m];if(x.ej.length<3)x.ej.push((r.fecha||'')+' · '+(r.factura||'sin factura')+(r.asiento?' · asiento '+r.asiento:''))}}
 return S}
function vCodigos(e){aplicarCodigos();const CMP=compCodigos(e),totMal=Object.values(CMP).reduce((a,s)=>a+s.mal,0),totN=Object.values(CMP).reduce((a,s)=>a+s.n,0);const ed=db.codes||{},ent=Object.entries(CODES).sort((a,b)=>a[0].localeCompare(b[0])),grupos=[...new Set(Object.values(CODES).map(v=>v.g))].sort();
 const q=String(ui.codQ||'').toLowerCase(),nMod=Object.keys(ed).length;
 const desconocidos=Object.entries(CMP).filter(([k])=>!CODES[k]).sort((x,y)=>y[1].n-x[1].n);
 const cuerpo=ent.map(([c,v])=>{const mod=ed[c]!==undefined&&ed[c]!==null,nuevo=mod&&!CODES_BASE[c];
  const cs=CMP[c],cel=!e?'<span class="mut">—</span>':!cs?'<span class="mut">sin líneas</span>':cs.mal?'<span title="'+esc(Object.entries(cs.motivos).map(([m,x])=>x.n+' línea(s): '+m+' (ej.: '+x.ej.join('; ')+')').join('\n'))+'" style="color:#d93025"><b>⚠ '+cs.mal+'</b> de '+cs.n+' · '+esc(Object.keys(cs.motivos)[0])+'</span>':'<span style="color:#188038">✔ '+cs.n+' línea(s)</span>';
  const bus=(c+' '+v.g+' '+(v.l==='R'?'repercutido':'soportado')+' '+v.ti).toLowerCase();
  return'<tr data-cq="'+esc(bus)+'"'+(q&&!bus.includes(q)?' style="display:none"':'')+'><td class="l"><input data-cod="'+esc(c)+'|c" value="'+esc(c)+'" size="16" style="'+codIn+';font-weight:bold">'+(nuevo?' <small class="mut">nuevo</small>':mod?' <small class="mut">modificado</small>':'')+'</td>'
   +'<td class="l"><select data-cod="'+esc(c)+'|l" style="'+codIn+'"><option value="R"'+(v.l==='R'?' selected':'')+'>Repercutido</option><option value="S"'+(v.l==='S'?' selected':'')+'>Soportado</option></select></td>'
   +'<td class="l"><select data-cod="'+esc(c)+'|ti" style="'+codIn+'">'+TIPOS_IMP.map(x=>'<option value="'+x+'"'+(v.ti===x?' selected':'')+'>'+x[0].toUpperCase()+x.slice(1)+'</option>').join('')+'</select></td>'
   +'<td><input data-cod="'+esc(c)+'|t" value="'+esc(String(+(v.t*100).toFixed(4)).replace('.',','))+'" size="6" style="'+codIn+';text-align:right"> %</td>'
   +'<td class="l"><input data-cod="'+esc(c)+'|g" value="'+esc(v.g)+'" list="codGr" size="26" style="'+codIn+'"></td>'
   +'<td class="l">'+cel+'</td>'
   +'<td>'+(mod&&!nuevo?'<button data-codact="rest" data-c="'+esc(c)+'">Restaurar</button> ':'')+'<button data-codact="del" data-c="'+esc(c)+'">Quitar</button></td></tr>'}).join('');
 const nuevaF='<tr><td class="l"><input id="codNew" placeholder="Código nuevo" size="14" style="'+codIn+'"></td><td class="l"><select id="codNewL" style="'+codIn+'"><option value="R">Repercutido</option><option value="S">Soportado</option></select></td><td class="l"><select id="codNewI" style="'+codIn+'"><option value="">Automático</option>'+TIPOS_IMP.map(x=>'<option value="'+x+'">'+x[0].toUpperCase()+x.slice(1)+'</option>').join('')+'</select></td><td><input id="codNewT" placeholder="0" size="6" style="'+codIn+';text-align:right"> %</td><td class="l"><input id="codNewG" list="codGr" placeholder="Grupo" size="26" style="'+codIn+'"></td><td></td><td><button data-codact="add">+ Añadir código</button></td></tr>';
 return'<div class="mar"><div class="mtop"><b>CÓDIGOS D365</b><span>Códigos de impuesto de los libros de IVA · se pueden editar</span><span class="mtag">'+ent.length+' códigos'+(nMod?' · '+nMod+' cambio(s)':'')+'</span></div>'
  +'<div class="mut" style="margin:0 18px 8px">Cada código dice a qué libro pertenece, qué tipo de IVA lleva y en qué grupo entra en los modelos (por ejemplo «Retenciones modelo 111»). Lo que cambies aquí se aplica en seguida a todos los cálculos y se guarda con tus datos y en las copias de seguridad. Quitar un código hace que sus líneas dejen de contar en los modelos hasta que lo vuelvas a añadir.</div>'
  +'<div class="mut" style="margin:0 18px 8px"><b>El «Tipo de impuesto» no se usa para calcular: solo sirve de comprobación.</b> Se contrasta con el libro en el que viene cada línea cargada (un código repercutido no debería venir en soportados, ni al revés; una retención no debería tener cuota positiva) y los avisos salen en la última columna.</div>'
  +(e?'<div class="note" style="margin:0 18px 8px;'+(totMal?'border-color:#d93025;background:#fdecea':'border-color:#188038;background:#e4f5ec')+'">'+(totN?(totMal?'<b>⚠ '+totMal+' línea(s) de '+totN+' no cuadran con el tipo de impuesto de su código.</b> Pasa el ratón por el aviso de cada fila para ver ejemplos.':'<b>✔ Las '+totN+' líneas cargadas cuadran con el tipo de impuesto de su código.</b>'):'Esta empresa no tiene líneas de libros cargadas para comprobar.')+(desconocidos.length?'<div style="margin-top:4px"><b>Códigos de las líneas que no están en la lista:</b> '+desconocidos.map(([k,s])=>esc(k)+' ('+s.n+')').join(', ')+'. Añádelos abajo para que queden comprobados.</div>':'')+'</div>':'')
  +'<div style="margin:0 18px 8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label>Buscar <input id="codQ" value="'+esc(ui.codQ||'')+'" size="24" placeholder="código, grupo o libro" style="'+codIn+'"></label>'+(nMod?'<button data-codact="todo">Restaurar todos los valores originales</button>':'')+'</div>'
  +'<datalist id="codGr">'+grupos.map(g=>'<option value="'+esc(g)+'"></option>').join('')+'</datalist>'
  +'<div class="mc pt" style="margin:0 14px 12px"><div style="padding:4px 10px;overflow:auto">'+tablaRes([['Código','l'],['Libro','l'],['Tipo de impuesto','l'],'Tipo %','Grupo',['Comprobación con los libros','l'],'' ],cuerpo+nuevaF)+'</div></div></div>'}
Acc.on('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.cod)return;const[c,campo]=t.dataset.cod.split('|');if(!CODES[c])return;
 let v=t.value;if(campo==='ti'&&!TIPOS_IMP.includes(v))return;if(campo==='t'){v=(num(v)||0)/100}else if(campo==='g'){v=v.trim();if(!v){render();return}}
 if(campo==='c'){const n=String(v).trim().toUpperCase();if(!n||n===c){render();return}if(CODES[n]){alert('Ya existe el código '+n+'.');render();return}
  const nv={...(db.codes&&db.codes[c]||CODES_BASE[c]||{})};(db.codes??={})[n]=nv;if(CODES_BASE[c])db.codes[c]=null;else delete db.codes[c];save();render();return}
 (db.codes??={})[c]={...(db.codes[c]||CODES_BASE[c]||CODES[c]),[campo]:v};save();render()});
Acc.on('input',ev=>{const t=ev.target;if(!t||t.id!=='codQ')return;ui.codQ=t.value;const q=t.value.toLowerCase();document.querySelectorAll('tr[data-cq]').forEach(tr=>{tr.style.display=!q||tr.dataset.cq.includes(q)?'':'none'})});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-codact]');if(!b)return;const a=b.dataset.codact,c=b.dataset.c;
 if(a==='del'){if(!confirm('¿Quitar el código '+c+'? Sus líneas dejarán de contar en los modelos.'))return;(db.codes??={})[c]=null;if(!CODES_BASE[c])delete db.codes[c];save();render();return}
 if(a==='rest'){if(db.codes)delete db.codes[c];save();render();return}
 if(a==='todo'){if(!confirm('¿Volver a los códigos originales? Se pierden todos los cambios.'))return;db.codes={};save();render();return}
 if(a==='add'){const n=String(document.getElementById('codNew').value||'').trim().toUpperCase(),g=String(document.getElementById('codNewG').value||'').trim();
  if(!n||!g){alert('Escribe el código y el grupo.');return}aplicarCodigos();if(CODES[n]){alert('Ese código ya existe: edítalo en la lista.');return}
  const nv={l:document.getElementById('codNewL').value,t:(num(document.getElementById('codNewT').value)||0)/100,g},ti=document.getElementById('codNewI').value;if(ti)nv.ti=ti;
  (db.codes??={})[n]=nv;save();render()}});
MODS.Empresas.t.push('Códigos D365');
