const CAS={
 m111:{n:'111',t:'Retenciones e ingresos a cuenta · Trabajo y actividades económicas',rows:[{s:'Rendimientos del trabajo'},{k:'t',c:'01 · 02 · 03',x:'Dinerarios'},{k:'te',c:'04 · 05 · 06',x:'En especie'},{s:'Rendimientos de actividades económicas'},{k:'a',c:'07 · 08 · 09',x:'Dinerarios'},{k:'ae',c:'10 · 11 · 12',x:'En especie'}],tot:'28',ded:'29',res:'30'},
 m115:{n:'115',t:'Retenciones e ingresos a cuenta · Arrendamientos de inmuebles urbanos',rows:[{k:'r',c:'01 · 02 · 03',x:'Rentas satisfechas'}],tot:'03',ded:'04',res:'05'},
 m123:{n:'123',t:'Retenciones e ingresos a cuenta · Rendimientos del capital mobiliario y rentas'
 ,hdr:['Número de rentas','Base de retenciones e ingresos a cuenta','Retenciones e ingresos a cuenta'],rows:[{k:'d',c:'01 · 04 · 07',x:'Dividendos y otras rentas de participación en fondos propios'},{k:'r',c:'02 · 05 · 08',x:'Resto de rentas'}],totC:['03','06','09'],totX:'Totales',
 pre:[{c:'10',x:'Ingresos de ejercicios anteriores',f:'x10'},{c:'11',x:'Regularización',f:'x11'}],sum:{c:'12',x:'Suma de retenciones e ingresos a cuenta y regularización ([09] + [11])',add:'x11'},ded:'13',res:'14'}};
const casR=def=>def.rows.filter(r=>r.k);
const MODELOS={
 '111':{op:'Modelo 111',tit:'MODELO 111',pres:{sum:['retN','retP']},cols:[['base','Base imponible','02+05'],['retN','Retenciones nóminas','03+06'],['baseP','Bases profesionales','08'],['retP','Retenciones profesionales','09']]},
 '115':{op:'Modelo 115',tit:'MODELO 115',pres:{sum:['ret']},cols:[['base','Bases alquileres','02'],['ret','Retenciones alquileres','03']]},
 '123':{op:'Modelo 123',tit:'MODELO 123',pres:{sum:['ret']},cols:[['based','Base dividendos','04'],['retd','Retenciones dividendos','07'],['baser','Base resto de rentas','05'],['retr','Retenciones resto de rentas','08'],['base','Base total','06'],['ret','Retenciones total','09']]},
 '180':{tit:'MODELO 180',desc:'Retenciones sobre alquileres · Resumen anual',cols:[['base','Bases alquileres','02'],['ret','Retenciones alquileres','03']]},
 '190':{tit:'MODELO 190',desc:'Retenciones del trabajo y de actividades económicas · Resumen anual',cols:[['base','Percepciones','02'],['retN','Retenciones e ingresos a cuenta','03']]},
 '193':{tit:'MODELO 193',desc:'Retenciones del capital mobiliario · Resumen anual',cols:[['base','Bases intereses y dividendos','02'],['ret','Retenciones intereses','03']]},
 '200':{op:'Modelo 200',tit:'MODELO 200 · IS',desc:'Impuesto sobre Sociedades · Declaración anual',pres:{fn:'is200'},cols:[['cuota','Cuota íntegra','00562'],['res','A devolver / a ingresar','00621']]},
 '202':{op:'Modelo 202',tit:'MODELO 202',desc:'Impuesto sobre Sociedades · Pagos fraccionados',pres:{fn:'pf202'},tipo:'p202',cols:[['res','A devolver / a ingresar','34']]},
 '232':{tit:'MODELO 232',desc:'Operaciones vinculadas y paraísos fiscales',cols:[['ing','Total ingresos','ING'],['pag','Total pagos','PAG'],['nreg','Nº registros','NREG']]},
 '303':{op:'Modelo 303',tit:'MODELO 303',pres:{sum:['liq']},cols:[['res','Resultado IVA','46'],['adu','IVA aduanas','77'],['comp','IVA compensar','110'],['apl','Cuotas compensar aplicadas','78'],['c87','Cuotas a compensar posteriores','87'],['liq','Resultado liquidación','71']]},
 '349':{tit:'MODELO 349',desc:'Declaración recapitulativa de operaciones intracomunitarias',cols:[['imp','Importe operaciones','02'],['E','Entregas','clave E'],['A','Adquisiciones','clave A'],['S','Servicios prestados','clave S'],['I','Servicios adquiridos','clave I'],['rect','Importe rectificaciones','04']]},
 '583':{op:'Modelo 583',tit:'MODELO 583',desc:'Impuesto sobre el valor de la producción de energía eléctrica',tipo:'p583',pres:{sum:['res']},cols:[['base','Base imponible',''],['cuota','Cuota íntegra',''],['pagos','Pagos fraccionados anteriores',''],['res','A ingresar / devolver','']]},
 '592':{op:'Modelo 592',tit:'MODELO 592',desc:'Impuesto especial sobre los envases de plástico no reutilizables',pres:{sum:['res']},cols:[['kg','Cantidad kg','2'],['base','Base imponible kg','3'],['cuota','Cuota íntegra','5'],['ded','Deducción','6'],['res','Total a ingresar','8']]},
 A22:{tit:'MODELO A22',desc:'Información de operaciones de seguro',tipo:'pq',cols:[['imp','Importe solicitado','IMP'],['kgV','Kg no reciclado vendido','KGV'],['qV','Unidades vendidas','QV'],['sop','IIEE soportado','SOP']]},
 INT:{tab:'Intrastat',tit:'INTRASTAT',desc:'Estadística de intercambio de bienes entre Estados de la UE',cols:[['exp','Expediciones · importe','EXP'],['kgE','Expediciones · kg','KGE'],['int','Introducciones · importe','INT'],['kgI','Llegadas · kg','KGI']]}};
