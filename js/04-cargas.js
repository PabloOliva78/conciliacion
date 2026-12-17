const AL={fecha:['fecha','date'],libro:['libro','tipo'],codigo:['codigo','código','impuesto'],base:['base'],cuota:['cuota','iva'],factura:['factura','documento','doc'],tercero:['tercero','proveedor','cliente','nif'],cuenta:['cuenta'],debe:['debe'],haber:['haber'],asiento:['asiento'],concepto:['concepto','descripcion','descripción']};
function parseCSV(text,cols){
 const ls=text.replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim());if(!ls.length)return[];
 const d=[';','\t',','].reduce((b,c)=>ls[0].split(c).length>ls[0].split(b).length?c:b,';');
 const rows=ls.map(l=>l.split(d).map(x=>x.trim().replace(/^"|"$/g,'')));
 let idx={};const h=rows[0].map(x=>x.toLowerCase());
 const hasH=h.some(x=>AL.fecha.includes(x));
 if(hasH){cols.forEach(c=>{const i=h.findIndex(x=>AL[c].includes(x));if(i>=0)idx[c]=i});rows.shift()}
 else cols.forEach((c,i)=>idx[c]=i);
 return rows.map(r=>{const o={};cols.forEach(c=>o[c]=idx[c]!=null?r[idx[c]]??'':'');return o});
}
/* REPARTO ENTRE LIBROS (regla del usuario, 14/12/2026): en el libro de repercutidos solo pueden estar los códigos de REP_BASE, los retenciones R.I.ALQ y R.I.INT
   y los autorrepercutidos de SIGNO_R (que vienen con libro soportado y se suman al repercutido, con el mismo signo que su homónimo S.*). Todo lo demás va al libro de soportados. */
