/* ===== Pantallas traídas de ContaGestión: se copia lo que hacen, con el formato de esta app =====
   NUEVOS: módulos nuevos del menú (cada uno con sus pestañas y una función que dibuja). Ninguna pantalla existente se toca. */
const NUEVOS={};
const INFO_V={};
function nuevoMod(nombre,tabs,fn){NUEVOS[nombre]={t:tabs,v:fn};const aj=MODS.Ajustes;delete MODS.Ajustes;MODS[nombre]={t:tabs};if(aj)MODS.Ajustes=aj}
/* Pieza PANTALLAS: añadir una pestaña a un módulo que ya existe, en un solo sitio (antes, siete envoltorios copiados en seis ficheros).
   anadirTab(módulo, nombre, vista, despuesDe?) · vista(e) dibuja la pestaña · va detrás de «despuesDe» o, si no se dice, al final.
   Las pestañas de antes conservan su vista y se localizan por su nombre, no por su posición. */
function anadirTab(modulo,nombre,vista,despuesDe){const nf=NUEVOS[modulo];if(!nf)throw new Error('Módulo sin registrar: '+modulo);
 if(!nf.mias){nf.mias={};const v0=nf.v,orig=nf.t.slice();nf.v=(e,t)=>{const n=nf.t[t];return nf.mias[n]?nf.mias[n](e):v0(e,orig.indexOf(n))}}
 nf.mias[nombre]=vista;const i=despuesDe?nf.t.indexOf(despuesDe):-1;if(i>=0)nf.t.splice(i+1,0,nombre);else nf.t.push(nombre)}
/* ngR ahora vive en 03-utiles.js */
const ngN=v=>v==null?'—':fmt(v);
const ngTop=(e,tit,desc)=>'<div class="mar"><div class="mtop"><b>'+esc(tit)+'</b><span>'+esc(desc)+' · '+esc(e.nombre)+'</span><span class="mtag">Ejercicio '+presYear(e)+'</span></div>';
const ngNota=t=>'<div class="mut" style="margin:0 18px 10px">'+t+'</div>';
const ngDos=(izq,der)=>'<div class="ngdos"><div>'+izq+'</div><div>'+der+'</div></div>';
const ngCaja=(tit,cuerpo,est)=>'<div class="mc pt" style="margin:0 14px 12px'+(est?';'+est:'')+'"><h4>'+tit+'</h4><div style="padding:4px 10px;overflow:auto">'+cuerpo+'</div></div>';
const ngVacio=t=>'<div class="empty">'+t+'</div>';
/* periodo elegido dentro de las pantallas nuevas (se recuerda en ui.ngPer) */
function ngPerElegido(e,y){const ps=perList(e,y);if(ui.ngPer&&ps.includes(ui.ngPer))return ui.ngPer;const con=ps.filter(p=>(e.libro||[]).some(r=>enPeriodo(r,p))||Object.keys(e.nom||{}).some(k=>perK(k)===p));return con.length?con[con.length-1]:ps[0]}
const ngSelPer=(e,y,p)=>'<select id="ngPer" title="Periodo" style="margin-left:auto">'+perList(e,y).map(q=>'<option value="'+q+'"'+(q===p?' selected':'')+'>'+perName(q)+'</option>').join('')+'</select>';
const ngNomP=(e,p)=>Object.entries(e.nom||{}).filter(([k])=>perK(k)===p).map(([,x])=>x);
const ngPres=(e,m,p,cols)=>{const v=cols.map(c=>presV(e,m,p,c)).filter(x=>x!=null);return v.length?ngR(v.reduce((a,b)=>a+b,0)):null};
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='ngPer'){ui.ngPer=t.value;render()}});