const _opM=Object.entries(MODELOS).filter(([,m])=>m.op);
const MODEL_KEYS=_opM.map(([n])=>'m'+n);
const MODOP=Object.fromEntries(_opM.map(([n,m])=>[m.op,'m'+n]));
/* Constructor común de tablas de las pantallas de modelos: cabeceras (texto o [texto,'clase']) + filas ya dibujadas */
const tablaRes=(cabs,filas,extra='')=>`<table class="res${extra?' '+extra:''}"><tr>${cabs.map(c=>Array.isArray(c)?`<th class="${c[1]}">${c[0]}</th>`:`<th>${c}</th>`).join('')}</tr>${filas}</table>`;
const cuadreContab=(cts,pre,n)=>cts.length?tablaRes(['Cuenta','Saldo','Dif.'],cts.map(a=>`<tr><td>${esc(a.n)}</td><td class="cc">${fmt(a.sc)}</td><td class="cc">${pre==null?'—':fmt(a.sc-pre)}</td></tr>`).join('')):`<div class="mut" style="padding:10px 14px">Ninguna cuenta concilia contra Modelo ${n}. Márcala en Empresas (doble clic en la empresa → Configuración).</div>`;
const MODDESC=Object.fromEntries(Object.entries(MODELOS).filter(([,m])=>m.desc).map(([n,m])=>[m.tab||n,m.desc]));
const PRSG=[{t:'RETENCIONES · 111, 115 Y 123',ms:['111','115','123']},{t:'IVA · 303, 349, INTRASTAT, 592 Y A22',ms:['303','349','INT','592','A22']},{t:'ANUALES · 180, 190, 193, 200, 232, 202 Y 583',tipo:'ano',ms:['180','190','193','200','232','202','583']}];
const presV=(e,m,p,c)=>e.pres?.[m]?.[p]?.[c];
const PRESFN={
 pf202:(e,p)=>{const y=+String(p).slice(0,4),t=/-T(\d)$/.test(p),mm=t?null:+String(p).slice(5),q=t?+String(p).slice(-1):null,ks=mm?{4:['1P'],10:['2P'],12:['3P']}[mm]:{2:['1P'],4:['2P','3P']}[q];if(!ks)return null;const v=ks.map(z=>presV(e,'202',y+'-'+z,'res')).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0):null},
 is200:(e,p)=>{const y=+String(p).slice(0,4),t=/-T(\d)$/.test(p);if(!(t?+String(p).slice(-1)===3:+String(p).slice(5)===7))return null;const v=presV(e,'200',(y-1)+'-A','res');return v==null?null:v}};
function presAmt(e,k,p){const n=k.slice(1),pr=MODELOS[n]?.pres;if(!pr)return null;
 if(pr.sum){const v=pr.sum.map(c=>presV(e,n,p,c)).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0):null}
 return PRESFN[pr.fn](e,p)}
function modelAmount(e,k,p){
 const c=e.cas?.[k]?.[p],d=CAS[k];let pres=null;
 if(k==='m303'&&c&&Object.keys(c).length)pres=cas303(c)['71'];else if(c&&d&&Object.keys(c).length)pres=sum(casR(d),r=>c[r.k+'_r']||0)+(d.sum?c[d.sum.add]||0:0)-(c.ded||0);
 else if(presAmt(e,k,p)!=null)pres=presAmt(e,k,p);
 else if(e.modImp?.[k]?.[p]!=null)pres=e.modImp[k][p];
 const L=libroPer(e,p);let lib=null;
 if(RETM[k]){const G=L.filter(r=>CODES[r.codigo]?.g===RETM[k]);if(G.length)lib=-sum(G,r=>r.cuota)}
 else if(k==='m303'&&L.length){const x=calc(e,L,[]);lib=x.rep-x.sop}
 return{presentado:pres,libro:lib,oficial:pres??lib}}
// Resultado del 303 para «a compensar» / «a pagar»: casilla 46 + casilla 77 (regla del usuario, 14/12/2026). Negativo = a compensar, positivo = a pagar. null si no hay datos del periodo.
function m303Neto(e,p){const pr=presV(e,'303',p,'res');if(pr!=null)return Math.round((num(pr)+num(presV(e,'303',p,'adu')))*100)/100; // si el 303 está presentado: sus casillas 46 + 77
 const L=libroPer(e,p),cc=e.cas&&e.cas.m303&&e.cas.m303[p];if(!L.length&&!(cc&&Object.keys(cc).length))return null;const c=Cifras.casillas(e,'m303',p);return Math.round((cas303(c)['46']+num(c.c77))*100)/100}
