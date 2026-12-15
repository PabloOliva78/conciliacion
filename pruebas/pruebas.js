// Pruebas de la app «Conciliación». Solo datos INVENTADOS: nunca pongas aquí datos reales.
// Uso: node pruebas\pruebas.js   (o doble clic en Pasar-Pruebas.cmd)
const fs=require('fs'),path=require('path');
const raiz=path.join(__dirname,'..'),html=fs.readFileSync(path.join(raiz,'index.html'),'utf8');
// el código de la app: los <script src> de index.html, en orden (o el script en línea de versiones antiguas)
const srcs=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
const codigo=srcs.length?srcs.map(s=>fs.readFileSync(path.join(raiz,s.split('?')[0]),'utf8')).join('\n'):(html.match(/<script>([\s\S]*)<\/script>/)||[])[1];
const els={};
global.document={getElementById:i=>els[i]??={innerHTML:'',value:'',querySelectorAll(){return[]},querySelector(){return null},parentElement:null},addEventListener(){},querySelector(){return null}};
global.localStorage={_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=String(v)}};global.alert=()=>{};
let ok=0,mal=[];const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
global.prueba=(nombre,real,esperado)=>{if(igual(real,esperado))ok++;else mal.push(nombre+'\n   esperado: '+JSON.stringify(esperado)+'\n   obtenido: '+JSON.stringify(real))};
eval(codigo+`
const g=RETM.m111,cod=Object.keys(CODES).find(k=>CODES[k].g===g);
db.emp.push({id:'e1',nombre:'Inventada S.L.',libro:[{fecha:'15/01/2026',libro:'R',codigo:cod,base:1000,cuota:-120}],mayor:[{fecha:'20/01/2026',cuenta:'4751.01',debe:0,haber:120,asiento:'A',concepto:'x'}],cfg:{tipo:'pyme',ctas:[{n:'4751.01',nom:'x',contra:'m111',nat:'A',sel:true,cols:[{nom:'M111',tipo:'Modelo 111'},{nom:'M202',tipo:'Modelo 202'},{nom:'M303',tipo:'Modelo 303'},{nom:'M200',tipo:'Modelo 200'}]}]}});db.sel='e1';
const e=E(),T='2026-T1';

// --- catálogo de modelos
prueba('MODEL_KEYS',MODEL_KEYS,['m111','m115','m123','m200','m202','m303','m583','m592']);
prueba('MODOP 111',MODOP['Modelo 111'],'m111');
prueba('PRSG usa modelos existentes',PRSG.every(g=>g.ms.every(n=>MODELOS[n])),true);
prueba('columnas sin claves repetidas',Object.values(MODELOS).every(m=>new Set(m.cols.map(c=>c[0])).size===m.cols.length),true);
prueba('descripción de Intrastat',!!MODDESC.Intrastat,true);

// --- cuentas 472: nacional, intracomunitario y DUA con el libro soportado
{const L=[{libro:'S',codigo:'S.NC.NR',base:1000,cuota:210},{libro:'S',codigo:'S.NC.ISP',base:100,cuota:21},{libro:'S',codigo:'IN.NR',base:50,cuota:10.5},
 {libro:'S',codigo:'S.UE.NR',base:200,cuota:42},{libro:'S',codigo:'DUA',base:300,cuota:63},{libro:'S',codigo:'I.ALQ',base:1000,cuota:-190},{libro:'R',codigo:'R.NC.NR',base:500,cuota:105}];
 prueba('472 nacional (incluye ISP e inversión)',sopGrupo(L,SOPG.ivaSN),241.5);
 prueba('4722.00 intracomunitario',sopGrupo(L,SOPG.ivaSI),42);
 prueba('4722.01 DUA',sopGrupo(L,SOPG.ivaSD),63);
 prueba('nacional + intracomunitario + DUA = soportado total',sopGrupo(L,SOPG.ivaSN)+sopGrupo(L,SOPG.ivaSI)+sopGrupo(L,SOPG.ivaSD),calc({},L,[]).sop);
 const ee={cfg:{tipo:'pyme',ctas:[{n:'4720.0',nom:'x',contra:'ivaS'},{n:'4722.00',nom:'',contra:'man'},{n:'4722.01',nom:'',contra:'man',man:{todo:5}}]}};cfgOf(ee);
 prueba('cuentas 472 antiguas se pasan a nacional, intracomunitario y DUA (sin importes a mano)',ee.cfg.ctas.map(a=>a.contra),['ivaSN','ivaSI','man']);
 prueba('la 640.2 pasa a ser la 642.1',(()=>{const x={cfg:{tipo:'pyme',ctas:[{n:'640.2',nom:'Sueldos y salarios',contra:'man'}]}};cfgOf(x);return x.cfg.ctas.map(a=>a.n+'|'+a.nom)})(),['642.1|Seguridad Social a cargo de la empresa']);
 prueba('cuentas por defecto: 642.1 y sin 640.2',[defCtas().some(a=>a.n==='642.1'),defCtas().some(a=>a.n==='640.2')],[true,false]);
 prueba('impuestos que presenta: 583 con el año real y por defecto Si hay datos',(()=>{const x={nombre:'P',cfg:{tipo:'pyme',ejercicio:'2026',sii:true,ctas:[]}};const h=presCard(cfgOf(x));return[h.includes('583 · 3T/2026'),h.includes('583 · 0A/2025'),h.includes('data-cpres="592"'),/data-cpres="SII">.*?<option value="obl" selected>/.test(h),/data-cpres="111">.*?<option value="dat" selected>/.test(h)]})(),[true,true,true,true,true]);
 prueba('nóminas por centro de coste: lector, totales y asiento cuadrado',(()=>{const fila=(l,a,b)=>[l,a,b,a+b];const rows=[[],['','EMPRESA TEST, S.L.'],[],['','','','','','N O V I E M B R E',2026],[],['','CENTRO 00','CENTRO 09','TOTALES'],['','SOCIEDAD','COMERCIAL OFICINA SEVILLA'],[],fila('KILOMET.EXENT',0,40),fila('T.DEVENGADO',1000,500),fila('DTO. S.S.',100,50),fila('I.R.P.F.',150,75),fila('LIQUIDO',750,375),fila('TOTAL S.S.',300,150)];
 const r=parseNomina2(rows);const e={nombre:'EMPRESA TEST, S.L.',cfg:{tipo:'pyme',ejercicio:'2026',ctas:[],centros:[{n:'Sociedad',c:'ES012'},{n:'Comercial oficina Sevilla',c:'ES014'}]}};guardaMesNom(e,r);const A=nomAsiento(e,'2026-11');
 return[r.nombre,r.per,r.cen.length,r.td,r.dev,r.ss,A.debe,A.haber,A.dif,A.L[0].cta,A.fecha]})(),['EMPRESA TEST, S.L.','2026-11',2,1500,1460,600,1950,1950,0,'640000001-ES012-','2026-11-30']);
 prueba('nóminas: la pantalla del mes muestra la hoja y el asiento',(()=>{const fila=(l,a,b)=>[l,a,b,a+b];const rows=[[],['','EMPRESA TEST, S.L.'],[],['','','','','','NOVIEMBRE',2026],[],['','CENTRO 00','CENTRO 09','TOTALES'],['','SOCIEDAD','OTRO CENTRO'],[],fila('T.DEVENGADO',1000,500),fila('DTO. S.S.',100,50),fila('I.R.P.F.',150,75),fila('LIQUIDO',750,375),fila('TOTAL S.S.',300,150)];
 const e={nombre:'EMPRESA TEST, S.L.',cfg:{tipo:'pyme',ejercicio:'2026',ctas:[],centros:[{n:'Sociedad',c:'ES012'}]}};guardaMesNom(e,parseNomina2(rows));const h=nomDetalle(e);
 return[h.includes('TOTALES'),h.includes('640000001-ES012-'),h.includes('sin código'),h.includes('Débito'),h.includes('data-nomas')]})(),[true,true,true,true,true]);
 prueba('presentados: No presenta oculta el modelo y Obligatorio marca pendiente',(()=>{const e={nombre:'P',libro:[{fecha:'2026-09-10',libro:'S',codigo:'X',base:1,cuota:1}],mayor:[],cfg:{tipo:'pyme',ejercicio:'2026',ctas:[],pres:{'111':'obl','115':'no'}}};
 return[presModo(e,'111'),presModo(e,'115'),presModo(e,'303'),presModo(e,'583'),/Pendiente/.test(presPend(e,'111','2026-T1')),presPend(e,'115','2026-T1'),presPend(e,'111','2026-T4'),presPend(e,'111','2026-A','ano')]})(),['obl','no','dat','dat',true,'','','']);
 prueba('nóminas: el resumen anual junta los meses y cuadra',(()=>{const fila=(l,a,b)=>[l,a,b,a+b];const mk=(mes)=>[[],['','EMPRESA TEST, S.L.'],[],['','','','','','N O V I E M B R E',2026],[],['','CENTRO 00','CENTRO 09','TOTALES'],['','SOCIEDAD','OTRO CENTRO'],[],fila('T.DEVENGADO',1000,500),fila('DTO. S.S.',100,50),fila('I.R.P.F.',150,75),fila('LIQUIDO',750,375),fila('TOTAL S.S.',300,150)];
 const e={nombre:'EMPRESA TEST, S.L.',cfg:{tipo:'pyme',ejercicio:'2026',ctas:[]}};guardaMesNom(e,parseNomina2(mk()));const r2=parseNomina2(mk());r2.per='2026-12';guardaMesNom(e,r2);const h=vNomAnual(e);
 return[h.includes('RESUMEN ANUAL'),h.includes('2 de 12 meses'),h.includes('Diferencias'),h.includes('3.000,00'),h.includes('EJERCICIO 2026')]})(),[true,true,true,true,true]);
 prueba('nóminas: total devengado = T.DEVENGADO − km − dietas − indemnizaciones, por columna',(()=>{const fila=(l,a,b)=>[l,a,b,a+b];const mk=()=>[[],['','EMPRESA TEST, S.L.'],[],['','','','','','N O V I E M B R E',2026],[],['','CENTRO 00','CENTRO 09','TOTALES'],['','SOCIEDAD','OTRO CENTRO'],[],fila('KILOMET.EXENT',100,50),fila('DIETAS MANUT',30,20),fila('INDEMNIZAC',10,5),fila('T.DEVENGADO',1000,500),fila('DTO. S.S.',100,50),fila('I.R.P.F.',150,75),fila('LIQUIDO',750,375),fila('TOTAL S.S.',300,150)];
 const e={nombre:'EMPRESA TEST, S.L.',cfg:{tipo:'pyme',ejercicio:'2026',ctas:[]}};guardaMesNom(e,parseNomina2(mk()));const h=vNominas(e),a=vNomAnual(e);
 return[h.includes('TOTAL DEVENGADO'),h.includes('860,00'),h.includes('425,00'),h.includes('1.285,00'),a.includes('1.285,00')]})(),[true,true,true,true,true]);
 prueba('libro SII tal cual: solo columnas con datos, una línea por factura y celdas editables',(()=>{const tx='Nº Serie Factura;Ejercicio;Periodo;NIF;Vacia;Importe\\nA1;2026;1;B111;;100,50\\nA2;2026;1;B222;;20\\n';const e={nombre:'T',libro:[],sii:{E:[],R:[]}};unirSII(e,'E',rawSII(tx));unirSII(e,'E',rawSII(tx));const a=[ui.siiF,ui.siiT];ui.siiF='libro';ui.siiT='E';const h=vSII(e);ui.siiF=a[0];ui.siiT=a[1];
 return[h.includes('NIF'),!h.includes('Vacia'),(h.match(/contenteditable="true"/g)||[]).length,e.siiL.E.r.length,h.includes('100,50'),h.includes('Libro SII')]})(),[true,true,10,2,true,true]);
 prueba('empresas: pestaña Ejecutar tareas con las tarjetas de ContaGestión',(()=>{const e1={id:'a',nombre:'HEROGRA',cfg:{nif:'A18341404'}},e2={id:'b',nombre:'OTRA',cfg:{nif:'B11111111'}},h1=vTareas(e1),h2=vTareas(e2);
 return[MODS.Empresas.t,['Libros de IVA','Cuentas contables','Sumas y saldos','Transacciones pendientes de liquidar','SII · libros registro','Intrastat'].map(x=>h1.includes(x)),h2.includes('Intrastat'),h2.includes('data-tzl="libros"'),vTareas(null).includes('Primero crea')]})(),[['Lista','Ejecutar tareas','Configurar','Datos censales','Códigos D365','Copia de seguridad','Usuarios'],[true,true,true,true,true,true],false,true,true]);
 prueba('empresas: pestaña Configurar para elegir local o web',(()=>{const h=vModo();return[h.includes('En local'),h.includes('En la página web'),h.includes('data-tzm="local"'),h.includes('data-tzm="web"'),tzModo()]})(),[true,true,true,true,'archivo']);
 prueba('cuentas 472 nuevas por defecto',defCtas().filter(a=>/^472/.test(a.n)).map(a=>a.contra),['ivaSN','ivaSI','ivaSD']);}

// --- importe del modelo: libro, tecleado, presentados y casillas
prueba('111 desde el libro',modelAmount(e,'m111',T),{presentado:null,libro:120,oficial:120});
e.modImp={m111:{[T]:100},m202:{[T]:55}};
prueba('111 tecleado manda sobre el libro',modelAmount(e,'m111',T).oficial,100);
e.pres={'111':{[T]:{retN:70,retP:30,base:5}},'115':{[T]:{ret:7}},'303':{[T]:{liq:500}},'592':{[T]:{res:11}},'202':{'2026-1P':{res:300},'2026-2P':{res:50},'2026-3P':{res:70}},'200':{'2025-A':{res:900}}};
prueba('111 presentados = nóminas + profesionales',modelAmount(e,'m111',T).presentado,100);
prueba('115 presentados',modelAmount(e,'m115',T).presentado,7);
prueba('303 liquidación',modelAmount(e,'m303',T).presentado,500);
prueba('592 resultado',modelAmount(e,'m592',T).presentado,11);
prueba('202 abril → 2.º trimestre',modelAmount(e,'m202','2026-T2').oficial,300);
prueba('202 octubre y diciembre → 4.º trimestre',modelAmount(e,'m202','2026-T4').oficial,120);
prueba('200 del año anterior en el 3.er trimestre',modelAmount(e,'m200','2026-T3').oficial,900);
prueba('200 fuera de julio no aplica',modelAmount(e,'m200','2026-T1').presentado,null);
e.cas={m111:{[T]:{t_r:90,ded:10}}};
prueba('casillas mandan sobre presentados',modelAmount(e,'m111',T).presentado,80);
e.cas={};e.pres={};e.modImp={};

// --- cuentas y resumen
const A=e.cfg.ctas[0],C=cuenta(e,A);
prueba('cuenta acreedora',C.ac,true);
prueba('saldo de la cuenta en el periodo',C.saldo(C.delPeriodo(T)),120);
prueba('enPeriodo',enPeriodo({fecha:'20/01/2026'},T),true);
prueba('enPeriodo fuera',enPeriodo({fecha:'20/05/2026'},T),false);
ui.per=T;prueba('conciliación contra el 111',ctaCalc(e,A).of,120);ui.per='';

// --- guardar celdas
const O={};guardarCelda(O,['pres','111','2026-T1','retN'],5);prueba('guardarCelda crea la ruta',O,{pres:{'111':{'2026-T1':{retN:5}}}});
guardarCelda(O,['pres','111','2026-T1','retN'],null);prueba('guardarCelda limpia los grupos vacíos',O,{});
guardarCelda(O,['a','b'],null);prueba('borrar lo que no existe no falla',O,{});

// --- libros de IVA y nombres de archivo
prueba('libro por nombre: soportado',kindLibro('D365_HIS_Soportado_2026-11.xlsx','R'),'S');
prueba('libro por nombre: repercutido',kindLibro('REPERCUTIDO_45.xlsx','S'),'R');
prueba('libro por defecto',kindLibro('otro.xlsx','S'),'S');
const cab=['Código de impuestos','Tipo de libro','Origen','Importe de impuestos','Fecha','Fecha de la factura','Documento','Nombre','Asiento','NIF'];
const filas=[cab,['R.NC.NR','Repercutido',1000,210,'15/03/2026','15/03/2026','F1','Cliente','A1','X'],['R.UE.NR','Repercutido',500,-105,'16/03/2026','16/03/2026','F2','Prov','A2','Y']];
const L=importD365(filas,'R');
prueba('D365: dos líneas',L.length,2);
prueba('D365: autorrepercutido lleva el signo de la base',L[1].cuota,'105');
prueba('D365: libro repercutido',L[0].libro,'R');

// --- empresa por nombre de fichero
db.emp.push({id:'e2',nombre:'Marina Norte S.A.',libro:[],mayor:[],cfg:{tipo:'pyme',nif:'A12345678',sigla:'MNO',ctas:[]}},{id:'e3',nombre:'Otra Cosa S.L.',libro:[],mayor:[],cfg:{tipo:'pyme',nif:'B87654321',sigla:'OTR',ctas:[]}});
prueba('empresa por NIF',empDe('D365_Repercutido_A12345678_2026-11.xlsx')?.id,'e2');
prueba('empresa por sigla',empDe('Soportado_OTR_noviembre.xlsx')?.id,'e3');
prueba('la sigla no casa dentro de otra palabra',empDe('Soportado_MNORTE.xlsx'),null);
prueba('empresa por nombre',empDe('Libro marina norte sa.xlsx')?.id,'e2');
prueba('sin pistas: ninguna',empDe('Repercutido.xlsx'),null);
prueba('dos empresas a la vez: ninguna',empDe('MNO_OTR.xlsx'),null);
ui.mod='Libros IVA';ui.tab=0;prueba('pestaña Libros IVA',dTab(),0);ui.mod='Datos';ui.tab=0;prueba('Datos: primera pestaña es el mayor',dTab(),1);ui.mod='Conciliación';
db.emp=db.emp.filter(x=>x.id==='e1');
// --- país de la línea (listado AEAT)
const L0=[{nif:'PT502368683',codigo:'R.UE',tercero:'X LDA'},{nif:'502368683',codigo:'R.UE',tercero:'X LDA'},{nif:'PRT502368683',codigo:'R.UE',tercero:'X'},{nif:'123456789',codigo:'R.UE',tercero:'ALGO SA'},{nif:'B12345678',codigo:'R.NC.NR',tercero:'Y SL'},{nif:'123456789',codigo:'R.UE',tercero:'Z GMBH'},{nif:'ELxxx',codigo:'R.UE',tercero:'G'},{nif:'55555555',codigo:'R.UE',tercero:'Q',pais:'FR'}];
prueba('país por prefijo de 2 letras',paisV(L0[0],L0),'PT - PORTUGAL');
prueba('país por prefijo de 3 letras (ISO3)',paisC(L0[2],L0),'PT');
prueba('UE sin prefijo: forma jurídica LDA',paisC(L0[1],L0),'PT');
prueba('UE sin prefijo: 9 cifras',paisC(L0[3],L0),'PT');
prueba('NIF español',paisC(L0[4],L0),'ES');
prueba('UE sin prefijo: GMBH',paisC(L0[5],L0),'DE');
prueba('EL es Grecia',paisC(L0[6],L0),'GR');
prueba('el país escrito a mano manda',paisC(L0[7],L0),'FR');
prueba('exportación con NIF español: España - Canarias (ESX)',paisV({nif:'B12345678',codigo:'R.EX'},[]),'ESX - ESPAÑA - CANARIAS');prueba('ESX escrito a mano',paisDeSiglas('ESX').c,'ESX');prueba('303 desde libros: 21 % y deducible',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'R',codigo:'R.NC.NR',base:'1000',cuota:'210'},{fecha:'20/01/2026',libro:'S',codigo:'S.NC.NR',base:'500',cuota:'105'}]};const o=deLibros(e,'m303',T);return[o.c07,o.c09,o.c28,o.c29].join()})(),'1000,210,500,105');prueba('303: R.UE.S (servicios UE) a la casilla 59 con los bienes',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'R',codigo:'R.UE',base:'100',cuota:'0'},{fecha:'20/01/2026',libro:'R',codigo:'R.UE.S',base:'50',cuota:'0'}]};const o=deLibros(e,'m303',T);return[o.c59,o.c120].join()})(),'150,');prueba('123: I.DV.E es dividendo exento, suma la base',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'S',codigo:'I.DV',base:'1000',cuota:'-190',nif:'A1'},{fecha:'20/01/2026',libro:'S',codigo:'I.DV.E',base:'500',cuota:'0',nif:'B2'},{fecha:'20/01/2026',libro:'S',codigo:'I.INT',base:'200',cuota:'-38',nif:'C3'}]};const o=deLibros(e,'m123',T);return[o.d_n,o.d_i,o.d_r,o.r_i,o.r_r].join()})(),'2,1500,190,200,38');prueba('303: servicios prestados fuera de la UE (N.S.R.L.) a la 120',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'R',codigo:'R.EX',base:'300',cuota:'0',nif:'US123456',pais:'US',exenc:'N.S.R.L.'},{fecha:'20/01/2026',libro:'R',codigo:'R.EX',base:'70',cuota:'0',nif:'US999',pais:'US'}]};const o=deLibros(e,'m303',T);return[o.c60,o.c120].join()})(),'70,300');prueba('R.EX.S: exención N.S.R.L., casilla 120 y clasificación',(()=>{const r={fecha:'20/01/2026',libro:'R',codigo:'R.EX.S',base:'400',cuota:'0',nif:'B1'};const o=deLibros({libro:[r]},'m303',T);return[exenV(r),o.c120,o.c60,CLASIF.find(([re])=>re.test(r.codigo))[1]].join()})(),'N.S.R.L.,400,,Prestación de servicios fuera de la UE');prueba('303: 110 desde Presentados; 78 y 87 calculadas',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'R',codigo:'R.NC.NR',base:'1000',cuota:'210'},{fecha:'20/01/2026',libro:'S',codigo:'S.NC.NR',base:'400',cuota:'84'}],pres:{'303':{[T]:{comp:500}}}};const o=deLibros(e,'m303',T),c=cas303(o);return[o.c110,o.c78,c['87'],c['69']].join()})(),'500,126,374,0');prueba('303: 110 mayor que el resultado, solo se aplica el resultado',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'R',codigo:'R.NC.NR',base:'1000',cuota:'210'}],pres:{'303':{[T]:{comp:500}}}};const o=deLibros(e,'m303',T);return[o.c78,cas303(o)['87']].join()})(),'210,290');prueba('303: sin 110 presentada no se inventa la 78',(()=>{const o=deLibros({libro:[{fecha:'20/01/2026',libro:'R',codigo:'R.NC.NR',base:'1000',cuota:'210'}]},'m303',T);return[o.c110,o.c78].join()})(),',');prueba('303: 110 de marzo = 87 de febrero + 71 de febrero si salió a compensar',(()=>{const tp=db.emp[0].cfg.tipo;db.emp[0].cfg.tipo='gran';try{return(()=>{const f=(d,l,c,b,q)=>({fecha:d,libro:l,codigo:c,base:String(b),cuota:String(q)}),pf=perK(mes('10/02/2026')),pm=perK(mes('10/03/2026'));
 const e={libro:[f('10/02/2026','R','R.NC.NR',1000,210),f('10/02/2026','S','S.NC.NR',3000,630),f('10/03/2026','R','R.NC.NR',2000,420)],pres:{'303':{[pf]:{c87:50}}}};
 const feb=cas303({...deLibros(e,'m303',pf)}),mar=deLibros(e,'m303',pm);return[feb['71'],mar.c110,mar.c78,cas303(mar)['87']].join()})()}finally{db.emp[0].cfg.tipo=tp}})(),'-420,470,420,50');prueba('303: 71 de febrero positiva, la 110 es solo la 87',(()=>{const tp=db.emp[0].cfg.tipo;db.emp[0].cfg.tipo='gran';try{return(()=>{const f=(d,l,c,b,q)=>({fecha:d,libro:l,codigo:c,base:String(b),cuota:String(q)}),pf=perK(mes('10/02/2026')),pm=perK(mes('10/03/2026'));
 const e={libro:[f('10/02/2026','R','R.NC.NR',3000,630),f('10/03/2026','R','R.NC.NR',1000,210)],pres:{'303':{[pf]:{c87:80}}}};const mar=deLibros(e,'m303',pm);return[mar.c110,mar.c78].join()})()}finally{db.emp[0].cfg.tipo=tp}})(),'80,80');prueba('303: casilla 77 = cuota de DUA, DUARED, DUALCNR y DUALCRED del periodo',(()=>{const f=(c,q)=>({fecha:'20/01/2026',libro:'S',codigo:c,base:'1000',cuota:String(q)});const o=deLibros({libro:[f('DUA',210),f('DUARED',100),f('DUALCNR',50),f('DUALCRED',10),f('S.NC.NR',84)]},'m303',T);return[o.c77,o.c33,o.c29,cas303(o)['69']].join()})(),'370,370,84,-84');prueba('filtros en cadena puros',(()=>{const FC=[['a','A',r=>r.a],['b','B',r=>r.b]],base=[{a:'x',b:'1'},{a:'x',b:''},{a:'y',b:'2'}],F={a:'x'};const o1=filtroOpciones(FC,F,base,'b',new Set()),o2=filtroOpciones(FC,{},base,'a',new Set());const F2={a:'y',b:'1'};filtroLimpiar(FC,F2,base,new Set());return[o1.join('|'),o2.join('|'),JSON.stringify(F2),filtroPasa(FC,{a:'x'},base[2],null)].join(' ; ')})(),'\u2205|1 ; x|y ; {"b":"1"} ; false');prueba('115 desde libros',(()=>{const e={libro:[{fecha:'20/01/2026',libro:'S',codigo:'I.ALQ',base:'1000',cuota:'-190',nif:'A1'}]};const o=deLibros(e,'m115',T);return[o.r_i,o.r_r,o.r_n].join()})(),'1000,190,1');
prueba('tareas repetidas del mismo mes: no se duplican libros ni mayor, y se añade lo que falta',(()=>{const e=db.emp[0],l0=e.libro,m0=e.mayor,sel=db.sel;e.libro=[];e.mayor=[];db.sel=e.id;try{const L=[{fecha:'15/01/2026',libro:'R',codigo:'R.NC.NR',base:'100',cuota:'21',factura:'F1',tercero:'A',asiento:'A1',src:'R'}],M=[{fecha:'15/01/2026',cuenta:'4751',debe:0,haber:50,asiento:'M1',concepto:'x'}];const a=sumarSinDuplicar('libro',L),b=sumarSinDuplicar('libro',L.concat([{...L[0],asiento:'A2',factura:'F2'}])),c=sumarSinDuplicar('mayor',M),d=sumarSinDuplicar('mayor',M);return[a.nuevas,b.nuevas,b.yaEstaban,e.libro.length,c.nuevas,d.nuevas,e.mayor.length].join()}finally{e.libro=l0;e.mayor=m0;db.sel=sel}})(),'1,1,1,2,1,0,1');
prueba('estado de conciliación: un solo juez para todas las pantallas',(()=>{const tol=db.aj.tol;db.aj.tol=0.01;try{return[estadoConc(null,false)[1],estadoConc(0.005,false)[1],estadoConc(-3,false)[1],estadoConc(5,true)[1],badgeConc(-3,false).includes('bd r'),fuera(null),fuera(0.02),fuera(1),fuera(-1.01)].join()}finally{db.aj.tol=tol}})(),'Pendiente,Cuadra,Diferencia,No concilia,true,false,false,false,true');
prueba('PDF: modelo y periodo del nombre y del texto',[pdfDetectar('Justificante.pdf','MODELO 303 Ejercicio 2026 Periodo 1T',2026),pdfDetectar('111_2026-03.pdf','',2026),pdfDetectar('presentado 200 2025.pdf','',2026),pdfDetectar('foto.pdf','',2026)].map(x=>x.modelo+'|'+x.per).join(),'303|2026-T1,111|2026-03,200|2025,|'),prueba('PDF: Intrastat por el nombre',[pdfDetectar('EXPORTACIONES UE HEROGRA FERTILIZANTES ABRIL 2026.pdf','',2026),pdfDetectar('Expediciones intrastat marzo 2026.pdf','',2026)].map(x=>x.modelo+'|'+x.per).join(),'INT|2026-04,INT|2026-03');
prueba('PDF: texto de las operaciones Tj y TJ',pdfTextoDe('BT (Hola) Tj [(Mod)-20(elo) -300 (303)] TJ ET'),'Hola Modelo 303');
prueba('PDF: tamaño legible',[pdfMB(500),pdfMB(5*1048576)].join(),'1 KB,5,0 MB');
prueba('barra de progreso: sin cargas en curso al empezar',Progreso.activas(),0);
const pg303=(v)=>[[],[...Object.entries(v).map(([c,m],k)=>[{t:'Casilla texto',x:30,y:700-k*20,w:50,h:9},{t:c,x:450,y:700-k*20,w:15,h:9},{t:m,x:500,y:700-k*20,w:40,h:9}]).flat()]];
prueba('PDF 303: casillas con su etiqueta y comprobacion del 71',(()=>{const r=pdfImportes('303',pg303({46:'377.629,45',66:'377.629,45',77:'33.494,82',71:'411.124,27'}));return JSON.stringify(r.imp)+'|'+r.aviso})(),'{"res":377629.45,"adu":33494.82,"liq":411124.27}|');
prueba('PDF 303: avisa si el 71 no cuadra',pdfImportes('303',pg303({46:'100,00',66:'100,00',71:'90,00'})).aviso.length>0,true);
prueba('PDF 111: casillas por etiquetas',(()=>{const it=[];[[264,[581,557,522,498]],[347,[581,557,522,498]],[461,[581,557,522,498]]].forEach(([x,ys],c)=>ys.forEach((y,r)=>it.push({x,y,t:String(r*3+c+1).padStart(2,'0')})));it.push({x:321,y:580,t:'23'},{x:405,y:579,t:'98.648,18'},{x:521,y:579,t:'23.939,72'},{x:327,y:520,t:'2'},{x:419,y:520,t:'550,39'},{x:539,y:520,t:'82,56'});return JSON.stringify(pdfImportes('111',[[],it]).imp)})(),'{"base":98648.18,"retN":23939.72,"baseP":550.39,"retP":82.56}');
prueba('PDF: periodo por la cabecera',[pdfPeriodoDe([[{x:452,y:710,t:'2026'},{x:534,y:710,t:'04'}]]),pdfPeriodoDe([[{x:452,y:710,t:'2026'},{x:534,y:710,t:'1T'}]])].join(),'2026-04,2026-T1');
prueba('PDF: no pisa lo escrito a mano',(()=>{const e={pres:{'303':{'2026-04':{res:5}}}};const d={modelo:'303',per:'2026-04',imp:{res:9,liq:7}};const n1=pdfAplicar(e,d,false);return n1+','+e.pres['303']['2026-04'].res+','+e.pres['303']['2026-04'].liq})(),'1,5,7');
prueba('listado AEAT cargado',Object.keys(NOMBRE_PAIS).length>200,true);
// --- almacén (sin IndexedDB usa localStorage)
prueba('almacén de pruebas es síncrono',Almacen.asincrono,false);
// --- conciliaciones contables (472/477 y cruce del grupo)
{const lb=[{fecha:'10/04/2026',codigo:'S.NC.RD',base:1000,cuota:210,factura:'P1',asiento:'10001'},{fecha:'11/04/2026',codigo:'S.NC.RD',base:500,cuota:105,factura:'P2',asiento:'10002'},{fecha:'12/04/2026',codigo:'S.NC.RD',base:200,cuota:42,factura:'P3',asiento:'10003'},{fecha:'12/04/2026',codigo:'I.ALQ',base:100,cuota:-19,factura:'P4',asiento:'10004'}];
const my=[{fecha:'10/04/2026',cuenta:'472000000',debe:210,haber:0,asiento:'MAX-10001'},{fecha:'11/04/2026',cuenta:'472000000',debe:100,haber:0,asiento:'10002'},{fecha:'13/04/2026',cuenta:'472000000',debe:50,haber:0,asiento:'10009'}];
const X=ccConciliar('4720',my,lb,2026,'');
prueba('472: cuadra por número final del asiento',X.est.ok.n,1);
prueba('472: cuota distinta',X.est.dif.dif,-5);
prueba('472: en libro y no en cuenta (retenciones fuera)',[X.est.libro.n,X.est.libro.cuota],[1,42]);
prueba('472: en cuenta y no en libro',X.est.cta.imp,50);
const em=[{fecha:'06/04/2026',codigo:'R.NC.RD',base:2000,cuota:420,factura:'E-001',nif:'B22222222'},{fecha:'07/04/2026',codigo:'R.NC.RD',base:1000,cuota:210,factura:'E2',nif:'B22222222'}];
const re=[{fecha:'06/04/2026',codigo:'S.NC.RD',base:2000,cuota:420,factura:'E001',nif:'A11111111'},{fecha:'08/04/2026',codigo:'S.NC.RD',base:900,cuota:189,factura:'E2',nif:'A11111111'}];
const cr=gCruzarPar(em,re,'A11111111','B22222222',2026);
prueba('cruce grupo: parejas por número sin ceros ni símbolos',[cr.length,!!cr[0].r,!!cr[1].r],[2,true,true]);
prueba('cruce grupo: importe distinto detectado',gPar({id:'a',cfg:{nif:'A11111111'}},{id:'b',cfg:{nif:'B22222222'}},em,re,2026).map(f=>f.est[1]),['Cuadra','Importe distinto']);
{const D={rows:[['10/04/2026','Distribuciones','FRA','18','11','3','31052090',100,1000,1000,'FR12345678901','A','FERT','F1'],['20/04/2026','Distribuciones','FRA','','11','3','','0',100,100,'XX1','B','SERVICIOS','F9']],serv:[],cfg:{...IT_CFG0},exp:{}};const O=itCalc(D,[{codigo:'R.UE',nif:'FR12345678901',factura:'F1',base:1000,fecha:'10/04/2026'}],[]);
prueba('intrastat: servicio excluido y linea incluida',[O[0].incluir,O[1].incluir,O[1].servicio],[1,0,'Sí']);
prueba('intrastat: linea del fichero AEAT',itLinea(O[0],D.cfg),'FR;18;DDP;11;3;;31052090;FR;1;100,000;;1000,00;1000,00;FR12345678901;');
prueba('intrastat: no repite lineas ya cargadas',itSinRepetir(D.rows,D.rows).length,0);}
{const d={cfg:{...A22_CFG0},compras:[{fa:'C1',fecha:'2026-01-10',prov:'PLASTICOS VANGUARDIA SA',prod:'ENVASE DVZ498',q:1000,lote:'L1',imp:0}],ventas:[{k:'a',fa:'V1',fecha:'2026-01-20',cli:'12 - FR',prod:'x',q:600,kg:0,pais:'Francia',imp:0},{k:'b',fa:'V2',fecha:'2026-02-01',cli:'13 - ES',prod:'x',q:300,kg:0,pais:'España',imp:0}]};const R=a22Calc(d);
prueba('A22: solo ventas fuera de España, kg e importe',[R.ventas.length,R.ventas[0].kg,R.ventas[0].imp,R.compras[0].nif],[1,62.4,28.08,'A28118230']);}
{const X=efCtx([{digitos:'572',ap:0,debe:5000,haber:4000,cierre:1000},{digitos:'100',ap:0,debe:0,haber:1000,cierre:-1000},{digitos:'700',ap:0,debe:0,haber:5000,cierre:-5000},{digitos:'600',ap:0,debe:3000,haber:0,cierre:3000},{digitos:'430',ap:0,debe:2000,haber:0,cierre:2000}]);
 prueba('estados: activo, pasivo y ventas',[X.val('D',107),X.val('D',110)+X.val('D',135)+X.val('D',150),X.val('I',15)],[3000,3000,5000]);
 const H=efLeerHoja([['MainAccount','Nombre','Saldo de apertura','Débito','Crédito','Ajustes','Transacciones de cierre','Saldo de cierre'],['572000','Bancos',100,50,20,0,0,130],['129000','Resultado',0,0,0,0,0,0]]);
 prueba('sumas y saldos: lee el Excel de Dynamics',[H.length,H[0].digitos,H[0].ap,H[0].debe,H[0].haber,H[0].cierre],[2,'572000',100,50,20,130]);
 const Y={id:'y',nombre:'P',cfg:{tipo:'gran'},libro:[],mayor:[{fecha:'05/03/2026',cuenta:'572.00',debe:100,haber:0},{fecha:'06/03/2026',cuenta:'700.00',debe:0,haber:100}],ss:{}};const M=efLineas(Y,2026);
 prueba('estados: sin Excel usa el mayor',[M.origen,M.l.length,M.l[0].cierre],['mayor',2,100]);}
{const L=(f,l,c,b,fa,n,t)=>({fecha:f,libro:l,orig:l,codigo:c,base:b,cuota:0,factura:fa,tercero:t,nif:n});
 const X={id:'x',nombre:'Prueba',cfg:{tipo:'gran',nif:'A1',ctas:[]},libro:[L('15/03/2026','R','R.UE',1000,'F1','FR1','Cli'),L('16/03/2026','S','S.UE.NR',2000,'C1','IT1','Prov'),L('17/03/2026','R','R.UE.S',500,'F2','DE1','Cli2')],mayor:[],nom:{},pres:{'200':{'2024-A':{cuota:50000}}}};
 const c=calc349(X,'');prueba('349: total y claves',[c.total,c.porClave.map(x=>x.importe),c.operadores],[3500,[1000,500,2000,0],3]);
 X.ff={'202':{'2026-1P':{'04':'100000'},'dat-2026':{incn:'10-20'}}};const r=calc202(X,2026,'1P');prueba('202 40.3 grande: 24 % y mínimo 23 %',[r.C['18'],r.C['33'],r.C['34']],[24000,23000,24000]);
 X.cfg.tipo='pyme';X.ff={'202':{}};const q=calc202(X,2026,'1P');prueba('202 40.2: 18 % de la cuota del 200 de dos años antes',[q.C['01'],q.C['34']],[50000,9000]);
 X.ff={'583':{'2026':{inst:[{q:['1000000','','','']}]}}};const m=calc583(X,2026);prueba('583 1T: 90 % x 7 %',[m.inst[0].calc['1T'].base,m.inst[0].calc['1T'].cuota],[900000,63000]);
 X.ff={'592':{mov:{fab:[],aic:[{concepto:'1 Adq',fecha:'10/03/2026',kg:1000,kgnr:800,regimen:'a'},{concepto:'3 Dev',fecha:'15/03/2026',kg:100,kgnr:100,regimen:'a'}]}}};const s=calc592(X,2026,'2026-T1');prueba('592: base, cuota, deducción',[s.baseAc,s.cuotaAc,s.ded,s.res],[800,360,45,315]);}
 {const X={nombre:'L',cfg:{tipo:'gran',ctas:[{n:'4760.01'}]},libro:[],mayor:[{fecha:'15/04/2026',cuenta:'4760.01',debe:1000,haber:0,asiento:'PS0001'},{fecha:'20/03/2026',cuenta:'4760.01',debe:30,haber:0,asiento:'IT0001'},{fecha:'31/03/2026',cuenta:'4760.01',debe:0,haber:970,asiento:'N0003'}],nom:{'2026-03':{ss:1000}},ssConc:{'2026':{'03':{bonif:'20'}}}};const D=labDatos(X,2026),m3=D.filas[2];prueba('laboral marzo: pago abril, IT y bonificacion',[m3.p,m3.ss,m3.dsn,m3.it,m3.cur,m3.dif,m3.ok],[1000,1000,0,-30,-20,50,false]);X.mayor[0].debe=950;X.ssConc={'2026':{'03':{bonif:'20'}}};const m4=labDatos(X,2026).filas[2];prueba('laboral marzo cuadra',[m4.dif,m4.ok],[0,true]);}
 {const X={ssConc:{'2026':{'03':{bonif:'5'}}}};Celdas.guardar(X,['ssConc','2026','03','bonif'],null);prueba('celdas: quitar y limpiar contenedores',Object.keys(X).length,0);Celdas.poner(X,['ff','583','x','inst','0','reg'],'R1');prueba('celdas: crea lista por indice',[Array.isArray(X.ff['583'].x.inst),X.ff['583'].x.inst[0].reg],[true,'R1']);prueba('celdas: importe',[Celdas.importe('1.234,56'),Celdas.importe('21 %'),Celdas.importe('1234.5')],[1234.56,21,1234.5]);
  ui.tablaTodo={};const L=Array.from({length:700},(_,i)=>i),T=Tabla.tope('t',L);prueba('tabla: tope de 300 filas',[T.filas.length,/Mostrar todas/.test(T.nota)],[300,true]);ui.tablaTodo={t:true};prueba('tabla: mostrar todas',Tabla.tope('t',L).filas.length,700);prueba('tabla: lista corta sin aviso',Tabla.tope('c',[1,2]).nota,'');ui.tablaTodo={};
  {const costes=[['Código','Denominación','Coste'],['0123 / 4','Excel avanzado',1250.5],['0123 / 9','Sin grupo',300]],grupos=[['Id Grupo','AAFF','Grupo','Denominación','Fecha inicio','Fecha fin'],[77,'0123','4','Excel avanzado',46052,46071]];
   const R=fuLeer([costes,grupos]);prueba('fundae: lee costes y grupos',[Object.keys(R.costes).join(','),R.costes['0123/4'].coste,R.grupos['0123/4'].fin],['0123/4,0123/9',1250.5,'18/02/2026']);
   const e={fundae:R,nom:{'2026-02':{ss:1000}},mayor:[],cfg:{ctas:[]},ssConc:{}};const F=labFundae(e,2026);prueba('fundae: une por AAFF/grupo y mes de fin',[Object.keys(F.M).join(','),F.M['2026-02'][0].coste,F.sin.length],['2026-02',1250.5,1]);
   const D=labDatos(e,2026),feb=D.filas[1];prueba('fundae: pasa a la tabla (bonificacion en negativo)',[feb.fb,feb.cur],[1250.5,-1250.5]);
   e.ssConc={'2026':{'02':{bonif:'100'}}};prueba('fundae: lo escrito a mano manda',labDatos(e,2026).filas[1].cur,-100);}
  {const v={nombre:'V',libro:[],mayor:[],nom:{},cfg:{tipo:'pyme',ctas:[],pres:{'111':'obl'}}};prueba('inicio: sin datos no hay pendientes salvo obligatorios',[iniModelos(v,'2026-T1').join(),iniModelos({...v,cfg:{...v.cfg,pres:{}}},'2026-T1').join(),presPend({...v,libro:[{fecha:'2026-09-10',libro:'S',codigo:'X',base:1,cuota:1}],cfg:{tipo:'pyme',ctas:[],pres:{}}},'303','2026-T1')],['111','','']);}
  {const it=(t,x,y)=>({t,x,y,w:30,h:10}),pg=[it('01',255,551),it('02',359,551),it('03',462,551),it('7',346,549),it('04',255,534),it('2.500.000,00',299,532),it('05',359,534),it('06',462,534),it('2.500.000,00',506,532),it('07',255,516),it('188.813,81',307,514),it('08',359,516),it('09',462,516),it('188.813,81',513,514),it('10',359,483),it('11',462,483),it('12',462,440),it('188.813,81',513,438)];
   prueba('pdf 123: lee tambien 04 y 07 (columna de solo dos casillas)',(()=>{const c=pdfCasillas([pg]);return[c[4],c[6],c[7],c[9]]})(),[2500000,2500000,188813.81,188813.81]);
   const mk=a=>a.map((x,i)=>({t:x,x:40,y:800-i*12,w:300,h:10})),P=[mk(['Flujo: E- Exportación a UE Tipo Declaración: N.','2. Periodo: 04 2026 3. Número','0001| 0002|','7. Num. Partida: 0001','16. Masa Neta: 25.200,000','18. *Importe Factura: 10080,00']),mk(['18. *Importe Factura: 10080,00','7. Num. Partida: 0002','16. Masa Neta: 1.000,500','18. *Importe Factura: 500,50'])];
   const r=pdfImportes('INT',P);prueba('pdf intrastat: suma partidas sin repetir las del pie de pagina',[r.imp.exp,r.imp.kgE,r.imp._per,r.aviso],[10580.5,26200.5,'2026-04','']);
   prueba('pdf 200: sin hoja resumen no se inventa nada',pdfImportes('200',P),null);
   const m=(t,x,y)=>({t,x,y,w:30,h:10}),H=[[m('130.424,65',235,628),m('32.606,16',240,615),m('24.454,62',468,602),m('24.454,62',468,591),m('24.454,62',224,189),m('0,00',494,116)]],r2=pdfImportes('200',H);
   prueba('pdf 200: cuota integra (00562) y resultado a ingresar (00621)',[r2.imp.cuota,r2.imp.res,r2.aviso],[32606.16,24454.62,'']);
   const D=pdfImportes('200',[[m('-34.058,56',237,628),m('-1.087,99',470,602),m('-1.087,99',470,591),m('1.087,99',490,513),m('0,00',494,116)]]),C0=pdfImportes('200',[[m('0,00',491,591),m('0,00',494,116)]]);
   prueba('pdf 200: devolucion en negativo y sin cuota',[D.imp.cuota,D.imp.res,D.aviso,C0.imp.cuota,C0.imp.res],[0,-1087.99,'',0,0]);}
  prueba('fmt y mes con cache',[fmt(1234567.5),fmt(-0.001),mes('15/03/2026'),mes('15/03/2026'),mes('2026-04-02')],['1.234.567,50','0,00','2026-03','2026-03','2026-04']);}
}
prueba('asientos laborales: cada línea propuesta sale de la tabla LAB_CUENTAS',(()=>{const f={dif:-100,p:10,dsn:500,cur:30,curF:20,curC:10,ex:20,it:10};return labAsientosMes(f,'476.1').map(x=>x.c)})(),['476.1',LAB_CUENTAS.bonif.c,LAB_CUENTAS.contr.c,LAB_CUENTAS.exon.c,LAB_CUENTAS.it.c,LAB_CUENTAS.ajuste.c]);
prueba('asientos laborales: la nota se arma con la misma tabla',labNotaCuentas(),'Los cursos FUNDAE van a la 740.1; las bonificaciones de contratos y los exonerados van a la 642.1; la IT y el ajuste residual (Dif. RLC − SS) van a la 640.1.');
prueba('códigos de impuesto: toda clase solo lista códigos que existen en CODES',Object.keys(CLASES_COD).flatMap(k=>CLASES_COD[k].filter(c=>!CodigoImp.existe(c)).map(c=>k+':'+c)),[]);
prueba('códigos de impuesto: ninguna clase repite un código',Object.keys(CLASES_COD).filter(k=>new Set(CLASES_COD[k]).size!==CLASES_COD[k].length),[]);
prueba('códigos de impuesto: todo autorrepercutido o servicio intracomunitario de repercutidos tiene signo de autorrepercutido',Object.keys(CODES).filter(c=>CODES[c].l==='R'&&(CODES[c].g==='Autorrepercutido'||CODES[c].g==='Servicios intracomunitarios'&&CODES[c].t>0)&&!CodigoImp.es('autorrepR',c)),[]);
prueba('códigos de impuesto: toda adquisición intracomunitaria está en el 349 (bienes A o servicios I)',Object.keys(CODES).filter(c=>CODES[c].g==='Adquisiciones intracomunitarias'&&!CodigoImp.es('aib',c)&&!CodigoImp.es('srvAdqUE',c)),[]);
prueba('códigos de impuesto: S.UE.NR.S y S.UE.RD.S cuentan en el 303 (36/37), en el 349 I y en la 472.2',['S.UE.NR.S','S.UE.RD.S'].map(c=>casillas303({codigo:c,libro:'S',base:100,cuota:21},[]).map(x=>x[0]).join('+')+'|'+CodigoImp.es('srvAdqUE',c)+'|'+CodigoImp.es('c4722',c)),['c36+c37|true|true','c36+c37|true|true']);
// --- reparto entre libros: solo los códigos de repercutidos (más autorrepercutidos y R.I.*) se quedan en el repercutido; lo demás, soportado
{const rows=[['R.NC.NR','R'],['R.UE.S','R'],['R.NAC.NS','R'],['R.UE.NR','S'],['R.UE.SR.SR','S'],['S.NC.ISP.A','S'],['I.ALQ','S'],['R.I.ALQ','R'],['I.PR.GN','R'],['S.NC.NR','R']];
 const e0={libro:rows.map(([c,t],i)=>({fecha:'05/03/2026',libro:'R',orig:t,src:'R',codigo:c,base:100,cuota:21,factura:'F'+i,asiento:'A'+i}))};ajustarLibros(e0);
 prueba('reparto: código→libro',e0.libro.map(r=>[r.codigo,ladoDe(r)]),[['R.NC.NR','R'],['R.UE.S','R'],['R.NAC.NS','R'],['R.UE.NR','R'],['R.UE.SR.SR','D'],['S.NC.ISP.A','R'],['I.ALQ','S'],['R.I.ALQ','R'],['I.PR.GN','D'],['S.NC.NR','D']]);
 prueba('reparto: libro y mov coherentes',e0.libro.map(r=>[r.libro,r.mov]),e0.libro.map(r=>[ladoDe(r),ladoDe(r)==='S']));
 const e1={libro:[{fecha:'05/03/2026',libro:'S',orig:'S',src:'S',codigo:'S.UE.NR',base:-100,cuota:-21,factura:'F1',asiento:'A1'},{fecha:'05/03/2026',libro:'R',orig:'S',src:'R',codigo:'R.UE.NR',base:100,cuota:21,factura:'F1',asiento:'A1'},
  {fecha:'05/03/2026',libro:'S',orig:'S',src:'S',codigo:'S.ISP.RD',base:50,cuota:5,factura:'F2',asiento:'A2'},{fecha:'05/03/2026',libro:'R',orig:'S',src:'R',codigo:'R.ISP.RD',base:-50,cuota:-5,factura:'F2',asiento:'A2'}]};ajustarLibros(e1);
 prueba('autorrepercutidos: base y cuota con el signo de su homónimo',e1.libro.filter(r=>r.src==='R').map(r=>[r.codigo,r.base,r.cuota]),[['R.UE.NR',-100,-21],['R.ISP.RD',50,5]]);
 const e2={libro:[{fecha:'05/03/2026',libro:'S',orig:'S',origM:1,src:'R',codigo:'I.ALQ',base:1,cuota:1,factura:'F',asiento:'A'}]};ajustarLibros(e2);
 prueba('lo cambiado a mano no se mueve',ladoDe(e2.libro[0]),'S');}
// --- equivalencias: S.UE.NR.S = S.UE.NR.SR y S.UE.RD.S = S.UE.RD.SR en el 303 y el 390
{const mk=c=>({fecha:'05/03/2026',libro:c[0]==='R'?'R':'S',orig:'S',src:'S',codigo:c,base:100,cuota:21,factura:'F',asiento:'A',tercero:'T',nif:'PT500000001'});
 const cas=c=>JSON.stringify(casillas303(mk(c),[]));
 prueba('303: S.UE.NR.S igual que S.UE.NR.SR',cas('S.UE.NR.S'),cas('S.UE.NR.SR'));
 prueba('303: S.UE.RD.S igual que S.UE.RD.SR',cas('S.UE.RD.S'),cas('S.UE.RD.SR'));
 prueba('390: alias de códigos',[EQUIV_COD['S.UE.NR.S'],EQUIV_COD['S.UE.RD.S']],['S.UE.NR.SR','S.UE.RD.SR']);
 const e=E(),L0=e.libro;e.libro=['S.UE.NR.S','S.UE.NR.SR'].map(c=>({...mk(c),fecha:'05/03/2026'}));VER_DATOS++;const D=calc390(e,2026);const m=D.m.find(x=>x.K['S.UE.NR.SR']);e.libro=L0;VER_DATOS++;
{prueba('390: los códigos fuera del catálogo no entran ni en filas ni en totales',(()=>{const D={ps:['2026-03'],n:[1],otros:{rep:new Set(['ZZ.TT']),sop:new Set()},m:[{K:{'R.NC.NR':{base:100,cuota:21}},O:{rep:{base:50,cuota:10},sop:{base:0,cuota:0}},R:null}]};const F=filas390(D);return[F.some(r=>r.cod==='…'),F.find(r=>r.txt==='TOTAL IVA DEVENGADO').g(D.m[0]).cuota]})(),[false,21]);}
{const e=E(),c0=e.cas;e.cas={m303:{'2026-03':{c29:300,c77:50},'2026-04':{c152:400,c77:20}}};VER_DATOS++;prueba('303 a compensar/a pagar = casilla 46 + 77',[m303Neto(e,'2026-03'),m303Neto(e,'2026-04'),m303Neto(e,'2026-09')],[-250,420,null]);e.cas=c0;VER_DATOS++;const p0=e.pres;e.pres={'303':{'2025-09':{res:-65241.44,adu:7850.48,liq:-57390.96}}};prueba('303 presentado: casillas 46 + 77',m303Neto(e,'2025-09'),-57390.96);e.pres=p0;}
{const M=[];for(const y of [2024,2025])for(let m=1;m<=12;m++)M.push({fecha:'15/'+String(m).padStart(2,'0')+'/'+y,cuenta:'470.01',debe:100+m,haber:0,asiento:'A'+y+m,concepto:'x'});const col=(t,mov)=>({nom:t,sig:'',tipo:t,mov:mov||'',nomi:'',form:''});const e={nombre:'P',libro:[],mayor:M,nom:{},cfg:{tipo:E().cfg.tipo,ctas:[]}},a={n:'470.01',nom:'H',contra:'m303',nat:'D',cols:[col('Debe'),col('Debe','ano')]};const r=g=>{a.rper=g;const R=ctaRes(e,a);return R.rows.map(x=>x.p+':'+x.vals.join('/')).join(' ')};prueba('resumen por años',r('ano'),'2024:1278/1278 2025:1278/0');prueba('resumen por trimestres',r('trim').split(' ').slice(0,2).join(' '),'2024-T1:306/306 2024-T2:315/315');a.contra='m202';prueba('202 no cambia de periodo (sigue el de la empresa)',r('ano').split(' ')[0],'2024-T1:306/306');}
prueba('RTIPOS incluye 202 a devolver y a pagar',RTIPOS.includes('Modelo 202 a devolver')&&RTIPOS.includes('Modelo 202 a pagar'),true);
{const mk=(c,q,lb)=>({fecha:'10/03/2025',libro:lb||'S',codigo:c,base:q*5,cuota:q,cuenta:'x'});const e={nombre:'P',mayor:[],nom:{},libro:[mk('S.NC.NR',100),mk('S.UE.NR',10),mk('S.ISP.NR',20),mk('DUA',5)],cfg:{tipo:'gran',ctas:[]}};const col=t=>({nom:t,sig:'',tipo:t,mov:'',nomi:'',form:''});const a={n:'1',nom:'x',contra:'no',nat:'D',cols:['Libro IVA soportado nacional','Libro IVA soportado intracom.','Libro IVA soportado DUAs'].map(col)};const R=ctaRes(e,a);prueba('operaciones de libros IVA soportado',R.rows[0].vals.join('/'),'120/10/5')}
{const m=(c,d,h,a)=>({fecha:'01/03/2025',cuenta:c,debe:d,haber:h,asiento:a,concepto:''});const e={mayor:[m('472000000',0,100,'C1-2'),m('472000000',0,50,'HER-0007'),m('472200000',5,20,'X9'),m('472200001',0,-30,'9'),m('472100001',0,40,'Z'),m('472200000',0,10,''),m('472000000',0,8,'HER-7')]};const n=ajustarMayor(e);prueba('regla haber 472: cuántas',n,5);prueba('regla haber 472: movido al debe con signo cambiado',e.mayor.map(r=>r.debe+'/'+r.haber).join(' '),'-100/0 0/50 -15/0 30/0 0/40 -10/0 -8/0');prueba('regla haber 472: idempotente',ajustarMayor(e),0)}
{const m=(c,d,h,a)=>({fecha:'01/03/2025',cuenta:c,debe:d,haber:h,asiento:a,concepto:''});const e={mayor:[m('472000000',10,0,'021234'),m('472000000',0,10,'021234'),m('472000000',10,0,'031234'),m('472200000',10,0,'021234'),m('472000000',10,0,'HER-0212')]};const n=ajustarMayor(e);prueba('regla 02 en 4720.0',e.mayor.map(r=>r.asiento+':'+r.debe+'/'+r.haber).join(' '),'HER-021234:10/0 HER-021234:-10/0 031234:10/0 021234:10/0 OD-0212:10/0');prueba('regla 02: cuántas',n,3);prueba('regla 02 idempotente',ajustarMayor(e),0)}
{const m=(d,h,a,f)=>({fecha:f||'20/01/2022',cuenta:'472000000',debe:d,haber:h,asiento:a,concepto:''});const lb=(a,c,q,f)=>({fecha:f,libro:'S',codigo:c,base:q*5,cuota:q,asiento:a,factura:'F'+a,tercero:'T'});const e={nombre:'P',nom:{},cfg:{tipo:'gran',ctas:[]},mayor:[m(50,0,'HER-110000001'),m(0,50,'HER-4031',' 31/01/2022'.trim()),m(0,70,'HER-4100','28/02/2022')],libro:[lb('HER-110000001','S.NC.NR',50,'20/01/2022'),lb('HER-110001376','S.NC.ISP',100,'24/01/2022'),lb('HER-110001377','S.ISP.NR',30,'25/01/2022'),lb('HER-110001378','S.ISP.RD',0,'25/01/2022'),lb('HER-110009999','S.NC.ISP',40,'10/03/2022')]};const a={n:'4720.0',nom:'x',contra:'ivaSN',nat:'D',cols:[]};const P=planISP(e,a);prueba('ISP: líneas que faltan',P.falta.map(r=>r.asiento+':'+r.debe).join(' '),'HER-110001376:100 HER-110001377:30 HER-110009999:40');prueba('ISP: liquidación con el asiento del mes',P.liqs.map(r=>r.asiento+':'+r.haber).join(' '),'HER-4031:130');prueba('ISP: mes sin liquidación',P.sinLiq.join(','),'2022-03');aplicarISP(e,a);prueba('ISP: no duplica',planISP(e,a).falta.length,0)}
{const e={nom:{},cfg:{tipo:'gran',ctas:[]},mayor:[{fecha:'29/12/2022',cuenta:'472000000',debe:5,haber:0,asiento:'HER-02000005',concepto:''}],libro:[{fecha:'29/12/2022',libro:'S',codigo:'S.NC.ISP',base:25,cuota:5,asiento:'02000005',factura:'F',tercero:'T'}]};prueba('ISP no duplica un asiento 02… ya existente con HER- delante',planISP(e,{n:'4720.0',contra:'ivaSN'}).falta.length,0)}
 {const m=(c,d,h,a)=>({fecha:'29/12/2022',cuenta:c,debe:d,haber:h,asiento:a,concepto:''});const r=limpiarFilas('mayor',[m('472000000',322655.76,0,'02000005'),m('472000000',0,322655.76,'02000005'),m('472000000',0,50,'02000009'),m('472000000',7,0,'HER-110000001')]);prueba('4720: asiento 02 con debe y haber iguales se queda solo con el debe',r.map(x=>x.asiento+':'+x.debe+'/'+x.haber).join(' '),'HER-02000005:322655.76/0 HER-02000009:-50/0 HER-110000001:7/0');}
 {const m=(c,d,h,a,f)=>({fecha:f||'10/03/2022',cuenta:c,debe:d,haber:h,asiento:a,concepto:''}),l=(as,q,f)=>({fecha:f||'10/03/2022',libro:'S',codigo:'S.UE.NR.S',base:q*5,cuota:q,asiento:as,factura:as,tercero:'T'});
  const e={nom:{},cfg:{tipo:'gran',ctas:[{n:'4720.0',contra:'ivaSN'},{n:'4722.00',contra:'ivaSI'}]},mayor:[m('472000000',1,0,'HER-1'),m('472000000',0,9,'HER-4030','31/03/2022'),m('472200000',100,0,'HER-A'),m('472200000',-100,0,'HER-A'),m('472200000',0.01,0,'HER-C')],libro:[l('HER-A',100),l('HER-B',50),l('HER-C',0.01)]};
  const P=planISP(e,{n:'4722.00',contra:'ivaSI'});prueba('4722.00: crea el asiento que falta y el que esta a cero, con la liquidacion del ERP',P.falta.map(r=>r.asiento+':'+r.debe).join(' ')+'|'+P.quitar.length+'|'+P.liqs.map(r=>r.asiento+':'+r.haber).join(' ')+'|'+P.sinLiq.length,'HER-A:100 HER-B:50|2|HER-4030:150|0');
  aplicarISP(e,{n:'4722.00',contra:'ivaSI'});prueba('4722.00: segunda vez no hace nada',planISP(e,{n:'4722.00',contra:'ivaSI'}).falta.length,0)} {const m=(c,d,h,a)=>({fecha:'31/10/2023',cuenta:c,debe:d,haber:h,asiento:a,concepto:''});const e={mayor:[m('472000000',276.35,0,'01007647'),m('472000000',-276.35,0,'01006988'),m('472200000',5,0,'01000001'),m('472000000',0,9,'01000002'),m('472000000',3,0,'HER-0102')]};ajustarMayor(e);prueba('regla 01 en 4720.0: lleva OD- delante',e.mayor.map(r=>r.asiento+':'+r.debe+'/'+r.haber).join(' '),'OD-01007647:276.35/0 OD-01006988:-276.35/0 01000001:5/0 OD-01000002:-9/0 OD-0102:3/0');}
 {const m=(c,d,h,a)=>({fecha:'31/07/2025',cuenta:c,debe:d,haber:h,asiento:a,concepto:''});const e={mayor:[m('472000000',5397.29,0,'HER-4510'),m('472000000',0,500,'HER-4510'),m('472000000',0,7,'HER-4511'),m('472200000',3,0,'HER-4512')]};ajustarMayor(e);prueba('regla HER-dddd en el debe de la 4720.0 pasa a OD-',e.mayor.map(r=>r.asiento+':'+r.debe+'/'+r.haber).join(' '),'OD-4510:5397.29/0 HER-4510:0/500 HER-4511:0/7 HER-4512:3/0');}
 {const e={nom:{},cfg:{tipo:'gran',ctas:[]},mayor:[{fecha:'31/03/2026',cuenta:'472000000',debe:0,haber:500,asiento:'HER-4600',concepto:''},{fecha:'05/03/2026',cuenta:'472000000',debe:20,haber:0,asiento:'HER-110000001',concepto:''}],libro:[{fecha:'01/03/2026',libro:'S',codigo:'S.NC.NR',base:285.45,cuota:28.55,asiento:'110000002',factura:'F',tercero:'T'},{fecha:'05/03/2026',libro:'S',codigo:'S.NC.ISP',base:100,cuota:20,asiento:'110000001',factura:'F',tercero:'T'},{fecha:'02/03/2026',libro:'S',codigo:'S.UE.RD',base:10,cuota:2,asiento:'110000003',factura:'F',tercero:'T'}]};const P=planISP(e,{n:'4720.0',contra:'ivaSN'});prueba('4720.0: crea cualquier factura soportada nacional que falte, con liquidacion del mes',P.falta.map(r=>r.asiento+':'+r.debe+':'+r.concepto).join(' ')+'|'+P.liqs.map(r=>r.asiento+':'+r.haber).join(' '),'110000002:28.55:Factura generada desde libro IVA|HER-4600:28.55');}
 {const e={nom:{},cfg:{tipo:'gran',ctas:[]},mayor:[],libro:[{fecha:'01/03/2026',libro:'S',codigo:'S.NC.NR',base:10,cuota:2,asiento:'1',factura:'F',tercero:'T'}]};const g=Object.keys(CODES).find(c=>/^Retenciones/.test(CODES[c].g));if(g){e.libro.push({fecha:'01/03/2026',libro:'S',codigo:g,base:10,cuota:-5,asiento:'2',factura:'F',tercero:'T'})}prueba('4720.0: no crea lineas de retenciones',planISP(e,{n:'4720.0',contra:'ivaSN'}).falta.map(r=>r.asiento).join(','),'1');}
 {const uP=ui.per;ui.per='';try{const eC={libro:[{libro:'S',codigo:'S.NC.RD',base:100,cuota:10,factura:'000001/26',fecha:'22/01/2026'},{libro:'S',codigo:'S.NC.RD',base:50,cuota:5,factura:'000001/26',fecha:'31/01/2026'}],sii:{R:[{fac:'000001/26',per:'2026-01',clave:'01',cuadre:'Contrastada',bk:{'T:10':[100,10]}},{fac:'000001/26',per:'2026-01',clave:'01',cuadre:'Contrastada',bk:{'T:10':[50,5]}}]}};const Z=cruzar(eC,'R');
 prueba('cruce SII: dos facturas con el mismo número se suman en los dos lados',[Z.length,Z[0].est],[1,'Correcta'])}finally{ui.per=uP}}
 {const eN={nom:{'2026-03':{td:1000,km:100,ind:0,dto:50,tss:300,liq:700,dev:900,ss:350,cen:[{nombre:'X',td:1000}]}}},ed=(p,k,tx)=>nomEditar({dataset:{nom:p+'|'+k},textContent:tx},eN);
 ed('2026-05','dietas','1.234,56');prueba('nóminas a mano: mes nuevo con un importe',[eN.nom['2026-05'].dietas,!!eN.nom['2026-05'].man],[1234.56,true]);
 ed('2026-05','tss','300');ed('2026-05','dto','50');prueba('nóminas a mano: SS empresa + trabajador se recalcula',eN.nom['2026-05'].ss,350);
 ed('2026-05','dev','900');prueba('nóminas a mano: total devengado fija el T. devengado',[eN.nom['2026-05'].td,nomVal(eN.nom['2026-05'],'dev')],[2134.56,900]);
 ed('2026-03','irpf','80');prueba('nóminas a mano: mes cargado del Excel también se edita',[eN.nom['2026-03'].irpf,!!eN.nom['2026-03'].cen],[80,true]);
 ed('2026-05','dietas','—');ed('2026-05','tss','');ed('2026-05','dto','');ed('2026-05','dev','');prueba('nóminas a mano: vaciar todo quita el mes',Object.keys(eN.nom),['2026-03'])}
 prueba('conciliación 303: la cuota cuadra con ±0,90 €',[cfTolQ(0.02),cfTolQ(-0.9),cfTolQ(0.9),cfTolQ(0.91),cfTolQ(-1.5)],[false,false,false,true,true]);
 prueba('ContaGestión: país por NIF',[rgPaisNif('B12345678'),rgPaisNif('FR12345678901'),rgPaisNif('EL123456789'),rgPaisNif('')],['ES','FR','GR','']);
 prueba('ContaGestión: módulos nuevos con sus pestañas',[NUEVOS['Registro Mercantil'].t.length,NUEVOS['Seguridad Social'].t.length,NUEVOS['Proveedores'].t.length,['Liquidaciones a presentar','Pagos domiciliados','Calendario fiscal','Avisos de vencimientos','Otros documentos'].every(m=>NUEVOS[m]&&NUEVOS[m].t.length===1)],[9,5,3,true]);
 {const uE=ui.eje;ui.eje='2026';try{const eR={id:'e8',nombre:'Registros S.L.',cfg:{},libro:[],reg:[{id:'r1',tp:'liq',ej:2026,d:{modelo:'303',importe:10,estado:'Pendiente'}},{id:'r2',tp:'liq',ej:2025,d:{modelo:'111'}},{id:'r3',tp:'otros',ej:null,d:{nombre:'Escritura'}}]};
  db.emp.push(eR);prueba('registros a mano: solo el ejercicio, y los sin ejercicio siempre',[rgFilas('liq',eR).map(x=>x.r.id),rgFilas('otros',eR).map(x=>x.r.id)],[['r1'],['r3']]);
  prueba('registros a mano: la lista dibuja su formulario',[vRgLista(eR,'liq').includes('data-rg="guardar"'),vRgLista(eR,'liq').includes('Registros S.L.')],[true,true]);
  eR.rmdatos={nif:'B00000000'};eR.rgdoc={'rmca|2026':{cuentas:{id:'a1',nombre:'c.pdf',tam:10}}};
  Almacen.guardar(db);const vuelta=Almacen.inicial().emp.find(x=>x.id==='e8');
  prueba('registros a mano: se guardan y se recuperan',[vuelta.reg.length,vuelta.rmdatos.nif,vuelta.rgdoc['rmca|2026'].cuentas.nombre],[3,'B00000000','c.pdf']);
  prueba('documentos por ejercicio: muestra el archivo subido',vRgDocs(eR,'rmca').includes('c.pdf'),true);
  const eN={id:'e7',nombre:'Nóminas S.L.',cfg:{},libro:[],nom:{'2026-01':{dev:1000,ind:0,irpf:150,tss:300,dto:60,td:1000},'2026-02':{dev:1000,ind:0,irpf:150,tss:300,dto:60,td:1000}},pres:{'111':{'2026-T1':{base:2000,retN:300}},'190':{'2026':{base:2000,retN:300}}}};
  const h=vCnom(eN);prueba('control de nóminas: cuadra con el 111 y el 190',[(h.match(/bd g.>✓/g)||[]).length,h.includes('Alertas')],[4,false]);
  eN.pres['111']['2026-T1'].retN=100;prueba('control de nóminas: avisa de diferencia',vCnom(eN).includes('class="rd"'),true);
  db.emp=db.emp.filter(x=>x.id!=='e8')}finally{ui.eje=uE}}
 {const uE=ui.eje,uH=ui.hoy;ui.eje='2026';ui.hoy='2026-06-01';try{
  prueba('plazos: calendario oficial 2026 (303 1T, 202 1P, 200 de 2025)',[plOficial('303',2026,'1T').fin===Date.UTC(2026,3,20),plOficial('202',2026,'1P').dom===Date.UTC(2026,3,15),plOficial('200',2025,'A').fin===Date.UTC(2026,6,27)],[true,true,true]);
  prueba('plazos: regla general con festivos y fines de semana',[plRegla('303',2026,'07')===Date.UTC(2026,7,31),plHabil(Date.UTC(2026,3,3)),plRegla('303',2027,'1T')===Date.UTC(2027,3,20),plRegla('390',2025,'A')===Date.UTC(2026,0,30),plRegla('390',2026,'A')===Date.UTC(2027,1,1)],[true,false,true,true,true]);
  const eP={id:'p1',nombre:'Plazos S.L.',cfg:{tipo:'pyme'},libro:[],reg:[],pres:{'303':{'2026-T1':{res:5,liq:5}}}};db.emp.push(eP);
  const oP=plObl(eP,2026);
  prueba('obligaciones: pyme trimestral y lo presentado se detecta',[oP.filter(o=>o.mod==='303').length,oP.filter(o=>o.mod==='303'&&o.hecha).map(o=>o.key),oP.some(o=>o.mod==='202'),oP.filter(o=>['390','190','347','200'].includes(o.mod)).length,oP.find(o=>o.mod==='303'&&o.key==='2026-T1').imp],[4,['2026-T1'],false,4,5]);
  const eG={id:'p2',nombre:'Grande S.A.',cfg:{tipo:'gran'},libro:[],reg:[],pres:{}},oG=plObl(eG,2026);
  prueba('obligaciones: gran empresa mensual con el 202',[oG.filter(o=>o.mod==='303').length,oG.filter(o=>o.mod==='202').length,oG.find(o=>o.mod==='303'&&o.key==='2026-01').fin===Date.UTC(2026,2,2)],[12,3,true]);
  eP.marcas={'390|2026-A':true};eP.oblcfg={'349':'si','115':'no'};eP.reg=[{id:'l',tp:'liq',ej:2026,d:{modelo:'303',periodo:'2026-T2',estado:'Presentado'}}];const o2=plObl(eP,2026);
  prueba('obligaciones: marca a mano, liquidación presentada y modelos fijados',[o2.find(o=>o.mod==='390').por,o2.find(o=>o.mod==='303'&&o.key==='2026-T2').por,o2.filter(o=>o.mod==='349').length,o2.some(o=>o.mod==='115')],['marca','liq',4,false]);
  const c115=Object.keys(CODES).find(k=>CODES[k].g===RETM.m115),eR2={id:'p3',nombre:'Ret S.L.',cfg:{tipo:'pyme'},libro:[{libro:'S',codigo:c115,fecha:'15/05/2026',base:1,cuota:1}],reg:[],pres:{}},oR=plObl(eR2,2026);
  prueba('obligaciones: el 115 sale solo donde hay retenciones en el libro (y el 180)',[oR.filter(o=>o.mod==='115').map(o=>o.key),oR.some(o=>o.mod==='180')],[['2026-T2'],true]);
  const ev=plEventos([2026],eP);
  prueba('vencimientos: plazo y domiciliación, sin repetir',[ev.filter(x=>x.t==='plazo'&&x.mod==='303').length,ev.filter(x=>x.t==='dom'&&x.mod==='303').length,ev.some(x=>x.mod==='390'&&x.t==='dom')],[4,4,false]);
  const pe=plPend(ev,Date.UTC(2026,3,10),90,15);
  prueba('avisos: lo pendiente deja fuera lo presentado',[pe.some(x=>x.mod==='111'&&x.t==='plazo'),pe.some(x=>x.mod==='303'&&x.t==='plazo'),pe.every(x=>!x.pres)],[true,false,true]);
  const ics=plIcs(pe,new Date(Date.UTC(2026,3,10)));
  prueba('avisos: el calendario .ics',[ics.startsWith('BEGIN:VCALENDAR'),ics.includes('SUMMARY:Vence: Mod. 111'),ics.includes('TRIGGER:-P3D'),ics.endsWith('END:VCALENDAR\\r\\n')],[true,true,true,true]);
  const hc=vCalFiscal(eP);ui.calMes='2026-04';const hc2=vCalFiscal(eP);ui.calMes=null;
  prueba('calendario fiscal: dibuja el mes y las opciones de la empresa',[hc.includes('Junio 2026'),hc2.includes('Abril 2026')&&hc2.includes('data-pl="marca"'),hc2.includes('data-pl="oblcfg"')],[true,true,true]);
  prueba('avisos de vencimientos: dibuja las dos listas',[vAvisos(eP).includes('Vencido sin presentar'),vAvisos(eP).includes('data-pl="ics"')],[true,true]);
  const eO={id:'p4',nombre:'Obl S.L.',cfg:{tipo:'pyme'},libro:[],reg:[],pres:{'303':{'2026-T1':{liq:1}}}},er=oblGuardar(eO,{area:'fiscal',nombre:'',periodo:'',vencimiento:'',estado:'pendiente',notas:''});
  oblGuardar(eO,{area:'fiscal',nombre:'Modelo 303 IVA',periodo:'2026-T1',vencimiento:'2026-04-20',estado:'pendiente',notas:''});
  const hO=vObl(eO,['fiscal'],'CHECKING FISCAL','x');
  prueba('obligaciones: validación, alta, datos cargados y vencida',[er,eO.obl.length,hO.includes('datos cargados'),hO.includes('vencida'),hO.includes('data-pl="oblguardar"')],['Escribe el nombre de la obligación.',1,true,true,true]);
  const n1=oblCalEstandar(eO,2026),n2=oblCalEstandar(eO,2026);
  prueba('obligaciones: calendario estándar sin repetir',[n1>=28,n2,eO.obl.filter(o=>o.area==='laboral').length,eO.obl.filter(o=>o.nombre==='Modelo 303 · IVA'&&o.periodo==='2026-T1').length],[true,0,12,1]);
  const eU={id:'p5',nombre:'Umb S.L.',cfg:{tipo:'pyme'},libro:[{libro:'R',codigo:'R.NC.RD',fecha:'10/03/2025',base:7000000,cuota:0},{libro:'S',codigo:'S.NC.RD',fecha:'10/03/2026',base:4000,cuota:840,nif:'B11111111'}],mayor:[],reg:[],pres:{}},hU=vUmbrales(eU);
  prueba('umbrales: propone gran empresa por el volumen y avisa del 347',[umbVol(eU,2025),hU.includes('data-pl="aplicartipo"'),hU.includes('1 declarables')],[7000000,true,true]);
  const eC={id:'p6',nombre:'Conc S.L.',cfg:{tipo:'pyme'},libro:[{libro:'S',orig:'S',codigo:'S.NC.NR',fecha:'10/03/2026',base:100,cuota:30,factura:'F1',tercero:'A',asiento:'1',nif:'12345678A'},{libro:'S',orig:'S',codigo:'S.NC.NR',fecha:'11/03/2026',base:100,cuota:21,factura:'F2',tercero:'B',asiento:'2',nif:'12345678Z'},{libro:'S',orig:'S',codigo:'S.NC.NR',fecha:'11/03/2026',base:100,cuota:21,factura:'F2',tercero:'B',asiento:'3',nif:'12345678Z'},{libro:'R',orig:'R',codigo:'R.UE.VA',fecha:'05/01/2026',base:1000,cuota:0,factura:'A1',tercero:'Cli',nif:'FR123',asiento:'9'}],mayor:[],reg:[{id:'r1',tp:'iloc',ej:2026,d:{impuesto:'IBI',importe:'100,00',estado:'Pagado',vencimiento:'2026-05-01'}}],pres:{},ss:{'2026':{lines:[{digitos:'631000',cuenta:'631000',nombre:'Tributos',ap:0,debe:100,haber:0,cierre:100}]}}};
  prueba('errores en libros: cuota, NIF y línea repetida',c3Revisar(eC,2026).map(i=>i.t).sort(),['Cuota ≠ base × tipo','Línea repetida','NIF incorrecto']);
  prueba('errores en libros: dibuja el resumen y el detalle',[vChkLib(eC).includes('3 incidencia'),vChkLib(eC).includes('NIF incorrecto')],[true,true]);
  prueba('anticipos R.UE.VA: el cliente sin anular sale abierto',[vVA(eC).includes('Anticipo abierto'),vVA({...eC,libro:[]}).includes('No hay líneas')],[true,true]);
  prueba('cuenta 631: gasto del balance igual a los recibos',[vC631(eC).includes('Cuadra'),vC631({...eC,reg:[]}).includes('Hay gasto en la 631')],[true,true]);
  prueba('conciliaciones nuevas: 202, 583, 592, 232 e IVA diferido dibujan',[vC202c(eC).includes('MODELO 202'),vC583c(eC).includes('MODELO 583'),vC592c(eC).includes('MODELO 592'),vC232c(eC).includes('MODELO 232'),vIvaDif(eC).includes('IVA IMPORTACIÓN DIFERIDO')],[true,true,true,true,true]);
  {const nf=NUEVOS['Conciliaciones fiscales'],ix=n=>nf.t.indexOf(n);prueba('conciliaciones fiscales: las 8 pestañas nuevas van al final y las de antes siguen',[nf.t.slice(-11,-3).join('|'),ix('Plazo SII')<ix('Mod. 202 (calculado)'),nf.v(eC,ix('Errores en libros')).includes('ERRORES EN LOS LIBROS'),nf.v(eC,ix('Plazo SII')).length>0,nf.v(eC,ix('SII emitidas')).length>0],['Mod. 202 (calculado)|Mod. 583|Mod. 592|Mod. 232|IVA diferido (DUA)|Cuenta 631|Anticipos R.UE.VA|Errores en libros',true,true,true,true])}  const eB={id:'p7',nombre:'Cbam S.L.',cfg:{tipo:'pyme'},libro:[],mayor:[],reg:[],pres:{},cbam:{imp:[{num:'25ES1',n:1,fecha:'10/03/2026',taric:'31021090',kg:'100000',origen:'RU'}],oper:[{id:'OP-01',nombre:'Prod'}],inst:[{k:'I1',id:'IN-1',nombre:'Planta',opId:'OP-01'}],emi:[{instK:'I1',nc:'31021090',directa:'0,5',indirecta:'0,1'}],asig:{'25ES1|1':{inst:'I1'}},cert:[{tipo:'Compra',cant:'2'}]}};
  const lB=cbLineas(cbD(eB));
  prueba('CBAM: la partida con código CBAM da toneladas y emisiones',[lB.length,lB[0].q,cbF(lB[0].tm,3),cbF(cbCalc(cbD(eB),lB[0]).tot,3)],[1,'2026-Q1','100,000','60,000']);
  prueba('CBAM: las pantallas dibujan y avisan del umbral',[cbImportaciones(eB).includes('100,000 t'),cbCalculo(eB).includes('superado'),cbCalculo(eB).includes('Asiento propuesto'),cbOperadores(eB).includes('OP-01'),cbEmiDua(eB).includes('25ES1'),cbAutorizacion(eB).includes('Saldo')],[true,true,true,true,true,true]);
  prueba('CBAM: el informe sale completo y el CSV lleva el DUA',[cbFilasInf(cbD(eB),'2026-Q1').length,cbFilasInf(cbD(eB),'2026-Q1')[0].falta,cbCsv(eB,'2026-Q1').includes('25ES1'),cbCalendario(eB).includes('pendientes')],[1,false,true,true]);
  prueba('CBAM: nueve pestañas propias (y DUA-H1 al final) y el módulo llama a sus pantallas',[NUEVOS['CBAM'].t.length,NUEVOS['CBAM'].v(eB,4).includes('CÁLCULO DE LA OBLIGACIÓN'),NUEVOS['CBAM'].v(eB,8).includes('DOCUMENTOS CBAM')],[10,true,true]);
  const hj=ttLeerHoja([['Proveedor:','P1'],['Nombre:','Prov'],['Fecha','Asiento','Factura','Fecha de documento','Descripción','Fecha de vencimiento','Fecha de vto. pagaré','Débito','Crédito','Forma de pago','Divisa'],['10/01/2026','A1','F1','10/01/2026','x','10/02/2026','','100,00','0','','EUR'],['','','','','Total','','','100','0']]);
  const t1=ttFusionar([],{hojas:[hj],fecha:'2026-03-01'},'a.xlsx'),t2=ttFusionar(t1,{hojas:[{prov:{t:'p',cod:'P1'},lin:[]}],fecha:'2026-04-01'},'b.xlsx'),l2=t2.filter(x=>x.t==='l')[0];
  prueba('transacciones: lee la hoja y propone como saldada la partida que ya no sale',[hj.prov.cod,hj.lin.length,hj.lin[0].deb,l2.desap,l2.estado,t2.filter(x=>x.t==='c').length],['P1',1,100,'2026-04-01','pend',2]);
  const eT={id:'p8',nombre:'Trans S.L.',cfg:{tipo:'pyme'},libro:[],mayor:[],reg:[],pres:{},tprov:t2};
  prueba('transacciones: la pantalla lista el proveedor y las partidas por confirmar',[vTrans(eT).includes('Prov'),vTrans(eT).includes('1</div>')||vTrans(eT).includes('Por confirmar'),ttCsv(eT).includes('Por confirmar como saldada'),NUEVOS['Proveedores'].t.slice(-1)[0]],[true,true,true,'Transacciones']);  const eS={id:'p9',nombre:'Soc S.L.',cfg:{tipo:'pyme'},libro:[],pres:{'200':{'2025-A':{cuota:250,res:100}}},m200x:{},mayor:[],
   ss:{2025:{name:'sys.xlsx',lines:[{digitos:'700000001',cuenta:'700000001',nombre:'Ventas',ap:0,debe:0,haber:2000,cierre:-2000},{digitos:'629000001',cuenta:'629000001',nombre:'Gastos',ap:0,debe:1000,haber:0,cierre:1000},{digitos:'630100001',cuenta:'630100001',nombre:'IS',ap:0,debe:250,haber:0,cierre:250},{digitos:'473000001',cuenta:'473000001',nombre:'Ret',ap:0,debe:20,haber:0,cierre:20},{digitos:'473000005',cuenta:'473000005',nombre:'Pago fraccionado',ap:0,debe:60,haber:0,cierre:60}]}}};
  eS.mayor=[['700000001',0,2000],['629000001',1000,0],['630100001',250,0],['473000001',20,0],['473000005',60,0]].map(x=>({cuenta:x[0],fecha:'31/12/2025',asiento:'A1',debe:x[1],haber:x[2],concepto:'x'}));
  const rS=calc200IS(eS);
  prueba('Sociedades: del mayor sale base, reserva de nivelación (10 %), cuota, retenciones y resultado',[rS.ej,rS.D[32],rS.D[35],rS.D[41],rS.D[46],rS.D[52],rS.ingresar],[2025,750,1000,225,225,145,145]);
  prueba('Sociedades: la pantalla y la conciliación dibujan y comparan con lo presentado',[vIS(eS).includes('IMPUESTO DE SOCIEDADES'),vC200(eS).includes('CONCILIACIÓN DEL MODELO 200'),vC200(eS).includes('No cuadra'),vC200(eS).includes('225,00')],[true,true,true,true]);
  const nS=NUEVOS['Conciliaciones fiscales'];
  prueba('Sociedades: las dos pestañas están al final de Conciliaciones fiscales',[nS.t.slice(-3,-1).join('|'),typeof nS.v(eS,nS.t.indexOf('Conciliación del 200'))],['Impuesto de Sociedades (cálculo)|Conciliación del 200','string']);  prueba('reubicadas: Impuestos locales, Umbrales, DUA-H1 y Checking fiscal están en su nuevo sitio',[Object.keys(NUEVOS).includes('Información tributaria'),NUEVOS['Impuestos locales'].v(eP,0).includes('IMPUESTOS LOCALES'),NUEVOS['Alertas de umbrales'].v(eP,0).length>0,NUEVOS['CBAM'].v(eP,NUEVOS['CBAM'].t.indexOf('DUA-H1')).includes('DUA-H1'),NUEVOS['CBAM'].t.slice(-1)[0],NUEVOS['Conciliaciones fiscales'].t.slice(-1)[0]],[false,true,true,true,'DUA-H1','Checking fiscal']);  const cg=ttDeCG({id:'x',datos:{filas:[{t:'c',id:1,f:'2026-11-13',nLin:2},{t:'p',cod:'P1',nombre:'Prov'},{t:'l',k:'P1|A|F|10|0|2026-01-01',cod:'P1',deb:10,cre:0,estado:'sub',nota:'ok',hist:[{f:'2026-11-13',u:'',a:'x'}]},{t:'l',k:'P1|B|G|5|0|2026-01-02',cod:'P1',deb:5,cre:0}]}});
  const cg2=ttMezclarCG([{t:'l',k:'P1|A|F|10|0|2026-01-01',cod:'P1',deb:10,cre:0,estado:'pend',hist:[]}],cg);
  prueba('transacciones: trae el seguimiento de ContaGestión sin pisar lo que ya hay',[cg.length,cg[3].estado,cg[3].hist.length,cg2.filter(x=>x.t==='l').length,cg2.find(x=>x.t==='l'&&x.k.includes('|A|')).estado],[4,'pend',0,2,'pend']);  prueba('módulos: las pestañas nuevas llaman a sus pantallas',[NUEVOS['Calendario fiscal'].v(eP,0).includes('CALENDARIO FISCAL'),NUEVOS['Conciliaciones fiscales'].v(eP,NUEVOS['Conciliaciones fiscales'].t.indexOf('Checking fiscal')).includes('CHECKING FISCAL'),NUEVOS['Seguridad Social'].v(eP,4).includes('OBLIGACIONES LABORALES'),NUEVOS['Registro Mercantil'].v(eP,8).includes('PLAZOS REGISTRALES')],[true,true,true,true]);
  prueba('transacciones: cada proveedor va en su bloque y se abre con sus partidas',(function(){ui.ttAbre=new Set(['P1']);ui.ttF='todas';const h=vTrans({tprov:[{t:'p',cod:'P1',nombre:'UNO'},{t:'p',cod:'P2',nombre:'DOS'},{t:'l',k:'k1',cod:'P1',f:'2026-01-01',asiento:'A1',factura:'F1',desc:'x',vto:'2026-02-01',deb:0,cre:10,estado:'pend',hist:[]},{t:'l',k:'k2',cod:'P2',f:'2026-01-01',asiento:'A2',factura:'F2',desc:'y',vto:'2026-02-01',deb:0,cre:5,estado:'sub',hist:[]}]});return[h.split('data-tt="abre').length-1,h.includes('data-tt="conc|k1"'),h.includes('data-tt="conc|k2"')]})(),[2,true,false]);
  db.emp=db.emp.filter(x=>x.id!=='p1')}finally{ui.eje=uE;ui.hoy=uH}}
 prueba('390: .S y .SR suman en la misma fila',m&&[m.K['S.UE.NR.SR'].base,m.K['S.UE.NR.SR'].n,!!m.K['S.UE.NR.S']],[200,2,false]);}`);

