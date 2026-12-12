/* Importes de las declaraciones presentadas, leídos del PDF de la AEAT (justificante) y pasados a Presentados · Importes.
   Todo local. Solo se rellenan las celdas que están vacías (lo que ya hayas escrito a mano no se pisa) salvo que pulses
   «Pasar a Importes». Lectura copiada de ContaGestión (casillas del impreso por posición y etiqueta) para 111, 115, 123, 180, 190, 193, 200, 202, 232, 303, 349, 583, 592 y A22.
   Cada lectura se comprueba (en el 303: 71 = 66 + 77 − 78); si no cuadra, se avisa en la lista.
   Intrastat: suma de las partidas (importe de factura y masa neta) del PDF de la AEAT. Modelo 200: las hojas del formulario no traen el nombre de las casillas como texto, pero la
   última página (resumen de ingreso o devolución) tiene siempre los mismos huecos: cuota íntegra (00562) y resultado (00621). */
const pdfEsNum=t=>/^-?\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^-?\d+(?:,\d+)?$/.test(String(t).trim());
const pdfR2=n=>Math.round(n*100)/100;
/* Periodo («2026-04», «2026-T1») a partir de la cabecera del modelo: el año y el periodo están en la parte alta de la página */
function pdfPeriodoDe(P){for(const it of P){const y=it.find(i=>/^20\d{2}$/.test(i.t.trim())&&i.y>=600);if(!y)continue;
 const p=it.find(i=>/^(0[1-9]|1[0-2]|[1-4]T|[1-3]P|0A)$/.test(i.t.trim())&&i.x>=480&&i.y>=600&&Math.abs(i.y-y.y)<60);
 if(p){const t=p.t.trim();return y.t.trim()+(t==='0A'?'':'-'+(/T$/.test(t)?'T'+t[0]:t))}}return''}
/* modelos con casillas escritas en el PDF (111, 115, 123): cada casilla = número de 1-2 cifras en una columna que se repite en varias filas;
   su importe es el número de la misma fila más cercano a su derecha */
function pdfCasillas(P){const out={};P.forEach(items=>{
  const cand=items.filter(i=>/^\d{1,2}$/.test(i.t.trim())),al=a=>cand.filter(b=>b!==a&&Math.abs(b.x-a.x)<=2&&Math.abs(b.y-a.y)>4).length;
  let lab=cand.filter(a=>al(a)>=3);
  /* casillas que en su columna solo tienen dos filas (04 y 07 del 123, p. ej.): valen si comparten fila con casillas ya reconocidas */
  lab=lab.concat(cand.filter(a=>!lab.includes(a)&&al(a)>=2&&lab.some(o=>Math.abs(o.y-a.y)<5)));
 for(const l of lab){const sig=lab.filter(o=>o!==l&&Math.abs(o.y-l.y)<5&&o.x>l.x).sort((a,b)=>a.x-b.x)[0],lim=sig?sig.x:l.x+250;
  const v=items.filter(i=>!lab.includes(i)&&Math.abs(i.y-l.y)<6&&i.x>l.x+8&&i.x<lim&&pdfEsNum(i.t)).sort((a,b)=>a.x-b.x)[0];
  if(v&&out[+l.t.trim()]===undefined)out[+l.t.trim()]=num(v.t)}});return out}
