/* ===== Inicio (copiado de ContaGestión): resumen del periodo de la empresa con los impuestos calculados frente a lo presentado, las conciliaciones, los saldos de las cuentas
   contables frente al impuesto y las liquidaciones pendientes de presentar. Sin el cuadro «Libros de IVA». Es la pantalla por defecto de la app y al elegir empresa. ===== */
const INI_Z={r:'rojo',a:'amarillo',z:'azul',v:'verde'};
const iniOk=t=>'<span style="color:#188038;font-weight:600">✓ '+esc(t||'Cuadra')+'</span>',iniKo=t=>'<span style="color:#d93025;font-weight:600">✖ '+esc(t||'Descuadre')+'</span>',iniNd=t=>'<span style="color:#5f6b7a">• '+esc(t||'Sin datos')+'</span>';
const iniG=v=>v==null||Number.isNaN(v)?'—':fmt(v);
const iniV=v=>'<div style="font-size:1.35em;font-weight:700;color:#16355f">'+v+'</div>',iniS=t=>'<div style="font-size:.85em;color:#44546a">'+t+'</div>';
function iniCard(ir,tit,cuerpo,color){return'<div data-ini="'+esc(ir||'')+'" data-zona="'+INI_Z[color||'z']+'" title="Abrir '+esc(tit)+'" style="cursor:pointer;min-width:200px;flex:1 1 200px;max-width:320px;padding:8px 12px"><div style="font-weight:700;color:#16355f">'+esc(tit)+'</div>'+cuerpo+'</div>'}
const iniGrid=h=>'<div style="display:flex;flex-wrap:wrap;gap:10px;margin:4px 0">'+h+'</div>';
/* a qué pestaña lleva cada recuadro: [módulo, pestaña] */
const INI_IR={'111':['Autoliquidaciones',0],'115':['Autoliquidaciones',1],'123':['Autoliquidaciones',2],'303':['Autoliquidaciones',5],'349':['Autoliquidaciones',6],'583':['Autoliquidaciones',7],'592':['Autoliquidaciones',8],'INT':['Informativas',MODS.Informativas.t.indexOf('Intrastat')],'A22':['Informativas',MODS.Informativas.t.indexOf('A22')]};
function iniPer(e,y){const ps=perList(e,y);return ps.includes(ui.iniPer)?ui.iniPer:ngPerElegido(e,y)}
const iniFlag=(e,m,p)=>Object.values((e.pres&&e.pres[m]&&e.pres[m][p])||{}).some(v=>v!=null&&v!=='');
function iniPres(e,m,p){const g=k=>presV(e,m,p,k),h=v=>v!=null&&v!=='';
 if(m==='111')return h(g('retN'))||h(g('retP'))?ngR((+g('retN')||0)+(+g('retP')||0)):null;
 if(m==='115'||m==='123')return h(g('ret'))?+g('ret'):null;
 if(m==='303')return h(g('liq'))?+g('liq'):null;
 if(m==='349')return h(g('imp'))?ngR(+g('imp')-(+g('rect')||0)):null;
 if(m==='592'||m==='583')return h(g('res'))?+g('res'):null;
 if(m==='INT'){const a=g('exp'),b=g('int');return h(a)||h(b)?ngR((+a||0)+(+b||0)):null}
 return null}
/* lo que salen los libros / nóminas para el periodo; null si no se puede calcular */
function iniCalc(e,m,p){try{
 if(m==='111'){const N=ngNomP(e,p),L=deLibros(e,'m111',p);return ngR(N.reduce((s,x)=>s+(x.irpf||0),0)+(L.a_r||0))}
 if(m==='115')return ngR(deLibros(e,'m115',p).r_r||0);
 if(m==='123'){const L=deLibros(e,'m123',p);return ngR((L.r_r||0)+(L.d_r||0))}
 if(m==='303'){const c=ctxCas(e,'m303',p).c;return ngR(cas303(c)['71'])}
 if(m==='349')return calc349(e,p).total}catch(x){}return null}
