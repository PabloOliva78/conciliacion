const DEFCTAS=[['465.01','Remuneraciones pendientes de pago'],['470.01','H.P. deudora por diversos conceptos'],['4709.01','H.P. deudora por devolución de impuestos'],['4720.0','H.P. IVA soportado','ivaSN'],['4722.00','H.P. IVA soportado intracomunitario','ivaSI'],['4722.01','H.P. IVA soportado DUA (importaciones)','ivaSD'],['473.01','H.P. retenciones y pagos a cuenta'],['473.02','H.P. retenciones y pagos a cuenta'],['473.03','H.P. retenciones y pagos a cuenta'],['473.04','H.P. retenciones y pagos a cuenta'],['473.05','H.P. retenciones y pagos a cuenta'],['4745.01',''],['4750.01','H.P. acreedora por IVA'],['4750.10','H.P. acreedora por IVA'],['4751.01','H.P. acreedora por retenciones'],['4751.02','H.P. acreedora por retenciones'],['4751.04','H.P. acreedora por retenciones'],['476.01','Organismos de la Seguridad Social, acreedores'],['477.0','H.P. IVA repercutido','ivaR'],['640.1','Sueldos y salarios'],['642.1','Seguridad Social a cargo de la empresa'],['631.0','Otros tributos']];
const defCtas=()=>DEFCTAS.map(([n,nom,c])=>({n,nom,contra:c||'man',sel:false}));
// El patrón de la cuenta se analiza una sola vez (se llama una vez por línea del mayor y por cuenta: con decenas de miles de líneas importa).
const AM_N=new Map();
const acctMatch=(cu,n)=>{cu=typeof cu==='string'?cu.trim():String(cu).trim();let P=AM_N.get(n);if(!P){const[g,s]=n.split('.');P={star:n.endsWith('*'),dot:n.includes('.'),pre:n.slice(0,-1),g,sn:/^\d+$/.test(s||'')?+s:NaN};AM_N.set(n,P)}
 if(P.star)return cu.startsWith(P.pre);if(!P.dot)return cu.startsWith(n);if(cu===n)return true;
 const d=cu.indexOf('.')<0?cu:cu.replace(/\./g,'');if(!d.startsWith(P.g))return false;const r=d.slice(P.g.length);return /^\d+$/.test(r)&&!Number.isNaN(P.sn)&&+r===P.sn};
const nrmH=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
function importMayorXlsx(rows){
 const hi=rows.findIndex(r=>{const a=Array.from(r,nrmH);return a.includes('fecha')&&a.some(c=>c.startsWith('cuenta'))});if(hi<0)throw new Error('No encuentro la cabecera (Fecha y Cuenta contable)');
 const H=Array.from(rows[hi],nrmH),S=Array.from(rows[hi+1]||[],nrmH),one=f=>H.findIndex(f),
 iF=one(h=>h==='fecha'),iA=one(h=>h.startsWith('asiento')),iC=one(h=>h==='cuenta contable')>=0?one(h=>h==='cuenta contable'):one(h=>h.startsWith('cuenta')),
 iD=one(h=>h.startsWith('descripcion')||h==='texto');
 let iDeb=-1,iCre=-1,ini=hi+1;
 const ic=H.findIndex(h=>h.includes('contabilidad'));
 if(ic>=0&&S[ic]&&S[ic].startsWith('debito')){iDeb=ic;iCre=S.findIndex((s,i)=>i>ic&&s.startsWith('credito'));ini=hi+2}
 else{const f=w=>{const a=H.map((h,i)=>[h,i]).filter(([h])=>h.startsWith(w));return(a.find(([h])=>h.includes('contabilidad'))||a[0]||[0,-1])[1]};iDeb=f('debito');iCre=f('credito')}
 if(iC<0||iDeb<0||iCre<0)throw new Error('Faltan columnas: cuenta contable, débito o crédito (divisa de contabilidad)');
 const dt=x=>typeof x==='number'?serF(x):/^\d{5}$/.test(String(x).trim())?serF(+x):String(x??'').trim();
 return rows.slice(ini).filter(r=>r[iC]!==undefined&&r[iC]!==''&&dt(r[iF])).map(r=>({fecha:dt(r[iF]),cuenta:String(r[iC]).split('-')[0].trim(),debe:num(r[iDeb]),haber:num(r[iCre]),asiento:String(r[iA]??'').trim(),concepto:String(r[iD]??'').trim()})).filter(r=>r.debe||r.haber)}
// IVA soportado por grupo: nacional (incluye ISP e inversión) = todo salvo intracomunitario y DUA; intracomunitario; DUA (IVA diferido)
const SOPG={ivaSN:g=>!Fam.intra(g)&&!Fam.dua(g),ivaSI:Fam.intra,ivaSD:Fam.dua}; /* nacional = soportado con ISP, sin intracom. ni DUAs; intracom. = solo intracom. (no ISP); DUAs = solo DUAs */
const LIBOP={'Libro IVA soportado nacional':'ivaSN','Libro IVA soportado intracom.':'ivaSI','Libro IVA soportado DUAs':'ivaSD','Libro IVA repercutido':'ivaR'};
const sopGrupo=(L,f)=>sum(L.filter(r=>r.libro==='S'&&!isRet(r.codigo)&&!(CODES[r.codigo]?.t<0)&&f(CODES[r.codigo]?.g)),r=>r.cuota);
const cfgOf=e=>{(e.cfg?.ctas||[]).forEach(a=>{if(a.contra==='ret')a.contra='m111';
  // cuentas 472 creadas antes: 4720.0 con todo el soportado → nacional; 4722.00 y 4722.01 sin importes escritos a mano → intracomunitario y DUA
  if(a.n==='4720.0'&&a.contra==='ivaS')a.contra='ivaSN';
  if(a.n==='640.2'){a.n='642.1';if(a.nom==='Sueldos y salarios')a.nom='Seguridad Social a cargo de la empresa'} // la 640.2 se sustituyó por la 642.1
  // «Modelo 202 a devolver / a pagar» se quitaron: eran del modelo 200
  for(const c of a.cols||[])if(/^Modelo 202 a (devolver|pagar)$/.test(c.tipo))c.tipo=c.tipo.replace('202','200');
  const sinMan=!Object.values(a.man||{}).some(v=>v!=null);
  if(a.n==='4722.00'&&a.contra==='man'&&sinMan){a.contra='ivaSI';if(!a.nom)a.nom='H.P. IVA soportado intracomunitario'}
  if(a.n==='4722.01'&&a.contra==='man'&&sinMan){a.contra='ivaSD';if(!a.nom)a.nom='H.P. IVA soportado DUA (importaciones)'}});return cfgNew(e)};
