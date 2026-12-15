/* ===== Conciliaciones traídas de ContaGestión (fase 2b): 202, 583, 592 y 232 calculados frente a presentados, IVA importación diferido (DUA),
   cuenta 631 frente a recibos de impuestos locales, anticipos R.UE.VA y errores en los libros de IVA.
   Solo leen lo que ya está cargado: no cambian ningún dato. Se añaden al final de «Conciliaciones fiscales» para no mover las pestañas que ya había. ===== */
const C3_COL={ok:['#1e7e34','#e6f4ea'],ko:['#b3261e','#fce8e6'],aviso:['#8a5a00','#fff3cd'],nd:['#5f6368','#f1f3f4']};
function c3Pil(k,t){const c=C3_COL[k]||C3_COL.nd;return '<span style="display:inline-block;border:1px solid '+c[0]+';background:'+c[1]+';color:'+c[0]+';border-radius:10px;padding:1px 9px;font-size:12px;white-space:nowrap">'+esc(t)+'</span>'}
const c3N=v=>v==null?'—':fmt(v);
const c3Hoy=()=>ui.hoy||new Date().toISOString().slice(0,10);
function c3Iso(f){const m=/^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(f||''));return m?m[3]+'-'+m[2]+'-'+m[1]:String(f||'').slice(0,10)}
const c3Resumen=(F)=>{const n=k=>F.filter(x=>x===k).length;return '<div style="margin:0 18px 10px">'+c3Pil('ok',n('ok')+' cuadran')+' '+c3Pil('ko',n('ko')+' con diferencia')+' '+c3Pil('aviso',n('aviso')+' pendientes o sin datos')+' '+c3Pil('nd',n('nd')+' sin datos')+'</div>'};
const c3Vacio=t=>'<div class="mut">'+t+'</div>';

/* 202: lo calculado en «Modelo 202» frente a la casilla 34 presentada */
function vC202c(e){const y=presYear(e),NM={'1P':'1P · abril','2P':'2P · octubre','3P':'3P · diciembre'},ks=[];
 const filas=['1P','2P','3P'].map(function(q){let R=null;try{R=calc202(e,y,q)}catch(x){}
  const pres=R?R.pres:presV(e,'202',y+'-'+q,'res'),calculable=!!R&&(R.modal==='40.2'?R.cuotaIS!=null:!!R.pyg),calc=R&&calculable?R.C['34']:null,dif=calc!=null&&pres!=null?ngR(calc-pres):null;
  const est=pres==null?(calculable?['aviso','Pendiente de presentar']:['nd','Sin datos para calcular ni presentado']):!calculable?['aviso','Presentado; faltan datos para calcular (PyG o 200 del año anterior)']:Math.abs(dif)<=1?['ok','Cuadra']:['ko','Diferencia'];ks.push(est[0]);
  return '<tr><td class="l">'+NM[q]+'</td><td>'+(R&&R.modal?'Art. '+esc(R.modal):'')+'</td><td>'+c3N(calc)+'</td><td>'+c3N(pres)+'</td><td>'+c3N(dif)+'</td><td class="l">'+c3Pil(est[0],est[1])+'</td></tr>'}).join('');
 return ngTop(e,'CONCILIACIÓN · MODELO 202 (CALCULADO)','Calculado frente a presentado')
  +ngNota('Calculado = el mismo cálculo de la pestaña «Modelo 202» (modalidad 40.2 con el 200 presentado del año anterior; 40.3 con la PyG del periodo). Presentado = la casilla 34 del 202 en Presentados. Cuadra si la diferencia es de 1 € o menos. La conciliación del 202 con la contabilidad está en la pestaña anterior de este módulo.')
  +c3Resumen(ks)+ngCaja('Modelo 202 · '+y,tablaRes([['Pago','l'],'Modalidad','Calculado (34)','Presentado (34)','Diferencia',['Estado','l']],filas))+'</div>'}