// Las líneas del mayor de cada cuenta se calculan una vez por cambio de datos (save() sube VER_DATOS): con ~100.000 líneas del mayor y 20 cuentas, repetirlo en cada pantalla tardaba segundos.
const CTA_L=new WeakMap();
function ctaLineas(e,n){const sig=VER_DATOS+'|'+(e.mayor||[]).length;let c=CTA_L.get(e);if(!c||c.sig!==sig){c={sig,m:new Map()};CTA_L.set(e,c)}let v=c.m.get(n);if(!v){v=(e.mayor||[]).filter(r=>acctMatch(r.cuenta,n));c.m.set(n,v)}return v}
function cuenta(e,a){const ac=a.nat==='A'||a.nat==='I'?true:a.nat==='D'||a.nat==='G'?false:natAcre(a.n),net=r=>ac?r.haber-r.debe:r.debe-r.haber,all=ctaLineas(e,a.n);return{ac,net,all,delPeriodo:p=>all.filter(r=>enPeriodo(r,p)),saldo:rows=>sum(rows,net)}}
// Casillas de un modelo en un periodo: lo escrito a mano (c0), lo que sale de los libros (cl) y lo que se muestra (c = libros, con lo manual encima).
// fl(campo) marca la celda cuyo valor viene de los libros y no se ha tecleado.
/* Pieza CIFRAS: las casillas de un modelo en un periodo = lo que sale de los libros con lo escrito a mano encima. Antes esta mezcla estaba escrita a mano en cuatro sitios (m303Neto, el 303, el 390 y ctxCas). */
const Cifras={casillas:(e,k,pk,prof=0)=>({...deLibros(e,k,pk,prof),...(e.cas?.[k]?.[pk]||{})})};
function ctxCas(e,k,pk){const c0=e.cas?.[k]?.[pk]||{},cl=deLibros(e,k,pk);return{c0,cl,c:{...cl,...c0},fl:f=>c0[f]==null&&cl[f]!=null?' data-fl="1" title="Sale de los libros de IVA; escribe encima para fijar otro importe"':''}}
const tdCas=(k,pk,f,v,fl,esNum)=>`<td contenteditable="true" spellcheck="false"${fl||''} data-cas="${k}|${pk}|${f}">${v==null?'—':(esNum?String(v):fmt(v))}</td>`;
function vCas(e,k){
 const def=CAS[k],ps=meses(e).filter(p=>p!=='sin fecha'),pk=ui.per||ps[ps.length-1];
 if(!pk)return`<div class="empty">Modelo ${def.n}: no hay periodos. Carga el libro de IVA o el mayor en Datos.</div>`;
 const {c0,cl,c,fl}=ctxCas(e,k,pk),g=x=>c[x],cell=(f,n)=>tdCas(k,pk,f,g(f),fl(f),n);
 const MA=modelAmount(e,k,pk),lib=MA.libro??0,pre=MA.presentado,dif=pre==null?null:lib-pre;
 const rows=casR(def),tn=sum(rows,r=>g(r.k+'_n')||0),ti=sum(rows,r=>g(r.k+'_i')||0),tr=sum(rows,r=>g(r.k+'_r')||0),sm=tr+(def.sum?g(def.sum.add)||0:0),res=sm-(g('ded')||0),some=Object.keys(c).length>0;
 const cts=(e.cfg?.ctas||[]).filter(a=>a.sel&&a.contra===k).map(a=>{const C=cuenta(e,a);return{n:a.n,sc:C.saldo(C.delPeriodo(pk))}});
 const cs=r=>r.c.split(' · '),cc=(n,f,num)=>`<td class="cn">${n}</td>${cell(f,num)}`;
 const body=def.rows.map(r=>r.s?`<tr class="sec"><td colspan="7" style="text-align:left">${r.s}</td></tr>`:`<tr><td>${r.x}</td>${cc(cs(r)[0],r.k+'_n',1)}${cc(cs(r)[1],r.k+'_i')}${cc(cs(r)[2],r.k+'_r')}</tr>`).join('');
 return`<div class="mar"><div class="mtop"><b>MODELO ${def.n}</b><span>${def.t}</span>${selPer(ps,pk)}${btnLib(e,k,pk)}</div>
 <div class="mk"><div><small>RETENCIONES SEGÚN LIBRO</small><b>${fmt(lib)}</b></div><div><small>PRESENTADO</small><b>${pre==null?'—':fmt(pre)}</b></div><div class="${fuera(dif)?'bad':''}"><small>DIFERENCIA</small><b>${dif==null?'—':fmt(dif)}</b></div></div>
 ${ui.per?'':`<div class="mut" style="margin:0 18px 8px">Se muestra el último periodo. Elige otro arriba para cambiar.</div>`}
 <div class="mc mitad" style="margin:0 14px 12px"><h4>Liquidación (casillas)</h4><table class="res cas"><tr><th data-col="w">Concepto</th><th data-col="w">Casilla</th><th data-col="i">${(def.hdr||[])[0]||'Nº perceptores'}</th><th data-col="w">Casilla</th><th data-col="i">${(def.hdr||[])[1]||'Importe percepciones'}</th><th data-col="w">Casilla</th><th data-col="i">${(def.hdr||[])[2]||'Retenciones'}</th></tr>${body}
 <tr><td>${def.totX||'Total retenciones e ingresos a cuenta'}</td><td class="cn">${def.totC?def.totC[0]:''}</td><td class="cc">${tn}</td><td class="cn">${def.totC?def.totC[1]:''}</td><td class="cc">${fmt(ti)}</td><td class="cn">${def.totC?def.totC[2]:def.tot}</td><td class="cc">${fmt(tr)}</td></tr>
 ${(def.pre||[]).map(q=>`<tr><td>${q.x}</td><td></td><td></td><td></td><td></td><td class="cn">${q.c}</td>${cell(q.f)}</tr>`).join('')}
 ${def.sum?`<tr><td>${def.sum.x}</td><td></td><td></td><td></td><td></td><td class="cn">${def.sum.c}</td><td class="cc">${fmt(sm)}</td></tr>`:''}
 <tr><td>A deducir (complementaria)</td><td></td><td></td><td></td><td></td><td class="cn">${def.ded}</td>${cell('ded')}</tr>
 <tr><td>Resultado a ingresar</td><td></td><td></td><td></td><td></td><td class="cn">${def.res}</td><td class="cc">${fmt(res)}</td></tr></table></div>
 <div class="dos" style="margin:0 14px"><div class="mc"><h4>Cuadre con libros</h4>${tablaRes(['Periodo','Según libro','Presentado','Dif.'],`<tr><td>${perName(pk)}</td><td class="cc">${fmt(lib)}</td><td class="cc">${pre==null?'—':fmt(pre)}</td><td class="cc">${dif==null?'—':fmt(dif)}</td></tr>`)}</div>
 <div class="mc"><h4>Cuadre con contabilidad</h4>${cuadreContab(cts,pre,def.n)}</div></div></div>`}

