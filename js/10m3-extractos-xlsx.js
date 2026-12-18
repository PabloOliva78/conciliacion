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
function librosXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e||!X)return 0;
 const P=['fecha','libro','factura','asiento','nif','tercero','nombre','codigo','base','cuota'],wb=X.utils.book_new();let n=0;
 for(const [nom,f] of [['Repercutidos',r=>r.libro==='R'],['Soportados',r=>r.libro!=='R']]){const L=(e.libro||[]).filter(f);if(!L.length)continue;X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(tablaXlsx(L,P)),nom);n+=L.length}
 if(!n)return 0;
 X.writeFile(wb,'Libros IVA '+String(e.nombre||'empresa').replace(/[\\\/:*?"<>|]/g,'')+' '+new Date().toISOString().slice(0,10)+'.xlsx');return n}
function siiXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e||!X)return 0;
 const P=['per','fecha','fac','factura','nif','nombre','cuadre','estado','base','cuota'],wb=X.utils.book_new();let n=0;
 for(const [nom,t] of [['Emitidas','E'],['Recibidas','R']]){const L=(e.sii&&e.sii[t])||[];if(!L.length)continue;X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(tablaXlsx(L,P)),nom);n+=L.length}
 if(!n)return 0;
 X.writeFile(wb,'Libros SII '+String(e.nombre||'empresa').replace(/[\\\/:*?"<>|]/g,'')+' '+new Date().toISOString().slice(0,10)+'.xlsx');return n}
/* el botón baja los tres ficheros, uno detrás de otro */
function todoXlsx(){const e=E();if(!e)return;const n=extractosXlsx();if(!n)return;setTimeout(librosXlsx,n*700+500);setTimeout(siiXlsx,n*700+1700)}