/* 583: retribuciones por trimestre frente a la cuota diferencial presentada */
function vC583c(e){const y=presYear(e);let R=null;try{R=calc583(e,y)}catch(x){}const ks=[],filas=[];
 if(R)R.pers.forEach(function(p){const key=p==='0A'?y+'-0A':y+'-T'+p.charAt(0),pres=presV(e,'583',key,'res'),tiene=R.inst.some(i=>i.tiene);if(pres==null&&!tiene)return;
  const base=ngR(R.inst.reduce((s,x)=>s+x.calc[p].base,0)),cuota=ngR(R.inst.reduce((s,x)=>s+x.calc[p].cuota,0)),calc=R.tot(p),dif=pres!=null?ngR(calc-pres):null;
  const est=pres==null?['aviso','Pendiente de presentar']:!tiene?['aviso','Presentado; faltan las retribuciones para calcular']:Math.abs(dif)<=1?['ok','Cuadra']:['ko','Diferencia'];ks.push(est[0]);
  filas.push('<tr><td class="l">'+(p==='0A'?'Regularización anual':p.charAt(0)+'T')+'</td><td>'+c3N(base)+'</td><td>'+c3N(cuota)+'</td><td>'+c3N(calc)+'</td><td>'+c3N(pres)+'</td><td>'+c3N(dif)+'</td><td class="l">'+c3Pil(est[0],est[1])+'</td></tr>')});
 return ngTop(e,'CONCILIACIÓN · MODELO 583','Calculado frente a presentado')
  +ngNota('Calculado = el mismo cálculo de la pestaña «Modelo 583» con las retribuciones de cada trimestre (escritas a mano o tomadas del mayor). Presentado = la cuota diferencial del 583 en Presentados. Cuadra si difiere en 1 € o menos.')
  +c3Resumen(ks)+ngCaja('Modelo 583 · '+y,filas.length?tablaRes([['Periodo','l'],'Base calculada','Cuota íntegra','Cuota diferencial calculada','Cuota diferencial presentada','Diferencia',['Estado','l']],filas.join('')):c3Vacio('Sin periodos del 583 en este ejercicio: ni retribuciones cargadas ni 583 presentado.'))+'</div>'}

/* 592: movimientos del libro registro frente a lo presentado */
function vC592c(e){const y=presYear(e),ks=[],filas=[];
 perList(e,y).forEach(function(p){let R=null;try{R=calc592(e,y,p)}catch(x){}if(!R)return;const mov=R.fab.length+R.aic.length,pRes=presV(e,'592',p,'res'),pCuota=presV(e,'592',p,'cuota');const hay=pRes!=null||pCuota!=null;if(!hay&&!mov)return;
  const dRes=pRes!=null?ngR(R.res-pRes):null,dCuota=pCuota!=null?ngR(R.cuotaAc-pCuota):null,difs=[dRes,dCuota].filter(v=>v!=null);
  const est=!hay?['aviso','Pendiente de presentar']:!mov?['aviso','Presentado; sin movimientos cargados para calcular']:!difs.length?['aviso','Presentado; no se leyeron importes del PDF']:difs.every(v=>Math.abs(v)<=1)?['ok','Cuadra']:['ko','Diferencia'];ks.push(est[0]);
  filas.push('<tr><td class="l">'+esc(perName(p))+'</td><td>'+mov+'</td><td>'+c3N(R.cuotaAc)+'</td><td>'+c3N(pCuota)+'</td><td>'+c3N(R.res)+'</td><td>'+c3N(pRes)+'</td><td>'+c3N(dRes)+'</td><td class="l">'+c3Pil(est[0],est[1])+'</td></tr>')});
 return ngTop(e,'CONCILIACIÓN · MODELO 592','Calculado frente a presentado')
  +ngNota('Calculado = el mismo cálculo de la pestaña «Modelo 592» con el libro registro AIC y la contabilidad de fabricantes cargados. Presentado = la cuota acumulada y el total a ingresar del 592 en Presentados. Cuadra si el total a ingresar difiere en 1 € o menos.')
  +c3Resumen(ks)+ngCaja('Modelo 592 · '+y,filas.length?tablaRes([['Periodo','l'],'Movimientos','Cuota acumulada calculada','Cuota acumulada presentada','A ingresar calculado','A ingresar presentado','Diferencia',['Estado','l']],filas.join('')):c3Vacio('Sin periodos del 592 en este ejercicio: ni movimientos cargados ni 592 presentado.'))+'</div>'}

