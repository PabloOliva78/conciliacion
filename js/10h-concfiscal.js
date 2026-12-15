/* ===== Conciliaciones fiscales (copiadas de ContaGestión): 111, 115, 123, 303 y SII frente a la contabilidad, y plazo de envío al SII ===== */
const cfTol=d=>fuera(d);
/* Conciliación 303 (SII frente a libro): lo que cuenta es la cuota; se da por buena con ±0,90 € (la base solo se muestra) */
const CF303_TOL=0.9,cfTolQ=d=>d!=null&&Math.abs(d)>CF303_TOL+1e-9;
/* celda de diferencia: verde si cuadra, ámbar si el mes no cuadra pero el total del ejercicio sí (se compensa en otro mes), rojo si difiere */
function cfDif(d,totalOk,neutra,tol){const ok=!(tol||cfTol)(d);return '<td class="'+(ok?'gn':neutra?'':totalOk?'':'rd')+'"'+(!ok&&totalOk&&!neutra?' style="font-weight:700;color:#8a5a00;background:#fff3cd" title="Se compensa con otro mes: el total del ejercicio cuadra"':' style="font-weight:700"')+'>'+(Math.abs(d)<.005?'0,00':fmt(d))+'</td>'}
const cfEstado=(hay,ok)=>!hay?'':'<span class="bd '+(ok?'g':'r')+'" style="margin-left:auto">'+(ok?'Cuadra':'Difiere')+'</span>';
/* datos de un modelo de retenciones: por periodo, lo presentado y lo que sale de la contabilidad (nóminas y libro de IVA soportado) */
function cfRetDatos(e,m,y){
 const pv2=(p,tot,partes)=>ngPres(e,m,p,[tot])??ngPres(e,m,p,partes);
 const filas=perList(e,y).map(p=>{const N=ngNomP(e,p),L=deLibros(e,'m'+m,p);let c,k;
  if(m==='111'){c=[ngPres(e,'111',p,['base']),ngPres(e,'111',p,['retN']),ngPres(e,'111',p,['baseP']),ngPres(e,'111',p,['retP'])];k=[ngR(N.reduce((s,x)=>s+(x.base||0),0)),ngR(N.reduce((s,x)=>s+(x.irpf||0),0)),L.a_i||0,L.a_r||0]}
  else if(m==='115'){c=[ngPres(e,'115',p,['base']),ngPres(e,'115',p,['ret'])];k=[L.r_i||0,L.r_r||0]}
  else{c=[pv2(p,'base',['based','baser']),pv2(p,'ret',['retd','retr'])];k=[ngR((L.r_i||0)+(L.d_i||0)),ngR((L.r_r||0)+(L.d_r||0))]}
  return{p,l:perName(p).replace(' '+y,''),c:c.map(x=>x??0),k,hayP:c.some(x=>x!=null)}});
 const n=filas[0].c.length,T={l:'TOTAL',tot:true,c:[],k:[]};for(let j=0;j<n;j++){T.c[j]=ngR(filas.reduce((s,f)=>s+f.c[j],0));T.k[j]=ngR(filas.reduce((s,f)=>s+f.k[j],0))}
 const hay=filas.some(f=>f.hayP||f.k.some(x=>x));return{filas,T,hay,ok:hay&&T.c.every((c,j)=>!cfTol(ngR(c-T.k[j])))}}
