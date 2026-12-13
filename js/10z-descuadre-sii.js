/* ===== Descuadre SII: las facturas una a una (copiado de «Facturas que descuadran» de ContaGestión) =====
   Pestaña nueva de «Conciliaciones fiscales», tras «SII recibidas». No cambia las pestañas del SII: solo lee su cruce (cruzar → cfSiiDatos).
   1 · descuadre por código  2 · facturas del código elegido  3 · facturas que se anulan entre sí (cuadran)  4 · diferencias de céntimos dentro del margen */
const DS_TOPE=200;
function dsDatos(e,t,y,p){
 const D=cfSiiDatos(e,t,y,p),tot=D.tot,ter=new Map();
 (e.libro||[]).forEach(x=>{const k=normF(x.factura);if(k&&!ter.has(k)&&x.tercero)ter.set(k,String(x.tercero))});
 const ent=D.R.map(r=>{const lb=r.l?tot(r.l.bk):[0,0],sb=r.s?tot(r.s.bk):[0,0],fac=(r.l&&r.l.fac)||(r.s&&r.s.fac)||'';
  return{r,fac,ter:ter.get(normF(fac))||'',cod:r.l?[...r.l.cod].sort().join(' + '):'Solo en el SII (no contabilizadas)',lb,sb,db:ngR(lb[0]-sb[0]),dc:ngR(lb[1]-sb[1]),solo:r.l&&!r.s?'L':!r.l&&r.s?'S':''}});
 const desc=[],cents=[];
 ent.forEach(x=>{const fb=cfTol(x.db),fq=cfTol(x.dc);
  if(x.solo){if(fb||fq)desc.push(x)}
  else if(fb||fq||x.r.est==='Mal declarada')desc.push(x);
  else if(Math.abs(x.db)>.004||Math.abs(x.dc)>.004)cents.push(x)});
 /* facturas solo en libro con el mismo tercero y código cuya suma es cero (una factura y su abono): cuadran */
 const G=new Map();desc.forEach(x=>{if(x.solo==='L'&&x.ter){const g=x.ter.toUpperCase()+'|'+x.cod;(G.get(g)??G.set(g,[]).get(g)).push(x)}});
 const anul=[];G.forEach((xs,g)=>{if(xs.length<2)return;if(!cfTol(ngR(xs.reduce((s,x)=>s+x.db,0)))&&!cfTol(ngR(xs.reduce((s,x)=>s+x.dc,0)))){xs.forEach(x=>x.anula=true);anul.push({g,ter:xs[0].ter,cod:xs[0].cod,xs})}});
 const reales=desc.filter(x=>!x.anula),porCod={};
 reales.forEach(x=>{const o=porCod[x.cod]??={cod:x.cod,n:0,db:0,dc:0};o.n++;o.db=ngR(o.db+x.db);o.dc=ngR(o.dc+x.dc)});
 const cods=Object.values(porCod).sort((a,b)=>Math.abs(b.db)+Math.abs(b.dc)-Math.abs(a.db)-Math.abs(a.dc)||a.cod.localeCompare(b.cod));
 return{D,ent,reales,anul,nAnul:desc.length-reales.length,cents,cods};}