const pdfEn=(items,y,xmin)=>{const v=items.find(i=>Math.abs(i.y-y)<4&&i.x>xmin&&pdfEsNum(i.t));return v?num(v.t):undefined};
function pdfImportesPos(modelo,P){
 if(!P||!P.length)return null;const imp={};let aviso='';
 if(modelo==='303'){if(P.length<3)return null;
  const a=P[1],b=P[2],g=(items,y,x=400)=>pdfEn(items,y,x),c66=g(b,530,480);
  const r={res:g(a,29,450),adu:g(b,513,480),comp:g(b,496,480),apl:g(b,479,480),c87:g(b,462,480),liq:g(b,387,480)};
  for(const k in r)if(r[k]!==undefined)imp[k]=r[k];
  if(imp.liq===undefined)return null;
  if(c66!==undefined&&Math.abs(pdfR2(c66+(imp.adu||0)-(imp.apl||0))-imp.liq)>.05)aviso='El resultado (71) no cuadra con 66 + 77 − 78: revisa los importes.'}
 else if(modelo==='111'||modelo==='115'||modelo==='123'){const c=pdfCasillas(P),s=(...k)=>pdfR2(k.reduce((t,x)=>t+(c[x]||0),0)),h=(...k)=>k.some(x=>c[x]!==undefined);
  if(!Object.keys(c).length)return null;
  const mapa=modelo==='111'?{base:[2,5],retN:[3,6],baseP:[8],retP:[9]}:modelo==='115'?{base:[2],ret:[3]}:{based:[4],retd:[7],baser:[5],retr:[8],base:[6],ret:[9]};
  for(const k in mapa)if(h(...mapa[k]))imp[k]=s(...mapa[k]);
  const tot=modelo==='111'?c[28]:modelo==='115'?c[5]:c[10]??c[11];
  if(tot!==undefined){const ret=modelo==='111'?s(3,6,9,12,15,18,21,24,27):modelo==='115'?s(3):s(9);if(Math.abs(ret-tot)>.05&&modelo==='111')aviso='La suma de retenciones no cuadra con la casilla 28: revisa los importes.'}}
  else if(modelo==='200'){const r=pdf200(P);if(!r)return null;Object.assign(imp,r.imp);aviso=r.aviso}
  else if(modelo==='INT'){const r=pdfIntrastat(P);if(!r)return null;Object.assign(imp,r.imp);aviso=r.aviso;if(r.per)imp._per=r.per}
  else if(modelo==='349'){const v=pdfEn(P[1]||[],481,480);if(v===undefined)return null;imp.imp=v}
 else return null;
 return Object.keys(imp).length?{imp,aviso}:null}
/* ---- Lectura copiada de ContaGestión (lectores.js · casillasPDF / valoresPresentado / cabeceraPresentado): sirve para cualquier modelo ---- */
const pdfMONEY=/^-?\d{1,3}(?:\.\d{3})*,\d{2}$/,pdfENT=/^\d{1,7}$/,pdfMON='(-?\\d{1,3}(?:\\.\\d{3})*,\\d{2,3})';
const pdfRN=x=>Math.round(x*100)/100+0;
/* casillas del impreso: pares «casilla importe» en la misma línea, cabecera de casillas con los importes debajo, pares seguidos (180, 190, 193) y las variantes de las impresiones antiguas */
function pdfCasillasCG(P){const cas={},poner=(k,v)=>{if(cas[k]===undefined)cas[k]=num(v)};
 /* dos pasadas: filas por tramos de 3 puntos (como ContaGestión) y, para lo que quede sin leer, filas por cercanía de 4 puntos (la casilla y su etiqueta pueden salir algo desalineadas) */
 for(const modo of[0,1])for(const pg of P){const items=pg.filter(i=>String(i.t).trim()).map(i=>({x:i.x,y:i.y,str:i.t}));let L;
  if(!modo){const filas=new Map();for(const it of items){const k=Math.round(it.y/3);if(!filas.has(k))filas.set(k,[]);filas.get(k).push(it)}L=[...filas.entries()].sort((a,b)=>b[0]-a[0]).map(([,v])=>v.sort((a,b)=>a.x-b.x))}
  else{const rows=[];for(const it of items.slice().sort((a,b)=>b.y-a.y)){const r=rows[rows.length-1];if(r&&r.y-it.y<=4)r.its.push(it);else rows.push({y:it.y,its:[it]})}L=rows.map(r=>r.its.sort((a,b)=>a.x-b.x))}
  L.forEach((its,i)=>{const sig=L[i+1],ss=its.map(x=>x.str.trim()).filter(Boolean);
   const textoAntes=x=>/[A-Za-zÁ-ú]/.test(its.slice(0,its.indexOf(x)).map(y=>y.str).join(''));
   const cabs=its.filter(x=>/^\d{1,5}$/.test(x.str.trim())&&its.indexOf(x)>0&&/\.{3,}|\s{2,}|[A-Za-zÁ-ú]/.test(its.slice(0,its.indexOf(x)).map(y=>y.str).join('')));
   its.forEach((x,j)=>{const n=its[j+1];if(/^\d{1,5}$/.test(x.str.trim())&&n&&pdfMONEY.test(n.str.trim())&&textoAntes(x))poner(x.str.trim(),n.str.trim())});
   const cs=cabs.filter(x=>textoAntes(x));
   if(cs.length&&sig){const vals=sig.filter(x=>pdfMONEY.test(x.str.trim())||(cs.length>1&&pdfENT.test(x.str.trim())));
    if(vals.length&&!sig.some(x=>/[A-Za-zÁ-ú]/.test(x.str))){
     if(vals.length===cs.length)vals.forEach((v,k)=>poner(cs[k].str.trim(),v.str.trim()));
     else vals.forEach(v=>{const c=cs.reduce((m,x)=>Math.abs(x.x-v.x)<Math.abs(m.x-v.x)?x:m);poner(c.str.trim(),v.str.trim())})}}
   const tk=its.map(x=>x.str.trim()).join(' ').split(/\s+/).filter(Boolean);
   if(tk.length>=4&&tk.length%2===0&&tk.every((x,k)=>k%2===0?/^\d{2,5}$/.test(x):pdfMONEY.test(x)||pdfENT.test(x))&&tk.filter((_,k)=>k%2===0).every((x,k,a)=>!k||+x>+a[k-1]))for(let k=0;k<tk.length;k+=2)poner(tk[k],tk[k+1]);
   const ult=its[its.length-1]&&its[its.length-1].str.trim();
   if(ult&&/^\d{2,3}$/.test(ult)&&its.length>=2&&!its.some(x=>pdfMONEY.test(x.str.trim()))&&sig&&sig.length>=2){const u=sig[sig.length-1].str.trim(),antes=sig[sig.length-2].str.trim();
    if(pdfMONEY.test(u)&&!/^\d{1,3}$/.test(antes)&&sig.some(x=>/[A-Za-zÁ-ú]/.test(x.str)))poner(ult,u)}
   if(ss.length===1&&/^\d{1,3}$/.test(ss[0])&&sig&&sig.some(x=>/[A-Za-zÁ-ú]/.test(x.str))){const u=sig[sig.length-1].str.trim();if(pdfMONEY.test(u)||pdfENT.test(u))poner(ss[0],u)}})}
 return cas}