const S303=[
 {s:'IVA devengado · Régimen general'},
 {x:'Régimen general · otro tipo',b:'150',t:'151',q:'152'},{x:'Régimen general · otro tipo',b:'165',t:'166',q:'167'},
 {x:'Régimen general · 4 %',b:'01',t:'02',q:'03',d:4},{x:'Régimen general · otro tipo',b:'153',t:'154',q:'155'},
 {x:'Régimen general · 10 %',b:'04',t:'05',q:'06',d:10},{x:'Régimen general · 21 %',b:'07',t:'08',q:'09',d:21},
 {s:'IVA devengado · Recargo de equivalencia'},
 {x:'Recargo de equivalencia · 0,5 %',b:'156',t:'157',q:'158',d:0.5},{x:'Recargo de equivalencia · 0,62 %',b:'168',t:'169',q:'170',d:0.62},
 {x:'Recargo de equivalencia · 1,4 %',b:'16',t:'17',q:'18',d:1.4},{x:'Recargo de equivalencia · 1,75 %',b:'19',t:'20',q:'21',d:1.75},{x:'Recargo de equivalencia · 5,2 %',b:'22',t:'23',q:'24',d:5.2},
 {s:'IVA devengado · Otras operaciones'},
 {x:'Adquisiciones intracomunitarias de bienes y servicios',b:'10',q:'11'},{x:'Otras operaciones con inversión del sujeto pasivo (excepto adq. intracom.)',b:'12',q:'13'},
 {x:'Modificación de bases y cuotas',b:'14',q:'15'},{x:'Modificaciones de bases y cuotas del recargo de equivalencia',b:'25',q:'26'},
 {x:'Total cuota devengada',q:'27',k:'27'},
 {s:'IVA deducible'},
 {x:'Cuotas soportadas en operaciones interiores corrientes',b:'28',q:'29'},{x:'Cuotas soportadas en operaciones interiores con bienes de inversión',b:'30',q:'31'},
 {x:'Cuotas soportadas en las importaciones de bienes corrientes',b:'32',q:'33'},{x:'Cuotas soportadas en las importaciones de bienes de inversión',b:'34',q:'35'},
 {x:'En adquisiciones intracomunitarias de bienes y servicios corrientes',b:'36',q:'37'},{x:'En adquisiciones intracomunitarias de bienes de inversión',b:'38',q:'39'},
 {x:'Rectificación de deducciones',b:'40',q:'41'},{x:'Compensaciones Régimen Especial A.G. y P.',q:'42'},{x:'Regularización de bienes de inversión',q:'43'},{x:'Regularización por aplicación del porcentaje definitivo de prorrata',q:'44'},
 {x:'Total a deducir',q:'45',k:'45'},{x:'Resultado régimen general (27 − 45)',q:'46',k:'46'},
 {s:'Información adicional'},
 {x:'Entregas intracomunitarias de bienes y servicios',b:'59'},{x:'Exportaciones y operaciones asimiladas',b:'60'},{x:'Operaciones no sujetas por reglas de localización (excepto casilla 123)',b:'120'},
 {x:'Operaciones sujetas con inversión del sujeto pasivo',b:'122'},{x:'Operaciones no sujetas, regímenes especiales de ventanilla única',b:'123'},{x:'Operaciones sujetas y acogidas a ventanilla única',b:'124'},
 {x:'Entregas devengadas por criterio de caja conforme a la regla general (art. 75 LIVA)',b:'62',q:'63'},{x:'Adquisiciones a las que afecta el régimen especial del criterio de caja',b:'74',q:'75'},
 {s:'Resultado'},
 {x:'Resultado de regímenes simplificado y otros',q:'58'},{x:'Regularización de cuotas art. 80.Cinco.5.ª LIVA',q:'76'},{x:'Suma de resultados (46 + 58 + 76)',q:'64',k:'64'},
 {x:'% de volumen de operaciones atribuible a la Administración del Estado',q:'65'},{x:'Atribuible a la Administración del Estado',q:'66',k:'66'},{x:'Casilla 68',q:'68'},
 {x:'IVA a la importación liquidado por la Aduana pendiente de ingreso',q:'77'},{x:'Cuotas a compensar pendientes de periodos anteriores',q:'110'},{x:'Cuotas a compensar de periodos anteriores aplicadas en este periodo',q:'78'},
 {x:'Cuotas a compensar pendientes para periodos posteriores (110 − 78)',q:'87',k:'87'},{x:'Otros ajustes',q:'108'},
 {x:'Resultado de la autoliquidación (66 + 77 − 78 + 68 + 108)',q:'69',k:'69'},{x:'Resultado a ingresar de la anterior autoliquidación (rectificativa)',q:'70'},
 {x:'Devoluciones acordadas por la Agencia Tributaria',q:'109'},{x:'Pago a cuenta de entregas de gasolinas, gasóleos y biocarburantes',q:'112'},
 {x:'Resultado (69 − 70 + 109 − 112)',q:'71',k:'71'}];
