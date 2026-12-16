/* Pantalla de acceso y de usuarios: SOLO interfaz (formulario, collage de logos, avisos, bloqueo de botones según el rol).
   El motor (cifrado, usuarios, contraseñas, roles) está en 00-seguridad.js y aquí se usa únicamente a través de «Seg». */
(()=>{
 const {crearAdmin,entrar,alta,cambiarRol,restablecer,quitar,cambiarMiClave,ROLES}=Seg,E_=()=>Seg.estado();
 let tRev=0;
 function aviso(m){if(typeof document==='undefined'||!document.body||typeof document.createElement!=='function')return;
  let t=document.getElementById('seg-toast');if(!t||!t.style){t=document.createElement('div');t.id='seg-toast';document.body.appendChild(t)}
  t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>{t.style.display='none'},3500)}
 // el lector no guarda nada: lo que cambie en pantalla se descarta volviendo a leer lo guardado
 function avisoLectura(){aviso('Modo lectura: los cambios no se guardan.');clearTimeout(tRev);
  tRev=setTimeout(()=>{if(!Almacen.asincrono)return;Almacen.cargar().then(d=>{db=d;VER_DATOS++;render()}).catch(()=>{})},50)}
 const ADMIN='[data-del],#alta,#bkE,#bkI,#aGo,#copiaBtn,#copiaCambia';
 const BLANCOS='.top select,#exp,[data-tabla-todo],[data-slf],[data-slfq],#fltX,#selE,#selY,#selP,.tb2';
 function aplicarRol(){const {yo}=E_();if(typeof document==='undefined'||!yo)return;
  const a=document.getElementById('app');if(a&&a.classList)a.classList.toggle('rol-lector',yo.rol==='lector');
  if(yo.rol!=='lector')return;const mn=document.getElementById('mn');if(!mn||typeof mn.querySelectorAll!=='function')return;
  mn.querySelectorAll('button,input[type=file],textarea,td input,td select,[contenteditable]').forEach(x=>{
   if((x.matches&&x.matches(BLANCOS))||(x.closest&&x.closest('th.fl')))return;
   x.disabled=true;if(x.getAttribute&&x.getAttribute('contenteditable')!==null)x.setAttribute('contenteditable','false')})}
 const chip=()=>{const {yo}=E_();return yo?'<div class="segchip r-'+yo.rol+'" id="segChip"><b>'+esc(yo.nombre)+'</b><span>'+ROLES[yo.rol]+(yo.rol==='lector'?' · solo lectura':'')+'</span><button id="segSalir">Salir</button><span id="segVer" style="font-size:12px;color:#5b6f8f" title="Si no coincide con la de GitHub, refresca con Ctrl+Shift+R">Versión '+(typeof APP_VERSION!=='undefined'?APP_VERSION:'')+'</span></div>':''};
 /* ---- pantalla de acceso (antes de cargar ningún dato) ---- */
 function overlay(h){let o=document.getElementById('seg-ov');if(!o||!o.style){o=document.createElement('div');o.id='seg-ov';document.body.appendChild(o)}o.innerHTML=h;return o}
 /* Collage de logos: posiciones repartidas sin simetría, calculadas con una semilla fija (siempre sale igual para el mismo tamaño de ventana). */
 function colocarLogos(){
  const ov=document.getElementById('seg-ov'),col=ov&&ov.querySelector('.seg-collage'),fo=ov&&ov.querySelector('#seg-f');if(!col||!fo)return;
  const im=[].slice.call(col.children),N=Math.floor(im.length/3),W0=window.innerWidth,H0=window.innerHeight;
  im.forEach(i=>i.classList.add('seg-off'));if(W0<=900||!N)return;
  const r=fo.getBoundingClientRect(),k=Math.max(.7,Math.min(1.5,W0/1500));let seed=20261211;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  const bag=[],take=()=>{if(!bag.length){const a=[];for(let i=0;i<N;i++)a.push(i);for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}[].push.apply(bag,a)}return bag.pop()};
  const col2=[],usado={};let n=0;
  for(let tr=0;tr<20000&&n<N*3-5;tr++){const idx=take(),w=(100+rnd()*85)*k,h=w*.88,x=rnd()*W0,y=rnd()*H0,no=()=>{bag.push(idx)};
   if(x>r.left-w*.55-8&&x<r.right+w*.55+8&&y>r.top-h*.7-8&&y<r.bottom+h*.7+8){no();continue}
   if(x<w*.55||x>W0-w*.55||y<h*.6||y>H0-h*.6){no();continue}
   if((usado[idx]||0)>=3){no();continue}
   if(col2.some(q=>Math.abs(q.x-x)<(q.w+w)*.5&&Math.abs(q.y-y)<(q.h+h)*.5)){no();continue}
   if(col2.some(q=>q.i===idx&&Math.hypot(q.x-x,q.y-y)<420*k)){no();continue}
   col2.push({x:x,y:y,w:w,h:h,i:idx});
   const el=im[idx+N*(usado[idx]||0)];usado[idx]=(usado[idx]||0)+1;
   el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.maxHeight=(h*1.1)+'px';el.style.transform='translate(-50%,-50%) rotate('+(Math.round((rnd()*16-8)*10)/10)+'deg)';el.classList.remove('seg-off');n++}}
 let rsz=0;if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('resize',()=>{clearTimeout(rsz);rsz=setTimeout(colocarLogos,120)});
 /* abre una copia; si es de otra instalación y esta no tiene datos, pide usuario y contraseña de donde se hizo */
 function pedirAdopcion(o){return new Promise(res=>{
   overlay('<div class="seg-col"><form class="seg-card" id="seg-f"><h2>Copia de otra instalación</h2><p>Esta copia está cifrada con la clave de otra instalación (por ejemplo, la app local). Escribe el usuario y la contraseña con los que entrabas allí: se abrirá aquí y los usuarios de este equipo pasarán a ser los de la copia. Los PDF y los archivos de las tareas no van dentro de la copia; habrá que volver a cargarlos.</p><label for="seg-u">Usuario</label><input id="seg-u" required><label for="seg-p">Contraseña</label><input id="seg-p" type="password" required><div class="seg-err" id="seg-e"></div><button id="seg-go" type="submit">Abrir la copia</button> <button id="seg-no" type="button" style="background:#fff;color:#16355f;border:1.5px solid #1a73e8">Cancelar</button></form></div>');
   const quitar=()=>{const v=document.getElementById('seg-ov');if(v)v.remove()};document.getElementById('seg-u').focus();
   document.getElementById('seg-no').onclick=()=>{quitar();res(null)};
   document.getElementById('seg-f').onsubmit=async ev=>{ev.preventDefault();const b=document.getElementById('seg-go'),er=document.getElementById('seg-e');er.style.display='none';b.disabled=true;b.textContent='Comprobando…';
    const r=await Seg.adoptar(o,document.getElementById('seg-u').value,document.getElementById('seg-p').value);
    if(!r.ok){er.textContent=r.e;er.style.display='block';b.disabled=false;b.textContent='Abrir la copia';document.getElementById('seg-p').value='';return}
    quitar();if(r.aviso)setTimeout(()=>alert(r.aviso),100);res(r.datos)}})}
 async function abrirCopia(obj){try{return await Seg.abrirObj(obj)}catch(x){
   if(!x.otraClave)throw x;
   if(typeof db!=='undefined'&&db.emp&&db.emp.length&&!confirm('Esta copia viene de otra instalación y esta ya tiene datos ('+db.emp.length+' empresa/s). Al restaurarla se PIERDEN los datos de esta instalación y los usuarios pasan a ser los de la copia. ¿Continuar?'))throw new Error('Restauración cancelada');
   const d=await pedirAdopcion(x.o);if(!d)throw new Error('Restauración cancelada');Object.defineProperty(d,'__adoptada',{value:true,enumerable:false});return d}}
 function pintarLogin(res){
  const nuevo=!E_().usuarios.length;
  overlay('<div class="seg-col">'+(typeof LOGOS_COLAGE!=='undefined'?'<div class="seg-collage">'+[].concat(LOGOS_COLAGE,LOGOS_COLAGE,LOGOS_COLAGE).map(s=>'<img alt="" src="'+s+'">').join('')+'</div>':'')+'<form class="seg-card" id="seg-f">'+(typeof LOGO_ACCESO!=='undefined'?'<img class="seg-wm" alt="" src="'+LOGO_ACCESO+'">':'')+'<h2>'+(nuevo?'Crear el administrador':'Acceso')+'</h2><p>'+(nuevo?'Elige el usuario y la contraseña del administrador. Los datos que ya hay en este equipo se cifrarán con ella.':'Entra con tu usuario y contraseña.')+'</p>'
   +'<label for="seg-u">Usuario</label><input id="seg-u" autocomplete="username" required>'
   +'<label for="seg-p">Contraseña</label><input id="seg-p" type="password" autocomplete="'+(nuevo?'new-password':'current-password')+'" required>'
   +(nuevo?'<label for="seg-p2">Repite la contraseña</label><input id="seg-p2" type="password" autocomplete="new-password" required><div class="seg-aviso">Mínimo 10 caracteres. Si se pierden las contraseñas de todos los administradores, los datos no se pueden recuperar: guárdala en un lugar seguro.</div>':'')
   +'<div class="seg-err" id="seg-e"></div><button id="seg-go" type="submit">'+(nuevo?'Crear y entrar':'Entrar')+'</button></form></div>');
  colocarLogos();document.getElementById('seg-u').focus();
  document.getElementById('seg-f').onsubmit=async ev=>{ev.preventDefault();
   const u=document.getElementById('seg-u').value,p=document.getElementById('seg-p').value,b=document.getElementById('seg-go'),er=document.getElementById('seg-e'),t0=b.textContent;
   er.style.display='none';
   if(nuevo&&p!==document.getElementById('seg-p2').value){er.textContent='Las contraseñas no coinciden';er.style.display='block';return}
   b.disabled=true;b.textContent='Comprobando…';
   const st=m=>{b.textContent=m};
   const r=nuevo?await crearAdmin(u,p,st):await entrar(u,p,st);
   if(!r.ok){er.textContent=r.e;er.style.display='block';b.disabled=false;b.textContent=t0;document.getElementById('seg-p').value='';document.getElementById('seg-p').focus();return}
   const o=document.getElementById('seg-ov');if(o)o.remove();
   if(r.aviso)setTimeout(()=>alert(r.aviso),100);
   res()}}
 /* ---- pantalla «Usuarios» ---- */
 const optRol=s=>Object.keys(ROLES).map(k=>'<option value="'+k+'"'+(k===s?' selected':'')+'>'+ROLES[k]+'</option>').join('');
 function vista(tab){
  const {yo,usuarios,roles}=E_();if(!yo)return'';
  const guia='<div class="card"><b>Qué puede hacer cada rol</b><div class="segrol"><div class="r-admin"><b>Administrador</b> · todo: usuarios, crear y borrar empresas, copias de seguridad y configuración.</div>'
   +'<div class="r-editor"><b>Editor</b> · carga y edita datos, ejecuta tareas y hace conciliaciones. No gestiona usuarios, ni borra empresas, ni restaura copias.</div>'
   +'<div class="r-lector"><b>Lector</b> · solo mira y exporta tablas. No puede guardar nada.</div></div></div>';
  if(tab===0)return'<div class="card"><b>Mi cuenta</b><div class="mut">Usuario: '+esc(yo.nombre)+' · Rol: '+ROLES[yo.rol]+'</div><div class="row" style="margin-top:8px"><input id="sgA" type="password" placeholder="Contraseña actual" autocomplete="current-password"><input id="sgN1" type="password" placeholder="Contraseña nueva (mín. 10)" autocomplete="new-password"><input id="sgN2" type="password" placeholder="Repite la nueva" autocomplete="new-password"><button class="p" data-sg="miclave">Cambiar mi contraseña</button></div></div>'+guia;
  if(yo.rol!=='admin')return'<div class="note">Solo los administradores gestionan usuarios.</div>'+guia;
  const filas=usuarios.map(u=>{const mi=u.id===yo.id;return'<tr><td>'+esc(u.nombre)+(mi?' <span class="mut">(tú)</span>':'')+'</td><td><select data-sgrol="'+u.id+'"'+(mi?' disabled':'')+'>'+optRol(roles[u.id])+'</select></td>'
   +'<td><input type="password" data-sgpw="'+u.id+'" placeholder="Nueva contraseña" autocomplete="new-password"> <button data-sg="reset" data-id="'+u.id+'">Restablecer</button></td><td>'+(mi?'':'<button data-sg="quitar" data-id="'+u.id+'">Quitar</button>')+'</td></tr>'}).join('');
  return'<div class="card"><b>Usuarios</b><table><thead><tr><th>Usuario</th><th>Rol</th><th>Contraseña</th><th></th></tr></thead><tbody>'+filas+'</tbody></table></div>'
   +'<div class="card"><b>Añadir usuario</b><div class="row" style="margin-top:8px"><input id="sgN" placeholder="Usuario" autocomplete="off"><input id="sgP" type="password" placeholder="Contraseña (mín. 10)" autocomplete="new-password"><select id="sgR">'+optRol('editor')+'</select><button class="p" data-sg="alta">Añadir</button></div></div>'
   +guia+'<div class="note">Los datos de este equipo van cifrados. El rol protege del uso normal, no de alguien con conocimientos que abra el navegador por dentro. Si se pierden las contraseñas de todos los administradores, los datos no se pueden recuperar. Quitar un usuario no cambia la clave de cifrado: hazlo además de restablecer las contraseñas si alguien se va.</div>'}

 if(typeof document!=='undefined'&&document.head&&typeof document.createElement==='function'){
  const s=document.createElement('style');s.id='seg-css';s.textContent=
   '#seg-ov{position:fixed;inset:0;z-index:99999;background:#fff;display:flex;align-items:center;justify-content:center;overflow:auto}'
   +'.seg-col{position:relative;width:100%;min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}.seg-col>form{position:relative;z-index:2}.seg-collage{position:absolute;inset:0;z-index:1;pointer-events:none}.seg-collage img{position:absolute;transform:translate(-50%,-50%);mix-blend-mode:multiply;height:auto;object-fit:contain}.seg-collage img.seg-off{display:none}@media(max-width:900px){.seg-col{flex-direction:column;gap:22px}.seg-collage{position:static;order:2;display:grid;grid-template-columns:repeat(3,1fr);gap:16px;width:100%;max-width:560px}.seg-collage img{position:static!important;transform:none!important;width:100%!important;max-height:90px!important}.seg-collage img.seg-off{display:block!important}.seg-collage img:nth-child(n+14){display:none!important}}'
   +'.seg-card{width:min(430px,92vw);box-sizing:border-box;border:1.5px solid #1a73e8;background:#e8f0fe;border-radius:16px;padding:22px 24px;color:#16355f;position:relative;overflow:hidden}.seg-wm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);height:96%;width:auto;max-width:96%;object-fit:contain;opacity:.1;mix-blend-mode:multiply;pointer-events:none;user-select:none}.seg-card>*:not(.seg-wm){position:relative}'
   +'.seg-card h2{margin:0 0 4px;font-size:24px}.seg-card p{margin:4px 0 10px;font-size:15px}.seg-card label{display:block;margin:10px 0 3px;font-size:14px}'
   +'.seg-card input{width:100%;box-sizing:border-box;border:1.5px solid #1a73e8;border-radius:10px;padding:9px 11px;background:#fff;font:inherit;color:#16355f}'
   +'.seg-card button{margin-top:14px;width:100%;border:1.5px solid #1a73e8;border-radius:10px;background:#1a73e8;color:#fff;padding:10px;font:inherit;cursor:pointer}.seg-card button:disabled{opacity:.6;cursor:wait}'
   +'.seg-aviso{margin-top:12px;border:1.5px solid #f2c200;background:#fff6cf;border-radius:10px;padding:8px 10px;font-size:13.5px}'
   +'.seg-err{display:none;margin-top:10px;border:1.5px solid #d93025;background:#fdecea;border-radius:10px;padding:7px 10px;font-size:14px}'
   +'#seg-toast{display:none;position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:99998;border:1.5px solid #d93025;background:#fdecea;color:#16355f;border-radius:12px;padding:9px 16px;font-size:14px}'
   +'.segchip{margin:10px 8px;border:1.5px solid #1a73e8;background:#e8f0fe;border-radius:12px;padding:8px 10px;font-size:13.5px;color:#16355f;display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center}'
   +'.segchip.r-editor{border-color:#188038;background:#e4f5ec}.segchip.r-lector{border-color:#f2c200;background:#fff6cf}.segchip span{flex:1 1 100%;font-size:12.5px}'
   +'.segchip button{margin-left:auto;border:1.5px solid #1a73e8;border-radius:10px;background:#fff;color:#16355f;padding:2px 10px;font:inherit;font-size:12.5px;cursor:pointer}'
   +'.segrol{display:grid;gap:8px;margin-top:8px}.segrol div{border:1.5px solid;border-radius:10px;padding:7px 10px}'
   +'.segrol .r-admin{border-color:#1a73e8;background:#e8f0fe}.segrol .r-editor{border-color:#188038;background:#e4f5ec}.segrol .r-lector{border-color:#f2c200;background:#fff6cf}'
   +'.rol-lector #mn button[disabled]{opacity:.45;cursor:not-allowed}';
  document.head.appendChild(s)}
 if(typeof document!=='undefined'&&document.addEventListener){
  // el editor y el lector no pueden usar lo que solo es del administrador
  const bloquea=ev=>{const t=ev.target&&ev.target.closest?ev.target.closest(ADMIN):null;if(t&&E_().yo&&E_().yo.rol!=='admin'){ev.preventDefault();ev.stopImmediatePropagation();aviso('Solo un administrador puede hacer esto.')}};
  document.addEventListener('click',bloquea,true);document.addEventListener('change',bloquea,true);
  document.addEventListener('click',async ev=>{const t=ev.target;if(!t||!t.closest)return;
   if(t.id==='segSalir'){try{if(typeof guardarYa==='function')guardarYa();await Almacen.esperar()}catch(e){}return Seg.salir(true)}
   const b=t.closest('[data-sg]');if(!b)return;const a=b.dataset.sg,v=i=>{const x=document.getElementById(i);return x?x.value:''};let r;
   try{
    if(a==='alta')r=await alta(v('sgN'),v('sgP'),v('sgR'));
    else if(a==='reset'){const x=document.querySelector('input[data-sgpw="'+b.dataset.id+'"]');r=await restablecer(b.dataset.id,x?x.value:'');if(r.ok)alert('Contraseña restablecida.')}
    else if(a==='quitar'){if(!confirm('¿Quitar este usuario? Ya no podrá entrar.'))return;r=await quitar(b.dataset.id)}
    else if(a==='miclave'){if(v('sgN1')!==v('sgN2'))return alert('Las contraseñas nuevas no coinciden');r=await cambiarMiClave(v('sgA'),v('sgN1'));if(r.ok)alert('Contraseña cambiada.')}
   }catch(e){r={ok:false,e:e.message}}
   if(r&&!r.ok)alert(r.e);render()});
  document.addEventListener('change',async ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.sgrol)return;let r;try{r=await cambiarRol(t.dataset.sgrol,t.value)}catch(e){r={ok:false,e:e.message}}if(!r.ok)alert(r.e);render()})}
 function sinCripto(){overlay('<div class="seg-card"><h2>Navegador no compatible</h2><p>Este navegador no permite el cifrado. Abre la app en Edge o Chrome actualizados.</p></div>')}
 Object.assign(Seg,{aviso,avisoLectura,aplicarRol,chip,vista,pintarLogin,sinCripto,abrirCopia,pedirAdopcion});
})();