const cfgNew=e=>e.cfg??={tipo:'pyme',nif:'',ejercicio:'2026',dom:'',act:'',per:'M',sii:false,prorrata:100,notas:'',ctas:defCtas()};
const CONTRA={ivaR:'Libro de IVA repercutido',ivaS:'Libro de IVA soportado',ivaSN:'Libro de IVA soportado (nacional)',ivaSI:'Libro de IVA soportado (intracomunitario)',ivaSD:'Libro de IVA soportado (DUA)',m111:'Modelo 111',m115:'Modelo 115',m123:'Modelo 123',m303:'Modelo 303',m200:'Modelo 200',m202:'Modelo 202',m592:'Modelo 592',m583:'Modelo 583',nom:'Total Devengado (Nóminas)',liq:'Líquido (Nóminas)',ss:'Total Seguridad Social (empresa + trabajador)',man:'Manual',no:'No concilia'};
const NOMK={nom:'dev',ss:'ss',liq:'liq'};const MANUAL=new Set(['man','nom','liq','ss','m200','m202','m592','m583']);const RETM={m111:'Retenciones modelo 111',m115:'Retenciones modelo 115',m123:'Retenciones modelo 123'};
const ACRE=['40','41','465','475','476','477','51','52','17','10','11','12','13','14','15','16','19'],natAcre=n=>ACRE.some(p=>String(n).startsWith(p));
const val=id=>document.getElementById(id)?.value;
function readCfg(e){const c=cfgOf(e);if(document.getElementById('cfgNom')){e.nombre=val('cfgNom').trim()||e.nombre;c.nif=val('cfgNif');c.sigla=val('cfgSig').trim();c.nomNom=val('cfgNN').trim();c.ejercicio=val('cfgEj');c.dom=val('cfgDom');c.act=val('cfgAct');c.prorrata=num(val('cfgPro'));c.notas=val('cfgNot')}}
const PRES_OP=[['obl','Obligatorio'],['dat','Si hay datos'],['no','No presenta']];
// Impuestos que presenta la empresa: cada modelo, Obligatorio / Si hay datos / No presenta (por defecto, Si hay datos; el SII sigue la casilla SII Sí/No)
function presCard(c){const ej=+c.ejercicio||new Date().getFullYear(),v=k=>c.pres?.[k]??(k==='SII'&&c.sii?'obl':'dat');
 const sel=k=>`<select data-cpres="${k}">${PRES_OP.map(([o,t])=>`<option value="${o}" ${v(k)===o?'selected':''}>${t}</option>`).join('')}</select>`;
 const fila=([k,t,s])=>`<tr><td class="l">${t}${s?`<div class="mut">${s}</div>`:''}</td><td>${sel(k)}</td></tr>`;
 const A=[['111','111 Retenciones trabajo'],['115','115 Alquileres'],['123','123 Capital mobiliario'],['303','303 IVA'],['SII','SII','Libros registro emitidas y recibidas, cada mes'],['349','349 Intracomunitarias'],['INT','Intrastat'],['583T',`583 · 3T/${ej}`,'Enero a septiembre, se presenta en noviembre'],['592','592 Envases de plástico','Modelo propio, separado del 583']];
 const B=[['180','180 Alquileres'],['190','190 Retenciones'],['193','193 Capital mobiliario'],['200','200 Sociedades'],['202','202 Pagos fraccionados'],['232','232 Vinculadas'],['583A',`583 · 0A/${ej-1}`,'Enero a diciembre, se presenta en noviembre'],['A22','A22 Plásticos']];
 return`<div class="card"><b>Impuestos que presenta esta empresa</b><div class="mut">Obligatorio: si falta, sale pendiente. Si hay datos: solo se espera si hay importes. No presenta: no se muestra.</div><div class="row" style="align-items:flex-start"><table><tr><th class="l" colspan="2">Mensuales o trimestrales</th></tr>${A.map(fila).join('')}</table><table><tr><th class="l" colspan="2">Anuales</th></tr>${B.map(fila).join('')}</table></div></div>`}