/* 232: lo registrado en el modelo frente a lo que sale de los libros con las demás sociedades del grupo (solo las que superan 250.000 €) */
function vC232c(e){const y=ej232(e);let R=[],O={},F=[];try{R=calc232(e,y);O=ops232(e,y);F=((ffg(e,'232',String(y))||{}).filas)||[]}catch(x){}
 const ob=new Set(R.filter(x=>x.oblig).map(x=>x.id)),M={};
 F.forEach(function(f){const nif=nif232(f.nif);if(nif&&ob.has(nif)){const k=nif+'|'+(f.op||'01')+'|'+(f.ip==='P'?'P':'I');(M[k]=M[k]||{p:0,c:0}).p+=num(f.imp)||0}});
 Object.keys(O).forEach(function(k){if(ob.has(k.split('|')[0]))(M[k]=M[k]||{p:0,c:0}).c+=O[k]});
 const lin=Object.keys(M).sort().map(function(k){const x=M[k],p=k.split('|'),r=R.find(z=>z.id===p[0]);return{nom:r?r.nom:p[0],op:p[1],ip:p[2],pr:ngR(x.p),ca:ngR(x.c),d:ngR(x.p-x.c)}}),nDif=lin.filter(l=>Math.abs(l.d)>1).length;
 const pres=!!(e.pres&&e.pres['232']&&Object.keys(e.pres['232']).length),vencido=c3Hoy()>(y+1)+'-11-30';
 const est=ob.size&&!pres?[vencido?'ko':'aviso',vencido?'Obligada y sin 232 presentado (plazo vencido)':'Obligada: pendiente de presentar (hasta el 30/11/'+(y+1)+')']
  :!ob.size&&pres?['aviso','Presentado, pero con los libros no supera 250.000 € con ninguna entidad']:!ob.size&&!F.length?['nd','No supera 250.000 € con ninguna sociedad del grupo ni tiene registros']:nDif?['ko',nDif+' línea(s) con diferencia entre lo registrado y lo calculado']:['ok','Cuadra con los libros'];
 const filas=lin.map(l=>'<tr><td class="l">'+esc(l.nom)+'</td><td>'+esc(l.op)+'</td><td>'+l.ip+'</td><td>'+fmt(l.pr)+'</td><td>'+fmt(l.ca)+'</td>'+cfDif(l.d,false)+'</tr>').join('');
 return ngTop(e,'CONCILIACIÓN · MODELO 232','Operaciones vinculadas · ejercicio '+y)
  +ngNota('Calculado = lo que sale del libro de IVA (ingresos y pagos) con las demás sociedades del grupo, por entidad, tipo de operación e ingreso/pago, igual que en la pestaña «Modelo 232». Solo cuentan las entidades que superan 250.000 €. Registrado = las líneas del modelo 232. Cuadra si todas las líneas difieren en 1 € o menos. El 232 del ejercicio '+y+' se presenta en noviembre de '+(y+1)+'.')
  +'<div style="margin:0 18px 10px">'+c3Pil(est[0],est[1])+' '+c3Pil('nd',ob.size+' entidad(es) por encima de 250.000 €')+' '+c3Pil('nd',F.length+' registro(s) del 232')+'</div>'
  +ngCaja('Líneas comparadas',lin.length?tablaRes([['Entidad','l'],'Tipo op.','I/P','Registrado','Calculado','Diferencia'],filas):c3Vacio('Ninguna línea que comparar.'))+'</div>'}

