const perK=m=>{if(!m||m==='sin fecha'||!/^\d{4}-\d{2}$/.test(m))return m;const e=typeof E==='function'?E():null;return e&&e.cfg&&e.cfg.tipo==='gran'?m:m.slice(0,4)+'-T'+Math.ceil(+m.slice(5)/3)};
const ORD=['','1.er','2.º','3.er','4.º'];
const perName=k=>{k=String(k||'');let m=k.match(/^(\d{4})-(\d{2})$/);if(m){const n=MESES_ES[+m[2]-1]||m[2];return n.charAt(0).toUpperCase()+n.slice(1)+' '+m[1]}m=k.match(/^(\d{4})-T(\d)$/);return m?ORD[+m[2]]+' trimestre '+m[1]:k};
const fes=f=>{f=String(f??'').trim();let m=f.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[3]+'/'+m[2]+'/'+m[1];m=f.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);return m?m[1].padStart(2,'0')+'/'+m[2].padStart(2,'0')+'/'+m[3]:f};
const nomP=(e,k)=>{const X=Object.entries(e.nom||{}).filter(([p])=>perK(p)===k);return X.length?{dev:sum(X,([,x])=>x.dev),ss:sum(X,([,x])=>x.ss),liq:sum(X,([,x])=>x.liq||0)}:null};
const enPeriodo=(r,p)=>perK(mes(r.fecha))===p;
const inP=r=>!ui.per||enPeriodo(r,ui.per);
function meses(e){return[...new Set((e.libro||[]).concat(e.mayor||[]).map(r=>mes(r.fecha)).concat(Object.keys(e.nom||{})).concat((e.sii?.E||[]).concat(e.sii?.R||[]).map(r=>r.per)).map(perK))].sort()}

function calc(e,L,M){
 const iva=L.filter(r=>!isRet(r.codigo)&&!(CODES[r.codigo]?.t<0));
 const rep=sum(iva.filter(r=>r.libro==='R'),r=>r.cuota),sop=sum(iva.filter(r=>r.libro==='S'),r=>r.cuota);
 const mr=sum(M.filter(r=>String(r.cuenta).startsWith(db.aj.rep)),r=>r.haber-r.debe),ms=sum(M.filter(r=>String(r.cuenta).startsWith(db.aj.sop)),r=>r.debe-r.haber);
 return{rep,sop,mr,ms,dr:mr-rep,ds:ms-sop};
}
function byCode(L){
 const C={};L.forEach(r=>{const x=C[r.codigo]??={k:r.codigo,n:0,b:0,q:0,l:new Set(),rows:[]};x.n++;x.b+=r.base;x.q+=r.cuota;x.l.add(r.libro);x.rows.push(r)});
 return Object.values(C).sort((a,b)=>a.k.localeCompare(b.k)).map(x=>{const c=CODES[x.k];let aviso='',e=0,df=0;
  if(!c)aviso='Código no válido';else{e=x.b*c.t;df=x.q-e;if(!isRet(x.k)&&![...x.l].every(v=>v===''||v===c.l||ACEPTA_R.has(x.k)))aviso='Libro cruzado';if(!aviso&&Math.abs(df)>Math.max(db.aj.tol,x.n*.01))aviso='Cuota ≠ base × tipo'}
  return{...x,e,df,aviso}});
}
const badge=a=>a?`<span class="bd ${a==='Código no válido'?'y':'r'}">${a}</span>`:'<span class="bd g">Cuadra</span>';
function lineList(rows,n=40){return`<div class="ibox"><table><tr><th>Fecha</th><th>Factura</th><th class="l">Tercero</th><th>Base</th><th>Cuota</th></tr>${rows.slice(0,n).map(r=>`<tr><td>${esc(r.fecha)}</td><td>${esc(r.factura)}</td><td class="l">${esc(r.tercero)}</td><td>${fmt(r.base)}</td><td>${fmt(r.cuota)}</td></tr>`).join('')}</table>${rows.length>n?`<div class="mut">… y ${rows.length-n} más</div>`:''}</div>`}
const kpi=(l,v,f,c='')=>`<div ${f?`data-f="${esc(f)}"`:''}><small>${l}</small><b class="${c}">${v}</b></div>`;
