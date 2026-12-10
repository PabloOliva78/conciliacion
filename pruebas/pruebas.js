// Pruebas de la app «Conciliación». Solo datos INVENTADOS: nunca pongas aquí datos reales.
// Uso: node pruebas\pruebas.js   (o doble clic en Pasar-Pruebas.cmd)
const fs=require('fs'),path=require('path');
const raiz=path.join(__dirname,'..'),html=fs.readFileSync(path.join(raiz,'index.html'),'utf8');
// el código de la app: los <script src> de index.html, en orden (o el script en línea de versiones antiguas)
const srcs=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
const codigo=srcs.length?srcs.map(s=>fs.readFileSync(path.join(raiz,s),'utf8')).join('\n'):(html.match(/<script>([\s\S]*)<\/script>/)||[])[1];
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
 return[MODS.Empresas.t,['Libros de IVA','Cuentas contables','Sumas y saldos','Transacciones pendientes de liquidar','SII · libros registro','Intrastat'].map(x=>h1.includes(x)),h2.includes('Intrastat'),h2.includes('data-tzl="libros"'),vTareas(null).includes('Primero crea')]})(),[['Lista','Ejecutar tareas','Configurar'],[true,true,true,true,true,true],false,true,true]);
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
prueba('listado AEAT cargado',Object.keys(NOMBRE_PAIS).length>200,true);
// --- almacén (sin IndexedDB usa localStorage)
prueba('almacén de pruebas es síncrono',Almacen.asincrono,false);
`);
console.log(mal.length?'\nFALLAN '+mal.length+' prueba(s):\n'+mal.join('\n'):'\nTodas las pruebas pasan ('+ok+').');
process.exit(mal.length?1:0);