function vCfg(e){
 if(!e)return'<div class="empty">Crea o selecciona una empresa en la pestaña Lista.</div>';const c=cfgOf(e),sw=(a,on,t,l)=>`<span class="ch ${on?'on':''}" data-${a}="${t}">${l}</span>`;
 return`<div class="card"><b>Tipo de empresa</b>${sw('ctipo',c.tipo==='pyme','pyme','Pyme')} ${sw('ctipo',c.tipo==='gran','gran','Gran empresa')}${c.tipo==='gran'?'<div class="note">Gran empresa: IVA mensual y SII obligatorios. Se han fijado solos y puedes cambiarlos.</div>':''}</div>
 <div class="card"><b class="ttl am">Identificación e IVA</b><div class="row"><div>Razón social<br><input id="cfgNom" value="${esc(e.nombre)}" style="width:260px"></div><div>NIF<br><input id="cfgNif" value="${esc(c.nif)}" style="width:130px"></div><div>Sigla (en el nombre de los ficheros)<br><input id="cfgSig" value="${esc(c.sigla||'')}" style="width:90px"></div><div>Nombre en el fichero de nóminas<br><input id="cfgNN" value="${esc(c.nomNom||'')}" placeholder="${esc(e.nombre)}" style="width:240px"></div><div>Ejercicio<br><input id="cfgEj" value="${esc(c.ejercicio)}" style="width:90px"></div><div>Logo de la empresa (sustituye a «Conciliación» en el menú)<br>${c.logo?`<img src="${esc(c.logo)}" alt="Logo" style="height:42px;max-width:200px;object-fit:contain;vertical-align:middle;margin-right:8px"><button id="cfgLogoQ">Quitar logo</button> `:''}<input type="file" id="cfgLogo" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"></div></div>
 <div class="row"><div>Domicilio fiscal<br><input id="cfgDom" value="${esc(c.dom)}" style="width:300px"></div><div>Actividad<br><input id="cfgAct" value="${esc(c.act)}" style="width:220px"></div><div>Prorrata (%)<br><input id="cfgPro" value="${c.prorrata}" style="width:80px"></div></div>
 <div class="row">Periodicidad del IVA ${sw('cper',c.per==='M','M','Mensual')} ${sw('cper',c.per==='T','T','Trimestral')} &nbsp; SII ${sw('csii',c.sii,'1','Sí')} ${sw('csii',!c.sii,'0','No')}</div></div>
 <div class="cfg2"><div class="cfgc"><div class="card"><b>Cuentas contables a conciliar</b>
 <div class="mut">Marca las cuentas que quieres conciliar en esta empresa y escribe su número y su nombre. Con punto (477.0) se busca la cuenta exacta; sin punto (477) o con asterisco (477.*), como prefijo.</div>
 <table style="margin-top:8px"><tr><th class="l">Conciliar</th><th class="l">Cuenta</th><th class="l">Nombre</th><th class="l">Concilia contra</th><th class="l">Naturaleza</th><th></th></tr>
 ${c.ctas.map((a,i)=>`<tr><td class="l"><input type="checkbox" data-csel="${i}" ${a.sel!==false?'checked':''}></td><td class="l"><input data-cn="${i}" value="${esc(a.n)}" placeholder="Número" style="width:90px"></td><td class="l"><input data-cnom="${i}" value="${esc(a.nom)}" placeholder="Nombre de la cuenta" style="width:150px"></td><td class="l"><select data-cidx="${i}">${Object.entries(CONTRA).map(([k,v])=>`<option value="${k}" ${a.contra===k?'selected':''}>${v}</option>`).join('')}</select></td><td class="l"><select data-cnat="${i}"><option value="">Auto</option><option value="D" ${a.nat==='D'?'selected':''}>Deudora</option><option value="A" ${a.nat==='A'?'selected':''}>Acreedora</option><option value="G" ${a.nat==='G'?'selected':''}>Gasto</option><option value="I" ${a.nat==='I'?'selected':''}>Ingreso</option></select></td><td><button class="d" data-cdel="${i}">Quitar</button></td></tr>`).join('')||'<tr><td colspan="6" class="mut">Sin cuentas. Añade una fila o carga tu catálogo.</td></tr>'}</table>
 <div class="row"><button id="ctaAdd">Añadir fila</button><button id="ctaCat">Añadir mi catálogo (${DEFCTAS.length} cuentas)</button></div></div>
 ${centrosCard(e,c)}</div><div class="cfgc">${presCard(c)}</div></div>
 <div class="card"><b>Notas</b><textarea id="cfgNot" rows="3" style="width:100%">${esc(c.notas)}</textarea></div><button class="p" id="cfgGo">Guardar</button>`;
}
/* líneas del libro de IVA del periodo elegido: con ~100.000 líneas, filtrarlas en cada cuenta y cada mes costaba segundos; se guardan mientras no cambien los datos, el nº de líneas ni el periodo */
const LIB_P=new WeakMap();const libroP=e=>{const k=VER_DATOS+'|'+(e.libro||[]).length+'|'+(ui.per||'');let c=LIB_P.get(e);if(!c||c.k!==k){c={k,L:(e.libro||[]).filter(inP)};LIB_P.set(e,c)}return c.L};
/* Modelo 303 en las cuentas de IVA con HP: si sale a compensar (negativo) va a la deudora (470.01, en positivo); si sale a ingresar (positivo) va a la acreedora (4750.01); en la otra cuenta queda 0 */
const por303=(e,a,v)=>{if(v==null||a.contra!=='m303')return v;return cuenta(e,a).ac?(v>0?v:0):(v<0?-v:0)};
const MOV_P=new WeakMap();const movP=all=>{const k=VER_DATOS+'|'+all.length+'|'+(ui.per||'');let c=MOV_P.get(all);if(!c||c.k!==k){c={k,M:all.filter(inP)};MOV_P.set(all,c)}return c.M};
function ctaCalc(e,c){
 const C=cuenta(e,c),M=movP(C.all);let of,L;
 /* cuentas acreedoras que concilian contra la nómina (465 líquido, 476 Seguridad Social): lo que se compara con la nómina es lo devengado en el periodo (el haber), no el saldo, que queda a cero cuando se paga */
 const sc=NOMK[c.contra]&&C.ac?sum(M,r=>+r.haber||0):C.saldo(M);
 if(c.contra!=='no')L=libroP(e);
 if(c.contra==='no')return{M,sc,of:null,dif:null}; // «No concilia»: solo se ve el saldo contable
 if(c.contra==='ivaR')of=calc(e,L,[]).rep;else if(c.contra==='ivaS')of=calc(e,L,[]).sop;
 else if(SOPG[c.contra])of=sopGrupo(L,SOPG[c.contra]);
 else if(MODEL_KEYS.includes(c.contra)){const ps=ui.per?[ui.per]:meses(e).filter(p=>p!=='sin fecha'),X=ps.map(p=>por303(e,c,c.contra==='m303'?m303Neto(e,p):modelAmount(e,c.contra,p).oficial)).filter(v=>v!=null);of=X.length?sum(X,v=>v):((c.man||{})[ui.per||'todo']??null)}
 else{const v=(c.man||{})[ui.per||'todo'];of=v==null?null:v}
 if(NOMK[c.contra]&&e.nom){const k=NOMK[c.contra],X=Object.entries(e.nom).filter(([p])=>!ui.per||perK(p)===ui.per);if(X.length)of=sum(X,([,x])=>x[k]||0)}
 return{M,sc,of,dif:of==null?null:sc-of}}