/* ================= Retenciones: listado justificativo del 111, 115 y 123 + certificados ================= */
const RET_GRUPO={'111':'Retenciones modelo 111','115':'Retenciones modelo 115','123':'Retenciones modelo 123'};
const retLineas=(e,m,p)=>libroPer(e,p).filter(r=>CODES[r.codigo]?.g===RET_GRUPO[m]).map(r=>({f:r.fecha,fa:r.factura,ni:r.nif||'',no:r.tercero||'',b:num(r.base),re:ngR(-num(r.cuota)),cod:r.codigo})).sort((a,b)=>String(a.f).localeCompare(String(b.f)));
const retSum=(L,k)=>ngR(L.reduce((s,x)=>s+x[k],0));
/* html del listado de una empresa: modo 'pantalla' (tablas del app) o 'papel' (tablas simples para imprimir) */
function retHtml(e,m,p,papel){
 const TB=(cab,filas)=>papel?'<table><tr>'+cab.map(c=>'<th>'+(Array.isArray(c)?c[0]:c)+'</th>').join('')+'</tr>'+filas+'</table>':tablaRes(cab,filas);
 const th=[['Fecha','l'],['Factura','l'],['NIF','l'],['Perceptor','l'],'Base','% ret.','Retención'];
 const fl=x=>'<tr><td class="l">'+esc(fes(x.f))+'</td><td class="l">'+esc(x.fa)+'</td><td class="l">'+esc(x.ni)+'</td><td class="l">'+esc(x.no)+'</td><td>'+fmt(x.b)+'</td><td>'+(x.b?fmt(x.re/x.b*100):'')+'</td><td>'+fmt(x.re)+'</td></tr>';
 const tot=(txt,L,extra)=>'<tr class="tt"><td class="l" colspan="4">'+txt+' ('+L.length+' líneas)</td><td>'+fmt(retSum(L,'b')+(extra?extra.b:0))+'</td><td></td><td>'+fmt(retSum(L,'re')+(extra?extra.r:0))+'</td></tr>';
 const L=retLineas(e,m,p),y=String(p).slice(0,4);let h='';
 const cab='<div style="margin:6px 4px 10px"><b>'+esc(e.nombre)+'</b> · Modelo '+m+' · '+esc(perName(p))+'</div>';
 let tR,tB;
 if(m==='111'){
  const N=ngNomP(e,p),nb=ngR(N.reduce((s,x)=>s+(x.base||0),0)),nr=ngR(N.reduce((s,x)=>s+(x.irpf||0),0));
  const nomF=N.length?'<tr><td class="l" colspan="4">Nóminas del periodo (base IRPF y retención de la pestaña Nóminas)</td><td>'+fmt(nb)+'</td><td></td><td>'+fmt(nr)+'</td></tr>':'';
  h+='<div style="margin:12px 0 4px;font-weight:600;color:var(--tinta)">1. Rendimientos del trabajo · Nóminas (casillas 02-03)</div>'+(N.length?TB(th,nomF+tot('Subtotal nóminas',[],{b:nb,r:nr}).replace(' (0 líneas)','')):'<div class="mut">Sin nóminas cargadas en el periodo.</div>');
  h+='<div style="margin:12px 0 4px;font-weight:600;color:var(--tinta)">2. Actividades económicas · Profesionales (casillas 08-09)</div>'+(L.length?TB(th,L.map(fl).join('')+tot('Subtotal profesionales',L)):'<div class="mut">Sin retenciones a profesionales en el periodo.</div>');
  const bP=retSum(L,'b'),rP=retSum(L,'re');tB=ngR(nb+bP);tR=ngR(nr+rP);
  h+='<div style="margin:12px 0 4px;font-weight:600;color:var(--tinta)">3. Resumen</div>'+TB(['Concepto',['Base','n'],['Retención','n']],'<tr><td class="l">Nóminas / trabajo</td><td>'+fmt(nb)+'</td><td>'+fmt(nr)+'</td></tr><tr><td class="l">Profesionales</td><td>'+fmt(bP)+'</td><td>'+fmt(rP)+'</td></tr><tr class="tt"><td class="l">Total modelo 111</td><td>'+fmt(tB)+'</td><td>'+fmt(tR)+'</td></tr>');
  const pn=ngPres(e,'111',p,['retN']),pp=ngPres(e,'111',p,['retP']),pt=ngPres(e,'111',p,['retN','retP']);
  h+='<div style="margin:12px 0 4px;font-weight:600;color:var(--tinta)">Comprobación con lo presentado</div>'+TB(['Casilla',['Listado','n'],['Presentado','n'],['Diferencia','n'],'Estado'],[['Nóminas / trabajo (03+06)',nr,pn],['Profesionales (09)',rP,pp],['Total 111',tR,pt]].map(([t,a,b])=>retCmp(t,a,b,papel)).join(''));
 }else{
  tB=retSum(L,'b');tR=retSum(L,'re');
  h+=L.length?TB(th,L.map(fl).join('')+tot('Total listado',L)):'<div class="mut">Sin líneas de retención en el periodo.</div>';
  h+='<div style="margin:12px 0 4px;font-weight:600;color:var(--tinta)">Comprobación con lo presentado</div>'+TB(['Casilla',['Listado','n'],['Presentado','n'],['Diferencia','n'],'Estado'],retCmp('Retenciones ('+(m==='115'?'03':'ret.')+')',tR,ngPres(e,m,p,['ret']),papel));
 }
 return cab+h}
