/* ===== Conciliación laboral (copiada de «Conciliación Seguridad Social» de ContaGestión) =====
   Seguros Sociales pagados (asientos PS de la 4760.01 del mes siguiente) − Seguridad Social de las nóminas = Diferencias;
   menos IT (asientos IT de la cuenta del mes), menos Bonificaciones (contratos + cursos FUNDAE) y menos Exonerados mayores de 65 (art. 152 LGSS: base CC − base MEI del RLC × tipo empresa que aplica la nómina) = Dif. mes Seguridad Social. Cuadra si está dentro de ±0,90 €.
   Asientos: 476 a 572 por el pago; 476 a 740.1 (solo cursos FUNDAE), a 642.1 (bonificaciones de contratos y exonerados) y a 640.1 (IT y ajuste residual) por la regularización para dejar la 476 a cero.
   Se guarda a mano en e.ssConc: { cta, 'AAAA': { 'MM': { pagos, it, bonif } } }. Sin mayor cargado se pueden escribir los pagos y las IT. Las bonificaciones se escriben siempre. */
const LAB_TOL=MARGEN.laboral,LAB_MM=['01','02','03','04','05','06','07','08','09','10','11','12'],LAB_MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const labR=x=>Math.round((+x||0)*100)/100;
const labSig=ym=>{const y=+ym.slice(0,4),m=+ym.slice(5);return m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')};
const labCta=e=>(e.ssConc&&e.ssConc.cta)||(((e.cfg||{}).ctas||[]).find(a=>/^4760/.test(String(a.n||'')))||{}).n||'4760.01';
const LAB_TEX=0.299,labTex=e=>{const v=(e.ssConc||{}).tipoEx;return v==null||v===''?LAB_TEX:num(v)/100};
const labManual=(e,y,mm,k)=>{const v=(((e.ssConc||{})[y]||{})[mm]||{})[k];return v===undefined||v===''?null:num(v)};
/* ---- RLC (Recibo de Liquidación de Cotizaciones, PDF de la gestoría): una línea por cuenta de cotización y mes ----
   Se guarda en e.rlc = { 'AAAA-MM': { 'CCC[|calificador]': { n, liq, bonif, it, ref, num } } } (n = trabajadores, liq = líquido de totales, bonif = bonif. y subvenc., it = compensación IT, ref = fecha del recibo).
   El RLC de un mes se paga el mes siguiente: sustituye a los pagos (si no hay asientos PS) y rellena IT y bonificaciones; lo que escribas a mano manda. */
function rlcLeer(L){const out=[];let c=null;const imp=s=>{const m=/([\d.]*\d,\d\d)\s*$/.exec(s);return m?labR(num(m[1])):0};
 for(const s0 of L){const s=String(s0==null?'':s0).replace(/\s+/g,' ').trim();let m;
  if((m=/Raz[oó]n Social:\s*(.*?)\s+N[uú]mero de liquidaci[oó]n:\s*(\d+)/i.exec(s)))c={razon:m[1].trim(),num:m[2],bonif:0,form:0,it:0,bcc:0,bmei:0};
  else if(!c)continue;
  else if((m=/Cuenta de Cotizaci[oó]n:\s*(\d{4}\s?\d+)(?:.*Empresario:\s*\d\s*(\S+))?/i.exec(s))){c.ccc=m[1].replace(/\s/g,'');if(m[2])c.cif=m[2].replace(/^0+/,'')}
  else if((m=/Per[ií]odo de Liquidaci[oó]n:\s*(\d\d)\/(\d{4})/i.exec(s))){c.ym=m[2]+'-'+m[1];const t=/trabajadores confirmados:\s*(\d+)/i.exec(s);c.n=t?+t[1]:0}
  else if((m=/Calificador de Liquidaci[oó]n:\s*(L\d+)/i.exec(s)))c.cal=m[1];
  else if((m=/Referencia:.*?Fecha:\s*(\d\d-\d\d-\d{4})/i.exec(s)))c.ref=m[1];
  else if((m=/^CONTINGENCIAS COMUNES\s+([\d.]*\d,\d\d)\s+[\d.]*\d,\d\d$/i.exec(s)))c.bcc=labR(num(m[1]));
  else if((m=/^MECANISMO EQUIDAD INTERGENERACIONAL\s+([\d.]*\d,\d\d)\s+[\d.]*\d,\d\d$/i.exec(s)))c.bmei=labR(num(m[1]));
  else if(/^COMPENSACION IT/i.test(s))c.it=labR(c.it+imp(s));
  else if(/^BONIFICACION FORMACION/i.test(s))c.form=labR(c.form+imp(s));
  else if(/^BONIF/i.test(s))c.bonif=labR(c.bonif+imp(s));
  else if(/^LIQUIDO DE TOTALES/i.test(s)){if(c.ccc&&c.ym)out.push({ym:c.ym,ccc:c.ccc,cal:c.cal||'L00',razon:c.razon,cif:c.cif||'',dat:{n:c.n||0,liq:imp(s),bonif:c.bonif,form:c.form,it:c.it,bcc:c.bcc,bmei:c.bmei,ref:c.ref||'',num:c.num}});c=null}}
 return out}
function labRlc(e,ym){const m=(e.rlc||{})[ym];if(!m)return null;const k=Object.values(m),s=f=>labR(k.reduce((a,x)=>a+(+x[f]||0),0)),cu=Object.keys(m).map(x=>x.split('|')[0]),todas=new Set(Object.values(e.rlc||{}).flatMap(o=>Object.keys(o).map(x=>x.split('|')[0])));
 const exb=labR(k.reduce((a,x)=>a+((+x.bcc>0&&+x.bmei>0&&x.bcc>x.bmei)?x.bcc-x.bmei:0),0));
 return{liq:s('liq'),bonif:s('bonif'),form:s('form'),it:s('it'),n:s('n'),exb,cuentas:[...new Set(cu)],falta:new Set(cu).size<todas.size}}
async function rlcCargar(files){const e=E();if(!e)return;const ok=[],mal=[],otra=new Set();let nu=0,rp=0;
 await Progreso.con('Leyendo RLC',async p=>{let k=0;for(const f of files){await p(100*k++/files.length,f.name);
  try{if(!/\.pdf$/i.test(f.name)){mal.push(f.name+' (solo PDF)');continue}const P=await pdfPaginas(await f.arrayBuffer()),R=rlcLeer(pdfLineasDe(P));if(!R.length){mal.push(f.name+' (no parece un RLC)');continue}
   let n=0;for(const r of R){const cif=typeof tzCif==='function'?tzCif(e):'';if(r.cif&&cif&&r.cif!==cif){otra.add(r.razon);continue}
    const m=((e.rlc??={})[r.ym]??={}),key=r.ccc+(r.cal&&r.cal!=='L00'?'|'+r.cal:'');if(m[key]&&JSON.stringify(m[key])===JSON.stringify(r.dat))rp++;else{m[key]=r.dat;nu++}n++}
   ok.push(f.name+' ('+n+' recibos)')}catch(x){mal.push(f.name+' ('+x.message+')')}}});
 if(nu)save();render();alert('RLC: '+(ok.length?ok.join('; ')+' · '+nu+' nuevos o cambiados'+(rp?', '+rp+' ya estaban':''):'nada cargado')+(otra.size?'\nSaltados por ser de otra empresa: '+[...otra].join(', '):'')+(mal.length?'\nNo reconocidos: '+mal.join(', '):''))}
function rlcBox(e,y){const T=e.rlc||{},ms=Object.keys(T).filter(m=>m.startsWith(y)).sort(),nr=ms.reduce((a,m)=>a+Object.keys(T[m]).length,0),cu=new Set(ms.flatMap(m=>Object.keys(T[m]).map(x=>x.split('|')[0])));
 return'<label class="nomdrop" id="labRlcDrop" for="labRlc"><b>Suelta aquí los RLC de la gestoría (PDF)</b><span>cada recibo es una cuenta de cotización y un mes · el RLC de un mes se paga el mes siguiente · rellena pagos, IT y bonificaciones; lo que escribas manda</span><input type="file" id="labRlc" accept=".pdf" multiple></label>'
 +(nr?'<div class="mut" style="margin:4px 14px 10px">Cargados '+nr+' recibos de '+cu.size+' cuenta(s) de cotización · '+ms.map(m=>LAB_MES[+m.slice(5)-1]).join(', ')+' <button data-lrq="1" style="margin-left:8px">Quitar RLC</button></div>':'<div class="mut" style="margin:4px 14px 10px">Todavía no hay RLC cargados para '+y+'.</div>')}

/* ---- FUNDAE: dos Excel que se alimentan uno del otro (costes comunicados y grupos formativos) ----
   Costes: Código (AAFF/grupo), Denominación, Coste.  Grupos: Id Grupo, AAFF, Grupo, Denominación, inicio, fin.
   Se unen por AAFF/grupo; la bonificación cuenta en el mes de la fecha de fin del grupo. Se guarda en e.fundae = { costes:{k:{den,coste}}, grupos:{k:{id,den,ini,fin,est}} } */
const FU_FECHA=v=>{if(typeof v==='number'){const d=new Date(Date.UTC(1899,11,30)+v*86400000);return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear()}return String(v==null?'':v).trim()};
const FU_ISO=s=>{const m=String(s||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):null};
function labFundae(e,y){const F=e.fundae||{},M={},sin=[];
 for(const[k,c]of Object.entries(F.costes||{})){const g=(F.grupos||{})[k],fin=g&&FU_ISO(g.fin);if(!fin){sin.push({k,den:c.den,coste:c.coste});continue}if(+fin.slice(0,4)!==y)continue;(M[fin.slice(0,7)]??=[]).push({k,den:c.den||g.den,coste:c.coste,fin:g.fin})}
 return{M,sin}}
function fuLeer(hojas){const R={costes:{},grupos:{}};
 for(const rows of hojas){const hr=rows.findIndex(r=>r&&r.some(v=>/^C[oó]digo|Id Grupo|^AAFF/i.test(String(v==null?'':v).trim())));if(hr<0)continue;
  const H=rows[hr].map(v=>String(v==null?'':v).trim()),ix=re=>H.findIndex(h=>re.test(h));
  const iC=ix(/^C[oó]digo/i),iD=ix(/^Denominaci/i),iCo=ix(/Coste/i),iId=ix(/Id Grupo/i),iA=ix(/^AAFF/i),iG=ix(/^Grupo$/i),iI=ix(/inicio/i),iF=ix(/^(Fecha )?fin/i);
  for(const r of rows.slice(hr+1)){if(!r)continue;
   if(iCo>=0&&iC>=0){if(!r[iC])continue;R.costes[String(r[iC]).replace(/\s+/g,'')]={den:String(r[iD]==null?'':r[iD]).trim()||'-',coste:labR(typeof r[iCo]==='number'?r[iCo]:num(r[iCo]))}}
   else if(iA>=0&&iG>=0&&iF>=0){if(r[iA]==null||r[iA]==='')continue;R.grupos[String(r[iA]).trim()+'/'+String(r[iG]).trim()]={id:String(r[iId]!=null?Math.round(+r[iId])||r[iId]:'').trim(),den:String(r[iD]==null?'':r[iD]).trim()||'-',ini:FU_FECHA(r[iI]),fin:FU_FECHA(r[iF]),est:String(r[H.length-1]==null?'':r[H.length-1]).trim()}}}}
 return R}
// Igual que ContaGestión: los listados de la sede de FUNDAE llegan como Excel ANTIGUO (.xls), también se leen .xlsx, .csv y el PDF del listado.
// Devuelve { hojas: [filas…] | null, lineas: [texto…] | null }.
async function fuFilas(f,b){const u=new Uint8Array(b,0,4);
 if(/\.pdf$/i.test(f.name)){const P=await pdfPaginas(b);return{hojas:null,lineas:pdfLineasDe(P)}}
 if(/\.(csv|txt)$/i.test(f.name)){const by=new Uint8Array(b);let t=new TextDecoder('utf-8').decode(by);if(t.includes('\uFFFD'))t=new TextDecoder('windows-1252').decode(by);return{hojas:[t.replace(/^\uFEFF/,'').split(/\r?\n/).map(l=>l.split(';'))],lineas:null}}
 if(u[0]===0xD0&&u[1]===0xCF){if(!window.XLSX)throw new Error('no se ha cargado el lector de Excel antiguo (xlsx.full.min.js)');const wb=window.XLSX.read(b);return{hojas:wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:null,raw:true})),lineas:null}}
 return{hojas:await readXlsx(b,true),lineas:null}}
