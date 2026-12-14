/* ===== Modelos 390 (resumen anual del IVA) y 347 (operaciones con terceros), copiados de ContaGestión ===== */
/* 390: lo que hay en el libro de IVA, por código de impuesto y por mes o trimestre, con los grupos y totales de ContaGestión,
   y la liquidación con las casillas del 303 de cada periodo. 347: terceros que superan 3.005,06 € en el año, por trimestre. */
const CAT390=[
 {sec:'IVA DEVENGADO'},
 {grp:'NACIONAL · Régimen General',codes:[['R.NC.NR',21],['R.NC.RD',10],['R.NC.RDN',5],['R.NC.SR',4],['R.NC.SRN',2]]},
 {grp:'NACIONAL · Recargo de Equivalencia',codes:[['R.RC.NR',5.2],['R.RC.RD',1.4],['R.RC.SR',0.5]]},
 {sub:'TOTAL VENTAS SUJETAS Y NO EXENTAS',id:'VSNE'},
 {grp:'NACIONAL EXENTO · Artículo 20 LIVA',codes:[['R.NC.EX',0]]},
 {grp:'EXPORTACIONES · Artículo 21 LIVA',codes:[['R.EX',0]]},
 {grp:'ENTREGAS INTRACOM. · Artículo 25 LIVA',codes:[['R.UE',0]]},
 {grp:'ISP · Artículo 84. Uno. 2º',codes:[['R.ISP',0]]},
 {sub:'TOTAL VENTAS SUJETAS Y EXENTAS',id:'VSE'},
 {grp:'NO SUJETAS · Artículos 7º - 14º',codes:[['R.NAC.NS',0]]},
 {grp:'NO SUJETAS · N.S.R.L.',codes:[['R.UE.S',0]]},
 {sub:'TOTAL VENTAS NO SUJETAS',id:'VNS'},
 {grp:'AUTOREPERCUTIDO · Intracomunitarias Bienes',codes:[['R.UE.NR',21],['R.UE.RD',10],['R.UE.SR',4]]},
 {grp:'AUTOREPERCUTIDO · Intracomunitarias Servicios',codes:[['R.UE.NR.SR',21],['R.UE.RD.SR',10],['R.UE.SR.SR',4]]},
 {grp:'AUTOREPERCUTIDO · Inversión Sujeto Pasivo',codes:[['S.NC.ISP.A',21],['R.ISP.NR',21],['R.ISP.RD',10]]},
 {sub:'TOTAL IVA AUTOREPERCUTIDO - CARGO REVERTIDO',id:'AUTO'},
 {otros:'rep'},
 {verde:'TOTAL IVA DEVENGADO',id:'DEV',de:['VSNE','AUTO','OTROS_rep']},
 {sec:'IVA SOPORTADO'},
 {grp:'NACIONAL · Régimen General',codes:[['S.NC.NR',21],['S.NC.RD',10],['S.NC.RDN',5],['S.NC.SR',4],['S.NC.SRN',2]]},
 {grp:'NACIONAL · Inversión Sujeto Pasivo',codes:[['S.NC.ISP',21],['S.ISP.NR',21],['S.ISP.RD',10]]},
 {grp:'NACIONAL · Bienes Inversión',codes:[['IN.NR',21],['IN.RD',10],['IN.SR',4]]},
 {sub:'TOTAL COMPRAS SUJETAS Y NO EXENTAS',id:'CSNE'},
 {grp:'ADQUISICIONES INTRACOMUNITARIAS · Bienes',codes:[['S.UE.NR',21],['S.UE.RD',10],['S.UE.SR',4]]},
 {grp:'ADQUISICIONES INTRACOMUNITARIAS · Servicios',codes:[['S.UE.NR.SR',21],['S.UE.RD.SR',10],['S.UE.SR.SR',4]]},
 {grp:'NACIONAL EXENTO · Artículo 20 LIVA',codes:[['S.NC.EX',0]]},
 {grp:'IMPORTACIONES · Artículo 21 LIVA',codes:[['S.EX.NR',0],['S.EX.RD',0],['S.EX.SR',0]]},
 {sub:'TOTAL COMPRAS SUJETAS Y EXENTAS',id:'CSE'},
 {grp:'NO SUJETO · N.S.R.L.',codes:[['S.NAC.NS',0]]},
 {sub:'TOTAL COMPRAS NO SUJETAS',id:'CNS'},
 {grp:'IVA DIFERIDO · H1',codes:[['DUA',21],['DUARED',10]]},
 {grp:'IVA DIFERIDO · Complementarias H1',codes:[['DUALCNR',21],['DUALCRED',10]]},
 {sub:'TOTAL IVA DIFERIDO DUAS - H1',id:'DUA'},
 {otros:'sop'},
 {verde:'TOTAL IVA DEDUCIBLE',id:'DED',de:['CSNE','CSE','CNS','DUA','OTROS_sop']},
 {verde:'DIFERENCIA IVA DEVENGADO − IVA DEDUCIBLE',id:'DIF',resta:['DEV','DED']},
 {cmp:'Comprobación: resultado del 303 del periodo (casilla 46)'}];
