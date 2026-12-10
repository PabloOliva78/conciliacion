// Todas las celdas que se escriben a mano, y cómo localizar una de ellas tras repintar la pantalla
const CELDAS_SEL='td[data-lb],td[data-cas],td[data-mod],td[data-prs],td[data-ed],td[data-sl]',selCelda=td=>{const at=['lb','cas','mod','prs','ed','sl'].find(a=>td.dataset[a]!==undefined);return'td[data-'+at+'="'+td.dataset[at]+'"]'};
const celdaDe=t=>t&&t.dataset?(t.dataset.lb!==undefined?'lb':t.dataset.sl!==undefined?'sl':Object.keys(CELDAS).find(k=>t.dataset[k]!==undefined)):undefined;
function guardarCelda(e,ruta,v){const pila=[e];let o=e;for(const k of ruta.slice(0,-1)){if(v===null&&o[k]===undefined){return}o=o[k]??={};pila.push(o)}
 const u=ruta[ruta.length-1];if(v===null)delete o[u];else o[u]=v;
 for(let i=pila.length-1;i>0;i--){if(Object.keys(pila[i]).length)break;delete pila[i-1][ruta[i-1]]}}
function editarMayor(t,e){
 const[i,k]=t.dataset.ed.split('|'),m=e.mayor[+i];if(!m)return;
 const v=t.textContent.replace(/\s+/g,' ').trim();
 if(t.dataset.esc){delete t.dataset.esc;return render()}
 if(k==='fecha'){if(!/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(v))return render();const[d,mo,y]=v.split(/[\/\-.]/);const f=d.padStart(2,'0')+'/'+mo.padStart(2,'0')+'/'+y;if(f===m.fecha)return render();m.fecha=f}
 else if(k==='debe'||k==='haber'){const n=Math.round(num(v)*100)/100;if(n===m[k])return render();m[k]=n}
 else{if(v===(m[k]||''))return;m[k]=v;save();return}
 save();render()}
function editarSii(t,e){
 const[tp,ri,ci]=t.dataset.sl.split('|'),q=e.siiL?.[tp]?.r[+ri];if(!q)return;
 if(t.dataset.esc){delete t.dataset.esc;return render()}
 const v=t.textContent.replace(/\s+/g,' ').trim();if(v!==(q.v[+ci]||'')){q.v[+ci]=v;save()}render()}
function editarLibro(t,e){
 const[i,k]=t.dataset.lb.split('|'),r=e.libro[+i];if(!r)return;
 if(t.dataset.esc){delete t.dataset.esc;return render()}
 const v=t.textContent.replace(/\s+/g,' ').trim(),r2=x=>Math.round(x*100)/100;
 if(k==='fecha'||k==='ffac'){if(v===''&&k==='ffac')r.ffac='';else{if(!/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(v))return render();const[d,mo,y]=v.split(/[\/\-.]/);r[k]=d.padStart(2,'0')+'/'+mo.padStart(2,'0')+'/'+y}}
 else if(k==='base'||k==='cuota'){r[k]=r2(num(v))}
 else if(k==='pct'){r.cuota=r2(num(r.base)*num(v)/100)}
 else if(k==='rec'){if(v==='')delete r.rec;else r.rec=r2(num(v))}
 else if(k==='codigo'){r.codigo=v.toUpperCase()}
 else if(k==='pais'){const q=v.toUpperCase().match(/^[A-Z]{2,3}/),pp=q&&paisDeSiglas(q[0]);if(v==='')delete r.pais;else if(pp)r.pais=pp.c;else return render()}
 else if(k==='exen'){if(v==='')delete r.exenc;else r.exenc=v}
 else if(k==='clasif'){if(v==='')delete r.clasif;else r.clasif=v}
 else if(k==='orig'){const x=/^s/i.test(v)?'S':/^r/i.test(v)?'R':null;if(!x)return render();r.orig=x;r.origM=1;r.libro=x;r.mov=false}
 else if(k==='tercero'||k==='factura'||k==='nif'||k==='asiento'){r[k]=v}
 else return;
 save();render()}
document.addEventListener('keydown',ev=>{const k=celdaDe(ev.target);if(!k)return;
 // Navegación común a todas las tablas editables (libros, casillas, modelos, presentados, mayor): Tab/Mayús+Tab recorren la fila y saltan a la siguiente; Intro baja a la misma columna.
 if((ev.key==='Tab'||ev.key==='Enter')&&ev.target.tagName==='TD'){ev.preventDefault();const td=ev.target,tr=td.parentElement,fila=[...tr.querySelectorAll(CELDAS_SEL)],i=fila.indexOf(td),de=x=>x.querySelectorAll(CELDAS_SEL);let sig=null;
  if(ev.key==='Enter'){const f2=ev.shiftKey?tr.previousElementSibling:tr.nextElementSibling;sig=f2&&de(f2)[i]}
  else if(ev.shiftKey){sig=fila[i-1]||(tr.previousElementSibling&&[...de(tr.previousElementSibling)].pop())}
  else{sig=fila[i+1]||(tr.nextElementSibling&&de(tr.nextElementSibling)[0])}
  ui.focoLb=selCelda(sig||td);td.blur();return}
 if(ev.key==='Enter'){ev.preventDefault();ev.target.blur()}else if((k==='ed'||k==='lb'||k==='sl')&&ev.key==='Escape'){ev.target.dataset.esc='1';ev.target.blur()}});
document.addEventListener('focusout',ev=>{const t=ev.target,k=celdaDe(t),e=k&&E();if(!e)return;
 if(k==='ed')return editarMayor(t,e);
 if(k==='lb')return editarLibro(t,e);
 if(k==='sl')return editarSii(t,e);
 const a=t.dataset[k].split('|'),d=CELDAS[k],v=t.textContent.trim(),n=num(v);
 guardarCelda(e,d.ruta(a),v===''||v==='—'?null:d.ent&&d.ent(a)?Math.round(n):Math.round(n*100)/100);save();render()});
