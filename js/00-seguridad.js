/* Acceso: usuarios, contraseñas, roles y cifrado de los datos. TODO queda en este equipo (LOPD): nada sale por la red.
   · Los datos (fichas de empresa, PDF y copias de seguridad) se cifran con una clave de datos (AES-GCM de 256 bits).
   · Esa clave la guarda cada usuario envuelta con SU contraseña (PBKDF2-SHA256 + AES-GCM): sin la contraseña no se puede abrir.
   · El rol (admin / editor / lector) va sellado con la clave de datos.
   Límite honesto: la app es local. El rol impide el uso normal (un lector no puede guardar nada), pero no frena a quien manipule el navegador por dentro.
   Si se pierden las contraseñas de TODOS los administradores, los datos no se pueden recuperar. */
const Seg=(()=>{
 const ITER=310000,INACT=30*60*1000,ROLES={admin:'Administrador',editor:'Editor',lector:'Lector'},SAL0=new Uint8Array(16);
 const te=new TextEncoder(),td=new TextDecoder();
 const hayCripto=()=>typeof crypto!=='undefined'&&!!crypto.subtle;
 let usuarios=[],roles={},dek=null,raw=null,yo=null,fallos=0,bloq=0,ultimo=Date.now(),migrado=false,tInact=null,tRev=null;
 const b64=b=>{const u=b instanceof Uint8Array?b:new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
 const des64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const alea=n=>crypto.getRandomValues(new Uint8Array(n));
 const clavePw=async(pw,sal,iter)=>{const m=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:sal,iterations:iter,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
 const sellar=async(k,datos,aad)=>{const iv=alea(12);const c=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(aad)},k,datos);return{iv,c}};
 const abrirSello=(k,iv,c,aad)=>crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:te.encode(aad)},k,c);
 const impDek=r=>crypto.subtle.importKey('raw',r,{name:'AES-GCM'},false,['encrypt','decrypt']);

 /* ---- cifrado de datos (lo usa el almacén y las copias) ---- */
 const cifrar=async s=>{const x=await sellar(dek,te.encode(s),'datos');return{__enc:1,iv:x.iv,c:x.c}};
 const cifrarBuf=async b=>{const u=ArrayBuffer.isView(b)?new Uint8Array(b.buffer,b.byteOffset,b.byteLength):new Uint8Array(b);const x=await sellar(dek,u,'datos');return{__enc:2,iv:x.iv,c:x.c}};
 const abrir=async v=>{if(!v||!v.__enc)return v;if(!dek)throw new Error('Sesión cerrada');const p=await abrirSello(dek,v.iv,v.c,'datos');return v.__enc===2?p:JSON.parse(td.decode(p))};
 const sellarTexto=async t=>{if(!dek)return t;const x=await sellar(dek,te.encode(t),'copia');return JSON.stringify({conc_enc:1,iv:b64(x.iv),c:b64(x.c),us:usuarios})};
 const abrirObj=async o=>{if(!o||!o.conc_enc)return o;if(!dek)throw new Error('Copia cifrada: entra primero con tu usuario');
  try{return JSON.parse(td.decode(await abrirSello(dek,des64(o.iv),des64(o.c),'copia')))}catch(e){const er=new Error('La copia está cifrada con otra clave y no se puede abrir aquí');er.otraClave=true;er.o=o;throw er}};
 /* Una copia lleva dentro los usuarios (su clave de datos envuelta con la contraseña de cada uno): así se abre en otra instalación con el usuario y la contraseña de donde se hizo. Solo se admite en una instalación sin datos. */
 async function adoptar(o,nombre,pw){
  if(!o||!o.conc_enc||!Array.isArray(o.us)||!o.us.length)return{ok:false,e:'La copia está cifrada y no trae sus usuarios (es de una versión anterior): ábrela en la app donde se hizo, cambia algo para que se guarde de nuevo y vuelve a exportarla'};
  if(Date.now()<bloq)return{ok:false,e:'Demasiados intentos. Espera '+Math.ceil((bloq-Date.now())/1000)+' s.'};
  const n=String(nombre||'').trim().toLowerCase(),u=o.us.find(x=>String(x.nombre).toLowerCase()===n);let rawb=null;
  try{const k=await clavePw(String(pw||''),u?des64(u.sal):SAL0,u?u.iter:ITER);if(u)rawb=await abrirSello(k,des64(u.iv),des64(u.w),u.id)}catch(e){rawb=null}
  if(!rawb){fallos++;if(fallos>=3)bloq=Date.now()+Math.min(60,2**(fallos-3))*1000;return{ok:false,e:'Usuario o contraseña incorrectos'}}
  const d2=await impDek(rawb);let datos;try{datos=JSON.parse(td.decode(await abrirSello(d2,des64(o.iv),des64(o.c),'copia')))}catch(e){return{ok:false,e:'La copia no se puede abrir con esa clave'}}
  fallos=0;bloq=0;dek=d2;usuarios=o.us;const rol=await rolDe(u);raw=rol==='admin'?new Uint8Array(rawb):null;yo={id:u.id,nombre:u.nombre,rol};
  await guardarU();if(rol==='admin')await refrescarRoles();else roles={[u.id]:rol};
  let aviso='';try{await Almacen.cifrarTodo()}catch(x){aviso='No se pudieron cifrar todos los datos ('+(x&&x.message||x)+')'}
  ultimo=Date.now();return{ok:true,datos,aviso}}

 /* ---- usuarios ---- */
 const nuevoId=()=>'u'+Date.now().toString(36)+b64(alea(4)).replace(/[^A-Za-z0-9]/g,'');
 const valida=(nombre,pw)=>{const n=String(nombre||'').trim();if(n.length<3||n.length>40)return'El usuario necesita entre 3 y 40 caracteres';
  return validaPw(pw,n)};
 const validaPw=(pw,nombre)=>{pw=String(pw||'');if(pw.length<10)return'La contraseña necesita al menos 10 caracteres';if(nombre&&pw.toLowerCase()===String(nombre).trim().toLowerCase())return'La contraseña no puede ser igual que el usuario';return''};
 const guardarU=()=>Almacen.kvPut('seg_usuarios',usuarios);
 async function registro(nombre,pw,rol,rawDek){const id=nuevoId(),sal=alea(16),k=await clavePw(pw,sal,ITER),w=await sellar(k,rawDek,id),r=await sellar(dek,te.encode(JSON.stringify({id,rol})),'rol|'+id);
  return{id,nombre:String(nombre).trim(),sal:b64(sal),iter:ITER,iv:b64(w.iv),w:b64(w.c),riv:b64(r.iv),rc:b64(r.c),creado:new Date().toISOString()}}
 async function rolDe(u){try{const p=JSON.parse(td.decode(await abrirSello(dek,des64(u.riv),des64(u.rc),'rol|'+u.id)));return p.id===u.id&&ROLES[p.rol]?p.rol:'lector'}catch(e){return'lector'}}
 const refrescarRoles=async()=>{const r={};for(const u of usuarios)r[u.id]=await rolDe(u);roles=r};
 const exigeAdmin=()=>{if(!yo||yo.rol!=='admin'||!raw)throw new Error('Solo un administrador puede hacer esto')};
 async function cargar(){usuarios=(await Almacen.kvGet('seg_usuarios'))||[];migrado=!!(await Almacen.kvGet('seg_migrado'))}
 async function marcarMigrado(){migrado=true;await Almacen.kvPut('seg_migrado',1)}

 async function crearAdmin(nombre,pw,estado){
  const e=valida(nombre,pw);if(e)return{ok:false,e};if(usuarios.length)return{ok:false,e:'Ya hay usuarios creados'};
  const r=alea(32);dek=await impDek(r);raw=r;
  const u=await registro(nombre,pw,'admin',r);usuarios=[u];await guardarU();yo={id:u.id,nombre:u.nombre,rol:'admin'};
  let aviso='';try{if(estado)estado('Cifrando los datos de este equipo…');await Almacen.cifrarTodo()}catch(x){aviso='No se pudieron cifrar todos los datos ('+(x&&x.message||x)+'). Se reintentará la próxima vez que entres como administrador.'}
  await refrescarRoles();ultimo=Date.now();vigilar();return{ok:true,aviso}}
 async function entrar(nombre,pw,estado){
  if(!hayCripto())return{ok:false,e:'Este navegador no permite el cifrado'};
  if(Date.now()<bloq)return{ok:false,e:'Demasiados intentos. Espera '+Math.ceil((bloq-Date.now())/1000)+' s.'};
  const n=String(nombre||'').trim().toLowerCase(),u=usuarios.find(x=>x.nombre.toLowerCase()===n);
  let rawb=null;
  // aunque el usuario no exista se hace el mismo cálculo: así no se averigua qué usuarios hay por lo que tarda
  try{const k=await clavePw(String(pw||''),u?des64(u.sal):SAL0,u?u.iter:ITER);if(u)rawb=await abrirSello(k,des64(u.iv),des64(u.w),u.id)}catch(e){rawb=null}
  if(!rawb){fallos++;if(fallos>=3)bloq=Date.now()+Math.min(60,2**(fallos-3))*1000;return{ok:false,e:'Usuario o contraseña incorrectos'}}
  fallos=0;bloq=0;dek=await impDek(rawb);const rol=await rolDe(u);raw=rol==='admin'?new Uint8Array(rawb):null;yo={id:u.id,nombre:u.nombre,rol};
  let aviso='';
  if(rol==='admin'&&!migrado){try{if(estado)estado('Cifrando los datos de este equipo…');await Almacen.cifrarTodo()}catch(x){aviso='No se pudieron cifrar todos los datos ('+(x&&x.message||x)+')'}}
  if(rol==='admin')await refrescarRoles();else roles[u.id]=rol;
  ultimo=Date.now();vigilar();return{ok:true,aviso}}
 function salir(recargar=true){dek=null;raw=null;yo=null;roles={};if(recargar&&typeof location!=='undefined'&&location.reload)location.reload()}

 async function alta(nombre,pw,rol){exigeAdmin();const e=valida(nombre,pw);if(e)return{ok:false,e};if(!ROLES[rol])return{ok:false,e:'Rol no válido'};
  if(usuarios.some(u=>u.nombre.toLowerCase()===String(nombre).trim().toLowerCase()))return{ok:false,e:'Ese usuario ya existe'};
  const u=await registro(nombre,pw,rol,raw);usuarios.push(u);roles[u.id]=rol;await guardarU();return{ok:true}}
 async function cambiarRol(id,rol){exigeAdmin();const u=usuarios.find(x=>x.id===id);if(!u)return{ok:false,e:'No existe'};if(!ROLES[rol])return{ok:false,e:'Rol no válido'};
  if(id===yo.id)return{ok:false,e:'No puedes cambiar tu propio rol'};
  const r=await sellar(dek,te.encode(JSON.stringify({id,rol})),'rol|'+id);u.riv=b64(r.iv);u.rc=b64(r.c);roles[id]=rol;await guardarU();return{ok:true}}
 async function restablecer(id,pw){exigeAdmin();const u=usuarios.find(x=>x.id===id);if(!u)return{ok:false,e:'No existe'};const e=validaPw(pw,u.nombre);if(e)return{ok:false,e};
  const sal=alea(16),k=await clavePw(pw,sal,ITER),w=await sellar(k,raw,id);u.sal=b64(sal);u.iter=ITER;u.iv=b64(w.iv);u.w=b64(w.c);await guardarU();return{ok:true}}
 async function quitar(id){exigeAdmin();if(id===yo.id)return{ok:false,e:'No puedes quitarte a ti mismo'};const i=usuarios.findIndex(x=>x.id===id);if(i<0)return{ok:false,e:'No existe'};
  usuarios.splice(i,1);delete roles[id];await guardarU();return{ok:true}}
 async function cambiarMiClave(actual,nueva){if(!yo)return{ok:false,e:'Sin sesión'};const u=usuarios.find(x=>x.id===yo.id);const e=validaPw(nueva,u.nombre);if(e)return{ok:false,e};
  let rawb=null;try{rawb=await abrirSello(await clavePw(String(actual||''),des64(u.sal),u.iter),des64(u.iv),des64(u.w),u.id)}catch(x){}
  if(!rawb)return{ok:false,e:'La contraseña actual no es correcta'};
  const sal=alea(16),k=await clavePw(nueva,sal,ITER),w=await sellar(k,rawb,u.id);u.sal=b64(sal);u.iter=ITER;u.iv=b64(w.iv);u.w=b64(w.c);await guardarU();return{ok:true}}

 /* ---- inactividad: a los 30 minutos sin tocar nada se cierra la sesión (se guarda antes) ---- */
 function vigilar(){if(typeof document==='undefined'||!document.addEventListener||tInact)return;
  const m=()=>{ultimo=Date.now()};['click','keydown','mousemove','scroll'].forEach(x=>document.addEventListener(x,m,{passive:true,capture:true}));
  tInact=setInterval(async()=>{if(yo&&Date.now()-ultimo>INACT){clearInterval(tInact);tInact=null;try{if(typeof guardarYa==='function')guardarYa();await Almacen.esperar()}catch(e){}salir(true)}},15000)}

 /* ---- permisos ---- */
 const soloLectura=()=>!!yo&&yo.rol==='lector';
 /* La pantalla (acceso, usuarios, avisos, bloqueos de botones) vive en 00s-acceso-ui.js, que rellena estos huecos. Aquí no hay nada visual. */
 const API={arrancar:async()=>{if(!hayCripto()){API.sinCripto();return new Promise(()=>{})}await cargar();return new Promise(res=>API.pintarLogin(res))},
  cargar,crearAdmin,entrar,salir,alta,cambiarRol,restablecer,quitar,cambiarMiClave,marcarMigrado,
  cifrar,cifrarBuf,abrir,sellarTexto,abrirObj,adoptar,soloLectura,hayCripto,
  estado:()=>({usuarios,roles,yo}),
  vista:()=>'',chip:()=>'',aplicarRol(){},aviso(){},avisoLectura(){},pintarLogin(){throw new Error('Falta 00s-acceso-ui.js')},sinCripto(){},
  activo:()=>usuarios.length>0,sesion:()=>!!dek,cifrando:()=>!!dek,usuario:()=>yo,rol:()=>yo?yo.rol:null,ROLES};
 return API})();
