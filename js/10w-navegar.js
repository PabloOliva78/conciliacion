/* Ir de una conciliación a la factura y volver (copiado de ContaGestión): pinchas el nº de factura o un importe y te lleva al libro de IVA o al libro del SII con esa factura ya filtrada; arriba a la derecha sale «← Volver» a la conciliación de la que vienes.
   Es solo navegación: no cambia ningún dato. */
const suelto=f=>String(f||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^0+(?=.)/,'');
const navLink=(dst,s,fac,txtOrigen,texto,title)=>fac?'<a href="#" class="lnk-fac" data-nav="'+dst+'" data-s="'+s+'" data-fac="'+esc(fac)+'" data-txt="'+esc(txtOrigen)+'" title="'+esc(title||(dst==='sii'?'Abrir el registro del SII de esta factura':dst==='intra'?'Ver en el Intrastat las líneas de esta factura':'Abrir esta factura en el libro de IVA'))+'">'+texto+'</a>':texto;
const Nav={
 ir(dst,s,fac,txt){const e=E();if(!e||!fac)return;
  const cp=x=>x==null?x:JSON.parse(JSON.stringify(x));
  ui.vuelta={mod:ui.mod,tab:ui.tab,txt:txt||'la pantalla anterior',per:ui.per,ngPerS:ui.ngPerS,itConcMes:ui.itConcMes,flt:cp(ui.flt),slF:cp(ui.slF),siiT:ui.siiT,siiF:ui.siiF,itF:cp(ui.itF)};
  if(dst==='libro'){const lado=s==='E'?'R':'S',l=(e.libro||[]).find(r=>ladoDe(r)===lado&&suelto(r.factura)===suelto(fac));
   ui.mod='Libros IVA';ui.tab=s==='E'?0:1;ui.per=ui.ngPerS||'';(ui.flt??={})[lado]={factura:String(l?l.factura:fac)}}
  else if(dst==='sii'){const L=e.siiL&&e.siiL[s],cF=L?L.h.findIndex(x=>x.startsWith('Nº Serie')):-1,q=L&&cF>=0?L.r.find(r=>suelto(r.v[cF])===suelto(fac)):null;
   ui.mod='Libros agregados SII';ui.tab=0;ui.siiT=s;ui.siiF='libro';if(L&&cF>=0){(ui.slF??={})[s]={[cF]:q?'='+q.v[cF]:String(fac)}}}
  else if(dst==='intra'){ui.mod='Informativas';ui.tab=Math.max(0,MODS.Informativas.t.indexOf('Intrastat'));ui.itF={fac:String(fac)}}
  render();window.scrollTo&&window.scrollTo(0,0)},
 go(dst,txt){const e=E();if(!e)return;const cp=x=>x==null?x:JSON.parse(JSON.stringify(x));
  ui.vuelta={mod:ui.mod,tab:ui.tab,txt:txt||'la pantalla anterior',per:ui.per,ngPerS:ui.ngPerS,itConcMes:ui.itConcMes,flt:cp(ui.flt),slF:cp(ui.slF),siiT:ui.siiT,siiF:ui.siiF,itF:cp(ui.itF)};
  const m=ui.itConcMes||ui.itMes||0,y=presYear(e);
  if(dst==='libro'){ui.mod='Libros IVA';ui.tab=0;ui.flt=null;ui.per=m?perK(y+'-'+String(m).padStart(2,'0')):''}
  else if(dst==='intra'){ui.mod='Informativas';ui.tab=Math.max(0,MODS.Informativas.t.indexOf('Intrastat'));ui.itF=null;if(m)ui.itMes=m}
  render();window.scrollTo&&window.scrollTo(0,0)},
 volver(){const v=ui.vuelta;if(!v)return;ui.vuelta=null;ui.mod=v.mod;ui.tab=v.tab;ui.per=v.per;ui.ngPerS=v.ngPerS;ui.itConcMes=v.itConcMes;ui.flt=v.flt;ui.slF=v.slF;ui.siiT=v.siiT;ui.siiF=v.siiF;ui.itF=v.itF;render()},
 quitar(){ui.vuelta=null;Nav.barra()},
 barra(){if(typeof document==='undefined'||typeof document.createElement!=='function'||!document.body)return;
  let b=document.getElementById('nav-vuelta');const v=ui.vuelta;
  if(v&&ui.mod===v.mod&&ui.tab===v.tab){ui.vuelta=null}
  if(!ui.vuelta){if(b&&b.parentNode)b.parentNode.removeChild(b);return}
  if(!b||!b.style){b=document.createElement('div');b.id='nav-vuelta';document.body.appendChild(b)}
  b.innerHTML='<button id="navVolver">← Volver a '+esc(ui.vuelta.txt)+'</button><button id="navQuitar" title="Quitar este aviso">✕</button>'}};
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('click',ev=>{const t=ev.target,c=t&&t.closest?t.closest('[data-nav],[data-navgo],#navVolver,#navQuitar'):null;if(!c)return;ev.preventDefault();
  if(c.id==='navVolver')return Nav.volver();if(c.id==='navQuitar')return Nav.quitar();
  if(c.dataset.navgo)return Nav.go(c.dataset.navgo,'349');
  Nav.ir(c.dataset.nav,c.dataset.s,c.dataset.fac,c.dataset.txt)});
 if(document.head&&typeof document.createElement==='function'){const s=document.createElement('style');s.textContent='.lnk-fac{color:#1a73e8;text-decoration:none;border-bottom:1px dashed #1a73e8;cursor:pointer}.lnk-fac:hover{background:#e8f0fe}#nav-vuelta{position:fixed;right:24px;bottom:24px;z-index:9000;display:flex;gap:6px;align-items:center;border:1.5px solid #1a73e8;background:#e8f0fe;border-radius:14px;padding:8px 10px;box-shadow:0 2px 10px rgba(22,53,95,.18)}#nav-vuelta button{border:1.5px solid #1a73e8;border-radius:10px;background:#fff;color:#16355f;padding:5px 12px;font:inherit;cursor:pointer}#nav-vuelta #navQuitar{padding:5px 9px}';document.head.appendChild(s)}}