const COD390=new Set(CAT390.flatMap(x=>x.codes?x.codes.map(k=>k[0]):[]));
const T390=['1T','2T','3T','4T'],MES390=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
function calc390(e,y){const ps=perList(e,y),out={ps,n:[],m:[],avisos:[],otros:{rep:new Set(),sop:new Set()}};
 ps.forEach(p=>{const L=libroPer(e,p),K={},O={rep:{base:0,cuota:0,n:0},sop:{base:0,cuota:0,n:0}};
  for(const l of L){let k=String(l.codigo==null?'':l.codigo).trim().toUpperCase();k=EQUIV_COD[k]||k;const side=l.libro==='R'?'rep':'sop';
   if(!COD390.has(k)&&/\.SR$/.test(k)&&COD390.has(k.slice(0,-3)))k=k.slice(0,-3); // variante de servicios (…SR) que no está en el catálogo: con su código base
   if(/^(R\.)?I\./.test(k))continue; // el IRPF no va en el 390
   const b=num(l.base),q=num(l.cuota);
   if(COD390.has(k)){const o=K[k]||(K[k]={base:0,cuota:0,n:0});o.base=ngR(o.base+b);o.cuota=ngR(o.cuota+q);o.n++}
   else{const o=O[side];o.base=ngR(o.base+b);o.cuota=ngR(o.cuota+q);o.n++;out.otros[side].add(k||'(sin código)')}}
  out.n.push(L.length);
  let R=null;if(L.length){const c={...deLibros(e,'m303',p),...((e.cas&&e.cas.m303&&e.cas.m303[p])||{})},X=cas303(c),v=n=>num(c['c'+n]);R={c46:X['46'],c66:X['66'],c77:v('77'),c110:v('110'),c78:v('78'),c87:X['87'],c69:X['69']}}
  out.m.push({K,O,R})});
 ['rep','sop'].forEach(s=>{if(out.otros[s].size)out.avisos.push('Códigos del '+(s==='rep'?'repercutido':'soportado')+' fuera del catálogo, NO incluidos en el 390: '+[...out.otros[s]].join(', '))});
 const conD=out.n.filter(x=>x).length;if(conD<ps.length)out.avisos.push('Hay datos de '+conD+' de '+ps.length+(ps.length===4?' trimestres':' meses')+'. Carga el libro de IVA del resto.');
 out.avisos.push('El 390 suma las líneas por su código de impuestos tal como vienen (base = Base imponible, cuota = Cuota).');
 return out}
function filas390(D){const F=[],tot={};let blq=[];
 CAT390.forEach(it=>{
  if(it.sec){F.push({sec:it.sec});return}
  if(it.grp){it.codes.forEach(([k,t],i)=>{const r={txt:i===0?it.grp:'',cod:k,tipo:t,g:x=>x.K[k]||{base:0,cuota:0}};F.push(r);blq.push(r)});return}
  if(it.otros){tot['OTROS_'+it.otros]=null;return} // los códigos fuera del catálogo NO entran en el 390 (regla del usuario, 14/12/2026): ni fila ni totales
  if(it.sub){const rs=blq;blq=[];tot[it.id]=rs;F.push({txt:it.sub,sub:true,tot:true,g:x=>{let b=0,q=0;rs.forEach(r=>{const v=r.g(x);b+=v.base;q+=v.cuota});return{base:ngR(b),cuota:ngR(q)}}});return}
  if(it.verde&&it.de){const rs=it.de.flatMap(k=>tot[k]||[]);tot[it.id]=rs;F.push({txt:it.verde,verde:true,g:x=>({base:null,cuota:ngR(rs.reduce((s,r)=>s+r.g(x).cuota,0))})});return}
  if(it.verde&&it.resta){const [a,b]=it.resta.map(k=>tot[k]||[]);F.push({txt:it.verde,verde:true,dif:true,g:x=>({base:null,cuota:ngR(a.reduce((s,r)=>s+r.g(x).cuota,0)-b.reduce((s,r)=>s+r.g(x).cuota,0))})});return}
  if(it.cmp)F.push({txt:it.cmp,cmp:true,g:x=>({base:null,cuota:(x.R&&x.R.c46)||0})})});
 const conD=D.m.filter((_,i)=>D.n[i]);
 const cas=(n,t,op={})=>F.push({txt:t,cod:'Casilla '+n,g:x=>({base:null,cuota:ngR((x.R&&x.R['c'+n])||0)}),...op});
 F.push({sec:'LIQUIDACIÓN (casillas del 303 de cada periodo)'});
 cas('66','Atribuible a la Administración del Estado');
 cas('77','IVA a la importación liquidado por la Aduana pendiente de ingreso');
 cas('110','Cuotas a compensar pendientes de periodos previos',{saldo:'ini'});
 cas('78','Cuotas a compensar de periodos previos aplicadas en este periodo');
 cas('87','Cuotas a compensar de periodos previos pendientes para periodos posteriores',{saldo:'fin'});
 cas('69','Resultado',{sub:true});
 return F}