function cas303(c){const v=n=>(c&&c['c'+n])||0,r2=ngR,o={};
 const dev=['152','167','03','155','06','09','11','13','15','158','170','18','21','24','26'],ded=['29','31','33','35','37','39','41','42','43','44'];
 o['27']=r2(sum(dev,n=>v(n)));o['45']=r2(sum(ded,n=>v(n)));o['46']=r2(o['27']-o['45']);o['64']=r2(o['46']+v('58')+v('76'));
 o['66']=r2(o['64']*((c&&c.c65!=null)?c.c65:100)/100);o['87']=r2(v('110')-v('78'));o['69']=r2(o['66']+v('77')-v('78')+v('68')+v('108'));o['71']=r2(o['69']-v('70')+v('109')-v('112'));return o}
// Casillas de los modelos 303, 111, 115 y 123 calculadas a partir de las líneas de los libros de IVA (repercutidos y soportados) del periodo.
// Devuelve { campo: importe } con los mismos nombres que usan las celdas (c07, a_r…); «Traer de los libros» las copia a las casillas.
// Periodo anterior: mes (2026-03 → 2026-02) o trimestre (2026-T1 → 2025-T4)
const perPrev=p=>{let m=/^(\d{4})-(\d{2})$/.exec(p);if(m)return+m[2]>1?m[1]+'-'+String(+m[2]-1).padStart(2,'0'):(+m[1]-1)+'-12';m=/^(\d{4})-T(\d)$/.exec(p);return m?(+m[2]>1?m[1]+'-T'+(+m[2]-1):(+m[1]-1)+'-T4'):null};
// Casilla 110 (cuotas a compensar de periodos anteriores) = 87 del periodo anterior + 71 anterior si salió a compensar (negativa); si no, solo la 87.
// Del periodo anterior se toma lo presentado (Presentados · 303) si existe; si no, lo escrito en sus casillas, y si no, lo que salga de los libros.
// Si no hay periodo anterior con datos, se usa la 110 de Presentados del propio periodo.
function comp110(e,pk,prof){const pv=perPrev(pk),pres=e.pres?.['303']||{};
 if(pv&&prof<36&&(meses(e).includes(pv)||e.cas?.m303?.[pv]||pres[pv])){
  const c=Cifras.casillas(e,'m303',pv,prof+1),O=cas303(c);
  const v87=presV(e,'303',pv,'c87')??O['87'],v71=presV(e,'303',pv,'liq')??O['71'];
  return v87+(v71<0?-v71:0)}
 return presV(e,'303',pk,'comp')}
// Motor de casillas: cada modelo es una entrada de MOTOR_LIBROS con su regla. deLibros solo filtra el periodo y llama a la regla.
const GRUPO_RET={m111:'Retenciones modelo 111',m115:'Retenciones modelo 115',m123:'Retenciones modelo 123'},
 // campo (prefijo) de cada modelo de retenciones al que va una línea: 111 → a; 115 → r; 123 → r (intereses) o d (dividendos, I.DV e I.DV.E)
 CAMPO_RET={m111:()=>'a',m115:()=>'r',m123:r=>r.codigo==='I.INT'?'r':'d'};
const MOTOR_LIBROS={
 m303:(e,L,pk,prof,add,o)=>{
  for(const r of L){const b=num(r.base),q=num(r.cuota);for(const[f,kind,v]of casillas303(r,e.libro))kind==='b'?add(f,b):kind==='q'?add(f,q):o[f]=v}
  // 110: cuotas a compensar de periodos anteriores = casilla 110 de Presentados (modelo 303) de este periodo.
  // 78: cuotas aplicadas en este periodo = lo que se puede compensar según salga el IVA (nunca más que la 110 ni que el resultado a ingresar); 87 = 110 − 78 (la calcula cas303).
  const p110=comp110(e,pk,prof);if(p110!=null){o.c110=r2(p110);const tmp={...o,...(e.cas?.m303?.[pk]||{})};tmp.c78=0;const neto=cas303(tmp)['69'];if(tmp.c110>0)o.c78=r2(Math.max(0,Math.min(num(tmp.c110),neto)))}},
 retenciones:(k,L,add,o)=>{const nifs={};
  for(const r of L){if(CODES[r.codigo]?.g!==GRUPO_RET[k])continue;const f=CAMPO_RET[k](r);add(f+'_i',num(r.base));add(f+'_r',-num(r.cuota));(nifs[f]??=new Set()).add(String(r.nif||r.tercero||r.asiento))}
  for(const f in nifs)o[f+'_n']=nifs[f].size}};