function vCta(e){
 const c=cfgOf(e);if(!c.ctas.some(a=>a.sel!==false&&a.n))return'<div class="empty">Elige las cuentas a conciliar en Empresas: doble clic en la empresa.</div>';
 return`<div class="mut">${c.tipo==='gran'?'Gran empresa':'Pyme'} · IVA ${c.per==='M'?'mensual':'trimestral'}${c.sii?' · SII':''}. Saldo contable = movimientos del periodo en su naturaleza. Diferencia = contabilidad − oficial.</div>
 <table style="margin-top:8px"><tr><th class="l">Cuenta</th><th class="l">Concilia contra</th><th>Saldo contable</th><th>Importe oficial</th><th>Diferencia</th><th class="l">Estado</th></tr>
 ${c.ctas.map((a,i)=>{if(a.sel===false||!a.n)return'';const r=ctaCalc(e,a),id='k'+a.n;return`<tr class="rw" data-x="${id}"><td class="l">${esc(a.n)} ${esc(a.nom)}</td><td class="l">${CONTRA[a.contra]}</td><td>${fmt(r.sc)}</td><td>${MANUAL.has(a.contra)&&!(NOMK[a.contra]&&e.nom&&Object.keys(e.nom).some(p=>!ui.per||perK(p)===ui.per))?`<input data-cman="${i}" value="${r.of==null?'':r.of}" style="width:110px;text-align:right">`:(a.contra==='no'?'—':fmt(r.of))}</td>${r.dif==null?'<td>—</td>':dc(r.dif)}<td class="l">${badgeConc(r.dif,a.contra==='no')}</td></tr>
 ${ui.open[id]?`<tr class="x"><td colspan="6"><div class="ibox"><table><tr><th>Fecha</th><th>Cuenta</th><th>Debe</th><th>Haber</th><th class="l">Concepto</th></tr>${r.M.slice(0,40).map(m=>`<tr><td>${esc(m.fecha)}</td><td>${esc(m.cuenta)}</td><td>${fmt(m.debe)}</td><td>${fmt(m.haber)}</td><td class="l">${esc(m.concepto)}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">Sin asientos de esta cuenta en el periodo</td></tr>'}</table></div></td></tr>`:''}`}).join('')}</table>`;
}
const MODS={Empresas:{t:['Lista','Ejecutar tareas','Configurar']},Datos:{t:['Mayor','Códigos D365','Nóminas']},'Nóminas':{t:['Cargar','Resumen anual']},'Libros IVA':{t:['Repercutido','Soportado','Dif. códigos']},'Libros agregados SII':{t:['Emitidas y recibidas']},'Conciliación':{t:['IVA','Por mes','Retenciones','Cuadro anual','SII frente a libros']},'Cuentas contables':{t:['Cuentas']},Autoliquidaciones:{t:['111','115','123','200','202','303','349','583','592']},Presentados:{t:['Importes','Documentos PDF']},Informativas:{t:['180','190','193','232','A22','Intrastat']},'Auditoría':{t:['Materialidad','Pruebas y muestra','Conclusión']},Ajustes:{t:['General']}};
const selCtas=e=>cfgOf(e).ctas.filter(a=>a.sel!==false&&a.n);
/* Colores de las pestañas de cuentas (14/12/2026, elegidos por el usuario): a azul, y amarillo, v verde, o naranja, r rojo, p violeta (631); el resto, gris. */
const grupoCta=n=>/^(465|476|640|642)\./.test(n)?'a':/^(470|4720|4722|4750|477)\./.test(n)?'y':/^473\./.test(n)?'v':/^(4709|4752)\./.test(n)?'o':/^4751\./.test(n)?'r':/^631\./.test(n)?'p':'n';
const tabsOf=e=>ui.mod==='Cuentas contables'?(e?selCtas(e).map(a=>a.n):[]):MODS[ui.mod].t;
const RTIPOS=['','Debe','Haber','Suma','Resta','Saldo cuenta','Saldo del mes','Acumulado','Importe de nómina','Modelo 111','Modelo 115','Modelo 123','Modelo 303','Modelo 303 a compensar','Modelo 303 a pagar','Modelo 200','Modelo 200 a pagar','Modelo 200 a devolver','Modelo 202','Libro IVA soportado nacional','Libro IVA soportado intracom.','Libro IVA soportado DUAs','Libro IVA repercutido','Modelo 583','Modelo 592','Fórmula del mes'],RNOM={dev:'Total devengado',liq:'Líquido',ss:'Total Seguridad Social'};
const FORM_OK=/^[+-]?C\d+([+-]C\d+)*$/;
const evalF=(f,v)=>{f=String(f||'').toUpperCase().replace(/\s+/g,'');if(!FORM_OK.test(f))return null;let t=0;for(const m of f.matchAll(/([+-]?)C(\d+)/g))t+=(m[1]==='-'?-1:1)*(v[+m[2]-1]||0);return Math.round(t*100)/100};
const anioSig=p=>String(p).replace(/^\d{4}/,y=>String(+y+1));
/* columnas del resumen en las que se puede escribir encima: la de nómina, la del modelo 200 y las de libros de IVA (lo escrito se guarda en la cuenta) */
/* 4750.01 de Herogra Fertilizantes: esos tres meses no se muestran en la columna del 303 (17/12/2026); los impuestos presentados no se tocan */
function sin303(e,a,pm){return /HEROGRA FERTILIZANTES/i.test(e.nombre||'')&&a.n==='4750.01'&&['2020-12','2021-01','2021-06'].includes(String(pm))}
const manK=c=>c.tipo==='Modelo 115'?'m115':/^Modelo 303/.test(c.tipo)?'m303'+(c.tipo.endsWith('compensar')?'c':c.tipo.endsWith('pagar')?'p':''):c.tipo==='Importe de nómina'?c.nomi:c.tipo==='Modelo 200'?'m200':c.tipo==='Modelo 200 a pagar'?'m200p':c.tipo==='Modelo 200 a devolver'?'m200d':LIBOP[c.tipo]?'lib_'+LIBOP[c.tipo]:'';
/* en las cuentas 4709 (deudora por devolución) el modelo 200 a devolver se enseña siempre en positivo */
const positivo=(a,t,v)=>v!=null&&(t==='Modelo 200 a devolver'||(t==='Modelo 200'&&/^4709/.test(a.n)))?Math.abs(v):v;
const mesSig=p=>{if(/^\d{4}$/.test(p))return String(+p+1);let q=p.match(/^(\d{4})-T(\d)$/);if(q){let y=+q[1],n=+q[2]+1;if(n>4){n=1;y++}return y+'-T'+n}let[y,m]=p.split('-').map(Number);m++;if(m>12){m=1;y++}return y+'-'+String(m).padStart(2,'0')};
function ctaRes(e,a){
 const cols=a.cols||[],C=cuenta(e,a),all=C.all;
 const nat=e.cfg&&e.cfg.tipo==='gran'?'mes':'trim',G=(a.contra==='m202'?'':a.rper)||nat,kOf=G==='ano'?m=>m.slice(0,4):G==='trim'?m=>m.slice(0,4)+'-T'+Math.ceil(+m.slice(5)/3):m=>m,keyR=G===nat?(r=>perK(mes(r.fecha))):(r=>{const m=mes(r.fecha);return m==='sin fecha'?m:kOf(m)});
  let ps;if(G===nat)ps=meses(e).filter(p=>p!=='sin fecha');else{const S=new Set();for(const r of e.mayor||[])S.add(mes(r.fecha));for(const r of e.libro||[])S.add(mes(r.fecha));Object.keys(e.nom||{}).forEach(k=>S.add(k));ps=[...new Set([...S].filter(m=>/^\d{4}-\d{2}$/.test(m)).map(kOf))].sort()}
  const nomG=k=>{const X=Object.entries(e.nom||{}).filter(([p])=>(G===nat?perK(p):kOf(p))===k);return X.length?{dev:sum(X,([,x])=>x.dev),ss:sum(X,([,x])=>x.ss),liq:sum(X,([,x])=>x.liq||0)}:null};
  const nkeys=meses(e).filter(p=>p!=='sin fecha'),modG=(t,pm)=>{const f=(t==='Modelo 303 a compensar'||t==='Modelo 303 a pagar')?(q=>{const v=m303Neto(e,q);return v==null?null:t==='Modelo 303 a pagar'?(v>0?v:0):(v<0?-v:0)}):(q=>modelAmount(e,MODOP[t],q).oficial);if(G===nat)return f(pm);if(G==='mes')return null;const L=nkeys.filter(nk=>(G==='ano'?String(nk).slice(0,4):kOf(String(nk)))===pm).map(f).filter(v=>v!=null);return L.length?L.reduce((s,v)=>s+v,0):null};
  let LB;const libG=pm=>{if(!LB){LB=new Map();for(const r of e.libro||[]){const k=keyR(r);let x=LB.get(k);if(!x)LB.set(k,x=[]);x.push(r)}}return LB.get(pm)||[]};
  const pref=r=>String(r.asiento||'').toUpperCase(),acc={},sal={};
 const net=C.net;
 const smI=cols.findIndex(x=>x.tipo==='Saldo del mes'),smJ=smI>=0?smI:cols.findIndex(x=>/(saldo.*(mes|mensual))|(mensual)/i.test(x.nom||'')&&x.tipo!=='Saldo cuenta'),smK=smJ>=0?smJ:(()=>{const sc=cols.findIndex(x=>x.tipo==='Saldo cuenta');return sc>0&&['Fórmula del mes','Saldo del mes'].includes(cols[sc-1].tipo)?sc-1:-1})();
 const rows=ps.map(p=>{const vals=cols.map((c,i)=>{
   const sg=String(c.sig||'').toUpperCase().split(/[\s,;]+/).filter(Boolean),pm=c.mov==='sig'?mesSig(p):c.mov==='ano'?anioSig(p):p,
   pool=all.filter(r=>keyR(r)===pm&&(!sg.length||sg.some(s=>pref(r).startsWith(s)))),d=sum(pool,r=>r.debe),h=sum(pool,r=>r.haber),t=c.tipo;
   if(t==='Debe')return d;if(t==='Haber')return h;if(t==='Suma')return d+h;if(t==='Resta')return-(d+h);
   if(t==='Saldo del mes')return sum(pool,net);
   if(t==='Saldo cuenta'&&smK>=0)return null;
   if(t==='Saldo cuenta'){sal[i]=(sal[i]??sum(all.filter(r=>keyR(r)<ps[0]),net))+sum(pool,net);return sal[i]}
   if(t==='Acumulado')return null;
   if(t==='Acumulado_old'){acc[i]=(acc[i]||0)+sum(pool,net);return acc[i]}
   const man=((a.nomMan||{})[manK(c)]||{})[pm];if(man!=null)return positivo(a,t,man); // nomMan: escrito a mano en el resumen; manda sobre el Excel de la nómina y sobre lo presentado
   if(t==='Importe de nómina'){const x=nomG(pm);return x&&c.nomi?x[c.nomi]:null}
   if(LIBOP[t]){const L=libG(pm);return L.length?(LIBOP[t]==='ivaR'?calc(e,L,[]).rep:sopGrupo(L,SOPG[LIBOP[t]])):null}
    if(t==='Modelo 200 a devolver'||t==='Modelo 200 a pagar'){const v=modG('Modelo 200',pm);return v==null?null:t==='Modelo 200 a pagar'?(v>0?v:0):(v<0?-v:0)} // 200: positivo = a pagar, negativo = a devolver
    if(t==='Modelo 200')return positivo(a,t,modG(t,pm));
    if(/^Modelo 303/.test(t)&&sin303(e,a,pm))return null;
    if(t==='Modelo 303 a compensar'||t==='Modelo 303 a pagar'||MODOP[t])return modG(t,pm); // a compensar (resultado negativo) y a pagar (positivo)
   
   return null});
  cols.forEach((c,i)=>{if(c.tipo==='Fórmula del mes'){const v=evalF(c.form,vals);vals[i]=v}});
  /* 4751.02: solo los periodos con movimientos en la cuenta; lo presentado sin apuntes no cuenta ni se acumula (17/12/2026) */
  if(a.n==='4751.02'&&!cols.some((c,i)=>!/^Modelo|^Saldo cuenta|^Acumulado/.test(c.tipo)&&!/^dif/i.test(c.nom||'')&&Math.abs(vals[i]||0)>0.004))return null;
  cols.forEach((c,i)=>{if(c.tipo==='Acumulado'){let s=cols.findIndex((x,j)=>j!==i&&/^dif/i.test(x.nom||''));if(s<0)s=i-1;let v=s>=0?(vals[s]||0):0;
    /* 4751.01: suma todas las columnas DIF que tiene pegadas a su izquierda (prof. y nóminas) */
    if(a.n==='4751.01'&&i>0&&/^dif/i.test(cols[i-1].nom||'')){v=0;for(let j=i-1;j>=0&&/^dif/i.test(cols[j].nom||'');j--)v+=vals[j]||0}
    acc[i]=(acc[i]||0)+v;vals[i]=acc[i]}});
  if(smK>=0)cols.forEach((c,i)=>{if(c.tipo==='Saldo cuenta'){sal[i]=(sal[i]||0)+(vals[smK]||0);vals[i]=sal[i]}});
  return{p,vals}}).filter(Boolean);
 /* solo salen los periodos con movimientos: de la cuenta, o con algún importe en una columna (nómina, modelo, libro…); los saldos arrastrados no cuentan */
 const conMov=new Set(all.map(keyR));
 return{cols,rows:rows.filter(r=>a.n==='4751.02'||conMov.has(r.p)||r.vals.some((v,i)=>!['Saldo cuenta','Acumulado'].includes(cols[i].tipo)&&Math.abs(v||0)>0.004)),G,nat}}
function vResCfg(e,a,ci){
 const cols=a.cols||[];
 const fld=(i,k,h)=>`<input data-rc="${ci}|${i}|${k}" value="${esc(cols[i][k]||'')}" placeholder="${h}" style="width:100%">`;
 return`<details class="card" data-rcd="1" ${ui.rcOpen?'open':''}><summary><b>Columnas del resumen</b> <span class="mut">· ${cols.length} columna${cols.length===1?'':'s'}</span></summary>
 <div style="overflow-x:auto;margin-top:6px"><table style="min-width:640px"><tr><th class="l">Col.</th><th class="l">Nombre</th><th class="l">Siglas de los asientos</th><th class="l">Operación</th><th class="l">Mes de los movimientos</th><th class="l">Nómina / fórmula</th></tr>
 ${cols.map((c,i)=>`<tr><td class="l" style="white-space:nowrap">C${i+1} <button data-rcins="${ci}|${i}|0" title="Insertar una columna nueva ENCIMA de esta">+↑</button><button data-rcins="${ci}|${i}|1" title="Insertar una columna nueva DEBAJO de esta">+↓</button><button class="d" data-rcrm="${ci}|${i}" title="Quitar esta columna">×</button></td><td class="l">${fld(i,'nom','Nombre')}</td><td class="l">${fld(i,'sig','Todas')}</td><td class="l"><select data-rc="${ci}|${i}|tipo">${RTIPOS.map(t=>`<option ${c.tipo===t?'selected':''}>${t}</option>`).join('')}</select></td><td class="l"><select data-rc="${ci}|${i}|mov"><option value="">el mismo mes</option><option value="sig" ${c.mov==='sig'?'selected':''}>el mes siguiente</option><option value="ano" ${c.mov==='ano'?'selected':''}>el año siguiente</option></select></td><td class="l">${c.tipo==='Importe de nómina'?`<select data-rc="${ci}|${i}|nomi"><option value=""></option>${Object.entries(RNOM).map(([k,v])=>`<option value="${k}" ${c.nomi===k?'selected':''}>${v}</option>`).join('')}</select>`:c.tipo==='Fórmula del mes'?fld(i,'form','C1+C2-C3'):'<span class="mut">—</span>'}</td></tr>`).join('')}</table>
 </div>${a.contra==='m202'?'':`<div class="row" style="margin:6px 0"><label><b>Periodo del resumen</b> <select data-rper="${ci}"><option value=""${a.rper?'':' selected'}>Según la empresa (${e.cfg&&e.cfg.tipo==='gran'?'meses':'trimestres'})</option><option value="mes"${a.rper==='mes'?' selected':''}>Meses</option><option value="trim"${a.rper==='trim'?' selected':''}>Trimestres</option><option value="ano"${a.rper==='ano'?' selected':''}>Años</option></select></label></div>`}
  <div class="row"><button data-rcadd="${ci}">+ columna</button>${MODOS_LIB[a.contra]?`<button data-ispgen="${ci}" title="Crea en el mayor las líneas que están en el libro de IVA soportado y no en esta cuenta, y su liquidación">Completar  desde el libro IVA</button>`:''}<button class="d" data-rcdel="${ci}" ${cols.length?'':'disabled'}>− columna</button></div>
 <div class="mut">Siglas: prefijo del número de asiento (vacío = todos). Suma = debe + haber; Resta = −(debe + haber). Saldo cuenta y Acumulado van sumando mes a mes según la naturaleza de la cuenta. Saldo del mes = movimiento neto del mes con el mismo signo que Saldo cuenta (acreedora: haber − debe; deudora: debe − haber). Fórmula: C1+C2-C3 con las columnas del mismo mes.</div></details>`}
function vResTabla(e,a){
 const R=ctaRes(e,a);if(!R.cols.length)return'<div class="empty">Añade columnas con «+ columna» en «Columnas del resumen».</div>';
 const tot=R.cols.map((c,i)=>['Debe','Haber','Suma','Resta','Saldo del mes','Importe de nómina','Modelo 111','Modelo 115','Modelo 123','Modelo 303','Modelo 303 a compensar','Modelo 303 a pagar','Modelo 200','Modelo 200 a pagar','Modelo 200 a devolver','Modelo 202','Libro IVA soportado nacional','Libro IVA soportado intracom.','Libro IVA soportado DUAs','Libro IVA repercutido','Modelo 583','Modelo 592','Fórmula del mes'].includes(c.tipo)?sum(R.rows,r=>r.vals[i]||0):null);
 /* zonas de color por tipo de columna: Debe naranja, Haber azul, Saldo del mes verde (solo relleno), Saldo cuenta y Acumulado amarillo, Modelo rojo; columnas seguidas del mismo tipo forman un solo cuadro */
  const zn=R.cols.map(c=>/^Modelo /.test(c.tipo)?'m':({'Debe':'d','Haber':'h','Saldo del mes':'s','Saldo cuenta':'c','Acumulado':'a'})[c.tipo]||''),zc=(i,ri)=>{const z=zn[i];return z?' z z'+z+(zn[i-1]!==z?' zf':'')+(zn[i+1]!==z?' zl':'')+(ri===0?' zt':'')+(ri===R.rows.length-1?' zb':''):''};
 return`<table class="res"><tr><th class="l">Periodo</th>${R.cols.map((c,i)=>`<th>${esc(c.nom||'Col. '+(i+1))}</th>`).join('')}</tr>
 ${R.rows.map((r,ri)=>`<tr class="rw${/-(12|T4)$/.test(r.p)?' fa':''}" ${ui.per===r.p?'style="outline:2px solid #1a73e8"':''}><td class="l">${perName(r.p)}</td>${r.vals.map((v,i)=>{const k=MODOP[R.cols[i].tipo],pm=R.cols[i].mov==='sig'?mesSig(r.p):R.cols[i].mov==='ano'?anioSig(r.p):r.p,cz=zc(i,ri),cl=cz?' class="'+cz.trim()+'"':'';const c=R.cols[i],mk=manK(c);if(mk){const man=((a.nomMan||{})[mk]||{})[pm]!=null,de=/^m\d/.test(mk)?'de los impuestos presentados':mk.startsWith('lib_')?'del libro de IVA':'del Excel de la nómina';return`<td${cl} contenteditable="true" spellcheck="false" data-nomg="${esc(a.n)}|${mk}|${pm}" data-v="${v==null?'':v}" title="${man?'Escrito a mano. Ponga 0 para volver a lo '+de:'Viene '+de+'. Se puede escribir encima'}">${v==null?'—':fmt(v)}</td>`}return k&&R.G===R.nat?`<td${cl} contenteditable="true" spellcheck="false" data-mod="${k}|${pm}">${v==null?'—':fmt(v)}</td>`:`<td${cl}>${v==null?'—':fmt(v)}</td>`}).join('')}</tr>`).join('')||'<tr><td colspan="9" class="mut">Sin periodos cargados</td></tr>'}
 <tr class="tt"><td class="l"><b>Total</b></td>${tot.map(v=>`<td><b>${v==null?'—':fmt(v)}</b></td>`).join('')}</tr></table>`}
const fkey=f=>{const m=String(f).match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);return m?m[3]+m[2].padStart(2,'0')+m[1].padStart(2,'0'):'0'};
const IX_M=new WeakMap();const ixMayor=e=>{const k=VER_DATOS+'|'+e.mayor.length;let c=IX_M.get(e);if(!c||c.k!==k){c={k,m:new Map(e.mayor.map((r,i)=>[r,i]))};IX_M.set(e,c)}return c.m};
function extracto(e,a,R){
 const C=cuenta(e,a),net=C.net;
 let s=ui.per?sum(C.all.filter(r=>mes(r.fecha)!=='sin fecha'&&perK(mes(r.fecha))<ui.per),net):0;
 const M=R.M.map((m,i)=>[m,i,fkey(m.fecha)]).sort((x,y)=>x[2]<y[2]?-1:x[2]>y[2]?1:x[1]-y[1]).map(x=>x[0]),ini=s; // la clave de fecha se calcula una vez por asiento, no en cada comparación
 const ix=ixMayor(e),ed=(m,k,v,c)=>`<td${c?' class="'+c+'"':''} contenteditable="true" spellcheck="false" data-ed="${ix.get(m)}|${k}">${v}</td>`;
 const lim=ui.tablaTodo&&ui.tablaTodo['ext-'+a.n]?Infinity:200;const filas=M.map((m,ii)=>{s+=net(m);if(ii>=lim)return'';return`<tr>${ed(m,'fecha',esc(fes(m.fecha)))}${ed(m,'asiento',esc(m.asiento))}${ed(m,'concepto',esc(m.concepto),'l')}${ed(m,'debe',fmt(m.debe))}${ed(m,'haber',fmt(m.haber))}<td data-sdo="1" title="Doble clic para poder quitar este asiento">${fmt(s)}</td><td class="c-x"><button data-mrx="${ix.get(m)}" title="Quitar este asiento del extracto">✕</button></td></tr>`});
 const T=Tabla.tope('ext-'+a.n,filas,200);
 const pie=`<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px">${T.nota.replace('margin:0 0 6px','margin:0')}<button data-addm="${cfgOf(e).ctas.indexOf(a)}" title="Añade una línea a mano a esta cuenta; luego se edita como las demás">Añadir línea</button></div>`;
 return`<table class="ext xoc"><tr><th>Fecha</th><th>Asiento</th><th class="l">Concepto</th><th>Debe</th><th>Haber</th><th>Saldo</th><th></th></tr>${ui.per?`<tr><td colspan="5" class="l mut">Saldo inicial (periodos anteriores)</td><td>${fmt(ini)}</td><td class="c-x"></td></tr>`:''}${T.filas.join('')||'<tr><td colspan="7" class="mut">Sin asientos en el periodo</td></tr>'}</table>${pie}`}
