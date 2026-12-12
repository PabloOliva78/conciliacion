/* ===== Estados financieros (copiados de ContaGestión): Sumas y saldos, Balance de situación y Pérdidas y ganancias.
   Se montan con las mismas partidas y cuentas que la hoja EstFinan, a partir del balance de sumas y saldos del ejercicio (Excel de Dynamics) o, si no hay, del mayor cargado.
   El Excel se guarda en e.ss[ejercicio]. Todo el cálculo es local. ===== */
const efN=v=>Math.round((+v||0)*100)/100+0;
const efG=v=>v==null||Math.abs(v)<.005?'-':fmt(v);
const efSS=e=>(e.ss??={});
/* Excel del balance de sumas y saldos de Dynamics: cuenta, nombre, saldo de apertura, débito, crédito, ajustes, transacciones de cierre, saldo de cierre.
   «cierre» = saldo antes de las transacciones de cierre (la PyG sigue en las cuentas 6 y 7) */
function efLeerHoja(rows){const h=rows.findIndex(f=>(f||[]).some(c=>/^(mainaccount|cuenta)$/i.test(String(c==null?'':c).trim()))&&f.some(c=>/saldo de apertura/i.test(String(c==null?'':c))));
 if(h<0)return null;const cab=Array.from(rows[h],c=>String(c==null?'':c).toLowerCase()),col=re=>cab.findIndex(c=>re.test(c));
 const ix={cta:col(/mainaccount|^cuenta/),nom:col(/nombre/),ape:col(/saldo de apertura/),deb:col(/d[eé]bito/),cre:col(/cr[eé]dito/),aju:col(/ajustes/),cie:col(/saldo de cierre/)};
 const n=v=>typeof v==='number'?v:(v==null||v===''?0:(num(v)||0));
 const L=rows.slice(h+1).filter(f=>f&&/^\d{3,}$/.test(String(f[ix.cta]==null?'':f[ix.cta]).trim())).map(f=>{const ap=n(f[ix.ape]),debe=n(f[ix.deb]),haber=n(f[ix.cre]),aj=ix.aju>=0?n(f[ix.aju]):0,d=String(f[ix.cta]).trim();
  return{digitos:d,cuenta:d,nombre:String(f[ix.nom]==null?'':f[ix.nom]),ap:efN(ap),debe:efN(debe),haber:efN(haber),cierre:efN(ap+debe-haber+aj),final:ix.cie>=0?efN(n(f[ix.cie])):0}});
 return L.length?L:null}
/* líneas del ejercicio y su origen: 'excel' (balance de sumas y saldos cargado), 'apertura' (sin balance de ese año: saldos de apertura del siguiente, solo cuentas de balance) o 'mayor' (calculado con el mayor cargado) */
function efLineas(e,y){const S=efSS(e),a=S[y],b=S[y+1];
 if(a&&a.lines&&a.lines.length)return{l:a.lines,origen:'excel',nombre:a.name};
 if(b&&b.lines&&b.lines.length){const l=b.lines.filter(x=>/^[1-5]/.test(x.digitos)&&Math.abs(+x.ap||0)>.005).map(x=>({...x,ap:0,debe:0,haber:0,cierre:x.ap}));if(l.length)return{l,origen:'apertura'}}
 const m=new Map();(e.mayor||[]).forEach(r=>{if(String(mes(r.fecha)).slice(0,4)!==String(y))return;const d=String(r.cuenta==null?'':r.cuenta).replace(/\D/g,'');if(d.length<3)return;
  const o=m.get(d)||{digitos:d,cuenta:d,nombre:r.nombre||r.descripcion||'',ap:0,debe:0,haber:0,cierre:0};o.debe+=+r.debe||0;o.haber+=+r.haber||0;m.set(d,o)});
 const l=[...m.values()].map(o=>({...o,debe:efN(o.debe),haber:efN(o.haber),cierre:efN(o.debe-o.haber)}));
 return l.length?{l,origen:'mayor'}:{l:[],origen:''}}