/* IVA importación diferido: DUA frente a la cuenta 4750.10, el libro soportado y la casilla 77 del 303 */
function vIvaDif(e){const y=presYear(e),meses=[];for(let i=1;i<=12;i++)meses.push(y+'-'+String(i).padStart(2,'0'));
 const ym=meses.includes(ui.c3dm)?ui.c3dm:meses[0],RXD=/\d\dES\d{6}[A-Z0-9]{8}/i;
 const regs=(e.reg||[]).filter(r=>r.tp==='dua'&&r.d&&r.d.dua).map(r=>r.d),nums=regs.map(r=>String(r.dua).replace(/\s/g,'').toUpperCase());
 const numDe=t=>{t=String(t||'').replace(/\s/g,'').toUpperCase();const m=RXD.exec(t);return m?m[0]:(nums.find(n=>n&&t.indexOf(n)>=0)||'')};
 const filas={},fila=n=>filas[n]||(filas[n]={num:n,cuota:0,abono:0,libro:0,enReg:false});
 regs.forEach(r=>{if(mes(r.fecha)===ym){const f=fila(String(r.dua).replace(/\s/g,'').toUpperCase());f.cuota=ngR(num(r.iva)||0);f.enReg=true}});
 const L=ctaLineas(e,'4750.10'),sinCuenta=!L.length&&!(e.cfg&&(e.cfg.ctas||[]).some(a=>a.n==='4750.10'));let abTot=0,cargo=0,sinNum=0,saldoFin=null;
 if(!sinCuenta){saldoFin=ngR(L.filter(l=>mes(l.fecha)<=ym).reduce((s,l)=>s+(+l.debe||0)-(+l.haber||0),0));
  L.filter(l=>mes(l.fecha)===ym).forEach(l=>{const d=+l.debe||0,h=+l.haber||0,n=numDe(l.concepto||l.descripcion);if(h>d){abTot=ngR(abTot+h-d);if(n)fila(n).abono=ngR(fila(n).abono+h-d);else sinNum=ngR(sinNum+h-d)}else cargo=ngR(cargo+d-h)})}
 let libTot=0,libSin=0;e.libro.filter(x=>(CODES[x.codigo]||{}).g==='IVA diferido (DUA)'&&mes(x.ffac||x.fecha)===ym).forEach(x=>{const n=numDe(x.factura)||numDe(x.concepto),v=+x.cuota||0;libTot=ngR(libTot+v);if(n)fila(n).libro=ngR(fila(n).libro+v);else libSin=ngR(libSin+v)});
 let c77=null,p77=null;try{const pk=perK(ym);c77=ngR(cas303(ctxCas(e,'m303',pk).c)['77']||0);p77=presV(e,'303',pk,'adu')}catch(x){}
 const lista=Object.keys(filas).sort().map(k=>filas[k]),tCuota=ngR(lista.reduce((s,f)=>s+f.cuota,0)),porTotal=!sinCuenta&&abTot>1&&Math.abs(tCuota-abTot)<=1;
 const ok=(a,b)=>a==null||b==null?null:Math.abs(a-b)<=1,ap=lista.map(function(f){const a=[];
  if(!f.enReg)a.push(['aviso','DUA no cargado en DUA-H1']);
  if(!porTotal&&f.enReg&&!sinCuenta&&Math.abs(f.abono)<.005)a.push(['ko','Sin apunte en la 4750.10']);else if(!porTotal&&f.enReg&&!sinCuenta&&Math.abs(f.cuota-f.abono)>1)a.push(['ko','4750.10 distinta ('+fmt(ngR(f.abono-f.cuota))+')']);
  if(f.enReg&&Math.abs(f.libro)<.005)a.push(['ko','No está en el libro soportado']);else if(f.enReg&&Math.abs(f.cuota-f.libro)>1)a.push(['aviso','Libro distinto ('+fmt(ngR(f.libro-f.cuota))+')']);
  return a});
 const pr=(c,v)=>v===null?c3Pil('nd','sin datos'):v?c3Pil('ok','sí'):c3Pil('ko','no');
 const chk=[['Cuota de los DUA = abonos en la 4750.10',sinCuenta?null:ok(tCuota,abTot)],['Abonos en la 4750.10 = casilla 77 calculada',sinCuenta?null:ok(abTot,c77)],['Casilla 77 calculada = presentada',ok(c77,p77)],['Saldado el último día = abonos del mes',sinCuenta?null:ok(cargo,abTot)],['Saldo de la 4750.10 a fin de mes = 0',saldoFin===null?null:ok(saldoFin,0)]];
 const f1=lista.map((f,i)=>'<tr><td class="l">'+esc(f.num)+'</td><td>'+(f.enReg?fmt(f.cuota):'—')+'</td><td>'+(sinCuenta?'—':porTotal?'por total':fmt(f.abono))+'</td><td>'+fmt(f.libro)+'</td><td class="l">'+(ap[i].length?ap[i].map(a=>c3Pil(a[0],a[1])).join(' '):c3Pil('ok',porTotal?'Cuadra (4750.10 por total)':'Cuadra'))+'</td></tr>').join('');
 const avisos=[];if(sinNum&&!porTotal)avisos.push('Hay abonos en la 4750.10 por '+fmt(sinNum)+' sin número de DUA en la descripción.');if(libSin)avisos.push('Hay líneas DUA del libro soportado por '+fmt(libSin)+' sin número de DUA en el número de factura.');if(!regs.length)avisos.push('No hay DUA cargados en la pestaña DUA-H1 de Información tributaria.');if(sinCuenta)avisos.push('Esta empresa no tiene la cuenta 4750.10 en el mayor ni en Configurar.');
 return ngTop(e,'CONCILIACIÓN · IVA IMPORTACIÓN DIFERIDO','DUA · 4750.10 · libro · casilla 77')
  +'<div style="margin:0 18px 10px"><label><b>Mes</b> <select data-c3dm="1">'+meses.map(m=>'<option value="'+m+'"'+(m===ym?' selected':'')+'>'+esc(perName(m))+'</option>').join('')+'</select></label></div>'
  +ngNota('El DUA se abona en la 4750.10 al cierre del mes y se salda el último día; basta con que el total de los abonos del mes coincida con la suma de los DUA. Cada DUA se comprueba en el libro de soportado: el número del DUA va en el número de factura y el IVA diferido (77) cuenta por la fecha de la factura. La cuota de cada DUA es la de la pestaña DUA-H1. Si la empresa declara por trimestres, la casilla 77 es la del trimestre.')
  +'<div style="margin:0 18px 10px">'+c3Pil('nd','Cuota de los DUA '+fmt(tCuota))+' '+c3Pil('nd','Abonos 4750.10 '+(sinCuenta?'—':fmt(abTot)))+' '+c3Pil('nd','Casilla 77 '+c3N(c77))+' '+c3Pil('nd','Presentada '+c3N(p77))+' '+c3Pil(saldoFin!==null&&Math.abs(saldoFin)>1?'ko':'nd','Saldo 4750.10 a fin de mes '+c3N(saldoFin))+'</div>'
  +ngCaja('DUA del mes',lista.length?tablaRes([['DUA','l'],'Cuota DUA','Abono 4750.10','Libro soportado',['Estado','l']],f1+'<tr class="tt"><td class="l">Total</td><td>'+fmt(tCuota)+'</td><td>'+(sinCuenta?'—':fmt(abTot))+'</td><td>'+fmt(libTot)+'</td><td></td></tr>'):c3Vacio('Ningún DUA en este mes.'))
  +ngCaja('Comprobaciones',chk.map(x=>esc(x[0])+' '+pr(0,x[1])).join('<br>')+'<br>Cargo del último día del mes: <b>'+(sinCuenta?'—':fmt(cargo))+'</b>')
  +(avisos.length?ngNota('⚠ '+avisos.map(esc).join('<br>⚠ ')):'')+'</div>'}

