/* Filtros con búsqueda: al pulsar un desplegable con muchas opciones (o un filtro de columna), en vez de la lista de siempre sale una caja redondeada con un campo en blanco
   donde se puede ESCRIBIR para buscar (sin distinguir mayúsculas ni acentos) y la lista de abajo se va reduciendo; clic en una opción, o ↑ ↓ y Intro, para elegirla; Esc cierra.
   Elegir una opción cambia el desplegable de verdad (se dispara su evento «change»), así que cada filtro de la app sigue funcionando igual que antes.
   Todo ocurre en la página: no se envía ni se guarda nada. */
(()=>{
if(typeof document==='undefined'||typeof document.createElement!=='function'||!document.head)return; // sin página real (pruebas de lógica) no hace nada
const MIN_OPC=7,norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const st=document.createElement('style');st.textContent='#fbx{position:fixed;z-index:99998;background:#fff;border:2px solid #1a73e8;border-radius:14px;box-shadow:0 10px 30px rgba(22,53,95,.28);padding:8px;font-family:inherit;color:#16355f}#fbx input{box-sizing:border-box;width:100%;border:2px solid #1a73e8;background:#e8f0fe;border-radius:12px;padding:6px 12px;font:inherit;font-size:17px;color:#16355f;outline:none}#fbx .fl_l{max-height:min(46vh,360px);overflow:auto;margin-top:6px}#fbx .fl_o{padding:5px 12px;border-radius:10px;cursor:pointer;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fbx .fl_o:hover,#fbx .fl_o.sel{background:#e8f0fe}#fbx .fl_o.act{font-weight:700;border:1.5px solid #1a73e8;background:#e8f0fe;padding:3.5px 10.5px}#fbx .fl_n{padding:6px 12px;color:#5f6b7a;font-size:15px}';
document.head.appendChild(st);
let box=null,cur=null;
const cerrar=()=>{if(box){box.remove();box=null;cur=null}};
function abrir(s){
 cerrar();const ops=[...s.options].map((o,i)=>({i,v:o.value,t:o.textContent,dis:o.disabled})).filter(o=>!o.dis);
 cur=s;box=document.createElement('div');box.id='fbx';
 const r=s.getBoundingClientRect(),w=Math.max(r.width,260);
 box.style.left=Math.max(8,Math.min(r.left,innerWidth-w-12))+'px';box.style.width=w+'px';
 const inp=document.createElement('input');inp.type='text';inp.placeholder='Escribe para buscar…';inp.setAttribute('autocomplete','off');inp.spellcheck=false;
 const lst=document.createElement('div');lst.className='fl_l';box.append(inp,lst);document.body.appendChild(box);
 const abajo=innerHeight-r.bottom,alto=Math.min(innerHeight*.46,360)+70;
 if(abajo<alto&&r.top>abajo)box.style.bottom=(innerHeight-r.top+4)+'px';else box.style.top=(r.bottom+4)+'px';
 let vis=[],pos=0;
 const pinta=()=>{const q=norm(inp.value).trim(),pal=q.split(/\s+/).filter(Boolean);
  vis=ops.filter(o=>{const n=norm(o.t);return pal.every(p=>n.includes(p))});pos=Math.max(0,Math.min(pos,vis.length-1));
  lst.innerHTML='';
  if(!vis.length){const n=document.createElement('div');n.className='fl_n';n.textContent='Nada coincide con «'+inp.value+'»';lst.appendChild(n);return}
  vis.slice(0,400).forEach((o,k)=>{const d=document.createElement('div');d.className='fl_o'+(o.v===s.value?' act':'')+(k===pos?' sel':'');d.textContent=o.t||'(todos)';d.title=o.t;d.dataset.k=k;lst.appendChild(d)});
  if(vis.length>400){const n=document.createElement('div');n.className='fl_n';n.textContent='… '+(vis.length-400)+' más: escribe para acotar';lst.appendChild(n)}
  const a=lst.querySelector('.sel');if(a)a.scrollIntoView({block:'nearest'})};
 const elegir=o=>{if(!o)return;const e=cur;cerrar();if(e.value!==o.v){e.value=o.v;e.dispatchEvent(new Event('change',{bubbles:true}))}e.focus&&e.focus()};
 inp.addEventListener('input',()=>{pos=0;pinta()});
 inp.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){ev.preventDefault();const e=cur;cerrar();e&&e.focus&&e.focus();return}
  if(ev.key==='ArrowDown'){ev.preventDefault();pos=Math.min(vis.length-1,pos+1);pinta();return}
  if(ev.key==='ArrowUp'){ev.preventDefault();pos=Math.max(0,pos-1);pinta();return}
  if(ev.key==='Enter'){ev.preventDefault();elegir(vis[pos])}});
 lst.addEventListener('mousedown',ev=>{const d=ev.target.closest('.fl_o');if(!d)return;ev.preventDefault();elegir(vis[+d.dataset.k])});
 lst.addEventListener('mousemove',ev=>{const d=ev.target.closest('.fl_o');if(!d||+d.dataset.k===pos)return;lst.querySelector('.sel')?.classList.remove('sel');d.classList.add('sel');pos=+d.dataset.k});
 pos=Math.max(0,vis.findIndex(o=>o.v===s.value));pinta();inp.focus()}
document.addEventListener('mousedown',ev=>{
 const s=ev.target.closest&&ev.target.closest('select');
 if(box&&!(ev.target.closest&&ev.target.closest('#fbx'))){const igual=s&&s===cur;cerrar();if(igual){ev.preventDefault();return}}
 if(!s||s.multiple||s.disabled||ev.button!==0||s.closest('#seg-ov'))return;
 if(!(s.matches('[data-fk]')||s.closest('th.fl')||s.options.length>=MIN_OPC)){return}
 ev.preventDefault();ev.stopImmediatePropagation();setTimeout(()=>{if(document.body.contains(s))abrir(s)},0)},true);
window.addEventListener('scroll',ev=>{if(box&&!(ev.target&&ev.target.closest&&ev.target.closest('#fbx')))cerrar()},true);
window.addEventListener('resize',cerrar);
})();