/* motor: valor de cada partida del balance (D = ejercicio, E = apertura) y de la PyG (I) con las cuentas del PGC */
function efCtx(lineas){const ss=lineas||[],cache=new Map(),campo={c:'cierre',a:'ap',d:'debe',h:'haber'};
 const suma=(col,pre)=>{const k=col+pre;if(cache.has(k))return cache.get(k);let s=0;ss.forEach(l=>{if(String(l.digitos).startsWith(pre))s+=(l[campo[col]]||0)});s=efN(s);cache.set(k,s);return s};
 const filas={};EF_BAL.forEach(f=>{filas['D'+f[0]]=f[3];filas['E'+f[0]]=f[4]});EF_PYG.forEach(f=>{filas['I'+f[0]]=f[3]});EF_ND.forEach(f=>{filas['D'+f[0]]=f[3]});
 const memo=new Map(),EXTRA={},sinPartida=[];
 const val=(col,row)=>{const key=col+row;if(memo.has(key))return memo.get(key);const e=filas[key];let v=0;
  if(!e)v=0;else if(e.k==='leaf')v=e.t.reduce((s,[sg,c0,p])=>s+sg*suma(c0,p),0)+(EXTRA[key]||0);else if(e.k==='refs')v=e.r.reduce((s,r)=>s+val(e.c,r),0);
  if(e&&e.neg)v=-v;v=efN(v);memo.set(key,v);return v};
 /* ninguna cuenta se queda fuera: la que no casa con ninguna partida va a la de su subgrupo del PGC (según sea deudora o acreedora) */
 const pref=[];[EF_BAL,EF_PYG].forEach(T=>T.forEach(f=>{if(f[3]&&f[3].k==='leaf')f[3].t.forEach(([sg,,p])=>{if(sg>0)pref.push(p)})}));
 ss.forEach(l=>{const d=String(l.digitos||'');if(!/^[1-7]/.test(d)||pref.some(p=>d.startsWith(p)))return;
  if(Math.abs(+l.cierre||0)<.005&&Math.abs(+l.ap||0)<.005)return;const g2=d.slice(0,2),g1=d[0];
  if(/^[67]/.test(d)){const r=EF_FALLBACK_PYG[g2];if(r){EXTRA['I'+r]=(EXTRA['I'+r]||0)+(+l.cierre||0);sinPartida.push({d,n:l.nombre,v:l.cierre,fila:'I'+r})}return}
  [['D','cierre'],['E','ap']].forEach(([col,k])=>{const v=+l[k]||0;if(Math.abs(v)<.005)return;const Mp=v>0?EF_FALLBACK_DEU:EF_FALLBACK_ACR,r=Mp[g2]||Mp[g1];
   if(r){EXTRA[col+r]=(EXTRA[col+r]||0)+v;if(col==='D')sinPartida.push({d,n:l.nombre,v,fila:'D'+r})}})});
 return{val,suma,ss,sinPartida}}

/* ---------- pantallas ---------- */
const efTop=(e,tit,desc,ej)=>'<div class="mar"><div class="mtop"><b>'+esc(tit)+'</b><span>'+esc(desc)+' · '+esc(e.nombre)+'</span><span class="mtag">Ejercicio '+ej+'</span></div>';
function efCarga(e,ej,L){const S=efSS(e)[ej];
 return ngCaja('Balance de sumas y saldos del ejercicio '+ej,'<div style="margin-bottom:6px">'+(S?'Cargado: <b>'+esc(S.name)+'</b> · '+S.lines.length+' cuentas <button data-efq="del">Quitar</button>':L.origen==='mayor'?'<span class="mut">Sin Excel de este ejercicio: se usa el mayor cargado (sin saldos de apertura).</span>':L.origen==='apertura'?'<span class="mut">Sin Excel de este ejercicio: solo salen las cuentas de balance, con los saldos de apertura del ejercicio siguiente.</span>':'<span class="mut">Todavía no hay datos de este ejercicio.</span>')+'</div>'
  +'<div>Excel de Dynamics (cuenta, nombre, saldo de apertura, débito, crédito y saldo de cierre): <input type="file" id="efXlsx" accept=".xlsx,.xls" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 8px;font:inherit"></div>')}
