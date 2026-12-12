/* ===== Intrastat y A22 (copiados de ContaGestión): líneas de Dynamics, avisos, fichero .txt de la AEAT, 349 frente a Intrastat y solicitudes de devolución A22 ===== */
const IT_COLS=['Fecha','Dirección','País/región','Provincia de origen o destino','Código de transacción','Transporte','Código Intrastat de la mercancía','Peso','Importe de la factura','Importe estadístico','NIF','Código de artículo','Categoría','Factura'];
const IT_ISO3={AUT:'AT',BEL:'BE',BGR:'BG',CYP:'CY',CZE:'CZ',DEU:'DE',DNK:'DK',EST:'EE',ESP:'ES',FIN:'FI',FRA:'FR',GRC:'GR',HRV:'HR',HUN:'HU',IRL:'IE',ITA:'IT',LTU:'LT',LUX:'LU',LVA:'LV',MLT:'MT',NLD:'NL',POL:'PL',PRT:'PT',ROU:'RO',SWE:'SE',SVN:'SI',SVK:'SK',XI:'XI'};
const IT_CFG0={tol:1,incoterm:'DDP',regimen:'1',ncDef:'31052090',txtServ:'SERVICIOS',nifIntro:'Sí'};
const IT_AIB=CodigoImp.lista('aib');
const IT_MES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
const itNm=s=>String(s==null?'':s).charAt(0)+String(s==null?'':s).slice(1).toLowerCase();
const itD=v=>{if(v==null||v==='')return null;if(v instanceof Date)return{y:v.getFullYear(),m:v.getMonth()+1,d:v.getDate()};
 if(typeof v==='number'&&v>20000&&v<80000){const t=new Date(Math.round((v-25569)*864e5));return{y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate()}}
 const s=String(v).trim();let m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);if(m)return{y:+m[3],m:+m[2],d:+m[1]};m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?{y:+m[1],m:+m[2],d:+m[3]}:null};
const itFmt=f=>f?String(f.d).padStart(2,'0')+'/'+String(f.m).padStart(2,'0')+'/'+f.y:'';
const itTx=x=>String(x==null?'':x).trim().replace(/\s+/g,'').toUpperCase();
const itNif=x=>String(x==null?'':x).toUpperCase().replace(/[\s.-]/g,'');
const itKf=x=>String(x==null?'':x).toUpperCase().replace(/\s+/g,'');
const itNum=x=>{if(x===null||x===undefined||x==='')return null;if(typeof x==='number')return x;const n=num(String(x));return Number.isNaN(n)?null:n};
const itG=v=>Math.abs(v)<.005?'-':fmt(v);
const itBadge=(ok,t)=>'<span style="display:inline-block;padding:1px 9px;border-radius:999px;border:1.5px solid '+(ok?'#188038':'#d93025')+';background:'+(ok?'#e4f5ec':'#fdecea')+';color:'+(ok?'#188038':'#d93025')+';font-weight:600;white-space:nowrap">'+esc(t)+'</span>';
const itEmp=e=>String((e.cfg&&e.cfg.siglas)||e.nombre||'').replace(/[^A-Za-z0-9]+/g,'');
function itDatos(e){const d=e.intra??={};d.rows??=[];d.serv??=[];d.cfg={...IT_CFG0,...(d.cfg||{})};d.exp={per:String(new Date().getMonth()+1).padStart(2,'0'),flujo:'ambos',...(d.exp||{})};return d}
const itRep=e=>(e.libro||[]).filter(l=>l.libro==='R'),itSop=e=>(e.libro||[]).filter(l=>l.libro==='S');
/* columnas calculadas (las grises) */
function itCalc(D,rep,sop){const C=D.cfg,ent=rep.filter(l=>l.codigo==='R.UE'),adq=sop.filter(l=>IT_AIB.includes(l.codigo));
 const nR=new Set(ent.map(l=>itNif(l.nif))),nS=new Set(adq.map(l=>itNif(l.nif))),fR=new Set(ent.map(l=>itKf(l.factura)).filter(Boolean)),fS=new Set(adq.map(l=>itKf(l.factura)).filter(Boolean));
 return D.rows.map(r=>{const f=itD(r[0]),o={r,f};o.anio=f?f.y:'';o.mes=f?f.m:'';
  const dir=String(r[1]==null?'':r[1]).trim().toLowerCase();o.flujo=/^distribuci|^expedici|^salida/.test(dir)?'Expedición':/^llegada|^introducci|^entrada/.test(dir)?'Introducción':'';
  const p=String(r[2]==null?'':r[2]).trim().toUpperCase();o.em=p===''?'':p.length===2?p:(IT_ISO3[p]||'');
  o.servicio=!f?'':(C.txtServ&&String(r[12]||'').toUpperCase().includes(String(C.txtServ).toUpperCase())?'Sí':'No');
  o.nc=!f?'':(String(r[6]==null?'':r[6]).trim()||C.ncDef);
  const x=itNif(r[10]),pref=o.em==='GR'?'EL':o.em,iso=IT_ISO3[x.slice(0,3)]||'';
  o.nifExp=x===''?'':(iso&&Number.isNaN(+x.charAt(2)))?(iso==='GR'?'EL':iso)+x.slice(3):(/^\d+$/.test(x)?pref+x:x);
  o.incluir=(!f||o.servicio==='Sí')?0:1;o.valor=o.incluir===1?(itNum(r[8])||0):0;
  o.flujoF=(itNum(r[8])||0)<0?(o.flujo==='Introducción'?'Expedición':o.flujo==='Expedición'?'Introducción':o.flujo):o.flujo;
  const av=[];
  if(f){if(o.servicio==='Sí')av.push('• Servicio: excluido del fichero');else{
   if(o.em==='')av.push('✖ País no reconocido');if(String(r[3]==null?'':r[3]).trim()==='')av.push('✖ Sin provincia');if(!(Math.abs(itNum(r[7])||0)>0))av.push('✖ Peso 0');
   if(o.flujoF==='Expedición'&&(o.nifExp.length<4||o.nifExp.length>14||o.nifExp.slice(0,2)!==(o.em==='GR'?'EL':o.em)))av.push('✖ NIF IVA no válido');
   if(String(r[6]==null?'':r[6]).trim()==='')av.push('• NC por defecto');
   if(o.flujoF==='Introducción'&&String(r[4]==null?'':r[4]).trim()==='12')av.push('• Naturaleza 12 en llegada: revisar')}}
  o.avisos=av.join(' | ');
  const fk=itKf(r[13]);
  o.flujoConc=o.incluir!==1?'':fk?((o.flujo==='Introducción'&&fR.has(fk)&&!fS.has(fk))?'Expedición':(o.flujo==='Expedición'&&fS.has(fk)&&!fR.has(fk))?'Introducción':o.flujo)
   :(o.flujo==='Introducción'&&nR.has(o.nifExp)&&!nS.has(o.nifExp))?'Expedición':(o.flujo==='Expedición'&&!nR.has(o.nifExp)&&nS.has(o.nifExp))?'Introducción':o.flujo;
  o.impConc=o.flujoConc===''?0:(o.flujoConc===o.flujo?1:-1)*o.valor;return o})}
/* una línea del fichero AEAT: EM;Provincia;Incoterm;Naturaleza;Transporte;Puerto;NC;País origen;Régimen;Masa;Unid.supl.;Valor facturado;Valor estadístico;NIF IVA */
function itLinea(o,C){const inv=o.flujoF!==o.flujo,nf=(x,d)=>{let n=itNum(x);if(n!==null&&inv)n=Math.abs(n);return n===null?'':n.toFixed(d).replace('.',',')};
 const pr=String(o.r[3]==null?'':o.r[3]).trim(),prov=pr===''?'':(/^\d+$/.test(pr)?pr.padStart(2,'0'):itTx(pr)),cn=String(o.r[4]==null?'':o.r[4]).trim(),nat=/^\d+$/.test(cn)?cn.padStart(2,'0'):itTx(cn),nif=(o.flujoF==='Introducción'&&C.nifIntro!=='Sí')?'':o.nifExp;
 return[o.em,prov,itTx(C.incoterm),nat,itTx(o.r[5]),'',itTx(o.nc),o.em,itTx(C.regimen),nf(o.r[7],3),'',nf(o.r[8],2),nf(o.r[9],2),nif].join(';')+';'}