function retCmp(t,a,b,papel){const d=b==null?null:ngR(a-b),ok=d!=null&&!fuera(d);
 return '<tr><td class="l">'+t+'</td><td>'+fmt(a)+'</td><td>'+ngN(b)+'</td><td'+(d!=null&&!ok&&!papel?' class="rd"':'')+'>'+ngN(d)+'</td><td class="l">'+(papel?(b==null?'Sin presentar':ok?'Cuadra':'Descuadre'):b==null?'<span class="bd">Sin presentar</span>':ok?'<span class="bd g">Cuadra</span>':'<span class="bd r">Descuadre</span>')+'</td></tr>'}
function vRetListado(e,m){const y=presYear(e),p=ngPerElegido(e,y);
 return ngTop(e,'RETENCIONES · MODELO '+m,'Listado justificativo')+ngNota('Las líneas salen del libro de IVA soportado (códigos de retención del modelo)'+(m==='111'?' y las nóminas, de la pestaña Nóminas':'')+'. '+(e.cfg?.tipo==='gran'?'Gran empresa: por meses.':'Pyme: por trimestres.'))
  +'<div class="row" style="margin:0 18px 8px">'+ngSelPer(e,y,p)+'<button data-retprint="'+m+'" style="margin-left:10px">Imprimir todas las empresas · modelo '+m+'</button><button data-retprint="todos" style="margin-left:6px">Imprimir 111 + 115 + 123</button></div>'
  +ngCaja('Listado · '+esc(perName(p)),retHtml(e,m,p,false))+'</div>'}
