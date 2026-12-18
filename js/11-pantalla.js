/* pantallas con la pieza de color por zona (ver CSS «PIEZA DE COLOR POR ZONA») */
/* menú lateral por grupos de color: cada grupo lleva borde y relleno tenue de su color */
const MENU_G=[['Datos','az',['Inicio','Libros IVA','Libros agregados SII','Cuentas contables','Estados financieros']],['Impuestos','am',['Autoliquidaciones','Presentados','Informativas','Retenciones','Impuestos locales']],['Conciliaciones','ve',['Conciliaciones fiscales','Conciliaciones contables','Análisis']],['Externos','ro',['Terceros']],['Vencimientos','am',['Liquidaciones a presentar','Pagos domiciliados','Calendario fiscal','Avisos de vencimientos','Alertas de umbrales']]];
/* Configuración: las pestañas que antes eran de «Empresas», ahora en la botonera de la izquierda, debajo del recuadro del usuario */
const CFG_TABS=['Lista','Ejecutar tareas','Configurar','Códigos D365','Copia de seguridad','Usuarios'];
function menuCfg(){const ab=!!ui.cfgAb;return '<button id="cfgSel" aria-expanded="'+ab+'" style="display:flex;justify-content:space-between;align-items:center;margin:10px 8px;width:calc(100% - 16px);box-sizing:border-box;padding:7px 12px;border:2px solid #f9ab00;background:#fef7d8;border-radius:14px;color:#1f1f1f;font:inherit;cursor:pointer">Configuración<span>'+(ab?'▴':'▾')+'</span></button>'+(ab?CFG_TABS.map(x=>{const i=MODS.Empresas.t.indexOf(x);return i<0?'':'<div class="nv nv-az '+(ui.mod==='Empresas'&&ui.tab===i?'on':'')+'" data-cfg="'+i+'">'+x+'</div>'}).join(''):'')}
MODS.Usuarios={t:['Mi cuenta','Usuarios']};MODS.Empresas.t.push('Usuarios'); // pantalla de usuarios y roles (00-seguridad.js)
const APP_VERSION='2026.12.18-103';
const AREAS=['Fiscal','Contabilidad','Empresa','Registro Mercantil','Proveedores','CBAM','Seguridad Social'],AREA_MOD={'Contabilidad':['Libros IVA','Cuentas contables','Estados financieros','Conciliaciones contables','Análisis'],'Empresa':['Otros documentos'],'Registro Mercantil':['Registro Mercantil'],'Proveedores':['Proveedores'],'CBAM':['CBAM'],'Seguridad Social':['Seguridad Social','Nóminas','Conciliación laboral']},MODS_AREA=Object.values(AREA_MOD).flat(),areaDe=m=>AREAS.find(a=>(AREA_MOD[a]||[]).includes(m))||'';
function menuRM(){const ms=AREA_MOD[db.area]||['Registro Mercantil'];return '<div class="nvh nvh-az">'+db.area+'</div>'+ms.filter(m=>MODS[m]||m==='Registro Mercantil').map(m=>'<div class="nv nv-az '+(ui.mod===m?'on':'')+'" data-m="'+m+'">'+(m==='Registro Mercantil'?'Inicio':m)+'</div>').join('')}
function menuAgrupado(vis){const usados=new Set(MENU_G.flatMap(g=>g[2])),resto=vis.filter(k=>!usados.has(k));
 return MENU_G.map(([tit,c,ks],i)=>[tit,c,i===0?ks.concat(resto):ks]).map(([tit,c,ks])=>{const l=ks.filter(k=>vis.includes(k));return l.length?`<div class="nvh nvh-${c}">${tit}</div>`+l.map(k=>`<div class="nv nv-${c} ${k===ui.mod?'on':''}" data-m="${k}">${k}</div>`).join(''):''}).join('')}
