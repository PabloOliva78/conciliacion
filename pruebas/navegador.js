// Pruebas de comportamiento en el navegador (Edge sin ventana, todo local, datos inventados).
// Uso: node pruebas\navegador.js   (o doble clic en Pasar-Pruebas-Navegador.cmd)
// Necesita playwright-core: por defecto el de C:\Users\PabloOliva\libros-iva-d365\node_modules (se puede cambiar con la variable PLAYWRIGHT_CORE).
// Cubre lo que las pruebas de lógica no ven: filtros en cadena, tabulador entre celdas, scroll al editar, modelo 303 (periodo, libros, 110/78/87) y país/siglas.
const path=require('path');
const pw=require(process.env.PLAYWRIGHT_CORE||'C:/Users/PabloOliva/libros-iva-d365/node_modules/playwright-core');
const edge=process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url='file:///'+path.join(__dirname,'..','index.html').replace(/\\/g,'/').replace(/ /g,'%20');
let ok=0;const mal=[];const prueba=(n,real,esperado)=>{if(JSON.stringify(real)===JSON.stringify(esperado))ok++;else mal.push(n+'\n   esperado: '+JSON.stringify(esperado)+'\n   obtenido: '+JSON.stringify(real))};
(async()=>{
const b=await pw.chromium.launch({executablePath:edge,headless:true}),p=await(await b.newContext({viewport:{width:1700,height:900}})).newPage();
const errores=[];p.on('pageerror',e=>errores.push(e.message));p.on('dialog',d=>d.accept());
await p.goto(url);await p.waitForTimeout(1200);
// Datos inventados: 60 líneas repercutidas, 3 soportadas (una I.ALQ), un proveedor portugués sin siglas
await p.evaluate(()=>{const L=[];for(let i=0;i<60;i++)L.push({fecha:'15/03/2026',ffac:'10/03/2026',libro:'R',orig:'R',src:'R',codigo:i%3?'R.NC.NR':'R.NC.RD',base:1000+i,cuota:i%3?(1000+i)*.21:(1000+i)*.1,factura:'F'+i,tercero:'CLIENTE '+(i%7),asiento:'A'+i,nif:'B1234567'+(i%7)});
 L.push({fecha:'16/03/2026',ffac:'',libro:'R',orig:'R',src:'R',codigo:'R.UE',base:500,cuota:0,factura:'UE1',tercero:'FORNECEDOR LDA',asiento:'A90',nif:'517637260'});
 L.push({fecha:'16/03/2026',ffac:'',libro:'R',orig:'R',src:'R',codigo:'R.EX.S',base:300,cuota:0,factura:'EX1',tercero:'US CO',asiento:'A91',nif:'US99',pais:'US'});
 L.push({fecha:'17/03/2026',ffac:'',libro:'S',orig:'S',src:'S',codigo:'S.NC.NR',base:400,cuota:84,factura:'S1',tercero:'PROVEEDOR',asiento:'A92',nif:'B7654321'});
 L.push({fecha:'18/03/2026',ffac:'',libro:'S',orig:'S',src:'S',codigo:'I.ALQ',base:1000,cuota:-190,factura:'S2',tercero:'ARRENDADOR',asiento:'A93',nif:'B1111111'});
 db.emp=[{id:'t',nombre:'Prueba',libro:L,mayor:[],cfg:{tipo:'gran',ctas:[]},pres:{'303':{'2026-03':{comp:500}}}}];db.sel='t';ui.mod='Libros IVA';ui.tab=0;ui.flt={};ui.per='';render()});
// 1 · filtros en cadena
const opts=k=>p.evaluate(k=>[...document.querySelectorAll('th.fl select[data-fk="'+k+'"] option')].map(o=>o.value).filter(Boolean),k);
const antes=(await opts('tercero')).length;
await p.selectOption('th.fl select[data-fk="codigo"]','R.NC.RD');await p.waitForTimeout(200);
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
await p.evaluate(()=>{ui.mod='Autoliquidaciones';ui.tab=MODS.Autoliquidaciones.t.indexOf('303');ui.per='';render()});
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
prueba('empresas: pestañas Lista, Ejecutar tareas y Configurar (la configuración de cada empresa va en el doble clic)',await p.evaluate(()=>[...document.querySelectorAll('.tb2 span')].map(x=>x.textContent)),['Lista','Ejecutar tareas','Configurar']);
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
prueba('sin errores de JavaScript en la página',errores,[]);
await b.close();
console.log(mal.length?'FALLAN '+mal.length+' prueba(s) de navegador:\n'+mal.join('\n'):'Todas las pruebas de navegador pasan ('+ok+').');process.exit(mal.length?1:0)})().catch(e=>{console.error('Error:',e.message);process.exit(2)});
