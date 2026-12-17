// Todas las celdas que se escriben a mano, y cómo localizar una de ellas tras repintar la pantalla
const CELDAS_SEL='td[data-lb],td[data-cas],td[data-mod],td[data-prs],td[data-ed],td[data-sl],td[data-nom],td[data-nomg]',selCelda=td=>{const at=['lb','cas','mod','prs','ed','sl','nom','nomg'].find(a=>td.dataset[a]!==undefined);return'td[data-'+at+'="'+td.dataset[at]+'"]'};
const celdaDe=t=>t&&t.dataset?(t.dataset.lb!==undefined?'lb':t.dataset.sl!==undefined?'sl':t.dataset.nomg!==undefined?'nomg':Object.keys(CELDAS).find(k=>t.dataset[k]!==undefined)):undefined;
const guardarCelda=(e,ruta,v)=>Celdas.guardar(e,ruta,v);
/* columnas de nómina y modelo 200 del resumen de una cuenta: lo escrito manda; 0 o vacío devuelve lo del Excel de la nómina o lo presentado (que no se tocan) */
function editarNomGest(t,e){
 const[n,campo,per]=t.dataset.nomg.split('|'),a=cfgOf(e).ctas.find(x=>x.n===n);if(!a)return;
 if(t.dataset.esc){delete t.dataset.esc;return render()}
 if(!t.dataset.sucia)return trasCelda(t,false); // solo se ha pasado por la celda
 const txt=t.textContent.trim(),v=txt===''||txt==='—'||txt==='-'?0:ngR(num(txt));
 if(t.dataset.v!==''&&v===ngR(+t.dataset.v))return trasCelda(t,false);
 const m=((a.nomMan??={})[campo]??={});if(v===0){delete m[per];if(campo.startsWith('m200'))Celdas.guardar(e,['modImp','m200',per],null)}else m[per]=v;
 save('base');t.textContent=v===0?'…':fmt(v);trasCelda(t,true)}
/* la celda ya enseña lo escrito: el cursor pasa a la siguiente sin esperar y los totales se repintan cuando dejas de teclear */
function trasCelda(t,cambio){delete t.dataset.sucia;const f=ui.focoLb;ui.focoLb=null;
 if(f&&!ui.__rt){const x=document.querySelector(f);if(x){x.focus({preventScroll:true});const g=document.createRange();g.selectNodeContents(x);const s=getSelection();s.removeAllRanges();s.addRange(g)}}
 if(cambio||rendPend)diferirRender()}
/* Editar una celda del extracto: la celda se actualiza al instante y el repintado completo (que con muchos asientos tarda segundos) se aplaza hasta que dejas de escribir,
   así se puede pasar a otra celda sin esperar. El guardado también espera unos segundos (ver save en 02-almacen.js). */
let tRend=null,rendPend=false;
/* el repintado espera a que no estés escribiendo (celda con texto sin confirmar); si el cursor está en una celda sin tocar, repinta y le devuelve el cursor */
document.addEventListener('input',ev=>{const t=ev.target;if(t&&t.dataset&&t.isContentEditable)t.dataset.sucia='1'});
const diferirRender=()=>{rendPend=true;clearTimeout(tRend);const f=()=>{const a=document.activeElement;if(a&&a.isContentEditable){if(a.dataset.sucia){tRend=setTimeout(f,500);return}const at=['lb','cas','mod','prs','ed','sl','nom','nomg'].find(x=>a.dataset[x]!==undefined);if(at)ui.focoLb=selCelda(a)}tRend=null;rendPend=false;render()};tRend=setTimeout(f,350)};
const txtMayor=(m,k)=>k==='fecha'?fes(m.fecha):k==='debe'||k==='haber'?fmt(m[k]):String(m[k]||'');
function editarMayor(t,e){
 const[i,k]=t.dataset.ed.split('|'),m=e.mayor[+i];if(!m)return;
 const v=t.textContent.replace(/\s+/g,' ').trim();
 const fin=cambio=>{delete t.dataset.sucia;t.textContent=txtMayor(m,k);const f=ui.focoLb;ui.focoLb=null;
  if(f&&!ui.__rt){const x=document.querySelector(f);if(x){x.focus({preventScroll:true});const g=document.createRange();g.selectNodeContents(x);const s=getSelection();s.removeAllRanges();s.addRange(g)}}
  if(cambio||rendPend)diferirRender()};
 if(t.dataset.esc){delete t.dataset.esc;return fin(false)}
 if(k==='fecha'){if(!/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(v))return fin(false);const[d,mo,y]=v.split(/[\/\-.]/);const f=d.padStart(2,'0')+'/'+mo.padStart(2,'0')+'/'+y;if(f===m.fecha)return fin(false);m.fecha=f}
 else if(k==='debe'||k==='haber'){const v2=v.replace(/[\u2212\u2013\u2012]/g,'-').replace(/^-\s*-+/,'-').replace(/^\((.*)\)$/,'-$1'),n=Math.round(num(v2)*100)/100;if(n===m[k])return fin(false);m[k]=n}
 else{if(v===(m[k]||''))return fin(false);m[k]=v}
 save('mayor');fin(true)}
