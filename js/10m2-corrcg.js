/* Correcciones hechas en ContaGestión (facturas intracomunitarias pasadas a servicio o anticipo, líneas de Intrastat que faltaban y
   facturas quitadas del SII). Llegan en un fichero local que elige el usuario; se guardan en la empresa (e.corrCG) y se vuelven a
   aplicar después de cada carga del libro, así no se pierden. Aquí no hay ningún dato: solo la forma de aplicarlo. */
const corrAs=a=>String(a==null?'':a).trim().toUpperCase().replace(/^HER-/,'');
const corrClave=(lado,r)=>[lado,corrAs(r.asiento),itKf(r.factura),mes(r.fecha)].join('|');
const corrFirma=L=>{const m={};for(const r of L){const c=r.codigo;m[c]=(m[c]||0)+Math.round(num(r.base)*100)}return Object.keys(m).filter(c=>m[c]).sort().map(c=>c+':'+m[c]).join(',')};
/* líneas de una factura que se sustituyen: todas menos las retenciones */
const corrEnAlcance=r=>!isRet(r.codigo)&&!/(^|\.)I\./.test(r.codigo);
/* Cada grupo es una factura de un mes. Se busca: 1) por lado, asiento, factura y mes; 2) si no, por factura e importe; 3) si no está
   en ningún sitio y el mes del libro está cargado, se añade como está en ContaGestión. */
function corrLibro(e){
 const C=e.corrCG,G=C&&C.grupos;if(!C||!(e.libro||[]).length)return 0;
 const lado=r=>r.libro==='R'?'R':'S',cent=L=>Math.round(L.reduce((s,r)=>s+num(r.base),0)*100);
 const porClave=new Map(),porFac=new Map(),meses=new Set();
 for(const r of e.libro){const l=lado(r);meses.add(l+'|'+mes(r.fecha));if(!corrEnAlcance(r))continue;const k=corrClave(l,r),q=l+'|'+itKf(r.factura);(porClave.get(k)||porClave.set(k,[]).get(k)).push(r);(porFac.get(q)||porFac.set(q,[]).get(q)).push(r)}
 const fuera=new Set(),nuevas=[],info={porAsiento:0,porFactura:0,anadidas:0,sinMes:0,apartadas:0};
 const poner=(base,g,l)=>g.lineas.forEach(x=>nuevas.push({...base,codigo:x.codigo,base:num(x.base),cuota:num(x.cuota),libro:l,orig:l,origM:1,mov:false,corr:1}));
 const sinPareja=[];
 for(const g of G||[]){const l=g.k.charAt(0),a=porClave.get(g.k);
  if(a){if(corrFirma(a)!==corrFirma(g.lineas)){a.forEach(r=>fuera.add(r));poner(a[0],g,l);info.porAsiento++}a.forEach(r=>r.corrVisto=1)}else sinPareja.push(g)}
 for(const g of sinPareja){const l=g.k.charAt(0),[,as,fac,ym]=g.k.split('|'),c=(porFac.get(l+'|'+fac)||[]).filter(r=>!r.corrVisto&&!fuera.has(r));
  if(c.length&&Math.abs(cent(c)-cent(g.lineas))<=1){if(corrFirma(c)!==corrFirma(g.lineas)){c.forEach(r=>fuera.add(r));poner(c[0],g,l);info.porFactura++}continue}
  if(c.length||!g.fecha)continue;
  if(g.lineas.some(x=>e.libro.some(r=>r.codigo===x.codigo&&itKf(r.factura)===fac&&corrAs(r.asiento)===as&&Math.round(num(r.base)*100)===Math.round(num(x.base)*100))))continue;
  if(!meses.has(l+'|'+ym)){info.sinMes++;continue}
  poner({fecha:g.fecha,ffac:g.fecha,factura:g.factura,asiento:g.asiento,tercero:g.tercero||'',nif:g.nif||'',src:l},g,l);info.anadidas++}
 for(const r of e.libro)delete r.corrVisto;
 /* apuntes que ContaGestión no tiene y descuadran un modelo: se apartan, no se borran */
 for(const x of C.fuera||[]){for(const r of e.libro){if(fuera.has(r)||r.codigo!==x.codigo||corrClave(lado(r),r)!==x.k||Math.round(num(r.cuota)*100)!==Math.round(num(x.cuota)*100))continue;
   fuera.add(r);info.apartadas++;const A=e.libroApartadas??=[];if(!A.some(y=>corrClave(lado(y),y)===x.k&&y.codigo===x.codigo))A.push({...r})}}
 const n=info.porAsiento+info.porFactura+info.anadidas+info.apartadas;
 if(n){e.libro=e.libro.filter(r=>!fuera.has(r)).concat(nuevas);C.info=info}
 return n}