const ZONAS=['Presentados','Autoliquidaciones','Informativas','Conciliación'].concat(typeof NUEVOS!=='undefined'?Object.keys(NUEVOS):[]);
function body(e){
 if(typeof aplicarCodigos==='function')aplicarCodigos();
 const m=ui.mod,t=ui.tab;
  if(m==='Usuarios')return Seg.vista(t);if(m==='Empresas'&&MODS.Empresas.t[ui.tab]==='Usuarios')return Seg.vista(0)+Seg.vista(1);
 if(typeof NUEVOS!=='undefined'&&NUEVOS[m])return e?NUEVOS[m].v(e,t):'<div class="empty">Primero crea o selecciona una empresa en «Empresas».</div>';
 if(m==='Empresas'&&ui.tab===5)return vCopiaSeg();
 if(m==='Empresas'&&ui.tab===4)return vCodigos(e);
 if(m==='Empresas'&&ui.tab===3)return vCensal(e);
 if(m==='Empresas'&&ui.tab===1)return vTareas(e);
 if(m==='Empresas'&&ui.tab===2)return vModo();
 if(m==='Empresas')return ui.cfgEmp&&e?`<div class="card row"><button id="cfgVolver">← Volver a la lista</button><b>${esc(e.nombre)}</b></div>`+vCfg(e):vEmp();if(m==='Ajustes')return vAj();
 if(!e)return'<div class="empty">Primero crea o selecciona una empresa en «Empresas».</div>';
 if(m==='Datos'||m==='Libros IVA')return vDatos(e);
 if(m==='Libros agregados SII')return vSII(e);
 if(m==='Nóminas')return t===1?vNomAnual(e):vNominas(e);
 if(m==='Conciliación')return[vIVA,e=>vMes(e,false),vRet,e=>vMes(e,true),vSII][t](e);
 if(m==='Cuentas contables'){const s=selCtas(e);return s[t]?vCtaOne(e,s[t]):s[0]?vCtaOne(e,s[0]):vCta(e)}
 if(m==='Autoliquidaciones'){const x=MODS.Autoliquidaciones.t[t];if(typeof AUT_V!=='undefined'&&AUT_V[x])return e?AUT_V[x](e):'<div class="empty">Primero crea o selecciona una empresa en «Empresas».</div>';return vModelos(e)}
 if(m==='Presentados')return t===1?vPresPdf(e):vPres(e);
 if(m==='Informativas'){const x=MODS.Informativas.t[t];if(typeof INFO_V!=='undefined'&&INFO_V[x])return e?INFO_V[x](e):'<div class="empty">Primero crea o selecciona una empresa en «Empresas».</div>';return marVacio(x==='Intrastat'?'INTRASTAT':'MODELO '+x,MODDESC[x])}
 return vAud(e);
}
document.addEventListener('toggle',ev=>{if(ev.target.dataset?.rcd)ui.rcOpen=ev.target.open},true);
function render(){const volver=Pos.capturar();try{render0();colorear();sinCeros()}finally{volver();if(typeof Nav!=='undefined')Nav.barra()}}
// Todo importe que sea exactamente 0,00 se pinta como «-» (solo se ve así: el dato sigue siendo 0; los campos de escribir no se tocan)
function sinCeros(){const root=document.getElementById('mn');if(!root||!document.createTreeWalker)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),a=[];for(let n=w.nextNode();n;n=w.nextNode()){if(n.nodeValue.length<12&&n.nodeValue.trim()==='0,00'){const t=n.parentNode&&n.parentNode.tagName;if(t!=='TEXTAREA'&&t!=='OPTION'&&t!=='SCRIPT'&&t!=='STYLE')a.push(n)}}a.forEach(n=>{n.nodeValue=n.nodeValue.replace('0,00','-')})}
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
 const OCULTOS=['Datos','Conciliación','Auditoría','Ajustes','Usuarios'];if(MODS_AREA.includes(ui.mod)&&areaDe(ui.mod)!==db.area)db.area=areaDe(ui.mod);if(!MODS_AREA.includes(ui.mod)&&MENU_G.some(g=>g[2].includes(ui.mod)))db.area='';if(AREA_MOD[db.area]){if(!AREA_MOD[db.area].includes(ui.mod)&&ui.mod!=='Usuarios'&&ui.mod!=='Empresas'){ui.mod=AREA_MOD[db.area][0];ui.tab=0}}if(OCULTOS.includes(ui.mod)){ui.mod='Empresas';ui.tab=0}const e=E();document.getElementById('sd').innerHTML=logoCab(e)+(AREA_MOD[db.area]?menuRM():menuAgrupado(Object.keys(MODS).filter(k=>!OCULTOS.includes(k)&&!MODS_AREA.includes(k)&&k!=='Empresas')))+Copia.html()+(Seg.chip()||'<div style="margin:8px 12px;font-size:11px;color:#5b6f8f">Versión '+APP_VERSION+'</div>')+menuCfg();
 const pers=e?meses(e):[];
 {const m0=document.getElementById('mn');if(m0.dataset){m0.dataset.mod=ui.mod;if(ZONAS.includes(ui.mod))m0.dataset.zonas='1';else delete m0.dataset.zonas;if(ui.mod==='Autoliquidaciones'&&ui.tab<=2)m0.dataset.mitad='1';else delete m0.dataset.mitad}}document.getElementById('mn').innerHTML=`<div class="top"><h2>${ui.mod==='Empresas'?'Configuración · '+(MODS.Empresas.t[ui.tab]||''):ui.mod}</h2>${db.emp.length?`<select id="selE">${db.emp.map(x=>`<option value="${x.id}" ${x.id===db.sel?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select>`:''}${(ui.mod==='Presentados'||(typeof NUEVOS!=='undefined'&&NUEVOS[ui.mod]&&ui.mod!=='Registro Mercantil'))&&e?`<select id="selY">${[...new Set([presYear(e)-1,presYear(e),presYear(e)+1,...pers.map(p=>+String(p).slice(0,4))])].sort().map(a=>`<option ${a===presYear(e)?'selected':''}>${a}</option>`).join('')}</select>`:''}${['Conciliación','Cuentas contables','Autoliquidaciones','Libros agregados SII'].includes(ui.mod)&&pers.length?`<select id="selP"><option value="">Todo el periodo</option>${pers.map(p=>`<option value="${p}" ${p===ui.per?'selected':''}>${perName(p)}</option>`).join('')}</select>`:''}<select id="selA" style="margin-left:auto" title="Módulo">${AREAS.map(a=>`<option ${a===(db.area||AREAS[0])?'selected':''}>${a}</option>`).join('')}</select></div>
 <div class="tb2${ui.mod==='Cuentas contables'?' cc':''}"${ui.mod==='Empresas'?' style="display:none"':''}>${tabsOf(e).map((x,i)=>`<span data-t="${i}" class="${i===ui.tab?'on':''}${ui.mod==='Cuentas contables'?' c-'+grupoCta(x):''}">${x}</span>`).join('')}</div>${body(e)}`;
 Seg.aplicarRol();
}
document.addEventListener('click',ev=>{const t=ev.target;
 if(t.dataset.ccadd!==undefined||t.dataset.ccdel!==undefined){const e=E();readCfg(e);const c=cfgOf(e),L=cenOf(e,c);if(t.dataset.ccadd!==undefined)L.push({n:'',c:''});else L.splice(+t.dataset.ccdel,1);save();return render()}
 if(t.dataset.rcins!==undefined||t.dataset.rcrm!==undefined){const s=(t.dataset.rcins??t.dataset.rcrm).split('|'),a=cfgOf(E()).ctas[+s[0]],i=+s[1];a.cols??=[];
  // las fórmulas llevan números de columna (C1+C2-C3): al meter o quitar una columna en medio se renumeran para que sigan apuntando a las mismas columnas
  if(t.dataset.rcins!==undefined){const pos=i+(+s[2]);a.cols.forEach(c=>{if(c.form)c.form=c.form.replace(/C(\d+)/g,(m,n)=>+n>=pos+1?'C'+(+n+1):m)});a.cols.splice(pos,0,{nom:'',sig:'',tipo:'',mov:'',nomi:'',form:''})}
  else{const k=i+1,usa=a.cols.some((c,j)=>j!==i&&c.form&&new RegExp('C'+k+'(?!\\d)').test(c.form));if(!confirm('¿Quitar la columna C'+k+' «'+(a.cols[i].nom||'sin nombre')+'»?'+(usa?'\n\nHay fórmulas que la usan: se quitará esa parte de la fórmula.':'')+'\nLas demás columnas se renumeran y sus fórmulas se ajustan.'))return;
   a.cols.splice(i,1);a.cols.forEach(c=>{if(c.form)c.form=c.form.replace(new RegExp('[+-]?C'+k+'(?!\\d)','g'),'').replace(/C(\d+)/g,(m,n)=>+n>k?'C'+(+n-1):m).replace(/^\+/,'')})}
  save('base');return render()}
 if(t.dataset.ispgen!==undefined){const e=E(),a=cfgOf(e).ctas[+t.dataset.ispgen],P=planISP(e,a);if(!P.falta.length&&!P.liqs.length){alert('No falta ningún asiento '+P.nom+' del libro de IVA en '+a.n+'.');return}if(!confirm('Se van a crear en la cuenta '+a.n+':\n· '+P.falta.length+' líneas '+P.nom+' en el debe ('+fmt(P.total)+') en '+P.meses+' meses\n· '+P.liqs.length+' liquidaciones en el haber, con el asiento de liquidación de cada mes'+(P.quitar.length?'\n· Se quitan '+P.quitar.length+' líneas que se anulaban entre sí (debe y haber iguales)':'')+(P.sinLiq.length?'\n\nOJO: '+P.sinLiq.length+' meses no tienen liquidación en la cuenta y se quedarán sin saldar: '+P.sinLiq.join(', '):'')+'\n\n¿Crearlas?'))return;aplicarISP(e,a);save('mayor');return render()}
 if(t.dataset.rcadd!==undefined||t.dataset.rcdel!==undefined){const a=cfgOf(E()).ctas[+(t.dataset.rcadd??t.dataset.rcdel)];a.cols??=[];if(t.dataset.rcadd!==undefined)a.cols.push({nom:'',sig:'',tipo:'',mov:'',nomi:'',form:''});else a.cols.pop();save('base');return render()}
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
 if(t.closest('#cfgSel')){ui.cfgAb=!ui.cfgAb;return render()}
 const cf=t.closest('[data-cfg]');if(cf){ui.mod='Empresas';ui.tab=+cf.dataset.cfg;ui.per='';ui.cfgEmp=null;return render()}
 const m=t.closest('[data-m]');if(m){ui.cfgAb=false;ui.mod=m.dataset.m;ui.tab=0;ui.per='';ui.cfgEmp=null;return render()}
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
  if(t.id==='bkE'){const h=new Date().toISOString().slice(0,10);Seg.sellarTexto(JSON.stringify(db)).then(tx=>{dl('copia-conciliacion-'+h+'.json',tx,'application/json');localStorage.setItem('conc_bk',h);render()})}
 if(t.id==='extXlsx')todoXlsx();if(t.id==='nomXlsx')nominasXlsx();if(t.id==='siiRXlsx')siiRecibidasXlsx();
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
 if(t.dataset.rper!==undefined){cfgOf(E()).ctas[+t.dataset.rper].rper=t.value;save('base');return render()}
  if(t.dataset.rc!==undefined){const[ci,i,k]=t.dataset.rc.split('|'),c=cfgOf(E()).ctas[+ci].cols[+i];c[k]=t.value;if(k==='form')c.form=t.value.toUpperCase().replace(/\s+/g,'');save('base');return render()}
 if(t.dataset.csel!==undefined){cfgOf(E()).ctas[+t.dataset.csel].sel=t.checked;save();return}
 if(t.dataset.cn!==undefined){cfgOf(E()).ctas[+t.dataset.cn].n=t.value.trim();save();return}
 if(t.dataset.cnom!==undefined){cfgOf(E()).ctas[+t.dataset.cnom].nom=t.value.trim();save();return}
 if(t.dataset.cnat!==undefined){cfgOf(E()).ctas[+t.dataset.cnat].nat=t.value;save();return render()}
 if(t.dataset.cidx!==undefined){cfgOf(E()).ctas[+t.dataset.cidx].contra=t.value;save();return render()}
 if(t.dataset.cman!==undefined){const a=cfgOf(E()).ctas[+t.dataset.cman];(a.man??={})[ui.per||'todo']=t.value===''?null:num(t.value);save();return render()}
 if(t.id==='siiFile'){const fs=[...t.files];if(!fs.length)return;
  (async()=>{const msg=await Progreso.con('Cargando SII',async p=>{const res=[],e0=E();let ip=0;
   for(const f of fs){await p(100*ip++/fs.length,f.name+' ('+ip+'/'+fs.length+')');try{const e=empDe(f.name)||e0;e.sii??={E:[],R:[]};const b=await f.arrayBuffer();let tx=new TextDecoder('utf-8').decode(b);if(tx.includes('�'))tx=new TextDecoder('windows-1252').decode(b);
    const cab=tx.split(/\r?\n/)[0]||'',tp=/emitid/i.test(f.name)?'E':/recibid/i.test(f.name)?'R':/Destinatario/.test(cab)?'E':/Emisor/.test(cab)?'R':(ui.siiT||'E');
    const rows=parseSII(tx,tp).filter(r=>r.fac),ps=new Set(rows.map(r=>r.per));e.sii[tp]=e.sii[tp].filter(r=>!ps.has(r.per)).concat(rows);unirSII(e,tp,rawSII(tx));
    res.push(f.name+' → '+(tp==='E'?'emitidas':'recibidas')+(e!==e0?' de '+e.nombre:'')+': '+rows.length+' facturas ('+[...ps].join(', ')+')')}catch(x){res.push(f.name+' → no se pudo leer: '+x.message)}}
   save();return res.join('\n')});alert(msg);render()})();t.value='';return} if(t.id==='nomFile'){const f=t.files[0];if(!f)return;avisarCarga(cargarNominas(f));return}
 if(t.id==='selA'){ui.cfgAb=false;db.area=t.value===AREAS[0]?'':t.value;ui.per='';ui.mod=db.area?AREA_MOD[db.area][0]:'Inicio';ui.tab=0;save();return render()}
 if(t.id==='selE'){db.sel=t.value;ui.per='';ui.mod='Inicio';ui.tab=0;save();render()}
 if(t.dataset&&t.dataset.fk){((ui.flt??={})[ui.tab===0?'R':ui.tab===1?'S':'D']??={})[t.dataset.fk]=t.value;return render()}
 if(t.id==='selP'||t.id==='selP3'){ui.per=t.value;render()}
 if(t.id==='selY'){ui.eje=t.value;render()}
 if(t.id==='file'&&t.dataset.k==='mayor'&&/\.xlsx$/i.test(t.files[0]?.name||'')){const f0=t.files[0];Progreso.con('Cargando mayor · '+f0.name,async p=>{const b=await Progreso.leer(f0,p,0,40);await p(45,'Leyendo el Excel…');const rows=await readXlsx(b);await p(80,'Guardando movimientos…');const L=importMayorXlsx(rows),[n,m]=loadRows('mayor',L);return n+' movimientos cargados ('+m+' mes/es).'}).then(msg=>{alert(msg);render()}).catch(x=>alert('No se pudo leer el Excel: '+x.message));t.value='';return}
 if(t.id==='file'&&t.files.length&&[...t.files].every(f=>/\.xlsx$/i.test(f.name))){cargarLibros([...t.files],document.getElementById('fk')?.value||'R');t.value='';return}
 if(t.id==='file'||t.id==='bkI'){const f=t.files[0];if(!f)return;const r=new FileReader(),pg=Progreso.inicio('Cargando '+f.name);r.onprogress=ev=>{if(ev.lengthComputable)pg.paso(95*ev.loaded/ev.total)};r.onerror=()=>pg.fin(true);r.onload=()=>{pg.paso(100);setTimeout(()=>{pg.fin(true);
  if(t.id==='bkI'){(async()=>{try{const o=await Seg.abrirCopia(JSON.parse(r.result));if(!o||!Array.isArray(o.emp)||!o.aj)throw 0;if(!o.__adoptada&&!confirm('Se sustituirán TODOS los datos actuales por la copia ('+o.emp.length+' empresas). ¿Continuar?'))return;db=o;if(!db.emp.some(e=>e.id===db.sel))db.sel=db.emp[0]?.id??null;save();render()}catch(x){alert(x&&/cifrada|cancelada/i.test(x.message||'')?x.message:'Copia no válida')}finally{t.value=''}})();return}
  const k=t.dataset.k,rows=parseCSV(r.result,k==='libro'?LCOLS:MCOLS),[n,m]=loadRows(k,rows);alert(n+' líneas cargadas ('+m+' meses)');render()},50)};r.readAsText(f,'utf-8')}});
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
 ed:{},nom:{},
 cas:{ruta:a=>['cas',...a],ent:a=>a[2].endsWith('_n')},
 mod:{ruta:a=>['modImp',...a]},
 prs:{ruta:a=>['pres',...a]}};
