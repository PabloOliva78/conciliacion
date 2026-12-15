// Pruebas de comportamiento en el navegador (Edge sin ventana, todo local, datos inventados).
// Uso: node pruebas\navegador.js   (o doble clic en Pasar-Pruebas-Navegador.cmd)
// Necesita playwright-core: por defecto el de C:\Users\PabloOliva\libros-iva-d365\node_modules (se puede cambiar con la variable PLAYWRIGHT_CORE).
// Cubre lo que las pruebas de lógica no ven: filtros en cadena, tabulador entre celdas, scroll al editar, modelo 303 (periodo, libros, 110/78/87) y país/siglas.
const path=require('path');
const pw=require(process.env.PLAYWRIGHT_CORE||'C:/Users/PabloOliva/libros-iva-d365/node_modules/playwright-core');
const edge=process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url='file:///'+path.join(__dirname,'..','index.html').replace(/\\/g,'/').replace(/ /g,'%20');
// pantalla de acceso: la primera vez crea el administrador y después entra con su usuario
const acceso=async(q,u='Admin',c='Clave-de-pruebas-1')=>{await q.waitForSelector('#seg-ov');await q.fill('#seg-u',u);await q.fill('#seg-p',c);if(await q.$('#seg-p2'))await q.fill('#seg-p2',c);await q.click('#seg-go');await q.waitForSelector('#seg-ov',{state:'detached',timeout:60000});await q.waitForTimeout(700)};
let ok=0;const mal=[];const prueba=(n,real,esperado)=>{if(JSON.stringify(real)===JSON.stringify(esperado))ok++;else mal.push(n+'\n   esperado: '+JSON.stringify(esperado)+'\n   obtenido: '+JSON.stringify(real))};
(async()=>{
const b=await pw.chromium.launch({executablePath:edge,headless:true}),p=await(await b.newContext({viewport:{width:1700,height:900}})).newPage();
const errores=[];p.on('pageerror',e=>errores.push(e.message));p.on('dialog',d=>d.accept());
await p.goto(url);await p.waitForTimeout(1200);await acceso(p);
// Datos inventados: 60 líneas repercutidas, 3 soportadas (una I.ALQ), un proveedor portugués sin siglas
await p.evaluate(()=>{const L=[];for(let i=0;i<60;i++)L.push({fecha:'15/03/2026',ffac:'10/03/2026',libro:'R',orig:'R',src:'R',codigo:i%3?'R.NC.NR':'R.NC.RD',base:1000+i,cuota:i%3?(1000+i)*.21:(1000+i)*.1,factura:'F'+i,tercero:'CLIENTE '+(i%7),asiento:'A'+i,nif:'B1234567'+(i%7)});
 L.push({fecha:'16/03/2026',ffac:'',libro:'R',orig:'R',src:'R',codigo:'R.UE',base:500,cuota:0,factura:'UE1',tercero:'FORNECEDOR LDA',asiento:'A90',nif:'517637260'});
 L.push({fecha:'16/03/2026',ffac:'',libro:'R',orig:'R',src:'R',codigo:'R.EX.S',base:300,cuota:0,factura:'EX1',tercero:'US CO',asiento:'A91',nif:'US99',pais:'US'});
 L.push({fecha:'17/03/2026',ffac:'',libro:'S',orig:'S',src:'S',codigo:'S.NC.NR',base:400,cuota:84,factura:'S1',tercero:'PROVEEDOR',asiento:'A92',nif:'B7654321'});
 L.push({fecha:'18/03/2026',ffac:'',libro:'S',orig:'S',src:'S',codigo:'I.ALQ',base:1000,cuota:-190,factura:'S2',tercero:'ARRENDADOR',asiento:'A93',nif:'B1111111'});
 db.emp=[{id:'t',nombre:'Prueba',libro:L,mayor:[],cfg:{tipo:'gran',ctas:[]},pres:{'303':{'2026-03':{comp:500}}}}];db.sel='t';db.area='';ui.mod='Libros IVA';ui.tab=0;ui.flt={};ui.per='';render()});
// 1 · filtros en cadena
const abre=k=>p.dispatchEvent('th.fl select[data-fk="'+k+'"]','mousedown'); // las listas se calculan al abrir el desplegable
const opts=async k=>{await abre(k);return p.evaluate(k=>[...document.querySelectorAll('th.fl select[data-fk="'+k+'"] option')].map(o=>o.value).filter(Boolean),k)};
prueba('filtros: antes de abrir el desplegable solo trae «Todos»',await p.evaluate(()=>document.querySelector('th.fl select[data-fk="tercero"]').options.length),1);
const antes=(await opts('tercero')).length;
await abre('codigo');await p.selectOption('th.fl select[data-fk="codigo"]','R.NC.RD');await p.waitForTimeout(200);
const despues=(await opts('tercero')).length;
prueba('filtros: al filtrar por código se reducen las opciones de los demás',antes>despues&&despues>0,true);
await p.click('#fltX');await p.waitForTimeout(200);
prueba('filtros: Quitar filtros restaura las opciones',(await opts('tercero')).length,antes);
// 2 · país, siglas y exención
const t=await p.evaluate(()=>{const L=db.emp[0].libro;return{ue:paisV(L[60],L),ex:paisV(L[61],L),exen:exenV(L[61]),fix:nifCorr(L[60],L)}});
prueba('país de la UE sin siglas: Portugal por la forma jurídica',t.ue,'PT - PORTUGAL');prueba('R.EX.S: país del cliente y exención N.S.R.L.',[t.ex,t.exen],['US - ESTADOS UNIDOS DE AMÉRICA','N.S.R.L.']);prueba('NIF corregido con siglas',t.fix,'PT517637260');
// 3 · tabulador y scroll: se edita una celda de abajo y no se vuelve al principio
await p.evaluate(()=>{const s=document.querySelector('.libscroll');s.scrollTop=900});
const c=await p.evaluate(()=>{const x=[...document.querySelectorAll('td[data-lb$="|tercero"]')][40],r=x.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,lb:x.dataset.lb}});
await p.mouse.click(c.x,c.y);await p.keyboard.press('Control+A');await p.keyboard.type('NOMBRE NUEVO');await p.keyboard.press('Tab');await p.waitForTimeout(300);
const r1=await p.evaluate(()=>({top:Math.round(document.querySelector('.libscroll').scrollTop),foco:document.activeElement.dataset&&document.activeElement.dataset.lb}));
prueba('tabulador: pasa a la celda siguiente (País)',r1.foco,c.lb.split('|')[0]+'|pais');
prueba('scroll: al editar no vuelve al principio',r1.top>500,true);
prueba('edición: el valor se guarda',await p.evaluate(lb=>db.emp[0].libro[+lb.split('|')[0]].tercero,c.lb),'NOMBRE NUEVO');
await p.keyboard.press('Shift+Tab');await p.waitForTimeout(250);
prueba('Mayús+Tab vuelve a la celda anterior',await p.evaluate(()=>document.activeElement.dataset.lb),c.lb);
// 4 · el código de repercutidos aparece en Repercutido aunque venga como Soportado
await p.evaluate(()=>{const L=db.emp[0].libro;L[60].orig='S';render()});
prueba('S.UE y similares: R.UE.NR cargado como soportado se ve en Repercutido',await p.evaluate(()=>{const x={codigo:'R.UE.NR',orig:'S',src:'R',libro:'S'};return ladoDe(x)}),'R');
// 5 · modelo 303: selector, libros, 110/78/87 y cabecera fija
await p.evaluate(()=>{db.area='';ui.mod='Autoliquidaciones';ui.tab=MODS.Autoliquidaciones.t.indexOf('303');ui.per='';render()});
const m=await p.evaluate(()=>({sel:!!document.getElementById('selP3'),btn:document.getElementById('libTrae').innerText,fl:document.querySelectorAll('td[data-fl]').length,
 c110:(document.querySelector('td[data-cas="m303|2026-03|c110"]')||{}).innerText,c78:(document.querySelector('td[data-cas="m303|2026-03|c78"]')||{}).innerText,
 mfix:!!document.querySelector('.mar.mfix .mcolL')&&!!document.querySelector('.mar.mfix .mcolR'),scroll:(()=>{const s=document.querySelector('.mcolL');return s.scrollHeight>s.clientHeight})(),
 tkey:document.querySelectorAll('tr.tkey,tr.tkb').length}));
prueba('303: selector de periodo y botón de libros',[m.sel,/Traer de los libros \(\d+\)/.test(m.btn)],[true,true]);
prueba('303: casillas que salen de los libros en verde',m.fl>5,true);
prueba('303: casilla 110 sale de Presentados',m.c110.replace(/\s/g,''),'500,00');
prueba('303: casilla 78 se calcula sola',m.c78.replace(/\s/g,'').length>0&&m.c78.trim()!=='—',true);
prueba('303: dos mitades con scroll propio',[m.mfix,m.scroll],[true,true]);prueba('303: filas importantes resaltadas',m.tkey,8);
await p.click('#libTrae');await p.waitForTimeout(300);
prueba('303: Traer de los libros fija las casillas',await p.evaluate(()=>Object.keys(db.emp[0].cas.m303['2026-03']).length>5),true);
// 6 · modelo 115 desde libros
await p.evaluate(()=>{ui.tab=MODS.Autoliquidaciones.t.indexOf('115');ui.per='';render()});
prueba('115: base de alquileres desde los libros',await p.evaluate(()=>(document.querySelector('td[data-cas="m115|2026-03|r_i"]')||{}).innerText.replace(/\s/g,'')),'1.000,00');
// 9 · Empresas: la configuración se abre con doble clic en la empresa (ya no hay pestaña Configuración)
await p.evaluate(()=>{ui.mod='Empresas';ui.tab=0;ui.cfgEmp=null;render()});
prueba('empresas: pestañas Lista, Ejecutar tareas y Configurar (la configuración de cada empresa va en el doble clic)',await p.evaluate(()=>[...document.querySelectorAll('.tb2 span')].map(x=>x.textContent)),['Lista','Ejecutar tareas','Configurar','Datos censales','Códigos D365','Copia de seguridad','Usuarios']);
await p.dblclick('[data-emp] b');await p.waitForTimeout(250);
prueba('empresas: doble clic abre su configuración con botón Volver',await p.evaluate(()=>[!!document.getElementById('cfgVolver'),!!document.getElementById('cfgGo')]),[true,true]);
await p.click('#cfgVolver');await p.waitForTimeout(200);
prueba('empresas: Volver a la lista',await p.evaluate(()=>[!!document.getElementById('cfgVolver'),!!document.getElementById('alta')]),[false,true]);
// 10 · Empresas: impuestos que presenta (se guarda lo elegido, y el SII acompaña a la casilla SII)
await p.dblclick('[data-emp] b');await p.waitForTimeout(250);
await p.selectOption('select[data-cpres="592"]','no');await p.waitForTimeout(200);
await p.selectOption('select[data-cpres="SII"]','obl');await p.waitForTimeout(200);
prueba('impuestos que presenta: se guarda lo elegido',await p.evaluate(()=>{const c=db.emp.find(x=>x.id===db.sel).cfg;return[c.pres['592'],c.pres.SII,c.sii]}),['no','obl',true]);
prueba('impuestos que presenta: el desplegable muestra lo guardado',await p.evaluate(()=>document.querySelector('select[data-cpres="592"]').value),'no');
// 11 · Empresas: centros de coste en la configuración (añadir, escribir y quitar)
const nC=()=>p.evaluate(()=>cfgOf(db.emp.find(x=>x.id===db.sel)).centros.length);
const cc0=await nC();await p.click('button[data-ccadd]');await p.waitForTimeout(200);
prueba('centros de coste: se puede añadir uno',(await nC())-cc0,1);
await p.fill('input[data-ccn="'+cc0+'"]','Centro de prueba');await p.press('input[data-ccn="'+cc0+'"]','Tab');await p.waitForTimeout(150);
await p.fill('input[data-ccc="'+cc0+'"]','es999');await p.press('input[data-ccc="'+cc0+'"]','Tab');await p.waitForTimeout(150);
prueba('centros de coste: se guarda el nombre y el código en mayúsculas',await p.evaluate(i=>{const x=cfgOf(db.emp.find(x=>x.id===db.sel)).centros[i];return[x.n,x.c]},cc0),['Centro de prueba','ES999']);
await p.click('button[data-ccdel="'+cc0+'"]');await p.waitForTimeout(200);
prueba('centros de coste: se puede quitar',await nC(),cc0);
// FUNDAE: el Excel antiguo (.xls) que baja la sede (datos inventados, creado aquí mismo con la librería local)
{const X=require(process.env.XLSX_CORE||'C:/Users/PabloOliva/libros-iva-d365/node_modules/xlsx');const mk=aoa=>{const wb=X.utils.book_new();X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(aoa),'rpt');return X.write(wb,{bookType:'biff8',type:'buffer'})};
 const costes=mk([['Expediente:',null,'B000'],['NIF:',null,'A18341404'],['Tipo','Código',null,'Denominación','Coste comunicado a efectos de bonificación(€)'],['GRUPO','7/1',null,'CURSO UNO',100.5],['GRUPO','8/2',null,'CURSO DOS',49.5]]);
 const grupos=mk([['Expediente:','B000'],['NIF:','A18341404'],['ID Grupo','AAFF','Grupo','Denominación AAFF',null,null,'Inicio','Fin','Estado'],[111,'7   ','1','CURSO UNO',null,null,'01/03/2026','05/03/2026','Finalizado'],[222,'8   ','2','CURSO DOS',null,null,'10/05/2026','11/05/2026','Finalizado']]);
 await p.evaluate(()=>{db.emp=[{id:'t',nombre:'Prueba',libro:[],mayor:[],nom:{},cfg:{tipo:'gran',nif:'A18341404',ctas:[]}}];db.sel='t';db.area='';ui.mod='Conciliación laboral';ui.tab=0;render()});await p.waitForTimeout(300);
 await p.setInputFiles('#labFundae',[{name:'A_ListadoCostes.xls',mimeType:'application/vnd.ms-excel',buffer:Buffer.from(costes)},{name:'A_ListadoGrupos.xls',mimeType:'application/vnd.ms-excel',buffer:Buffer.from(grupos)}]);await p.waitForTimeout(2500);
 prueba('fundae: lee los dos Excel antiguos (.xls) y los une',await p.evaluate(()=>{const e=db.emp[0],D=labDatos(e,2026);return[Object.keys(e.fundae.costes).length,Object.keys(e.fundae.grupos).length,D.fu.M['2026-03']&&D.fu.M['2026-03'][0].coste,D.fu.M['2026-05']&&D.fu.M['2026-05'][0].coste]}),[2,2,100.5,49.5]);
 prueba('RLC y FUNDAE: las dos zonas de carga están una al lado de la otra',await p.evaluate(()=>{const a=document.getElementById('labDrop').getBoundingClientRect(),b=document.getElementById('labRlcDrop').getBoundingClientRect();return Math.abs(a.top-b.top)<40&&b.left>a.left}),true);}