function vConcRet(e,m){const y=presYear(e),D=cfRetDatos(e,m,y),
 G=m==='111'?[['Base nóminas (02+05)',0],['Retención nóminas (03+06)',1],['Base profesionales (08)',2],['Retención profesionales (09)',3]]:[['Base',0],['Retención',1]];
 const cab=[['Periodo','l']].concat(G.flatMap(([t])=>['Mod. '+m+' · '+t,'Contabilidad','Diferencia']));
 const filas=D.filas.concat([D.T]).map(f=>'<tr'+(f.tot?' class="tt"':'')+'><td class="l">'+esc(f.l)+'</td>'+G.map(([,j])=>{const d=ngR(f.c[j]-f.k[j]);return '<td>'+fmt(f.c[j])+'</td><td>'+fmt(f.k[j])+'</td>'+cfDif(d,!f.tot&&!cfTol(ngR(D.T.c[j]-D.T.k[j])))}).join('')+'</tr>').join('');
 const fuente={111:'nóminas (pestaña Nóminas: base IRPF y retención) y retenciones a profesionales del libro de soportado (códigos I.PR.*)',115:'libro de soportado (código I.ALQ)',123:'libro de soportado (intereses I.INT y dividendos I.DV, I.DV.E)'}[m];
 return ngTop(e,'CONCILIACIÓN · MODELO '+m,'Lo presentado frente a la contabilidad')
  +ngNota('Compara lo declarado en el modelo '+m+' (Presentados) con la contabilidad: '+fuente+'. Cuadra por el total del ejercicio dentro de la tolerancia de Ajustes; en ámbar, diferencias de un mes que se compensan en otro.')
  +ngCaja('Modelo '+m+' frente a contabilidad · '+y+'<span style="float:right">'+cfEstado(D.hay,D.ok)+'</span>',D.hay?tablaRes(cab,filas):'<div class="mut">Sin datos: no hay importes presentados ni contabilidad de retenciones en '+y+'.</div>')+'</div>'}

/* 202: pagos fraccionados presentados frente al cargo en la cuenta contable de pagos a cuenta (cuentas con operación «Modelo 202» en Empresas → Configurar) */
const CF202_M={'1P':'04','2P':'10','3P':'12'};
function cf202Datos(e,y){const ctas=((e.cfg&&e.cfg.ctas)||[]).filter(a=>a.sel!==false&&a.contra==='m202'),dig=l=>String(l.cuenta||'').replace(/\D/g,'');
 const cont=ym=>ngR((e.mayor||[]).filter(l=>String(mes(l.fecha)).slice(0,7)===ym&&ctas.some(a=>casaCta583(a.n,dig(l)))).reduce((s,l)=>s+(+l.debe||0)-(+l.haber||0),0));
 const filas=['1P','2P','3P'].map(q=>{const ym=y+'-'+CF202_M[q],c=presV(e,'202',y+'-'+q,'res'),k=cont(ym);return{q,ym,c:c==null?0:c,k,hayP:c!=null,hayK:Math.abs(k)>.004}}),
  T={c:ngR(filas.reduce((s,f)=>s+f.c,0)),k:ngR(filas.reduce((s,f)=>s+f.k,0))},hay=ctas.length>0&&filas.some(f=>f.hayP||f.hayK);
 return{ctas,filas,T,hay,ok:hay&&!cfTol(ngR(T.c-T.k))}}
function vConc202(e){const y=presYear(e),D=cf202Datos(e,y),NM={'1P':'1P · abril','2P':'2P · octubre','3P':'3P · diciembre'};
 const fila=(l,c,k,tot,totOk)=>{const d=ngR(c-k);return '<tr'+(tot?' class="tt"':'')+'><td class="l">'+l+'</td><td>'+fmt(c)+'</td><td>'+fmt(k)+'</td>'+cfDif(d,totOk)+'</tr>'},totOk=!cfTol(ngR(D.T.c-D.T.k));
 return ngTop(e,'CONCILIACIÓN · MODELO 202','Pagos fraccionados presentados frente a la contabilidad')
  +ngNota('Compara lo presentado del 202 (Presentados) con lo cargado en la cuenta de pagos a cuenta del impuesto de sociedades (la que tenga la operación «Modelo 202» en Empresas → Configurar), en el mes del pago: abril, octubre y diciembre. Cuadra por el total del ejercicio dentro del margen; en ámbar, un pago que se compensa con otro.')
  +(D.ctas.length?'':ngNota('⚠ No hay ninguna cuenta con la operación «Modelo 202»: añádela en Empresas → Configurar.',1))
  +ngCaja('Modelo 202 frente a contabilidad · '+y+'<span style="float:right">'+cfEstado(D.hay,D.ok)+'</span>',D.hay?tablaRes([['Pago','l'],'Mod. 202 presentado','Contabilidad (cargo del mes)','Diferencia'],D.filas.map(f=>fila(NM[f.q],f.c,f.k,0,totOk)).join('')+fila('TOTAL',D.T.c,D.T.k,1,totOk)):'<div class="mut">Sin datos: no hay 202 presentado ni cargos en la cuenta de pagos a cuenta de '+y+'.</div>')+'</div>'}