function editarSii(t,e){
 const[tp,ri,ci]=t.dataset.sl.split('|'),q=e.siiL?.[tp]?.r[+ri];if(!q)return;
 if(t.dataset.esc){delete t.dataset.esc;return render()}
 let v=t.textContent.replace(/\s+/g,' ').trim();const kd=siiKind(e.siiL[tp].h[+ci]),ant=q.v[+ci]||'';
  if((kd==='imp'||kd==='pct')&&v!==''){if(/^-?[\d.,]+\s*%?$/.test(v)){if(Math.abs(num(v)-num(ant))<1e-9&&/^-?\d[\d.,]*$/.test(ant)){return render()}v=String(Math.round(num(v)*100)/100).replace('.',',')}else return render()}
  if(v!==ant){q.v[+ci]=v;save('siiL')}render()}
function editarLibro(t,e){
 const[i,k]=t.dataset.lb.split('|'),r=e.libro[+i];if(!r)return;
 if(t.dataset.esc){delete t.dataset.esc;return render()}
 if(!t.dataset.sucia)return trasCelda(t,false); // solo se ha pasado por la celda: ni se guarda ni se repinta
 const v=t.textContent.replace(/\s+/g,' ').trim(),r2=ngR;
 if(k==='fecha'||k==='ffac'){if(v===''&&k==='ffac')r.ffac='';else{if(!/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(v))return render();const[d,mo,y]=v.split(/[\/\-.]/);r[k]=d.padStart(2,'0')+'/'+mo.padStart(2,'0')+'/'+y}}
 else if(k==='base'||k==='cuota'){r[k]=r2(num(v))}
 else if(k==='pct'){r.cuota=r2(num(r.base)*num(v)/100)}
 else if(k==='rec'){if(v==='')delete r.rec;else r.rec=r2(num(v))}
 else if(k==='codigo'){r.codigo=v.toUpperCase();if(!r.origM){r.libro=ladoDe(r);r.mov=r.src==='R'&&r.libro==='S'}}
 else if(k==='pais'){const q=v.toUpperCase().match(/^[A-Z]{2,3}/),pp=q&&paisDeSiglas(q[0]);if(v==='')delete r.pais;else if(pp)r.pais=pp.c;else return render()}
 else if(k==='exen'){if(v==='')delete r.exenc;else r.exenc=v}
 else if(k==='clasif'){if(v==='')delete r.clasif;else if(v!==clasifTxt(r))r.clasif=v;else return}
 else if(k==='orig'){const x=/^s/i.test(v)?'S':/^r/i.test(v)?'R':null;if(!x)return render();r.orig=x;r.origM=1;r.libro=x;r.mov=false}
 else if(k==='tercero'||k==='factura'||k==='nif'||k==='asiento'){r[k]=v}
 else return;
 save('libro');trasCelda(t,true)}
/* al entrar en un Debe/Haber del extracto que muestra el guion de «cero», se selecciona para escribir encima (si no, «-» y luego «-500» daba «--500») */
document.addEventListener('focusin',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.ed&&/\|(debe|haber)$/.test(t.dataset.ed)&&t.textContent.trim()==='-'){const g=document.createRange();g.selectNodeContents(t);const q=getSelection();q.removeAllRanges();q.addRange(g)}});
document.addEventListener('keydown',ev=>{const k=celdaDe(ev.target);if(!k)return;
 // Navegación común a todas las tablas editables (libros, casillas, modelos, presentados, mayor): Tab/Mayús+Tab recorren la fila y saltan a la siguiente; Intro baja a la misma columna.
 if((ev.key==='Tab'||ev.key==='Enter')&&ev.target.tagName==='TD'){ev.preventDefault();const td=ev.target,tr=td.parentElement,fila=[...tr.querySelectorAll(CELDAS_SEL)],i=fila.indexOf(td),de=x=>x.querySelectorAll(CELDAS_SEL);let sig=null;
  if(ev.key==='Enter'){const f2=ev.shiftKey?tr.previousElementSibling:tr.nextElementSibling;sig=f2&&de(f2)[i]}
  else if(ev.shiftKey){sig=fila[i-1]||(tr.previousElementSibling&&[...de(tr.previousElementSibling)].pop())}
  else{sig=fila[i+1]||(tr.nextElementSibling&&de(tr.nextElementSibling)[0])}
  ui.focoLb=selCelda(sig||td);td.blur();return}
 if(ev.key==='Enter'){ev.preventDefault();ev.target.blur()}else if((k==='ed'||k==='lb'||k==='sl')&&ev.key==='Escape'){ev.target.dataset.esc='1';ev.target.blur()}});