// columnas del resumen de una cuenta: meter y quitar una en medio renumera las fórmulas
{await p.evaluate(()=>{db.emp=[{id:'t',nombre:'P',libro:[],mayor:[],nom:{},cfg:{tipo:'gran',ctas:[{n:'470.01',nom:'HP',contra:'no',sel:true,cols:[{nom:'A',tipo:'Debe'},{nom:'B',tipo:'Haber'},{nom:'F',tipo:'Fórmula del mes',form:'C1-C2'}]}]}}];db.sel='t';db.area='';ui.mod='Cuentas contables';ui.tab=1;ui.rcOpen=true;render()});await p.waitForTimeout(300);
 const st=()=>p.evaluate(()=>{const c=db.emp[0].cfg.ctas[0].cols;return[c.length,c.map(x=>x.nom).join(','),c[c.length-1].form]});
 await p.click('button[data-rcins="0|0|1"]');await p.waitForTimeout(250);prueba('columnas: insertar una debajo de C1 renumera la fórmula',await st(),[4,'A,,B,F','C1-C3']);
 await p.click('button[data-rcrm="0|1"]');await p.waitForTimeout(250);prueba('columnas: quitar la nueva deja la fórmula como estaba',await st(),[3,'A,B,F','C1-C2']);
 await p.click('button[data-rcins="0|0|0"]');await p.waitForTimeout(250);prueba('columnas: insertar encima de C1 desplaza las referencias',await st(),[4,',A,B,F','C2-C3']);}
