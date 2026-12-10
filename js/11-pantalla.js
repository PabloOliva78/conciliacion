function body(e){
 const m=ui.mod,t=ui.tab;
 if(m==='Empresas'&&ui.tab===1)return vTareas(e);
 if(m==='Empresas'&&ui.tab===2)return vModo();
 if(m==='Empresas')return ui.cfgEmp&&e?`<div class="card row"><button id="cfgVolver">← Volver a la lista</button><b>${esc(e.nombre)}</b></div>`+vCfg(e):vEmp();if(m==='Ajustes')return vAj();
 if(!e)return'<div class="empty">Primero crea o selecciona una empresa en «Empresas».</div>';
 if(m==='Datos'||m==='Libros IVA')return vDatos(e);
 if(m==='Libros agregados SII')return vSII(e);
 if(m==='Nóminas')return t===1?vNomAnual(e):vNominas(e);
 if(m==='Conciliación')return[vIVA,e=>vMes(e,false),vRet,e=>vMes(e,true),vSII][t](e);
 if(m==='Cuentas contables'){const s=selCtas(e);return t>0&&s[t-1]?vCtaOne(e,s[t-1]):vCta(e)}
 if(m==='Autoliquidaciones')return vModelos(e);
 if(m==='Presentados')return vPres(e);
 if(m==='Informativas'){const x=MODS.Informativas.t[t];return marVacio(x==='Intrastat'?'INTRASTAT':'MODELO '+x,MODDESC[x])}
 return vAud(e);
}
document.addEventListener('toggle',ev=>{if(ev.target.dataset?.rcd)ui.rcOpen=ev.target.open},true);
function render(){const ls0=document.querySelector('.libscroll'),lp=ls0?[ls0.scrollTop,ls0.scrollLeft]:null;
 const mn0=document.getElementById('mn'),els0=[mn0,mn0&&mn0.parentElement,document.scrollingElement,...(mn0?[...mn0.querySelectorAll('.dos .card')]:[])].filter(Boolean),sc0=els0.map(x=>x.scrollTop),dp0=mn0&&mn0.querySelector('.dos .card')?[...mn0.querySelectorAll('.dos .card')].map(x=>x.scrollTop):[];
 try{render0();colorear()}finally{const m=document.getElementById('mn');[m,m&&m.parentElement,document.scrollingElement].forEach((x,i)=>{if(x&&sc0[i]!=null)x.scrollTop=sc0[i]});if(m)m.querySelectorAll('.dos .card').forEach((x,i)=>{if(dp0[i])x.scrollTop=dp0[i]});
  const ls=document.querySelector('.libscroll');if(ls&&lp){ls.scrollTop=lp[0];ls.scrollLeft=lp[1]}
  if(ui.focoLb){const x=document.querySelector(ui.focoLb);ui.focoLb=null;if(x){x.focus({preventScroll:true});x.scrollIntoView({block:'nearest',inline:'nearest'});const g=document.createRange();g.selectNodeContents(x);const s=getSelection();s.removeAllRanges();s.addRange(g)}}}}