function retImprimir(m){const w=window.open('','_blank');if(!w)return alert('Permite las ventanas emergentes para imprimir');
 const e0=E(),y=presYear(e0),p0=ngPerElegido(e0,y),mods=m==='todos'?['111','115','123']:[m],trim=/-T\d$/.test(p0),mes0=trim?null:+p0.slice(5);
 const emp=db.emp.filter(e=>{const tr=e.cfg?.tipo!=='gran';return tr===trim||(tr&&!trim&&mes0%3===0)});
 const sel0=db.sel;let pag='';try{pag=emp.map(e=>{db.sel=e.id;const pk=e.cfg?.tipo==='gran'?(trim?null:p0):(trim?p0:y+'-T'+Math.ceil(mes0/3));return pk?'<div class="pag">'+mods.map(k=>retHtml(e,k,pk,true)).join('<div style="height:12px"></div>')+'</div>':''}).join('')}finally{db.sel=sel0}
 w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Retenciones '+esc(perName(p0))+'</title><style>@page{size:A4 portrait;margin:10mm}body{font:10.5pt Arial,sans-serif;color:#000}.pag+.pag{break-before:page}table{width:100%;border-collapse:collapse;margin-bottom:6px}th,td{border:1px solid #999;padding:3px 5px;font-size:10pt;text-align:right}th{background:#eee}td.l,th.l{text-align:left}tr.tt td{font-weight:bold;background:#f4f4f4}tr{break-inside:avoid}h4{font-size:11.5pt}</style></head><body>'+(pag||'<p>No hay empresas con este periodo.</p>')+'</body></html>');w.document.close();setTimeout(()=>w.print(),300)}
Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-retprint]');if(t)retImprimir(t.dataset.retprint)});

/* certificados de retenciones: totales del ejercicio por perceptor (profesionales, alquileres, intereses y dividendos) y por retenciones soportadas */
const CERT_GR=[['Profesionales',r=>/^I\.PR/.test(r.codigo),'rendimientos de actividades profesionales (modelo 111)'],['Alquileres',r=>r.codigo==='I.ALQ','rendimientos de arrendamientos de inmuebles urbanos (modelo 115)'],['Intereses y dividendos',r=>/^I\.(INT|DV)/.test(r.codigo),'rendimientos del capital mobiliario (modelo 123)'],['Retenciones soportadas',r=>/^R\.I\./.test(r.codigo),'retenciones que nos han practicado (ingresos a cuenta soportados)']];
function certDatos(e,y,g){const M={};(e.libro||[]).filter(r=>String(mes(r.fecha)).slice(0,4)===String(y)&&CERT_GR[g][1](r)).forEach(r=>{const k=String(r.nif||r.tercero||'sin NIF'),x=M[k]??={nif:r.nif||'',no:r.tercero||'',n:0,b:0,re:0};x.n++;x.b+=num(r.base);x.re+=-num(r.cuota)});
 return Object.values(M).map(x=>({...x,b:ngR(x.b),re:ngR(x.re)})).sort((a,b)=>b.re-a.re)}
function vCertificados(e){const y=presYear(e);
 return ngTop(e,'CERTIFICADOS DE RETENCIONES','Por perceptor y ejercicio')+ngNota('Totales del ejercicio por perceptor, sacados del libro de IVA soportado. «Certificado» abre el documento para imprimir o guardar en PDF.')
  +CERT_GR.map((g,i)=>{const L=certDatos(e,y,i);return ngCaja(g[0],L.length?tablaRes([['NIF','l'],['Perceptor','l'],'Líneas','Base','Retención',''],L.map((x,j)=>'<tr><td class="l">'+esc(x.nif)+'</td><td class="l">'+esc(x.no)+'</td><td>'+x.n+'</td><td>'+fmt(x.b)+'</td><td>'+fmt(x.re)+'</td><td><button data-cert="'+i+'|'+j+'">Certificado</button></td></tr>').join('')+'<tr class="tt"><td class="l" colspan="3">Total</td><td>'+fmt(retSum(L,'b'))+'</td><td>'+fmt(retSum(L,'re'))+'</td><td></td></tr>'):'<div class="mut">Sin retenciones de este tipo en '+y+'.</div>')}).join('')+'</div>'}
Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-cert]');if(!t)return;const e=E(),y=presYear(e),[i,j]=t.dataset.cert.split('|').map(Number),x=certDatos(e,y,i)[j];if(!x)return;
 if(i===0||i===2){certPdf(e,y,i,x).catch(er=>alert(er.message));return}
 const w=window.open('','_blank');if(!w)return alert('Permite las ventanas emergentes');const sop=i===3;
 w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Certificado '+esc(x.nombre||x.no)+'</title><style>body{font:12pt Arial,sans-serif;max-width:170mm;margin:25mm auto;line-height:1.5}h2{text-align:center}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{border:1px solid #888;padding:6px 8px}td.n{text-align:right}.f{margin-top:60px}</style></head><body><h2>CERTIFICADO DE RETENCIONES E INGRESOS A CUENTA · '+y+'</h2><p>'+(sop?'<b>'+esc(x.no)+'</b> (NIF '+esc(x.nif)+') certifica que ha practicado a <b>'+esc(e.nombre)+'</b> las retenciones que se indican':'<b>'+esc(e.nombre)+'</b> certifica que ha practicado a <b>'+esc(x.no)+'</b> (NIF '+esc(x.nif)+') las retenciones que se indican')+', correspondientes a '+CERT_GR[i][2]+', durante el ejercicio '+y+'.</p><table><tr><th>Concepto</th><th>Importe (€)</th></tr><tr><td>Base de la retención (rendimiento íntegro)</td><td class="n">'+fmt(x.b)+'</td></tr><tr><td>Retención o ingreso a cuenta practicado</td><td class="n">'+fmt(x.re)+'</td></tr></table><p class="f">En ______________, a ___ de ______________ de '+(y+1)+'.</p><p class="f">Firma y sello: ______________________</p></body></html>');w.document.close();setTimeout(()=>w.print(),300)});

nuevoMod('Retenciones',['Modelo 111','Modelo 115','Modelo 123','Certificados'],(e,t)=>t===3?vCertificados(e):vRetListado(e,['111','115','123'][t]));

/* ================= Datos censales (dentro de Empresas): consulta de la AEAT a partir de sus PDF ================= */
const cenFil=t=>t.split('\n').filter(l=>l&&l!=='\f');
const cenVal=(t,re)=>((re.exec(t)||[])[1]||'').trim();
const cenIso=s=>{const m=/(\d{2})[/-](\d{2})[/-](\d{4})/.exec(s||'');return m?m[1]+'/'+m[2]+'/'+m[3]:''};
const cenTras=(L,d,re)=>{const i=L.findIndex((l,n)=>n>=d&&re.test(l));return i<0?'':(L[i+1]??'')};
const CEN_PROV=['A CORUÑA','ALBACETE','ALICANTE','ALMERÍA','ARABA','ÁLAVA','ASTURIAS','ÁVILA','BADAJOZ','BALEARES','ILLES BALEARS','BARCELONA','BIZKAIA','VIZCAYA','BURGOS','CÁCERES','CÁDIZ','CANTABRIA','CASTELLÓN','CEUTA','CIUDAD REAL','CÓRDOBA','CUENCA','GIPUZKOA','GUIPÚZCOA','GIRONA','GRANADA','GUADALAJARA','HUELVA','HUESCA','JAÉN','LA RIOJA','LAS PALMAS','LEÓN','LLEIDA','LUGO','MADRID','MÁLAGA','MELILLA','MURCIA','NAVARRA','OURENSE','PALENCIA','PONTEVEDRA','SALAMANCA','SANTA CRUZ DE TENERIFE','SEGOVIA','SEVILLA','SORIA','TARRAGONA','TERUEL','TOLEDO','VALENCIA','VALLADOLID','ZAMORA','ZARAGOZA'];
function cenDom(L,d,h){const B=L.slice(d,h),via=cenTras(B,0,/^Tipo Vía Nombre Vía/),cab=/^(Referencia|Código|Tipo|Calificación|Domicilio)/,c0=cenTras(B,0,/^Complemento domicilio/),compl=cab.test(c0)?'':c0,cpl=cenTras(B,0,/^Código Postal Municipio Provincia/),rcl=cenTras(B,0,/^Referencia Catastral/),rc=(/^(\w{14,20})\s/.exec(rcl)||[])[1]||'',vm=/^(\S+)\s+(.+)\s+(\S+)\s+(\S+)$/.exec(via)||[],cm=/^(\d{5})\s+(.+)$/.exec(cpl)||[];
 let rest=cm[2]||'',prov='';const p=CEN_PROV.find(x=>rest.toUpperCase().endsWith(' '+x));if(p){prov=p;rest=rest.slice(0,rest.length-p.length).trim()}
 return{tipoVia:vm[1]||'',nombreVia:vm[2]||'',tipoNumero:vm[3]||'',numero:vm[4]||'',complemento:compl,refCatastral:rc,cp:cm[1]||'',municipio:rest.replace(/^\d+\s*-\s*/,''),provincia:prov}}
function cenLeer(t){const L=cenFil(t);
 if(/Consulta de Datos Identificativos y Censales/.test(t)){const iF=L.findIndex(l=>l==='Domicilio Fiscal'),iS=L.findIndex(l=>l==='Domicilio Social'),st=/^(\S+)\s+(\d\d\/\d\d\/\d{4})\s+(\S+)\s+(\d\d\/\d\d\/\d{4})(?:\s+(\d\d\/\d\d\/\d{4}))?/.exec(cenTras(L,0,/^Situación Fecha de Situación/))||[];
  return['censo',{nif:cenVal(t,/^NIF\s+([A-Z]\d{7}[0-9A-J]|\d{8}[A-Z])\s*$/m),razon:cenVal(t,/Razón Social\s+(.+)$/m),anagrama:cenVal(t,/Anagrama comercial[ \t]*(.*)$/m),delegacion:cenVal(t,/Administración de su domicilio fiscal\s+(.+)$/m),constitucion:cenIso(cenVal(t,/Fecha de Constitución\s+(.+)$/m)),notificaciones:cenVal(t,/Obligado a notificaciones electrónicas\s+(.+)$/m),suscrito:cenVal(t,/Suscrito voluntariamente a notificaciones\s+(\S+)/),
   sii:{situacion:st[1]||'',fecha:st[2]||'',obligacion:st[3]||'',alta:st[4]||'',baja:st[5]||''},fiscal:iF>=0?cenDom(L,iF,iS>iF?iS:L.length):{},social:iS>=0?cenDom(L,iS,L.length):{}}]}
 if(/Censo de Actividades y Locales/.test(t)){const out=[],ini=/^(Empresarial|Profesional|Artística)\s+(\d+(?:\.\d+)?)\s+(.+?)\s+(Alta|Baja)\s+(\d\d-\d\d-\d{4})/,corte=/^(Empresarial|Profesional|Artística|¿Dudas|Clic|Información|\d+ de \d+|Relación|Censo|Identificación|Datos|Titular)/;
  L.forEach((l,i)=>{const m=ini.exec(l);if(!m)return;let den=m[3];if(L[i+1]&&!corte.test(L[i+1])&&!/\d{2}-\d{2}-\d{4}/.test(L[i+1]))den+=' '+L[i+1];out.push({seccion:m[1],epigrafe:m[2],denominacion:den,estado:m[4],desde:cenIso(m[5])})});return['actividades',out]}
 if(/^Obligaciones tributarias/m.test(t)){const out=[],re=/^(.+?)\s+(MENSUAL|TRIMESTRAL|ANUAL)\s+((?:\d\d\/\d\d\/\d{4}\s+){1,3})(ALTA|BAJA)$/;
  L.forEach(l=>{const m=re.exec(l);if(!m)return;const f=m[3].trim().split(/\s+/);out.push({descripcion:m[1],periodicidad:m[2],alta:f[0],baja:f.length===3?f[1]:'',modif:f.length>1?f[f.length-1]:'',estado:m[4]})});return['obligaciones',out]}
 if(/Consulta de Mis Representantes/.test(t)){const re=/^\d+\s+([A-Z0-9]{9})\s+(.+?)\s+(ALTA|BAJA)\s+([A-ZÁÉÍÓÚ]+)\s+(\d\d-\d\d-\d{4})(?:\s+(\d\d\.\d\d))?/;return['representantes',L.map(l=>re.exec(l)).filter(Boolean).map(m=>({nif:m[1],nombre:m[2],situacion:m[3],tipo:m[4],fecha:cenIso(m[5])}))]}
 if(/Consulta de Part[ií]cipes|Total Part[ií]cipes en Pantalla|con estos socios\/part[ií]cipes/i.test(t)){const re=/^\d+\s+([A-Z0-9]{9})\s+(.+?)\s+(Alta|Baja)\s+(\d+,\d+)\s+(\d+,\d+)\s+(\S+)/;return['participes',L.map(l=>re.exec(l)).filter(Boolean).map(m=>({nif:m[1],nombre:m[2],estado:m[3],pct:num(m[4]),atrib:num(m[5]),tipo:m[6]}))]}
 if(/Situación tributaria/i.test(t)&&/Impuesto sobre el Valor Añadido/.test(t)){const SEC=['Impuesto sobre el Valor Añadido','Impuesto sobre Sociedades','Retenciones e ingresos a cuenta'],out=[];let sec='',m;
  const cont=i=>{let x='';for(let k=i+1;L[k]&&/^[a-zñáéíóú(¿]/.test(L[k]);k++)x+=' '+L[k];return x};
  L.forEach((l,i)=>{if(SEC.includes(l)){sec=l;return}const add=(c,con,mar,f)=>out.push({seccion:sec,casilla:c,concepto:(con+cont(i)).replace(/\s+/g,' ').trim(),marca:mar,fecha:f});
   if((m=/^(\d{3})\s+X\s+(.+?)\s+\d{3}\s+(\d\d\/\d\d\/\d{4})$/.exec(l)))add(m[1],m[2],'X',m[3]);
   else if((m=/^(Fecha de cierre .+?)\s+(\d{3})\s+(\d\d\/\d\d)\b/.exec(l)))out.push({seccion:sec,casilla:m[2],concepto:m[1]+' (dd/mm)',marca:m[3],fecha:''});
   else if((m=/^(.+?)\s+(\d{3})\s+X\s+\d{3}\s+(\d\d\/\d\d\/\d{4})$/.exec(l)))add(m[2],m[1],'X',m[3]);
   else if((m=/^(\d{3})\s+(.+?)\s+X$/.exec(l)))add(m[1],m[2],'X','')});
  return['situacion',{estado:cenVal(t,/Estado Sit\. Trib\.\s+(\S+)/),filas:out}]}
 return null}
const CEN_NOMBRE={censo:'Datos censales',actividades:'Actividades',situacion:'Situación tributaria',participes:'Socios / partícipes',obligaciones:'Obligaciones',representantes:'Representantes'};
async function cargarCenso(files){const e=E();if(!e)return'Primero crea o selecciona una empresa.';const fs=[...files],ok=[],no=[];
 await Progreso.con('Leyendo consultas de la AEAT',async p=>{let i=0;for(const f of fs){const a=100*i/fs.length,b=100*(i+1)/fs.length;i++;await p(a,f.name);
  if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){no.push(f.name+' → no es un PDF');continue}
  const buf=await Progreso.leer(f,p,a,a+(b-a)*.5),P=await pdfPaginas(buf),t=pdfLineasDe(P).join('\n'),r=cenLeer(t);
  if(!r||(Array.isArray(r[1])&&!r[1].length&&r[0]!=='participes'&&r[0]!=='representantes')){no.push(f.name+' → no es una consulta de la AEAT que reconozca (datos censales, actividades, situación tributaria, obligaciones, representantes o partícipes)');continue}
  (e.censo??={})[r[0]]=r[1];(e.censo.docs??={})[r[0]]={nombre:f.name,fecha:new Date().toLocaleDateString('es-ES')};ok.push(CEN_NOMBRE[r[0]])}
  await p(98,'Guardando…');save()});
 return(ok.length?'Leído: '+ok.join(', ')+'.':'No se ha leído ninguna consulta.')+(no.length?'\n'+no.join('\n'):'')}
const cenAviso=p=>p.then(m=>{alert(m);render()}).catch(x=>alert('No se pudo leer el PDF: '+x.message));
const cenKV=(tit,pares)=>ngCaja(tit,'<table class="res"><tbody>'+pares.map(([k,v])=>'<tr><td class="l" style="width:34%;color:var(--tinta)"><b>'+esc(k)+'</b></td><td class="l">'+(v==null||v===''?'<span class="mut">—</span>':esc(v))+'</td></tr>').join('')+'</tbody></table>');
function vCensal(e){if(!e)return ngVacio('Primero crea o selecciona una empresa en «Empresas».');
 const C=e.censo||{},sub=ui.cenSub||'censo',SUBS=['censo','actividades','situacion','participes','obligaciones','representantes'];
 const sin='<div class="mut" style="padding:8px 4px">Sin datos: suelta aquí el PDF de «'+CEN_NOMBRE[sub]+'» de la sede de la AEAT.</div>';
 const dom=(d={})=>[['Tipo de vía',d.tipoVia],['Nombre de la vía',d.nombreVia],['Tipo de número',d.tipoNumero],['Número',d.numero],['Complemento',d.complemento],['Referencia catastral',d.refCatastral],['Código postal',d.cp],['Municipio',d.municipio],['Provincia',d.provincia]];
 const tb=(cab,filas)=>tablaRes(cab,filas.map(r=>'<tr>'+r.map((c,i)=>'<td class="'+(Array.isArray(cab[i])?cab[i][1]:'')+'">'+esc(c)+'</td>').join('')+'</tr>').join(''));
 let cu;
 if(sub==='censo'){const c=C.censo;cu=c?cenKV('Datos identificativos del contribuyente',[['NIF',c.nif],['Razón social',c.razon],['Anagrama comercial',c.anagrama],['Administración del domicilio fiscal',c.delegacion],['Fecha de constitución',c.constitucion],['Obligado a notificaciones electrónicas',c.notificaciones],['Suscrito voluntariamente a notificaciones electrónicas',c.suscrito]])
   +cenKV('Suministro inmediato de información (SII) · situación en el censo',[['Situación',c.sii.situacion],['Fecha de situación',c.sii.fecha],['Obligación mensual IVA',c.sii.obligacion],['Fecha alta efectiva',c.sii.alta],['Fecha baja efectiva',c.sii.baja]])+cenKV('Domicilio fiscal',dom(c.fiscal))+cenKV('Domicilio social',dom(c.social)):sin}
 else if(sub==='actividades')cu=C.actividades?.length?ngCaja('Relación de actividades',tb([['Sección','l'],['Epígrafe','l'],['Denominación','l'],'Estado','Desde'],C.actividades.map(a=>[a.seccion,a.epigrafe,a.denominacion,a.estado,a.desde]))):sin;
 else if(sub==='situacion')cu=C.situacion?ngCaja('Situación tributaria · estado '+esc(C.situacion.estado||'—'),C.situacion.filas.length?tb([['Impuesto','l'],'Casilla',['Concepto','l'],'Marca','Fecha'],C.situacion.filas.map(f=>[f.seccion,f.casilla,f.concepto,f.marca,f.fecha])):'<div class="mut">No se han leído casillas marcadas.</div>'):sin;
 else if(sub==='participes')cu=C.participes?.length?ngCaja('Socios / partícipes',tb([['NIF','l'],['Apellidos y nombre / razón social','l'],'Estado','% partic.','% atrib.','Tipo'],C.participes.map(x=>[x.nif,x.nombre,x.estado,fmt(x.pct),fmt(x.atrib),x.tipo]))+'<div class="mut" style="margin-top:6px">Total % de participación (altas): <b>'+fmt(C.participes.filter(x=>x.estado==='Alta').reduce((s,x)=>s+x.pct,0))+' %</b></div>'):sin;
 else if(sub==='obligaciones')cu=C.obligaciones?.length?ngCaja('Mis obligaciones tributarias',tb([['Obligación','l'],'Periodicidad','Alta','Baja','Última modif.','Estado'],C.obligaciones.map(o=>[o.descripcion,o.periodicidad,o.alta,o.baja,o.modif,o.estado]))):sin;
 else cu=C.representantes?.length?ngCaja('Mis representantes',tb([['NIF','l'],['Apellidos y nombre','l'],'Situación','Tipo','Fecha'],C.representantes.map(x=>[x.nif,x.nombre,x.situacion,x.tipo,x.fecha]))):sin;
 const docs=Object.entries(C.docs||{}).map(([k,d])=>CEN_NOMBRE[k]+': '+esc(d.nombre)+' ('+esc(d.fecha)+')').join(' · ');
 return '<div class="mar"><div class="mtop"><b>DATOS IDENTIFICATIVOS Y CENSALES</b><span>Consulta de la AEAT · '+esc(e.nombre)+'</span></div>'
  +'<label class="nomdrop" id="cenDrop" for="cenFile"><b>Deja aquí los PDF de la consulta de la AEAT</b><span>Mis datos censales · Relación de actividades · Situación tributaria · Obligaciones · Representantes · Socios/partícipes · puedes soltar varios · se leen en este equipo</span><input type="file" id="cenFile" accept=".pdf,application/pdf" multiple></label>'
  +'<div class="row" style="margin:0 18px 8px;gap:6px;flex-wrap:wrap">'+SUBS.map(k=>'<span class="ch '+(k===sub?'on':'')+'" data-cen="'+k+'">'+CEN_NOMBRE[k]+'</span>').join('')+'</div>'+cu
  +(docs?ngNota('Documentos leídos · '+docs):'')+'</div>'}
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='cenFile'&&t.files&&t.files.length){const f=[...t.files];t.value='';cenAviso(cargarCenso(f))}});
Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-cen]');if(t){ui.cenSub=t.dataset.cen;render()}});
Acc.on('dragover',ev=>{const z=ev.target.closest&&ev.target.closest('#cenDrop');if(z){ev.preventDefault();z.classList.add('over')}});
Acc.on('dragleave',ev=>{const z=ev.target.closest&&ev.target.closest('#cenDrop');if(z)z.classList.remove('over')});
Acc.on('drop',ev=>{const z=ev.target.closest&&ev.target.closest('#cenDrop');if(!z)return;ev.preventDefault();z.classList.remove('over');if(ev.dataTransfer.files.length)cenAviso(cargarCenso([...ev.dataTransfer.files]))});
MODS.Empresas.t.push('Datos censales');

/* Módulo Registro Mercantil (vacío por ahora; se elige con el selector de módulo de la barra superior) */
nuevoMod('Registro Mercantil',['Inicio'],()=>'<div class="card" style="border:2px solid #1a73e8;background:#e8f0fe;border-radius:16px;padding:18px">Módulo Registro Mercantil: todavía sin contenido.</div>');

function vCopiaSeg(){return '<div class="card" style="border:2px solid #1a73e8;background:#e8f0fe;border-radius:16px;padding:16px"><b>COPIA DE SEGURIDAD</b><p class="mut">Todo queda en este equipo. La copia lleva dentro los usuarios y se abre en otra instalación con el usuario y la contraseña de donde se hizo. Los PDF y los archivos de las tareas no van dentro.</p>'+Copia.panel()+'<p class="mut">«Exportar copia» baja un fichero. «Restaurar copia» sustituye los datos de esta instalación por los de ese fichero.</p></div>'}