/* columnas de Presentados · Importes según el modelo */
function pdfValoresCG(modelo,cas,texto){const n={};for(const[k,v]of Object.entries(cas))n[+k]=v;
 const g=(...ks)=>{const x=ks.filter(k=>n[k]!==undefined);return x.length?pdfRN(x.reduce((a,k)=>a+n[k],0)):undefined},out={},pon=(c,v)=>{if(v!==undefined)out[c]=v},lineas=String(texto).split('\n').map(l=>l.trim());
 if(modelo==='111'){pon('base',g(2,5));pon('retN',g(3,6));pon('baseP',g(8));pon('retP',g(9))}
 else if(modelo==='115'||modelo==='180'){pon('base',g(2)??0);pon('ret',g(3)??0)}
 else if(modelo==='190'){pon('base',g(2)??0);pon('retN',g(3)??0)}
 else if(modelo==='193'){pon('base',g(2)??0);pon('ret',g(3)??0)}
 else if(modelo==='123'){pon('based',g(4));pon('baser',g(5));pon('base',g(6));pon('retd',g(7));pon('retr',g(8));pon('ret',g(9))}
 else if(modelo==='303'){pon('res',g(46));pon('adu',g(77));pon('comp',g(110));pon('apl',g(78));pon('c87',g(87)??(n[110]!==undefined?pdfRN(n[110]-(n[78]??0)):undefined));pon('liq',g(71))}
 else if(modelo==='349'){pon('imp',g(2));pon('rect',g(4)??(n[2]!==undefined?0:undefined));
  const i0=lineas.findIndex(l=>/^Operador 1$/.test(l)),iR=lineas.findIndex((l,i)=>i>i0&&/rectificaci[oó]n|rectificada/i.test(l)&&!/^Operador/.test(l)),blq=[];let cur=null;
  for(const l of lineas.slice(i0<0?lineas.length:i0,iR<0?lineas.length:iR)){if(/^Operador \d+$/.test(l)){cur=[];blq.push(cur);continue}if(cur&&!/Código país|A cumplimentar|Datos del operador|^---/.test(l))cur.push(l)}
  const sum={E:0,A:0,S:0,I:0};let hay=false;
  for(const b of blq){const txt=b.join(' '),m=[...txt.matchAll(new RegExp(pdfMON,'g'))].pop();
   const c=((/(?:^|\s)([EASI])\s+-?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s|$)/.exec(txt)||b.map(x=>/^([EASI])$/.exec(x)).find(Boolean)||b.map(x=>/^[A-Z]{2}\s+([EASI])$/.exec(x)).find(Boolean)||[...txt.matchAll(/(?:^|\s)([EASI])(?=\s|$)/g)].pop()||[])[1]);
   if(m&&c){sum[c]+=num(m[1]);hay=true}}
  if(hay)for(const c of 'EASI')pon(c,pdfRN(sum[c]))}
 else if(modelo==='232'){const re=/\s\d{2}\s+([IP])\s+\w{1,3}\s+(-?\d{1,3}(?:\.\d{3})*,\d{2})$/;let ing=0,pag=0,nr=0;
  for(const l of lineas){const m=re.exec(l);if(m){nr++;if(m[1]==='I')ing+=num(m[2]);else pag+=num(m[2])}}
  if(nr){pon('ing',pdfRN(ing));pon('pag',pdfRN(pag));pon('nreg',nr)}}
 else if(modelo==='200'){pon('cuota',g(562));pon('res',g(1586)??g(621))} /* resultado = 01586 «Resultado de la autoliquidación» (en los impresos completos, p. ej. 2022, la 00621 es «Otras variaciones» del patrimonio neto; en el resumen coinciden) */
 else if(modelo==='202'){pon('res',g(34)??g(3)??0)}
 else if(modelo==='583'){const re=new RegExp('^\\d+\\s+\\d+\\s+\\d+\\s+'+pdfMON+'\\s+'+pdfMON+'\\s+(\\d+,\\d+)\\s+'+pdfMON+'\\s+'+pdfMON+'\\s+'+pdfMON+'$');let t=null;
  for(const l of lineas){const m=re.exec(l);if(m){t??={base:0,cuota:0,pagos:0,res:0};t.base+=num(m[2]);t.cuota+=num(m[4]);t.pagos+=num(m[5]);t.res+=num(m[6])}}
  if(t)Object.entries(t).forEach(([c,v])=>pon(c,pdfRN(v)))}
 else if(modelo==='A22'){const T=/Totales:\s*(\d+)\s+([\d.]+)\s+(-?\d{1,3}(?:\.\d{3})*,\d{2})\s+(\d+)\s+([\d.]+)\s+(-?\d{1,3}(?:\.\d{3})*,\d{2})/.exec(String(texto)),I=/Importe\s+total:\s*(-?\d{1,3}(?:\.\d{3})*,\d{2})/i.exec(String(texto));
  if(T){pon('sop',num(T[3]));pon('qV',+T[4]);pon('kgV',pdfRN(+T[5]));pon('imp',num(T[6]))}if(I)pon('imp',num(I[1]))}
 else if(modelo==='592'){let t=null;
  for(const l of lineas){if(!/^\d+\s+\S+\s+\D+\s-?\d/.test(l))continue;const v=[...l.matchAll(/-?\d{1,3}(?:\.\d{3})*,\d{2,3}/g)].map(m=>num(m[0]));if(v.length<4)continue;t??={kg:0,base:0,cuota:0,ded:0,tot:0};t.kg+=v[0];t.base+=v[1];t.cuota+=v[3];t.ded+=v[4]??0;t.tot+=v.length>=6?v[v.length-1]:v[3]-(v[4]??0)}
  if(t)Object.entries(t).forEach(([c,x])=>{if(c!=='tot')pon(c,pdfRN(x))});
  const i=lineas.findIndex(l=>/Total a ingresar/i.test(l)),m=i>=0&&new RegExp(pdfMON+'\\s*$').exec(lineas[i]),ii=lineas.map(l=>/^Importe Ingreso:\s*(-?\d{1,3}(?:\.\d{3})*,\d{2})/.exec(l)).find(Boolean);
  if(m&&t&&Math.abs(num(m[1])-t.tot)<.01)pon('res',num(m[1]));else if(ii)pon('res',num(ii[1]));else if(t)pon('res',pdfRN(t.tot))}
 if(!Object.keys(out).length&&/NEGATIVA|SIN ACTIVIDAD|RESULTADO CERO/i.test(String(texto))){
  const CEROS={111:['base','retN','baseP','retP'],123:['based','baser','base','retd','retr','ret'],303:['res','adu','comp','apl','c87','liq'],349:['imp','rect'],583:['base','cuota','pagos','res'],592:['kg','base','cuota','ded','res'],115:['base','ret'],180:['base','ret'],190:['base','retN'],193:['base','ret']};
  (CEROS[modelo]||[]).forEach(c=>{out[c]=0})}
 return out}