function fuNif(hojas,lineas){if(lineas){const m=lineas.join('\n').match(/NIF empresa:\s*([A-Z0-9]{9})/i);return m?m[1].toUpperCase():''}
 for(const rows of hojas||[])for(const r of rows){if(r&&/^NIF:?$/i.test(String(r[0]==null?'':r[0]).trim())){const v=r.slice(1).find(x=>x!=null&&String(x).trim());if(v)return String(v).trim().toUpperCase().replace(/[^A-Z0-9]/g,'')}}
 return''}
function fuLeerPdf(lineas){const R={costes:{},grupos:{}};
 for(const l of lineas){const s=String(l==null?'':l).replace(/\s+/g,' ').trim();let m=s.match(/^GRUPO\s+(\d+)\s*\/\s*(\d+)\s+(.+?)\s+(-?[\d.]+,\d{2})$/i);
  if(m){R.costes[m[1]+'/'+m[2]]={den:m[3],coste:labR(num(m[4]))};continue}
  m=s.match(/^(\d{4,})\s+(\d+)\s+(\d+)\s+(.+?)\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}\/\d{1,2}\/\d{4})(?:\s+(\S+))?/);
  if(m)R.grupos[m[2]+'/'+m[3]]={id:m[1],den:m[4],ini:m[5],fin:m[6],est:m[7]||''}}
 return R}
