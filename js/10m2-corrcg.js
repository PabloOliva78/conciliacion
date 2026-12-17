/* Correcciones hechas en ContaGestión (facturas intracomunitarias pasadas a servicio o anticipo, líneas de Intrastat que faltaban y
   facturas quitadas del SII). Llegan en un fichero local que elige el usuario; se guardan en la empresa (e.corrCG) y se vuelven a
   aplicar después de cada carga del libro, así no se pierden. Aquí no hay ningún dato: solo la forma de aplicarlo. */
const corrAs=a=>String(a==null?'':a).trim().toUpperCase().replace(/^HER-/,'');
const corrClave=(lado,r)=>[lado,corrAs(r.asiento),itKf(r.factura),mes(r.fecha)].join('|');
const corrFirma=L=>{const m={};for(const r of L){const c=r.codigo;m[c]=(m[c]||0)+Math.round(num(r.base)*100)}return Object.keys(m).filter(c=>m[c]).sort().map(c=>c+':'+m[c]).join(',')};
/* líneas de una factura que se sustituyen: todas menos las retenciones */
const corrEnAlcance=r=>!isRet(r.codigo)&&!/(^|\.)I\./.test(r.codigo);
function corrLibro(e){
 const G=e.corrCG&&e.corrCG.grupos;if(!G||!G.length||!(e.libro||[]).length)return 0;
 const quiero=new Map(G.map(g=>[g.k,g])),hay=new Map();
 for(const r of e.libro){if(!corrEnAlcance(r))continue;const k=corrClave(r.libro==='R'?'R':'S',r);if(quiero.has(k))(hay.get(k)||hay.set(k,[]).get(k)).push(r)}
 const fuera=new Set(),nuevas=[];let n=0;
 for(const[k,g]of quiero){const a=hay.get(k)||[],lado=k.charAt(0);
  if(corrFirma(a)===corrFirma(g.lineas))continue;
  /* sin la factura en el libro no se inventa nada: puede que ese mes aún no esté cargado */
  if(!a.length)continue;
  const base=a[0];a.forEach(r=>fuera.add(r));
  for(const l of g.lineas)nuevas.push({...base,codigo:l.codigo,base:num(l.base),cuota:num(l.cuota),libro:lado,orig:lado,origM:1,mov:false,corr:1});n++}
 if(n)e.libro=e.libro.filter(r=>!fuera.has(r)).concat(nuevas);
 return n}
function corrSii(e){
 const Q=e.corrCG&&e.corrCG.sii;if(!Q||!e.sii)return 0;let n=0;
 for(const t of['E','R']){const q=new Set((Q[t]||[]).map(x=>[x.per,normF(x.factura),Math.round(num(x.base)*100)].join('|')));if(!q.size||!e.sii[t])continue;
  const antes=e.sii[t].length;
  e.sii[t]=e.sii[t].filter(s=>!q.has([s.per,normF(s.fac),Math.round(Object.values(s.bk||{}).reduce((a,v)=>a+v[0],0)*100)].join('|')));n+=antes-e.sii[t].length}
 return n}
/* meses del Intrastat que en ContaGestión tienen otras líneas: se ponen las suyas y las que había se guardan aparte (no se borran) */
function corrIntra(e){
 const M=e.corrCG&&e.corrCG.intraMes;if(!M||!M.length)return 0;const D=itDatos(e);let n=0;
 const firma=L=>L.map(r=>[itFmt(itD(r[0])),Math.round((itNum(r[8])||0)*100),itTx(r[13])].join('|')).sort().join(';');
 for(const m of M){const re=m.flujo==='Llegada'?/^(llegada|introducci|entrada)/i:/^(distribuci|expedici|salida)/i,
   es=r=>{const f=itD(r[0]);return f&&f.y+'-'+String(f.m).padStart(2,'0')===m.per&&re.test(String(r[1]||'').trim())},a=D.rows.filter(es);
  if(firma(a)===firma(m.filas))continue;
  (D.quitadas??=[]).push(...a.filter(r=>!m.filas.some(x=>firma([x])===firma([r]))));
  D.rows=D.rows.filter(r=>!es(r)).concat(m.filas.map(x=>x.slice()));n+=m.filas.length}
 return n}
function corrImportar(e,d){
 if(!d||d.tipo!=='correcciones-contagestion')throw new Error('no es un fichero de correcciones de ContaGestión');
 const nz=x=>nomNorm(x);if(d.empresa&&nz(e.nombre)!==nz(d.empresa))throw new Error('el fichero es de '+d.empresa+' y la empresa elegida es '+e.nombre);
 e.corrCG={grupos:d.grupos||[],sii:d.sii||{},intraMes:d.intraMes||[],fecha:d.fecha||''};
 const li=corrLibro(e),si=corrSii(e),it=corrIntra(e);
 ajustarLibros(e);save();
 return'Correcciones de ContaGestión aplicadas:\n· facturas del libro cambiadas: '+li+'\n· líneas de Intrastat puestas: '+it+'\n· facturas quitadas del SII: '+si}
const corrBoton=()=>'<div style="margin:6px 0"><label style="display:inline-block;cursor:pointer;padding:3px 14px;border-radius:999px;border:1.5px solid #1a73e8;background:#e8f0fe;color:#1a73e8;font-weight:600">Traer correcciones de ContaGestión<input type="file" id="corrFile" accept=".json" hidden></label></div>';
if(typeof document!=='undefined')document.addEventListener('change',ev=>{const t=ev.target;if(t.id!=='corrFile'||!t.files||!t.files.length)return;const f=t.files[0];t.value='';
 f.text().then(x=>{const m=corrImportar(E(),JSON.parse(x));alert(m);render()}).catch(x=>alert('No se pudieron traer las correcciones: '+x.message))});