/* modelos de la empresa para el periodo: los habituales (si no se marcan «No presenta») y los demás solo si son obligatorios o tienen algo presentado */
/* «Si hay datos»: un impuesto sin importe en los libros ni nada presentado no sale ni como pendiente */
const iniTiene=()=>false; /* «Si hay datos» (no obligatorio): solo sale si ya está presentado, nunca como pendiente */
function iniModelos(e,p){const base=['111','115','123','303','349'].filter(m=>presModo(e,m)!=='no'&&(presModo(e,m)==='obl'||iniFlag(e,m,p)||iniTiene(e,m,p))),otros=['INT','583','592','A22'].filter(m=>presModo(e,m)!=='no'&&(m!=='583'||ini583Toca(e,p))&&(presModo(e,m)==='obl'||iniFlag(e,m,p)));return base.concat(otros)}
/* el 583 solo sale en el mes en que se presenta: febrero (4T), mayo (1T), septiembre (2T) y noviembre (3T y anual); una empresa con pago único (menos de 500.000 €), solo noviembre */
function ini583Toca(e,p){let ms=[];const a=/^(\d{4})-(\d{2})$/.exec(p),b=/^(\d{4})-T(\d)$/.exec(p);if(a)ms=[+a[2]];else if(b)ms=[1,2,3].map(i=>(+b[2]-1)*3+i);else return true;
 let grande=true;try{grande=calc583(e,+String(p).slice(0,4)).grande}catch(x){}const dev=grande?[2,5,9,11]:[11];return ms.some(m=>dev.includes(m))}
/* saldos de Inicio: el saldo acumulado de la cuenta a fin del periodo frente al impuesto, el libro de IVA o la Seguridad Social del periodo; hasta ±0,90 se da por bueno (17/12/2026) */
const INI_TOL=0.90;
const INI_IMP={'470.01':['Modelo 303 a compensar',(e,p)=>{const v=m303Neto(e,p);return v==null?null:Math.max(0,-v)}],'4750.01':['Modelo 303 a pagar',(e,p)=>{const v=m303Neto(e,p);return v==null?null:Math.max(0,v)}],'4750.10':['303 · IVA de aduanas',(e,p)=>{const v=presV(e,'303',p,'adu');return v==null||v===''?null:+v}],
 '4751.01':['Modelo 111',(e,p)=>iniPres(e,'111',p)],'4751.02':['Modelo 115',(e,p)=>iniPres(e,'115',p)],'4751.04':['Modelo 123',(e,p)=>iniPres(e,'123',p)],'4709.01':['Modelo 200 a devolver',(e,p)=>{const v=modelAmount(e,'m200',p).presentado;return v==null?null:Math.max(0,-v)}]};
function iniSaldo(e,a,p){const C=cuenta(e,a),r2=v=>Math.round(v*100)/100,q=/^(\d{4})-T(\d)$/.exec(p),fin=q?q[1]+'-'+String(q[2]*3).padStart(2,'0'):p,ini=q?q[1]+'-'+String(q[2]*3-2).padStart(2,'0'):p,hasta=C.all.filter(r=>{const m=mes(r.fecha);return m!=='sin fecha'&&m<=fin}),saldo=r2(C.saldo(hasta)),T=INI_IMP[a.n];
 if(T){const of=T[1](e,p);return{saldo,eti:T[0],of,dif:of==null?(Math.abs(saldo)<=INI_TOL?0:null):r2(saldo-of)}}
 const d=ctaCalc(e,a);
 /* cuentas de IVA: lo cargado en el periodo (sin las liquidaciones, que lo dejan a cero) frente al libro */
 if(/^iva/.test(a.contra)){const mov=r2(C.saldo(hasta.filter(r=>mes(r.fecha)>=ini&&!Asiento.esLiquidacion(r.asiento))));return{saldo,eti:'Libro de IVA',of:d.of,mov,dif:d.of==null?null:r2(mov-d.of)}}
 return{saldo,eti:a.contra==='ss'?'Seguridad Social':NOMK[a.contra]?'Nóminas':'Impuesto',of:d.of,mov:NOMK[a.contra]?r2(d.sc):null,dif:d.dif==null?null:r2(d.dif)}}