/* Cuenta 631: gasto del balance frente a los recibos de impuestos locales */
function vC631(e){const y=presYear(e),EF=efLineas(e,y),hayBal=EF.origen==='excel'||EF.origen==='mayor';
 const cts=hayBal?EF.l.filter(x=>String(x.digitos).indexOf('631')===0):[],gasto=hayBal?ngR(cts.reduce((s,x)=>s+(+x.cierre||0),0)):null;
 const rec=(e.reg||[]).filter(r=>{if(r.tp!=='iloc')return false;const a=String((r.d.vencimiento||r.d.fecha_pago||'')).slice(0,4);return !a||a===String(y)}),imp=r=>num(r.d.importe)||0;
 const tot=ngR(rec.reduce((s,r)=>s+imp(r),0)),pag=ngR(rec.filter(r=>r.d.estado==='Pagado').reduce((s,r)=>s+imp(r),0)),dif=gasto===null?null:ngR(gasto-tot);
 const est=gasto===null?['nd','Sin balance de sumas y saldos ni mayor de este ejercicio']:!rec.length&&Math.abs(gasto)<.005?['nd','Sin gasto ni recibos']:!rec.length?['aviso','Hay gasto en la 631 pero no hay recibos cargados']:Math.abs(dif)<=1?['ok','Cuadra']:['ko',dif>0?'La contabilidad tiene más gasto que los recibos':'Los recibos suman más que la contabilidad'];
 const tipos=['IBI','IAE','IVTM','Vados','Basura','Otros'].map(t=>[t,ngR(rec.filter(r=>(r.d.impuesto||'Otros')===t).reduce((s,r)=>s+imp(r),0))]).filter(x=>x[1]);
 return ngTop(e,'CONCILIACIÓN · CUENTA 631','Otros tributos frente a recibos de impuestos locales')
  +ngNota('Gasto = saldo antes del cierre de las cuentas 631* del balance de sumas y saldos cargado (o del mayor si no hay balance). Recibos = importe de los recibos de impuestos locales (IBI, IAE, IVTM, vados…) cargados en Información tributaria, pagados o no. Cuadra si la diferencia es de 1 € o menos. Si algún tributo local se contabiliza en otra cuenta (por ejemplo, el IBI como gasto de arrendamiento), saldrá diferencia y habrá que revisarla a mano.')
  +'<div style="margin:0 18px 10px">'+c3Pil(est[0],est[1])+'</div>'
  +ngCaja('Cuenta 631 frente a recibos · '+y,tablaRes(['Gasto cuenta 631 (balance)','Recibos de impuestos locales','De ellos pagados','Diferencia'],'<tr><td>'+c3N(gasto)+'</td><td>'+(rec.length?fmt(tot):'—')+'</td><td>'+(rec.length?fmt(pag):'—')+'</td><td>'+c3N(dif)+'</td></tr>'))
  +ngCaja('Cuentas 631 del balance',cts.length?tablaRes([['Cuenta','l'],['Nombre','l'],'Saldo antes del cierre'],cts.map(x=>'<tr><td class="l">'+esc(x.cuenta)+'</td><td class="l">'+esc(x.nombre)+'</td><td>'+fmt(+x.cierre||0)+'</td></tr>').join('')):c3Vacio('Sin cuentas 631 en el balance.'))
  +ngCaja('Recibos por impuesto',tipos.length?tablaRes([['Impuesto','l'],'Importe de los recibos'],tipos.map(t=>'<tr><td class="l">'+t[0]+'</td><td>'+fmt(t[1])+'</td></tr>').join('')):c3Vacio('Sin recibos de este ejercicio.'))+'</div>'}