/* 303: SII frente a libros, periodo a periodo (emitidas y recibidas) */
function cfSumBk(M){let b=0,q=0;for(const x of Object.values(M))for(const v of Object.values(x.bk)){b+=v[0];q+=v[1]}return[ngR(b),ngR(q)]}
function cfSumSii(L,p){let b=0,q=0;for(const s of L)if(perK(s.per)===p)for(const v of Object.values(s.bk)){b+=v[0];q+=v[1]}return[ngR(b),ngR(q)]}
function cf303(e,y){const ps=perList(e,y),old=ui.per,out={E:[],R:[]};
 try{for(const p of ps){ui.per=p;const L={E:cfSumBk(libroInv(e,'E')),R:cfSumBk(libroInv(e,'R'))};for(const t of['E','R']){const s=cfSumSii(e.sii?.[t]||[],p);out[t].push({p,l:perName(p).replace(' '+y,''),s,k:L[t]})}}}finally{ui.per=old}
 for(const t of['E','R']){const T={l:'TOTAL',tot:true,s:[0,0],k:[0,0]};out[t].forEach(f=>{T.s[0]+=f.s[0];T.s[1]+=f.s[1];T.k[0]+=f.k[0];T.k[1]+=f.k[1]});T.s=T.s.map(ngR);T.k=T.k.map(ngR);out[t].push(T)}return out}
function vConc303(e){const y=presYear(e),D=cf303(e,y);
 const bloque=(t,tit)=>{const F=D[t],T=F[F.length-1],hay=F.some(f=>f.s[0]||f.s[1]||f.k[0]||f.k[1]),ok=hay&&!cfTolQ(ngR(T.s[1]-T.k[1]));
  const cab=[['Periodo','l'],'Base · SII','Base · libro','Diferencia','Cuota · SII','Cuota · libro','Diferencia'];
  const filas=F.map(f=>{const db_=ngR(f.s[0]-f.k[0]),dq=ngR(f.s[1]-f.k[1]);return '<tr'+(f.tot?' class="tt"':'')+'><td class="l">'+esc(f.l)+'</td><td>'+fmt(f.s[0])+'</td><td>'+fmt(f.k[0])+'</td>'+cfDif(db_,!f.tot&&!cfTol(ngR(T.s[0]-T.k[0])),1)+'<td>'+fmt(f.s[1])+'</td><td>'+fmt(f.k[1])+'</td>'+cfDif(dq,!f.tot&&!cfTolQ(ngR(T.s[1]-T.k[1])),0,cfTolQ)+'</tr>'}).join('');
  return ngCaja(tit+' · '+y+'<span style="float:right">'+cfEstado(hay,ok)+'</span>',hay?tablaRes(cab,filas):'<div class="mut">Sin datos: carga el libro de IVA y el CSV del SII ('+(t==='E'?'emitidas':'recibidas')+') en '+y+'.</div>','flex:1 1 560px;min-width:0')};
 return ngTop(e,'CONCILIACIÓN · MODELO 303','SII frente a libros de IVA')
  +ngNota('Compara lo declarado en el SII con el libro de IVA, periodo a periodo. Cuadra si la cuota difiere como mucho ±0,90 €; la base se muestra pero no decide. Del libro de emitidas ya no cuentan las autorrepercutidas, las retenciones ni el recargo, igual que en el cruce de «Libros agregados SII».')+'<div style="display:flex;flex-wrap:wrap;align-items:flex-start">'+bloque('E','Facturas emitidas · IVA repercutido')+bloque('R','Facturas recibidas · IVA soportado')+'</div></div>'}

