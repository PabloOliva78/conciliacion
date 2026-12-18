/* Extractos de todas las cuentas a un Excel (una hoja por cuenta), tal como están en la app con las correcciones hechas a mano.
   Botón «Extractos a Excel» en Empresas › Copia de seguridad. Solo lee; los datos no salen del equipo. */
function extractosXlsx(emp){
 const e=emp||E(),X=window.XLSX;if(!e){alert('No hay empresa seleccionada');return}
 if(!X){alert('Todavía no se ha cargado el lector de Excel; vuelva a pulsar en unos segundos');return}
 const wb=X.utils.book_new(),usados=new Set(),ind=[['Cuenta','Nombre','Líneas','Debe','Haber','Saldo']];
 const nombreHoja=n=>{let b=String(n).replace(/[\\\/?*\[\]:]/g,'-').slice(0,28),h=b,i=2;while(usados.has(h.toLowerCase()))h=b+'_'+i++;usados.add(h.toLowerCase());return h};
 const f2=v=>Math.round((+v||0)*100)/100;
 for(const a of (cfgOf(e).ctas||[])){
  const C=cuenta(e,a),L=C.all.map((m,i)=>[m,i,fkey(m.fecha)]).sort((x,y)=>x[2]<y[2]?-1:x[2]>y[2]?1:x[1]-y[1]).map(x=>x[0]);
  if(!L.length)continue;
  let s=0,d=0,h=0;const filas=[['Fecha','Asiento','Cuenta','Concepto','Debe','Haber','Saldo']];
  for(const m of L){s+=C.net(m);d+=+m.debe||0;h+=+m.haber||0;filas.push([fes(m.fecha),String(m.asiento||''),String(m.cuenta||''),String(m.concepto||''),f2(m.debe),f2(m.haber),f2(s)])}
  filas.push(['','','','TOTAL',f2(d),f2(h),f2(s)]);
  const ws=X.utils.aoa_to_sheet(filas);ws['!cols']=[{wch:11},{wch:16},{wch:12},{wch:50},{wch:14},{wch:14},{wch:14}];
  X.utils.book_append_sheet(wb,ws,nombreHoja(a.n));ind.push([a.n,a.nom||'',L.length,f2(d),f2(h),f2(s)])}
 if(ind.length<2){alert('Esta empresa no tiene extractos cargados');return}
 const wi=X.utils.aoa_to_sheet(ind);wi['!cols']=[{wch:12},{wch:44},{wch:8},{wch:16},{wch:16},{wch:16}];
 X.utils.book_append_sheet(wb,wi,'Índice');wb.SheetNames.unshift(wb.SheetNames.pop());
 X.writeFile(wb,'Extractos '+String(e.nombre||'empresa').replace(/[\\\/:*?"<>|]/g,'')+' '+new Date().toISOString().slice(0,10)+'.xlsx');
 return ind.length-1}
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
function todoXlsx(){const e=E();if(!e)return;extractosXlsx();setTimeout(librosXlsx,1200);setTimeout(siiXlsx,2400)}