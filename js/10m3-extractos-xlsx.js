/* Extractos de todas las cuentas a un Excel (una hoja por cuenta), tal como están en la app con las correcciones hechas a mano.
   Botón «Extractos a Excel» en Empresas › Copia de seguridad. Solo lee; los datos no salen del equipo. */
function extractosXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e){alert('No hay empresa seleccionada');return 0}
 if(!X){alert('Todavía no se ha cargado el lector de Excel; vuelva a pulsar en unos segundos');return 0}
 const f2=v=>Math.round((+v||0)*100)/100,lim=s=>String(s).replace(/[\\\/:*?"<>|\[\]]/g,'-'),dia=new Date().toISOString().slice(0,10),libros=[];
 for(const a of (cfgOf(e).ctas||[])){
  const C=cuenta(e,a),L=C.all.map((m,i)=>[m,i,fkey(m.fecha)]).sort((x,y)=>x[2]<y[2]?-1:x[2]>y[2]?1:x[1]-y[1]).map(x=>x[0]);
  if(!L.length)continue;
  let s=0,d=0,h=0;const filas=[['Fecha','Asiento','Cuenta','Concepto','Debe','Haber','Saldo']];
  for(const m of L){s+=C.net(m);d+=+m.debe||0;h+=+m.haber||0;filas.push([fes(m.fecha),String(m.asiento||''),String(m.cuenta||''),String(m.concepto||''),f2(m.debe),f2(m.haber),f2(s)])}
  filas.push(['','','','TOTAL',f2(d),f2(h),f2(s)]);
  const ws=X.utils.aoa_to_sheet(filas);ws['!cols']=[{wch:11},{wch:16},{wch:12},{wch:50},{wch:14},{wch:14},{wch:14}];
  const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,lim(a.n).slice(0,31));libros.push([wb,'Extracto '+lim(a.n)+' '+lim(e.nombre||'empresa')+' '+dia+'.xlsx'])}
 if(!libros.length){alert('Esta empresa no tiene extractos cargados');return 0}
 libros.forEach(([wb,nom],i)=>setTimeout(()=>X.writeFile(wb,nom),i*700)); /* un Excel por cuenta, uno detrás de otro */
 return libros.length}
/* Libros de IVA y libros del SII a Excel: todas las columnas que tengan datos, una línea por registro. Las celdas con listas u objetos se escriben como texto. */
function tablaXlsx(L,pref){
 const cols=[],vis=new Set(),val=v=>v==null?'':typeof v==='object'?JSON.stringify(v):v;
 for(const r of L)for(const k in r){if(vis.has(k)||val(r[k])==='')continue;vis.add(k);cols.push(k)}
 const o=[...pref.filter(k=>vis.has(k)),...cols.filter(k=>!pref.includes(k))];
 return[o,...L.map(r=>o.map(k=>val(r[k])))]}
function libroUnoXlsx(e,X,L,pref,hoja,nom){
 if(!L.length)return 0;const wb=X.utils.book_new(),emp=String(e.nombre||'empresa').replace(/[\\\/:*?"<>|]/g,'');
 X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(tablaXlsx(L,pref)),hoja);X.writeFile(wb,nom+' '+emp+' '+new Date().toISOString().slice(0,10)+'.xlsx');return L.length}
/* un Excel por libro: IVA repercutido y soportado; SII emitidas y recibidas (uno detrás de otro) */
function librosXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e||!X)return 0;const P=['fecha','libro','factura','asiento','nif','tercero','nombre','codigo','base','cuota'],T=e.libro||[];
 const a=libroUnoXlsx(e,X,T.filter(r=>r.libro==='R'),P,'Repercutidos','Libro IVA repercutido');
 setTimeout(()=>libroUnoXlsx(e,X,T.filter(r=>r.libro!=='R'),P,'Soportados','Libro IVA soportado'),700);return a}