function tabla390(D,F,ver){const trim=D.ps.length===4,todos=D.ps.map((_,i)=>i),
 grupos=ver==='mes'&&!trim?D.ps.map((p,i)=>({t:MES390[i],idx:[i]})):ver==='trim'?T390.map((q,k)=>({t:q,idx:trim?[k]:[k*3,k*3+1,k*3+2]})):[],
 cols=grupos.concat([{t:'Año '+D.y,idx:todos,ano:true}]),dif=F.find(r=>r.dif),
 val=(r,idx)=>{const L=idx.filter(i=>D.n[i]);if(!L.length)return null;if(r.saldo)return r.g(D.m[r.saldo==='ini'?L[0]:L[L.length-1]]);let b=null,q=0;L.forEach(i=>{const v=r.g(D.m[i]);if(v.base!==null&&v.base!==undefined)b=(b===null?0:b)+(v.base||0);q+=v.cuota||0});return{base:b===null?null:ngR(b),cuota:ngR(q)}},
 num0=v=>v==null||Math.abs(v)<.005?'-':fmt(v),
 VD='background:#e4f5ec;border-top:2px solid #188038;border-bottom:2px solid #188038;font-weight:700;',SB='font-weight:700;background:#f4f7fb;',TR='font-weight:700;background:#fdecea;border-top:2px solid #d93025;border-bottom:2px solid #d93025;',CM='background:#fff6cf;border-top:2px solid #f2c200;border-bottom:2px solid #f2c200;',
 ncol=3+cols.length*2;
 const cuerpo=F.map(r=>{
  if(r.sec)return'<tr><td class="l" colspan="'+ncol+'" style="font-weight:700;background:#e8f0fe;border:1px solid #1a73e8">'+esc(r.sec)+'</td></tr>';
  const st=r.verde?VD:r.cmp?CM:r.tot?TR:r.sub?SB:'',
  celdas=cols.map(g=>{const v=val(r,g.idx),zb=g.ano?'border-left:2px solid #1a73e8;':'';
   if(r.cmp){const d=v===null?null:ngR(val(dif,g.idx).cuota-v.cuota);
    return'<td style="'+st+zb+'"></td><td style="'+st+'">'+(v===null?'-':Math.abs(d)<=1?'<span style="color:#188038;font-weight:700">✓ '+fmt(v.cuota)+'</span>':'<span style="color:#d93025;font-weight:700" title="Diferencia con el cálculo por códigos: '+fmt(d)+'">✖ '+fmt(v.cuota)+'</span>')+'</td>'}
   return'<td style="'+st+zb+'">'+(v===null?'-':v.base===null?'':num0(v.base))+'</td><td style="'+st+'">'+(v===null?'-':num0(v.cuota))+'</td>'}).join('');
  let fila='<tr><td class="l" style="'+st+'">'+esc(r.txt)+'</td><td class="l" style="'+st+'">'+esc(r.cod||'')+'</td><td style="'+st+'">'+(r.tipo==null?'':String(r.tipo).replace('.',','))+'</td>'+celdas+'</tr>';
  if(r.tot){fila=fila.replace('<td class="l" style="','<td class="l" style="border-left:2px solid #d93025;');const k=fila.lastIndexOf('<td style="');fila=fila.slice(0,k)+'<td style="border-right:2px solid #d93025;'+fila.slice(k+'<td style="'.length)}
  return fila}).join('');
 return'<table class="res"><tr><th class="l" rowspan="2">Concepto</th><th class="l" rowspan="2">Código</th><th rowspan="2">%</th>'+cols.map(g=>'<th colspan="2" style="text-align:center'+(g.ano?';border-left:2px solid #1a73e8':'')+'">'+esc(g.t)+'</th>').join('')+'</tr><tr>'+cols.map(g=>'<th'+(g.ano?' style="border-left:2px solid #1a73e8"':'')+'>'+(grupos.length?'Base':'Base imponible')+'</th><th>Cuota</th>').join('')+'</tr>'+cuerpo+'</table>'}