const pdfImportesCG=(modelo,P)=>pdfValoresCG(modelo,pdfCasillasCG(P),pdfLineasDe(P).join('\n'));
/* Importes del PDF: la lectura de ContaGestión (casillas por posición y etiqueta) sirve para cualquier modelo; la lectura anterior por posición se mantiene para
   Intrastat (suma de partidas), y completa al 123 y al 200 (casillas sin importe = 0). Cada lectura se comprueba y, si no cuadra, se avisa. */
function pdfImportes(modelo,P){if(!P||!P.length)return null;
 const pos=pdfImportesPos(modelo,P);if(modelo==='INT')return pos;
 const cas=pdfCasillasCG(P);let cg={};try{cg=pdfValoresCG(modelo,cas,pdfLineasDe(P).join('\n'))}catch(e){cg={}}
  /* 200: la casilla del resultado se lee solo en la(s) página(s) de «Líquido a ingresar o a devolver» / «Resultado de la autoliquidación»: en los impresos completos el mismo número (00621) se repite en el estado de cambios del patrimonio neto con otro importe */
  if(modelo==='200'){try{const Pl=P.filter(pg=>/ingresar o a devolver|Resultado de la autoliquidaci/i.test(pg.map(i=>i.t).join(' ')));if(Pl.length){const c2=pdfCasillasCG(Pl),r=c2['01586']??c2['00621']??c2[1586]??c2[621];if(r!==undefined)cg.res=r}}catch(e){}}
 const imp=['123','200','111','115'].includes(modelo)&&pos?{...pos.imp,...cg}:cg;let aviso=pos&&pos.aviso||'';
 if(modelo==='303'){aviso='';if(cas[66]!==undefined&&imp.liq!==undefined&&Math.abs(pdfR2(cas[66]+(imp.adu||0)-(imp.apl||0))-imp.liq)>.05)aviso='El resultado (71) no cuadra con 66 + 77 − 78: revisa los importes.'}
 return Object.keys(imp).length?{imp,aviso}:null}