/* Excel de Business Central: «Envío» = expedición, «Albarán» = llegada; la provincia sale del CIF de la empresa */
function itDeBC(filas,e){const cn=v=>{if(v==null||v==='')return null;if(typeof v==='number')return v;const n=parseFloat(String(v).trim().replace(/\./g,'').replace(',','.'));return Number.isNaN(n)?null:n},nz=x=>nomNorm(x);
 const hi=filas.findIndex(r=>r&&r.some(x=>nz(x)==='cod arancelario')&&r.some(x=>nz(x)==='tipo')&&r.some(x=>nz(x)==='valor estadistico'));let c,ini;
 if(hi>=0){const H=filas[hi].map(nz),ix=n=>H.indexOf(nz(n));c={tipo:ix('Tipo'),fecha:ix('Fecha'),doc:ix('N.º documento'),prod:ix('N.º producto'),nc:ix('Cód. arancelario'),pais:ix('Código país/región'),nif:ix('CIF/NIF'),nat:ix('Naturaleza de la transacción'),mt:ix('Modo transporte'),peso:ix('Peso neto'),imp:ix('Importe'),est:ix('Valor estadístico')};ini=hi+1}
 else{const j=filas.findIndex(r=>r&&/^(albaran|envio|recepcion)/.test(nz(r[0]))&&itD(r[1])&&/^\d{8}$/.test(String(r[5]==null?'':r[5]).trim()));if(j<0)return null;c={tipo:0,fecha:1,doc:2,prod:3,nc:5,pais:7,nif:8,nat:10,mt:11,peso:14,imp:16,est:17};ini=j}
 const cif=String((e.cfg&&e.cfg.nif)||'').toUpperCase().replace(/[^A-Z0-9]/g,''),prov=/^[A-Z]\d{2}/.test(cif)?cif.slice(1,3):'',g=(r,k)=>c[k]>=0?r[c[k]]:null;
 return filas.slice(ini).filter(r=>r&&r.some(v=>v!==null&&v!=='')&&itD(g(r,'fecha'))).map(r=>{let nif=String(g(r,'nif')==null?'':g(r,'nif')).trim().toUpperCase().replace(/[\s.-]/g,'');if(/^[A-Z]{2}/.test(nif)&&nif.slice(0,2)===nif.slice(2,4))nif=nif.slice(2);
  return[g(r,'fecha'),/^env/.test(nz(g(r,'tipo')))?'Expedición':'Llegada',String(g(r,'pais')==null?'':g(r,'pais')).trim(),prov,g(r,'nat'),g(r,'mt'),String(g(r,'nc')==null?'':g(r,'nc')).trim(),cn(g(r,'peso')),cn(g(r,'imp')),cn(g(r,'est')),nif,g(r,'prod'),'',g(r,'doc')]})}
/* líneas nuevas que aún no están: se compara por contenido y por número de veces (dos líneas iguales del mismo archivo se conservan) */
function itSinRepetir(rows,nuevas){const firma=r=>JSON.stringify(IT_COLS.map((_,j)=>{if(j===0){const f=itD(r[0]);return f?itFmt(f):String(r[0]==null?'':r[0]).trim()}
  if(j>=7&&j<=9){const n=itNum(r[j]);return n===null?'':n.toFixed(3)}const t=String(r[j]==null?'':r[j]).trim().replace(/\s+/g,' ').toUpperCase();return/^\d+$/.test(t)&&j>=3&&j<=5?String(+t):t}));
 const tengo=new Map();rows.forEach(r=>{const k=firma(r);tengo.set(k,(tengo.get(k)||0)+1)});const vistas=new Map();
 return nuevas.filter(r=>{const k=firma(r),n=(vistas.get(k)||0)+1;vistas.set(k,n);return n>(tengo.get(k)||0)})}
function itAnadir(e,filas){const bc=itDeBC(filas,e);if(bc)filas=bc;const D=itDatos(e),nuevas=[];
 filas.forEach(r=>{if(!r||!r.some(v=>v!==null&&v!==''))return;if(String(r[0]==null?'':r[0]).trim().toLowerCase()==='fecha')return;const f=itD(r[0]);if(!f)return;
  const fila=IT_COLS.map((_,j)=>{const v=r[j];return v instanceof Date?itFmt(itD(v)):(v===undefined?null:v)});fila[0]=itFmt(f);nuevas.push(fila)});
 const add=itSinRepetir(D.rows,nuevas);if(add.length)D.rows.push(...add);save();return{nuevas:add.length,rep:nuevas.length-add.length}}
/* lee un Excel (la hoja con cabecera «Fecha», o la primera) y un CSV o texto pegado */
function itFilasTexto(txt){const L=String(txt).split(/\r?\n/).filter(x=>x.trim()),d=L.some(x=>x.includes('\t'))?'\t':(L[0]||'').split(';').length>=(L[0]||'').split(',').length?';':',';return L.map(x=>x.split(d).map(v=>v.trim().replace(/^"|"$/g,'')))}
function itCols(filas){const hd=filas.find(r=>r&&String(r[0]==null?'':r[0]).trim().toLowerCase()==='fecha');if(!hd)return filas;
 const pos=IT_COLS.map(c=>hd.findIndex(x=>nomNorm(x)===nomNorm(c)));if(pos.filter(i=>i>=0).length<12)return filas;return filas.map(r=>r?pos.map(i=>i>=0?r[i]:undefined):r)}
async function itCargar(files){const e=E();if(!e)throw new Error('elige una empresa');let nu=0,rp=0;
 await Progreso.con('Cargando Intrastat',async p=>{let k=0;for(const f of files){await p(100*k++/files.length,f.name);let filas;
  if(/\.csv$|\.txt$/i.test(f.name))filas=itFilasTexto(await f.text());else{const b=await Progreso.leer(f,p,0,40),sh=await readXlsx(b,true);filas=(sh.find(h=>h.some(r=>r&&String(r[0]==null?'':r[0]).trim().toLowerCase()==='fecha'))||sh[0]||[])}
  const r=itAnadir(e,itCols(filas));nu+=r.nuevas;rp+=r.rep}await p(100,'Guardando…')});
 return nu+' línea(s) Intrastat añadidas'+(rp?' · ya cargadas, no se repiten: '+rp:'')}