/* SII emitidas / recibidas: totales, descuadre por código y listas A (solo libro), B (solo SII) y C (importes distintos) */
const cfTopeSii=200;
function cfSiiDatos(e,t,y,p){const old=ui.per;let R;try{ui.per=p||null;R=cruzar(e,t)}finally{ui.per=old}
 const anio=r=>String(r.s?r.s.per:mes(r.l.fecha)).slice(0,4);R=R.filter(r=>anio(r)===String(y));
 const tot=o=>{let b=0,q=0;for(const v of Object.values(o||{})){b+=v[0];q+=v[1]}return[ngR(b),ngR(q)]};
 const lb=R.filter(r=>r.l),sb=R.filter(r=>r.s),LT=lb.reduce((a,r)=>{const x=tot(r.l.bk);return[a[0]+x[0],a[1]+x[1]]},[0,0]),ST=sb.reduce((a,r)=>{const x=tot(r.s.bk);return[a[0]+x[0],a[1]+x[1]]},[0,0]);
 const cods={};R.filter(r=>r.l&&r.s).forEach(r=>{const k=[...r.l.cod].sort().join(' + '),x=cods[k]??={cod:k,n:0,bc:0,bs:0,cc:0,cs:0},a=tot(r.l.bk),b=tot(r.s.bk);x.n++;x.bc+=a[0];x.bs+=b[0];x.cc+=a[1];x.cs+=b[1]});
 return{R,A:R.filter(r=>r.est==='Solo en libro'),B:R.filter(r=>r.est==='Solo en SII'),C:R.filter(r=>r.est==='Dif. de importe'||r.est==='Mal declarada'),nL:lb.length,nS:sb.length,LT:LT.map(ngR),ST:ST.map(ngR),tot,
  cods:Object.values(cods).map(x=>({...x,db:ngR(x.bc-x.bs),dc:ngR(x.cc-x.cs)})).filter(x=>Math.abs(x.db)>=.005||Math.abs(x.dc)>=.005).sort((a,b)=>Math.abs(b.dc)+Math.abs(b.db)-Math.abs(a.dc)-Math.abs(a.db))}}