const r2=ngR;
function deLibros(e,k,pk,prof=0){const L=libroPer(e,pk),o={},add=(f,x)=>{o[f]=r2((o[f]||0)+x)};
 if(k==='m303')MOTOR_LIBROS.m303(e,L,pk,prof,add,o);else if(GRUPO_RET[k])MOTOR_LIBROS.retenciones(k,L,add,o);
 return o}
const selPer=(ps,pk)=>`<select id="selP3" title="Periodo del modelo" style="margin-left:auto">${ps.map(p=>`<option value="${p}" ${p===pk?'selected':''}>${perName(p)}</option>`).join('')}</select>`;
const btnLib=(e,k,pk)=>{const n=Object.keys(deLibros(e,k,pk)).length;return`<button id="libTrae" data-k="${k}" data-pk="${pk}" style="margin-left:10px" title="Copia a las casillas lo que sale de los libros de IVA repercutido y soportado de este periodo (${n} casillas)" ${n?'':'disabled'}>Traer de los libros (${n})</button>`};
function vCas303(e,extra){
 const ps=meses(e).filter(p=>p!=='sin fecha'),pk=ui.per||ps[ps.length-1];
 if(!pk)return`<div class="empty">Modelo 303: no hay periodos. Carga el libro de IVA o el mayor en Datos.</div>`;
 const {c0,cl,c,fl}=ctxCas(e,'m303',pk),O=cas303(c),L=libroPer(e,pk),X=L.length?calc(e,L,[]):{rep:0,sop:0},MA=modelAmount(e,'m303',pk),pre=MA.presentado,lib=MA.libro??0,dif=pre==null?null:lib-pre;
 const cell=f=>tdCas('m303',pk,'c'+f,c['c'+f],fl('c'+f)),calcC=k=>`<td class="cc">${fmt(O[k])}</td>`;
 const some=Object.keys(c).length>0,cs=(n)=>n?`<td class="cn">${n}</td>`:'<td></td>';
 let cur='';const body=S303.map(r=>{if(r.s){cur=r.s;return`<tr class="sec ${r.s.startsWith('IVA devengado')?'dv':r.s.startsWith('IVA deducible')?'dd':r.s==='Resultado'?'dr':r.s==='Información adicional'?'da':''}"><td colspan="7" style="text-align:left">${r.s}</td></tr>`}
  const B=r.b?cs(r.b)+cell(r.b):'<td></td><td></td>',T=r.t?cs(r.t)+`<td contenteditable="true" spellcheck="false"${fl('c'+r.t)} data-cas="m303|${pk}|c${r.t}">${c['c'+r.t]!=null?fmt(c['c'+r.t]):(r.d!=null?fmt(r.d):'—')}</td>`:'<td></td><td></td>',Q=r.k?cs(r.q)+calcC(r.k):(r.q?cs(r.q)+cell(r.q):'<td></td><td></td>');
  return`<tr${r.k==='27'?' class="tdv tkb"':r.k==='45'?' class="tdd tkb"':r.k==='46'?' class="tkb"':['64','66','77','69','71'].includes(r.q)?' class="tkey"':['110','87'].includes(r.q)?' class="tkg"':''}><td>${r.x}</td>${B}${T}${Q}</tr>`}).join('');
 const cts=(e.cfg?.ctas||[]).filter(a=>a.sel&&a.contra==='m303').map(a=>{const C=cuenta(e,a);return{n:a.n,sc:C.saldo(C.delPeriodo(pk))}});
 return`<div class="mar mfix"><div class="mtop"><b>MODELO 303</b><span>Impuesto sobre el Valor Añadido · Autoliquidación</span>${selPer(ps,pk)}${btnLib(e,'m303',pk)}</div>
 <div class="mk"><div><small>RESULTADO SEGÚN LIBRO</small><b>${fmt(lib)}</b></div><div><small>PRESENTADO (CASILLA 71)</small><b>${pre==null?'—':fmt(pre)}</b></div><div class="${fuera(dif)?'bad':''}"><small>DIFERENCIA</small><b>${dif==null?'—':fmt(dif)}</b></div></div>
 ${ui.per?'':`<div class="mut" style="margin:0 18px 8px">Se muestra el último periodo. Elige otro arriba para cambiar.</div>`}
 <div class="mscroll"><div class="mcolL"><div class="mc mitad" style="margin:0 14px 12px"><h4>Liquidación (casillas)</h4><table class="res cas"><tr><th data-col="w">Concepto</th><th data-col="w">Casilla</th><th data-col="i">Base imponible</th><th data-col="w">Casilla</th><th data-col="i">Tipo %</th><th data-col="w">Casilla</th><th data-col="i">Cuota / importe</th></tr>${body}</table></div>
 </div><div class="mcolR"><div class="dos" style="margin:0 14px 12px"><div class="mc"><h4>Cuadre con libros</h4><table class="res"><tr><th>Concepto</th><th>Según libro</th><th>Casillas</th><th>Dif.</th></tr>
 <tr><td>IVA devengado (27)</td><td class="cc">${fmt(X.rep)}</td><td class="cc">${fmt(O['27'])}</td><td class="cc">${fmt(X.rep-O['27'])}</td></tr>
 <tr><td>IVA deducible (45)</td><td class="cc">${fmt(X.sop)}</td><td class="cc">${fmt(O['45'])}</td><td class="cc">${fmt(X.sop-O['45'])}</td></tr>
 <tr><td>Resultado régimen general (46)</td><td class="cc">${fmt(X.rep-X.sop)}</td><td class="cc">${fmt(O['46'])}</td><td class="cc">${fmt(X.rep-X.sop-O['46'])}</td></tr></table></div>
 <div class="mc"><h4>Cuadre con contabilidad</h4>${cuadreContab(cts,pre,'303')}</div></div>
 <div class="mc" style="margin:0 14px"><h4>Libro de IVA por régimen</h4><div style="padding:6px 12px">${extra||''}</div></div></div></div></div>`}const marVacio=(n,s)=>`<div class="mar"><div class="mtop"><b>${n}</b><span>${s||''}</span></div><div class="mut" style="padding:6px 18px 14px">Pendiente de construir.</div></div>`;
