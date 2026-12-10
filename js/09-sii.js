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
 if(tipo==='E'){if(code==='R.NC.EX')return'E:E1';if(code==='R.EX')return'E:E2';if(code==='R.UE')return'E:E5';if(code==='R.ISP')return'S2';if(code==='R.NAC.NS'||code==='R.UE.S')return'N';if(c.g==='Recargo de equivalencia')return'RC';if(c.g==='Régimen general')return'T:'+pct(c.t);return'X:'+code}
 if(c.g==='Régimen general')return'T:'+pct(c.t);if(c.g==='Bienes de inversión')return'BI:'+pct(c.t);if(c.g==='Inversión sujeto pasivo'||c.g==='Adquisiciones intracomunitarias')return'ISP:'+pct(c.t);if(c.g==='Exento e importaciones'||c.g==='No sujeto')return'Z';return'X:'+code}
function libroInv(e,tipo){const M={};
 e.libro.filter(inP).forEach(r=>{const c=CODES[r.codigo];
  if(tipo==='E'){if(r.libro!=='R'||SIGNO_R.has(r.codigo)||isRet(r.codigo)||(c&&c.t<0))return}
  else if(r.libro!=='S'||isRet(r.codigo)||(c&&c.t<0)||/^S\.EX\./.test(r.codigo)||/^DUA/.test(r.codigo))return;
  const x=M[normF(r.factura)]??={fac:r.factura,fecha:r.fecha,cod:new Set(),bk:{}},k=libroKey(r.codigo,tipo),y=x.bk[k]??=[0,0];x.cod.add(r.codigo);y[0]+=k==='RC'?0:r.base;y[1]+=r.cuota});
 return M}
function cruzar(e,tipo){
 const L=libroInv(e,tipo),S={};(e.sii?.[tipo]||[]).filter(s=>!ui.per||perK(s.per)===ui.per).forEach(s=>S[normF(s.fac)]=s);
 const tol=db.aj.tol,tot=o=>[sum(Object.values(o),v=>v[0]),sum(Object.values(o),v=>v[1])];
 return[...new Set([...Object.keys(L),...Object.keys(S)])].map(k=>{const l=L[k],s=S[k];let est,why=[];
  if(l&&!s)est='Solo en libro';else if(!l&&s)est='Solo en SII';else{
   const all=[...new Set([...Object.keys(l.bk),...Object.keys(s.bk)])],[lb,lq]=tot(l.bk),[sb,sq]=tot(s.bk);
   const imp=Math.abs(lb-sb)>tol||Math.abs(lq-sq)>tol;
   const dif=all.filter(x=>x!=='Z'&&(Math.abs((l.bk[x]||[0,0])[0]-(s.bk[x]||[0,0])[0])>tol||Math.abs((l.bk[x]||[0,0])[1]-(s.bk[x]||[0,0])[1])>tol));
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
const SL_CSS='<style>.sls{overflow:auto;max-height:calc(100vh - 330px);min-height:240px;border-radius:14px}table.sl{width:auto;min-width:100%;overflow:visible;border:0;border-collapse:separate;border-spacing:0}table.sl th{position:sticky;top:0;z-index:2;background:#e3eaf6;border-top:2px solid #1a73e8;border-bottom:2px solid #1a73e8;white-space:nowrap;padding:6px 8px;text-align:left}table.sl th:first-child{border-left:2px solid #1a73e8;border-top-left-radius:12px;border-bottom-left-radius:12px}table.sl th:last-child{border-right:2px solid #1a73e8;border-top-right-radius:12px;border-bottom-right-radius:12px}table.sl td{white-space:nowrap;padding:4px 8px;border-bottom:1px solid #eef1f5}table.sl td.n{text-align:right}table.sl td[contenteditable]{outline:none;cursor:text}table.sl td[contenteditable]:focus{background:#fff;box-shadow:inset 0 0 0 2px #4285f4;border-radius:8px}</style>';
function vSiiLibro(e,tp){const L=e.siiL?.[tp];
 if(!L||!L.r.length)return`<div class="empty">${(e.sii?.[tp]||[]).length?'Los CSV cargados antes solo tienen importes y claves. Vuelve a cargarlos para ver el libro tal cual.':'Carga el CSV de '+(tp==='E'?'emitidas':'recibidas')+' del SII.'}</div>`;
 const cols=L.h.map((n,i)=>i).filter(i=>L.r.some(q=>(q.v[i]||'')!=='')),sh=L.r.slice(0,1000),esNum=s=>/^-?\d[\d.,]*$/.test(s);
 return SL_CSS+`<div class="mut" style="margin:4px 4px 8px">${L.r.length} facturas · ${cols.length} columnas con datos (las vacías no se muestran) · todas las celdas se pueden editar${L.r.length>sh.length?' · se muestran las primeras 1.000':''}</div>
 <div class="sls"><table class="sl"><thead><tr>${cols.map(i=>`<th>${esc(L.h[i])}</th>`).join('')}</tr></thead><tbody>${sh.map((q,ri)=>`<tr>${cols.map(i=>`<td${esNum(q.v[i]||'')?' class="n"':''} contenteditable="true" spellcheck="false" data-sl="${tp}|${ri}|${i}">${esc(q.v[i]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