/* Anticipos intracomunitarios R.UE.VA: cada cliente debe quedar con saldo 0 cuando se factura con el producto */
function vVA(e){const y=presYear(e),fin=y+'-12-31',va=e.libro.filter(l=>l.codigo==='R.UE.VA'&&c3Iso(l.fecha)<=fin);
 const intro=ngNota('Facturas de anticipo sin producto (el derecho) y líneas que lo anulan al facturar con el producto: llevan el código R.UE.VA y no cuentan en el 303, el 349 ni el 390, ni van al SII. Cada cliente debe quedar con saldo 0 cuando se factura con el producto. Se avisa de los anticipos abiertos desde hace más de 2 meses.');
 if(!va.length)return ngTop(e,'ANTICIPOS INTRACOMUNITARIOS (R.UE.VA)','Anticipos sin anular')+intro+ngCaja('R.UE.VA · '+y,c3Vacio('No hay líneas con el código R.UE.VA hasta el 31/12/'+y+'.'))+'</div>';
 const G={};va.forEach(function(l){const k=String(l.nif||'').toUpperCase().replace(/[^A-Z0-9]/g,'')||String(l.tercero||'');const g=G[k]||(G[k]={nif:l.nif,nombre:l.tercero,lineas:[],saldo:0});g.lineas.push(l);g.saldo=ngR(g.saldo+(+l.base||0))});
 const d=new Date(c3Hoy());d.setMonth(d.getMonth()-2);const lim=d.toISOString().slice(0,10);
 const cl=Object.keys(G).map(k=>G[k]).map(function(g){g.lineas.sort((a,b)=>c3Iso(a.fecha).localeCompare(c3Iso(b.fecha)));g.ab=Math.abs(g.saldo)>.005;g.viejo=g.ab&&c3Iso(g.lineas[0].fecha)<=lim;return g}).sort((a,b)=>(b.viejo-a.viejo)||(b.ab-a.ab)||String(a.nombre).localeCompare(String(b.nombre)));
 const nAb=cl.filter(g=>g.ab).length,nV=cl.filter(g=>g.viejo).length,totAb=ngR(cl.reduce((s,g)=>s+(g.ab?g.saldo:0),0));
 const filas=cl.map(g=>'<tr class="tt"><td class="l" colspan="4"><b>'+esc(g.nombre)+'</b> · '+esc(g.nif)+'</td><td><b>'+fmt(g.saldo)+'</b></td><td class="l">'+(g.ab?c3Pil('ko','Anticipo abierto'+(g.viejo?' desde hace más de 2 meses':'')):c3Pil('ok','Anulado (saldo 0)'))+'</td></tr>'
  +g.lineas.map(l=>'<tr><td class="l">'+esc(l.fecha)+'</td><td class="l">'+esc(l.factura)+'</td><td class="l">'+((+l.base||0)>=0?'Anticipo (derecho)':'Anulación del derecho')+'</td><td class="l">'+esc(l.asiento||'')+'</td><td>'+fmt(l.base)+'</td><td></td></tr>').join('')).join('');
 return ngTop(e,'ANTICIPOS INTRACOMUNITARIOS (R.UE.VA)','Anticipos sin anular')+intro
  +'<div style="margin:0 18px 10px">'+(nAb?c3Pil('ko',nAb+' cliente(s) con anticipo abierto por '+fmt(totAb)+(nV?' · '+nV+' desde hace más de 2 meses':'')):c3Pil('ok','Todos los anticipos están anulados'))+'</div>'
  +ngCaja('R.UE.VA · '+y,tablaRes([['Fecha','l'],['Factura','l'],['Tipo','l'],['Asiento','l'],'Base',['Situación','l']],filas))+'</div>'}

