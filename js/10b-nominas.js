/* Bloque «Nóminas»: zona para dejar el Excel de costes salariales (una hoja por empresa), desglose por centro de coste y asiento del mes.
   Reutiliza readXlsx/importNominas; todo se procesa en el equipo, nada sale fuera. */
const NOM_HOJA=[['km','KILOMET.EXENT'],['dietas','DIETAS MANUT'],['ind','INDEMNIZAC'],['td','T.DEVENGADO'],['dto','DTO. S.S.'],['irpf','I.R.P.F.'],['seg','SEG.MEDICO'],['ant','ANTICIPOS'],['emb','EMBARGOS'],['liq','LIQUIDO'],['base','BASE IRPF'],['tss','TOTAL S.S.']];
/* Centro de trabajo del Excel → código de coste (de «CENTRO COSTES POR EMPRESA.xlsx»). Es el valor inicial de «Centros de coste» en la configuración de cada empresa, que se puede cambiar. */
const NOM_CC={
 'HEROGRA FERTILIZANTES S.A.':{'PRACTICAS FORMATIVAS':'ES016','SOCIEDAD':'ES012HER','COMERCIAL OFICINA SEVILLA':'ES014HER','COMERCIAL OFICINA GRANADA':'ES015HER','DIRECCION FABRICA':'EF200'},
 'HEROGRA ESPECIALES S.L.':{'PRACTICAS FORMATIVAS':'ES016','COMERCIAL OFICINA GRANADA':'ES014','FABRICACION GENERAL':'CP430','FABRICACION COBRE':'CP400','ENVASADORA SOLIDOS':'CP420','ENVASADORA LIQUIDOS':'CP410','COORDINADORES CALIDAD':'ES016'},
 'HISPALENSE DE LIQUIDOS S.L.':{'COMERCIAL OFICINA SEVILLA':'ES012HIS','ADMINISTRACION Y FINANZAS':'ES016','FABRICA':'CP400HIS'},
 'MAXLOGTRANS S.L.':{'ADMINISTRACION Y FINANZAS':'ES016'},
 'LYS DEL SUR S.L.':{'DIRECCION Y ADMINISTRACION':'ES016','PLANTA ENVASADO TUBULAR':'CP420LYS','PLANTA ENVASADO BOCA ABIERTA':'CP400LYS','PLANTA BLENDING':'CP410LYS','CARRETILLAS':'SA510LYS','PALAS':'SA500LYS','PLANTA ENVASADO BIG-BAG':'CP430LYS','ALMACEN MOTRIL':'CP450LYS'},
 'GESUFER S.L.':{'PRACTICAS FORMATIVAS':'ES016','SOCIEDAD':'ES012','ADMINISTRACION Y FINANZAS':'ES016','FABRICA FORMACION':'ES019'},
 'FERTINOVA S.L.':{'ALMACEN Y MAQUINARIA':'CP400'},
 'PRODUFER S.L.':{'FABRICA':'CP400'},
 'FERTICRONOS S.L.':{'ENVASADORA LIQUIDOS':'CP410','PLANTA COBRE':'CP400','FABRICACION Y ENVASADOS SOLIDOS':'CP420','FABRICACION LIQUIDOS':'CP430','ENVASADO LIQUIDOS':'CP410','PLANTA FABRICACION Y ENVASADO SOLIDOS':'CP420'},
 'TECNOPLUS SOLUBLES S.L.':{'PLANTA COBRE':'CP400'},
 'BISARI AGROINNOVATION S.L.':{'ADMINISTRACION Y FINANZAS':'ES016'}};