// quitar un asiento del extracto
{await p.evaluate(()=>{db.emp=[{id:'t',nombre:'P',libro:[],mayor:[{fecha:'15/01/2026',cuenta:'470.01',debe:3,haber:0,asiento:'A1',concepto:'uno'},{fecha:'16/01/2026',cuenta:'470.01',debe:0,haber:5,asiento:'A2',concepto:'dos'}],nom:{},cfg:{tipo:'gran',ctas:[{n:'470.01',nom:'HP',contra:'no',sel:true}]}}];db.sel='t';db.area='';ui.mod='Cuentas contables';ui.tab=1;ui.per='';render()});await p.waitForTimeout(300);
 prueba('extracto: la columna de quitar asiento está oculta',await p.locator('#mn table.ext button[data-mrx="0"]').isVisible(),false);await p.dblclick('#mn table.ext td[data-sdo]');prueba('extracto: con doble clic en el saldo sale',await p.locator('#mn table.ext button[data-mrx="0"]').isVisible(),true);await p.click('#mn table.ext button[data-mrx="0"]');await p.waitForTimeout(300);
 prueba('extracto: se puede quitar un asiento',await p.evaluate(()=>db.emp[0].mayor.map(r=>r.asiento)),['A2']);}
// pasar de una celda editada a otra con el ratón: la segunda no se pierde
{await p.evaluate(()=>{db.emp=[{id:'t',nombre:'P',libro:[],mayor:[{fecha:'15/01/2026',cuenta:'470.01',debe:3,haber:0,asiento:'A1',concepto:'uno'},{fecha:'16/01/2026',cuenta:'470.01',debe:0,haber:5,asiento:'A2',concepto:'dos'}],nom:{},cfg:{tipo:'gran',ctas:[{n:'470.01',nom:'HP',contra:'no',sel:true}]}}];db.sel='t';db.area='';ui.mod='Cuentas contables';ui.tab=1;ui.per='';render()});await p.waitForTimeout(300);
 let c=await p.$$('#mn table.ext td[data-ed$="|concepto"]');await c[0].click();await p.keyboard.press('Control+A');await p.keyboard.type('PRIMERO');
 c=await p.$$('#mn table.ext td[data-ed$="|concepto"]');await c[1].click();await p.waitForTimeout(300);await p.keyboard.press('Control+A');await p.keyboard.type('SEGUNDO');await p.keyboard.press('Tab');await p.waitForTimeout(300);
 prueba('celdas: editar una y pinchar en otra sin perder la escritura',await p.evaluate(()=>db.emp[0].mayor.map(r=>r.concepto)),['PRIMERO','SEGUNDO']);}