const REP_BASE=['R.UE','R.UE.S','R.EX','R.EX.S','R.ISP','R.NAC.NS','R.NC.NR','R.NC.RD','R.NC.SR','R.NC.RDN','R.NC.SRN','R.RC.NR','R.RC.RD','R.RC.SR','R.NC.EX'];
const SIGNO_R=new Set(['S.NC.ISP.A','R.ISP.NR','R.ISP.RD','R.UE.NR','R.UE.NR.S','R.UE.NR.SR','R.UE.RD','R.UE.RD.S','R.UE.RD.SR','R.UE.SR','R.UE.SR.S']);
const ACEPTA_R=new Set([...REP_BASE,...SIGNO_R,'R.I.ALQ','R.I.INT']);
// Libro de soportados: solo estos códigos (regla tajante del usuario, 14/12/2026). Lo que no encaje en su libro va a la pestaña «Dif. códigos» para codificarlo bien.
const ACEPTA_S=new Set(['S.NC.NR','S.NC.RD','S.NC.RDN','S.NC.SR','S.NC.SRN','IN.NR','IN.RD','IN.SR','S.EX.NR','S.EX.RD','S.EX.SR','DUA','DUARED','DUALCNR','DUALCRED','S.UE.NR','S.UE.NR.SR','S.UE.NR.S','S.UE.RD','S.UE.RD.SR','S.UE.RD.S','S.UE.SR.SR','S.UE.SR.S','S.ISP.NR','S.ISP.RD','S.NC.ISP','S.NAC.NS','S.NC.EX','I.ALQ','I.INT','I.DV','I.DV.E','I.PR.PRA','I.PR.GN','I.PR.SR']);
const serF=n=>{const d=new Date(Math.round((n-25569)*86400000));return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear()};
async function inflate(u8){const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function readXlsx(buf,all){
 const u=new Uint8Array(buf),v=new DataView(buf),td=new TextDecoder();let p=u.length-22;while(p>0&&v.getUint32(p,true)!==0x06054b50)p--;
 let n=v.getUint16(p+10,true),o=v.getUint32(p+16,true);const F={};
 for(let i=0;i<n;i++){const m=v.getUint16(o+10,true),cs=v.getUint32(o+20,true),nl=v.getUint16(o+28,true),el=v.getUint16(o+30,true),cl=v.getUint16(o+32,true),lo=v.getUint32(o+42,true),name=td.decode(u.subarray(o+46,o+46+nl));
  const ln=v.getUint16(lo+26,true),le=v.getUint16(lo+28,true),st=lo+30+ln+le;F[name.replace(/\\/g,'/').replace(/^\//,'')]=async()=>td.decode(m===0?u.subarray(st,st+cs):await inflate(u.subarray(st,st+cs)));o+=46+nl+el+cl}
 const parse=t=>new DOMParser().parseFromString(t,'application/xml');
 const ss=F['xl/sharedStrings.xml']?[...parse(await F['xl/sharedStrings.xml']()).getElementsByTagNameNS('*','si')].map(si=>[...si.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')):[];
 const shs=Object.keys(F).filter(k=>/^xl\/worksheets\/[^\/]+\.xml$/i.test(k)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})),sh=shs[0];if(!sh)throw new Error('el Excel no tiene hojas reconocibles (contiene: '+Object.keys(F).slice(0,12).join(', ')+')');
 const one=async sh=>{const rows=[],X=parse(await F[sh]()),tg=(n,x)=>n.getElementsByTagNameNS('*',x);let rn=-1;
  for(const rw of tg(X,'row')){const ra=rw.getAttribute('r');rn=ra?+ra-1:rn+1;let cn=-1;
   for(const c of tg(rw,'c')){const r=c.getAttribute('r');if(r){cn=r.replace(/\d/g,'').split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1}else cn++;
    const t=c.getAttribute('t'),ve=tg(c,'v')[0];
    const val=t==='inlineStr'?[...tg(c,'t')].map(x=>x.textContent).join(''):ve?(t==='s'?ss[+ve.textContent]:t==='str'||t==='b'||t==='e'?ve.textContent:+ve.textContent):'';(rows[rn]??=[])[cn]=val}} return Array.from(rows,r=>r||[])};
 if(all){const o=[];for(const s of shs)o.push(await one(s));
  try{const wb=parse(await F['xl/workbook.xml']()),rl=F['xl/_rels/workbook.xml.rels']?parse(await F['xl/_rels/workbook.xml.rels']()):null,tg=(n,x)=>n.getElementsByTagNameNS('*',x),tgt={};
   if(rl)for(const r of tg(rl,'Relationship'))tgt[r.getAttribute('Id')]='xl/'+r.getAttribute('Target').replace(/^\/?(xl\/)?/,'');
   o.nombres=shs.map(s=>{const x=[...tg(wb,'sheet')].find(h=>tgt[h.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')]===s);return x?x.getAttribute('name'):''})}catch(_){o.nombres=[]}
  return o}
 return one(sh);
}
const MESES_ES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],nrm=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Z0-9]/g,'');
// ---- Hoja de costes salariales con importes por centro de coste (formato del Excel del grupo; una hoja por empresa y mes) ----
const NOM_MESES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
const nomNorm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const NOM_KEYS=['km','dietas','ind','td','dto','irpf','seg','ant','emb','liq','base','tss'];
const NOM_ROW=[[/^kilom/,'km'],[/^dietas/,'dietas'],[/^indemn/,'ind'],[/^t devengado/,'td'],[/^dto/,'dto'],[/^i r p f/,'irpf'],[/^seg/,'seg'],[/^descuentos/,'seg'],[/^anticipos/,'ant'],[/^embargo/,'emb'],[/^liquido/,'liq'],[/^base irpf/,'base'],[/^total s/,'tss']];
const r2n=x=>Math.round(x*100)/100+0;
function leerHojaNom(rows){
 const txt=v=>typeof v==='string'?v.trim():'',nn=v=>typeof v==='number'?v:null;
 let titulo='';for(let r=0;r<3&&!titulo;r++)for(const v of rows[r]??[]){const t=txt(v);if(t&&!/resumen/i.test(t)){titulo=t;break}}
 let mes=0,anio=0,dif=false;
 for(const fila of rows.slice(0,8)){const f=fila??[];
  for(let c=0;c<f.length&&!mes;c++){const u=txt(f[c]).replace(/\s/g,'').toUpperCase(),i=NOM_MESES.indexOf(u);
   if(i>=0){mes=i+1;for(let k=c+1;k<f.length;k++){const n=nn(f[k])??parseInt(txt(f[k]),10);if(n>2000&&n<2100){anio=n;break}}}
   else{const m=new RegExp('('+NOM_MESES.join('|')+')(20\\d\\d)$').exec(u);if(m){mes=NOM_MESES.indexOf(m[1])+1;anio=+m[2];dif=/DIFERENCIA/.test(u)}}}
  if(mes)break}
 const fil={};
 rows.forEach((f,i)=>{const lab=(f??[]).slice(0,3).find(v=>typeof v==='string'&&v.trim());const k=lab?NOM_ROW.find(([rx])=>rx.test(nomNorm(lab)))?.[1]:null;if(k&&!(k in fil))fil[k]=i});
 const h1=rows.findIndex(f=>(f??[]).some((v,c)=>c>=1&&/^centro\b/i.test(txt(v))));
 if(h1<0||!('td' in fil))return{titulo,mes,anio,dif,centros:[]};
 let tot=-1;for(let r=h1;r<=h1+3&&tot<0;r++)(rows[r]??[]).forEach((v,c)=>{if(tot<0&&c>=1&&nomNorm(v)==='totales')tot=c});
 const val=(k,c)=>nn(rows[fil[k]]?.[c])??0,ancho=Math.max(...rows.map(f=>(f??[]).length));
 const conDatos=c=>Object.keys(fil).some(k=>Math.abs(val(k,c))>0.004);
 const cab=c=>txt(rows[h1+1]?.[c])||txt(rows[h1]?.[c]),fin=tot>=1?tot:ancho;
 let cols=[];for(let c=1;c<fin;c++)if((cab(c)&&!/^totales$/i.test(cab(c)))||conDatos(c))cols.push(c);
 if(!cols.length&&tot>=1&&conDatos(tot))cols=[tot];
 const centros=cols.map(c=>{let nombre=txt(rows[h1+1]?.[c]);if(!nombre||/^totales$/i.test(nombre))nombre=txt(rows[h1]?.[c]);const d={};NOM_KEYS.forEach(k=>{d[k]=val(k,c)});return{nombre,...d}}).filter(c=>NOM_KEYS.some(k=>Math.abs(c[k])>0.004));
 return{titulo,mes,anio,dif,centros}}
/* Lector nuevo: devuelve los totales de siempre más el desglose por centro de coste (cen). Si la hoja no tiene ese formato, devuelve null y se usa el lector antiguo. */
function parseNomina2(rows){
 const L=leerHojaNom(rows);if(!L.centros.length||!L.mes||!L.anio||!L.titulo)return null;
 const t={};NOM_KEYS.forEach(k=>{t[k]=r2n(L.centros.reduce((a,c)=>a+(c[k]||0),0))});
 return{nombre:L.titulo,per:L.anio+'-'+String(L.mes).padStart(2,'0'),...t,dev:r2n(t.td-t.km-t.dietas-t.ind),ss:r2n(t.tss+t.dto),cen:L.centros,dif:L.dif}}
/* Guarda el mes de una empresa; una hoja de «DIFERENCIAS» (atrasos de convenio…) se suma a la nómina del mismo mes. Conserva el nº de asiento ya escrito. */
function guardaMesNom(e,r){
 const nom=e.nom??={},p=nom[r.per],b={km:r.km,ind:r.ind,td:r.td,dto:r.dto,tss:r.tss,liq:r.liq,dev:r.dev,ss:r.ss};
 if(r.cen){b.dietas=r.dietas;b.irpf=r.irpf;b.seg=r.seg;b.ant=r.ant;b.emb=r.emb;b.base=r.base;b.cen=r.cen}
 if(r.dif&&p&&r.cen){NOM_KEYS.concat(['dev','ss']).forEach(k=>{p[k]=r2n((p[k]||0)+(b[k]||0))});b.cen.forEach(c=>{const q=(p.cen=p.cen||[]).find(z=>z.nombre===c.nombre);if(q)NOM_KEYS.forEach(k=>{q[k]=r2n((q[k]||0)+(c[k]||0))});else p.cen.push(c)});return}
 if(p?.asiento)b.asiento=p.asiento;nom[r.per]=b}
function parseNomina(rows){
 const nombre=String(rows[0]?.[0]||'').trim(),cel=(i)=>rows[i]||[];
 // mes y año: el mes en la fila 3 (puede haber celdas vacías antes del año); el año, en esa fila o en la siguiente
 const mi=cel(2).map(c=>MESES_ES.indexOf(String(c||'').trim().toLowerCase())).find(x=>x>=0)??-1,
  an=[...cel(2),...cel(3)].map(c=>num(c)).find(x=>x>=2000&&x<=2100)||0;
 if(!nombre||mi<0||!an)return null;
 // columna de importes: «TOTALES»; si la hoja solo tiene un centro no hay «TOTALES» y se usa la columna de ese único centro
 let col=-1;for(let i=3;i<9&&col<0;i++)col=cel(i).findIndex(c=>nrm(c)==='TOTALES');
 if(col<0){const cs=[];for(let i=3;i<9;i++)cel(i).forEach((c,k)=>{if(nrm(c).startsWith('CENTRO'))cs.push(k)});if(new Set(cs).size===1)col=cs[0]}
 if(col<0)return null;
 const g={};for(let i=6;i<rows.length;i++){const l=nrm(rows[i]?.[0]);if(l)g[l]=num(rows[i][col])}
 const f=p=>{const k=Object.keys(g).find(x=>x.startsWith(p));return k?g[k]:0};
 const km=f('KILOM'),ind=f('INDEMNIZ'),td=f('TDEVENGADO'),dto=f('DTOSS'),tss=f('TOTALSS'),liq=f('LIQUIDO');
 return{nombre,per:an+'-'+String(mi+1).padStart(2,'0'),km,ind,td,dto,tss,liq,dev:td-km-ind,ss:tss+dto}}
// Nombre de empresa sin forma jurídica, para casar «HEROGRA FERTILIZANTES, S.A.» con «Herogra Fertilizantes»
const nomBase=s=>nrm(s).replace(/(SAU|SLU|SA|SL)$/,'');
function importNominas(sheets){
 const ok=[],sin=[];
 for(const rows of sheets){const r=parseNomina2(rows)||parseNomina(rows);if(!r){const n=String(rows?.[0]?.[0]||'').trim();if(n)sin.push(n+' (no se reconoce el formato)');continue}
  const e=db.emp.find(x=>nrm(x.cfg?.nomNom||x.nombre)===nrm(r.nombre))||db.emp.find(x=>nomBase(x.cfg?.nomNom||x.nombre)===nomBase(r.nombre));
  if(!e){sin.push(r.nombre);continue}
  guardaMesNom(e,r);ok.push(e.nombre+' '+r.per)}
 save();return{ok,sin}}
/* Carga única de nóminas: la usan el selector de ficheros y el arrastrar-soltar. Devuelve el aviso para el usuario. */
async function cargarNominas(f){return Progreso.con('Cargando nóminas · '+f.name,async p=>{const b=await Progreso.leer(f,p,0,40);await p(45,'Leyendo el Excel…');const rows=await readXlsx(b,true);await p(80,'Guardando nóminas…');const r=importNominas(rows);return r.ok.length+' hojas cargadas.'+(r.sin.length?'\nSin empresa asignada ('+r.sin.length+'): '+r.sin.join(', ')+'.\nPon ese nombre en Configuración → «Nombre en el fichero de nóminas».':'')})}
function avisarCarga(p){return p.then(m=>{alert(m);render()}).catch(x=>alert('No se pudo leer el Excel: '+x.message))}
const nomF=n=>n==null?'—':fmt(n),tablaNom=m=>`<table><tr><th class="l">Mes</th><th>T. devengado</th><th>− Kilomet.</th><th>− Indemn.</th><th>Total devengado</th><th>Total S.S.</th><th>+ Dto. S.S.</th><th>Total Seg. Social</th><th>Líquido</th></tr>${m.map(([p,x])=>`<tr><td class="l">${perName(p)}</td><td>${nomF(x.td)}</td><td>${nomF(x.km)}</td><td>${nomF(x.ind)}</td><td>${nomF(x.dev)}</td><td>${nomF(x.tss)}</td><td>${nomF(x.dto)}</td><td>${nomF(x.ss)}</td><td>${x.liq==null?'—':fmt(x.liq)}</td></tr>`).join('')}</table>`;
function vNom(e){
 const m=Object.entries(e.nom||{}).sort();
 return`<div class="card"><div class="row"><input type="file" id="nomFile" accept=".xlsx"></div>
 <div class="mut">Excel de costes salariales con una hoja por empresa. Total devengado = T.DEVENGADO − KILOMET.EXENT − INDEMNIZAC. Total Seguridad Social = TOTAL S.S. + DTO. S.S. Cada hoja se asigna a la empresa cuyo nombre coincide con el de la cabecera (o con «Nombre en el fichero de nóminas» de su Configuración). Se guardan los importes por centro de coste, sin datos de personas.</div></div>
 ${m.length?`${m.some(([,x])=>x.cen?.length)?'':tablaNom(m)}${nomDetalle(e)}`:'<div class="empty">Esta empresa no tiene nóminas cargadas.</div>'}`}
function importD365(rows,kind){
 const hi=rows.findIndex(r=>r.some(c=>String(c).toLowerCase()==='código de impuestos'));if(hi<0)throw new Error('No encuentro la columna «Código de impuestos»');
 const h=rows[hi].map(x=>String(x).trim().toLowerCase()),ix=n=>h.indexOf(n),g=(r,n)=>r[ix(n)]??'';
 const dt=x=>typeof x==='number'?serF(x):String(x);
 return rows.slice(hi+1).filter(r=>g(r,'código de impuestos')!=='').map(r=>{
  const cod=String(g(r,'código de impuestos')).trim(),tl=String(g(r,'tipo de libro')).toLowerCase(),sop=tl.includes('soportad');
  
  const b=num(g(r,'origen')),q=num(g(r,'importe de impuestos')),qf=SIGNO_R.has(cod)?Math.abs(q)*(b<0?-1:1):q;
  const o={fecha:dt(g(r,'fecha')),ffac:dt(g(r,'fecha de la factura')),libro:'',codigo:cod,base:String(b),cuota:String(qf),factura:String(g(r,'documento')),tercero:String(g(r,'nombre')),asiento:String(g(r,'asiento')),nif:String(g(r,'nif')),src:kind,mov:false,orig:tl?(sop?'S':'R'):kind};o.libro=ladoDe(o);o.mov=kind==='R'&&o.libro==='S';return o});
}
// SUMAR SIN DUPLICAR (tareas de D365 repetidas del mismo mes): mira lo que ya hay y solo añade lo que falta; no borra ni cambia nada de lo existente (respeta lo editado a mano).
// Una línea «ya está» si hay otra del mismo asiento (con su fecha y su factura / cuenta); sin número de asiento se compara por todos sus importes.
const claveFila=(kind,r)=>kind==='libro'?(r.asiento?[r.fecha,r.src,r.asiento,r.factura]:[r.fecha,r.src,r.codigo,r.base,r.cuota,r.factura,r.tercero]).join('|'):(r.asiento?[r.fecha,r.cuenta,r.asiento]:[r.fecha,r.cuenta,r.debe,r.haber,r.concepto]).join('|');
function sumarSinDuplicar(kind,rows){
 const e=E(),clean=limpiarFilas(kind,rows),ya=new Set((e[kind]||[]).map(r=>claveFila(kind,r))),nuevas=clean.filter(r=>!ya.has(claveFila(kind,r)));
 e[kind]=(e[kind]||[]).concat(nuevas);if(kind==='libro')ajustarLibros(e);save();return{nuevas:nuevas.length,yaEstaban:clean.length-nuevas.length}}
const LCOLS=['fecha','libro','codigo','base','cuota','factura','tercero'],MCOLS=['fecha','cuenta','debe','haber','asiento','concepto'];
/* Pone cada línea cargada del libro de repercutidos en su libro según el código (REP_BASE / SIGNO_R / R.I.*; lo demás, soportado) y da a los autorrepercutidos
   base y cuota con el signo de su homónimo del libro soportado (R.UE.NR ↔ S.UE.NR…, mismo asiento y factura). Lo cambiado a mano (origM) no se toca. Devuelve cuántas líneas ha cambiado. */
/* la misma línea cargada dos veces, con el NIF escrito de dos formas (con y sin el país delante: N0021669G / ESN0021669G, PT5… / PRT5…): se queda una.
   Dos líneas iguales con el NIF escrito igual NO se tocan: pueden ser dos líneas de verdad de la factura. */
const nifRepetidos=L=>{const nif=r=>String(r.nif||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^(PRT|PT|ES)(?=[A-Z0-9]{9}$)/,''),G=new Map(),fuera=new Set();
 for(const r of L){const k=[fes(r.fecha),r.src,r.codigo,num(r.base),num(r.cuota),r.factura,r.asiento,r.tercero,nif(r)].join('|');let a=G.get(k);if(!a)G.set(k,a=[]);a.push(r)}
 for(const a of G.values()){if(a.length<2)continue;const V=new Map();for(const r of a){const v=String(r.nif||'');let x=V.get(v);if(!x)V.set(v,x=[]);x.push(r)}if(V.size<2)continue;
  const tocada=r=>r.origM||r.exenc||r.clasif,queda=[...V.values()].sort((x,y)=>y.length-x.length||y.some(tocada)-x.some(tocada))[0];
  for(const r of a)if(!queda.includes(r))fuera.add(r)}
 return fuera};
function ajustarLibros(e){
 let n=0;const L=e.libro||[];if(!L.length)return 0;
 for(const r of L){const a=String(r.asiento||'').trim();if(/^02\d+$/.test(a)){r.asiento='HER-'+a;n++}} // los asientos 02 llevan siempre HER- delante
 {const q=nifRepetidos(L);if(q.size){e.libro=L.filter(r=>!q.has(r));return q.size+n+ajustarLibros(e)}}
 for(const r of L){if(!r.origM){const l=ladoDe(r),m=r.src==='R'&&l==='S';if(r.libro!==l||!!r.mov!==m)n++;r.libro=l;r.mov=m}}
 const idx=new Map();for(const r of L)if(/^S\./.test(r.codigo)){const k=r.asiento+'|'+r.factura+'|'+r.codigo;(idx.get(k)||idx.set(k,[]).get(k)).push(r)}
 for(const r of L){if(!SIGNO_R.has(r.codigo)||r.origM)continue;
  const g=(idx.get(r.asiento+'|'+r.factura+'|'+(r.codigo==='S.NC.ISP.A'?'S.NC.ISP':'S.'+r.codigo.slice(2)))||[]).find(x=>Math.abs(Math.abs(num(x.base))-Math.abs(num(r.base)))<0.015);if(!g)continue;
  const b=num(r.base),q=num(r.cuota),sb=num(g.base)<0?-1:1,sq=num(g.cuota)!==0?(num(g.cuota)<0?-1:1):sb,b2=sb*Math.abs(b),q2=sq*Math.abs(q);
  if(b2!==b||q2!==q){r.base=b2;r.cuota=q2;n++}}
 return n+(typeof corrLibro==='function'?corrEspejo(e)+corrLibro(e)+corrSii(e):0)}/* REGLA (14/12/2026, para ahora y para el futuro): en las cuentas 4720.0, 4722.0 y 4722.1, todo importe en el haber cuyo asiento no tenga el formato HER-xxxx (HER- y exactamente cuatro dígitos; confirmado por el usuario) pasa al debe con el signo cambiado (haber 100 -> debe -100). El saldo no cambia; cambia la columna. Se aplica al cargar y al arrancar sobre lo ya guardado. */
const esCta472H=c=>/^472[02]/.test(String(c||'').replace(/\D/g,''));
/* REGLA (14/12/2026): en la 4720.0, todo asiento con importe en el debe cuyo número empiece por 02 lleva delante HER- (02xxxx -> HER-02xxxx) y si empieza por 01 lleva delante OD-; un importe en el debe con asiento de liquidación (HER- y cuatro dígitos) pasa a OD-dddd (14/12/2026); y (01xxxx -> OD-01xxxx, otros movimientos del debe; añadido el 14/12/2026). */
const reglaAsiento02=r=>{if(!/^4720/.test(String(r.cuenta||'').replace(/\D/g,''))||!num(r.debe))return false;const n=Asiento.delDebe(r.asiento);if(n==null)return false;r.asiento=n;return true};
/* 4722.01 (DUAs): todo asiento del debe lleva HER- delante (17/12/2026) */
const reglaHer4722=r=>{const a=String(r.asiento==null?'':r.asiento).trim();if(!a||!num(r.debe)||/^HER-/i.test(a)||!acctMatch(r.cuenta,'4722.01'))return false;r.asiento='HER-'+a;return true};
/* 4751.01: el abono de una factura de proveedor (asiento HER-12…) va como haber negativo, no en el debe: así resta en «Ret. prof.» (17/12/2026) */
const reglaAbono4751=r=>{if(!(num(r.debe)>0)||num(r.haber)||!/^HER-12\d+$/i.test(String(r.asiento||'').trim())||!acctMatch(r.cuenta,'4751.01'))return false;r.haber=-num(r.debe);r.debe=0;return true};
const reglaHaber472=r=>{let k=false;if(esCta472H(r.cuenta)&&num(r.haber)&&!Asiento.esLiquidacion(r.asiento)){r.debe=Math.round((num(r.debe)-num(r.haber))*100)/100;r.haber=0;k=true}if(reglaAsiento02(r))k=true;if(reglaHer4722(r))k=true;if(reglaAbono4751(r))k=true;return k};
/* Asientos 02 de la 4720 (ISP de activo fijo): se quedan las dos líneas, +X y −X, como en ContaGestión (17/12/2026).
   Las versiones 79 a 81 quitaban la negativa: aquí se repone una sola vez en lo que ya estaba cargado, y se quitan las liquidaciones que aquella regla generó. */
const reponer02=e=>{if(e.rep02||!(e.mayor||[]).length||!(e.libro||[]).length)return 0;e.rep02=1;
 const n0=e.mayor.length;e.mayor=e.mayor.filter(r=>!(r.gen&&/^Liquidación ISP activo fijo generada/.test(r.concepto)));let n=n0-e.mayor.length;
 const c=r=>!r.gen&&/^4720/.test(String(r.cuenta||'').replace(/\D/g,''))&&/^02\d+$/.test(Asiento.clave(r.asiento)),k=r=>Asiento.clave(r.asiento)+'|'+Math.round(Math.abs(num(r.debe))*100),neg=new Set(e.mayor.filter(r=>c(r)&&num(r.debe)<0).map(k));
 for(const r of e.mayor.slice()){if(!c(r)||num(r.debe)<=0||neg.has(k(r)))continue;
  if(!e.libro.some(x=>x.libro==='S'&&/ISP/.test(x.codigo)&&Asiento.clave(x.asiento)===Asiento.clave(r.asiento)&&Math.abs(num(x.cuota)-num(r.debe))<0.02))continue;
  e.mayor.splice(e.mayor.indexOf(r)+1,0,{...r,debe:-num(r.debe),haber:0});neg.add(k(r));n++}
 return n};
function ajustarMayor(e){let n=0;for(const r of e.mayor||[])if(reglaHaber472(r))n++;return n+reponer02(e)}
function limpiarFilas(kind,rows){return kind==='libro'?rows.map(r=>({fecha:fes(r.fecha),libro:(r.libro||CODES[r.codigo]?.l||'').toUpperCase()[0]||'',codigo:r.codigo,base:num(r.base),cuota:num(r.cuota),factura:r.factura,tercero:r.tercero,asiento:r.asiento||'',ffac:fes(r.ffac||''),nif:r.nif||'',src:r.src||(r.libro||CODES[r.codigo]?.l||'').toUpperCase()[0]||'',mov:!!r.mov,orig:r.orig||''})):
  rows.map(r=>({fecha:fes(r.fecha),cuenta:r.cuenta,debe:num(r.debe),haber:num(r.haber),asiento:r.asiento,concepto:r.concepto})).map(o=>{reglaHaber472(o);return o})}
function loadRows(kind,rows){
 const e=E(),clean=limpiarFilas(kind,rows);
 const ms=new Set(clean.map(r=>mes(r.fecha))),srcs=new Set(clean.map(r=>r.src));e[kind]=(e[kind]||[]).filter(r=>kind==='mayor'?!ms.has(mes(r.fecha)):!(ms.has(mes(r.fecha))&&srcs.has(r.src))).concat(clean);if(kind==='libro')ajustarLibros(e);save();return[clean.length,ms.size];
}
