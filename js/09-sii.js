const pct=x=>Math.round(x*10000)/100,normF=s=>String(s||'').toUpperCase().replace(/\s+/g,'');
function splitCSV(text){const ls=text.replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim());const dl=[';','\t',','].reduce((a,c)=>ls[0].split(c).length>ls[0].split(a).length?c:a,';');
 return ls.map(l=>{const o=[];let c='',q=false;for(const ch of l){if(ch=='"')q=!q;else if(ch===dl&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o})}
function parseSII(text,tipo){
 const R=splitCSV(text),h=R[0].map(x=>x.trim()),ix=n=>h.indexOf(n),sx=p=>h.findIndex(x=>x.startsWith(p));
 const cFac=sx('Nº Serie'),cEj=ix('Ejercicio'),cPe=ix('Periodo'),cF=ix(tipo==='E'?'Fecha Expedición':'Fecha Registro Contable'),cCl=ix('Clave de Régimen Especial'),cEs=ix('Estado Cuadre');
 const L={},add=(re,key)=>h.forEach((n,i)=>{const m=n.match(re);if(m)(L[m[1]+'|'+m[2]]??={})[key]=i});
 let ns=[],ne={};
 if(tipo==='E'){const B='(Servicio|Bienes)';add(new RegExp('^\\('+B+'\\) Tipo Impositivo\\(%\\) (\\d+)$'),'ti');add(new RegExp('^\\('+B+'\\) Base Imponible (\\d+)$'),'b');add(new RegExp('^\\('+B+'\\) Cuota Repercutida (\\d+)$'),'q');
  add(new RegExp('^\\('+B+'\\) Cuota Recargo Equivalencia (\\d+)$'),'rc');add(new RegExp('^\\('+B+'\\) Base Imponible Sujeta / Exenta (\\d+)$'),'eb');add(new RegExp('^\\('+B+'\\) Causa Exenta (\\d+)$'),'ec');
  h.forEach((n,i)=>{if(/Importe no sujeto/.test(n))ns.push(i);const m=n.match(/^\((Servicio|Bienes)\) Tipo No Exenta/);if(m)ne[m[1]]=i})}
 else{const B='(NO ISP|ISP)';add(new RegExp('^\\('+B+'\\) Tipo Impositivo(?:\\(%\\))?(\\d+)$'),'ti');add(new RegExp('^\\('+B+'\\) Base Imponible(\\d+)$'),'b');add(new RegExp('^\\('+B+'\\) Cuota Soportada(\\d+)$'),'q');add(/^\((NO ISP)\) Bien Inversi.n(\d+)$/,'bi')}
 return R.slice(1).map(r=>{const g=i=>i>=0?(r[i]??'').trim():'',bk={},ad=(k,b,q)=>{const x=bk[k]??=[0,0];x[0]+=b;x[1]+=q};
  for(const [k,o] of Object.entries(L)){const blk=k.split('|')[0],tp=g(o.ti),b=g(o.b),q=g(o.q);
   if(tipo==='E'){if(b!==''||q!=='')ad(ne[blk]!==undefined&&g(ne[blk])==='S2'?'S2':'T:'+num(tp),num(b),num(q));if(g(o.rc)!=='')ad('RC',0,num(g(o.rc)));if(g(o.eb)!=='')ad('E:'+g(o.ec),num(g(o.eb)),0)}
   else if(b!==''||q!==''){const n=num(tp);ad(blk==='ISP'?'ISP:'+n:g(o.bi)==='S'?'BI:'+n:n>0?'T:'+n:'Z',num(b),num(q))}}
  if(tipo==='E')ns.forEach(i=>{if(g(i)!=='')ad('N',num(g(i)),0)});
  return{fac:g(cFac),per:g(cEj)+'-'+g(cPe).padStart(2,'0'),fecha:g(cF),clave:g(cCl),cuadre:g(cEs),bk}});
}
function libroKey(code,tipo){const c=CODES[code];if(!c)return'X:'+code;
 if(tipo==='E'){if(code==='R.NC.EX')return'E:E1';if(code==='R.EX')return'E:E2';if(code==='R.UE')return'E:E5';if(code==='R.ISP')return'S2';if(code==='R.NAC.NS'||code==='R.UE.S')return'N';if(c.g===GR.re)return'RC';if(c.g===GR.rg)return'T:'+pct(c.t);return'X:'+code}
 if(c.g===GR.rg||Fam.dua(c.g))return'T:'+pct(c.t);if(c.g===GR.bi)return'BI:'+pct(c.t);if(c.g===GR.isp||Fam.intra(c.g))return'ISP:'+pct(c.t);if(c.g===GR.exe||c.g===GR.nsuj)return'Z';return'X:'+code}
function libroInv(e,tipo){const M={};
 e.libro.filter(inP).forEach(r=>{const c=CODES[r.codigo];if(r.codigo==='R.UE.VA')return; /* anticipos intracomunitarios: no van al SII */if(r.codigo==='S.NAC.NS'&&espejoNS(e,r))return;
  if(tipo==='E'){if(r.libro!=='R'||SIGNO_R.has(r.codigo)||isRet(r.codigo)||(c&&c.t<0))return}
  else if(r.libro!=='S'||isRet(r.codigo)||(c&&c.t<0))return;
  const x=M[normF(r.factura)]??={fac:r.factura,fecha:r.fecha,cod:new Set(),bk:{}},k=libroKey(r.codigo,tipo),y=x.bk[k]??=[0,0];x.cod.add(r.codigo);y[0]+=k==='RC'?0:r.base;y[1]+=r.cuota;if(r.codigo==='R.NAC.NS')x.ns=(x.ns||0)+ +r.base});
 return M}
/* S.NAC.NS que es el espejo de otra línea con IVA de la misma factura y base: no cuenta dos veces */
const espejoNS=(e,n)=>(e.libro||[]).some(c=>c!==n&&c.factura===n.factura&&c.asiento===n.asiento&&c.codigo!=='S.NAC.NS'&&!isRet(c.codigo)&&Math.abs(+c.cuota||0)>.005&&Math.abs((+c.base||0)-(+n.base||0))<.01);
/* reglas de ContaGestión sobre el resultado: el mismo número escrito de otra forma se empareja si coinciden los importes, y una factura a cero que solo está en un lado no cuenta */
function siiParejas(L,S){
 const suelto=f=>String(f||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^0+(?=.)/,''),t=o=>[sum(Object.values(o.bk),v=>v[0]),sum(Object.values(o.bk),v=>v[1])];
 const libres=new Map();for(const k in S)if(!L[k]){const q=suelto(k);if(q)(libres.get(q)||libres.set(q,[]).get(q)).push(k)}
 for(const k of Object.keys(L)){if(S[k])continue;const c=libres.get(suelto(k));if(!c)continue;const[a,b]=t(L[k]),i=c.findIndex(x=>{const[y,z]=t(S[x]);return Math.abs(a-y)<=.1&&Math.abs(b-z)<=.1});if(i<0)continue;const x=c.splice(i,1)[0];L[x]=L[k];delete L[k]}
 for(const[A,B]of[[L,S],[S,L]])for(const k of Object.keys(A)){if(B[k])continue;const[a,b]=t(A[k]);if(Math.abs(a)<.01&&Math.abs(b)<.01)delete A[k]}}
/* La base no sujeta (R.NAC.NS) el SII a veces no la lleva en base imponible: se descuenta solo si así la factura cuadra */
function siiSinNs(L,S){
 const t=o=>sum(Object.values(o),v=>v[0]);
 for(const k of Object.keys(L)){const x=L[k],s=S[k];if(!s)continue;if(x.bk.RC){const q=o=>sum(Object.values(o),v=>v[1]),d=q(x.bk)-q(s.bk);if(Math.abs(d)>.1&&Math.abs(d-x.bk.RC[1])<=.1)delete x.bk.RC /* el SII de esta factura no trae la cuota del recargo */}if(!x.ns||!x.bk.N)continue;const sb=t(s.bk),lb=t(x.bk);if(Math.abs(lb-sb)>.1&&Math.abs(lb-x.ns-sb)<=.1){x.bk.N=[x.bk.N[0]-x.ns,x.bk.N[1]];if(!x.bk.N[0]&&!x.bk.N[1])delete x.bk.N}}}
function cruzar(e,tipo){
 const L=libroInv(e,tipo),S={};(e.sii?.[tipo]||[]).filter(s=>!ui.per||perK(s.per)===ui.per).forEach(s=>{const k=normF(s.fac),p=S[k];if(!p){S[k]=s;return}const bk={};for(const o of[p.bk,s.bk])for(const[c,v]of Object.entries(o)){const y=bk[c]??=[0,0];y[0]+=v[0];y[1]+=v[1]}S[k]={...p,bk,cuadre:p.cuadre===s.cuadre?p.cuadre:'No contrastable'}}); /* misma factura declarada dos veces (p. ej. dos proveedores con el mismo nº): se suman, igual que en el libro */
 siiParejas(L,S);const tot=o=>[sum(Object.values(o),v=>v[0]),sum(Object.values(o),v=>v[1])];siiSinNs(L,S);
 return[...new Set([...Object.keys(L),...Object.keys(S)])].map(k=>{const l=L[k],s=S[k];let est,why=[];
  if(l&&!s)est='Solo en libro';else if(!l&&s)est='Solo en SII';else{
   const all=[...new Set([...Object.keys(l.bk),...Object.keys(s.bk)])],[lb,lq]=tot(l.bk),[sb,sq]=tot(s.bk);
   const imp=fuera(lb-sb)||fuera(lq-sq);
   const dif=all.filter(x=>x!=='Z'&&(fuera((l.bk[x]||[0,0])[0]-(s.bk[x]||[0,0])[0])||fuera((l.bk[x]||[0,0])[1]-(s.bk[x]||[0,0])[1])));
   const ce=tipo==='E'?(l.cod.has('R.EX')?'02':'01'):'',cm=ce&&s.clave&&s.clave!==ce;
   if(dif.length)why.push('Clasificación o importes distintos en: '+dif.map(x=>dsc({[x]:[0,0]}).split(' · ')[0]).join(', '));if(cm)why.push('Clave de régimen declarada '+s.clave+', debería ser '+ce);
   est=imp?'Dif. de importe':(dif.length||cm)?'Mal declarada':'Correcta'}
  return{k,l,s,est,why}})}
const dsc=bk=>Object.entries(bk||{}).map(([k,v])=>{const[a,b]=k.split(':');return({T:'Sujeta '+b+' %',BI:'Bien de inversión '+b+' %',ISP:'ISP '+b+' %',E:'Exenta, causa '+b,S2:'Inversión sujeto pasivo',N:'No sujeta',RC:'Recargo de equivalencia',Z:'Sin cuota',X:'Código '+b}[a]||k)+' · base '+fmt(v[0])+' · cuota '+fmt(v[1])}).join('<br>');
function vSII(e){
 const tp=ui.siiT||'E',fl=ui.siiF||'todas',lib=fl==='libro',R=cruzar(e,tp),n=x=>R.filter(r=>r.est===x).length,solo=n('Solo en SII')+n('Solo en libro');
 const rows=R.filter(r=>fl==='todas'||(fl==='imp'&&r.est==='Dif. de importe')||(fl==='mal'&&r.est==='Mal declarada')||(fl==='solo'&&r.est.startsWith('Solo'))||(fl==='noc'&&r.s&&r.s.cuadre!=='Contrastada')).sort((a,b)=>(a.est==='Correcta')-(b.est==='Correcta')||a.k.localeCompare(b.k));
 const chip=(a,v,t)=>`<span class="ch ${v===t?'on':''}" data-${a}="${t}">`,F=[['libro','Libro SII'],['todas','Todas'],['imp','Dif. de importe'],['mal','Mal declaradas'],['solo','Solo en un lado'],['noc','No contrastadas']];
 const bc={Correcta:'g','Dif. de importe':'y','Mal declarada':'r','Solo en SII':'r','Solo en libro':'r'};
 return`<div class="row"><span class="ch ${tp==='E'?'on':''}" data-sii-t="E">Emitidas</span><span class="ch ${tp==='R'?'on':''}" data-sii-t="R">Recibidas</span><span style="margin-left:auto"></span><input type="file" id="siiFile" accept=".csv,.txt" multiple></div>
 <div class="mut">Libros agregados IVA del SII (CSV de emitidas y de recibidas). Puedes elegir varios a la vez: emitidas o recibidas se reconoce por el nombre del archivo o por sus columnas. Cruce por número de factura. El cruce usa solo importes y claves; en «Libro SII» el CSV se guarda tal cual, también con NIF y nombres, solo en este equipo. ${tp==='R'?'En recibidas no se cruzan importaciones (S.EX.*) ni DUA.':''}</div>
 ${lib?'':`<div class="k"><div><small>Facturas cruzadas</small><b>${R.length}</b></div>${kpi('Correctas',n('Correcta'),'','gn')}${kpi('Dif. de importe',n('Dif. de importe'),'',n('Dif. de importe')?'rd':'gn')}${kpi('Mal declaradas',n('Mal declarada'),'',n('Mal declarada')?'rd':'gn')}${kpi('Solo en un lado',solo,'',solo?'rd':'gn')}</div>`}
 <div class="row">${F.map(([t,l])=>chip('sii-f',fl,t)+l+'</span>').join('')}</div>
 ${lib?vSiiLibro(e,tp):(e.sii?.[tp]||[]).length||R.length?`<table><tr><th class="l">Factura</th><th class="l">Libro D365</th><th class="l">Declarado en el SII</th><th class="l">Debería declararse</th><th class="l">Resultado</th><th class="l">Estado SII</th></tr>
 ${rows.slice(0,300).map(r=>{const id='q'+r.k,dev=r.l?dsc(r.l.bk)+(tp==='E'?'<br>Clave '+(r.l.cod.has('R.EX')?'02':'01'):''):'—';
  return`<tr class="rw" data-x="${id}"><td class="l">${esc(r.l?.fac||r.s?.fac)}<div class="mut">${esc(r.l?.fecha||r.s?.fecha)}</div></td><td class="l">${r.l?[...r.l.cod].join(', ')+'<div class="mut">'+dsc(r.l.bk)+'</div>':'—'}</td><td class="l">${r.s?(r.s.clave?'Clave '+esc(r.s.clave)+'<br>':'')+dsc(r.s.bk):'—'}</td><td class="l">${r.l?dev:'Debe existir en el libro'}${r.s&&!r.l?'':''}</td><td class="l"><span class="bd ${bc[r.est]}">${r.est}</span></td><td class="l">${r.s?esc(r.s.cuadre):'—'}</td></tr>
  ${ui.open[id]?`<tr class="x"><td colspan="6"><div class="k" style="grid-template-columns:repeat(3,1fr)"><div><small>Libro D365</small>${r.l?dsc(r.l.bk):'No está en el libro'}</div><div><small>Declarado en el SII</small>${r.s?dsc(r.s.bk):'No está en el SII'}</div><div><small>Qué pasa</small>${r.est==='Correcta'?'Todo cuadra.':(r.why.join('. ')||(r.est==='Solo en SII'?'Declarada en el SII sin registro en el libro.':r.est==='Solo en libro'?'Registrada en el libro pero no declarada en el SII.':'Los importes del libro y del SII no coinciden.'))}</div></div></td></tr>`:''}`}).join('')||'<tr><td colspan="6" class="empty">Sin facturas con este filtro</td></tr>'}</table>${rows.length>300?`<div class="mut">Se muestran 300 de ${rows.length}.</div>`:''}`:'<div class="empty">Carga el CSV de '+(tp==='E'?'emitidas':'recibidas')+' del SII.</div>'}`;
}
/* Libro SII tal cual: el CSV completo, una línea por factura, solo con las columnas que tienen datos y con todas las celdas editables. No compara nada. */
function rawSII(tx){const R=splitCSV(tx),h0=(R[0]||[]).map(x=>x.trim()),vis={},h=h0.map(n=>{vis[n]=(vis[n]||0)+1;return vis[n]>1?n+' ('+vis[n]+')':n}),cF=h.findIndex(x=>x.startsWith('Nº Serie')),cEj=h.indexOf('Ejercicio'),cPe=h.indexOf('Periodo');
 return{h,r:R.slice(1).filter(r=>cF>=0&&(r[cF]||'').trim()).map(r=>({p:(r[cEj]||'').trim()+'-'+(r[cPe]||'').trim().padStart(2,'0'),v:h.map((_,i)=>(r[i]??'').trim())}))}}
function unirSII(e,tp,x){const L=((e.siiL??={})[tp]??={h:[],r:[]}),ps=new Set(x.r.map(q=>q.p));
 x.h.forEach(n=>{if(!L.h.includes(n))L.h.push(n)});L.r=L.r.filter(q=>!ps.has(q.p));L.r.forEach(q=>{while(q.v.length<L.h.length)q.v.push('')});
 const m=x.h.map(n=>L.h.indexOf(n));x.r.forEach(q=>{const v=L.h.map(()=>'');q.v.forEach((s,i)=>{v[m[i]]=s});L.r.push({p:q.p,v})})}
/* tipo de columna del Libro SII por su cabecera: importe (miles con punto y decimales con coma), porcentaje (con %) o nombre/razón social (a la izquierda) */
const siiKind=h=>{h=String(h||'');return/raz[oó]n social|nombre/i.test(h)?'nom':/tipo impositivo|tipo de recargo|porcentaje|%/i.test(h)?'pct':/base imponible|cuota|importe/i.test(h)&&!/tipo|causa|clave|bien inversi/i.test(h)?'imp':''};
const siiShow=(k,s)=>{if(!s||(k!=='imp'&&k!=='pct')||!/^-?\d[\d.,]*$/.test(s))return s;const n=num(s);return k==='imp'?fmt(n):n.toLocaleString('es-ES',{minimumFractionDigits:0,maximumFractionDigits:2,useGrouping:'always'})+'%'};
const SL_CSS='<style>.sls{overflow:auto;max-height:calc(100vh - 330px);min-height:240px;border-radius:14px}table.sl{width:auto;min-width:100%;overflow:visible;border:0;border-collapse:separate;border-spacing:0}table.sl th{position:sticky;top:0;z-index:2;background:#e8f0fe;border-top:2px solid #1a73e8;border-bottom:2px solid #1a73e8;white-space:nowrap;padding:6px 8px;text-align:left}table.sl tr.slf th{top:0;height:35px;box-sizing:border-box;background:#e8f0fe;border-top:2px solid #1a73e8;border-bottom:0;padding:3px 6px}table.sl tr.slh th{top:35px;border-top:0;border-bottom:2px solid #1a73e8}table.sl tr.slf th:first-child{border-left:2px solid #1a73e8;border-top-left-radius:12px}table.sl tr.slf th:last-child{border-right:2px solid #1a73e8;border-top-right-radius:12px}table.sl tr.slh th:first-child{border-left:2px solid #1a73e8;border-bottom-left-radius:12px}table.sl tr.slh th:last-child{border-right:2px solid #1a73e8;border-bottom-right-radius:12px}table.sl td{white-space:nowrap;padding:4px 8px;border-bottom:1px solid #eef1f5}table.sl td.n{text-align:right}table.sl td[contenteditable]{outline:none;cursor:text}table.sl td[contenteditable]:focus{background:#fff;box-shadow:inset 0 0 0 2px #4285f4;border-radius:8px}</style>';
function vSiiLibro(e,tp){const L=e.siiL?.[tp];
 if(!L||!L.r.length)return`<div class="empty">${(e.sii?.[tp]||[]).length?'Los CSV cargados antes solo tienen importes y claves. Vuelve a cargarlos para ver el libro tal cual.':'Carga el CSV de '+(tp==='E'?'emitidas':'recibidas')+' del SII.'}</div>`;
 const cols=L.h.map((n,i)=>i).filter(i=>L.r.some(q=>(q.v[i]||'')!=='')),esNum=s=>/^-?\d[\d.,]*$/.test(s),KD=L.h.map(siiKind),FC=cols.filter((i,k)=>k<5||KD[i]==='nom'),fl=((ui.slF||{})[tp])||{},TOPE=5000;
  const coin=q=>FC.every(i=>{const f=fl[i];if(f==null||f==='')return true;const s=q.v[i]||'';return f.charAt(0)==='='?(f==='=∅'?s==='':s===f.slice(1)):s.toLowerCase().indexOf(f.toLowerCase())>=0});
  const vis=[];let total=0;for(let ri=0;ri<L.r.length;ri++)if(coin(L.r[ri])){total++;if(vis.length<TOPE)vis.push(ri)}
  const hayF=FC.some(i=>fl[i]!=null&&fl[i]!=='');
  const filtro=i=>{const vals=[...new Set(L.r.map(q=>q.v[i]||''))].sort(),f=fl[i]==null?'':fl[i],est='border:1.5px solid #cfd8e3;border-radius:8px;padding:1px 6px;font:inherit;width:100%';
   if(vals.length>120)return'<th><input data-slf="'+tp+'|'+i+'" value="'+esc(f)+'" placeholder="Buscar…" style="'+est+';min-width:90px"></th>';
   return'<th><select data-slf="'+tp+'|'+i+'" style="'+est+'"><option value="">Todos</option>'+vals.map(v=>{const k='='+(v===''?'∅':v);return'<option value="'+esc(k)+'"'+(f===k?' selected':'')+'>'+esc(v===''?'(vacío)':v)+'</option>'}).join('')+'</select></th>'};
  return SL_CSS+`<div class="mut" style="margin:4px 4px 8px">${hayF?total+' de '+L.r.length:L.r.length} facturas · ${cols.length} columnas con datos (las vacías no se muestran) · todas las celdas se pueden editar${total>vis.length?' · se muestran las primeras '+vis.length+': usa los filtros para ver el resto':''}${hayF?' <button data-slfq="'+tp+'">Quitar filtros</button>':''}</div>
  <div class="sls"><table class="sl"><thead data-zona="azul"><tr class="slf">${cols.map(i=>FC.includes(i)?filtro(i):'<th></th>').join('')}</tr><tr class="slh">${cols.map(i=>`<th>${esc(L.h[i])}</th>`).join('')}</tr></thead><tbody data-zona="blanco">${vis.map(ri=>{const q=L.r[ri];return`<tr>${cols.map(i=>{const s=q.v[i]||'',k=KD[i],nm=k==='nom',n=!nm&&esNum(s);return`<td${n||k==='pct'&&esNum(s)?' class="n"':nm?' style="text-align:left"':''} contenteditable="true" spellcheck="false" data-sl="${tp}|${ri}|${i}">${esc(siiShow(k,s))}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div>`}
Acc.on('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.slf)return;const a=t.dataset.slf.split('|');((ui.slF??={})[a[0]]??={})[a[1]]=t.value;render()});
Acc.on('mousedown',ev=>{const b=ev.target.closest&&ev.target.closest('[data-slfq]');if(!b)return;ev.preventDefault();if(ui.slF)delete ui.slF[b.dataset.slfq];render()});