function vDescuadreSii(e){
 const t=ui.dsT||'E',em=t==='E',y=presYear(e),ps=['',...perList(e,y)],p=ui.ngPerS&&ps.includes(ui.ngPerS)?ui.ngPerS:'',X=dsDatos(e,t,y,p),D=X.D,hay=D.nL||D.nS;
 const ys=[...new Set([y-1,y,y+1,...meses(e).map(q=>+String(q).slice(0,4)).filter(Boolean)])].sort();
 const sel='<label><b>Libro</b> <select id="dsT"><option value="E"'+(em?' selected':'')+'>Emitidas</option><option value="R"'+(em?'':' selected')+'>Recibidas</option></select></label> <label><b>Ejercicio</b> <select id="ngEje">'+ys.map(a=>'<option'+(a===y?' selected':'')+'>'+a+'</option>').join('')+'</select></label> <label><b>Periodo</b> <select id="ngPerS"><option value="">Todo el ejercicio</option>'+ps.slice(1).map(q=>'<option value="'+q+'"'+(q===p?' selected':'')+'>'+perName(q)+'</option>').join('')+'</select></label>';
 const orig='Descuadre SII '+(em?'emitidas':'recibidas'),lk=(x,txt)=>x.r.l?navLink('libro',t,x.r.l.fac,orig,txt):navLink('sii',t,x.r.s.fac,orig,txt);
 const todas=ui.dsCod==='*',cod=todas?null:(X.cods.find(c=>c.cod===ui.dsCod)?ui.dsCod:(X.cods[0]||{}).cod);
 const mot=x=>x.solo==='L'?'Contabilizada pero no está en el SII descargado: comprueba que se haya enviado o que su nº coincida'
  :x.solo==='S'?'Declarada en el SII pero no está en el libro cargado: revisa el nº de factura'+(em?'':' y el NIF')+' o carga el libro completo'
  :x.r.est==='Mal declarada'?'Mal declarada: '+(x.r.why||[]).join(' · ')+' → corrige la clasificación o la clave en el SII, o el código en el libro'
  :'Importes distintos: base '+fmt(x.lb[0])+' en el libro y '+fmt(x.sb[0])+' en el SII; cuota '+fmt(x.lb[1])+' y '+fmt(x.sb[1])+' → corrige el importe en el libro de D365 o en el SII';
 const sc=h=>'<div class="cf-sc" style="max-height:min(460px,60vh);overflow:auto">'+h+'</div>',mas=(n,l)=>n>l?'<div class="mut">Se ven '+l+' de '+n+'.</div>':'';
 const chips=hay?'<span style="margin-left:auto"><span class="bd '+(X.reales.length?'r':'g')+'">'+X.reales.length+' descuadran</span> <span class="bd g">'+X.nAnul+' se anulan entre sí (cuadran)</span> <span class="bd y">'+X.cents.length+' con diferencia de céntimos</span></span>':'';
 const c1=X.cods.length?tablaRes([['Código de impuesto','l'],'Facturas','Dif. base','Dif. cuota'],X.cods.map(c=>'<tr data-dscod="'+esc(c.cod)+'" style="cursor:pointer"'+(c.cod===cod?' class="sel-cod"':'')+' title="Ver sus facturas"><td class="l"'+(c.cod===cod?' style="font-weight:700"':'')+'>'+esc(c.cod)+'</td><td>'+c.n+'</td><td class="'+cls(c.db)+'">'+fmt(c.db)+'</td><td class="'+cls(c.dc)+'">'+fmt(c.dc)+'</td></tr>').join('')):'<div class="mut">Ninguna factura descuadra.</div>';
 const L2=X.reales.filter(x=>todas||x.cod===cod).sort((a,b)=>a.cod.localeCompare(b.cod)||Math.abs(b.db)+Math.abs(b.dc)-Math.abs(a.db)-Math.abs(a.dc)),L2v=L2.slice(0,DS_TOPE);
 const t2=todas?'Todas las facturas que descuadran':'Facturas del código '+esc(cod||'');
 const c2=L2.length?sc(tablaRes([['Factura','l'],['Tercero','l'],todas?['Código','l']:'','Base libro','Base SII','Dif. base','Cuota libro','Cuota SII','Dif. cuota',['Qué pasa / qué hacer','l']].filter(c=>c!==''),L2v.map(x=>'<tr><td class="l">'+lk(x,esc(x.fac))+'</td><td class="l">'+esc(x.ter)+'</td>'+(todas?'<td class="l">'+esc(x.cod)+'</td>':'')+'<td>'+fmt(x.lb[0])+'</td><td>'+fmt(x.sb[0])+'</td><td class="'+cls(x.db)+'">'+fmt(x.db)+'</td><td>'+fmt(x.lb[1])+'</td><td>'+fmt(x.sb[1])+'</td><td class="'+cls(x.dc)+'">'+fmt(x.dc)+'</td><td class="l">'+esc(mot(x))+'</td></tr>').join(''))+mas(L2.length,DS_TOPE)):'<div class="mut">Ninguna.</div>';
 const c3=X.anul.length?sc(tablaRes([['Tercero','l'],['Código','l'],['Factura','l'],'Base','Cuota'],X.anul.map(g=>g.xs.map((x,i)=>'<tr>'+(i?'':'<td class="l" rowspan="'+g.xs.length+'">'+esc(g.ter)+'</td><td class="l" rowspan="'+g.xs.length+'">'+esc(g.cod)+'</td>')+'<td class="l">'+lk(x,esc(x.fac))+'</td><td>'+fmt(x.lb[0])+'</td><td>'+fmt(x.lb[1])+'</td></tr>').join('')).join('')
  +'<tr><td class="l" colspan="3"><b>Suma de las '+X.nAnul+'</b></td><td><b>'+fmt(ngR(X.anul.reduce((s,g)=>s+g.xs.reduce((a,x)=>a+x.lb[0],0),0)))+'</b></td><td><b>'+fmt(ngR(X.anul.reduce((s,g)=>s+g.xs.reduce((a,x)=>a+x.lb[1],0),0)))+'</b></td></tr>')):'<div class="mut">Ninguna.</div>';
 const c4=X.cents.length?sc(tablaRes([['Factura','l'],['Tercero','l'],'Dif. base','Dif. cuota'],X.cents.slice(0,DS_TOPE).map(x=>'<tr><td class="l">'+lk(x,esc(x.fac))+'</td><td class="l">'+esc(x.ter)+'</td><td>'+fmt(x.db)+'</td><td>'+fmt(x.dc)+'</td></tr>').join('')
  +'<tr><td class="l" colspan="2"><b>Suma</b></td><td><b>'+fmt(ngR(X.cents.reduce((s,x)=>s+x.db,0)))+'</b></td><td><b>'+fmt(ngR(X.cents.reduce((s,x)=>s+x.dc,0)))+'</b></td></tr>')+mas(X.cents.length,DS_TOPE)+'<div class="mut" style="margin-top:6px">Una a una cuadran, pero juntas pueden sumar un descuadre en el total.</div>'):'<div class="mut">Ninguna.</div>';
 return ngTop(e,'DESCUADRE SII · FACTURAS UNA A UNA','Qué facturas descuadran, por código, y cuáles se anulan entre sí')
  +ngNota('Usa el mismo cruce por número de factura que «SII emitidas» y «SII recibidas». Se da por cuadrada una diferencia de hasta ±1 €. Pulsa un código para ver sus facturas; pulsa una factura para abrirla en el libro o en el SII.')
  +'<div class="row" style="margin:0 18px 10px;gap:10px;align-items:center">'+sel+chips+'</div>'
  +(hay?ngDos(ngCaja('1 · Descuadre por código','<div class="mut" style="margin-bottom:6px">Pulsa un código para ver sus facturas.</div>'+c1+(X.reales.length?'<div style="margin-top:6px"><a href="#" class="lnk-fac" data-dscod="*">(ver todas)</a></div>':'')),ngCaja('2 · '+t2+' · '+L2.length,c2))
   +ngDos(ngCaja('3 · Se anulan entre sí (cuadran) · '+X.nAnul+' facturas en '+X.anul.length+' parejas o grupos',c3,'border-color:#188038;background:#e4f5ec'),ngCaja('4 · Diferencias de céntimos (dentro de ±1 €) · '+X.cents.length+' facturas',c4,'border-color:#f2c200;background:#fff6cf'))
   :ngCaja('Sin datos','<div class="mut">Falta cargar el libro de IVA y/o el CSV del SII ('+(em?'emitidas':'recibidas')+') de '+y+'.</div>'))+'</div>'}
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='dsT'){ui.dsT=t.value;ui.dsCod=null;render()}});
Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-dscod]');if(!t)return;ev.preventDefault();ui.dsCod=t.dataset.dscod;render()});
{const nf=NUEVOS['Conciliaciones fiscales'],v0=nf.v,ORIG=nf.t.slice();nf.t.splice(nf.t.indexOf('SII recibidas')+1,0,'Descuadre SII');nf.v=(e,t)=>nf.t[t]==='Descuadre SII'?vDescuadreSii(e):v0(e,ORIG.indexOf(nf.t[t]))}