const efSinDatos=(e,ej,tit,desc)=>efTop(e,tit,desc,ej)+efCarga(e,ej,{l:[],origen:''})+ngNota('Carga el balance de sumas y saldos de '+ej+' (Excel de Dynamics) o el mayor de ese ejercicio. Con él se montan el balance de situación y la cuenta de pérdidas y ganancias.')+'</div>';
function efNota(L,ej){return L.origen==='mayor'?'<b>Calculado con el mayor cargado</b>: no incluye saldos de apertura, así que el balance de situación solo es fiable si el mayor lleva el asiento de apertura; la cuenta de pérdidas y ganancias sí lo es.':L.origen==='apertura'?'Sin balance de sumas y saldos de '+ej+': solo cuentas de balance con la apertura de '+(ej+1)+'.':''}

function vSumas(e){const ej=presYear(e),L=efLineas(e,ej);if(!L.l.length)return efSinDatos(e,ej,'SUMAS Y SALDOS','Balance de sumas y saldos');
 const O={g:ui.efG!==false,s:ui.efS!==false,c:ui.efC!==false},q=String(ui.efQ||'').toUpperCase(),ls=L.l.slice().sort((a,b)=>String(a.digitos).localeCompare(String(b.digitos)));
 const sm=(A,k)=>efN(A.reduce((s,l)=>s+(+l[k]||0),0)),num4=v=>'<td>'+efG(v)+'</td>',tots=A=>num4(sm(A,'ap'))+num4(sm(A,'debe'))+num4(sm(A,'haber'))+num4(sm(A,'cierre'));
 const oc=t=>q&&t.toUpperCase().indexOf(q)<0?' style="display:none"':'';
 const fil=l=>'<tr data-efrow="'+esc((l.digitos+' '+(l.nombre||'')).toUpperCase())+'"'+oc(l.digitos+' '+(l.nombre||''))+'><td class="l">'+esc(l.digitos)+'</td><td class="l">'+esc(l.nombre||'')+'</td>'+num4(l.ap)+num4(l.debe)+num4(l.haber)+num4(l.cierre)+'</tr>';
 const d=l=>String(l.digitos),cuerpo=[...new Set(ls.map(l=>d(l).charAt(0)))].map(g=>{const G=ls.filter(l=>d(l).charAt(0)===g);
  return(O.g?'<tr style="font-weight:700;background:#e8f0fe"><td class="l">'+g+'</td><td class="l">'+esc(PGC_GR[g]||'Grupo '+g)+'</td>'+tots(G)+'</tr>':'')
   +[...new Set(G.map(l=>d(l).slice(0,2)))].map(sg=>{const S=ls.filter(l=>d(l).slice(0,2)===sg);return(O.s?'<tr style="font-weight:600;background:#f4f8fe"><td class="l">'+sg+'</td><td class="l">'+esc(PGC_SUB[sg]||'Subgrupo '+sg)+'</td>'+tots(S)+'</tr>':'')+(O.c?S.map(fil).join(''):'')}).join('')}).join('');
 const tD=sm(ls,'debe'),tH=sm(ls,'haber'),tA=sm(ls,'ap'),tC=sm(ls,'cierre'),cuadra=Math.abs(tD-tH)<.01&&Math.abs(tC)<.01&&Math.abs(tA)<.01||(L.origen!=='excel'&&Math.abs(tD-tH)<.01);
 const chk=(k,t)=>'<label style="margin-right:12px"><input type="checkbox" data-efopt="'+k+'"'+(O[k]?' checked':'')+'> '+t+'</label>';
 return efTop(e,'SUMAS Y SALDOS','Balance de sumas y saldos · '+ls.length+' cuentas',ej)+efCarga(e,ej,L)+(efNota(L,ej)?ngNota(efNota(L,ej)):'')
  +ngCaja('Cuentas del ejercicio '+ej,'<div style="margin-bottom:6px">Mostrar: '+chk('g','Grupos')+chk('s','Subgrupos')+chk('c','Cuentas')+' Buscar cuenta o nombre <input id="efQ" value="'+esc(ui.efQ||'')+'" size="26" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 8px;font:inherit"></div>'
   +'<div style="margin:4px 0 8px">'+(cuadra?'<span style="display:inline-block;padding:2px 12px;border-radius:12px;border:1.5px solid #188038;background:#e4f5ec">✓ Cuadra: total debe = total haber'+(L.origen==='excel'?' y saldos a cero':'')+'</span>':'<span style="display:inline-block;padding:2px 12px;border-radius:12px;border:1.5px solid #d93025;background:#fdecea">✖ No cuadra · debe − haber '+fmt(efN(tD-tH))+' · suma de saldos '+fmt(tC)+'</span>')+'</div>'
   +tablaRes([['Cuenta','l'],['Nombre','l'],'Saldo de apertura','Debe','Haber','Saldo de cierre'],cuerpo+'<tr style="font-weight:700"><td class="l">TOTAL</td><td></td>'+tots(ls)+'</tr>')
   +ngNota('Grupos y subgrupos con los nombres del Plan General de Contabilidad (RD 1514/2007). Saldo deudor en positivo, acreedor en negativo. «Saldo de cierre» es el saldo antes de las transacciones de cierre.'))+'</div>'}