function vConcSii(e,t){const y=presYear(e),ps=['',...perList(e,y)],p=ui.ngPerS&&ps.includes(ui.ngPerS)?ui.ngPerS:'',D=cfSiiDatos(e,t,y,p),em=t==='E',tit=em?'EMITIDAS':'RECIBIDAS';
 const dB=ngR(D.LT[0]-D.ST[0]),dQ=ngR(D.LT[1]-D.ST[1]),hay=D.nL||D.nS,ok=hay&&!cfTol(dB)&&!cfTol(dQ)&&!D.A.length&&!D.B.length&&!D.C.length;
 const ys=[...new Set([y-1,y,y+1,...meses(e).map(q=>+String(q).slice(0,4)).filter(Boolean)])].sort(),sel='<label><b>Ejercicio</b> <select id="ngEje">'+ys.map(a=>'<option'+(a===y?' selected':'')+'>'+a+'</option>').join('')+'</select></label> <label><b>Periodo</b> <select id="ngPerS"><option value="">Todo el ejercicio</option>'+ps.slice(1).map(q=>'<option value="'+q+'"'+(q===p?' selected':'')+'>'+perName(q)+'</option>').join('')+'</select></label>';
 const orig='Conciliación SII '+(em?'emitidas':'recibidas'),lkL=(r,txt)=>navLink('libro',t,r.l.fac,orig,txt),lkS=(r,txt)=>navLink('sii',t,r.s.fac,orig,txt);
  const fdm=f=>String(f||'');
  const motivo=(r,k)=>{
   if(k==='A')return 'No está en el SII descargado de este periodo: comprueba que se haya enviado, que su nº de factura coincida o carga la descarga completa del SII';
   if(k==='B'){const lado=em?'R':'S',ls=(e.libro||[]).filter(x=>ladoDe(x)===lado&&suelto(x.factura)===suelto(r.s.fac));
    if(!ls.length)return 'No está en el libro de '+(em?'emitidas':'recibidas')+' cargado: revisa el nº de factura (y el NIF) o carga el libro completo';
    const cods=[...new Set(ls.map(x=>x.codigo||'(sin código)'))].join(' + '),dentro=ls.filter(x=>String(mes(x.fecha)).slice(0,4)===String(y)&&(!p||enPeriodo(x,p)));
    if(!dentro.length)return 'Está en el libro ('+cods+') con fecha '+fdm(ls[0].fecha)+', fuera del periodo: pásala al periodo del SII o concilia el periodo en que está contabilizada';
    const exc=x=>em?(SIGNO_R.has(x.codigo)||isRet(x.codigo)):isRet(x.codigo);
    if(dentro.every(exc))return 'Está en el libro pero con código '+cods+', que no cuenta en esta conciliación: si debe ir al SII, corrige el código en el libro';
    return 'Está en el libro ('+cods+') y no se empareja: revisa el nº de factura'+(em?'':' y el NIF');}
   const a=bk1(r.l.bk),b=bk1(r.s.bk);
   if(r.est==='Mal declarada')return 'Mal declarada: '+(r.why||[]).join(' · ')+' → corrige la clasificación o la clave en el SII, o el código en el libro';
   const q=[];if(Math.abs(a[0]-b[0])>=.005)q.push('base '+fmt(a[0])+' en el libro y '+fmt(b[0])+' en el SII');if(Math.abs(a[1]-b[1])>=.005)q.push('cuota '+fmt(a[1])+' en el libro y '+fmt(b[1])+' en el SII');
   return 'Importes distintos ('+(q.join('; ')||'revisa el desglose')+') → corrige el importe en el libro de D365 o en el SII';};
  const sc=h=>'<div class="cf-sc" style="max-height:min(460px,60vh);overflow:auto">'+h+'</div>',lim=(L)=>L.slice(0,cfTopeSii),mas=n=>n>cfTopeSii?'<div class="mut">Se ven '+cfTopeSii+' de '+n+'.</div>':'';
 const dsc2=bk=>dsc(bk);
 const resumen=tablaRes([['','l'],em?'Contabilizado (libro repercutido)':'Contabilizado (libro soportado)','Declarado en el SII','Diferencia'],
  '<tr><td class="l">Nº de facturas</td><td>'+D.nL+'</td><td>'+D.nS+'</td><td class="'+(D.nL===D.nS?'gn':'rd')+'">'+(D.nL-D.nS)+'</td></tr>'
  +'<tr><td class="l">Base imponible</td><td>'+fmt(D.LT[0])+'</td><td>'+fmt(D.ST[0])+'</td><td class="'+cls(dB)+'">'+fmt(dB)+'</td></tr>'
  +'<tr><td class="l">Cuota '+(em?'repercutida':'soportada')+'</td><td>'+fmt(D.LT[1])+'</td><td>'+fmt(D.ST[1])+'</td><td class="'+cls(dQ)+'">'+fmt(dQ)+'</td></tr>');
 const porCod=D.cods.length?tablaRes([['Código de impuesto (libro)','l'],'Facturas','Base libro','Base SII','Dif. base','Cuota libro','Cuota SII','Dif. cuota'],D.cods.map(x=>'<tr><td class="l">'+esc(x.cod)+'</td><td>'+x.n+'</td><td>'+fmt(x.bc)+'</td><td>'+fmt(x.bs)+'</td><td class="'+cls(x.db)+'">'+fmt(x.db)+'</td><td>'+fmt(x.cc)+'</td><td>'+fmt(x.cs)+'</td><td class="'+cls(x.dc)+'">'+fmt(x.dc)+'</td></tr>').join('')):'<div class="mut">Ningún código descuadra.</div>';
 const lista=(L,cab,fila)=>L.length?tablaRes(cab,lim(L).map(fila).join(''))+mas(L.length):'<div class="mut">Ninguna.</div>';
 const bk1=(o)=>{const x=D.tot(o);return x};
 const A=lista(D.A,[['Factura','l'],['Códigos','l'],'Base libro','Cuota libro',['Qué pasa / qué hacer','l']],r=>{const x=bk1(r.l.bk);return '<tr><td class="l">'+lkL(r,esc(r.l.fac))+'</td><td class="l">'+esc([...r.l.cod].join(', '))+'</td><td>'+lkL(r,fmt(x[0]))+'</td><td>'+lkL(r,fmt(x[1]))+'</td><td class="l">'+esc(motivo(r,'A'))+'</td></tr>'});
 const B=lista(D.B,[['Factura','l'],['Clave','l'],'Base SII','Cuota SII',['Qué pasa / qué hacer','l']],r=>{const x=bk1(r.s.bk);return '<tr><td class="l">'+lkS(r,esc(r.s.fac))+'</td><td class="l">'+esc(r.s.clave||'')+'</td><td>'+lkS(r,fmt(x[0]))+'</td><td>'+lkS(r,fmt(x[1]))+'</td><td class="l">'+esc(motivo(r,'B'))+'</td></tr>'});
 const C=lista(D.C,[['Factura','l'],['Códigos','l'],'Base libro','Base SII','Cuota libro','Cuota SII',['Qué pasa / qué hacer','l']],r=>{const a=bk1(r.l.bk),b=bk1(r.s.bk);return '<tr><td class="l">'+lkL(r,esc(r.l.fac))+'</td><td class="l">'+esc([...r.l.cod].join(', '))+'</td><td>'+lkL(r,fmt(a[0]))+'</td><td>'+lkS(r,fmt(b[0]))+'</td><td>'+lkL(r,fmt(a[1]))+'</td><td>'+lkS(r,fmt(b[1]))+'</td><td class="l">'+esc(motivo(r,'C'))+'</td></tr>'});
 return ngTop(e,'CONCILIACIÓN SII vs CONTABILIDAD · '+tit,'Cruce por número de factura')
  +ngNota(em?'En el libro no cuentan las autorrepercutidas, el recargo de equivalencia ni las retenciones.':'En el libro no cuentan las retenciones (I.*); las importaciones (S.EX.*) y las DUA sí cuentan.')
   /* fila 1: Total y Descuadre por código, lado a lado; fila 2: A, B y C, lado a lado (se pasan a otra línea solo si no caben) */
   +'<div style="display:flex;flex-wrap:wrap;align-items:flex-start">'
   +ngCaja('Total '+(p?perName(p):'del ejercicio '+y),'<div style="display:flex;gap:8px;align-items:center;margin:2px 0 8px">'+cfEstado(hay,ok)+sel+'</div>'+(hay?resumen:'<div class="mut">Falta cargar el libro de IVA y/o el CSV del SII ('+(em?'emitidas':'recibidas')+') de '+y+'.</div>'),'flex:0 1 auto')
   +(hay?ngCaja('Descuadre por código de impuesto',porCod,'flex:0 1 auto'):'')+'</div>'
   +(hay?'<div style="display:flex;flex-wrap:wrap;align-items:flex-start">'+ngCaja('A · Contabilizadas que no están en el SII ('+D.A.length+')',sc(A),'flex:0 1 auto')+ngCaja('B · Declaradas en el SII que no están contabilizadas ('+D.B.length+')',sc(B),'flex:0 1 auto')+ngCaja('C · En ambos con importes o clasificación distintos ('+D.C.length+')',sc(C),'flex:1 1 440px')+'</div>':'')+'</div>'}
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='ngPerS'){ui.ngPerS=t.value;render()}if(t&&t.id==='ngEje'){ui.eje=t.value;ui.ngPerS='';render()}if(t&&t.id==='ngMes'){ui.ngMes=t.value;render()}if(t&&t.id==='ngVer'){ui.ngVer=t.value;render()}});