{const L=(txt,x,y)=>({t:txt,x,y,w:30,h:9}),pgs=(...f)=>[f.map(([a,b,c])=>L(a,b,c))];
 /* 592: fila con la cuota y la deducción; el total a ingresar sale partido en dos líneas del PDF */
 const p592=[[L('1 P0 Plásticos 77.062,050 77.062,050 0,45 34.677,92 31.127,81 3.550,12',30,400),L('Cuota Integra Total a ingresar 3.550,1',30,380),L('2',200,370)]],r592=pdfImportes('592',p592);
 prueba('pdf 592: kg, base, cuota, deduccion y total (CG)',r592&&JSON.stringify(r592.imp),'{"kg":77062.05,"base":77062.05,"cuota":34677.92,"ded":31127.81,"res":3550.12}');
 /* 349: casilla 02 y operadores con su clave */
 const lin=(x)=>x;const p349=[[L('Importe de las operaciones intracomunitarias',30,700),L('02',400,700),L('1.000,00',480,700),L('Operador 1',30,600),L('E',40,590),L('600,00',100,590),L('Operador 2',30,570),L('A',40,560),L('400,00',100,560)]],r349=pdfImportes('349',p349);
 prueba('pdf 349: importe total y sumas por clave (CG)',r349&&r349.imp.imp+'|'+r349.imp.E+'|'+r349.imp.A+'|'+r349.imp.S,'1000|600|400|0');
 /* 202: casilla 34 con importe, y sin importe = 0 */
 prueba('pdf 202: casilla 34',(pdfImportes('202',[[L('Pago fraccionado',30,500),L('34',400,500),L('1.234,56',480,500)]])||{imp:{}}).imp.res,1234.56);
 /* 190: pares casilla-valor seguidos del resumen anual */
 prueba('pdf 190: pares casilla valor',(pdfImportes('190',[[L('Resumen',30,500),L('01 3 02 338.917,83 03 64.394,36',30,480)]])||{imp:{}}).imp,{base:338917.83,retN:64394.36});
 /* declaracion negativa: todo a cero */
 prueba('pdf negativa: 111 a cero',(pdfImportes('111',[[L('NEGATIVA / SIN ACTIVIDAD / RESULTADO CERO',30,500)]])||{imp:{}}).imp.base,0);
 /* 200: etiquetas dentro de la hoja resumen (formularios del PDF) */
 const r200=pdfImportes('200',[[L('Cuota íntegra ....................',30,615),L('00562',215,615),L('32.606,16',250,615),L('Resultado de la autoliquidación ....',30,590),L('00621',215,590),L('24.454,62',250,590)]]);
 prueba('pdf 200: casillas 00562 y 00621 por etiqueta',r200&&[r200.imp.cuota,r200.imp.res],[32606.16,24454.62]);}