/* línea nueva a mano en el extracto de una cuenta, y quitar una línea del libro de IVA */
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-addm],[data-lbx],[data-mrx]');if(!b)return;const e=E();if(!e)return;
  if(b.dataset.mrx!==undefined){const i=+b.dataset.mrx,r=e.mayor&&e.mayor[i];if(!r)return;if(!confirm('¿Quitar este asiento del extracto?\n'+(r.fecha||'')+' · '+(r.asiento||'')+' · '+(r.concepto||'')+' · debe '+fmt(num(r.debe))+' · haber '+fmt(num(r.haber))+'\n\nSe quita de la app (los totales y el resumen se recalculan). Si vuelves a cargar el mayor, volverá a entrar.'))return;e.mayor.splice(i,1);save();render();return}
 if(b.dataset.addm!==undefined){const a=cfgOf(e).ctas[+b.dataset.addm];if(!a)return;const hoy=new Date(),p2=n=>String(n).padStart(2,'0'),f=/^\d{4}-\d{2}$/.test(ui.per||'')?'01/'+ui.per.slice(5)+'/'+ui.per.slice(0,4):p2(hoy.getDate())+'/'+p2(hoy.getMonth()+1)+'/'+hoy.getFullYear();
  e.mayor.push({fecha:f,cuenta:a.n,debe:0,haber:0,asiento:'MANUAL',concepto:'Línea manual',manual:true});save();render();return}
 const i=+b.dataset.lbx,r=e.libro&&e.libro[i];if(!r)return;if(!confirm('¿Quitar esta línea del libro?\n'+(r.fecha||'')+' · '+(r.factura||'')+' · '+(r.tercero||'')+' · base '+fmt(num(r.base))))return;e.libro.splice(i,1);save();render()});
// Al pasar de una celda editada a otra con el ratón, el repintado de la primera quitaba la segunda de debajo del clic y la escritura se perdía:
// antes de guardar se apunta a qué celda va el foco para dárselo tras repintar (como ya hace Tab), y después se limpia el aviso.
document.addEventListener('focusout',ev=>{const t=ev.target,rt=!ui.focoLb&&celdaDe(t)&&ev.relatedTarget&&ev.relatedTarget.closest&&ev.relatedTarget.closest(CELDAS_SEL);ui.__rt=rt?1:0;if(rt)ui.focoLb=selCelda(rt)});
document.addEventListener('focusout',ev=>{const t=ev.target,k=celdaDe(t),e=k&&E();if(!e)return;
 if(k==='ed')return editarMayor(t,e);
 if(k==='lb')return editarLibro(t,e);
 if(k==='sl')return editarSii(t,e);
 if(k==='nom')return nomEditar(t,e);
 if(k==='nomg')return editarNomGest(t,e);
 const a=t.dataset[k].split('|'),d=CELDAS[k],v=t.textContent.trim(),n=num(v);
 const ruta=d.ruta(a),nv=v===''||v==='—'?null:d.ent&&d.ent(a)?Math.round(n):Math.round(n*100)/100;
 if(!t.dataset.sucia&&(Celdas.leer(e,ruta)??null)===nv)return trasCelda(t,false);
 guardarCelda(e,ruta,nv);save('base');t.textContent=nv===null?'—':fmt(nv);trasCelda(t,true)});
document.addEventListener('change',ev=>{const s=ev.target;if(!s||!s.matches||!s.matches('select[data-exen]'))return;const e=E(),r=e&&e.libro&&e.libro[+s.dataset.exen];if(!r)return;
 const auto=Math.abs(num(r.cuota))>0.004?'':exenDe(r.codigo);if(s.value==='__auto'||s.value===auto)delete r.exenc;else r.exenc=s.value;delete r.clasif;save();render()});
/* extracto de cuentas: la columna de quitar asiento está oculta; sale al pinchar dos veces el saldo y se oculta al salir de ella */
const ocultaX=()=>document.querySelectorAll('table.ext:not(.xoc)').forEach(t=>t.classList.add('xoc'));
document.addEventListener('dblclick',ev=>{const td=ev.target.closest&&ev.target.closest('td[data-sdo]'),t=td&&td.closest('table.ext');if(t)t.classList.remove('xoc')});
document.addEventListener('mouseout',ev=>{const a=ev.target.closest&&ev.target.closest('td.c-x');if(!a)return;const n=ev.relatedTarget;if(n&&n.closest&&n.closest('td.c-x'))return;ocultaX()});
document.addEventListener('click',ev=>{if(ev.target.closest&&ev.target.closest('td.c-x,td[data-sdo]'))return;ocultaX()});
document.addEventListener('focusout',()=>{if(ui.__rt){ui.__rt=0;ui.focoLb=null}});