const itAviso=p=>p.then(m=>{alert(m);render()}).catch(x=>alert('No se pudo leer el fichero: '+x.message));
function itBajar(nombre,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
/* ---------- pestaña Intrastat ---------- */
let itFich=[];
function itFiltrar(){const q=k=>String((ui.itF||{})[k]||'').trim().toUpperCase(),imp=q('imp').replace(/\s/g,''),ni=x=>x.replace(/\./g,'').replace(',','.');let n=0,t=0;
 document.querySelectorAll('tr[data-fnif]').forEach(tr=>{t++;const ok=(!q('fac')||(tr.dataset.ffac||'').includes(q('fac')))&&(!q('nif')||tr.dataset.fnif.includes(q('nif')))&&(!q('pais')||tr.dataset.fpais.includes(q('pais')))&&(!q('flujo')||tr.dataset.fflujo.includes(q('flujo')))
  &&(!imp||tr.dataset.fimp.split(/\s+/).some(v=>v&&(ni(v)===ni(imp)||v.startsWith(imp)||ni(v).startsWith(ni(imp)))));tr.style.display=ok?'':'none';if(ok)n++});
 const x=document.querySelector('.it-nfil');if(x)x.textContent=Object.values(ui.itF||{}).some(v=>String(v||'').trim())?n+' de '+t+' líneas':''}
function vIntra(e){const D=itDatos(e),C=D.cfg,y=presYear(e),O=itCalc(D,itRep(e),itSop(e));
 const cfgIn=(k,t,w)=>'<label style="display:inline-flex;gap:6px;align-items:center;margin:2px 14px 2px 0">'+t+' <input data-itcfg="'+k+'" value="'+esc(C[k])+'" size="'+(w||8)+'" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px;font:inherit"></label>';
 const cfg='<div style="padding:6px 0">'+cfgIn('tol','Tolerancia (€):',5)+cfgIn('incoterm','Incoterm:',5)+cfgIn('regimen','Régimen estadístico:',3)+cfgIn('ncDef','NC por defecto:',10)+cfgIn('txtServ','Texto en Categoría de servicios:',12)
  +'<label>Exportar NIF en introducciones <select data-itcfg="nifIntro">'+['Sí','No'].map(v=>'<option'+(C.nifIntro===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div>';
 const idx0=O.map((o,i)=>[o,i]).filter(([o])=>o.anio===y||o.anio===''),mSel=ui.itMes||0,idx=mSel?idx0.filter(([o])=>o.mes===mSel):idx0,nM=m=>idx0.filter(([o])=>o.mes===m).length;
 const sub='<div style="margin:6px 0;display:flex;gap:6px;flex-wrap:wrap"><button data-it="mes" data-m="0"'+(mSel?'':' style="font-weight:700"')+'>Todos ('+idx0.length+')</button>'+IT_MES.map((t,i)=>nM(i+1)?'<button data-it="mes" data-m="'+(i+1)+'"'+(mSel===i+1?' style="font-weight:700"':'')+'>'+itNm(t).slice(0,3)+' ('+nM(i+1)+')</button>':'').join('')+'</div>';
 const F=ui.itF||{},fil='<div style="margin:6px 0">Buscar: '+[['fac','Nº factura'],['nif','CIF / NIF'],['pais','País'],['flujo','Flujo'],['imp','Importe']].map(([k,t])=>'<label style="margin-right:8px">'+t+' <input data-itfil="'+k+'" value="'+esc(F[k]||'')+'" size="11" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px;font:inherit"></label>').join('')+'<span class="it-nfil mut"></span></div>';
 const cel=(v,i,j)=>{const t=v instanceof Date?itFmt(itD(v)):(v==null?'':String(v));return'<td><input data-itcel="'+i+'|'+j+'" value="'+esc(t)+'" size="'+Math.max(4,Math.min(26,t.length+1))+'" style="border:1px solid #cfd8e3;border-radius:6px;padding:1px 4px;font:inherit"></td>'};
 const cab=['']; IT_COLS.forEach(c=>cab.push(c));['Año','Mes','Flujo','Estado miembro','Servicio','NC exportar','NIF exportar','Incluir','Importe','Avisos','Flujo conciliación','Importe conciliación'].forEach(c=>cab.push(c));
 const cuerpo=idx.map(([o,i])=>'<tr data-ffac="'+esc(String(o.r[13]||'')).toUpperCase()+'" data-fnif="'+esc((o.r[10]||'')+' '+(o.nifExp||'')).toUpperCase()+'" data-fpais="'+esc((o.r[2]||'')+' '+(o.em||'')).toUpperCase()+'" data-fflujo="'+esc(o.flujo+' '+o.flujoConc).toUpperCase()+'" data-fimp="'+esc([o.r[8],o.r[9],o.valor,o.impConc].map(v=>(v==null?'':v)+' '+(typeof v==='number'?fmt(v):'')).join(' '))+'">'
  +'<td><button data-it="del" data-i="'+i+'" title="Quitar la línea">✕</button></td>'+IT_COLS.map((_,j)=>cel(o.r[j],i,j)).join('')
  +'<td>'+o.anio+'</td><td>'+o.mes+'</td><td'+(o.flujoF!==o.flujo?' title="Valor negativo: en el fichero va en el flujo contrario"':'')+'>'+o.flujoF+(o.flujoF!==o.flujo?' ↔':'')+'</td><td>'+o.em+'</td><td>'+o.servicio+'</td><td>'+esc(o.nc)+'</td><td>'+esc(o.nifExp)+'</td><td>'+o.incluir+'</td><td>'+itG(o.valor)+'</td>'
  +'<td'+(/✖/.test(o.avisos)?' style="color:#d93025;font-weight:600"':'')+'>'+esc(o.avisos)+'</td><td>'+o.flujoConc+'</td><td>'+itG(o.impConc)+'</td></tr>').join('');
 const lineas=D.rows.length?sub+fil+'<div style="max-height:520px;overflow:auto">'+tablaRes(cab,cuerpo)+'</div><div class="mut" style="margin:6px 0">'+idx.length+' línea(s) '+(mSel?'de '+IT_MES[mSel-1].toLowerCase()+' ':'')+'de '+y+(D.rows.length>idx0.length?' · '+(D.rows.length-idx0.length)+' de otros ejercicios guardadas':'')+'. Las celdas con borde se pueden corregir; el resto se calcula solo.</div>':'<div class="mut">Sin datos: suelta la descarga de Dynamics o pégala abajo.</div>';
 const E2=D.exp,meses=/^\dT$/.test(E2.per)?[1,2,3].map(k=>(+E2.per[0]-1)*3+k):[+E2.per],flujos=E2.flujo==='ambos'?['Expedición','Introducción']:[E2.flujo];itFich=[];
 meses.forEach(m=>flujos.forEach(fl=>{const sel=O.filter(o=>o.anio===y&&o.mes===m&&o.flujoF===fl&&o.incluir===1),ex=O.filter(o=>o.anio===y&&o.mes===m&&o.flujoF===fl&&o.incluir===0).length,er=sel.filter(o=>/✖/.test(o.avisos)).length;
  itFich.push({fl,m,nombre:'INTRASTAT_'+(fl==='Expedición'?'E':'I')+'_'+y+'_'+String(m).padStart(2,'0')+'.txt',estado:(sel.length===0?'Sin líneas en este mes':sel.length>1000?'⚠ Más de 1000 líneas: dividir en varias declaraciones':er?'⚠ '+er+' línea(s) con errores (✖ en la columna Avisos)':'✓ Listo para exportar')+(ex?' · '+ex+' servicio(s) excluido(s)':''),txt:sel.map(o=>itLinea(o,C)).join('\r\n'),n:sel.length})}));
 const exp='<div style="margin:6px 0"><label>Periodo <select data-itexp="per">'+Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(v=>'<option value="'+v+'"'+(E2.per===v?' selected':'')+'>'+v+' - '+itNm(IT_MES[+v-1])+'</option>').join('')+['1T','2T','3T','4T'].map(v=>'<option value="'+v+'"'+(E2.per===v?' selected':'')+'>'+v+' (3 ficheros por flujo)</option>').join('')+'</select></label> '
  +'<label>Flujo <select data-itexp="flujo">'+[['ambos','Expedición + Introducción (ficheros separados)'],['Expedición','Expedición'],['Introducción','Introducción']].map(([v,t])=>'<option value="'+v+'"'+(E2.flujo===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div>'
  +itFich.map((f,k)=>'<div style="margin:8px 0"><b>Declaración '+(f.fl==='Expedición'?'EXPEDICIÓN (E)':'INTRODUCCIÓN (I)')+' - '+IT_MES[f.m-1]+' '+y+'</b> · '+f.n+' línea(s) · <span'+(/✖|⚠/.test(f.estado)?' style="color:#d93025;font-weight:600"':'')+'>'+esc(f.estado)+'</span><div style="margin:6px 0"><button data-it="desc" data-k="'+k+'"'+(f.n?'':' disabled')+'>⬇ Descargar '+esc(f.nombre)+'</button> <button data-it="copia" data-k="'+k+'"'+(f.n?'':' disabled')+'>Copiar</button></div>'
   +(f.n?'<pre style="max-height:160px;overflow:auto;background:#f7f9fc;border:1.5px solid #cfd8e3;border-radius:10px;padding:6px;font-size:10px">'+esc(f.txt)+'</pre>':'')+'</div>').join('')
  +'<div class="mut">Formato de línea: EM;Provincia;Incoterm;Naturaleza;Transporte;Puerto;NC;País origen;Régimen;Masa kg;Unid. supl.;Valor facturado;Valor estadístico;NIF IVA. Guarda el .txt en una carpeta llamada AEAT y en la Sede (Intrastat → Presentación por fichero) indica flujo, mes y año.</div>';
 setTimeout(itFiltrar,0);
 return ngTop(e,'INTRASTAT','Líneas de Dynamics y fichero AEAT')
  +ngNota('Distribuciones = Expedición, Llegadas = Introducción. País ISO3 → ISO2. Los servicios (Categoría con «'+esc(C.txtServ)+'») se excluyen del fichero; un producto sin código NC toma el NC por defecto. ✖ = error que hay que corregir antes de presentar; • = informativo. La comparación con el 349 está en Conciliaciones fiscales → «349».')
  +ngCaja('Ajustes',cfg)
  +ngCaja('Descarga de Dynamics (13 columnas + nº de factura)','<label class="nomdrop" id="itDrop" for="itFile"><b>Suelta aquí el Excel o CSV de Dynamics</b><span>o pulsa para elegirlo · se añade a lo que hay y las líneas ya cargadas no se repiten · vale también el Excel de Business Central</span><input type="file" id="itFile" accept=".xlsx,.csv,.txt" multiple></label>'
   +'<div style="margin:8px 0"><textarea id="itPega" rows="3" style="width:100%;font-size:10px;border:1.5px solid #cfd8e3;border-radius:10px;padding:6px" placeholder="…o pega aquí las filas copiadas de Excel ('+esc(IT_COLS.join(', '))+')"></textarea><button data-it="pega">Añadir lo pegado</button> <button data-it="add">＋ Añadir línea a mano</button> <button data-it="vaciar">Vaciar las líneas de '+y+'</button>'+(mSel?' <button data-it="vaciarmes">Vaciar las de '+IT_MES[mSel-1].toLowerCase()+'</button>':'')+'</div>'+lineas)
  +ngCaja('Exportación Intrastat (formato AEAT .txt)',exp)+'</div>'}
/* Resultado de la conciliación 349 frente a Intrastat para un periodo (mes o trimestre), para la pantalla de Inicio: mismas cuentas que «Resumen mensual» de la pestaña. Intrastat > 349 = descuadre. */
function it349Datos(e,y,p){try{const D=itDatos(e),C=D.cfg,rep=itRep(e),sop=itSop(e),O=itCalc(D,rep,sop),tol=+C.tol||0,r=ngR;
 const ms=/^\d{4}-\d{2}$/.test(p)?[+p.slice(5)]:/^\d{4}-T\d$/.test(p)?[1,2,3].map(i=>(+p.slice(6)-1)*3+i):[];if(!ms.length)return null;
 const mesDe=l=>{const f=itD(l.fecha);return f&&f.y===y?f.m:0},bienE=l=>l.codigo==='R.UE',bienA=l=>IT_AIB.includes(l.codigo),en=m=>ms.includes(m);
 const SV=D.serv.map(fac=>{const ls=rep.filter(l=>String(l.factura||'').trim()===String(fac||'').trim()),l0=ls[0];return{fecha:l0?itD(l0.fecha):null,base:r(ls.filter(bienE).reduce((s,l)=>s+(+l.base||0),0))}});
 const iE=r(O.filter(o=>o.anio===y&&en(o.mes)&&o.flujoConc==='Expedición').reduce((s,o)=>s+o.impConc,0)),
  mE=r(rep.filter(l=>en(mesDe(l))&&bienE(l)).reduce((s,l)=>s+(+l.base||0),0)-SV.filter(s=>s.fecha&&s.fecha.y===y&&en(s.fecha.m)).reduce((s,x)=>s+x.base,0)-O.filter(o=>o.anio===y&&en(o.mes)&&o.flujo==='Expedición'&&o.servicio==='Sí').reduce((s,o)=>s+(itNum(o.r[8])||0),0)),
  iI=r(O.filter(o=>o.anio===y&&en(o.mes)&&o.flujoConc==='Introducción').reduce((s,o)=>s+o.impConc,0)),mI=r(sop.filter(l=>en(mesDe(l))&&bienA(l)).reduce((s,l)=>s+(+l.base||0),0));
 return{hay:[iE,mE,iI,mI].some(v=>Math.abs(v)>=.005),dE:r(iE-mE),dI:r(iI-mI),tol}}catch(x){return null}}
/* ---------- pestaña 349 frente a Intrastat ---------- */
function vIntraConc(e){const D=itDatos(e),C=D.cfg,y=presYear(e),rep=itRep(e),sop=itSop(e),O=itCalc(D,rep,sop),tol=+C.tol||0,r=ngR;
 const mesDe=l=>{const f=itD(l.fecha);return f&&f.y===y?f.m:0},bienE=l=>l.codigo==='R.UE',bienA=l=>IT_AIB.includes(l.codigo);
 const SV=D.serv.map(fac=>{const ls=rep.filter(l=>String(l.factura||'').trim()===String(fac||'').trim()),l0=ls[0],nif=l0?String(l0.nif||''):'';return{fac,fecha:l0?itD(l0.fecha):null,nif,nombre:l0?(l0.tercero||''):'',pais:nif?nif.slice(0,2).toUpperCase().replace('EL','GR'):'',base:r(ls.filter(bienE).reduce((s,l)=>s+(+l.base||0),0)),ok:!!l0}}),servF=new Set(SV.map(x=>itKf(x.fac)));
 const est=(a,b,d)=>Math.abs(a)<.005&&Math.abs(b)<.005?'<span class="mut">Sin operaciones</span>':itBadge(Math.abs(d)<=tol,Math.abs(d)<=tol?'Cuadra':'Revisar');
 const tot=[0,0,0,0,0,0];let nMayor=0;
 const filasRes=Array.from({length:12},(_,i)=>{const m=i+1,iE=r(O.filter(o=>o.anio===y&&o.mes===m&&o.flujoConc==='Expedición').reduce((s,o)=>s+o.impConc,0));
  const mE=r(rep.filter(l=>mesDe(l)===m&&bienE(l)).reduce((s,l)=>s+(+l.base||0),0)-SV.filter(s=>s.fecha&&s.fecha.y===y&&s.fecha.m===m).reduce((s,x)=>s+x.base,0)-O.filter(o=>o.anio===y&&o.mes===m&&o.flujo==='Expedición'&&o.servicio==='Sí').reduce((s,o)=>s+(itNum(o.r[8])||0),0));
  const iI=r(O.filter(o=>o.anio===y&&o.mes===m&&o.flujoConc==='Introducción').reduce((s,o)=>s+o.impConc,0)),mI=r(sop.filter(l=>mesDe(l)===m&&bienA(l)).reduce((s,l)=>s+(+l.base||0),0)),dE=r(iE-mE),dI=r(iI-mI);
  [iE,mE,dE,iI,mI,dI].forEach((v,k)=>{tot[k]=r(tot[k]+v)});const xE=dE>tol,xI=dI>tol;if(xE)nMayor++;if(xI)nMayor++;
  const may=itBadge(false,'Intrastat > 349');
  return'<tr><td>'+itNm(IT_MES[i])+'</td><td>'+itG(iE)+'</td><td>'+itG(mE)+'</td><td'+(Math.abs(dE)>tol?' style="color:#d93025;font-weight:600"':'')+'>'+itG(dE)+'</td><td>'+est(iE,mE,dE)+(xE?' '+may:'')+'</td><td>'+itG(iI)+'</td><td>'+itG(mI)+'</td><td'+(Math.abs(dI)>tol?' style="color:#d93025;font-weight:600"':'')+'>'+itG(dI)+'</td><td>'+est(iI,mI,dI)+(xI?' '+may:'')+'</td></tr>'});
 const resumen=tablaRes(['Periodo','Intrastat · expediciones','349 clave E (entregas de bienes)','Diferencia','Estado','Intrastat · introducciones','349 clave A (adquisiciones de bienes)','Diferencia','Estado'],
  filasRes.join('')+'<tr class="tt"><td>TOTAL '+y+'</td>'+[0,1,2].map(k=>'<td>'+fmt(tot[k])+'</td>').join('')+'<td></td>'+[3,4,5].map(k=>'<td>'+fmt(tot[k])+'</td>').join('')+'<td></td></tr>');
 const serv=tablaRes(['Factura','Fecha','NIF','Nombre','País','Base 349 (€)',''],SV.map((s,i)=>'<tr><td>'+esc(s.fac)+'</td><td>'+(s.ok?itFmt(s.fecha):itBadge(false,'No encontrada'))+'</td><td>'+esc(s.nif)+'</td><td>'+esc(s.nombre)+'</td><td>'+esc(s.pais)+'</td><td>'+itG(s.base)+'</td><td><button data-it="servdel" data-i="'+i+'">Quitar</button></td></tr>').join('')
  +'<tr><td><input data-itservadd="1" placeholder="Nº de factura" size="16" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px;font:inherit"></td><td colspan="6" class="mut">Escribe el nº de factura del libro de repercutido y pulsa Intro; el resto se rellena solo.</td></tr>');
 /* conciliación por nº de factura */
 const calcMes=m=>['Expedición','Introducción'].map(fl=>{const otro=fl==='Expedición'?'llegada (introducción)':'expedición',M=new Map(),g=k=>{if(!M.has(k))M.set(k,{fac:k,nif:'',nom:'',it:0,itn:0,nIt:0,m:0,mn:0,nM:0});return M.get(k)};
  O.filter(o=>o.anio===y&&o.mes===m&&o.flujoConc===fl).forEach(o=>{const x=g(itKf(o.r[13])||'(sin nº de factura)'),v=+o.impConc||0;if(v<0)x.itn=r(x.itn+v);else x.it=r(x.it+v);x.nIt++;if(!x.nif)x.nif=o.nifExp||String(o.r[10]||'')});
  const L=fl==='Expedición'?rep.filter(l=>mesDe(l)===m&&bienE(l)):sop.filter(l=>mesDe(l)===m&&bienA(l)),porF=new Map();L.forEach(l=>{const k=itKf(l.factura)||'(sin nº de factura)';(porF.get(k)||porF.set(k,[]).get(k)).push(l)});
  porF.forEach((ls,k)=>{const x=g(k),obj=r((x.it||0)+(x.itn||0));let usa=ls;
   if(ls.length>1&&ls.length<=14&&x.nIt){const t=r(ls.reduce((s,l)=>s+(+l.base||0),0));if(Math.abs(t-obj)>tol){let mj=null;
    for(let mk=1;mk<(1<<ls.length)-1;mk++){let sm=0;for(let i=0;i<ls.length;i++)if(mk&(1<<i))sm+=+ls[i].base||0;if(Math.abs(r(sm)-obj)<=tol){const n=ls.filter((_,i)=>mk&(1<<i)).length;if(!mj||n>mj.n)mj={m:mk,n}}}
    if(mj){usa=ls.filter((_,i)=>mj.m&(1<<i));x.servAp=r(ls.filter((_,i)=>!(mj.m&(1<<i))).reduce((s,l)=>s+(+l.base||0),0))}}}
   usa.forEach(l=>{const v=+l.base||0;if(v<0)x.mn=r(x.mn+v);else x.m=r(x.m+v);x.nM++;x.nif=x.nif||l.nif||'';x.nom=x.nom||l.tercero||''})});
  const F=[...M.values()].map(x=>{const d=r((x.it+x.itn)-(x.m+x.mn)),sv=servF.has(x.fac);
   const es=sv&&!x.nIt?['ok','Servicio (lista de servicios del 349)']:x.nIt&&x.nM?(Math.abs(d)<=tol?['ok',(x.itn?'Cuadra · la negativa ('+fmt(x.itn)+') está declarada en el Intrastat como '+otro:'Cuadra')+(x.servAp?' · se aparta '+fmt(x.servAp)+' de servicio (no es bien)':'')]:['ko',x.mn&&!x.itn?'Importe distinto · la negativa ('+fmt(x.mn)+') no está en el Intrastat como '+otro:'Importe distinto'])
    :x.nM?(!x.m&&x.mn<0?['ko','Abono sin declarar en el Intrastat (debería ir como '+otro+')']:['ko','Solo en el 349: ¿servicio declarado como bien?']):['ko','Solo en Intrastat: no está en el 349 como bien'];return Object.assign(x,{d,es})}).sort((a,b)=>(a.es[0]==='ok')-(b.es[0]==='ok')||a.fac.localeCompare(b.fac));
  return{fl,F,nKo:F.filter(x=>x.es[0]==='ko').length}});
 const MS=Array.from({length:12},(_,i)=>i+1).map(m=>({m,B:calcMes(m)})).filter(x=>x.B.some(b=>b.F.length));let concL='',concR='';
 if(!MS.length)concL=ngNota('Sin líneas Intrastat ni facturas del 349 en '+y+'.');
 else{let sel=ui.itConcMes||ui.itMes||0;if(!MS.some(x=>x.m===sel))sel=(MS.find(x=>x.B.some(b=>b.nKo))||MS[MS.length-1]).m;
  const tabs='<div style="margin:0 0 8px;display:flex;gap:6px;flex-wrap:wrap">'+MS.map(x=>{const k=x.B.reduce((s,b)=>s+b.nKo,0);return'<button data-it="concmes" data-m="'+x.m+'"'+(x.m===sel?' style="font-weight:700"':'')+'>'+itNm(IT_MES[x.m-1]).slice(0,3)+(k?' · '+k+' ✖':' ✓')+'</button>'}).join('')+'</div>';
  const B=MS.find(x=>x.m===sel).B,itE=r(O.filter(o=>o.anio===y&&o.mes===sel&&o.flujoConc==='Expedición').reduce((s,o)=>s+o.impConc,0)),itI=r(O.filter(o=>o.anio===y&&o.mes===sel&&o.flujoConc==='Introducción').reduce((s,o)=>s+o.impConc,0));
  const e349=r(rep.filter(l=>mesDe(l)===sel&&bienE(l)).reduce((s,l)=>s+(+l.base||0),0)),a349=r(sop.filter(l=>mesDe(l)===sel&&bienA(l)).reduce((s,l)=>s+(+l.base||0),0));
  const ok=v=>Math.abs(v)<=Math.max(tol,.01),fila=(a,b,c,d,acc)=>{const df=r(b-d),bien=ok(df);return'<tr><td>'+a+'</td><td>'+c+'</td><td>'+fmt(b)+'</td><td>'+itG(df)+'</td><td>'+(bien?itBadge(true,'Cuadra'):itBadge(false,acc))+'</td></tr>'};
  const filas=[fila('Entregas intracomunitarias',itE,'Intrastat expediciones',e349,'Ver las facturas en rojo de abajo'),fila('Adquisiciones intracomunitarias',itI,'Intrastat introducciones',a349,'Ver las facturas en rojo de abajo')];
  const MOT=[['solo349','Factura de bienes en el 349 sin Intrastat','Si es un servicio, codifícala en el libro como servicio (clave S / I); si es un bien, genera su línea Intrastat en Dynamics'],['negativa','Línea negativa que no está en el Intrastat','Si es un descuento o devolución de bienes, declárala en Dynamics como flujo contrario con el mismo nº de factura; si es un servicio, ponle el código de servicio'],['abono','Abono sin declarar en el Intrastat','Genera en Dynamics la llegada (abono de emitidas) o la expedición (abono de recibidas) con el mismo nº de factura'],['soloIt','Línea Intrastat sin factura de bienes en el 349','Revisa el nº de factura de la línea Intrastat o el código del libro (R.UE / S.UE)'],['importe','Importe distinto','Revisa el importe de la línea Intrastat frente al de la factura']];
  const G={};B.forEach(({fl,F})=>F.filter(x=>x.es[0]==='ko').forEach(x=>{const t=x.es[1],k=/^Solo en el 349/.test(t)?'solo349':/no está en el Intrastat como/.test(t)?'negativa':/^Abono/.test(t)?'abono':/^Solo en Intrastat/.test(t)?'soloIt':'importe';(G[k]=G[k]||[]).push({fl,x})}));
  const grupos=MOT.filter(([k])=>G[k]).map(([k,t,acc])=>'<div style="border:1.5px solid #d93025;border-radius:10px;background:#fdecea;margin:10px 0;padding:6px 10px"><b>'+t+' · '+G[k].length+' factura(s)</b><div style="margin:2px 0 6px">→ '+acc+'</div>'+tablaRes(['Flujo','Factura','NIF','Intrastat €','349 €','Diferencia'],G[k].map(({fl,x})=>'<tr><td>'+(fl==='Expedición'?'E':'I')+'</td><td>'+navLink('libro',fl==='Expedición'?'E':'R',x.fac,'349',esc(x.fac))+'</td><td>'+esc(x.nif)+'</td><td>'+itG(r(x.it+x.itn))+'</td><td>'+itG(r(x.m+x.mn))+'</td><td>'+itG(x.d)+'</td></tr>').join(''))+'</div>').join('');
  const listo=filas.every(f=>!/Revisar|Ver las/.test(f))&&!grupos;
  const bloques=B.map(({fl,F,nKo})=>{const t=k=>r(F.reduce((s,x)=>s+x[k],0));return'<div style="margin:10px 0 4px"><b>'+(fl==='Expedición'?'EXPEDICIONES (E) · 349 clave E (entregas de bienes)':'INTRODUCCIONES (I) · 349 clave A (adquisiciones de bienes)')+'</b> · '+(nKo?itBadge(false,nKo+' factura(s) a revisar'):itBadge(true,'todo cuadra'))+'</div>'
   +(F.length?tablaRes(['Factura','NIF','Nombre','Líneas Intrastat','Intrastat €','Líneas 349','349 €','349 negativas €','Diferencia','Estado'],F.map(x=>{const sL=fl==='Expedición'?'E':'R',lkL=v=>navLink('libro',sL,x.fac,'349',v),lkI=v=>navLink('intra',sL,x.fac,'349',v);return '<tr><td>'+lkL(esc(x.fac))+'</td><td>'+esc(x.nif)+'</td><td>'+esc(x.nom)+'</td><td>'+(x.nIt||'-')+'</td><td>'+lkI(itG(r(x.it+x.itn)))+'</td><td>'+(x.nM||'-')+'</td><td>'+lkL(itG(x.m))+'</td><td>'+lkL(itG(x.mn))+'</td><td>'+itG(x.d)+'</td><td>'+(x.es[0]==='ok'?itBadge(true,x.es[1]):itBadge(false,x.es[1]))+'</td></tr>'}).join('')
    +'<tr class="tt"><td colspan="3">TOTAL</td><td></td><td>'+fmt(r(t('it')+t('itn')))+'</td><td></td><td>'+fmt(t('m'))+'</td><td>'+fmt(t('mn'))+'</td><td>'+fmt(t('d'))+'</td><td></td></tr>'):'<div class="mut">Sin operaciones en el mes.</div>')});
  concL=ngCaja('Control antes de presentar · 349 · Intrastat · '+itNm(IT_MES[sel-1])+' '+y+' · '+(listo?itBadge(true,'listo para presentar'):itBadge(false,'revisar antes de presentar')),tabs+tablaRes(['Operaciones','Fuente','Importe €','Diferencia','Estado'],filas.map(f=>f).join(''))+(grupos?'<div style="margin:10px 0 4px"><b>Facturas a revisar, por motivo</b></div>'+grupos:''))
;concR=ngCaja('Conciliación por nº de factura · '+itNm(IT_MES[sel-1])+' '+y,bloques.join('')+'<div class="mut" style="margin-top:6px">Intrastat = líneas que van al .txt (valor facturado) agrupadas por la columna Factura; 349 = facturas con clave E (expediciones) o A (introducciones). Las líneas negativas van en el Intrastat en el flujo contrario.</div>')}
 return ngTop(e,'MODELO 349 · FRENTE A INTRASTAT','Bienes · por mes y por factura')+'<div class="row" style="margin:0 18px 8px;gap:8px"><button data-navgo="libro" title="Abre el libro de IVA; arriba a la derecha sale «Volver a 349»">Ir al libro de IVA</button><button data-navgo="intra" title="Abre el Intrastat; arriba a la derecha sale «Volver a 349»">Ir a Intrastat</button></div>'+(nMayor?ngNota('<b style="color:#d93025">✖ El Intrastat supera al 349 en '+nMayor+' comprobación(es) mensual(es).</b> Cada mes el Intrastat no debe ser mayor que el 349: revisa facturas sin declarar en el 349, anticipos (R.UE.VA) o líneas del Intrastat de más.'):ngNota('El Intrastat no supera al 349 en ningún mes.'))
  +ngDos(ngCaja('Resumen mensual',resumen)+ngCaja('Servicios incluidos en el 349 (R.UE) · se descuentan en la conciliación',serv)+concL,concR)+'</div>'}
function itResumen(e,meses){const D=itDatos(e),rep=itRep(e),sop=itSop(e),y=presYear(e),O=itCalc(D,rep,sop),tol=+D.cfg.tol||0,out=[],mesDe=l=>{const f=itD(l.fecha);return f&&f.y===y?f.m:0};
 meses.forEach(m=>{const it=fl=>ngR(O.filter(o=>o.anio===y&&o.mes===m&&o.flujoConc===fl).reduce((s,o)=>s+o.impConc,0));
  const servE=D.serv.reduce((s,fac)=>s+rep.filter(l=>String(l.factura||'').trim()===String(fac||'').trim()&&l.codigo==='R.UE'&&mesDe(l)===m).reduce((a,l)=>a+(+l.base||0),0),0),servIt=O.filter(o=>o.anio===y&&o.mes===m&&o.flujo==='Expedición'&&o.servicio==='Sí').reduce((s,o)=>s+(itNum(o.r[8])||0),0);
  const e349=ngR(rep.filter(l=>mesDe(l)===m&&l.codigo==='R.UE').reduce((s,l)=>s+(+l.base||0),0)-servE-servIt),i349=ngR(sop.filter(l=>mesDe(l)===m&&IT_AIB.includes(l.codigo)).reduce((s,l)=>s+(+l.base||0),0));
  [['expediciones',it('Expedición'),e349],['introducciones',it('Introducción'),i349]].forEach(([n,a,b])=>{if(!D.rows.length||(!a&&!b))return;const d=ngR(a-b);out.push({control:'Intrastat – 349 · '+n,mes:m,a,b,d,ok:Math.abs(d)<=tol})})});return out}
/* ---------- A22: devolución del impuesto sobre envases de plástico ---------- */
const A22_CAMPOS=[['per','Periodo (trimestre)',8],['fpres','Fecha de presentación',11],['motivo','Motivo (exportación, envío UE, no reutilizable…)',26],['kg','Kg de plástico no reciclado',10],['imp','Importe solicitado (€)',11],['estado','Estado',12],['fdev','Fecha devolución',11],['dev','Importe devuelto (€)',11],['obs','Observaciones',24]];
const A22_CFG0={cae:'ES00019FP001Q',a2:'2',a4:'1',a9:'19',v2:'D',v5:'3',v10:'CLIENTE',tipo:.45,nifs:{'PLASTICOS VANGUARDIA':'A28118230'},kg:{DVZ498:.104,MAB559:.059},desde:'',hasta:''};
const a22D=e=>{const d=e.a22??={};d.filas??=[];d.compras??=[];d.ventas??=[];d.archivos??=[];d.cfg={...A22_CFG0,...(d.cfg||{})};return d};
const a22F=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'',a22N=v=>typeof v==='number'?v:(num(v)||0),a22Mapa=t=>{const o={};String(t).split(';').forEach(p=>{const i=p.indexOf('=');if(i>0)o[p.slice(0,i).trim()]=p.slice(i+1).trim()});return o};
const a22Iso=v=>{const f=itD(v);return f?f.y+'-'+String(f.m).padStart(2,'0')+'-'+String(f.d).padStart(2,'0'):''};
async function a22Cargar(files){const e=E();if(!e)throw new Error('elige una empresa');const d=a22D(e);let nc=0,nv=0;
 await Progreso.con('Cargando A22',async p=>{let k=0;for(const f of files){await p(100*k++/files.length,f.name);const b=await Progreso.leer(f,p,0,40),sh=await readXlsx(b,true),nombres=sh.nombres||[];
  const porAnio=nombres.some(n=>/^(compras|ventas)\b/i.test(n||'')&&!/consolid/i.test(n||''));
  sh.forEach((rows,si)=>{const nm=String(nombres[si]||'');if(porAnio&&/consolid/i.test(nm))return;
   const hr=rows.findIndex(r=>r&&r.some(v=>/^fecha$/i.test(String(v==null?'':v).trim()))&&r.some(v=>/^factura$/i.test(String(v==null?'':v).trim())));if(hr<0)return;
   const H=rows[hr].map(v=>String(v==null?'':v).trim().toLowerCase()),ix=rx=>H.findIndex(h=>rx.test(h));
   const esC=/compra/i.test(nm)||(!/venta/i.test(nm)&&(ix(/^proveedor/)>=0||ix(/^lote$/)>=0)),esV=!esC&&(/venta/i.test(nm)||ix(/^cliente/)>=0);if(!esC&&!esV)return;
   const iF=ix(/^fecha$/),iFa=ix(/^factura$/),iP=ix(/^producto$/),iQ=ix(/^cantidad$/);
   if(esC){const iPr=ix(/^proveedor/),iL=ix(/^lote$/),iI=ix(/^importe/);
    rows.slice(hr+1).forEach(r=>{if(!r||!r[iFa]||!r[iF])return;const fa=String(r[iFa]).trim();if(d.compras.some(x=>x.fa===fa))return;const fe=a22Iso(r[iF]);if(!fe)return;
     d.compras.push({fa,fecha:fe,prov:String(r[iPr]==null?'':r[iPr]).trim(),prod:String(r[iP]==null?'':r[iP]).trim(),q:a22N(r[iQ]),lote:String(r[iL]==null?'':r[iL]).trim(),imp:a22N(r[iI])});nc++})}
   else{const iCl=ix(/^cliente/),iKg=ix(/^kg/),iPa=ix(/^pa[ií]s/),iI=ix(/^importe/);
    rows.slice(hr+1).forEach((r,j)=>{if(!r||!r[iFa]||!r[iF])return;const fe=a22Iso(r[iF]);if(!fe)return;const kk=String(r[iFa]).trim()+'|'+String(r[iP]==null?'':r[iP]).trim()+'|'+a22N(r[iQ])+'|'+nm+'|'+j;if(d.ventas.some(x=>x.k===kk))return;
     d.ventas.push({k:kk,fa:String(r[iFa]).trim(),fecha:fe,cli:String(r[iCl]==null?'':r[iCl]).trim(),prod:String(r[iP]==null?'':r[iP]).trim(),q:a22N(r[iQ]),kg:a22N(r[iKg]),pais:String(r[iPa]==null?'':r[iPa]).trim(),imp:a22N(r[iI])});nv++})}});
  d.archivos=d.archivos.filter(a=>a!==f.name).concat([f.name])}await p(100,'Guardando…');save()});
 return'A22: '+nc+' compras y '+nv+' líneas de venta leídas'}
function a22Calc(d){const C=d.cfg,fac=prod=>{const k=Object.keys(C.kg).find(x=>String(prod).toUpperCase().includes(x.toUpperCase()));return k?+C.kg[k]:(/50\s*%\s*R/i.test(prod)?.059:.104)},nif=pv=>{const k=Object.keys(C.nifs).find(x=>String(pv).toUpperCase().includes(x.toUpperCase()));return k?C.nifs[k]:''};
 const lots=d.compras.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)||String(a.lote).localeCompare(String(b.lote))).map(c=>({...c,rest:c.q,asig:0,asigF:0,n:0,fac:new Set(),paises:new Set(),ini:null,fin:null})),fuera=v=>v.pais&&!/^espa[ñn]a$/i.test(v.pais),lin=new Map();let sinLote=0;
 d.ventas.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.fa.localeCompare(b.fa)).forEach(v=>{let q=v.q;
  for(const L of lots){if(q<=0)break;if(L.rest<=0)continue;if(L.fecha>=v.fecha)break;const t=Math.min(q,L.rest);L.rest-=t;q-=t;L.asig+=t;L.fac.add(v.fa);L.paises.add(v.pais);L.ini=L.ini||v.fecha;L.fin=v.fecha;
   if(fuera(v)){L.asigF+=t;const k=L.fa+'|'+v.fa;if(!lin.has(k))lin.set(k,{L,v,q:0});lin.get(k).q+=t}}
  if(q>0)sinLote+=q});
 lots.forEach(L=>{L.n=L.fac.size});const ok=x=>(!C.desde||x>=C.desde)&&(!C.hasta||x<=C.hasta);
 const ventas=[...lin.values()].filter(x=>ok(x.v.fecha)).map(x=>{const kg=+(x.q*fac(x.L.prod)).toFixed(3);return{comp:x.L.fa,venta:x.v.fa,fecha:x.v.fecha,cod:String(+(String(x.v.cli).match(/^\s*(\d+)/)||[0,''])[1]||''),cli:String(x.v.cli).replace(/^\s*\d+\s*-\s*/,''),prod:x.L.prod,q:x.q,kg,imp:ngR(kg*C.tipo),pais:x.v.pais}});
 const usadas=new Set(ventas.map(v=>v.comp)),compras=lots.filter(L=>usadas.has(L.fa)).map(L=>{const kg=+(L.q*fac(L.prod)).toFixed(3);return{fa:L.fa,fecha:L.fecha,nif:nif(L.prov),prov:L.prov,prod:L.prod,q:L.q,kg,cuota:ngR(kg*C.tipo)}}),trim={};
 ventas.forEach(v=>{const t=v.fecha.slice(0,4)+'-'+Math.ceil(+v.fecha.slice(5,7)/3)+'T',o=trim[t]??={kg:0,imp:0,q:0,n:0};o.kg+=v.kg;o.q+=v.q;o.imp+=v.imp;o.n++});return{C,lots,ventas,compras,trim,sinLote}}
function a22Csv(e,tipo){const d=a22D(e),R=a22Calc(d),C=R.C,py=v=>{const t=String(v);return/[.e]/.test(t)?t:t+'.0'},n3=v=>py(+v.toFixed(3)),n2=v=>py(+v.toFixed(2)),q=x=>{const t=String(x==null?'':x);return/[",\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
 const filas=tipo==='adq'?R.compras.slice().sort((a,b)=>a.fa.localeCompare(b.fa)).map(c=>[c.fa,a22F(c.fecha),C.a2,'',C.a4,c.nif,c.prov,C.cae,C.a9,c.prod,c.q,n3(c.kg),n2(c.cuota)])
  :R.ventas.slice().sort((a,b)=>a.venta.localeCompare(b.venta)||a.comp.localeCompare(b.comp)).map(v=>[v.comp,C.v2,v.venta,a22F(v.fecha),C.v5,v.cod,v.cli,v.prod,v.q,C.v10,n3(v.kg),n2(v.imp)]);
 const rng=(C.desde||'').slice(0,4)+(C.hasta&&C.hasta.slice(0,4)!==(C.desde||'').slice(0,4)?'-'+C.hasta.slice(0,4):'');
 dl((tipo==='adq'?'ADQUISICION':'VENTA')+'_A22_'+itEmp(e)+(rng?'_'+rng:'')+'.csv',filas.map(r=>r.map(q).join(',')).join('\r\n')+'\r\n')}
function vA22(e){const d=a22D(e),y=presYear(e),R=a22Calc(d),C=R.C,k3=v=>(+v).toLocaleString('es-ES',{maximumFractionDigits:3}),tq=Object.entries(R.trim).sort(),tv=R.ventas.reduce((a,v)=>a+v.imp,0),tk=R.ventas.reduce((a,v)=>a+v.kg,0);
 const L=d.filas.map((r,i)=>({r,i})).filter(x=>!x.r.per||String(x.r.per).includes(String(y))),s=k=>ngR(L.reduce((a,x)=>a+(num(x.r[k])||0),0)),inp=(k,v,w)=>'<input data-a22cfg="'+k+'" value="'+esc(v==null?'':v)+'" size="'+(w||10)+'" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px;font:inherit">';
 const sol=tablaRes(A22_CAMPOS.map(c=>c[1]).concat(['']),(L.map(({r,i})=>'<tr>'+A22_CAMPOS.map(([k,,w])=>'<td><input data-a22c="'+i+'|'+k+'" value="'+esc(r[k]||'')+'" size="'+w+'"'+(/^f/.test(k)?' placeholder="dd/mm/aaaa"':'')+' style="border:1px solid #cfd8e3;border-radius:6px;padding:1px 4px;font:inherit"></td>').join('')+'<td><button data-a22="del" data-i="'+i+'">Quitar</button></td></tr>').join('')||'<tr><td colspan="'+(A22_CAMPOS.length+1)+'" class="mut">Sin solicitudes en '+y+'</td></tr>')
  +(L.length?'<tr class="tt"><td colspan="3">Total '+y+'</td><td>'+fmt(s('kg'))+'</td><td>'+fmt(s('imp'))+'</td><td></td><td></td><td>'+fmt(s('dev'))+'</td><td>Pendiente: '+fmt(ngR(s('imp')-s('dev')))+'</td><td></td></tr>':''))+'<button data-a22="add" style="margin-top:6px">+ Añadir solicitud</button>';
 const trimT=tablaRes(['Trimestre','Líneas','Unidades','Kg plástico','A devolver'],tq.map(([t,o])=>'<tr><td>'+t+'</td><td>'+o.n+'</td><td>'+k3(o.q)+'</td><td>'+k3(o.kg)+'</td><td>'+fmt(o.imp)+'</td></tr>').join('')+'<tr class="tt"><td>Total</td><td>'+R.ventas.length+'</td><td>'+k3(R.ventas.reduce((a,v)=>a+v.q,0))+'</td><td>'+k3(tk)+'</td><td>'+fmt(tv)+'</td></tr>');
 const lotT=tablaRes(['Lote','Factura compra','Fecha','Producto','Comprado','Asignado a ventas','De ello fuera de España','Resto','Fact. venta','Países','Primera','Última'],R.lots.map(l=>'<tr><td>'+esc(l.lote)+'</td><td>'+esc(l.fa)+'</td><td>'+a22F(l.fecha)+'</td><td>'+esc(l.prod)+'</td><td>'+k3(l.q)+'</td><td>'+k3(l.asig)+'</td><td>'+k3(l.asigF)+'</td><td>'+k3(l.rest)+'</td><td>'+l.n+'</td><td>'+esc([...l.paises].join(', '))+'</td><td>'+a22F(l.ini||'')+'</td><td>'+a22F(l.fin||'')+'</td></tr>').join(''));
 const erp='<label class="nomdrop" id="a22Drop" for="a22File"><b>Suelta aquí el Excel del ERP</b><span>hojas «Compras 1L …» y «Ventas 1L …» de cada año · se juntan y se reparten por lote · o pulsa para elegirlo</span><input type="file" id="a22File" accept=".xlsx" multiple></label>'
  +'<div class="mut" style="margin:6px 0">Cargado: '+d.compras.length+' compras (lotes) y '+d.ventas.length+' líneas de venta'+(d.archivos.length?' de '+esc(d.archivos.join(', ')):'')+'. '+(d.compras.length?'<button data-a22="borrar">Quitar lo cargado</button>':'')+'</div>'
  +(d.compras.length?'<div class="mut" style="margin:6px 0">Criterio: las facturas a clientes, por fecha, consumen los lotes de compra nacional en orden hasta completar cada lote y pasan al siguiente (un lote solo sirve para ventas posteriores a su compra). Al A22 van las líneas de clientes fuera de España (UE y exportación). Kg de plástico = unidades × kg/ud del envase comprado; importe = kg × '+String(C.tipo).replace('.',',')+' €/kg.'+(R.sinLote?' Ventas sin lote asignado: '+k3(R.sinLote)+' unidades.':'')+'</div>'
   +'<div style="margin:6px 0">Periodo de la solicitud: desde <input type="date" data-a22cfg="desde" value="'+esc(C.desde)+'" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px"> hasta <input type="date" data-a22cfg="hasta" value="'+esc(C.hasta)+'" style="border:1.5px solid #cfd8e3;border-radius:8px;padding:2px 6px"> · <button data-a22="csv" data-t="adq">Descargar ADQUISICION .csv ('+R.compras.length+')</button> <button data-a22="csv" data-t="venta">Descargar VENTA .csv ('+R.ventas.length+')</button> <button data-a22="pasar">Pasar a solicitudes por trimestre</button></div>'
   +'<div style="display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start"><div><b>Por trimestre de venta</b>'+trimT+'</div><div style="max-width:100%;overflow:auto"><b>Resumen por lote</b>'+lotT+'</div></div>'
   +'<details style="margin-top:8px"><summary>Datos fijos de los ficheros (CAE, códigos, NIF proveedores, kg/ud)</summary><p>CAE / nº registro '+inp('cae',C.cae,16)+' · adquisición campos 3, 5 y 9: '+inp('a2',C.a2,3)+' '+inp('a4',C.a4,3)+' '+inp('a9',C.a9,3)+' · venta campos 2, 5 y 10: '+inp('v2',C.v2,3)+' '+inp('v5',C.v5,3)+' '+inp('v10',C.v10,9)+' · tipo €/kg '+inp('tipo',C.tipo,5)+'</p>'
   +'<p>NIF de proveedores (nombre=NIF; …): '+inp('nifs',Object.entries(C.nifs).map(([a,b])=>a+'='+b).join('; '),50)+'</p><p>Kg de plástico no reciclado por unidad (código=kg; …): '+inp('kg',Object.entries(C.kg).map(([a,b])=>a+'='+b).join('; '),50)+'</p></details>':'');
 return ngTop(e,'MODELO A22','Devoluciones del impuesto sobre envases de plástico')
  +ngNota('Solicitud de devolución del Impuesto especial sobre los envases de plástico no reutilizables (envases enviados fuera del territorio, exportados, destruidos, etc.). Se presenta por trimestres en los que se haya producido el hecho que da derecho a la devolución. Relacionado con el modelo 592.')
  +ngCaja('Solicitudes de devolución · '+y,sol)+ngCaja('A22 desde el Excel del ERP · plástico de compras nacionales vendido a clientes fuera de España',erp)+'</div>'}
INFO_V['Intrastat']=vIntra;INFO_V['A22']=vA22;
MODS.Informativas.t=['180','190','193','232','Intrastat','A22'];
{const nf=NUEVOS['Conciliaciones fiscales'],v0=nf.v,ORIG=nf.t.slice();nf.t.splice(nf.t.indexOf('303')+1,0,'349');nf.t.splice(nf.t.indexOf('349')+1,0,'202');nf.v=(e,t)=>nf.t[t]==='349'?vIntraConc(e):nf.t[t]==='202'?vConc202(e):v0(e,ORIG.indexOf(nf.t[t]))}
/* ---------- eventos ---------- */
Acc.on('change',ev=>{const t=ev.target;if(!t)return;
 if(t.id==='itFile'&&t.files&&t.files.length){const f=[...t.files];t.value='';itAviso(itCargar(f));return}
 if(t.id==='a22File'&&t.files&&t.files.length){const f=[...t.files];t.value='';itAviso(a22Cargar(f));return}
 const e=typeof E==='function'?E():null;if(!e||!t.dataset)return;
 if(t.dataset.itcfg){const D=itDatos(e),k=t.dataset.itcfg;D.cfg[k]=k==='tol'?num(t.value):t.value;save();render();return}
 if(t.dataset.itexp){itDatos(e).exp[t.dataset.itexp]=t.value;save();render();return}
 if(t.dataset.itcel){const[i,j]=t.dataset.itcel.split('|').map(Number),D=itDatos(e);if(D.rows[i]){D.rows[i][j]=t.value;save();render()}return}
 if(t.dataset.itservadd){const f=t.value.trim();if(f){const D=itDatos(e);if(!D.serv.includes(f))D.serv.push(f);save();render()}return}
 if(t.dataset.a22c){const[i,k]=t.dataset.a22c.split('|'),d=a22D(e);if(d.filas[+i]){d.filas[+i][k]=t.value;save();render()}return}
 if(t.dataset.a22cfg){const k=t.dataset.a22cfg,d=a22D(e);d.cfg[k]=k==='tipo'?(num(t.value)||0):(k==='nifs'||k==='kg')?a22Mapa(t.value):t.value;if(k==='kg')Object.keys(d.cfg.kg).forEach(x=>d.cfg.kg[x]=num(d.cfg.kg[x]));save();render()}});
Acc.on('input',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.itfil){(ui.itF??={})[t.dataset.itfil]=t.value;itFiltrar()}});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-it],[data-a22]');if(!b)return;const e=E();if(!e)return;
 if(b.dataset.it){const a=b.dataset.it,D=itDatos(e),y=presYear(e);
  if(a==='mes'){ui.itMes=+b.dataset.m;render();return}if(a==='concmes'){ui.itConcMes=+b.dataset.m;render();return}
  if(a==='del'){D.rows.splice(+b.dataset.i,1);save();render();return}
  if(a==='servdel'){D.serv.splice(+b.dataset.i,1);save();render();return}
  if(a==='add'){const m=ui.itMes||(new Date().getFullYear()===y?new Date().getMonth()+1:1),fila=IT_COLS.map(()=>'');fila[0]='01/'+String(m).padStart(2,'0')+'/'+y;fila[1]='Distribuciones';fila[3]='18';fila[4]='11';fila[5]='3';D.rows.push(fila);save();render();return}
  if(a==='pega'){const t=document.getElementById('itPega');const r=itAnadir(e,itCols(itFilasTexto(t?t.value:'')));alert(r.nuevas+' línea(s) Intrastat añadidas'+(r.rep?' · ya cargadas, no se repiten: '+r.rep:''));render();return}
  if(a==='vaciar'||a==='vaciarmes'){const m=a==='vaciarmes'?+b.dataset.m:0;if(!confirm('¿Vaciar las líneas Intrastat de '+(m?IT_MES[m-1].toLowerCase()+' ':'')+y+'?'))return;D.rows=D.rows.filter(r=>{const f=itD(r[0]);return!(f&&f.y===y&&(!m||f.m===m))});save();render();return}
  if(a==='desc'){const f=itFich[+b.dataset.k];if(f&&f.n)itBajar(f.nombre,f.txt);return}
  if(a==='copia'){const f=itFich[+b.dataset.k];if(f&&f.n)navigator.clipboard.writeText(f.txt).then(()=>alert('Copiado'));return}}
 if(b.dataset.a22){const a=b.dataset.a22,d=a22D(e),y=presYear(e);
  if(a==='add'){d.filas.push({per:y+'-T1'});save();render();return}
  if(a==='del'){d.filas.splice(+b.dataset.i,1);save();render();return}
  if(a==='csv'){a22Csv(e,b.dataset.t);return}
  if(a==='borrar'){if(confirm('¿Quitar las compras y ventas cargadas del ERP?')){d.compras=[];d.ventas=[];d.archivos=[];save();render()}return}
  if(a==='pasar'){const R=a22Calc(d),tr=Object.entries(R.trim).sort();if(!tr.length){alert('No hay líneas que pasar.');return}if(!confirm('Se crea o actualiza una solicitud por cada trimestre ('+tr.length+'). ¿Seguir?'))return;
   tr.forEach(([t,o])=>{let f=d.filas.find(x=>x.per===t);if(!f){f={per:t,motivo:'Envío a clientes fuera de España (UE y exportación)',estado:'Pendiente'};d.filas.push(f)}f.kg=String(ngR(o.kg)).replace('.',',');f.imp=String(ngR(o.imp)).replace('.',',')});save();render()}}});
['it','a22'].forEach(k=>{const id='#'+k+'Drop';
 Acc.on('dragover',ev=>{const z=ev.target.closest&&ev.target.closest(id);if(z){ev.preventDefault();z.classList.add('over')}});
 Acc.on('dragleave',ev=>{const z=ev.target.closest&&ev.target.closest(id);if(z)z.classList.remove('over')});
 Acc.on('drop',ev=>{const z=ev.target.closest&&ev.target.closest(id);if(!z)return;ev.preventDefault();z.classList.remove('over');const f=[...ev.dataTransfer.files];if(f.length)itAviso(k==='it'?itCargar(f):a22Cargar(f))})});