function vInicio(e){const y=presYear(e),ps=perList(e,y),p=iniPer(e,y),per=perName(p),cfg=cfgOf(e);
 const selP='<select id="iniP" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 8px;font:inherit">'+ps.map(q=>'<option value="'+q+'"'+(q===p?' selected':'')+'>'+esc(perName(q))+'</option>').join('')+'</select>';
 const ms=iniModelos(e,p),pend=[],info={};
 /* 1) impuestos del periodo */
 const imps=ms.map(m=>{const c=iniCalc(e,m,p),pr=iniPres(e,m,p),flag=iniFlag(e,m,p),tit=m==='INT'?'Intrastat':'Modelo '+m;info[m]={c,pr,flag};
  const est=c==null?'':m==='349'?'Informativa':c>.005?'A ingresar':c<-.005?'A compensar':'Cero';
  let cu,col;if(!flag){cu=iniNd('Sin presentar');col='r';pend.push({m,tit,imp:c==null?pr:c})}else if(pr!=null&&c!=null&&Math.abs(pr-c)>1){cu=iniKo('Presentado '+iniG(pr));col='a'}else{cu=iniOk('Presentado');col='v'}
  return iniCard((INI_IR[m]||['Autoliquidaciones',0]).join('|'),tit,iniV(iniG(c!=null?c:pr))+(est?iniS(est):'')+iniS(cu),col)}).join('');
 /* 2) conciliaciones */
 const conc=[];
 ['111','115','123'].forEach(m=>{if(!ms.includes(m)&&m!=='123')return;let st=iniNd(),col='z',dif='';
  try{const f=cfRetDatos(e,m,y).filas.find(x=>x.p===p);if(f&&f.hayP){const ds=f.c.map((c,j)=>ngR(c-f.k[j])),mal=ds.some(d=>cfTol(d));st=mal?iniKo():iniOk();col=mal?'r':'v';if(mal)dif=iniS('Diferencia mayor: '+iniG(ds.reduce((a,d)=>Math.abs(d)>Math.abs(a)?d:a,0))+' €')}}catch(x){}
  conc.push(iniCard('Conciliaciones fiscales|'+['111','115','123'].indexOf(m),'Conciliación '+m,iniS(st)+dif,col))});
 {let st=iniNd(),col='z',det='';
  try{const D=cf303(e,y);let mal=[],hay=false;['E','R'].forEach(t=>{const f=D[t].find(x=>x.p===p);if(!f)return;if(f.s[0]||f.s[1]||f.k[0]||f.k[1])hay=true;const d=[ngR(f.s[0]-f.k[0]),ngR(f.s[1]-f.k[1])];if(cfTolQ(d[1]))mal.push((t==='E'?'emitidas':'recibidas')+' SII−libro '+iniG(d[1]))});
   if(hay){st=mal.length?iniKo():iniOk();col=mal.length?'r':'v';det=mal.map(x=>iniS(esc(x))).join('')}}catch(x){}
  conc.push(iniCard('Conciliaciones fiscales|'+NUEVOS['Conciliaciones fiscales'].t.indexOf('303'),'Conciliación 303',iniS(st)+det,col))}
  /* conciliación SII: facturas emitidas y recibidas cruzadas una a una con el libro (pestañas «SII emitidas» y «SII recibidas») */
  {let st=iniNd(),col='z',det='';
   try{let hay=false;const mal=[];[['E','emitidas'],['R','recibidas']].forEach(([t,n])=>{const D=cfSiiDatos(e,t,y,p);if(D.nL||D.nS)hay=true;const dB=ngR(D.LT[0]-D.ST[0]),dQ=ngR(D.LT[1]-D.ST[1]),k=[];if(cfTol(dB)||cfTol(dQ))k.push('cuota SII−libro '+iniG(ngR(D.ST[1]-D.LT[1])));if(D.A.length)k.push(D.A.length+' solo en libro');if(D.B.length)k.push(D.B.length+' solo en SII');if(D.C.length)k.push(D.C.length+' con importe distinto');if(k.length)mal.push(n+': '+k.join(' · '))});
    if(hay){st=mal.length?iniKo():iniOk();col=mal.length?'r':'v';det=mal.map(x=>iniS(esc(x))).join('')}}catch(x){}
   conc.push(iniCard('Conciliaciones fiscales|'+NUEVOS['Conciliaciones fiscales'].t.indexOf('SII emitidas'),'Conciliación SII',iniS(st)+det,col))}
 /* 3) saldos de las cuentas contables frente al impuesto, a fin del periodo */
 const old=ui.per;let ctas='';
 try{ui.per=p;const L=(cfg.ctas||[]).filter(a=>a.sel!==false&&a.n&&!iniOculta(a.n));
  ctas=L.length?iniGrid(L.map(a=>{let d;try{d=iniSaldo(e,a,p)}catch(x){return''}
   const no=a.contra==='no',ok=d.dif!=null&&Math.abs(d.dif)<=INI_TOL+1e-9,col=no?'z':d.dif==null?'a':ok?'v':'r';
   return iniCard('Cuentas contables|0',a.n+' · '+(a.nom||''),iniV(iniG(d.saldo))+iniS(esc(d.eti)+': '+(d.of==null?'–':iniG(d.of)))+(d.mov==null?'':iniS('En cuenta: '+iniG(d.mov)))+iniS(no?iniNd('No concilia'):d.dif==null?iniNd('Pendiente'):ok?iniOk():iniKo('Dif. '+iniG(d.dif))),col)}).join('')):'<div class="mut">Elige las cuentas a conciliar en Empresas → Configurar.</div>'}
 finally{ui.per=old}
 /* conciliación 202: el pago fraccionado del periodo (abril, octubre y diciembre) frente a la cuenta de pagos a cuenta */
 {let st=iniNd('No toca en este periodo'),col='z',det='';
  try{const mm=/^(\d{4})-(\d{2})$/.test(p)?[p.slice(5)]:/^\d{4}-T\d$/.test(p)?[1,2,3].map(i=>String((+p.slice(6)-1)*3+i).padStart(2,'0')):[],f=cf202Datos(e,y).filas.find(f=>mm.includes(f.ym.slice(5)));
   if(f&&(f.hayP||f.hayK)){const d=ngR(f.c-f.k),mal=cfTol(d);st=mal?iniKo():iniOk();col=mal?'r':'v';if(mal)det=iniS('Diferencia: '+iniG(d)+' €')}else if(f)st=iniNd('Sin datos')}catch(x){}
  conc.push(iniCard('Conciliaciones fiscales|'+NUEVOS['Conciliaciones fiscales'].t.indexOf('202'),'Conciliación 202',iniS(st)+det,col))}
 /* conciliación laboral (Seguridad Social: RLC, nóminas, IT, bonificaciones y exonerados) del periodo */
 {let st=iniNd('Sin datos'),col='z',det='';
  try{const mm=/^(\d{4})-(\d{2})$/.test(p)?[p.slice(5)]:/^\d{4}-T\d$/.test(p)?[1,2,3].map(i=>String((+p.slice(6)-1)*3+i).padStart(2,'0')):[],F=labDatos(e,y).filas.filter(f=>mm.includes(f.mm)&&f.dif!==null);
   if(F.length){const mal=F.filter(f=>!f.ok);st=mal.length?iniKo():iniOk();col=mal.length?'r':'v';if(mal.length)det=iniS('Diferencia: '+iniG(ngR(mal.reduce((s,f)=>s+f.dif,0)))+' €')}}catch(x){}
  conc.push(iniCard('Conciliación laboral|0','Conciliación laboral',iniS(st)+det,col))}
  /* conciliación 349 frente a Intrastat del periodo */
  {let st=iniNd(),col='z',det='';
   try{const D=it349Datos(e,y,p);if(D&&D.hay){const mal=[];if(D.dE>D.tol)mal.push('expediciones: Intrastat supera al 349 en '+iniG(D.dE));if(D.dI>D.tol)mal.push('introducciones: Intrastat supera al 349 en '+iniG(D.dI));st=mal.length?iniKo():iniOk();col=mal.length?'r':'v';det=mal.map(x=>iniS(esc(x))).join('')}}catch(x){}
   const ti=(typeof NUEVOS!=='undefined'&&NUEVOS['Conciliaciones fiscales']?NUEVOS['Conciliaciones fiscales'].t.indexOf('349'):-1);
   conc.push(iniCard('Conciliaciones fiscales|'+(ti>=0?ti:3),'Conciliación 349',iniS(st)+det,col))}
 {const ORD=['111','115','123','303','349','SII','laboral','202'],ix=h=>{const m=/title="Abrir Conciliación ([^"]+)"/.exec(h),k=m?ORD.indexOf(m[1]):-1;return k<0?99:k};conc.sort((a,b)=>ix(a)-ix(b))}
 const nMal=conc.filter(c=>c.indexOf('#d93025;font-weight')>=0).length;
 /* 4) liquidaciones pendientes de presentar */
 const sii=[];if(cfg.sii&&presModo(e,'SII')!=='no')[['E','SII emitidas'],['R','SII recibidas']].forEach(([t,n])=>{const c=((e.sii&&e.sii[t])||[]).filter(x=>perK(x.per)===p).length;if(c)sii.push({tit:n,ok:1,n:c});else if(presModo(e,'SII')==='obl'){sii.push({tit:n,ok:0});pend.push({m:n,tit:n,imp:null})}});
 /* todas las liquidaciones del periodo: en verde las presentadas y en rojo las que no */
 const lq=ms.map(m=>{const f=info[m]||{},tit=m==='INT'?'Intrastat':'Modelo '+m,imp=f.c!=null?f.c:f.pr;return iniCard((INI_IR[m]||['Autoliquidaciones',0]).join('|'),tit,iniV(iniG(imp))+iniS(esc(per))+iniS(f.flag?iniOk('Presentado'):iniNd('Sin presentar')),f.flag?'v':'r')}).concat(sii.map(s=>iniCard('Libros agregados SII|0',s.tit,iniV(s.ok?'✓':'—')+iniS(esc(per))+iniS(s.ok?iniOk('Presentado ('+s.n+' registros)'):iniNd('Sin presentar')),s.ok?'v':'r')));
 const liq=lq.length?iniGrid(lq.join(''))+iniNota(pend.length?pend.length+' liquidación(es) sin marcar como presentadas.':'Todas presentadas.'):'<div class="mut">Sin liquidaciones que presentar en este periodo.</div>';
 return ngTop(e,'INICIO','Resumen del periodo')
  +'<div style="margin:0 18px 8px">Periodo '+selP+'</div>'
  +ngCaja('Impuestos del periodo · '+esc(per),ms.length?iniGrid(imps):'<div class="mut">Sin impuestos que presentar.</div>')
  +ngCaja('Conciliaciones','<div style="margin-bottom:6px;font-weight:600;color:'+(nMal?'#d93025':'#188038')+'">'+(nMal?'✖ '+nMal+' conciliación'+(nMal>1?'es':'')+' con descuadre':'✓ Todas las conciliaciones cuadran')+'</div>'+iniGrid(conc.join('')))
  +ngCaja('Saldos de las cuentas contables',ctas)
  +ngCaja('Liquidaciones a presentar · '+esc(per),liq)
  +ngNota('Pincha en cualquier recuadro para ir a su pestaña.')+'</div>'}
/* cuentas que no salen en «Saldos de las cuentas contables» de Inicio (siguen en Cuentas contables): 473.1 a 473.4, 640.1, 642.1 y 631.0 */
const INI_OCULTAS={'473':[1,2,3,4],'640':[1],'642':[1],'631':[0]};
const iniOculta=n=>{const a=String(n).trim().split('.'),s=a[1]===undefined?0:parseInt(a[1],10);return(INI_OCULTAS[a[0]]||[]).includes(s)};
const iniNota=t=>'<div class="mut" style="margin:4px 0">'+esc(t)+'</div>';
nuevoMod('Inicio',['Resumen del periodo'],(e,t)=>vInicio(e));
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='iniP'){ui.iniPer=t.value;render()}});
Acc.on('click',ev=>{const c=ev.target.closest&&ev.target.closest('[data-ini]');if(!c||!c.dataset.ini)return;const a=c.dataset.ini.split('|');ui.mod=a[0];ui.tab=+a[1]||0;ui.per='';render()});
/* pantalla por defecto de la app */
ui.mod='Inicio';ui.tab=0;