const NOM_ALIAS={'GESUFER S.L.':'GESTION UNIFICADA DE FERTILIZANTES S.L.'};
const nomTok=s=>nomNorm(s).split(' ').filter(t=>t&&!['de','s','l','a','sl','sa','slu','sau','y'].includes(t));
const seedCentros=e=>{const t=new Set(nomTok(e.nombre)),t2=new Set(nomTok(e.cfg?.nomNom||''));const k=Object.keys(NOM_CC).find(x=>{const w=nomTok(NOM_ALIAS[x]||x);return w.length&&(w.every(q=>t.has(q))||(t2.size>0&&w.every(q=>t2.has(q))))});return k?Object.entries(NOM_CC[k]).map(([n,c])=>({n,c})):[]};
const cenOf=(e,c)=>c.centros??=seedCentros(e);
const codCentro=(e,nombre,solo)=>{const L=cenOf(e,cfgOf(e)),t=new Set(nomTok(nombre));if(!t.size)return'';const k=L.find(x=>{const w=nomTok(x.n);return x.c&&w.length&&(w.every(q=>t.has(q))||[...t].every(q=>w.includes(q)))});return k?k.c:(solo&&L.length===1?L[0].c:'')};
/* Asiento del mes: debe 640.01 / 640.02 / 640.03 / 642.01 por centro de coste; haber 4760.01, 4751.01, 460.01, 462.01 y 4650.01 */
function nomAsiento(e,per){
 const x=(e.nom||{})[per];if(!x||!x.cen?.length)return null;
 const n=k=>Number(x[k])||0,r2=v=>Math.round(v*100)/100,cta9=c=>{const m=/^(\d+)\.(\d+)$/.exec(c),s=m[2].replace(/^0+/,'')||'0';return m[1]+'0'.repeat(Math.max(0,9-m[1].length-s.length))+s};
 const L=[],add=(cta,concepto,debe,haber,centro='')=>{if(Math.abs(debe)<=.004&&Math.abs(haber)<=.004)return;L.push({cuenta:cta9(cta),concepto,centro,debe:r2(debe),haber:r2(haber)})};
 const cc=x.cen.map(c=>({...c,cod:codCentro(e,c.nombre,x.cen.length===1),sal:(c.td||0)-(c.km||0)-(c.dietas||0)-(c.ind||0)}));
 cc.forEach(c=>add('640.01','Sueldos y salarios (T. devengado)',c.sal,0,c.cod));
 cc.forEach(c=>add('640.02','Kilometraje exento',c.km||0,0,c.cod));
 cc.forEach(c=>add('640.03','Manutención e indemnizaciones',(c.dietas||0)+(c.ind||0),0,c.cod));
 cc.forEach(c=>add('642.01','Seguridad Social a cargo de la empresa',c.tss||0,0,c.cod));
 add('4760.01','Organismos de la Seguridad Social, acreedores (dto. SS + total SS)',0,n('tss')+n('dto'));
 add('4751.01','H.P. acreedora por retenciones practicadas (I.R.P.F.)',0,n('irpf'));
 add('460.01','Anticipos de remuneraciones',0,n('ant'));
 add('462.01','Embargos',0,n('emb'));
 add('4650.01','Remuneraciones pendientes de pago (líquido)',0,n('liq'));
 L.forEach(l=>{l.cta=l.centro?l.cuenta+'-'+l.centro+'-':l.cuenta});
 const debe=r2(L.reduce((a,l)=>a+l.debe,0)),haber=r2(L.reduce((a,l)=>a+l.haber,0)),[y,m]=per.split('-').map(Number);
 return{L,debe,haber,dif:r2(debe-haber),seguro:n('seg'),sinCod:[...new Set(cc.filter(c=>!c.cod).map(c=>c.nombre))],asiento:x.asiento||'',fecha:new Date(Date.UTC(y,m,0)).toISOString().slice(0,10),concepto:'NOMINAS '+perName(per).toUpperCase()}}