function efEstados(e){const ej=presYear(e),L=efLineas(e,ej);if(!L.l.length)return null;const X=efCtx(L.l),LA0=efLineas(e,ej-1),parcial=LA0.origen==='apertura',XA=LA0.l.length&&!parcial?efCtx(LA0.l):null;
 return{ej,L,X,XA,parcial,vAnt:r=>XA?XA.val('D',r):X.val('E',r)}}
const efNivel=(t)=>nivelEF(t);
const efTab=(c,f)=>tablaRes(c,f).replace('<table class="res">','<table class="res" style="table-layout:fixed;width:100%"><colgroup><col style="width:52%"><col style="width:16%"><col style="width:16%"><col style="width:16%"></colgroup>');
const efFila=(n,a,b,c,d)=>'<tr style="'+(n===1?'font-weight:700;background:#e8f0fe':n===2?'font-weight:600;background:#f4f8fe':'')+'"><td class="l" style="padding-left:'+(n===1?8:n===2?20:34)+'px">'+esc(a)+'</td><td class="l mut">'+esc(b||'')+'</td><td>'+c+'</td><td>'+d+'</td></tr>';
function vBsit(e){const S=efEstados(e);if(!S)return efSinDatos(e,presYear(e),'BALANCE DE SITUACIÓN','Cuentas del PGC por partida');const{ej,L,X,XA,vAnt}=S;
 const desc=efN(X.val('D',107)-(X.val('D',110)+X.val('D',135)+X.val('D',150))),descA=efN(vAnt(107)-(vAnt(110)+vAnt(135)+vAnt(150)));
 const tabla=(fs,tit)=>efTab([[tit,'l'],['Cuentas PGC','l'],String(ej),String(ej-1)],fs.map(f=>efFila(efNivel(f[1]),f[1],f[2],efG(X.val('D',f[0])),efG(vAnt(f[0])))).join(''));
 const av=[];if(Math.abs(desc)>.01)av.push('El balance de '+ej+' descuadra en '+fmt(desc));if(X.sinPartida.length)av.push('Cuentas sin línea propia en el modelo, sumadas en la partida de su subgrupo del PGC (revisa si deben ir en otra): '+X.sinPartida.map(x=>x.d+' '+(x.n||'')+' ('+fmt(x.v)+')').join(' · '));
 if(!XA)av.push('Columna '+(ej-1)+': saldo de apertura de '+ej+' (no hay balance de sumas y saldos de '+(ej-1)+' completo).');
 return efTop(e,'BALANCE DE SITUACIÓN','Montado con las partidas de la hoja EstFinan',ej)+efCarga(e,ej,L)+(efNota(L,ej)?ngNota(efNota(L,ej)):'')+(av.length?'<div style="margin:0 18px 10px">'+av.map(x=>'<div style="margin:2px 0;padding:4px 12px;border-radius:12px;border:1.5px solid #f2c200;background:#fff6cf">'+x+'</div>').join('')+'</div>':'')
  +ngCaja('Balance de situación · descuadre '+ej+': '+fmt(desc)+' · '+(ej-1)+': '+fmt(descA),tabla(EF_BAL.filter(f=>f[0]<=107),'ACTIVO')+'<div style="height:12px"></div>'+tabla(EF_BAL.filter(f=>f[0]>=110),'PATRIMONIO NETO Y PASIVO'))+'</div>'}
