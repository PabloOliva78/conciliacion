/* ===== Impuesto sobre Sociedades (modelo 200) traído de ContaGestión: cálculo desde el balance de sumas y saldos (o el mayor) y conciliación con lo presentado y con la contabilidad.
   Mismo motor de partidas que Estados financieros (efCtx). Los datos que se escriben a mano se guardan en la ficha de la empresa: e.m200x[ejercicio]. ===== */
const IS_FJ=x=>Math.round((Number(x)+(x<0?-1e-9:1e-9))*100)/100;
const isEj=e=>ui.isEj?+ui.isEj:presYear(e)-1;
const isMan=(e,ej)=>((e.m200x=e.m200x||{})[ej]=e.m200x[ej]||{});
const isPres=(e,ej,c)=>{const v=presV(e,'200',ej+'-A',c);return v==null?null:+v};
const isPres202=(e,ej,p)=>{const v=presV(e,'202',ej+'-'+p,'res')??presV(e,'202',ej+'-'+p.toLowerCase(),'res');return v==null?null:+v};
function isRetMayor(e,ej){const C4=['4730.01','4730.02','4730.03','4730.04'];let n=0;const det=C4.map(c=>{const t=ctaLineas(e,c).filter(l=>String(mes(l.fecha)).slice(0,4)===String(ej)&&!/^I[-\s]|^OD-/i.test(String(l.asiento||''))).reduce((s,l)=>{n++;return s+(l.debe||0)},0);return[c,IS_FJ(t)]});return n?det:null}
function calc200IS(e){const ej=isEj(e),L=efLineas(e,ej),X=efCtx(L.l),F=(c,r)=>X.val(c,r),Sm=(c,p)=>X.suma(c,p),man=isMan(e,ej);
 const M=(k,def=0)=>(man[k]===undefined||man[k]===''?def:(isNaN(+man[k])?man[k]:+man[k]));const R={ej,man,L,X,avisos:[]};
 R.tipo=M('tipo',0.25);R.incnAnt=M('incnAnt',F('I',14));R.erd=M('erd',R.incnAnt>=10000000?'NO':'SÍ');
 const sumC=(pres,col='c')=>IS_FJ(pres.reduce((s,p)=>s+Sm(col,p),0));
 R.corr=[['Gastos no deducibles – multas, sanciones y recargos','art. 15.c)','Permanente',F('D',303),0],
  ['Gastos no deducibles – donativos y liberalidades','art. 15.e)','Permanente',F('D',304),0],
  ['Gasto por Impuesto sobre Sociedades','art. 15.b)','Permanente',Math.max(0,IS_FJ(-F('I',101))),Math.max(0,IS_FJ(F('I',101)))],
  ['Deterioros no deducibles','art. 13','Temporaria',sumC(['693','696','697','698','699']),IS_FJ(-sumC(['793','796']))],
  ['Reversión del 30 % de la amortización contable (art. 7 Ley 16/2012) · casilla 00505','art. 7 Ley 16/2012','Temporaria',0,M('rev30',0)],
  ['Amortizaciones – exceso sobre tablas','arts. 12 y 103','Temporaria',sumC(['681900']),IS_FJ(-sumC(['781900']))],
  ['Provisiones no deducibles','art. 14','Temporaria',sumC(['695900']),IS_FJ(-sumC(['795900']))],
  ['Limitación de gastos financieros','art. 16','Temporaria',IS_FJ(Math.max(0,(-F('I',86)-F('I',79))-Math.max(1000000,0.3*(F('I',78)-F('I',58)-F('I',62)-F('I',66))))),0],
  ['Operaciones vinculadas – ajuste a valor de mercado','art. 18','Permanente',sumC(['669900']),IS_FJ(-sumC(['769900']))],
  ['Operaciones a plazos – criterio de caja','art. 11.4','Temporaria',IS_FJ(-sumC(['700900'])),sumC(['600900'])],
  ['Otros gastos no deducibles (art. 15.a y 15.f LIS)','art. 15','Permanente',IS_FJ(F('D',305)+M('nd306')+M('nd307')),0],
  ['Exención de dividendos de empresas del grupo y asociadas (art. 21 LIS)','art. 21','Permanente',0,0]];
 {const div760=IS_FJ(F('I',81)+F('I',82)),L545=(X.ss||[]).filter(l=>String(l.digitos).startsWith('545')),ant=L545.map(l=>({l,v:IS_FJ(Math.max(0,Math.min(+l.ap||0,+l.haber||0)))})).filter(o=>o.v>0.005),div545=IS_FJ(ant.reduce((t,o)=>t+o.v,0));R.corr[R.corr.length-1][4]=IS_FJ((div760+div545)*0.95)}
 [1,2,3].forEach(i=>{const t=man['ajT'+i];if(t||M('ajA'+i)||M('ajD'+i))R.corr.push([t||('Otro ajuste '+i),man['ajN'+i]||'',man['ajK'+i]||'Permanente',M('ajA'+i),M('ajD'+i)])});
 R.J57=IS_FJ(R.corr.reduce((s,x)=>s+(+x[3]||0),0));R.K57=IS_FJ(R.corr.reduce((s,x)=>s+(+x[4]||0),0));
 const D={};R.D=D;D[32]=F('I',108);D[33]=R.J57;D[34]=R.K57;D[35]=IS_FJ(D[32]+D[33]-D[34]);
 /* reserva de capitalización (art. 25) */
 const O={};R.O=O;O[34]=F('D',110);O[35]=F('D',125);O[36]=IS_FJ(O[34]-O[35]);O[37]=F('E',110);O[38]=F('E',125);O[39]=IS_FJ(O[37]-O[38]);O[40]=IS_FJ(O[36]-O[39]);
 O[42]=IS_FJ(F('D',124)-F('E',124));O[43]=M('o43');O[44]=IS_FJ(F('D',121)-F('E',121));O[45]=IS_FJ((F('D',115)+F('D',117))-(F('E',115)+F('E',117)));O[46]=IS_FJ(F('D',119)-F('E',119));O[47]=M('o47');O[48]=M('o48');
 O[49]=IS_FJ(O[42]+O[43]+O[44]+O[45]+O[46]+O[47]+O[48]);O[50]=Math.max(0,IS_FJ(O[40]-O[49]));O[51]=M('mantiene','SÍ');
 O[11]=O[51]==='SÍ'?O[50]:0;O[12]=M('plantilla',0)/100;O[13]=O[12]>=0.1?0.3:O[12]>=0.05?0.265:O[12]>=0.02?0.23:0.2;O[14]=IS_FJ(Math.max(0,O[11])*O[13]);
 O[15]=R.incnAnt<1000000?0.25:0.2;O[16]=IS_FJ(Math.max(0,D[35])*O[15]);O[17]=Math.min(O[14],O[16]);O[18]=Math.max(0,IS_FJ(O[14]-O[17]));D[36]=O[17];
 /* bases imponibles negativas pendientes */
 R.bin=[];const H23=R.incnAnt>60000000?0.25:(R.incnAnt>=20000000?0.5:0.7),H24=(D[35]-D[36]<=0)?0:IS_FJ(Math.min(D[35]-D[36],Math.max(1000000,H23*(D[35]-D[36]))));let acum=0;
 for(let y=ej-11;y<=ej-1;y++){const rx=new RegExp('^121.*'+y),Gss=IS_FJ(-X.ss.filter(l=>rx.test(l.digitos)).reduce((s,l)=>s+(l.ap||0),0)),mk='bin'+y,manual=(man[mk]!==undefined&&man[mk]!=='');
  const G=manual?+man[mk]:Gss,H=Math.min(G,Math.max(0,H24-acum));acum=IS_FJ(acum+H);R.bin.push([y,G,IS_FJ(H),IS_FJ(G-H),manual?'a mano':'balance'])}
 R.H22=IS_FJ(R.bin.reduce((s,x)=>s+x[2],0));R.H23=H23;R.H24=H24;D[37]=R.H22;
 /* reserva de nivelación (art. 105) */
 O[22]=(R.erd==='SÍ'&&R.tipo===0.25)?'SÍ':'NO';O[23]=Math.max(0,IS_FJ(D[35]-D[36]-D[37]));O[24]=0.1;O[25]=IS_FJ(O[23]*O[24]);O[26]=1000000;O[27]=O[22]!=='SÍ'?0:Math.min(O[25],O[26]);
 const min28=man.minNiv===undefined||man.minNiv===''?null:+man.minNiv;O[29]=M('adicNiv');O[30]=IS_FJ(O[29]-(min28===null?O[27]:Math.min(min28,O[27])));D[38]=O[30];
 D[39]=IS_FJ(D[35]-D[36]-D[37]+D[38]);D[40]=R.tipo;D[41]=IS_FJ(Math.max(0,D[39])*D[40]);
 /* deducciones y bonificaciones */
 const ded=[['Deducción por doble imposición internacional – impuesto soportado','art. 31','567','474100','630100011'],['Deducción por doble imposición internacional – dividendos','art. 32','568','474110','630100012'],['Bonificación por rentas obtenidas en Ceuta y Melilla','art. 33','570','474120','630100013'],['Bonificación por prestación de servicios públicos locales','art. 34','571','474130','630100014'],['Deducción por actividades de I+D','art. 35.1','798','4742','630100002'],['Deducción por innovación tecnológica','art. 35.2','799','474300','630100003'],['Deducción por inversiones en producciones cinematográficas','art. 36','588','474400','630100004'],['Deducción por creación de empleo','arts. 37 y 38','589','474500','630100005'],['Deducción por inversiones en Canarias','Ley 20/1991','590','474600','630100006']];
 R.ded=ded.map(([t,n,c0,pe,pg])=>({t,n,c:c0,E:Sm('a',pe),F:Sm('h',pg)}));let sumH=0;R.ded.slice(0,4).forEach(x=>{x.G=D[41];x.H=IS_FJ(Math.min(x.E+x.F,Math.max(0,x.G-sumH)));sumH=IS_FJ(sumH+x.H);x.I=0});
 D[42]=IS_FJ(R.ded.reduce((s,x)=>s+(x.H||0),0));D[43]=Math.max(0,IS_FJ(D[41]-D[42]));D[44]=IS_FJ(Math.max(0,D[39])*0.15);
 const id=R.ded[4];id.G=IS_FJ(id.F>0.1*D[43]?0.5*D[43]:0.25*D[43]);id.H=0;id.I=IS_FJ(Math.min(id.E+id.F,Math.max(0,id.G)));let sumI=id.I;
 R.ded.slice(5).forEach(x=>{x.G=IS_FJ(0.25*D[43]);x.H=0;x.I=IS_FJ(Math.min(x.E+x.F,Math.max(0,x.G-sumI)));sumI=IS_FJ(sumI+x.I)});R.ded.forEach(x=>{x.J=IS_FJ(x.E+x.F-(x.H||0)-(x.I||0))});
 const I79=IS_FJ(R.ded.reduce((s,x)=>s+(x.I||0),0)),donat=IS_FJ(R.corr.filter(x=>/donativo/i.test(x[0])).reduce((s,x)=>s+(+x[3]||0),0));
 R.dedDon=IS_FJ(donat*M('pctDon',40)/100);R.minLiq=R.incnAnt>=20000000?D[44]:0;const tope=Math.max(0,IS_FJ(D[43]-R.minLiq-R.dedDon));
 D[45]=IS_FJ(Math.min(I79,id.G,tope));D[46]=Math.max(0,IS_FJ(D[43]-D[45]-R.dedDon));
 /* retenciones y pagos fraccionados */
 D[48]=IS_FJ(['473000001','473000002','473000003','473000004'].reduce((s,p)=>s+Sm('d',p),0));R.retSrc='balance de sumas y saldos (cargos de 473000001 a 473000004)';
 const rm=isRetMayor(e,ej);if(rm){R.retDet=rm;D[48]=IS_FJ(rm.reduce((t,x)=>t+x[1],0));R.retSrc='extracto contable ('+rm.map(x=>x[0]+': '+fmt(x[1])).join(' · ')+')'}
 R.pf=['1P','2P','3P'].map(p=>isPres202(e,ej,p));D[47]=IS_FJ(D[46]-D[48]);
 D[49]=R.pf.some(v=>v!==null)?IS_FJ(R.pf.reduce((s,v)=>s+(v||0),0)):Sm('d','473000005');R.pfSrc=R.pf.some(v=>v!==null)?'modelos 202 de '+ej+' en Presentados':'cargos de la cuenta 473000005';
 D[50]=IS_FJ(D[47]-D[49]);D[52]=D[50];R.ingresar=Math.max(0,D[52]);R.devolver=D[52]<0?-D[52]:0;
 R.asiento=[['6300','Impuesto corriente (cuota líquida)',D[46],null],['473','H.P. retenciones y pagos a cuenta (retenciones + pagos fraccionados)',null,IS_FJ(D[48]+D[49])],['4752','H.P. acreedora por Impuesto sobre Sociedades (a ingresar)',null,Math.max(0,D[52])],['4709','H.P. deudora por devolución de impuestos (a devolver)',D[52]<0?-D[52]:null,null]];
 R.pres={ci:isPres(e,ej,'cuota'),res:isPres(e,ej,'res')};
 if(!L.l.length)R.avisos.push('Carga el balance de sumas y saldos de '+ej+' (Excel de Dynamics) en Estados financieros, o el mayor de ese año, para calcular el modelo 200');
 else if(L.origen!=='excel')R.avisos.push('Sin balance de sumas y saldos de '+ej+': el cálculo parte de '+(L.origen==='mayor'?'el mayor cargado':'los saldos de apertura de '+(ej+1))+' y puede quedar incompleto.');
 R.avisos.push('Cálculo igual que la hoja Mod200 de tu Excel. Lo que ese Excel escribe a mano (cifra de negocios del ejercicio anterior, incremento de plantilla, minoración de la reserva de nivelación, ajustes adicionales…) se escribe aquí.');
 return R}