/* Modelo 200: página-resumen del final del PDF (hueco fijo, sin etiquetas): resultado a ingresar (+) o a devolver (−) = 00621, a la altura 591 y con el 0,00 de pie a la 116;
   cuota íntegra = 00562, a la altura 615 a la izquierda (no sale si la base imponible no es positiva: entonces es 0). Si el PDF trae el importe de ingreso o de devolución, se comprueba. */
function pdf200(P){const mon=t=>/^-?\d{1,3}(?:\.\d{3})*,\d{2}$/.test(String(t).trim());
 for(let k=P.length-1;k>=0&&k>=P.length-4;k--){const it=P[k].filter(i=>mon(i.t)),en=(y,x0,x1)=>it.find(i=>Math.abs(i.y-y)<3&&i.x>=x0&&i.x<=x1);
  const res=en(591,430,520),pie=en(116,480,520);if(!res||!pie)continue;
  const cu=en(615,215,262),ing=en(189,150,262),dev=en(513,440,520),r=num(res.t),imp={cuota:cu?num(cu.t):0,res:r};let aviso='';
  if(ing&&Math.abs(num(ing.t)-r)>.005)aviso='El importe a ingresar del PDF no coincide con el resultado leído: revisa los importes.';
  if(dev&&Math.abs(num(dev.t)+r)>.005)aviso='El importe a devolver del PDF no coincide con el resultado leído: revisa los importes.';
  return{imp,aviso}}
 return null}
/* Intrastat (consulta detallada de la AEAT): cada partida trae «7. Num. Partida», «16. Masa Neta» y «18. Importe Factura»; los pies de página repiten
   la última línea, por eso se cuenta cada partida una sola vez. Flujo E = expediciones, I = introducciones. */