/* Completar desde el libro de IVA soportado (14/12/2026). Cuenta 4720.0 (todo el soportado nacional, ISP incluido; solo si el asiento no está), 4722.00 (intracomunitarias) y 4722.01 (DUAs): por cada línea del libro del grupo de la cuenta (cuota distinta de 0) cuyo asiento no esté en la cuenta, crea una línea en el DEBE con asiento, fecha y cuota del libro. En 4722.xx, si el asiento está pero a cero (debe y haber que se anulan), quita esas líneas que se anulan y crea la del debe. Después, por cada mes, una línea en el HABER (liquidación) por la suma de lo creado, con el MISMO asiento de liquidación que tiene ese mes el ERP (el de la propia cuenta; si no tiene, el de la 4720.0). Todo lo creado lleva gen:true. No duplica: vuelve a mirar el asiento. */
const MODOS_LIB={ivaSN:{g:g=>SOPG.ivaSN(g)&&!Fam.ret(g),nom:'IVA soportado'},ivaSI:{g:SOPG.ivaSI,nom:'intracomunitarias'},ivaSD:{g:SOPG.ivaSD,nom:'DUAs'}};
function planISP(e,a){
 const M=MODOS_LIB[a.contra]||MODOS_LIB.ivaSN,cta=ctaLineas(e,a.n),nA=Asiento.clave,rd=ngR,por={};
 for(const r of cta)(por[nA(r.asiento)]=por[nA(r.asiento)]||[]).push(r);
 const nc={};for(const r of cta)nc[r.cuenta]=(nc[r.cuenta]||0)+1;const cu=Object.keys(nc).sort((x,y)=>nc[y]-nc[x])[0]||a.n;
 const falta=[],vistos=new Set(),quitar=new Set(),tx=a.contra!=='ivaSN';
 for(const r of e.libro||[]){if(r.libro!=='S'||!M.g(CODES[r.codigo]?.g)||Math.abs(num(r.cuota))<0.005)continue;const k=String(r.asiento||'').trim();if(!k)continue;const L=por[nA(k)];
  if(L){if(!tx)continue;const net=rd(L.reduce((s,x)=>s+num(x.debe)-num(x.haber),0));if(Math.abs(net-num(r.cuota))<=0.02)continue;const big=L.filter(x=>Math.abs(num(x.debe)-num(x.haber))>=0.5);if(!big.length||Math.abs(rd(big.reduce((s,x)=>s+num(x.debe)-num(x.haber),0)))>=0.02)continue;big.forEach(x=>quitar.add(x))}
  const kk=k+'|'+r.codigo+'|'+r.base+'|'+r.cuota;if(vistos.has(kk))continue;vistos.add(kk);falta.push({fecha:r.fecha,cuenta:cu,debe:rd(num(r.cuota)),haber:0,asiento:k,concepto:(a.contra==='ivaSN'?(CODES[r.codigo]?.g===GR.isp?'ISP generado desde libro IVA':'Factura generada desde libro IVA'):M.nom+' generado desde libro IVA'),gen:true})}
 const liqDe=ls=>{const liq={};for(const r of ls){if(num(r.haber)&&Asiento.esLiquidacion(r.asiento)){const m=mes(r.fecha);if(!liq[m]||fkey(r.fecha)>fkey(liq[m].fecha))liq[m]={fecha:r.fecha,asiento:Asiento.txt(r.asiento)}}}return liq};
 const liq=liqDe(cta),a0=(cfgOf(e).ctas||[]).find(x=>x.contra==='ivaSN'&&x.n!==a.n),liq0=a0?liqDe(ctaLineas(e,a0.n)):{};
 const porMes={};for(const r of falta){const m=mes(r.fecha);porMes[m]=rd((porMes[m]||0)+r.debe)}
 const liqs=[],sinLiq=[];for(const m of Object.keys(porMes).sort()){const l=liq[m]||liq0[m];if(l)liqs.push({fecha:l.fecha,cuenta:cu,debe:0,haber:porMes[m],asiento:l.asiento,concepto:'Liquidación '+M.nom+' generada',gen:true});else sinLiq.push(m)}
 return{falta,liqs,sinLiq,quitar:[...quitar],nom:M.nom,total:rd(falta.reduce((s,r)=>s+r.debe,0)),meses:Object.keys(porMes).length}}