async function fuCargar(files){const e=E();if(!e)return;const ok=[],mal=[];
 await Progreso.con('Leyendo FUNDAE',async p=>{let k=0;for(const f of files){await p(100*k++/files.length,f.name);
  try{const b=await Progreso.leer(f,p,0,40),{hojas,lineas}=await fuFilas(f,b),nif=fuNif(hojas,lineas),mio=typeof tzCif==='function'?tzCif(e):String((e.cfg&&e.cfg.nif)||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
   if(nif&&mio&&nif!==mio){mal.push(f.name+' (es del NIF '+nif+', no de la empresa elegida)');continue}
   const R=lineas?fuLeerPdf(lineas):fuLeer(hojas),nC=Object.keys(R.costes).length,nG=Object.keys(R.grupos).length;
   if(!nC&&!nG){mal.push(f.name+' (no encuentro costes ni grupos formativos)');continue}
   const F=(e.fundae??={costes:{},grupos:{}});Object.assign(F.costes??={},R.costes);Object.assign(F.grupos??={},R.grupos);ok.push(f.name+' ('+[nC?nC+' costes':'',nG?nG+' grupos':''].filter(Boolean).join(', ')+')')}
  catch(x){mal.push(f.name+' ('+x.message+')')}}});
 if(ok.length)save();render();alert('FUNDAE: '+(ok.length?ok.join('; '):'nada nuevo')+(mal.length?'\nNo reconocidos: '+mal.join(', '):''))}
function labDatos(e,y){const cta=labCta(e),pag={},rit={},pagSin={};let hayM=false,hayS=false;
 for(const l of e.mayor||[]){const a=String(l.asiento||'').trim().toUpperCase(),ps=/^(PS|IT)/.test(a);if(!ps&&!((+l.debe||0)>0&&!(+l.haber||0)&&!/^(OD|OH|BI|CF|SS)/.test(a)))continue;if(!casaCta583(cta,String(l.cuenta||'').replace(/\D/g,'')))continue;const ym=String(mes(l.fecha)).slice(0,7);
   // sin sigla PS-: un debe de la cuenta (sin OD-/OH-/BI-/CF-/SS-) es un pago a la Seguridad Social
   if(!ps){pagSin[ym]=labR((pagSin[ym]||0)+(+l.debe||0));hayS=true;continue}hayM=true;
  if(a.startsWith('PS'))pag[ym]=labR((pag[ym]||0)+(+l.debe||0)-(+l.haber||0));else rit[ym]=labR((rit[ym]||0)+(+l.debe||0)+(+l.haber||0))}
 const FU=labFundae(e,y),tex=labTex(e),T={p:0,ss:0,dsn:0,it:0,cur:0,ex:0,d:0};
 const filas=LAB_MM.map((mm,i)=>{const ym=y+'-'+mm,ymP=labSig(ym),N=(e.nom||{})[ym],ss=N?labR(N.ss!=null?N.ss:(+N.tss||0)+(+N.dto||0)):null;
  const rl=labRlc(e,ym),pm=labManual(e,y,mm,'pagos'),pmay=pag[ymP]!==undefined?pag[ymP]:(pagSin[ymP]!==undefined?pagSin[ymP]:null),p=pm!==null?pm:(rl?rl.liq:pmay),pSin=pag[ymP]===undefined&&pagSin[ymP]!==undefined;
  const im=labManual(e,y,mm,'it'),it=rit[ym]!==undefined?-rit[ym]:(im!==null?-Math.abs(im):(rl&&rl.it?-rl.it:0));
  const bm=labManual(e,y,mm,'bonif'),fb=FU.M[ym]?labR(FU.M[ym].reduce((a,x)=>a+x.coste,0)):null,cur=bm!==null?-Math.abs(bm):(rl?(rl.bonif+rl.form?-labR(rl.bonif+rl.form):0):(fb!==null?-Math.abs(fb):0));
  const curC=rl?-labR(rl.bonif):0,curF=labR(cur-curC),xm=labManual(e,y,mm,'exon'),exb=rl?rl.exb:0,ex=xm!==null?Math.abs(xm):labR(exb*tex);
  const dsn=p===null&&ss===null?null:labR((p||0)-(ss||0)),dif=dsn===null?null:labR(dsn-it-cur+ex),ok=dif!==null&&Math.abs(dif)<=LAB_TOL;
  T.p+=p||0;T.ss+=ss||0;T.dsn+=dsn||0;T.it+=it;T.cur+=cur;T.ex+=ex;T.d+=dif||0;
  return{mm,mes:LAB_MES[i],ymP,p,ex,exb,pDeMayor:pag[ymP]!==undefined||pSin,rl,pSin,pmay,pAuto:pm===null&&(!!rl||pmay!==null),chk:pmay!==null&&rl?labR(pmay-rl.liq):null,fchk:rl&&fb!==null&&e.fundae?labR(rl.form-fb):null,ss,dsn,it,itDeMayor:rit[ym]!==undefined,cur,curC,curF,fb,dif,ok,estado:dif===null?'Sin datos':ok?'Cuadra':p===null?'Sin pago':'Descuadra'}});
 return{cta,tex,hayM,hayS,fu:FU,filas,T:{p:labR(T.p),ss:labR(T.ss),dsn:labR(T.dsn),it:labR(T.it),cur:labR(T.cur),ex:labR(T.ex),d:labR(T.d)},hayNom:filas.some(f=>f.ss!==null)}}
/* Cuentas de contrapartida de los asientos propuestos: UNA sola tabla. Para cambiar una cuenta se cambia aquí y los asientos, la nota de debajo y las pruebas la siguen. */
const LAB_CUENTAS={bonif:{c:'740.1',t:'Bonificaciones de cursos FUNDAE',corto:'los cursos FUNDAE'},contr:{c:'642.1',t:'Bonificaciones de contratos',corto:'las bonificaciones de contratos'},exon:{c:'642.1',t:'Exonerados mayores de 65 (art. 152 LGSS)',corto:'los exonerados'},it:{c:'640.1',t:'Compensación IT pago delegado',corto:'la IT'},ajuste:{c:'640.1',t:'Ajuste residual de cotización',corto:'el ajuste residual (Dif. RLC − SS)'}};
const labNotaCuentas=()=>{const g={};Object.values(LAB_CUENTAS).forEach(x=>{(g[x.c]=g[x.c]||[]).push(x.corto)});const un=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a[a.length-1]:a[0];return Object.keys(g).map(c=>un(g[c])+' van a la '+c).join('; ').replace(/^./,m=>m.toUpperCase())+'.'};
/* Asientos a proponer cada mes: solo la regularización (el pago del RLC ya está en la cuenta): 476 (nómina − pago) contra las cuentas de LAB_CUENTAS (Debe si sale negativo). */
function labAsientosMes(f,cta){if(f.dif===null||f.p===null)return[];const L=[],a=(c,t,d,h)=>{const n=labR(d-h);if(Math.abs(n)>=.005)L.push({c,t,d:n>0?n:0,h:n<0?-n:0})};
 a(cta,'Regularización Seg. Social nómina − pago',-f.dsn,0);a(LAB_CUENTAS.bonif.c,LAB_CUENTAS.bonif.t,0,-f.curF);a(LAB_CUENTAS.contr.c,LAB_CUENTAS.contr.t,0,-f.curC);a(LAB_CUENTAS.exon.c,LAB_CUENTAS.exon.t,0,f.ex);a(LAB_CUENTAS.it.c,LAB_CUENTAS.it.t,0,-f.it);
 a(LAB_CUENTAS.ajuste.c,LAB_CUENTAS.ajuste.t,0,-f.dif);return L}
function labAsientos(D,y){const fs=D.filas.filter(f=>f.dif!==null&&f.p!==null);if(!fs.length)return'<div class="mut" style="margin:8px 14px">Sin meses con pago y nómina.</div>';
 const filas=fs.map(f=>labAsientosMes(f,D.cta).map((l,i)=>'<tr'+(i===0?' style="border-top:2px solid #cfd8e3"':'')+'><td class="l">'+(i===0?'<b>'+f.mes.toUpperCase()+'</b>':'')+'</td><td class="l">'+esc(l.c)+'</td><td class="l">'+esc(l.t)+'</td><td>'+(l.d?fmt(l.d):'')+'</td><td>'+(l.h?fmt(l.h):'')+'</td></tr>').join('')).join('');
 return tablaRes(['Mes',['Cuenta','l'],['Concepto','l'],'Debe','Haber'],filas)+'<div class="mut" style="margin:4px 14px 10px">'+labNotaCuentas()+'</div>'}
function vConcLab(e){const y=presYear(e),D=labDatos(e,y);
 const z=v=>Math.abs(v)<.005?'-':fmt(v);
 const inp=(mm,k,v,tit)=>'<input data-lab="'+mm+'|'+k+'" value="'+(v==null?'':esc(String(v).replace('.',',')))+'" placeholder="0,00" title="'+esc(tit)+'" style="width:96px;text-align:right;border:1.5px solid #cfd8e3;border-radius:8px;padding:1px 6px;font:inherit;background:#fff">';
 const cab=['Mes','Seg. Sociales RLC (A)','SS Nómina (B)','IT (C)','Bonificaciones (D)','Exonerados >65 (E)','Dif. RLC − SS (A−B−C−D−E)',['Estado','l']];
  const tipA=f=>{const mes=LAB_MES[+f.ymP.slice(5)-1]+' '+f.ymP.slice(0,4);
   if(f.rl)return'RLC de la gestoría: '+f.rl.cuentas.join(' · ')+' · '+f.rl.n+' trabajadores'+(f.rl.falta?' · FALTA alguna cuenta de cotización':'')+' · '+(f.pmay!==null?'Pagado en el mayor ('+D.cta+', '+mes+'): '+fmt(f.pmay)+(Math.abs(f.chk)>LAB_TOL?' → NO coincide con el RLC':' → coincide'):'Todavía no hay pago en el mayor ('+D.cta+', '+mes+')');
   return(f.pSin?'Debe de la '+D.cta+' sin sigla (pago) en ':'Asientos PS de la '+D.cta+' en ')+mes+' (no hay RLC cargado)'};
 const filas=D.filas.map(f=>{const dm=(((e.ssConc||{})[y]||{})[f.mm]||{});
     const pc=f.pAuto?'<td title="'+esc(tipA(f))+'">'+fmt(f.p)+(f.rl&&(f.rl.falta||(f.chk!==null&&Math.abs(f.chk)>LAB_TOL))?' <span style="color:#d93025">⚠</span>':'')+'</td>':'<td>'+inp(f.mm,'pagos',dm.pagos,'Seguros Sociales de '+LAB_MES[+f.ymP.slice(5)-1]+' '+f.ymP.slice(0,4)+' (sin RLC ni mayor cargado se escriben a mano)')+'</td>';
  const ic=f.itDeMayor?'<td title="Asientos IT de la '+esc(D.cta)+'">'+z(f.it)+'</td>':'<td>'+inp(f.mm,'it',dm.it,'IT que descuenta la gestoría de los trabajadores de ese mes (sale de la compensación IT del RLC)').replace('placeholder="0,00"','placeholder="'+(f.rl&&f.rl.it?fmt(f.rl.it):'0,00')+'"')+'</td>';
  const fl=D.fu.M[y+'-'+f.mm]||[],bc='<td>'+inp(f.mm,'bonif',dm.bonif,f.rl?'Del RLC: bonificaciones de contratos '+fmt(f.rl.bonif)+' + formación continua '+fmt(f.rl.form)+(f.fb!==null?' · FUNDAE: '+fmt(f.fb):'')+'. Escribe un importe para cambiarlo.':fl.length?'De los Excel de FUNDAE: '+fl.map(x=>x.k+' '+x.den+' '+fmt(x.coste)).join(' · ')+'. Escribe un importe para cambiarlo.':'Cursos bonificados (FUNDAE) de ese mes; se escriben en positivo').replace('placeholder="0,00"','placeholder="'+(f.rl?fmt(f.rl.bonif+f.rl.form):f.fb!==null?fmt(f.fb):'0,00')+'"')+'</td>';
  const xc='<td>'+inp(f.mm,'exon',dm.exon,'Exonerados mayores de 65 (art. 152 LGSS): la nómina les cotiza entero y la TGSS solo cobra IT. Auto = base exonerada del RLC '+fmt(f.exb)+' × '+fmt(D.tex*100)+' %. Escribe 0 si ese mes la nómina ya no les cotiza.').replace('placeholder="0,00"','placeholder="'+(f.ex?fmt(f.ex):'0,00')+'"')+'</td>';
  return'<tr><td class="l">'+f.mes.toUpperCase()+' '+y+'</td>'+pc+'<td>'+(f.ss===null?'-':fmt(f.ss))+'</td>'+ic+bc+xc+'<td><b>'+(f.dif===null?'-':fmt(f.dif))+'</b></td><td class="l"><span class="bd '+(f.dif===null?'':f.ok?'g':'r')+'">'+(f.dif===null?'Sin datos':f.ok?'✓ Cuadra':f.estado==='Sin pago'?'✖ Sin pago':'✖ Descuadra')+'</span></td></tr>'}).join('');
 const T=D.T,tot='<tr class="tt"><td class="l"><b>TOTAL</b></td><td><b>'+fmt(T.p)+'</b></td><td><b>'+fmt(T.ss)+'</b></td><td><b>'+z(T.it)+'</b></td><td><b>'+z(T.cur)+'</b></td><td><b>'+z(T.ex)+'</b></td><td><b>'+fmt(T.d)+'</b></td><td></td></tr>';
 const av=[];if(!D.hayM&&!D.hayS)av.push('No hay pagos (debe) ni asientos PS/IT de la cuenta '+D.cta+' en el mayor cargado: los pagos y las IT se pueden escribir a mano (columnas con campo).');
  if(!D.hayM&&D.hayS)av.push('Los pagos se han tomado de los debe de la cuenta '+D.cta+' que no llevan sigla (OD-, OH-, BI-, CF-, SS-). Si alguno no es un pago, ponle su sigla en el extracto.');
 if(!D.hayNom)av.push('Faltan las nóminas del ejercicio (bloque Nóminas).');
  const sRl=labR(D.filas.reduce((x,f)=>x+(f.rl?f.rl.form:0),0)),sFu=labR(D.filas.reduce((x,f)=>x+(f.fb||0),0));if(e.fundae&&Object.keys(e.rlc||{}).length&&Math.abs(sRl-sFu)>LAB_TOL)av.push('La formación continua de los RLC ('+fmt(sRl)+') no coincide con las bonificaciones de FUNDAE del año ('+fmt(sFu)+'). El RLC suele aplicar la bonificación el mes siguiente al del curso, o puede faltar algún recibo.');
     const dm2=D.filas.filter(f=>f.chk!==null&&Math.abs(f.chk)>LAB_TOL).map(f=>f.mes);if(dm2.length)av.push('Lo pagado en el mayor ('+D.cta+') no coincide con el RLC en: '+dm2.join(', ')+'. Pasa el cursor por «Seg. Sociales RLC» para ver las dos cifras.');
const fa=D.filas.filter(f=>f.rl&&f.rl.falta).map(f=>f.mes);if(fa.length)av.push('Faltan cuentas de cotización en el RLC de: '+fa.join(', ')+'.');
 const hay=D.filas.some(f=>f.dif!==null),ok=hay&&D.filas.every(f=>f.dif===null||f.ok);
 return ngTop(e,'CONCILIACIÓN LABORAL','Seguridad Social · pagos, nóminas, IT y bonificaciones')
   +'<details class="card" style="margin:0 18px 10px"><summary><b>¿Cómo funciona esta pantalla?</b></summary><ol style="margin:6px 0 4px 20px;line-height:1.5"><li><b>La idea:</b> la cuenta '+esc(D.cta)+' acumula lo que se debe a la Seguridad Social. Cada mes entra por el haber la Seguridad Social de las nóminas y, al mes siguiente, sale por el debe lo que se paga con el RLC.</li><li><b>Seg. Sociales RLC (A):</b> el líquido del RLC de la gestoría de ese mes, que se paga el mes siguiente. Si no hay RLC cargado, sale de lo pagado en el mayor de la cuenta o lo escribes tú. Si lo pagado en el mayor no coincide con el RLC, sale un aviso.</li><li><b>SS Nómina (B):</b> el total de Seguridad Social de la nómina del mes (bloque Nóminas).</li><li><b>IT (C), Bonificaciones (D) y Exonerados >65 (E):</b> lo que explica la diferencia entre el RLC y la nómina, porque el RLC ya trae descontadas las bonificaciones, la IT y los exonerados. Salen del RLC (suéltalo arriba), de los Excel de FUNDAE o de lo que escribas; lo que escribes manda.</li><li><b>Dif. RLC − SS (A−B−C−D−E):</b> lo que queda sin explicar. Si está dentro de ±'+String(LAB_TOL).replace('.',',')+' € el mes <b>Cuadra</b>; si no, <b>Descuadra</b>.</li><li><b>Asientos a contabilizar:</b> abajo, por mes, el asiento que falta para dejar la cuenta a cero: se baja el saldo de la '+esc(D.cta)+' por lo que no se ha pagado y se lleva a bonificaciones, IT, exonerados y ajuste. El pago del RLC no se propone porque ya está en la cuenta.</li></ol></details>'
  +(av.length?'<div class="mut" style="margin:0 18px 8px;color:#b42318">'+av.map(a=>'⚠ '+esc(a)).join('<br>')+'</div>':'')
  +ngNota('Seg. Sociales RLC (A) − SS Nómina (B) − IT (C) − Bonificaciones (D) − Exonerados >65 (E) = Dif. RLC − SS. A es el líquido del RLC (si no hay, lo pagado en la '+D.cta+' del mes siguiente); C son los asientos IT de la cuenta; D, contratos y cursos de FUNDAE; E, base CC − base MEI del RLC × tipo empresa. En IT y Exonerados, escribe 0 si la nómina de ese mes ya los trae netos. Cuadra dentro de ±'+String(LAB_TOL).replace('.',',')+' €.')
  +'<div style="margin:0 18px 8px">Cuenta de pagos de seguros sociales <input data-labcta="1" value="'+esc(D.cta)+'" style="width:110px;border:1.5px solid #cfd8e3;border-radius:8px;padding:1px 6px;font:inherit;background:#fff"> · Tipo empresa exonerados <input data-labtex="1" value="'+esc(fmt(D.tex*100))+'" style="width:60px;text-align:right;border:1.5px solid #cfd8e3;border-radius:8px;padding:1px 6px;font:inherit;background:#fff"> % <span class="mut">(CC 23,60 + desempleo 5,50 + FOGASA 0,20 + FP 0,60)</span></div>'
  +'<div class="lab2">'+ngCaja('Bonificaciones FUNDAE · '+y,'<label class="nomdrop" id="labDrop" for="labFundae"><b>Suelta aquí los dos Excel de FUNDAE</b><span>costes comunicados y grupos formativos (Excel .xls/.xlsx o PDF), en cualquier orden · se unen por AAFF/grupo y la bonificación va al mes de la fecha de fin del grupo</span><input type="file" id="labFundae" accept=".xlsx,.xls,.csv,.pdf" multiple></label>'+(()=>{const F=e.fundae||{},nc=Object.keys(F.costes||{}).length,ng=Object.keys(F.grupos||{}).length;return nc||ng?'<div class="mut" style="margin:4px 14px 10px">Cargado: '+nc+' costes y '+ng+' grupos · '+(Object.keys(D.fu.M).length?'bonificaciones en '+Object.keys(D.fu.M).sort().map(m=>LAB_MES[+m.slice(5)-1]).join(', '):'ningún grupo termina en '+y)+(D.fu.sin.length?' · <span style="color:#b42318">'+D.fu.sin.length+' coste(s) sin grupo: falta el Excel de grupos o no coincide AAFF/grupo</span>':'')+' <button class="btn" data-luq="1">Quitar FUNDAE</button></div>':''})())
  +ngCaja('RLC de la gestoría · '+y,rlcBox(e,y))+'</div>'
   +ngDos(ngCaja('Conciliación laboral · '+y+'<span style="float:right">'+cfEstado(hay,ok)+'</span>',tablaRes(cab,filas+tot)),
  ngCaja('Asientos a contabilizar · '+y+' (regularización de la '+esc(D.cta)+'; el pago del RLC ya está en la cuenta)',labAsientos(D,y)))
  +ngNota('Las bonificaciones salen de los Excel de FUNDAE (cada mes con su importe en gris); si escribes un importe en un mes, manda el tuyo. Todo se guarda solo en este equipo.')+'</div>'}
nuevoMod('Conciliación laboral',['Conciliación laboral'],(e,t)=>vConcLab(e));
Acc.on('change',ev=>{const t=ev.target,e=E();if(!e||!t)return;
 if(t.id==='labFundae'){const f=[...t.files];t.value='';if(f.length)fuCargar(f);return}
 if(t.id==='labRlc'){const f=[...t.files];t.value='';if(f.length)rlcCargar(f);return}
 if(!t.dataset)return;
 if(t.dataset.labtex!==undefined){const v=t.value.trim();Celdas.guardar(e,['ssConc','tipoEx'],v===''?null:String(Celdas.importe(v)));save();render();return}
 if(t.dataset.labcta!==undefined){Celdas.guardar(e,['ssConc','cta'],t.value.trim()||null);save();render();return}
 if(t.dataset.lab===undefined)return;const[mm,k]=t.dataset.lab.split('|'),y=String(presYear(e)),v=t.value.trim();
 Celdas.guardar(e,['ssConc',y,mm,k],v===''?null:String(Celdas.importe(v)));save();render()});
Acc.on('dragover',ev=>{const z=ev.target.closest&&ev.target.closest('#labDrop');if(z){ev.preventDefault();z.classList.add('over')}});
Acc.on('dragleave',ev=>{const z=ev.target.closest&&ev.target.closest('#labDrop');if(z)z.classList.remove('over')});
Acc.on('drop',ev=>{const z=ev.target.closest&&ev.target.closest('#labDrop');if(!z)return;ev.preventDefault();z.classList.remove('over');const f=[...ev.dataTransfer.files];if(f.length)fuCargar(f)});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-luq]');if(!b)return;const e=E();if(!e||!confirm('¿Quitar los datos de FUNDAE de esta empresa?'))return;delete e.fundae;save();render()});

Acc.on('dragover',ev=>{const z=ev.target.closest&&ev.target.closest('#labRlcDrop');if(z){ev.preventDefault();z.classList.add('over')}});
Acc.on('dragleave',ev=>{const z=ev.target.closest&&ev.target.closest('#labRlcDrop');if(z)z.classList.remove('over')});
Acc.on('drop',ev=>{const z=ev.target.closest&&ev.target.closest('#labRlcDrop');if(!z)return;ev.preventDefault();z.classList.remove('over');const f=[...ev.dataTransfer.files];if(f.length)rlcCargar(f)});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-lrq]');if(!b)return;const e=E();if(!e||!confirm('¿Quitar los RLC de esta empresa?'))return;delete e.rlc;save();render()});