const NOM_CSS='<style>.nomt{border-collapse:separate;border-spacing:0}.nomt tr.az{--c:#1a73e8}.nomt tr.vd{--c:#188038}.nomt tr.nh>th,.nomt tr.nrt>td{border-top:2px solid var(--c);border-bottom:2px solid var(--c)}.nomt tr.nh>th:first-child,.nomt tr.nrt>td:first-child{border-left:2px solid var(--c);border-top-left-radius:12px;border-bottom-left-radius:12px}.nomt tr.nh>th:last-child,.nomt tr.nrt>td:last-child{border-right:2px solid var(--c);border-top-right-radius:12px;border-bottom-right-radius:12px}.nomt tr.az>th{background:#e3eaf6}.nomt tr.vd>th,.nomt tr.vd>td{background:#e6f4ea}.nomt tr.nrt>td{font-weight:600}select[data-nomper],select[data-nomanio],input[data-nomas]{border-radius:10px}</style>';
/* Desglose del mes como el Excel (conceptos por centro de coste y totales) y asiento contable */
function nomDetalle(e){
 const ps=Object.keys(e.nom||{}).filter(p=>e.nom[p].cen?.length).sort();
 if(!ps.length)return Object.keys(e.nom||{}).length?'<div class="mut" style="margin:10px 18px">Estas nóminas están cargadas solo por el total. Vuelve a cargar el Excel para ver el desglose por centros de coste y el asiento.</div>':'';
 const per=ps.includes(ui.nomPer)?ui.nomPer:ps[ps.length-1],x=e.nom[per],v=n=>n?fmt(n):'',A=nomAsiento(e,per),cod=x.cen.map(c=>codCentro(e,c.nombre,x.cen.length===1));
 const dif=o=>(o.td||0)-(o.dto||0)-(o.irpf||0)-(o.seg||0)-(o.ant||0)-(o.emb||0)-(o.liq||0),rojo=d=>Math.abs(d)>.01?' style="color:#b42318;font-weight:600"':'';
 const nL=A?A.L.length:0,fillI=('<tr><td class="l" colspan="'+(x.cen.length+2)+'">&nbsp;</td></tr>').repeat(Math.max(0,nL-13)),fillD='<tr><td colspan="7">&nbsp;</td></tr>'.repeat(Math.max(0,13-nL));
 const sel=`<select data-nomper="1">${ps.map(p=>`<option value="${p}" ${p===per?'selected':''}>${esc(perName(p))}</option>`).join('')}</select>`;
 const dv=o=>r2n((o.td||0)-(o.km||0)-(o.dietas||0)-(o.ind||0)),devRow=`<tr><td class="l"><b>TOTAL DEVENGADO</b> (T.DEVENGADO − KILOMET.EXENT − DIETAS MANUT − INDEMNIZAC)</td>${x.cen.map(c=>`<td><b>${v(dv(c))}</b></td>`).join('')}<td><b>${v(dv(x))}</b></td></tr>`;
 const hoja=`<table class="nomt"><tr class="nh az"><th class="l">${esc(e.nombre)}</th>${x.cen.map(c=>`<th>${esc(c.nombre)}</th>`).join('')}<th>TOTALES</th></tr>
 <tr><td class="l mut">Código de coste</td>${cod.map(k=>`<td>${k?esc(k):'<span style="color:#b42318">sin código</span>'}</td>`).join('')}<td></td></tr>
 ${NOM_HOJA.map(([k,t])=>(k==='tss'?fillI:'')+`<tr${k==='tss'?' class="nrt vd"':''}><td class="l">${t}</td>${x.cen.map(c=>`<td>${v(c[k])}</td>`).join('')}<td><b>${v(x[k])}</b></td></tr>`+(k==='td'?devRow:'')).join('')}
 <tr><td class="l">Diferencias (T. devengado − dto. SS − IRPF − seguro − anticipos − embargos − líquido)</td>${[...x.cen,x].map(o=>`<td${rojo(dif(o))}>${fmt(dif(o))}</td>`).join('')}</tr></table>`;
 const f=A?A.fecha.split('-').reverse().join('/'):'';
 const asi=A?`<table class="nomt"><tr class="nh az"><th>Fecha</th><th>Asiento</th><th class="l">Cuenta</th><th class="l">Descripción</th><th class="l">Concepto</th><th>Débito</th><th>Crédito</th></tr>${A.L.map(l=>`<tr><td>${f}</td><td>${esc(A.asiento)}</td><td class="l">${esc(l.cta)}</td><td class="l">${esc(A.concepto)}</td><td class="l mut">${esc(l.concepto)}</td><td>${l.debe?fmt(l.debe):''}</td><td>${l.haber?fmt(l.haber):''}</td></tr>`).join('')}
 ${fillD}<tr class="nrt vd"><td colspan="5" class="l"><b>Totales</b></td><td><b>${fmt(A.debe)}</b></td><td><b>${fmt(A.haber)}</b></td></tr>
 <tr><td colspan="5" class="l">Diferencia (débito − crédito)</td><td colspan="2"${rojo(A.dif)}>${fmt(A.dif)}</td></tr></table>
 ${A.sinCod.length||A.seguro?`<div class="mut" style="margin:8px 0">${A.sinCod.length?` <b style="color:#b42318">Centros sin código de coste: ${esc(A.sinCod.join(', '))}. Añádelos en Empresas → doble clic en la empresa → Centros de coste.</b>`:''}${A.seguro?` <b style="color:#b42318">Hay seguro médico (${fmt(A.seguro)}) sin cuenta asignada: no está en el asiento.</b>`:''}</div>`:''}
 <label>Nº de asiento <input data-nomas="1" value="${esc(A.asiento)}" size="12" placeholder="01019900"></label>`:'';
 return NOM_CSS+`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin:0 14px 12px;align-items:start">
 <div style="min-width:0"><div class="mut" style="height:36px;box-sizing:border-box;display:flex;align-items:center;gap:8px;margin:14px 4px 6px"><b>Nómina del mes</b> ${sel}</div><div class="mc" style="overflow:auto">${hoja}</div></div>
 <div style="min-width:0"><div class="mut" style="height:36px;box-sizing:border-box;display:flex;align-items:center;gap:8px;margin:14px 4px 6px"><b>Asiento contable de las nóminas · ${esc(perName(per))}</b></div><div class="mc" style="overflow:auto;padding-bottom:8px">${asi}</div></div></div>`}