{const e={pres:{},pdf:[]},d={id:'a',modelo:'111',per:'2026-04',imp:{base:100,retN:20}};e.pdf.push(d);pdfAplicar(e,d,false);e.pres['111']['2026-04'].retN=25;
 e.pdf=e.pdf.filter(x=>x.id!=='a');const n=pdfRetirar(e,d);
 prueba('quitar un PDF retira sus importes y deja lo corregido a mano',[n,JSON.stringify(e.pres)],[1,'{"111":{"2026-04":{"retN":25}}}']);
 const e2={pres:{},pdf:[]},d2={id:'b',modelo:'200',per:'2025',imp:{cuota:5,res:7}};e2.pdf.push(d2);pdfAplicar(e2,d2,false);e2.pdf=[];pdfRetirar(e2,d2);
 prueba('quitar un PDF vacia el periodo y el modelo si no queda nada',JSON.stringify(e2.pres),'{}');
 const e3={pres:{},pdf:[]},p1={id:'c',modelo:'303',per:'2026-04',imp:{liq:9}},p2={id:'d',modelo:'303',per:'2026-04',imp:{liq:9}};e3.pdf.push(p1,p2);pdfAplicar(e3,p1,false);e3.pdf=e3.pdf.filter(x=>x.id!=='c');pdfRetirar(e3,p1);
 prueba('con otro PDF del mismo periodo, el importe se queda',e3.pres['303']['2026-04'].liq,9);}