/* Errores en los libros de IVA: cuota, NIF, duplicados, signos, tipos y fechas */
function c3NifN(n){return String(n==null?'':n).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^ES(?=[A-Z0-9]{9}$)/,'')}
function c3NifOk(n){const s=c3NifN(n);if(!/^[A-Z0-9]{9}$/.test(s))return null;const L='TRWAGMYFPDXBNJZSQVHLCKE';
 if(/^[0-9]{8}[A-Z]$/.test(s))return L[Number(s.slice(0,8))%23]===s[8];
 if(/^[XYZ][0-9]{7}[A-Z]$/.test(s))return L[Number('XYZ'.indexOf(s[0])+s.slice(1,8))%23]===s[8];
 if(/^[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J]$/.test(s)){let imp=0,par=0;for(let i=0;i<7;i++){const d=Number(s[i+1]);if(i%2===0){const x=d*2;imp+=Math.floor(x/10)+(x%10)}else par+=d}const dc=(10-((imp+par)%10))%10;return s[8]===String(dc)||s[8]==='JABCDEFGHI'[dc]}
 return null}
const C3_TIPOS=[0,1,2,4,5,10,21,.5,1.4,1.75,5.2,7.5,8.5,9,12,13.5,16,18,20];
function c3Revisar(e,y){const out=[],vistos={},add=(t,g,l,d)=>out.push({t,g,l,d});
 e.libro.forEach(function(l){if(mes(l.fecha).slice(0,4)!==String(y))return;const lado=(l.orig||l.libro)==='S'?'Recibidas':'Emitidas',cod=String(l.codigo||''),c=CODES[cod]||{},pc=c.t!=null?pct(c.t):0;
  if(pc<0||/(^|\.)I\.(ALQ|INT|DV|PR)/.test(cod))return;if(lado==='Emitidas'&&/^(R\.UE\.(NR|RD|SR)(\.|$)|R\.ISP\.(NR|RD)(\.|$))/.test(cod))return;
  const base=+l.base||0,cuota=+l.cuota||0,auto=/^(S\.UE\.|S\.NC\.ISP|R\.UE\.|R\.NC\.ISP)/.test(cod);l.__lado=lado;
  if(pc>0||cuota!==0){const esp=ngR(base*pc/100),dif=ngR(cuota-esp);if(Math.abs(dif)>.02&&!(pc===0&&base===0))add('Cuota ≠ base × tipo','ko',l,'Con '+pc+' % de '+fmt(base)+' saldría '+fmt(esp)+' y el libro trae '+fmt(cuota)+' (diferencia '+fmt(dif)+').')}
  if(base!==0&&cuota!==0&&Math.sign(base)!==Math.sign(cuota)&&!auto)add('Signos contrarios','ko',l,'La base es '+fmt(base)+' y la cuota '+fmt(cuota)+': uno es positivo y el otro negativo.');
  if(pc>0&&!C3_TIPOS.some(t=>Math.abs(t-pc)<.001))add('Tipo poco habitual','aviso',l,'El tipo '+pc+' % no es de los habituales (21, 10, 4, 5, 0,5, 1,4, 1,75, 5,2…).');
  const nif=c3NifN(l.nif);if(!nif){if(Math.abs(base)>=.01)add('Sin NIF','aviso',l,'La factura no tiene NIF de cliente o proveedor.')}
  else if(c3NifOk(l.nif)===false&&!/^(S\.UE|R\.UE|S\.EX|R\.EX|DUA|X\.|E\.)/.test(cod))add('NIF incorrecto','ko',l,'El dígito de control de '+nif+' no es válido.');
  if(l.ffac&&l.fecha&&c3Iso(l.ffac)!==c3Iso(l.fecha)){const dd=(Date.parse(c3Iso(l.fecha))-Date.parse(c3Iso(l.ffac)))/86400000;
   if(dd<-31)add('Factura posterior al registro','aviso',l,'Fecha de la factura '+l.ffac+', registrada el '+l.fecha+'.');else if(dd>1461)add('Registro muy posterior','aviso',l,'Fecha de la factura '+l.ffac+', registrada el '+l.fecha+' (más de 4 años: el derecho a deducir puede haber caducado).')}
  const k=[lado,nif,String(l.factura||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^0+/,''),ngR(base),ngR(cuota),pc,cod].join('|');
  if(vistos[k]){const p=vistos[k];if(!p.dup){p.dup=true;add('Línea repetida','ko',p.l,'La misma factura con los mismos importes aparece varias veces (asientos '+[p.l.asiento,l.asiento].filter(Boolean).join(' y ')+').')}}else vistos[k]={l:l,dup:false}});
 return out}