function v390(e){const y=presYear(e),D=calc390(e,y);D.y=y;
 if(!D.n.some(x=>x))return ngTop(e,'MODELO 390','Resumen anual del IVA')+ngNota('Sin datos: carga los libros de IVA (repercutido y soportado) de '+y+'.')+'</div>';
 const F=filas390(D),trim=D.ps.length===4,dif=F.find(r=>r.dif),
  desc=D.ps.filter((p,i)=>D.n[i]&&Math.abs(dif.g(D.m[i]).cuota-((D.m[i].R&&D.m[i].R.c46)||0))>1).map(p=>perName(p).replace(' '+y,'').toLowerCase());
 if(desc.length)D.avisos.unshift('La diferencia por códigos no cuadra con el resultado del 303 (casilla 46) en: '+desc.join(', ')+'. Suele deberse a reclasificaciones hechas a mano o a códigos fuera del catálogo.');
 const anual=t=>{const r=F.find(x=>x.txt===t);return r?ngR(D.ps.reduce((s,_,i)=>s+(D.n[i]?r.g(D.m[i]).cuota:0),0)):0},
  ver=trim&&ui.v390==='mes'?'trim':(ui.v390||(trim?'trim':'mes')),
  btn=(k,t)=>'<button data-v390="'+k+'"'+(k===ver?' style="font-weight:700;border-color:#1a73e8;background:#e8f0fe"':'')+'>'+t+'</button>';
 return ngTop(e,'MODELO 390','Resumen anual del IVA · '+D.n.filter(x=>x).length+' de '+D.ps.length+(trim?' trimestres':' meses')+' con datos')
  +'<div class="row" style="margin:0 18px 8px;gap:8px;flex-wrap:wrap"><label><b>Ejercicio</b> <select id="ngEje">'+[...new Set([y-1,y,y+1,...meses(e).map(q=>+String(q).slice(0,4)).filter(Boolean)])].sort().map(a=>'<option'+(a===y?' selected':'')+'>'+a+'</option>').join('')+'</select></label><span class="bd">IVA devengado '+fmt(anual('TOTAL IVA DEVENGADO'))+'</span><span class="bd">IVA deducible '+fmt(anual('TOTAL IVA DEDUCIBLE'))+'</span><span class="bd g">Resultado '+fmt(anual('DIFERENCIA IVA DEVENGADO − IVA DEDUCIBLE'))+'</span><span style="margin-left:auto">Ver: '+btn('ano','Año')+' '+btn('trim','Trimestres')+(trim?'':' '+btn('mes','Meses'))+'</span></div>'
  +D.avisos.map(a=>ngNota('⚠ '+esc(a))).join('')
  +ngCaja('Modelo 390 · '+y,tabla390(D,F,ver))
  +ngNota('Listado del ejercicio por los códigos de impuestos del catálogo, con los mismos grupos y totales que ContaGestión. La última fila de la liquidación y la de comprobación salen del 303 de cada '+(trim?'trimestre':'mes')+': ✓ indica que el 303 coincide con el cálculo por códigos (margen de 1 €).')+'</div>'}
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-v390]');if(!b)return;ui.v390=b.dataset.v390;render()});

/* ---------- 347 · operaciones con terceros que superan 3.005,06 € en el año (IVA incluido), por trimestre ---------- */
const LIM347=3005.06;
const f347Nif=s=>String(s==null?'':s).toUpperCase().replace(/[^A-Z0-9]/g,''),f347Sa=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function calc347(e,libro,clave,y){const M=new Map();
 for(const l of e.libro||[]){if(l.libro!==libro)continue;const ym=String(mes(l.fecha)).slice(0,7);if(ym.slice(0,4)!==String(y))continue;
  const c=String(l.codigo==null?'':l.codigo);if(/^(R\.)?I\./.test(c)||/\.UE\.|^(R|S)\.UE/.test(c))continue; // retenciones (no son IVA) e intracomunitarias (van en el 349)
  const k=f347Nif(l.nif)||'SIN-NIF|'+(l.tercero||''),t=Math.ceil(+ym.slice(5,7)/3)-1;let o=M.get(k);if(!o)M.set(k,o={nif:l.nif||'',nombre:l.tercero||'',clave,q:[0,0,0,0],n:0});
  o.q[t]+=num(l.base)+num(l.cuota);o.n++;if(!o.nombre&&l.tercero)o.nombre=l.tercero}
 return[...M.values()].map(o=>({...o,q:o.q.map(ngR),total:ngR(o.q.reduce((a,b)=>a+b,0))})).sort((a,b)=>Math.abs(b.total)-Math.abs(a.total))}