/* plazo de envío al SII: 4 días naturales desde la fecha de la factura (emitidas) o de su contabilización (recibidas) */
const CF_DIAS=4;
function cfDia(v){const t=String(v??'').trim();let m=t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/),a,mo,d;if(m){d=+m[1];mo=+m[2];a=+m[3]}else{m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m)return null;a=+m[1];mo=+m[2];d=+m[3]}return Date.UTC(a,mo-1,d)/864e5}
const cfFecha=n=>n==null?'':new Date(n*864e5).toISOString().slice(0,10).split('-').reverse().join('/');
function cfPlazoDatos(e,t,ym){const L=e.siiL?.[t];if(!L||!L.r.length)return null;const h=L.h,ix=re=>h.findIndex(x=>re.test(x));
 const cRef=ix(t==='E'?/^Fecha Expedici/i:/^Fecha Registro/i),cFac=ix(/^N.\s*Serie|^Nº Serie|Factura/i),cNom=ix(/^(Nombre|Raz.n)/i);
 const cEnv=ix(/env[ií]o|presentaci/i);
 const filas=L.r.filter(r=>r.p===ym).map(r=>{const env0=cEnv>=0?r.v[cEnv]:r.v.find(x=>/^\d{1,2}-\d{1,2}-\d{4} \d{2}:\d{2}:\d{2}/.test(String(x||'')));const ref=cDiaR(r.v[cRef]),env=cfDia(env0);return{fac:r.v[cFac]||'',no:cNom>=0?r.v[cNom]||'':'',ref,env,dias:ref!=null&&env!=null?env-ref:null}});
 return{filas,sinCol:cRef<0}}