/* Centros de coste de la empresa: configuración (doble clic en la empresa) */
function centrosCard(e,c){const L=cenOf(e,c);
 return`<div class="card"><b>Centros de coste</b><div class="mut">Centro de trabajo que viene en el Excel de nóminas → código de coste que va en la cuenta del asiento (por ejemplo 640000001-ES012HER-).</div>
 ${L.map((x,i)=>`<div class="row"><div>Centro de trabajo<br><input data-ccn="${i}" value="${esc(x.n)}" style="width:280px"></div><div>Código de coste<br><input data-ccc="${i}" value="${esc(x.c)}" style="width:130px"></div><div><br><button data-ccdel="${i}">Quitar</button></div></div>`).join('')}
 <div class="row"><button data-ccadd="1">+ Añadir centro</button></div></div>`}
function vNominas(e){
 const m=Object.entries(e.nom||{}).sort();
 return`<div class="mar"><div class="mtop"><b>NÓMINAS</b><span>Excel de costes salariales · ${esc(e.nombre)}</span><span class="mtag">${m.length} meses cargados</span></div>
 <label class="nomdrop" id="nomDrop" for="nomFile"><b>Deja aquí el Excel de las nóminas</b><span>o pulsa para elegirlo · .xlsx con una hoja por empresa</span><input type="file" id="nomFile" accept=".xlsx"></label>
 ${m.length?`${m.some(([,x])=>x.cen?.length)?'':`<div class="mc" style="margin:0 14px">${tablaNom(m)}</div>`}${nomDetalle(e)}`:'<div class="empty">Esta empresa no tiene nóminas cargadas.</div>'}</div>`}
/* Resumen anual: todos los meses del ejercicio, como en ContaGestión. Total devengado = T. devengado − kilometraje − dietas − indemnizaciones; SS empresa + trabajador = TOTAL S.S. + DTO. S.S. */
const NOM_ANUAL=[['dev','Total devengado (T. devengado − kilometraje − dietas − indemnizaciones)'],['km','Kilometraje exento'],['dietas','Dietas y manutención'],['ind','Indemnizaciones'],['tss','SS empresa'],['dto','SS trabajador'],['ss','SS empresa + trabajador'],['irpf','Retenciones'],['ant','Anticipos'],['emb','Embargos'],['seg','Seguro'],['liq','Líquido'],['dif','Diferencias']];
const nomNum=(x,k)=>Number(x[k])||0;
function nomVal(x,k){if(!x)return null;const n=nomNum;if(k==='dif')return x.cen?.length||x.man?r2n(nomVal(x,'dev')+n(x,'km')+n(x,'dietas')+n(x,'ind')+n(x,'tss')-n(x,'ss')-n(x,'irpf')-n(x,'ant')-n(x,'emb')-n(x,'seg')-n(x,'liq')):null;if(k==='dev'&&x.td!=null)return r2n(n(x,'td')-n(x,'km')-n(x,'dietas')-n(x,'ind'));return x[k]==null?null:Number(x[k])}
/* Resumen anual escrito a mano: cada importe de cada mes se puede teclear (también en meses sin nómina cargada). Vacío o «—» lo borra. */
function nomEditar(t,e){
 const[p,k]=t.dataset.nom.split('|');delete t.dataset.sucia;
 const txt=t.textContent.replace(/\s+/g,' ').trim(),vac=txt===''||txt==='—'||txt==='-',nom=e.nom??={},x=nom[p],act=x?nomVal(x,k):null;
 if(vac&&act==null)return render();
 const v=vac?null:Celdas.importe(txt);if(!vac&&act!=null&&Math.abs(act-v)<.005)return render();
 const y=x||(nom[p]={man:1,dev:0,ss:0}),n=nomNum;
 if(k==='dev'){if(vac){delete y.td;delete y.dev}else y.td=r2n(v+n(y,'km')+n(y,'dietas')+n(y,'ind'))}
 else if(vac)delete y[k];else y[k]=v;
 if(y.td!=null)y.dev=r2n(n(y,'td')-n(y,'km')-n(y,'dietas')-n(y,'ind'));
 if(k==='tss'||k==='dto')y.ss=r2n(n(y,'tss')+n(y,'dto'));
 if(!y.cen?.length&&!Object.keys(y).some(q=>!['man','dev','ss'].includes(q)&&y[q]!=null)&&!(y.ss||y.dev))delete nom[p];
 save();render()}