{const e={nombre:'D',libro:[{fecha:'2026-01-15',libro:'S',codigo:'S.NC.NR',base:100,cuota:21},{fecha:'2026-09-10',libro:'S',codigo:'S.NC.NR',base:100,cuota:21}],mayor:[],nom:{},pres:{},cfg:{tipo:'gran',ctas:[],pres:{}}};
 const a=presPend(e,'349','2026-01'),b0=(e.pres['349']={'2026-03':{imp:5}},presPend(e,'349','2026-01')),c=presPend({...e,pres:{'349':{'2025-03':{imp:5}}}},'349','2026-01');
 prueba('no obligatorio (si hay datos): nunca sale como pendiente, haya libros o presentado',[a,presPend(e,'349','2026-01'),c],['','','']);}
prueba('pdf sin actividad: 123 a cero (presentado)',(pdfImportes('123',[[{t:'Declaración SIN ACTIVIDAD',x:30,y:500,w:30,h:9}]])||{imp:{}}).imp.ret,0);
prueba('pdf 303 a compensar: lee casilla 46 y 71 aunque haya un hueco entre casilla e importe',(pdfImportes('303',[[{t:'Resultado',x:30,y:500,w:30,h:9},{t:'46',x:450,y:500,w:12,h:9},{t:' ',x:462,y:500,w:3,h:9},{t:'-87.003,81',x:480,y:500,w:40,h:9},{t:'Resultado',x:30,y:400,w:30,h:9},{t:'71',x:450,y:400,w:12,h:9},{t:' ',x:462,y:400,w:3,h:9},{t:'-87.003,81',x:480,y:400,w:40,h:9}]])||{imp:{}}).imp.liq,-87003.81);