/* Libro SII tal cual (el CSV cargado, con todas sus columnas con datos). Texto limpio: sin caracteres de control y con el tope de 32.000 letras por celda que admite Excel. */
function siiUnoXlsx(e,X,tp){
 const L=e.siiL&&e.siiL[tp],nom=tp==='E'?'Libro SII emitidas':'Libro SII recibidas',hoja=tp==='E'?'Emitidas':'Recibidas';
 if(!L||!L.r||!L.r.length){alert('Esta empresa no tiene cargado el libro SII de '+(tp==='E'?'emitidas':'recibidas'));return 0}
 const lim=s=>String(s==null?'':s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,' ').slice(0,32000);
 const cols=L.h.map((n,i)=>i).filter(i=>L.r.some(q=>(q.v[i]||'')!==''));
 const filas=[cols.map(i=>lim(L.h[i]).slice(0,250)),...L.r.map(q=>cols.map(i=>lim(q.v[i])))];
 const ws=X.utils.aoa_to_sheet(filas),wb=X.utils.book_new(),emp=String(e.nombre||'empresa').replace(/[\\\/:*?"<>|]/g,'');
 ws['!cols']=cols.map(()=>({wch:16}));X.utils.book_append_sheet(wb,ws,hoja);
 X.writeFile(wb,nom+' '+emp+' '+new Date().toISOString().slice(0,10)+'.xlsx');return L.r.length}
function siiXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e||!X)return 0;
 const a=siiUnoXlsx(e,X,'E');setTimeout(()=>siiUnoXlsx(e,X,'R'),700);return a}
/* solo las recibidas */
function siiRecibidasXlsx(emp){const e=emp||E(),X=window.XLSX;if(!e||!X){alert('No hay empresa seleccionada');return 0}return siiUnoXlsx(e,X,'R')}
/* Nóminas por meses (2022-2026): un Excel por mes con el resumen del mes (como en Resumen anual, con lo escrito a mano), el desglose por centros de coste y el asiento. */
function nominasXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e||!X)return 0;
 const num=v=>v==null||v===''?'':Math.round((+v||0)*100)/100,emp1=String(e.nombre||'empresa').replace(/[\\\/:*?"<>|]/g,''),dia=new Date().toISOString().slice(0,10),libros=[];
 const ps=Object.keys(e.nom||{}).filter(p=>/^20(2[2-6])-\d\d$/.test(p)).sort();
 for(const p of ps){
  const x=e.nom[p],V=NOM_ANUAL.map(([k,t])=>[t,num(nomVal(x,k))]);if(!V.some(v=>v[1]!==''))continue;
  const wb=X.utils.book_new(),w1=X.utils.aoa_to_sheet([[emp1,perName(p)],...V]);w1['!cols']=[{wch:78},{wch:16}];X.utils.book_append_sheet(wb,w1,'Resumen del mes');
  if(x.cen?.length){
   const cod=x.cen.map(c=>codCentro(e,c.nombre,x.cen.length===1)),H=[emp1,...x.cen.map(c=>c.nombre),'TOTALES'],F=[H,['Código de coste',...cod,'']];
   NOM_HOJA.forEach(([k,t])=>{F.push([t,...x.cen.map(c=>num(c[k])),num(x[k])]);if(k==='td')F.push(['TOTAL DEVENGADO (T.DEVENGADO − KILOMET.EXENT − DIETAS MANUT − INDEMNIZAC)',...[...x.cen,x].map(o=>num((o.td||0)-(o.km||0)-(o.dietas||0)-(o.ind||0)))])});
   F.push(['Diferencias',...[...x.cen,x].map(o=>num((o.td||0)-(o.dto||0)-(o.irpf||0)-(o.seg||0)-(o.ant||0)-(o.emb||0)-(o.liq||0)))]);
   const w2=X.utils.aoa_to_sheet(F);w2['!cols']=[{wch:60},...H.slice(1).map(()=>({wch:18}))];X.utils.book_append_sheet(wb,w2,'Por centros de coste');
   const A=nomAsiento(e,p);
   if(A){const f=A.fecha.split('-').reverse().join('/'),G=[['Fecha','Asiento','Cuenta','Descripción','Concepto','Débito','Crédito'],...A.L.map(l=>[f,A.asiento,l.cta,A.concepto,l.concepto,num(l.debe),num(l.haber)]),['','','','','Totales',num(A.debe),num(A.haber)],['','','','','Diferencia',num(A.dif),'']];
    const w3=X.utils.aoa_to_sheet(G);w3['!cols']=[{wch:11},{wch:12},{wch:22},{wch:26},{wch:50},{wch:14},{wch:14}];X.utils.book_append_sheet(wb,w3,'Asiento')}}
  libros.push([wb,'Nomina '+p+' '+emp1+' '+dia+'.xlsx'])}
 if(!libros.length){alert('Esta empresa no tiene nóminas de 2022 a 2026');return 0}
 libros.forEach(([wb,nom],i)=>setTimeout(()=>X.writeFile(wb,nom),i*700));return libros.length}
function todoXlsx(){const e=E();if(!e)return;const n=extractosXlsx();if(!n)return;setTimeout(librosXlsx,n*700+500);setTimeout(siiXlsx,n*700+2200);setTimeout(nominasXlsx,n*700+4000)}