const isSelEj=e=>{const y=presYear(e),a=[y-2,y-1,y,y+1].filter(v=>v>2000);return'<label><b>Ejercicio del impuesto</b> <select data-isej="1">'+a.map(v=>'<option'+(v===isEj(e)?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'};
const isInp=(man,k,w,ph)=>'<input style="width:'+(w||8)+'em" data-isf="'+k+'" value="'+esc(man[k]==null?'':man[k])+'" placeholder="'+esc(ph==null?'':ph)+'">';
function vIS(e){const R=calc200IS(e),D=R.D,O=R.O,man=R.man,casilla=(c,t,v,f)=>'<tr><td class="l"><span class="mut">'+c+'</span> '+t+'</td><td>'+(f?f(v):fmt(v))+'</td></tr>',pc=v=>cbF(v*100,v*100%1?1:0)+' %';
 const corr=tablaRes([['Concepto','l'],['Artículo','l'],['Tipo','l'],'Aumentos','Disminuciones'],R.corr.map(x=>'<tr><td class="l">'+esc(x[0])+'</td><td class="l">'+esc(x[1])+'</td><td class="l">'+esc(x[2])+'</td><td>'+fmt(x[3])+'</td><td>'+fmt(x[4])+'</td></tr>').join('')+'<tr class="tt"><td class="l" colspan="3">Total correcciones</td><td>'+fmt(R.J57)+'</td><td>'+fmt(R.K57)+'</td></tr>');
 const liq=tablaRes([['Liquidación','l'],'Importe'],
  casilla('00500','Resultado de la cuenta de pérdidas y ganancias',D[32])+casilla('','Aumentos por correcciones',D[33])+casilla('','Disminuciones por correcciones',D[34])+casilla('00550','Base imponible antes de reservas y compensación',D[35])
  +casilla('00547','Reserva de capitalización (art. 25)',D[36])+casilla('','Compensación de bases imponibles negativas',D[37])+casilla('','Reserva de nivelación (art. 105)',D[38])+casilla('','Base imponible',D[39])
  +casilla('','Tipo de gravamen',R.tipo,pc)+casilla('00562','Cuota íntegra',D[41])+casilla('','Bonificaciones',D[42])+casilla('','Cuota íntegra ajustada',D[43])+casilla('','Deducciones aplicadas',D[45])+casilla('00592','Cuota líquida',D[46])
  +casilla('01766','Retenciones y pagos a cuenta',D[48])+casilla('','Pagos fraccionados (202)',D[49])+'<tr class="tt"><td class="l"><span class="mut">01586</span> '+(R.devolver?'A devolver':'A ingresar')+'</td><td><b>'+fmt(D[52])+'</b></td></tr>');
 const bin=tablaRes(['Año',['Pendiente al inicio',''],'Aplicado','Pendiente después',['Origen','l']],R.bin.map(b=>'<tr><td class="l">'+b[0]+'</td><td>'+fmt(b[1])+'</td><td>'+fmt(b[2])+'</td><td>'+fmt(b[3])+'</td><td class="l">'+b[4]+'</td></tr>').join('')+'<tr class="tt"><td class="l">Total aplicado (límite '+fmt(R.H24)+')</td><td></td><td>'+fmt(R.H22)+'</td><td></td><td></td></tr>');
 const ded=tablaRes([['Deducción o bonificación','l'],['Art.','l'],'Pendiente','Generada','Límite','Aplicada','Queda'],R.ded.map(x=>'<tr><td class="l">'+esc(x.t)+'</td><td class="l">'+esc(x.n)+'</td><td>'+fmt(x.E)+'</td><td>'+fmt(x.F)+'</td><td>'+fmt(x.G||0)+'</td><td>'+fmt((x.H||0)+(x.I||0))+'</td><td>'+fmt(x.J)+'</td></tr>').join(''));
 const ajus=[1,2,3].map(i=>'<tr><td class="l">'+isInp(man,'ajT'+i,16,'Otro ajuste '+i)+'</td><td class="l">'+isInp(man,'ajN'+i,8,'art.')+'</td><td class="l">'+isInp(man,'ajK'+i,8,'Permanente')+'</td><td>'+isInp(man,'ajA'+i,7)+'</td><td>'+isInp(man,'ajD'+i,7)+'</td></tr>').join('');
 const mano='<div style="display:flex;flex-wrap:wrap;gap:10px"><label>Tipo de gravamen<br>'+isInp(man,'tipo',6,'0,25')+'</label><label>Cifra de negocios del ejercicio anterior (€)<br>'+isInp(man,'incnAnt',10,fmt(R.incnAnt))+'</label><label>Empresa de reducida dimensión (SÍ / NO)<br>'+isInp(man,'erd',5,R.erd)+'</label><label>Reversión del 30 % de amortización (casilla 00505)<br>'+isInp(man,'rev30',9,'0')+'</label><label>Otros gastos no deducibles 306<br>'+isInp(man,'nd306',8)+'</label><label>Otros gastos no deducibles 307<br>'+isInp(man,'nd307',8)+'</label><label>Incremento de plantilla (%)<br>'+isInp(man,'plantilla',6,'0')+'</label><label>Mantiene la reserva de capitalización (SÍ / NO)<br>'+isInp(man,'mantiene',5,'SÍ')+'</label><label>Minoración reserva de nivelación (€)<br>'+isInp(man,'minNiv',8)+'</label><label>Adición de la reserva de nivelación (€)<br>'+isInp(man,'adicNiv',8)+'</label><label>% de donativos que deduce<br>'+isInp(man,'pctDon',5,'40')+'</label></div>'
  +'<p style="margin:10px 0 4px"><b>Otros ajustes a la base</b></p>'+tablaRes([['Concepto','l'],['Artículo','l'],['Tipo','l'],'Aumento','Disminución'],ajus)
  +'<p style="margin:10px 0 4px"><b>Bases imponibles negativas pendientes por año</b> <span class="mut">(se leen de las cuentas 121; escribe una cifra para corregirla)</span></p><div style="display:flex;flex-wrap:wrap;gap:8px">'+R.bin.map(b=>'<label>'+b[0]+'<br>'+isInp(man,'bin'+b[0],8,fmt(b[1]))+'</label>').join('')+'</div>';
 const asi=tablaRes([['Cuenta','l'],['Concepto','l'],'Debe','Haber'],R.asiento.filter(a=>a[2]||a[3]).map(a=>'<tr><td class="l">'+a[0]+'</td><td class="l">'+esc(a[1])+'</td><td>'+(a[2]?fmt(a[2]):'')+'</td><td>'+(a[3]?fmt(a[3]):'')+'</td></tr>').join(''));
 return ngTop(e,'IMPUESTO DE SOCIEDADES · MODELO 200','Cálculo del impuesto desde el balance · ejercicio '+R.ej)
  +'<div style="margin:0 18px 10px">'+isSelEj(e)+'</div>'
  +cbKpis([cbKpi('Resultado contable',fmt(D[32])),cbKpi('Base imponible',fmt(D[39])),cbKpi('Cuota líquida',fmt(D[46])),cbKpi(R.devolver?'A devolver':'A ingresar',fmt(Math.abs(D[52])),R.pres.res!==null?'presentado: '+fmt(R.pres.res):'sin el 200 presentado')])
  +R.avisos.map(a=>ngNota(esc(a))).join('')
  +ngCaja('Liquidación',liq)+ngCaja('Correcciones al resultado contable',corr)
  +ngCaja('Reserva de capitalización (art. 25 LIS)',tablaRes([['Concepto','l'],'Importe'],'<tr><td class="l">Incremento de fondos propios</td><td>'+fmt(O[40])+'</td></tr><tr><td class="l">Base para la reserva (tras restar ajustes)</td><td>'+fmt(O[50])+'</td></tr><tr><td class="l">Reducción potencial ('+pc(O[13])+')</td><td>'+fmt(O[14])+'</td></tr><tr><td class="l">Límite ('+pc(O[15])+' de la base)</td><td>'+fmt(O[16])+'</td></tr><tr><td class="l"><b>Reducción aplicada</b></td><td><b>'+fmt(O[17])+'</b></td></tr><tr><td class="l">Pendiente para ejercicios futuros</td><td>'+fmt(O[18])+'</td></tr>'))
  +ngCaja('Bases imponibles negativas',bin)+ngCaja('Deducciones y bonificaciones',ded)
  +ngCaja('Retenciones y pagos fraccionados',ngNota('Retenciones: '+esc(R.retSrc)+'. Pagos fraccionados: '+esc(R.pfSrc)+'.'))
  +ngCaja('Asiento propuesto',asi)+ngCaja('Datos que se escriben a mano',mano)
  +ngNota('Réplica del cálculo de ContaGestión (hoja Mod200 de tu Excel). Se calcula desde el balance de sumas y saldos del ejercicio, no desde el PDF del 200: ContaGestión además lee el PDF presentado para casar cada línea de las correcciones, y eso aquí no está. Revisa el resultado con el 200 presentado en «Conciliación del 200».')+'</div>'}
function vC200(e){const R=calc200IS(e),D=R.D,pres=R.pres,ej=R.ej;
 const f=(t,calc,pr,nota)=>{const d=pr===null?null:IS_FJ(calc-pr);return'<tr><td class="l">'+t+'</td><td>'+fmt(calc)+'</td><td>'+(pr===null?'<span class="mut">no presentado</span>':fmt(pr))+'</td><td>'+(d===null?'':cfDif(d,Math.abs(d)<=0.9,false))+'</td><td class="l">'+(nota||'')+'</td></tr>'};
 const L63=ctaLineas(e,'6300').filter(l=>String(mes(l.fecha)).slice(0,4)===String(ej)),g63=IS_FJ(L63.reduce((s,l)=>s+(l.debe||0)-(l.haber||0),0));
 const sig=ctaLineas(e,'4752').concat(ctaLineas(e,'4709')).filter(l=>String(mes(l.fecha)).slice(0,4)===String(ej+1)),s52=IS_FJ(ctaLineas(e,'4752').filter(l=>String(mes(l.fecha)).slice(0,4)===String(ej+1)).reduce((s,l)=>s+(l.debe||0),0)),s09=IS_FJ(ctaLineas(e,'4709').filter(l=>String(mes(l.fecha)).slice(0,4)===String(ej+1)).reduce((s,l)=>s+(l.haber||0),0)),pr=pres.res;
 const hay=ctaLineas(e,'6300').length||ctaLineas(e,'4752').length;
 const cmp=tablaRes([['Concepto','l'],'Calculado','Presentado','Diferencia',['Nota','l']],
  f('Cuota íntegra (00562)',D[41],pres.ci)+f('Resultado de la autoliquidación (01586)',D[52],pres.res,pres.res===null?'Sube el 200 de '+ej+' en Impuestos · Presentados':''));
 const con=tablaRes([['Cuenta','l'],'Contabilidad','Comparado con','Diferencia'],
  hay?[['6300 Impuesto corriente (cargos de '+ej+') frente a la cuota líquida calculada',g63,D[46]],['4752 pagos del 200 de '+ej+' hechos en '+(ej+1)+' (debe) frente a lo presentado a ingresar',s52,pr===null?null:Math.max(0,pr)],['4709 cobros de la devolución del 200 de '+ej+' en '+(ej+1)+' (haber) frente a lo presentado a devolver',s09,pr===null?null:Math.max(0,-pr)]].map(x=>'<tr><td class="l">'+x[0]+'</td><td>'+fmt(x[1])+'</td><td>'+(x[2]===null?'<span class=\"mut\">no presentado</span>':fmt(x[2]))+'</td><td>'+(x[2]===null?'':cfDif(IS_FJ(x[1]-x[2]),Math.abs(x[1]-x[2])<=0.9,false))+'</td></tr>').join(''):'<tr><td colspan="4" class="l mut">No hay mayor cargado con las cuentas 6300, 4752 o 4709 de este ejercicio.</td></tr>');
 const ok=pres.res!==null&&Math.abs(D[52]-pres.res)<=0.9;
 return ngTop(e,'CONCILIACIÓN DEL MODELO 200','Calculado frente a presentado y a la contabilidad · ejercicio '+ej)
  +'<div style="margin:0 18px 10px">'+isSelEj(e)+' '+(pres.res===null?c3Pil('nd','Sin el 200 presentado'):c3Pil(ok?'ok':'ko',ok?'Cuadra con lo presentado':'No cuadra con lo presentado'))+'</div>'
  +ngCaja('Calculado frente a presentado',cmp)+ngCaja('Contabilidad frente a calculado',con)
  +ngNota('El impuesto se registra al cierre del ejercicio (6300 contra 473 y 4752/4709) y se paga o se cobra al año siguiente, por eso el 4752 y el 4709 se miran en el año siguiente. También se concilian mes a mes en «Cuentas contables». Margen: ±0,90 €.')+'</div>'}
{const nf=NUEVOS['Conciliaciones fiscales'],v0=nf.v,ORIG=nf.t.slice(),NUEVAS=['Impuesto de Sociedades (cálculo)','Conciliación del 200'],FN=[vIS,vC200];NUEVAS.forEach(n=>nf.t.push(n));nf.v=(e,t)=>{const n=nf.t[t],k=NUEVAS.indexOf(n);return k>=0?FN[k](e):v0(e,ORIG.indexOf(n))}}
Acc.on('change',ev=>{const t=ev.target;if(!t||!t.dataset)return;const d=t.dataset;if(!(d.isej||d.isf))return;const e=E();if(!e)return;
 if(d.isej){ui.isEj=+t.value;render();return}
 const m=isMan(e,isEj(e));m[d.isf]=t.value;save();if(t.tagName==='SELECT')render();else setTimeout(()=>{const a=document.activeElement;if(!a||!/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))render()},120)});