function vChkLib(e){const y=presYear(e),inc=c3Revisar(e,y),nL=e.libro.filter(l=>mes(l.fecha).slice(0,4)===String(y)).length;
 const por={};inc.forEach(i=>{const g=por[i.t]||(por[i.t]={n:0,g:i.g});g.n++});const ord={ko:0,aviso:1},LIM=300;
 const lista=inc.slice().sort((a,b)=>ord[a.g]-ord[b.g]||a.t.localeCompare(b.t)||c3Iso(a.l.fecha).localeCompare(c3Iso(b.l.fecha)));
 const res=Object.keys(por).sort((a,b)=>ord[por[a].g]-ord[por[b].g]||por[b].n-por[a].n).map(t=>'<tr><td class="l">'+esc(t)+'</td><td class="l">'+c3Pil(por[t].g==='ko'?'ko':'aviso',por[t].g==='ko'?'Error':'Aviso')+'</td><td>'+por[t].n+'</td></tr>').join('');
 const det=lista.slice(0,LIM).map(i=>'<tr><td class="l">'+i.l.__lado+'</td><td class="l">'+c3Pil(i.g==='ko'?'ko':'aviso',i.t)+'</td><td class="l">'+esc(i.l.factura)+'</td><td class="l">'+esc(i.l.fecha)+'</td><td class="l">'+esc(i.l.nif)+'</td><td class="l">'+esc(i.l.tercero)+'</td><td>'+fmt(i.l.base)+'</td><td>'+fmt(i.l.cuota)+'</td><td class="l">'+esc(i.d)+'</td></tr>').join('');
 return ngTop(e,'ERRORES EN LOS LIBROS DE IVA','Cuotas, NIF, duplicados y fechas')
  +ngNota('Se revisa cada línea de los libros de IVA del ejercicio: cuota que no sale de base × tipo, línea repetida, NIF español con dígito de control incorrecto, factura sin NIF, signos contrarios, tipo de IVA poco habitual y fechas muy distantes. Un aviso no tiene por qué ser un error (un NIF extranjero sin prefijo, un tipo antiguo). Los errores conviene corregirlos en D365 y volver a cargar el libro. Las retenciones no se revisan.')
  +'<div style="margin:0 18px 10px">'+(inc.length?c3Pil('ko',inc.length+' incidencia(s) en '+nL+' líneas revisadas'):c3Pil('ok','Sin incidencias en '+nL+' líneas revisadas'))+'</div>'
  +(inc.length?ngCaja('Resumen por tipo',tablaRes([['Tipo de incidencia','l'],['Gravedad','l'],'Líneas'],res))+ngCaja('Detalle'+(lista.length>LIM?' · primeras '+LIM+' de '+lista.length:''),tablaRes([['Libro','l'],['Incidencia','l'],['Factura','l'],['Fecha','l'],['NIF','l'],['Tercero','l'],'Base','Cuota',['Detalle','l']],det)):'')+'</div>'}

const C3_TABS=['Mod. 202 (calculado)','Mod. 583','Mod. 592','Mod. 232','IVA diferido (DUA)','Cuenta 631','Anticipos R.UE.VA','Errores en libros'],C3_FN=[vC202c,vC583c,vC592c,vC232c,vIvaDif,vC631,vVA,vChkLib];
{const nf=NUEVOS['Conciliaciones fiscales'],v0=nf.v,ORIG=nf.t.slice();C3_TABS.forEach(n=>nf.t.push(n));nf.v=(e,t)=>{const n=nf.t[t],k=C3_TABS.indexOf(n);return k>=0?C3_FN[k](e):v0(e,ORIG.indexOf(n))}}
Acc.on('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.c3dm)return;ui.c3dm=t.value;render()});