function v347(e){const y=presYear(e);
 if(!(e.libro||[]).length)return ngTop(e,'MODELO 347','Operaciones con terceros')+ngNota('Sin datos: carga los libros de IVA (repercutido y soportado).')+'</div>';
 const B=calc347(e,'R','B',y),A=calc347(e,'S','A',y),sobre=o=>Math.abs(o.total)>LIM347,q=f347Sa(ui.q347||''),ver=ui.v347||'sobre',
 tabla=(lista,tit,cab)=>{const sup=lista.filter(sobre),tot=ngR(sup.reduce((a,o)=>a+o.total,0)),vis=ver==='sobre'?sup:lista;
  return ngCaja(tit,'<div class="mut" style="margin:0 0 6px">'+sup.length+' declarables de '+lista.length+' terceros · total declarable <b>'+fmt(tot)+'</b></div><div style="max-height:520px;overflow:auto">'
   +tablaRes([['NIF','l'],[cab,'l'],'1T','2T','3T','4T','Total año'],vis.map(o=>'<tr data-b347="'+esc(f347Sa(o.nif+' '+o.nombre))+'"'+(q&&!f347Sa(o.nif+' '+o.nombre).includes(q)?' style="display:none"':'')+' title="'+o.n+' factura(s)'+(sobre(o)?'':' · no llega al límite')+'"><td class="l">'+esc(o.nif||'—')+(o.nif?'':' <span class="bd r">sin NIF</span>')+'</td><td class="l">'+esc(o.nombre)+'</td>'+o.q.map(v=>'<td>'+(Math.abs(v)<.005?'-':fmt(v))+'</td>').join('')+'<td><b>'+fmt(o.total)+'</b></td></tr>').join('')||'<tr><td colspan="7">Ninguno.</td></tr>')+'</div>')};
 return ngTop(e,'MODELO 347','Operaciones con terceros · IVA incluido')
  +'<div class="row" style="margin:0 18px 8px;gap:8px;flex-wrap:wrap;align-items:center"><select id="ng347v"><option value="sobre"'+(ver==='sobre'?' selected':'')+'>Solo los que superan '+fmt(LIM347)+' €</option><option value="todos"'+(ver==='todos'?' selected':'')+'>Todos los terceros</option></select><input type="search" id="ng347q" placeholder="🔍 Buscar por NIF o nombre…" value="'+esc(ui.q347||'')+'" autocomplete="off" style="min-width:260px"></div>'
  +ngNota('Importes con IVA incluido (base + cuota), por tercero y trimestre. A la izquierda clientes (clave B, repercutido) y a la derecha proveedores (clave A, soportado).')
  +ngDos(tabla(B,'Clientes · clave B','Cliente'),tabla(A,'Proveedores · clave A','Proveedor'))
  +ngNota('Cálculo desde los libros de IVA cargados del ejercicio: se suman base y cuota de cada NIF (con rectificativas en negativo) y se declara el tercero cuyo total anual supera '+fmt(LIM347)+' €. Quedan fuera las retenciones y las operaciones intracomunitarias (van en el 349). No se incluyen los cobros en efectivo superiores a 6.000 € ni los arrendamientos de locales (que piden la referencia catastral), ni se descuentan las operaciones de Hacienda o Seguridad Social: revísalo antes de presentar.')+'</div>'}
document.addEventListener('change',ev=>{if(ev.target&&ev.target.id==='ng347v'){ui.v347=ev.target.value;render()}});
// el buscador filtra las filas en pantalla sin repintar (así no pierde el cursor)
document.addEventListener('input',ev=>{if(!ev.target||ev.target.id!=='ng347q')return;ui.q347=ev.target.value;const q=f347Sa(ui.q347).trim();document.querySelectorAll('tr[data-b347]').forEach(tr=>{tr.style.display=!q||tr.dataset.b347.includes(q)?'':'none'})});

MODS.Informativas.t=['180','190','193','232','347','390','Intrastat','A22'];
INFO_V['347']=e=>v347(e);INFO_V['390']=e=>v390(e);
