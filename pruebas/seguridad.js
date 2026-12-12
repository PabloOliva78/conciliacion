// Pruebas de usuarios, roles y cifrado (00-seguridad.js + 02-almacen.js). Solo datos INVENTADOS.
// Uso: node pruebas\seguridad.js
const fs=require('fs'),path=require('path');
const raiz=path.join(__dirname,'..');
const els={};
global.document={getElementById:i=>els[i]??={},addEventListener(){},querySelector(){return null}};
global.localStorage={_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=String(v)},removeItem(k){delete this._d[k]}};
global.alert=()=>{};global.esc=s=>String(s);global.render=()=>{};
let ok=0,mal=[];const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const prueba=(n,real,esperado)=>{if(igual(real,esperado))ok++;else mal.push(n+'\n   esperado: '+JSON.stringify(esperado)+'\n   obtenido: '+JSON.stringify(real))};
const codigo=['js/00-seguridad.js','js/02-almacen.js'].map(f=>fs.readFileSync(path.join(raiz,f),'utf8')).join('\n');
(async()=>{
 const A=await eval(`(async()=>{${codigo}
  return{Seg,Almacen,save:()=>save(),getDb:()=>db,setDb:v=>{db=v}}})()`);
 const{Seg,Almacen}=A;
 const falla=async f=>{try{await f();return false}catch(e){return true}};
 await Seg.cargar();
 prueba('sin usuarios: acceso no configurado',[Seg.activo(),Seg.sesion()],[false,false]);

 // --- primer administrador
 prueba('contraseña corta rechazada',(await Seg.crearAdmin('Ana','corta')).ok,false);
 prueba('contraseña igual que el usuario rechazada',(await Seg.crearAdmin('contrasena-larga','contrasena-larga')).ok,false);
 prueba('crear administrador',(await Seg.crearAdmin('Ana','Clave-muy-segura-1')).ok,true);
 prueba('tras crear: acceso activo y sesión abierta como admin',[Seg.activo(),Seg.sesion(),Seg.rol()],[true,true,'admin']);
 const guardado=localStorage.getItem('conc_seg_usuarios');
 prueba('la lista de usuarios no guarda la contraseña',guardado.includes('Clave-muy-segura-1'),false);
 prueba('no hay clave de datos a la vista en lo guardado',/"dek"|"raw"|"clave"/.test(guardado),false);

 // --- cifrado
 const o={emp:[{id:'e1',nombre:'Inventada',libro:[{base:1,cuota:.21}]}]};
 const c=await Seg.cifrar(JSON.stringify(o));
 prueba('lo cifrado no contiene el texto original',JSON.stringify(Array.from(new Uint8Array(c.c))).length>0&&!Buffer.from(c.c).toString('utf8').includes('Inventada'),true);
 prueba('abrir devuelve lo mismo',await Seg.abrir(c),o);
 const b=new Uint8Array([1,2,3,250,251]).buffer,cb=await Seg.cifrarBuf(b);
 prueba('PDF cifrado y abierto',Array.from(new Uint8Array(await Seg.abrir(cb))),[1,2,3,250,251]);
 prueba('abrir deja pasar lo que no está cifrado',await Seg.abrir({a:1}),{a:1});
 const t=await Seg.sellarTexto('{"emp":[]}'),env=JSON.parse(t);
 prueba('copia sellada lleva marca y no el texto',[env.conc_enc,t.includes('emp')],[1,false]);
 prueba('copia abierta devuelve lo mismo',await Seg.abrirObj(env),{emp:[]});
 prueba('una copia sin cifrar pasa tal cual',await Seg.abrirObj({emp:[1]}),{emp:[1]});
 const mala={...env,c:env.c.slice(0,-8)+'AAAAAAA='};
 prueba('copia manipulada no se abre',await falla(()=>Seg.abrirObj(mala)),true);

 // --- otros usuarios
 prueba('añadir editor',(await Seg.alta('Berta','Editora-clave-22','editor')).ok,true);
 prueba('añadir lector',(await Seg.alta('Carlos','Lector-clave-333','lector')).ok,true);
 prueba('usuario repetido (aunque cambie la mayúscula)',(await Seg.alta('BERTA','Otra-clave-44444','lector')).ok,false);
 prueba('rol no válido',(await Seg.alta('Dani','Dani-clave-5555','jefe')).ok,false);
 prueba('no puede cambiarse el rol a sí mismo',(await Seg.cambiarRol(Seg.usuario().id,'lector')).ok,false);
 prueba('no puede quitarse a sí mismo',(await Seg.quitar(Seg.usuario().id)).ok,false);

 // --- entrar
 Seg.salir(false);
 prueba('tras salir no hay sesión',Seg.sesion(),false);
 await Seg.cargar();
 const r1=await Seg.entrar('Ana','mala');
 const r2=await Seg.entrar('NoExiste','mala');
 prueba('error igual con usuario malo o contraseña mala',[r1.ok,r2.ok,r1.e===r2.e],[false,false,true]);
 const r3=await Seg.entrar('Ana','mala');
 const r4=await Seg.entrar('Ana','Clave-muy-segura-1');
 prueba('tras tres fallos hay espera, aunque la contraseña sea buena',[r3.ok,/Demasiados/.test(r4.e||'')],[false,true]);
 await new Promise(s=>setTimeout(s,2200));
 const r5=await Seg.entrar('ana','Clave-muy-segura-1');
 prueba('entrar con la contraseña buena (usuario sin importar mayúsculas)',[r5.ok,Seg.rol()],[true,'admin']);
 prueba('lo cifrado antes se abre tras volver a entrar',await Seg.abrir(c),o);
 Seg.salir(false);
 prueba('tras salir no se abre lo cifrado',await falla(()=>Seg.abrir(c)),true);

 // --- roles
 await Seg.cargar();
 prueba('entra el editor',[(await Seg.entrar('Berta','Editora-clave-22')).ok,Seg.rol(),Seg.soloLectura()],[true,'editor',false]);
 prueba('el editor no gestiona usuarios',await falla(()=>Seg.alta('Eva','Eva-clave-666666','lector')),true);
 prueba('el editor no restablece contraseñas',await falla(()=>Seg.restablecer(Seg.usuario().id,'Nueva-clave-7777')),true);
 const db0={emp:[{id:'e1',nombre:'Inventada'}],sel:'e1',aj:{}};
 A.setDb(db0);localStorage.setItem('conc_db','antes');A.save();
 prueba('el editor guarda',localStorage.getItem('conc_db')!=='antes',true);
 Seg.salir(false);await Seg.cargar();
 prueba('entra el lector',[(await Seg.entrar('Carlos','Lector-clave-333')).ok,Seg.rol(),Seg.soloLectura()],[true,'lector',true]);
 localStorage.setItem('conc_db','antes');A.save();
 prueba('el lector NO guarda nada',localStorage.getItem('conc_db'),'antes');
 localStorage.setItem('conc_db','antes');await Almacen.guardar(db0);prueba('el lector tampoco guarda por el almacén directamente',localStorage.getItem('conc_db'),'antes');
 prueba('el lector no gestiona usuarios',await falla(()=>Seg.alta('Eva','Eva-clave-666666','lector')),true);
 Seg.salir(false);

 // --- un lector no se hace administrador copiando el rol de otro
 await Seg.cargar();
 const us=JSON.parse(localStorage.getItem('conc_seg_usuarios'));
 const adm=us.find(u=>u.nombre==='Ana'),lec=us.find(u=>u.nombre==='Carlos');
 lec.riv=adm.riv;lec.rc=adm.rc;localStorage.setItem('conc_seg_usuarios',JSON.stringify(us));
 await Seg.cargar();
 prueba('copiar el rol del admin no sirve (sigue de lector)',[(await Seg.entrar('Carlos','Lector-clave-333')).ok,Seg.rol()],[true,'lector']);
 Seg.salir(false);
 lec.rc='AAAA';localStorage.setItem('conc_seg_usuarios',JSON.stringify(us));await Seg.cargar();
 prueba('un rol roto se trata como lector',[(await Seg.entrar('Carlos','Lector-clave-333')).ok,Seg.rol()],[true,'lector']);
 Seg.salir(false);

 // --- gestión por el admin
 localStorage.setItem('conc_seg_usuarios',guardado);await Seg.cargar();
 await Seg.entrar('Ana','Clave-muy-segura-1');
 await Seg.alta('Berta','Editora-clave-22','editor').catch(()=>{});
 const usuarios=JSON.parse(localStorage.getItem('conc_seg_usuarios'));
 const berta=usuarios.find(u=>u.nombre==='Berta');
 prueba('el admin puede restablecer una contraseña',(await Seg.restablecer(berta.id,'Clave-nueva-8888')).ok,true);
 Seg.salir(false);await Seg.cargar();
 prueba('la clave vieja ya no vale y la nueva sí',[(await Seg.entrar('Berta','Editora-clave-22')).ok,(await Seg.entrar('Berta','Clave-nueva-8888')).ok],[false,true]);
 prueba('cambiar mi contraseña: la actual debe ser correcta',(await Seg.cambiarMiClave('mala','Otra-clave-99999')).ok,false);
 prueba('cambiar mi contraseña',(await Seg.cambiarMiClave('Clave-nueva-8888','Otra-clave-99999')).ok,true);
 Seg.salir(false);await Seg.cargar();
 prueba('tras cambiarla entra con la nueva',(await Seg.entrar('Berta','Otra-clave-99999')).ok,true);
 prueba('y lo cifrado antes sigue abriéndose (misma clave de datos)',await Seg.abrir(c),o);
 Seg.salir(false);
 await Seg.cargar();await Seg.entrar('Ana','Clave-muy-segura-1');
 const idB=JSON.parse(localStorage.getItem('conc_seg_usuarios')).find(u=>u.nombre==='Berta').id;
 prueba('el admin puede cambiar un rol',(await Seg.cambiarRol(idB,'lector')).ok,true);
 prueba('el admin puede quitar un usuario',(await Seg.quitar(idB)).ok,true);
 prueba('quedan los usuarios esperados',JSON.parse(localStorage.getItem('conc_seg_usuarios')).map(u=>u.nombre).sort(),['Ana']);

 // --- copia que se abre en otra instalación (mismo usuario y contraseña, pero otra clave de datos)
 {const txt=await Seg.sellarTexto(JSON.stringify({emp:[1,2],aj:{}})),cop=JSON.parse(txt);prueba('copia: lleva los usuarios dentro',Array.isArray(cop.us)&&cop.us.length>0,true);
  global.localStorage={_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=String(v)},removeItem(k){delete this._d[k]}};
  const B=await eval(`(async()=>{${codigo}
   return{Seg,Almacen}})()`);await B.Seg.cargar();await B.Seg.crearAdmin('Ana','Clave-muy-segura-1');
  let er=null;try{await B.Seg.abrirObj(cop)}catch(x){er=x}
  prueba('copia: con otra clave no se abre y lo dice',[!!er,er&&er.otraClave],[true,true]);
  prueba('copia: usuario o contraseña mal',(await B.Seg.adoptar(cop,'Ana','Clave-equivocada-9')).ok,false);
  const r=await B.Seg.adoptar(cop,'ana','Clave-muy-segura-1');prueba('copia: con el usuario de origen se abre',[r.ok,r.datos&&r.datos.emp],[true,[1,2]]);
  prueba('copia: después se puede leer otra vez con la nueva clave',JSON.stringify(await B.Seg.abrirObj(JSON.parse(await B.Seg.sellarTexto('{"x":1}')))),'{"x":1}');
  prueba('copia antigua sin usuarios: mensaje claro',(await B.Seg.adoptar({conc_enc:1,iv:'',c:''},'Ana','x')).ok,false)} console.log(mal.length?mal.join('\n'):'');
 console.log(mal.length?'FALLAN '+mal.length+' prueba(s) de seguridad':'Todas las pruebas de seguridad pasan ('+ok+')');
 process.exit(mal.length?1:0);
})().catch(e=>{console.log('ERROR',e.stack||e);process.exit(1)});