function aplicarISP(e,a){const P=planISP(e,a),q=new Set(P.quitar);e.mayor=(e.mayor||[]).filter(r=>!q.has(r)).concat(P.falta,P.liqs);return P}
function vCtaOne(e,a){
 const r=ctaCalc(e,a),ps=meses(e),sp=ui.per,man=MANUAL.has(a.contra),
 rows=ps.map(p=>{ui.per=p;const x=ctaCalc(e,a);return`<tr><td class="l">${perName(p)}</td><td>${fmt(x.sc)}</td><td>${x.of==null?'—':fmt(x.of)}</td>${x.dif==null?'<td>—</td>':dc(x.dif)}<td class="l">${badgeConc(x.dif,a.contra==='no')}</td></tr>`}).join('');
 ui.per=sp;const R=ctaCalc(e,a);
 return`${vResCfg(e,a,cfgOf(e).ctas.indexOf(a))}<div class="mar"><div class="mtop"><b>${esc(a.n)} · ${esc(a.nom)}</b><span>Concilia contra: ${CONTRA[a.contra]}</span><span class="mtag">${sp?perName(sp):'Todo el periodo'}</span></div>
 ${man&&R.of==null?'<div class="mut" style="margin:6px 4px">Importe oficial manual del periodo: <input data-cman="${cfgOf(e).ctas.indexOf(a)}" value="" style="width:110px;text-align:right"></div>':''}
 <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:10px"><div style="flex:1 1 0;min-width:0"><div class="mkt">EXTRACTO</div><div class="mk" style="margin:0"><div><small>SALDO CONTABLE</small><b>${fmt(cuenta(e,a).saldo(R.M))}</b></div><div><small>DEBE</small><b>${fmt(sum(R.M,r=>+r.debe||0))}</b></div><div><small>HABER</small><b>${fmt(sum(R.M,r=>+r.haber||0))}</b></div></div></div><div style="flex:1 1 0;min-width:0"><div class="mkt">RESUMEN POR PERIODO</div><div class="mk" style="margin:0"><div><small>SALDO CONTABLE</small><b>${fmt(R.sc)}</b></div><div><small>IMPORTE OFICIAL</small><b>${R.of==null?'—':fmt(R.of)}</b></div><div class="${fuera(R.dif)?'bad':''}"><small>DIFERENCIA</small><b>${R.dif==null?'—':fmt(R.dif)}</b></div></div></div></div>
 <div class="dos dosc"><div class="mc fixh"><h4>Extracto (${R.M.length})</h4>${extracto(e,a,R)}</div>
 <div class="mc fixh"><h4>Resumen por periodo</h4>${vResTabla(e,a)}</div></div>
</div>
`}