prueba('583: periodo del justificante (0A del ejercicio anterior y 3T)',[pdf583Per('Ejercicio:2024 Periodo: 0A Anual'),pdf583Per('Ejercicio:2025 Periodo: 3T Tercer'),pdf583Per('nada')],['2024-0A','2025-T3','']);
prueba('583: el 0A del ejercicio anterior va a la columna 0A del ejercicio en que se presenta',[pdfClave({modelo:'583',per:'2024-0A'}),pdfClave({modelo:'583',per:'2025-T3'}),pdfClave({modelo:'200',per:'2025'})],['2025-0A','2025-T3','2025-A']);
{const e={pres:{},pdf:[]},a={id:'a',modelo:'583',per:'2024-0A',imp:{base:0,cuota:0,pagos:0,res:0}},b={id:'b',modelo:'583',per:'2025-T3',imp:{base:10,cuota:1,pagos:0,res:1}};e.pdf.push(a,b);pdfAplicar(e,a,false);pdfAplicar(e,b,false);
 prueba('583: se guardan los dos (3T y 0A) en el ejercicio actual',Object.keys(e.pres['583']).sort().join(),'2025-0A,2025-T3');
 e.pdf=e.pdf.filter(x=>x.id!=='a');pdfRetirar(e,a);prueba('583: al quitar el 0A se retira solo ese',Object.keys(e.pres['583']).join(),'2025-T3');}
{const L=(t,x,y)=>({t,x,y,w:Math.max(8,t.length*4),h:9});const r=pdfImportes('200',[[L('Otras variaciones (N, A, P) ....',30,700),L('00621',215,700),L('2.667.452,71',250,700),L('Resultado de la autoliquidación ....',30,300),L('01586',215,300),L('-427.521,88',250,300),L('Cuota íntegra ....',30,500),L('00562',215,500),L('1.792.303,81',250,500)]]);
prueba('pdf 200 impreso completo (2022): resultado = 01586, no la 00621 de Otras variaciones',r&&[r.imp.cuota,r.imp.res],[1792303.81,-427521.88]);}
{const L=['Razón Social: EMPRESA PRUEBA, S.A. Número de liquidación: 123','Código de Cuenta de Cotización: 0111 18100852223 Código de Empresario: 9 0A18341404','Período de Liquidación: 06/2026 - 06/2026 Número de trabajadores confirmados: 17','Calificador de Liquidación: L00 NORMAL Entidad AT/EP: 003','Referencia: CRLC2607000001 Fecha: 13-07-2026 Hora: 15:28:13','COMPENSACION IT ENFERMEDAD COMUN 199,71','BONIF.Y SUBVENC.CON CARGO AL INEM 309,89','BONIFICACION FORMACION CONTINUA 171,36','LIQUIDO DE TOTALES 20.300,20','Razón Social: EMPRESA PRUEBA, S.A. Número de liquidación: 124','Código de Cuenta de Cotización: 0111 41124488600 Código de Empresario: 9 0A18341404','Período de Liquidación: 06/2026 - 06/2026 Número de trabajadores confirmados: 5','Calificador de Liquidación: L00 NORMAL Entidad AT/EP: 003','LIQUIDO DE TOTALES 8.580,51'];
 const R=rlcLeer(L);prueba('rlc: lee dos recibos del mes',R.length,2);prueba('rlc: importes del primero',[R[0].ym,R[0].ccc,R[0].dat.liq,R[0].dat.bonif,R[0].dat.form,R[0].dat.it,R[0].dat.n,R[0].cif],['2026-06','011118100852223',20300.2,309.89,171.36,199.71,17,'A18341404']);
 const e={nombre:'X',cfg:{tipo:'gran',ctas:[{n:'4760.01'}]},libro:[],mayor:[],nom:{'2026-06':{ss:31345.25}},rlc:{'2026-06':{[R[0].ccc]:R[0].dat,[R[1].ccc]:R[1].dat}}};
 const f=labDatos(e,2026).filas[5];prueba('rlc: pagos=liquido, IT y bonificaciones salen del RLC',[f.p,f.it,f.cur],[28880.71,-199.71,-481.25]);prueba('rlc: dif = bruto − nómina',f.dif,-1783.58);
 e.ssConc={'2026':{'06':{it:'0'}}};prueba('rlc: lo escrito a mano manda sobre el RLC',labDatos(e,2026).filas[5].it,0);}
{const L=['Razón Social: EMPRESA PRUEBA, S.A. Número de liquidación: 9','Código de Cuenta de Cotización: 0111 18100852223 Código de Empresario: 9 0A18341404','Período de Liquidación: 09/2026 - 09/2026 Número de trabajadores confirmados: 17','CONTINGENCIAS COMUNES 61.121,65 15.932,88','MECANISMO EQUIDAD INTERGENERACIONAL 56.020,45 504,18','LIQUIDO CONTINGENCIAS COMUNES 16.921,07','BONIF.Y SUBVENC.CON CARGO AL INEM 309,89','LIQUIDO DE TOTALES 22.559,31','Razón Social: EMPRESA PRUEBA, S.A. Número de liquidación: 10','Código de Cuenta de Cotización: 0111 41124488600 Código de Empresario: 9 0A18341404','Período de Liquidación: 09/2026 - 09/2026 Número de trabajadores confirmados: 5','CONTINGENCIAS COMUNES 21.348,69 6.041,68','MECANISMO EQUIDAD INTERGENERACIONAL 21.348,69 192,14','LIQUIDO DE TOTALES 8.580,51'];
 const R=rlcLeer(L);prueba('rlc: bases CC y MEI',[R[0].dat.bcc,R[0].dat.bmei],[61121.65,56020.45]);
 const e={nombre:'X',cfg:{tipo:'gran',ctas:[{n:'4760.01'}]},libro:[],mayor:[],nom:{'2026-09':{ss:32976.08}},rlc:{'2026-09':{[R[0].ccc]:R[0].dat,[R[1].ccc]:R[1].dat}}};
 const f=labDatos(e,2026).filas[8];prueba('rlc: exonerados = base CC − MEI × 29,90 % y cuadra',[f.exb,f.ex,f.dif,f.ok],[5101.2,1525.26,-1.11,false]);
 const A=labAsientosMes(f,'4760.01'),r2=v=>Math.round(v*100)/100,sd=c=>r2(A.filter(x=>x.c===c).reduce((s,x)=>s+x.d-x.h,0));prueba('asientos SS: solo la regularización (el pago del RLC ya está en la cuenta): 476 debe = nómina − pago, sin 572 y asiento cuadrado',[sd('4760.01'),A.some(x=>x.c==='572'),r2(A.reduce((s,x)=>s+x.d-x.h,0))],[1836.26,false,0]);
 prueba('asientos SS: solo bonificación de contratos → nada a la 740.1; contratos y exonerados a la 642.1, IT a la 640.1, sin 471',[A.some(x=>x.c==='740.1'),A.some(x=>x.c==='642.1'),A.some(x=>x.c==='471'),A.some(x=>x.c==='642')],[false,true,false,false]);
  {const e2={...e,ssConc:{},rlc:{'2026-09':{[R[0].ccc]:{...R[0].dat,form:100},[R[1].ccc]:R[1].dat}}},A2=labAsientosMes(labDatos(e2,2026).filas[8],'4760.01'),h=c=>r2(A2.filter(x=>x.c===c).reduce((s,x)=>s+x.h-x.d,0));prueba('asientos SS: 740.1 solo lleva los cursos FUNDAE (100) y la 642.1 los contratos',[h('740.1'),A2.filter(x=>x.c==='642.1'&&/contratos/.test(x.t)).reduce((s,x)=>s+x.h,0)],[100,309.89]);}
 e.ssConc={'2026':{'09':{exon:'0'}}};prueba('rlc: exonerados a mano (0) manda',labDatos(e,2026).filas[8].ex,0);
 e.ssConc={tipoEx:'29,92'};prueba('rlc: tipo exonerados configurable',labDatos(e,2026).filas[8].ex,1526.28);}
{const P=fuLeerPdf(['GRUPO 130/3 SENSIBILIZACION RIESGOS CARRETILLEROS 56,55','405579 40 1 ACTUACION EN EMERGENCIAS 27/04/2026 27/04/2026 Finalizado']);
 prueba('fundae pdf: coste y grupo',[P.costes['130/3'],P.grupos['40/1']],[{den:'SENSIBILIZACION RIESGOS CARRETILLEROS',coste:56.55},{id:'405579',den:'ACTUACION EN EMERGENCIAS',ini:'27/04/2026',fin:'27/04/2026',est:'Finalizado'}]);
 prueba('fundae: NIF de la cabecera del Excel',fuNif([[['Expediente:',null,'B1'],['NIF:',null,'a-18341404']]],null),'A18341404');
 prueba('fundae: NIF del PDF',fuNif(null,['Año: 2026','NIF empresa: A18341404']),'A18341404');}
console.log(mal.length?'\nFALLAN '+mal.length+' prueba(s):\n'+mal.join('\n'):'\nTodas las pruebas pasan ('+ok+').');
process.exit(mal.length?1:0);