function vPyg(e){const S=efEstados(e);if(!S)return efSinDatos(e,presYear(e),'PÉRDIDAS Y GANANCIAS','Cuenta de resultados');const{ej,L,X,XA}=S;
 const ant=(c,r)=>XA?efG(XA.val(c,r)):'<span class="mut">-</span>';
 const pyg=efTab([['Partida','l'],['Cuentas PGC','l'],String(ej),String(ej-1)],EF_PYG.map(f=>efFila(/^[A-D]\) /.test(f[1])?1:/^\d+\.\s/.test(f[1])?2:3,f[1],f[2],efG(X.val('I',f[0])),ant('I',f[0]))).join(''));
 const nd=efTab([['Gastos no deducibles','l'],['Cuenta','l'],String(ej),String(ej-1)],EF_ND.map(f=>efFila(/^TOTAL/.test(f[1])?1:3,f[1],f[2],f[3]?efG(X.val('D',f[0])):'<span class="mut">a mano en el 200</span>',f[3]?ant('D',f[0]):'')).join(''));
 const av=[];if(!XA)av.push('Columna '+(ej-1)+': carga el balance de sumas y saldos de '+(ej-1)+' para tener su cuenta de pérdidas y ganancias.');
 return efTop(e,'PÉRDIDAS Y GANANCIAS','Cuenta de pérdidas y ganancias',ej)+efCarga(e,ej,L)+(L.origen==='excel'?'':(efNota(L,ej)?ngNota(efNota(L,ej)):''))+(av.length?'<div style="margin:0 18px 10px">'+av.map(x=>'<div style="margin:2px 0;padding:4px 12px;border-radius:12px;border:1.5px solid #f2c200;background:#fff6cf">'+x+'</div>').join('')+'</div>':'')
  +ngCaja('Cuenta de pérdidas y ganancias · '+ej,pyg)+ngCaja('Gastos no deducibles',nd)+'</div>'}
nuevoMod('Estados financieros',['Sumas y saldos','Balance de situación','PyG'],(e,t)=>[vSumas,vBsit,vPyg][t](e));

/* ---------- eventos ---------- */
Acc.on('change',ev=>{const t=ev.target;if(!t)return;const e=E();if(!e)return;
 if(t.id==='efXlsx'){const f=t.files&&t.files[0];t.value='';if(!f)return;const y=presYear(e);
  Progreso.con('Cargando el balance de sumas y saldos · '+f.name,async p=>{const b=await Progreso.leer(f,p,0,50);await p(55,'Leyendo el Excel…');const sh=await readXlsx(b,true);let L=null;for(const r of sh){L=efLeerHoja(r);if(L)break}
   if(!L){alert(f.name+': no he encontrado un balance de sumas y saldos (cuenta, nombre, saldo de apertura, débito, crédito y saldo de cierre).');return}
   await p(90,'Guardando…');efSS(e)[y]={name:f.name,lines:L};save()}).then(()=>render());return}
 if(t.dataset&&t.dataset.efopt){ui['ef'+t.dataset.efopt.toUpperCase()]=t.checked;render()}});
Acc.on('input',ev=>{const t=ev.target;if(!t||t.id!=='efQ')return;ui.efQ=t.value;const q=t.value.toUpperCase();document.querySelectorAll('[data-efrow]').forEach(r=>{r.style.display=!q||r.dataset.efrow.indexOf(q)>=0?'':'none'})});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-efq="del"]');if(!b)return;const e=E();if(!e)return;const y=presYear(e);if(!efSS(e)[y]||!confirm('¿Quitar el balance de sumas y saldos de '+y+'?'))return;delete efSS(e)[y];save();render()});