function colorear(){
 const root=document.getElementById('mn');if(!root)return;
 root.querySelectorAll('table').forEach(tb=>{if(tb.classList.contains('lib'))return;
  const rows=[...tb.rows];const hr=rows.filter(r=>r.cells.length&&[...r.cells].every(c=>c.tagName==='TH')).pop();if(!hr)return;
  const heads=[...hr.cells].map(c=>c.textContent.replace(/\s+/g,' ').trim());
  const body=rows.filter(r=>r!==hr&&r.cells.length===hr.cells.length&&[...r.cells].every(c=>c.tagName==='TD'));
  heads.forEach((h,i)=>{
   const dc=hr.cells[i]&&hr.cells[i].dataset.col,edit=body.some(r=>r.cells[i].isContentEditable||r.cells[i].querySelector('input,select,textarea'));
   const calc=/saldo|dif\.|diferencia|total|esperad|calcul|resultado|estado/i.test(h);
   const cls=dc?({w:'cw',i:'ci',c:'cc',d:''})[dc]:((tb.classList.contains('ext')&&i<3)||(tb.classList.contains('cas')&&(i===0||i%2===1)))?'cw':edit?'ci':calc?'cc':'';
   if(hr.cells[i])hr.cells[i].classList.add(cls||'cd');
   if(cls)body.forEach(r=>r.cells[i].classList.add(cls));
  })})
 if(!root.querySelector('.lgc')&&root.querySelector('table')){const l=document.createElement('div');l.className='lgc';l.innerHTML='<span><i style="background:#e3eaf6"></i>Datos</span><span><i style="background:#fff1e0"></i>Se puede teclear</span><span><i style="background:#e6f4ea"></i>Calculado por la app</span>';const tb2=root.querySelector('.tb2');(tb2||root.firstChild).insertAdjacentElement('afterend',l)}
}function render0(){
 const e=E();document.getElementById('sd').innerHTML='<h1>Conciliación</h1>'+Object.keys(MODS).map(k=>`<div class="nv ${k===ui.mod?'on':''}" data-m="${k}">${k}</div>`).join('')+Copia.html();
 const pers=e?meses(e):[];
 document.getElementById('mn').innerHTML=`<div class="top"><h2>${ui.mod}</h2>${db.emp.length?`<select id="selE">${db.emp.map(x=>`<option value="${x.id}" ${x.id===db.sel?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select>`:''}${ui.mod==='Presentados'&&e?`<select id="selY">${[...new Set([presYear(e)-1,presYear(e),presYear(e)+1,...pers.map(p=>+String(p).slice(0,4))])].sort().map(a=>`<option ${a===presYear(e)?'selected':''}>${a}</option>`).join('')}</select>`:''}${['Conciliación','Cuentas contables','Autoliquidaciones','Libros agregados SII'].includes(ui.mod)&&pers.length?`<select id="selP"><option value="">Todo el periodo</option>${pers.map(p=>`<option value="${p}" ${p===ui.per?'selected':''}>${perName(p)}</option>`).join('')}</select>`:''}<button id="exp" style="margin-left:auto">Exportar CSV</button></div>
 <div class="tb2">${tabsOf(e).map((x,i)=>`<span data-t="${i}" class="${i===ui.tab?'on':''}">${x}</span>`).join('')}</div>${body(e)}`;
}
document.addEventListener('click',ev=>{const t=ev.target;
 if(t.dataset.ccadd!==undefined||t.dataset.ccdel!==undefined){const e=E();readCfg(e);const c=cfgOf(e),L=cenOf(e,c);if(t.dataset.ccadd!==undefined)L.push({n:'',c:''});else L.splice(+t.dataset.ccdel,1);save();return render()}
 if(t.dataset.rcadd!==undefined||t.dataset.rcdel!==undefined){const a=cfgOf(E()).ctas[+(t.dataset.rcadd??t.dataset.rcdel)];a.cols??=[];if(t.dataset.rcadd!==undefined)a.cols.push({nom:'',sig:'',tipo:'',mov:'',nomi:'',form:''});else a.cols.pop();save();return render()}
 {const e=E();if(e&&(t.dataset.ctipo||t.dataset.cper||t.dataset.csii!==undefined||t.dataset.cdel!==undefined||t.id==='cfgGo'||t.id==='ctaAdd'||t.id==='ctaCat')){readCfg(e);const c=cfgOf(e);
  if(t.id==='ctaCat')defCtas().forEach(d=>{if(!c.ctas.some(a=>a.n===d.n))c.ctas.push(d)});
  if(t.dataset.ctipo){c.tipo=t.dataset.ctipo;if(c.tipo==='gran'){c.per='M';c.sii=true}}
  if(t.dataset.cper)c.per=t.dataset.cper;
  if(t.dataset.csii!==undefined){c.sii=t.dataset.csii==='1';(c.pres??={}).SII=c.sii?'obl':(c.pres.SII==='obl'?'dat':(c.pres.SII||'dat'))}
  if(t.dataset.cdel!==undefined)c.ctas.splice(+t.dataset.cdel,1);
  if(t.id==='ctaAdd')c.ctas.push({n:'',nom:'',contra:'man',sel:true});
  if(t.id==='cfgGo')alert('Configuración guardada');save();return render()}}
 if(t.dataset.siiT){ui.siiT=t.dataset.siiT;return render()}
 if(t.dataset.siiF){ui.siiF=t.dataset.siiF;return render()}
 if(t.id==='cfgVolver'){ui.cfgEmp=null;return render()}
 const m=t.closest('[data-m]');if(m){ui.mod=m.dataset.m;ui.tab=0;ui.per='';ui.cfgEmp=null;return render()}
 const tb=t.closest('[data-t]');if(tb){ui.tab=+tb.dataset.t;return render()}
 if(t.dataset.sel){db.sel=t.dataset.sel;save();return render()}
 if(t.dataset.del&&confirm('¿Eliminar esta empresa y todos sus datos?')){db.emp=db.emp.filter(x=>x.id!==t.dataset.del);if(db.sel===t.dataset.del)db.sel=db.emp[0]?.id||null;save();return render()}
 if(t.id==='alta'){const n=document.getElementById('nom').value.trim();if(!n)return alert('Escribe un nombre');const id='e'+Date.now();db.emp.push({id,nombre:n,libro:[],mayor:[]});db.sel=id;save();render()}
 if(t.id==='aGo'){db.aj.rep=aRep.value.trim();db.aj.sop=aSop.value.trim();db.aj.tol=num(aTol.value);save();render()}
 if(t.id==='setmat'){db.aj.mat=num(mat.value);save();render()}
 if(t.id==='vac'&&confirm('¿Vaciar estos datos?')){E()[['libro','mayor'][dTab()]]=[];save();render()}
 if(t.id==='ej')ejemplo();
 if(t.id==='libTrae'){const e=E(),k=t.dataset.k,pk=t.dataset.pk,v=deLibros(e,k,pk),ks=Object.keys(v);if(!ks.length){alert('No hay líneas de los libros que correspondan a este modelo en el periodo.');return}
   const c=(((e.cas??={})[k]??={})[pk]??={}),dif=ks.filter(f=>c[f]!=null&&Math.abs(c[f]-v[f])>0.004);
   if(dif.length&&!confirm('Se van a sustituir '+dif.length+' casillas que ya tenían otro importe. ¿Continuar?'))return;
   ks.forEach(f=>c[f]=v[f]);save();render();return}
  if(t.id==='nifFix'){const e=E(),L=e.libro,cambios=L.map(r=>[r,nifCorr(r,L)]).filter(x=>x[1]);if(confirm('Se corregirán las siglas de '+cambios.length+' NIF de la UE (por ejemplo '+cambios.slice(0,3).map(([r,n])=>String(r.nif)+' → '+n).join(', ')+'). El NIF anterior se guarda en cada línea. ¿Continuar?')){cambios.forEach(([r,n])=>{r.nif0??=r.nif;r.nif=n});save();render()}return}
  if(t.id==='fltX'){ui.flt={};ui.per='';return render()}
  if(t.id==='bkE'){const h=new Date().toISOString().slice(0,10);dl('copia-conciliacion-'+h+'.json',JSON.stringify(db),'application/json');localStorage.setItem('conc_bk',h);render()}
 if(t.id==='exp')exportar();
});
document.addEventListener('dblclick',ev=>{const em=ev.target.closest('[data-emp]');if(em&&!ev.target.closest('button')){db.sel=em.dataset.emp;ui.cfgEmp=em.dataset.emp;save();render();return}
 const r=ev.target.closest('tr[data-x]');if(r){ui.open[r.dataset.x]=!ui.open[r.dataset.x];render();return}
 const k=ev.target.closest('.k div[data-f]');if(k){k.classList.toggle('fl');const b=k.querySelector('b');if(k.classList.contains('fl')){k._v=b.textContent;b.textContent=k.dataset.f}else b.textContent=k._v}});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.cpres!==undefined){const e=E();readCfg(e);const c=cfgOf(e);(c.pres??={})[t.dataset.cpres]=t.value;if(t.dataset.cpres==='SII')c.sii=t.value==='obl';save();return render()}
 if(t.dataset.ccn!==undefined||t.dataset.ccc!==undefined){const e=E(),L=cenOf(e,cfgOf(e)),i=+(t.dataset.ccn??t.dataset.ccc);if(t.dataset.ccn!==undefined)L[i].n=t.value.trim();else L[i].c=t.value.trim().toUpperCase();save();return}
 if(t.dataset.nomper!==undefined){ui.nomPer=t.value;return render()}
 if(t.dataset.nomanio!==undefined){ui.nomAnio=t.value;return render()}
 if(t.dataset.nomas!==undefined){const x=(E().nom||{})[ui.nomPer];if(x){x.asiento=t.value.trim();save();render()}return}
 if(t.dataset.rc!==undefined){const[ci,i,k]=t.dataset.rc.split('|'),c=cfgOf(E()).ctas[+ci].cols[+i];c[k]=t.value;if(k==='form')c.form=t.value.toUpperCase().replace(/\s+/g,'');save();return render()}
 if(t.dataset.csel!==undefined){cfgOf(E()).ctas[+t.dataset.csel].sel=t.checked;save();return}
 if(t.dataset.cn!==undefined){cfgOf(E()).ctas[+t.dataset.cn].n=t.value.trim();save();return}
 if(t.dataset.cnom!==undefined){cfgOf(E()).ctas[+t.dataset.cnom].nom=t.value.trim();save();return}
 if(t.dataset.cnat!==undefined){cfgOf(E()).ctas[+t.dataset.cnat].nat=t.value;save();return render()}
 if(t.dataset.cidx!==undefined){cfgOf(E()).ctas[+t.dataset.cidx].contra=t.value;save();return render()}
 if(t.dataset.cman!==undefined){const a=cfgOf(E()).ctas[+t.dataset.cman];(a.man??={})[ui.per||'todo']=t.value===''?null:num(t.value);save();return render()}
 if(t.id==='siiFile'){const fs=[...t.files];if(!fs.length)return;
  (async()=>{const res=[],e0=E();
   for(const f of fs){try{const e=empDe(f.name)||e0;e.sii??={E:[],R:[]};const b=await f.arrayBuffer();let tx=new TextDecoder('utf-8').decode(b);if(tx.includes('�'))tx=new TextDecoder('windows-1252').decode(b);
    const cab=tx.split(/\r?\n/)[0]||'',tp=/emitid/i.test(f.name)?'E':/recibid/i.test(f.name)?'R':/Destinatario/.test(cab)?'E':/Emisor/.test(cab)?'R':(ui.siiT||'E');
    const rows=parseSII(tx,tp).filter(r=>r.fac),ps=new Set(rows.map(r=>r.per));e.sii[tp]=e.sii[tp].filter(r=>!ps.has(r.per)).concat(rows);unirSII(e,tp,rawSII(tx));
    res.push(f.name+' → '+(tp==='E'?'emitidas':'recibidas')+(e!==e0?' de '+e.nombre:'')+': '+rows.length+' facturas ('+[...ps].join(', ')+')')}catch(x){res.push(f.name+' → no se pudo leer: '+x.message)}}
   save();alert(res.join('\n'));render()})();t.value='';return} if(t.id==='nomFile'){const f=t.files[0];if(!f)return;avisarCarga(cargarNominas(f));return}
 if(t.id==='selE'){db.sel=t.value;ui.per='';save();render()}
 if(t.dataset&&t.dataset.fk){((ui.flt??={})[ui.tab===0?'R':'S']??={})[t.dataset.fk]=t.value;return render()}
 if(t.id==='selP'||t.id==='selP3'){ui.per=t.value;render()}
 if(t.id==='selY'){ui.eje=t.value;render()}
 if(t.id==='file'&&t.dataset.k==='mayor'&&/\.xlsx$/i.test(t.files[0]?.name||'')){t.files[0].arrayBuffer().then(readXlsx).then(rows=>{const L=importMayorXlsx(rows),[n,m]=loadRows('mayor',L);alert(n+' movimientos cargados ('+m+' mes/es).');render()}).catch(x=>alert('No se pudo leer el Excel: '+x.message));return}
 if(t.id==='file'&&t.files.length&&[...t.files].every(f=>/\.xlsx$/i.test(f.name))){cargarLibros([...t.files],document.getElementById('fk')?.value||'R');t.value='';return}
 if(t.id==='file'||t.id==='bkI'){const f=t.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{
  if(t.id==='bkI'){try{const o=JSON.parse(r.result);if(!o||!Array.isArray(o.emp)||!o.aj)throw 0;if(!confirm('Se sustituirán TODOS los datos actuales por la copia ('+o.emp.length+' empresas). ¿Continuar?'))return;db=o;if(!db.emp.some(e=>e.id===db.sel))db.sel=db.emp[0]?.id??null;save();render()}catch(x){alert('Copia no válida')}finally{t.value=''}return}
  const k=t.dataset.k,rows=parseCSV(r.result,k==='libro'?LCOLS:MCOLS),[n,m]=loadRows(k,rows);alert(n+' líneas cargadas ('+m+' meses)');render()};r.readAsText(f,'utf-8')}});
function dl(n,c,ty='text/csv'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+c],{type:ty}));a.download=n;a.click()}
function exportar(){const tb=document.querySelector('.mn table');if(!tb)return alert('No hay tabla para exportar');
 dl('conciliacion.csv',[...tb.rows].map(r=>[...r.cells].map(c=>'"'+c.innerText.replace(/"/g,'""').replace(/\n/g,' ')+'"').join(';')).join('\n'))}
function ejemplo(){
 const L=[],M=[];[['08',41210],['09',38554],['10',52400]].forEach(([m,b],i)=>{
  L.push(['15/'+m+'/2026','R','R.NC.NR',b,(b*.21).toFixed(2),'F-'+m+'01','Cliente A'].join(';'));
  L.push(['20/'+m+'/2026','S','S.NC.NR',b/2,(b/2*.21).toFixed(2),'P-'+m+'01','Proveedor B'].join(';'));
  M.push(['30/'+m+'/2026','477000',0,(b*.21).toFixed(2),'A'+m,'IVA repercutido'].join(';'));
  M.push(['30/'+m+'/2026','472000',(b/2*.21-(m==='10'?312.4:0)).toFixed(2),0,'B'+m,'IVA soportado'].join(';'))});
 L.push('25/10/2026;R;R.XX.NR;300;63;F-1005;Cliente C','12/10/2026;S;I.PR.GN;2000;-300;P-1100;Profesional D');
 loadRows('libro',parseCSV('fecha;libro;codigo;base;cuota;factura;tercero\n'+L.join('\n'),LCOLS));loadRows('mayor',parseCSV('fecha;cuenta;debe;haber;asiento;concepto\n'+M.join('\n'),MCOLS));render();
}
const CELDAS={
 ed:{},
 cas:{ruta:a=>['cas',...a],ent:a=>a[2].endsWith('_n')},
 mod:{ruta:a=>['modImp',...a]},
 prs:{ruta:a=>['pres',...a]}};