function perList(e,y){return e.cfg?.tipo==='gran'?Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0')):[1,2,3,4].map(q=>y+'-T'+q)}
function presYear(e){if(ui.eje)return+ui.eje;const ys=meses(e).map(p=>+String(p).slice(0,4)).filter(Boolean);return ys.length?Math.max(...ys):new Date().getFullYear()}
/* «Impuestos que presenta esta empresa» (configuración): obl = obligatorio, dat = si hay datos (valor por defecto), no = no presenta */
const presModo=(e,m)=>{const c=cfgOf(e),g=k=>c.pres?.[k]??(k==='SII'&&c.sii?'obl':'dat');if(m==='583'){const a=g('583T'),b=g('583A');return a==='no'&&b==='no'?'no':a==='obl'||b==='obl'?'obl':'dat'}return g(m)};
const presTiene=(e,m)=>Object.values(e.pres?.[m]||{}).some(o=>Object.values(o||{}).some(v=>v!=null));

/* Periodo sin presentar: ya hay periodos posteriores cargados y no hay ningún importe escrito. Solo puede estar pendiente lo marcado como «Obligatorio»: lo que es «Si hay datos» (no obligatorio) nunca sale como pendiente. */
function presPend(e,m,p,tipo){
 if(tipo==='ano'||tipo==='p202'||tipo==='p583')return'';const md=presModo(e,m);if(md==='no')return'';
 if(Object.values(e.pres?.[m]?.[p]||{}).some(v=>v!=null))return'';
 const ult=meses(e).map(String).filter(x=>x.length===String(p).length).sort().pop();if(!ult||String(p)>ult)return'';
 if(md==='dat')return'';
 return' <span class="bd y">Pendiente</span>'}
function vPres(e){
 const y=presYear(e),ed=(m,p,c)=>{const v=presV(e,m,p,c);return`<td contenteditable="true" spellcheck="false" data-prs="${m}|${p}|${c}">${v==null?'—':fmt(v)}</td>`};
 const tabla=(m,nom,cols,tipo0,gt)=>{const tipo=tipo0||gt;
  const filas=tipo==='pq'?[1,2,3,4].map(q=>[q+'.er trimestre'.replace('.er','.º'),y+'-T'+q]):tipo==='ano'?[y,y-1].map(a=>[String(a),a+'-A']):tipo==='p202'?[['Abril (1P)',y+'-1P'],['Octubre (2P)',y+'-2P'],['Diciembre (3P)',y+'-3P']]:tipo==='p583'?[['3T · enero a septiembre',y+'-T3'],['0A · año anterior ('+(y-1)+'), enero a diciembre',y+'-0A']]:perList(e,y).map(p=>[perName(p).replace(' '+y,''),p]);
  const tot=tipo&&tipo!=='pq'?'':`<tr class="tt"><td>Total ${y}</td>${cols.map(([c])=>`<td>${fmt(sum(tipo==='pq'?[1,2,3,4].map(q=>y+'-T'+q):perList(e,y),p=>presV(e,m,p,c)||0))}</td>`).join('')}</tr>`;
  return`<div class="mc pt"><h4>${nom}</h4><table class="res tpr"><tr><th data-col="d">${tipo==='ano'?'Ejercicio':'Periodo'}</th>${cols.map(([,l,c])=>`<th data-col="i">${l}${c?` <small>${c}</small>`:''}</th>`).join('')}</tr>${filas.map(([l,p])=>`<tr><td style="white-space:nowrap">${esc(l)}${presPend(e,m,p,tipo)}${presPdfBtn(e,m,p)}</td>${cols.map(([c])=>ed(m,p,c)).join('')}</tr>`).join('')}${tot}</table></div>`};
 return`<div class="mar"><div class="mtop"><b>PRESENTADOS</b><span>Importes de las declaraciones presentadas · ${esc(e.nombre)}</span><span class="mtag">Ejercicio ${y}</span></div>
 <div class="mut" style="margin:0 18px 10px">Escribe lo presentado en cada celda (se guarda al salir). Alimenta el «Presentado» de Autoliquidaciones y el cuadre con libros y contabilidad. La casilla va junto al título de cada columna.</div>
 ${PRSG.map(g=>{const ms=g.ms.filter(n=>presModo(e,n)!=='no'||presTiene(e,n));return ms.length?`<div class="mc" style="margin:0 14px 12px"><h4>${g.t}</h4><div class="prow">${ms.map(n=>{const M=MODELOS[n];return tabla(n,M.tit,M.cols,M.tipo,g.tipo)}).join('')}</div></div>`:''}).join('')}${(()=>{const o=PRSG.flatMap(g=>g.ms).filter(n=>presModo(e,n)==='no'&&!presTiene(e,n));return o.length?`<div class="mut" style="margin:0 18px 10px">No presenta (se cambia en la configuración de la empresa): ${o.join(', ')}.</div>`:''})()}</div>`}function vModelos(e){
 const L=e.libro.filter(inP).filter(r=>!isRet(r.codigo)&&!(CODES[r.codigo]?.t<0)),G={};
 L.forEach(r=>{const g=(CODES[r.codigo]?.g)||'Códigos no válidos',k=r.libro+'|'+g;G[k]??={l:r.libro,g,b:0,q:0};G[k].b+=r.base;G[k].q+=r.cuota});
 const t=l=>Object.values(G).filter(x=>x.l===l),tb=(l)=>`${tablaRes([['Grupo','l'],'Base','Cuota'],`${t(l).map(x=>`<tr><td class="l">${esc(x.g)}</td><td>${fmt(x.b)}</td><td>${fmt(x.q)}</td></tr>`).join('')||'<tr><td colspan="3" class="mut">Sin datos</td></tr>'}<tr style="font-weight:500"><td class="l">Total</td><td>${fmt(sum(t(l).filter(x=>x.g!=='Recargo de equivalencia'),x=>x.b))}</td><td>${fmt(sum(t(l),x=>x.q))}</td></tr>`)}<div class="mut">El total de base no suma el recargo de equivalencia (repite la base del régimen general).</div>`;
 const rep=sum(t('R'),x=>x.q),sop=sum(t('S'),x=>x.q),R=RETG.map(g=>sum(e.libro.filter(inP).filter(r=>CODES[r.codigo]?.g===g||(g==='Retenciones modelo 200'&&r.codigo.startsWith('R.I.'))),r=>r.cuota));
 const tabs=MODS.Autoliquidaciones.t,tb0=tabs[ui.tab],k='m'+tb0;
 if(tb0==='303')return vCas303(e,`<div class="sec"><b>Repercutido</b></div>${tb('R')}<div class="sec"><b>Soportado</b></div>${tb('S')}`);
 if(CAS[k])return vCas(e,k);
 if(['200','202','583','592'].includes(tb0)){const ps=meses(e).filter(p=>p!=='sin fecha');
  return`<div class="mar"><div class="mtop"><b>MODELO ${tb0}</b><span>${MODDESC[tb0]}</span><span class="mtag">${ui.per?perName(ui.per):'Todos los periodos'}</span></div>
  <div class="mc mitad" style="margin:0 14px 12px"><h4>Importe presentado por periodo</h4>${tablaRes(['Periodo','Importe presentado'],ps.filter(p=>!ui.per||p===ui.per).map(p=>{const o=modelAmount(e,k,p).presentado;return`<tr><td>${perName(p)}</td><td contenteditable="true" spellcheck="false" data-mod="${k}|${p}">${o==null?'—':fmt(o)}</td></tr>`}).join('')||'<tr><td colspan="2" class="mut">Sin datos</td></tr>')}</div>
  <div class="mut" style="margin:0 18px">Tecleas el importe presentado. Se trae al resumen de las cuentas con la operación «Modelo ${tb0}».</div></div>`}
 return marVacio('MODELO '+tb0,MODDESC[tb0]);
}function vAud(e){
 const mat=db.aj.mat,ms=meses(e),dif=[];
 ms.forEach(m=>{const L=e.libro.filter(r=>enPeriodo(r,m)),M=e.mayor.filter(r=>enPeriodo(r,m)),t=calc(e,L,M);dif.push(['Repercutido '+perName(m),t.dr],['Soportado '+perName(m),t.ds])});
 const out=dif.filter(x=>Math.abs(x[1])>mat);
 if(ui.tab===0)return`<div class="row">Materialidad (€): <input id="mat" type="number" value="${mat}" style="width:120px"><button id="setmat">Aplicar</button></div><div class="k">${kpi('Partidas revisadas',dif.length)}${kpi('Sobre materialidad',out.length,'',out.length?'rd':'gn')}</div>${out.length?`<table><tr><th class="l">Partida</th><th>Diferencia</th></tr>${out.map(x=>`<tr><td class="l">${x[0]}</td><td class="rd">${fmt(x[1])}</td></tr>`).join('')}</table>`:'<div class="empty">Ninguna diferencia supera la materialidad.</div>'}`;
 return`<div class="empty">${['Materialidad','Pruebas y muestra','Conclusión'][ui.tab]}: pendiente de construir.</div>`;
}