const cDiaR=v=>cfDia(v);
function vPlazoSii(e){const y=presYear(e),mm=ui.ngMes||String(Math.max(1,new Date().getMonth()+(new Date().getDate()>15?1:0))).padStart(2,'0'),ver=ui.ngVer||'tarde',ym=y+'-'+mm;
 const bloque=(t,tit,regla)=>{const D=cfPlazoDatos(e,t,ym);
  if(!D)return ngCaja(tit,'<div class="mut">Sin envíos cargados. Cárgalos en «Libros agregados SII» (CSV tal cual, con la columna de envío).</div>');
  const con=D.filas.filter(x=>x.dias!=null),tarde=con.filter(x=>x.dias>CF_DIAS),peor=tarde.reduce((a,x)=>Math.max(a,x.dias-CF_DIAS),0),lista=(ver==='todas'?con:tarde).sort((a,b)=>b.dias-a.dias);
  return ngCaja(tit+'<span style="float:right">'+(tarde.length?'<span class="bd r">'+tarde.length+' fuera de plazo</span>':'<span class="bd g">Todas en plazo</span>')+'</span>',
   '<div class="mut" style="margin-bottom:6px">'+(con.length-tarde.length)+' en plazo de '+D.filas.length+(D.filas.length-con.length?' · '+(D.filas.length-con.length)+' sin fecha':'')+(peor?' · mayor retraso '+peor+' día(s)':'')+' · '+regla+'</div>'
   +(lista.length?tablaRes([['Factura','l'],['Tercero','l'],t==='E'?'Fecha factura':'Contabilización','Enviada al SII','Días','Estado'],lista.slice(0,500).map(x=>'<tr><td class="l">'+esc(x.fac)+'</td><td class="l">'+esc(x.no)+'</td><td>'+cfFecha(x.ref)+'</td><td>'+cfFecha(x.env)+'</td><td>'+x.dias+'</td><td>'+(x.dias>CF_DIAS?'<span class="bd r">'+(x.dias-CF_DIAS)+' día(s) tarde</span>':'<span class="bd g">En plazo</span>')+'</td></tr>').join('')):'<div class="mut">Nada que mostrar.</div>'))};
 const MS=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 return ngTop(e,'PLAZO DE ENVÍO AL SII','4 días naturales')
  +'<div class="row" style="margin:0 18px 8px;gap:8px"><select id="ngMes">'+MS.map((n,i)=>{const v=String(i+1).padStart(2,'0');return '<option value="'+v+'"'+(v===mm?' selected':'')+'>'+n+'</option>'}).join('')+'</select><select id="ngVer"><option value="tarde"'+(ver==='tarde'?' selected':'')+'>Solo las fuera de plazo</option><option value="todas"'+(ver==='todas'?' selected':'')+'>Todas</option></select></div>'
  +ngNota('Plazo de '+CF_DIAS+' días naturales: desde la fecha de la factura (emitidas) o desde su contabilización (recibidas) hasta el día del envío al SII. Se lee del CSV del SII cargado «tal cual» en Libros agregados SII.')
  +bloque('E','Facturas emitidas','días entre la fecha de la factura y el envío')+bloque('R','Facturas recibidas','días entre la contabilización y el envío')+'</div>'}

nuevoMod('Conciliaciones fiscales',['111','115','123','303','SII emitidas','SII recibidas','Plazo SII'],(e,t)=>t<3?vConcRet(e,['111','115','123'][t]):t===3?vConc303(e):t===4?vConcSii(e,'E'):t===5?vConcSii(e,'R'):vPlazoSii(e));