function vNomAnual(e){
 const anios=[...new Set(Object.keys(e.nom||{}).map(p=>p.slice(0,4)).concat(String(new Date().getFullYear())))].sort();
 const y=anios.includes(ui.nomAnio)?ui.nomAnio:anios[anios.length-1],MM=Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0')),D=MM.map(p=>(e.nom||{})[p]||null);
 const val=nomVal;

 const rojo=(k,v)=>k==='dif'&&v!=null&&Math.abs(v)>.01?' style="color:#b42318;font-weight:600"':'';
 const filas=NOM_ANUAL.map(([k,t])=>{const V=D.map(x=>val(x,k)),tot=V.some(v=>v!=null)?r2n(V.reduce((a,v)=>a+(v||0),0)):null;
  return`<tr class="${k==='dif'?'nrt vd':''}"><td class="l">${t}</td>${V.map((v,i)=>k==='dif'?`<td${rojo(k,v)}>${v==null?'—':fmt(v)}</td>`:`<td contenteditable="true" spellcheck="false" data-nom="${MM[i]}|${k}"${rojo(k,v)}>${v==null?'—':fmt(v)}</td>`).join('')}<td${rojo(k,tot)}><b>${tot==null?'—':fmt(tot)}</b></td></tr>`}).join('');
 const cab=MM.map((p,i)=>`<th>${MESES_ES[i].charAt(0).toUpperCase()+MESES_ES[i].slice(1,3)} ${y}</th>`).join('');
 return NOM_CSS+`<div class="mar"><div class="mtop"><b>RESUMEN ANUAL</b><span>${esc(e.nombre)}</span><span class="mtag">${D.filter(Boolean).length} de 12 meses con nóminas</span></div>
 <div style="margin:0 18px 10px">Ejercicio <select data-nomanio="1">${anios.map(a=>`<option ${a===y?'selected':''}>${a}</option>`).join('')}</select></div>
 <div class="mc" style="margin:0 14px 12px;overflow:auto"><table class="nomt"><tr class="nh az"><th class="l">Concepto</th>${cab}<th>EJERCICIO ${y}</th></tr>${filas}</table></div><div class="mut" style="margin:0 18px 10px">Puedes escribir a mano cualquier importe de cualquier mes (también de meses sin nómina cargada); vacío o «—» lo borra. Lo escrito sustituye al importe del Excel en este resumen; el asiento del mes sigue usando el desglose por centros de coste.</div></div>`}
/* arrastrar y soltar sobre la zona */
document.addEventListener('dragover',ev=>{const z=ev.target.closest&&ev.target.closest('#nomDrop');if(z){ev.preventDefault();z.classList.add('over')}});
document.addEventListener('dragleave',ev=>{const z=ev.target.closest&&ev.target.closest('#nomDrop');if(z)z.classList.remove('over')});
document.addEventListener('drop',ev=>{const z=ev.target.closest&&ev.target.closest('#nomDrop');if(!z)return;ev.preventDefault();z.classList.remove('over');const f=ev.dataTransfer.files[0];if(f)avisarCarga(cargarNominas(f))});