/* Autorrepercutido intracomunitario cuya compra (mismo asiento, factura y base) está como exportación sin cuota: no es una adquisición
   intracomunitaria y descuadra el 303. Se aparta a e.libroApartadas (no se borra). */
function corrEspejo(e){
 const L=e.libro||[],k=r=>r.asiento+'|'+r.factura,S=new Map();
 for(const r of L)if(/^S\./.test(r.codigo))(S.get(k(r))||S.set(k(r),[]).get(k(r))).push(r);
 const fuera=new Set(L.filter(r=>{if(!/^R\.UE\.(NR|RD|SR)/.test(r.codigo)||!num(r.cuota)||r.origM)return false;
  const m=(S.get(k(r))||[]).filter(x=>Math.abs(Math.abs(num(x.base))-Math.abs(num(r.base)))<.015);return m.length>0&&m.every(x=>/^S\.EX\./.test(x.codigo)&&!num(x.cuota))}));
 if(!fuera.size)return 0;
 (e.libroApartadas??=[]).push(...[...fuera].map(r=>({...r})));e.libro=L.filter(r=>!fuera.has(r));
 save(); /* guardado completo: las apartadas van en la ficha de la empresa, no en el bloque del libro */
 return fuera.size}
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
 e.corrCG={grupos:d.grupos||[],sii:d.sii||{},intraMes:d.intraMes||[],fuera:d.fuera||[],fecha:d.fecha||''};
 const li=corrLibro(e),si=corrSii(e),it=corrIntra(e),i=e.corrCG.info||{};
 ajustarLibros(e);save();
 return'Correcciones de ContaGestión aplicadas:\n· apuntes del libro cambiados: '+li+' (por asiento '+(i.porAsiento||0)+', por factura '+(i.porFactura||0)+', añadidos '+(i.anadidas||0)+', apartados '+(i.apartadas||0)+')'+(i.sinMes?'\n· sin poner porque ese mes no está cargado: '+i.sinMes:'')+'\n· líneas de Intrastat puestas: '+it+'\n· facturas quitadas del SII: '+si}
const corrTxt=()=>{const e=typeof E==='function'&&E(),i=e&&e.corrCG&&e.corrCG.info;return i?' <span class="mut">Última vez: por asiento '+i.porAsiento+' · por factura '+i.porFactura+' · añadidos '+i.anadidas+' · apartados '+i.apartadas+(i.sinMes?' · mes sin cargar '+i.sinMes:'')+'</span>':''};
const corrBoton=()=>'<div style="margin:6px 0"><label style="display:inline-block;cursor:pointer;padding:3px 14px;border-radius:999px;border:1.5px solid #1a73e8;background:#e8f0fe;color:#1a73e8;font-weight:600">Traer correcciones de ContaGestión<input type="file" id="corrFile" accept=".json" hidden></label>'+corrTxt()+'</div>';
if(typeof document!=='undefined')document.addEventListener('change',ev=>{const t=ev.target;if(t.id!=='corrFile'||!t.files||!t.files.length)return;const f=t.files[0];t.value='';
 f.text().then(x=>{const m=corrImportar(E(),JSON.parse(x));alert(m);render()}).catch(x=>alert('No se pudieron traer las correcciones: '+x.message))});