function pdfIntrastat(P){const L=pdfLineasDe(P),imp={},part={};let flujo='',per='',cur='',max=0;
 for(const l of L){let m;
  if((m=l.match(/Flujo:\s*([EI])\b/)))flujo=flujo||m[1];
  if((m=l.match(/Periodo:\s*(\d{2})\s+(\d{4})/)))per=per||m[2]+'-'+m[1];
  if((m=l.match(/Num\.\s*Partida:\s*(\d+)/)))cur=m[1];
  if((m=l.match(/\b(\d{4})\|/g)))for(const x of m)max=Math.max(max,+x.slice(0,4));
  if(cur&&(m=l.match(/16\.\s*Masa Neta:\s*(-?[\d.,]+)/)))(part[cur]??={}).kg=num(m[1]);
  if(cur&&(m=l.match(/18\.\s*\*?Importe Factura:\s*(-?[\d.,]+)/)))(part[cur]??={}).imp=num(m[1])}
 const ks=Object.keys(part);if(!flujo||!ks.length)return null;
 const imps=pdfR2(ks.reduce((t,k)=>t+(part[k].imp||0),0)),kg=pdfR2(ks.reduce((t,k)=>t+(part[k].kg||0),0));
 if(flujo==='E'){imp.exp=imps;imp.kgE=kg}else{imp.int=imps;imp.kgI=kg}
 return{imp,per,aviso:max&&max!==ks.length?'El PDF lista '+max+' partidas y se han leído '+ks.length+': revisa los importes.':''}}
/* escribe los importes leídos en e.pres; sin «forzar» solo en celdas vacías. Devuelve cuántas ha escrito. */
/* columna de Presentados · Importes donde va un PDF: los anuales al año («2025-A»); el 583 0A del ejercicio anterior (se presenta al año siguiente) a «0A» del ejercicio en que se presenta */
function pdfClave(d){if(d.modelo==='583'){const m=/^(\d{4})-0A$/.exec(d.per);if(m)return(+m[1]+1)+'-0A'}return /^\d{4}$/.test(d.per)&&MODELOS[d.modelo].cols?String(d.per)+'-A':d.per}
/* 583: «Ejercicio:2024 Periodo: 0A» o «3T» del texto del justificante → «2024-0A» / «2025-T3» */
function pdf583Per(tx){const m=/Ejercicio:?\s*(20\d{2})\s+Per[ií]odo:?\s*(0A|[1-4]T)/i.exec(String(tx));return m?m[1]+'-'+(m[2].toUpperCase()==='0A'?'0A':'T'+m[2][0]):''}
function pdfAplicar(e,d,forzar){if(!d.imp||!d.modelo||!d.per||!MODELOS[d.modelo])return 0;let n=0;const ks=[];
  const per=pdfClave(d);
  if(d.modelo==='INT'&&!perList(e,+String(per).slice(0,4)).includes(per))return 0;
  const t=((e.pres??={})[d.modelo]??={})[per]??={};
 for(const k in d.imp)if(k[0]!=='_'&&MODELOS[d.modelo].cols.some(c=>c[0]===k)&&(forzar||t[k]===undefined||t[k]===null)){t[k]=d.imp[k];n++;ks.push(k)}
 d.apk=[...new Set([...(d.apk||[]),...ks])];
 return n}
/* al quitar un PDF: se retiran de Presentados · Importes los importes que él había pasado (solo los que siguen valiendo lo mismo: lo que hayas corregido a mano se queda) */
function pdfRetirar(e,d){if(!d||!d.imp||!d.modelo||!d.per||!MODELOS[d.modelo]||!e.pres||!e.pres[d.modelo])return 0;
 const per=pdfClave(d),t=e.pres[d.modelo][per];if(!t)return 0;
 const otros=(e.pdf||[]).filter(x=>x.id!==d.id&&x.modelo===d.modelo&&x.per===d.per&&x.imp);let n=0;
 for(const k in d.imp){if(k[0]==='_'||(d.apk&&!d.apk.includes(k)))continue;if(t[k]===d.imp[k]&&!otros.some(o=>o.imp[k]!==undefined)){delete t[k];n++}}
 if(!Object.keys(t).length)delete e.pres[d.modelo][per];if(!Object.keys(e.pres[d.modelo]).length)delete e.pres[d.modelo];
 return n}
const pdfResumenImp=d=>d.imp&&MODELOS[d.modelo]?Object.keys(d.imp).filter(k=>k[0]!=='_').map(k=>{const c=MODELOS[d.modelo].cols.find(x=>x[0]===k);return c?c[1]+' '+fmt(d.imp[k]):''}).filter(Boolean).join(' · '):'';