// los importes a cero se ven como «-»
{await p.evaluate(()=>{db.emp=[{id:'t',nombre:'P',libro:[],mayor:[{fecha:'15/01/2026',cuenta:'470.01',debe:0,haber:5,asiento:'A1',concepto:'x'}],nom:{},cfg:{tipo:'gran',ctas:[{n:'470.01',nom:'HP',contra:'no',sel:true}]}}];db.sel='t';db.area='';ui.mod='Cuentas contables';ui.tab=1;ui.per='';render()});await p.waitForTimeout(300);
 prueba('importes a cero: se ven como «-» y el dato sigue siendo 0',await p.evaluate(()=>{const c=[...document.querySelectorAll('#mn table.ext td')].map(x=>x.textContent.trim());return[c.includes('0,00'),c.includes('-'),db.emp[0].mayor[0].debe]}),[false,true,0]);}

// ===== acceso, cifrado y roles (contexto nuevo: almacén vacío) =====
{const q=await(await b.newContext({viewport:{width:1500,height:900}})).newPage();q.on('pageerror',e=>errores.push('acceso: '+e.message));q.on('dialog',d=>d.accept());
 await q.goto(url);await q.waitForSelector('#seg-ov');await q.waitForTimeout(500);
 const crudo=k=>q.evaluate(k=>new Promise(res=>{const r=indexedDB.open('conc');r.onsuccess=()=>{const g=r.result.transaction('kv').objectStore('kv').get(k);g.onsuccess=()=>{const v=g.result;res(v?{enc:!!v.__enc,texto:JSON.stringify(v).includes('EmpresaSecreta')}:null)}}}),k);
 // datos de antes (sin cifrar) en el almacén: la migración los cifra al crear el administrador
 await q.evaluate(()=>new Promise(res=>{const r=indexedDB.open('conc');r.onsuccess=()=>{const t=r.result.transaction('kv','readwrite'),s=t.objectStore('kv');
  s.put({sel:'t',aj:{rep:'477',sop:'472',tol:0.01,mat:500},ids:['t']},'meta');s.put({id:'t',nombre:'EmpresaSecreta SL',libro:[],mayor:[],cfg:{tipo:'gran',ctas:[]}},'emp:t');s.put(new Uint8Array([1,2,3,9]).buffer,'pdf:x');t.oncomplete=res}}));
 prueba('acceso: antes de crear el administrador los datos están sin cifrar',await crudo('emp:t'),{enc:false,texto:true});
 prueba('acceso: la primera vez pide crear el administrador',await q.evaluate(()=>document.querySelector('#seg-f h2').textContent),'Crear el administrador');
 await q.fill('#seg-u','Ana');await q.fill('#seg-p','Clave-de-pruebas-1');await q.fill('#seg-p2','otra-distinta-123');await q.click('#seg-go');await q.waitForTimeout(300);
 prueba('acceso: contraseñas distintas no dejan crear',await q.evaluate(()=>[document.getElementById('seg-e').style.display,!!document.getElementById('seg-ov')]),['block',true]);
 await acceso(q,'Ana');
 prueba('acceso: tras crear el administrador carga los datos que ya había',await q.evaluate(()=>db.emp.map(e=>e.nombre)),['EmpresaSecreta SL']);
 prueba('cifrado: la ficha, la lista y el PDF quedan cifrados y sin el texto',[await crudo('emp:t'),(await crudo('meta')).enc,(await crudo('pdf:x')).enc],[{enc:true,texto:false},true,true]);
 prueba('cifrado: el PDF cifrado se abre igual',await q.evaluate(async()=>Array.from(new Uint8Array(await Almacen.leerArchivo('x')))),[1,2,3,9]);
 await q.evaluate(()=>{db.emp[0].nombre='EmpresaSecreta SL (editada)';save()});await q.waitForTimeout(1200);
 prueba('cifrado: lo que se guarda después también va cifrado',await crudo('emp:t'),{enc:true,texto:false});
 await q.reload();await q.waitForSelector('#seg-ov');
 prueba('acceso: al recargar vuelve a pedir usuario y contraseña',await q.evaluate(()=>document.querySelector('#seg-f h2').textContent),'Acceso');
 await q.fill('#seg-u','Ana');await q.fill('#seg-p','mala-contrasena-1');await q.click('#seg-go');await q.waitForTimeout(800);
 prueba('acceso: contraseña mala no entra y avisa',await q.evaluate(()=>[document.getElementById('seg-e').textContent,!!document.getElementById('seg-ov')]),['Usuario o contraseña incorrectos',true]);
 await q.waitForTimeout(100);await q.fill('#seg-p','Clave-de-pruebas-1');await q.click('#seg-go');await q.waitForSelector('#seg-ov',{state:'detached',timeout:60000});await q.waitForTimeout(700);
 prueba('acceso: con la contraseña buena los datos siguen ahí',await q.evaluate(()=>db.emp.map(e=>e.nombre)),['EmpresaSecreta SL (editada)']);
 // usuarios: el administrador crea un lector y un editor
 await q.evaluate(()=>{db.area='Empresa';ui.mod='Empresas';ui.tab=MODS.Empresas.t.indexOf('Usuarios');render()});
 for(const[n,c,r]of[['Luis','Lector-clave-333','lector'],['Marta','Editora-clave-444','editor']]){await q.fill('#sgN',n);await q.fill('#sgP',c);await q.selectOption('#sgR',r);await q.click('[data-sg=alta]');await q.waitForTimeout(900)}
 prueba('usuarios: el administrador ve a los tres',await q.evaluate(()=>[...document.querySelectorAll('#mn table tbody tr')].map(t=>t.children[0].textContent.replace(' (tú)','').trim())),['Ana','Luis','Marta']);
 prueba('usuarios: el chip muestra usuario y rol',await q.evaluate(()=>document.getElementById('segChip').textContent.replace(/\s+/g,' ').replace(/Guardado.*$/,'').trim()),'AnaAdministradorSalir');
 // lector
 await q.click('#segSalir');await q.waitForSelector('#seg-ov');await acceso(q,'Luis','Lector-clave-333');
 prueba('lector: el chip lo marca como solo lectura',await q.evaluate(()=>document.getElementById('segChip').textContent.includes('solo lectura')),true);
 await q.evaluate(()=>{ui.mod='Empresas';ui.tab=0;render()});
 prueba('lector: los botones de editar están desactivados',await q.evaluate(()=>[document.getElementById('alta').disabled,document.querySelectorAll('#mn button[disabled]').length>0]),[true,true]);
 await q.evaluate(()=>{db.emp[0].nombre='CAMBIADO POR EL LECTOR';save()});await q.waitForTimeout(1500);
 prueba('lector: lo que cambie se descarta y no se guarda',await q.evaluate(()=>db.emp[0].nombre),'EmpresaSecreta SL (editada)');
 prueba('lector: el almacén sigue igual',await crudo('emp:t'),{enc:true,texto:false});
 await q.evaluate(()=>{db.area='Empresa';ui.mod='Empresas';ui.tab=MODS.Empresas.t.indexOf('Usuarios');render()});
 prueba('lector: no ve la gestión de usuarios',await q.evaluate(()=>document.querySelector('#mn .note').textContent),'Solo los administradores gestionan usuarios.');
 // editor
 await q.click('#segSalir');await q.waitForSelector('#seg-ov');await acceso(q,'Marta','Editora-clave-444');
 await q.evaluate(()=>{ui.mod='Empresas';ui.tab=0;render()});
 await q.fill('#nom','Nueva SL');await q.evaluate(()=>document.getElementById('alta').click());await q.waitForTimeout(500);
 prueba('editor: no puede crear empresas (solo el administrador)',await q.evaluate(()=>[db.emp.length,document.getElementById('seg-toast').textContent]),[1,'Solo un administrador puede hacer esto.']);
 await q.evaluate(()=>{db.emp[0].nombre='Editada por Marta';save()});await q.waitForTimeout(1200);
 await q.click('#segSalir');await q.waitForSelector('#seg-ov');await acceso(q,'Ana');
 prueba('editor: lo que edita sí se guarda',await q.evaluate(()=>db.emp[0].nombre),'Editada por Marta');
 // copia cifrada y restaurada
 prueba('copia: se exporta cifrada y se vuelve a abrir',await q.evaluate(async()=>{const tx=await Seg.sellarTexto(JSON.stringify(db));const o=JSON.parse(tx);const r=await Seg.abrirObj(o);return[!!o.conc_enc,tx.includes('Editada por Marta'),r.emp[0].nombre]}),[true,false,'Editada por Marta']);
  // conciliación SII: del importe al libro de IVA o al libro del SII y de vuelta
  await q.evaluate(()=>{const e=E(),L=n=>({libro:'R',fecha:'15/01/2026',factura:n,tercero:'CLIENTE '+n,nif:'B12345678',base:100,cuota:21,codigo:'R.NC.NR',asiento:'HER-'+n}),ix=n=>({fac:n,per:'2026-01',bk:{'T:21':[100,21]},clave:'01',cuadre:'Contrastada',fecha:'15/01/2026'});
   e.libro=[L('A/001'),L('A/002'),L('A/004')];e.sii={E:[ix('A/001'),Object.assign(ix('A/002'),{bk:{'T:21':[90,18.9]}}),ix('B/009')],R:[]};
   e.siiL={E:{h:['Nº Serie Factura Emisor','Base Imponible'],r:['A/001','A/002','B/009'].map(n=>({p:'2026-01',v:[n,'100']}))}};db.area='';ui.mod='Conciliaciones fiscales';ui.tab=NUEVOS['Conciliaciones fiscales'].t.indexOf('SII emitidas');render()});
  prueba('conc. SII: cada lista dice qué pasa y qué hacer',await q.evaluate(()=>{const x=[...document.querySelectorAll('.cf-sc td.l')].map(c=>c.textContent).join('|');return[/No está en el SII descargado/.test(x),/No está en el libro de emitidas/.test(x),/Importes distintos \(base 100,00 en el libro y 90,00 en el SII/.test(x)]}),[true,true,true]);
  await q.click('[data-nav="libro"][data-fac="A/004"]');await q.waitForTimeout(250);
  prueba('conc. SII: el importe lleva al libro de IVA con la factura filtrada y sale el aviso de volver',await q.evaluate(()=>[ui.mod,[...document.querySelectorAll('td[data-lb]')].filter(x=>/\|factura$/.test(x.dataset.lb)).map(x=>x.textContent).join(','),(document.getElementById('nav-vuelta')||{}).textContent||'']),['Libros IVA','A/004','← Volver a Conciliación SII emitidas✕']);
  await q.click('#navVolver');await q.waitForTimeout(250);
  prueba('conc. SII: volver deja la conciliación como estaba, sin filtros en el libro y sin aviso',await q.evaluate(()=>[ui.mod,ui.tab,!!ui.flt,!!document.getElementById('nav-vuelta')]),['Conciliaciones fiscales',6,false,false]);
  await q.click('[data-nav="sii"][data-fac="B/009"]');await q.waitForTimeout(250);
  prueba('conc. SII: la factura solo del SII lleva al libro del SII filtrado',await q.evaluate(()=>[ui.mod,[...document.querySelectorAll('td[data-sl]')].map(x=>x.textContent).join(',')]),['Libros agregados SII','B/009,100,00']);
   prueba('informativas: 347 y 390 tienen su pestaña y se pintan con datos',await q.evaluate(()=>{const o=[MODS.Informativas.t.join('|')];for(const k of ['347','390']){db.area='';ui.mod='Informativas';ui.tab=MODS.Informativas.t.indexOf(k);render();const t=document.getElementById('mn').innerText;o.push(t.includes('MODELO '+k),!/undefined|NaN/.test(t))}return o}),['180|190|193|232|347|390|Intrastat|A22',true,true,true,true]);
   prueba('conciliaciones fiscales: «Descuadre SII» va tras «SII recibidas» y se pinta (emitidas y recibidas) sin errores',await q.evaluate(()=>{const t0=NUEVOS['Conciliaciones fiscales'].t,i=t0.indexOf('Descuadre SII'),o=[t0.join('|')];for(const l of ['E','R']){db.area='';ui.mod='Conciliaciones fiscales';ui.tab=i;ui.dsT=l;ui.dsCod=null;render();const t=document.getElementById('mn').innerText;o.push(t.includes('DESCUADRE SII'),!/undefined|NaN/.test(t))}ui.dsT='E';return o}),['111|115|123|303|349|202|SII emitidas|SII recibidas|Descuadre SII|Plazo SII|Mod. 202 (calculado)|Mod. 583|Mod. 592|Mod. 232|IVA diferido (DUA)|Cuenta 631|Anticipos R.UE.VA|Errores en libros|Impuesto de Sociedades (cálculo)|Conciliación del 200|Checking fiscal',true,true,true,true]);
   prueba('modelo 190 sin la línea de totales ni los avisos de arriba; el 180 los conserva',await q.evaluate(()=>{const g=[db.emp,db.sel,ui.mod,ui.tab];db.emp=[{id:'t',nombre:'Prueba',libro:[{fecha:'15/03/2026',ffac:'',libro:'S',orig:'S',src:'S',codigo:'I.ALQ',base:1000,cuota:-190,factura:'S2',tercero:'ARRENDADOR',asiento:'A93',nif:'B1111111'}],mayor:[],nom:{},cfg:{tipo:'gran',ctas:[]}}];db.sel='t';
    const r=['180','190'].map(k=>{db.area='';ui.mod='Informativas';ui.tab=MODS.Informativas.t.indexOf(k);render();const t=document.getElementById('mn').innerText;return t.includes('Base de retenciones')||t.includes('se agrupan por NIF')});[db.emp,db.sel,ui.mod,ui.tab]=g;render();return r}),[true,false]);
   prueba('libros IVA: botón «Esker» en las líneas de soportado y «D365» en las de repercutido, con nº de factura',await q.evaluate(()=>{const g=[db.emp,db.sel,ui.mod,ui.tab,ui.per];const L=(l,c,f)=>({fecha:'05/03/2026',ffac:'05/03/2026',libro:l,orig:l,src:l,codigo:c,base:100,cuota:21,factura:f,tercero:'TERCERO',asiento:'A1',nif:'B1111111'});
    db.emp=[{id:'t',nombre:'Prueba',libro:[L('R','R.NC.NR','FV-1'),L('S','S.NC.NR','PF-2')],mayor:[],nom:{},cfg:{tipo:'gran',sigla:'EJE',ctas:[]}}];db.sel='t';ui.per='';
    const r=[0,1].map(t=>{db.area='';ui.mod='Libros IVA';ui.tab=t;render();return[...document.querySelectorAll('button.lbf')].map(b=>b.textContent+':'+b.dataset.lado)});[db.emp,db.sel,ui.mod,ui.tab,ui.per]=g;render();return r}),[['D365:R'],['Esker:S']]);
  await q.click('#navVolver');await q.waitForTimeout(250);
 await q.close()}
prueba('sin errores de JavaScript en la página',errores,[]);
// Nóminas · Resumen anual: se teclea un importe a mano y queda guardado
await p.evaluate(()=>{db.emp=[{id:'n',nombre:'Prueba',libro:[],mayor:[],cfg:{tipo:'gran',ctas:[]},nom:{'2026-02':{td:1000,km:0,ind:0,dto:50,tss:300,liq:700,dev:1000,ss:350}}}];db.sel='n';db.area='';ui.mod='Nóminas';ui.tab=1;ui.nomAnio='2026';render()});
{const sel='td[data-nom="2026-04|irpf"]';await p.click(sel);await p.keyboard.press('Control+A');await p.keyboard.type('1234,5');await p.keyboard.press('Tab');await p.waitForTimeout(400);
prueba('nóminas · resumen anual: se escribe a mano en un mes sin nómina',await p.evaluate(()=>[db.emp[0].nom['2026-04']&&db.emp[0].nom['2026-04'].irpf,document.querySelector('td[data-nom="2026-04|irpf"]').textContent.trim()]),[1234.5,'1.234,50'])}
// Información tributaria: se añade un registro a mano con el formulario y queda en la lista y en la ficha
await p.evaluate(()=>{db.emp=[{id:'r',nombre:'Prueba',libro:[],mayor:[],cfg:{tipo:'gran',ctas:[]}}];db.sel='r';db.area='';ui.mod='Liquidaciones a presentar';ui.tab=0;ui.eje='2026';render()});
{await p.selectOption('#rgForm [data-rgf="modelo"]','303');await p.fill('#rgForm [data-rgf="importe"]','123.45');await p.click('button[data-rg="guardar"]');await p.waitForTimeout(400);
prueba('información tributaria: añadir un registro a mano',await p.evaluate(()=>[db.emp[0].reg.length,db.emp[0].reg[0].d.modelo,db.emp[0].reg[0].d.importe,[...document.querySelectorAll('table.res')].some(x=>x.textContent.includes('123,45'))]),[1,'303',123.45,true]);
await p.evaluate(()=>{db.area='Registro Mercantil';ui.mod='Registro Mercantil';ui.tab=0;render()});await p.fill('#rgForm [data-rgf="nif"]','B00000000');await p.click('button[data-rg="ficha"]');await p.waitForTimeout(300);
prueba('registro mercantil: guardar los datos registrales',await p.evaluate(()=>db.emp[0].rmdatos.nif),'B00000000')}
// Calendario fiscal (marcar presentado) y Checking fiscal (añadir una obligación)
await p.evaluate(()=>{db.area='';db.emp=[{id:'c',nombre:'Plazos S.L.',libro:[],mayor:[],cfg:{tipo:'pyme',ctas:[]},pres:{}}];db.sel='c';ui.hoy='2026-04-10';ui.eje='2026';ui.mod='Calendario fiscal';ui.tab=0;ui.calMes='2026-04';render()});
{await p.waitForTimeout(300);const n=await p.$$eval('input[data-pl="marca"]',x=>x.length);
await p.click('input[data-pl="marca"]');await p.waitForTimeout(300);
prueba('calendario fiscal: marcar presentado a mano',[n>0,await p.evaluate(()=>Object.keys(db.emp[0].marcas||{}).length)],[true,1]);
await p.evaluate(()=>{db.area='';ui.mod='Conciliaciones fiscales';ui.tab=NUEVOS['Conciliaciones fiscales'].t.indexOf('Checking fiscal');render()});await p.fill('#oblForm [data-oblf="nombre"]','Modelo 303 IVA');await p.click('button[data-pl="oblguardar"]');await p.waitForTimeout(300);
prueba('checking fiscal (ahora en Conciliaciones fiscales): añadir una obligación',await p.evaluate(()=>[db.emp[0].obl.length,db.emp[0].obl[0].area]),[1,'fiscal'])
await p.evaluate(()=>{db.emp[0].libro=[{libro:'S',orig:'S',codigo:'S.NC.NR',fecha:'10/03/2026',base:100,cuota:30,factura:'F1',tercero:'A',asiento:'1',nif:'12345678A'}];db.area='';ui.mod='Conciliaciones fiscales';ui.tab=NUEVOS['Conciliaciones fiscales'].t.indexOf('Errores en libros');render()});await p.waitForTimeout(300);
prueba('errores en libros: se dibuja con la incidencia',await p.evaluate(()=>[document.body.innerText.includes('ERRORES EN LOS LIBROS DE IVA'),document.body.innerText.includes('Cuota ≠ base × tipo')]),[true,true])
await p.evaluate(()=>{db.area='';ui.mod='Conciliaciones fiscales';ui.tab=NUEVOS['Conciliaciones fiscales'].t.indexOf('Impuesto de Sociedades (cálculo)');render()});await p.waitForTimeout(400);prueba('Sociedades: la pestaña se dibuja sin datos',await p.evaluate(()=>document.body.innerText.includes('IMPUESTO DE SOCIEDADES')),true);
await p.evaluate(()=>{db.area='';ui.mod='Conciliaciones fiscales';ui.tab=NUEVOS['Conciliaciones fiscales'].t.indexOf('Impuesto de Sociedades (cálculo)');render()});await p.waitForTimeout(400);prueba('Sociedades: la pestaña se dibuja sin datos',await p.evaluate(()=>document.body.innerText.includes('IMPUESTO DE SOCIEDADES')),true);
await p.evaluate(()=>{db.area='CBAM';ui.mod='CBAM';ui.tab=0;render()});await p.waitForTimeout(300);await p.click('button[data-cbadd=\"imp\"]');await p.waitForTimeout(300);await p.fill('input[data-cb=\"imp|0|taric\"]','31021090');await p.fill('input[data-cb=\"imp|0|kg\"]','60000');await p.fill('input[data-cb=\"imp|0|fecha\"]','10/03/2026');await p.click('.mtop');await p.waitForTimeout(500);
prueba('CBAM: añadir una partida y que salga en las importaciones',await p.evaluate(()=>[db.emp[0].cbam.imp.length,document.body.innerText.includes('60,000 t')]),[1,true]);await p.evaluate(()=>{db.area='Empresa';ui.mod='Empresas';ui.tab=0;render()});await p.waitForTimeout(300);prueba('el área Empresa reúne Empresas, sus cinco pantallas de impuestos y Alertas de umbrales (y ya no hay «Usuarios» en el menú)',await p.evaluate(()=>[[...document.querySelectorAll('#sd .nv')].map(x=>x.textContent).join('|'),db.area]),['Empresas|Liquidaciones a presentar|Pagos domiciliados|Calendario fiscal|Avisos de vencimientos|Otros documentos|Alertas de umbrales','Empresa']);await p.evaluate(()=>{db.area='';ui.mod='Inicio';render()});prueba('Impuestos locales está en el grupo Impuestos del menú',await p.evaluate(()=>{const h=[...document.querySelectorAll('#sd .nvh,#sd .nv')];const i=h.findIndex(x=>x.textContent==='Impuestos');return h.slice(i+1,i+7).map(x=>x.textContent).join('|')}),'Autoliquidaciones|Presentados|Informativas|Retenciones|Impuestos locales|Conciliaciones');await p.evaluate(()=>{db.area='CBAM';ui.mod='CBAM';ui.tab=0;render()});await p.waitForTimeout(300);prueba('CBAM y Proveedores salen en el selector de arriba a la derecha y no en el menú de la izquierda',await p.evaluate(()=>{const o=[...document.querySelectorAll('#selA option')].map(x=>x.textContent);return[o.join('|'),document.querySelector('#sd').innerText.includes('Seguridad Social'),[...document.querySelectorAll('#sd .nv')].map(x=>x.textContent).join('|')]}),['Fiscal-Contable|Empresa|Registro Mercantil|Proveedores|CBAM|Seguridad Social',false,'CBAM']);await p.evaluate(()=>{db.area='Proveedores';ui.mod='Proveedores';ui.tab=0;render()});await p.waitForTimeout(300);prueba('el área Proveedores abre su módulo con sus pestañas',await p.evaluate(()=>[ui.mod,document.querySelector('#mn').innerText.includes('Clientes')]),['Proveedores',true]);await p.evaluate(()=>{db.area='Seguridad Social';ui.mod='Seguridad Social';ui.tab=0;render()});await p.waitForTimeout(300);prueba('el área Seguridad Social reúne Seguridad Social, Nóminas y Conciliación laboral',await p.evaluate(()=>[[...document.querySelectorAll('#sd .nv')].map(x=>x.textContent).join('|'),db.area]),['Seguridad Social|Nóminas|Conciliación laboral','Seguridad Social']);await p.evaluate(()=>{db.area='';ui.mod='Inicio';render()})}
await b.close();
console.log(mal.length?'FALLAN '+mal.length+' prueba(s) de navegador:\n'+mal.join('\n'):'Todas las pruebas de navegador pasan ('+ok+').');process.exit(mal.length?1:0)})().catch(e=>{console.error('Error:',e.message);process.exit(2)});
