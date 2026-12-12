/* ===== Conciliaciones contables (copiadas de ContaGestión): cuentas 472/477 frente a los libros de IVA, cruce de facturas del grupo y espejo del grupo ===== */
const CC_M=0.02+1e-9,CC_RET=/^(R\.)?I\./,CC_APER=/^(C\d{4}|C-?\d{2}\b|CIERRE|APERTURA)/i;
const ccIso=f=>{const s=fes(f);return/^\d{2}\/\d{2}\/\d{4}$/.test(s)?s.split('/').reverse().join('-'):''};
const ccDig=c=>{const d=String(c??'').replace(/\D/g,'');return d.length&&d.length<9?d.padEnd(9,'0'):d};
/* el asiento se compara por su número final, sin sigla ni prefijos («MAX-110005056» = «110005056») */
const ccClave=a=>{const t=String(a??'').trim().toUpperCase();return((/(\d+)$/.exec(t)||[])[1]||t).replace(/^0+(?=.)/,'')};
const CC_C4720=CodigoImp.lista('c4720'),
 CC_C4722=CodigoImp.lista('c4722'),CC_C47221=CodigoImp.lista('c47221'),
 CC_C4770=CodigoImp.lista('c4770');
const CC_LADOS={
 4720:{cta:'472000000',corto:'4720.0',nom:'Soportado nacional e ISP',lib:'S',nomLibro:'libro de IVA soportado',es:d=>d.startsWith('4720'),cod:c=>CC_C4720.includes(c),cods:CC_C4720},
 4722:{cta:'472200000',corto:'4722.0',nom:'Soportado intracomunitario',lib:'S',nomLibro:'libro de IVA soportado',es:d=>d==='472200000',cod:c=>CC_C4722.includes(c),cods:CC_C4722},
 47221:{cta:'472200001',corto:'4722.1',nom:'Soportado DUA importaciones',lib:'S',nomLibro:'libro de IVA soportado',es:d=>d==='472200001',cod:c=>CC_C47221.includes(c),cods:CC_C47221},
 477:{cta:'477000000',corto:'4770.0',nom:'Repercutido nacional',lib:'R',nomLibro:'libro de IVA repercutido',es:d=>d.startsWith('4770'),cod:c=>CC_C4770.includes(c),cods:CC_C4770}};
const CC_TXT={ok:'Cuadra',dif:'Cuota distinta',libro:'En el libro y no en la cuenta',cta:'En la cuenta y no en el libro'};
/* compara, asiento a asiento, la cuota del libro con lo contabilizado en la cuenta; p = periodo (opcional) */
function ccConciliar(lado,mayor,libro,ej,p){const L=CC_LADOS[lado],delEj=f=>ccIso(f).slice(0,4)===String(ej),dentro=f=>delEj(f)&&(!p||perK(mes(f))===p);
 const imp=l=>String(lado)==='477'?num(l.haber)-num(l.debe):num(l.debe)-num(l.haber);
 const M=mayor.map(l=>({...l,dg:ccDig(l.cuenta)})),otras=new Map();
 for(const l of M)if(/^47[27]/.test(l.dg)&&delEj(l.fecha)){const k=ccClave(l.asiento);(otras.get(k)||otras.set(k,new Set()).get(k)).add(l.dg)}
 /* asientos que tocan el IVA a ingresar o a compensar: son liquidaciones */
 const deLiq=new Set(M.filter(l=>delEj(l.fecha)&&/^(4700|47500)/.test(l.dg)&&!/^475000010/.test(l.dg)).map(l=>ccClave(l.asiento)));
 const G=new Map(),grupo=k=>G.get(k)||G.set(k,{k,lib:null,cta:null}).get(k);let n=0,min='',max='';const aper={n:0,imp:0};
 for(const l of M){if(!L.es(l.dg)||!delEj(l.fecha))continue;const iso=ccIso(l.fecha);n++;if(!min||iso<min)min=iso;if(iso>max)max=iso;
  const asi=String(l.asiento??'').trim();
  if(CC_APER.test(asi)){if(dentro(l.fecha)){aper.n++;aper.imp=ngR(aper.imp+imp(l))}continue}
  const g=grupo(ccClave(asi)||'m:'+n),c=g.cta||(g.cta={imp:0,fecha:l.fecha,asiento:asi,desc:l.concepto||'',cuentas:new Set()});
  c.imp=ngR(c.imp+imp(l));c.cuentas.add(l.dg)}
 libro.forEach((l,i)=>{const cod=String(l.codigo??'');if(!delEj(l.fecha)||CC_RET.test(cod)||!L.cod(cod))return;
  const g=grupo(ccClave(l.asiento)||'l:'+i),b=g.lib||(g.lib={cuota:0,base:0,fecha:l.fecha,asiento:String(l.asiento??''),facturas:new Set(),nombres:new Set(),codigos:new Set()});
  b.cuota=ngR(b.cuota+num(l.cuota));b.base=ngR(b.base+num(l.base));if(l.factura)b.facturas.add(l.factura);if(l.tercero)b.nombres.add(l.tercero);if(l.codigo)b.codigos.add(l.codigo)});
 const filas=[],liq={n:0,imp:0};
 for(const g of G.values()){const b=g.lib,c=g.cta,fecha=b?b.fecha:c.fecha;if(!dentro(fecha))continue;const cuota=b?b.cuota:0,im=c?c.imp:0;let est;
  if(b&&c)est=Math.abs(im-cuota)<=CC_M?'ok':'dif';
  else if(b){if(Math.abs(cuota)<.005)continue;est='libro'}
  else{const a=c.asiento.toUpperCase();if(deLiq.has(g.k)||/^RS|^[A-Z]{2,4}-\d{1,6}$/.test(a)||/LIQ|RECLASIF|MOD\.?\s*303/i.test(c.desc)){liq.n++;liq.imp=ngR(liq.imp+im);continue}if(Math.abs(im)<.005)continue;est='cta'}
  filas.push({est,fecha,iso:ccIso(fecha),asiento:(b&&b.asiento)||c.asiento,cuota,imp:im,dif:ngR(im-cuota),base:b?b.base:null,facturas:b?[...b.facturas].join(', '):'',nombre:(b&&[...b.nombres].join(', '))||(c?c.desc:''),codigos:b?[...b.codigos].join(', '):'',cuentas:c?[...c.cuentas].join(', '):'',
   otra:est==='libro'||est==='dif'?[...(otras.get(g.k)||[])].filter(d=>!L.es(d)).join(', '):''})}
 filas.sort((a,b)=>a.iso.localeCompare(b.iso)||a.asiento.localeCompare(b.asiento));
 const suma=(f,X=filas)=>ngR(X.reduce((s,x)=>s+x[f],0)),cuenta=e=>{const x=filas.filter(f=>e.includes(f.est));return{n:x.length,cuota:suma('cuota',x),imp:suma('imp',x),dif:suma('dif',x)}};
 const meses=[...new Set(filas.map(f=>f.iso.slice(0,7)))].sort().map(m=>{const x=filas.filter(f=>f.iso.startsWith(m));return{mes:m,cuota:suma('cuota',x),imp:suma('imp',x),dif:suma('dif',x),mal:x.filter(f=>f.est!=='ok').length}});
 return{filas,meses,liq,aper,apuntes:n,min,max,tot:{cuota:suma('cuota'),imp:suma('imp'),dif:suma('dif')},est:{ok:cuenta(['ok']),dif:cuenta(['dif']),libro:cuenta(['libro']),cta:cuenta(['cta'])}}}
const ccCuadra=x=>x.apuntes&&Math.abs(x.tot.dif)<=CC_M&&!x.est.dif.n&&!x.est.libro.n&&!x.est.cta.n;
function vIva4772(e){const y=presYear(e),ps=['',...perList(e,y)],p=ui.ccPer&&ps.includes(ui.ccPer)?ui.ccPer:'',k=ui.ccLado&&CC_LADOS[ui.ccLado]?ui.ccLado:'4720',L=CC_LADOS[k],mayor=e.mayor||[],lb=l=>(e.libro||[]).filter(r=>r.libro===l);
 const D=Object.fromEntries(Object.keys(CC_LADOS).map(c=>[c,ccConciliar(c,mayor,lb(CC_LADOS[c].lib),y,p)])),X=D[k],hayM=mayor.length>0;
 const rep=k==='477',raiz=rep?'477':'472';
 /* subcuentas 472/477 que no se comparan y líneas del libro con cuota que no entran en ninguna cuenta: se avisa para que no se pierdan */
 const sueltas=[...new Set(mayor.filter(l=>ccIso(l.fecha).slice(0,4)===String(y)&&ccDig(l.cuenta).startsWith(raiz)&&!Object.values(CC_LADOS).some(Z=>Z.es(ccDig(l.cuenta)))).map(l=>ccDig(l.cuenta)))];
 const grupos=rep?['477']:['4720','4722','47221'],rgF=new Map();
 lb(rep?'R':'S').forEach(l=>{const c=String(l.codigo??'');if(ccIso(l.fecha).slice(0,4)===String(y)&&(!p||perK(mes(l.fecha))===p)&&Math.abs(num(l.cuota))>.004&&!CC_RET.test(c)&&!grupos.some(g=>CC_LADOS[g].cod(c))){const v=rgF.get(c)||rgF.set(c,[0,0]).get(c);v[0]++;v[1]=ngR(v[1]+num(l.cuota))}});
 const fuera=[...rgF].map(([c,[q,s]])=>(c||'(sin código)')+': '+q+' línea(s), cuota '+fmt(s));
 const vis=ui.ccTodos?X.filas:X.filas.filter(f=>f.est!=='ok'),mas=ui.ccMas||300;
 const tarjeta=c=>{const x=D[c],sin=!x.apuntes&&!x.filas.length;return '<button data-civa="lado" data-v="'+c+'"'+(c===k?' class="on"':'')+'>'+CC_LADOS[c].corto+' · '+CC_LADOS[c].nom+' <span class="bd '+(sin?'':ccCuadra(x)?'g':'r')+'">'+(sin?'Sin datos':ccCuadra(x)?'Cuadra':'Difiere')+'</span></button>'};
 const sel='<select id="ngPerC"><option value="">Todo el ejercicio</option>'+ps.slice(1).map(q=>'<option value="'+q+'"'+(q===p?' selected':'')+'>'+perName(q)+'</option>').join('')+'</select>';
 const aviso=!hayM?'Falta cargar el mayor (extracto contable) de '+y+'.':!X.apuntes?'El mayor no tiene movimientos de '+y+' en la cuenta '+L.cta+'.':'';
 const dc=d=>'<td class="'+(Math.abs(d)>CC_M?'rd':'gn')+'" style="font-weight:700">'+fmt(d)+'</td>';
 const resumen=tablaRes([['Situación','l'],'Asientos','Cuota '+L.nomLibro,'Cuenta '+L.corto,'Diferencia (cuenta − libro)'],
  ['ok','dif','libro','cta'].map(s=>'<tr><td class="l">'+CC_TXT[s]+'</td><td>'+X.est[s].n+'</td><td>'+fmt(X.est[s].cuota)+'</td><td>'+fmt(X.est[s].imp)+'</td>'+dc(X.est[s].dif)+'</tr>').join('')
  +'<tr class="tt"><td class="l">Total</td><td>'+X.filas.length+'</td><td>'+fmt(X.tot.cuota)+'</td><td>'+fmt(X.tot.imp)+'</td>'+dc(X.tot.dif)+'</tr>');
 const sit=f=>CC_TXT[f.est]+(f.otra?' · el asiento está también en la '+f.otra:'');
 const lista=vis.length?tablaRes([['Fecha','l'],['Asiento','l'],['Factura','l'],['Nombre / concepto','l'],['Código','l'],['Cuenta','l'],'Cuota libro','Contabilizado','Diferencia',['Situación','l']],
  vis.slice(0,mas).map(f=>'<tr><td class="l">'+esc(fes(f.fecha))+'</td><td class="l">'+esc(f.asiento)+'</td><td class="l">'+esc(f.facturas)+'</td><td class="l">'+esc(f.nombre)+'</td><td class="l">'+esc(f.codigos)+'</td><td class="l">'+esc(f.cuentas)+'</td><td>'+(f.est==='cta'?'-':fmt(f.cuota))+'</td><td>'+(f.est==='libro'?'-':fmt(f.imp))+'</td><td class="'+(f.est==='ok'?'gn':'rd')+'" style="font-weight:700">'+fmt(f.dif)+'</td><td class="l"><span class="bd '+(f.est==='ok'?'g':'r')+'">'+esc(sit(f))+'</span></td></tr>').join(''))
  +(vis.length>mas?'<div class="row" style="margin-top:6px"><button data-civa="mas">Ver más ('+mas+' de '+vis.length+')</button></div>':''):'<div class="mut">Nada que mostrar.</div>';
 return ngTop(e,'CONCILIACIÓN CUENTAS 472 / 477','Cuentas del IVA frente a los libros, asiento a asiento')
  +ngNota('Compara, por número de asiento, la cuota del libro con el importe contabilizado en la cuenta. Las retenciones del libro no cuentan; las liquidaciones del IVA y los asientos de apertura se apartan. Códigos del libro que se comparan con la '+L.corto+': '+L.cods.join(', ')+'.')
  +'<div class="row" style="margin:0 18px 8px;gap:6px;flex-wrap:wrap;align-items:center">'+['4720','4722','47221','477'].map(tarjeta).join('')+'<span style="margin-left:10px"><b>Periodo</b></span>'+sel+'</div>'
  +(sueltas.length?ngNota('⚠ Hay apuntes en otras subcuentas '+raiz+' que no se comparan: '+esc(sueltas.join(', ')),1):'')+(fuera.length?ngNota('⚠ Líneas del '+(rep?'repercutido':'soportado')+' con cuota que no se comparan con ninguna cuenta '+raiz+': '+esc(fuera.join(' · ')),1):'')+(aviso?ngNota('⚠ '+esc(aviso),1):'')
  +'<div style="display:flex;flex-wrap:wrap;align-items:flex-start">'+ngCaja(L.corto+' · '+L.nom+' · '+(p?perName(p):y)+'<span style="float:right">'+(X.apuntes||X.filas.length?'<span class="bd '+(ccCuadra(X)?'g':'r')+'">'+(ccCuadra(X)?'Cuadra':'Difiere')+'</span>':'')+'</span>',X.apuntes||X.filas.length?resumen+(X.liq.n||X.aper.n?'<div class="mut">Apartados de la comparación: '+X.liq.n+' asiento(s) de liquidación del IVA ('+fmt(X.liq.imp)+') y '+X.aper.n+' apunte(s) de apertura o cierre ('+fmt(X.aper.imp)+').</div>':''):'<div class="mut">Sin datos que comparar.</div>','flex:0 1 auto')
  +(X.meses.length>1?ngCaja('Por meses · cuenta '+L.corto,tablaRes([['Mes','l'],'Cuota libro','Cuenta '+L.corto,'Diferencia','Asientos a revisar'],X.meses.map(m=>'<tr><td class="l">'+perName(m.mes).replace(' '+y,'')+'</td><td>'+fmt(m.cuota)+'</td><td>'+fmt(m.imp)+'</td>'+dc(m.dif)+'<td>'+m.mal+'</td></tr>').join('')),'flex:0 1 auto'):'')
  +ngCaja((ui.ccTodos?'Todos los asientos':'Asientos que no cuadran')+' ('+vis.length+')<span style="float:right"><label style="font-weight:400"><input type="checkbox" data-civa="todos"'+(ui.ccTodos?' checked':'')+'> Ver también los que cuadran</label></span>',lista,'flex:1 1 440px')+'</div></div>'}
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-civa]');if(!b||b.tagName==='INPUT')return;if(b.dataset.civa==='lado'){ui.ccLado=b.dataset.v;ui.ccMas=300;render()}else if(b.dataset.civa==='mas'){ui.ccMas=(ui.ccMas||300)+300;render()}});
Acc.on('change',ev=>{const t=ev.target;if(!t)return;if(t.dataset&&t.dataset.civa==='todos'){ui.ccTodos=t.checked;ui.ccMas=300;render()}if(t.id==='ngPerC'){ui.ccPer=t.value;ui.ccMas=300;render()}});

/* ----- cruce de facturas del grupo: lo que una empresa emite a otra del grupo frente a lo que la otra tiene en recibidas ----- */
const gN=n=>String(n??'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^ES(?=[A-Z0-9]{9}$)/,''),gF=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^0+/,'');
const gEsp=l=>/\.I\.(ALQ|INT)/i.test(String(l.codigo??'')),gAnio=l=>ccIso(l.fecha).slice(0,4),gIg=(a,b)=>Math.abs(a.base-b.base)<.01&&Math.abs(a.cuota-b.cuota)<.01;
/* facturas de un libro con una empresa del grupo, por nº de factura (si una trae línea de alquiler o intereses, solo cuenta esa, como en el 232) */
function gFacturas(libro,nifOtra,ej){const L=(libro||[]).filter(l=>gAnio(l)===String(ej)&&gN(l.nif)===nifOtra),M=new Map(),conEsp=new Set(L.filter(gEsp).map(l=>gF(l.factura)));
 L.forEach(l=>{const k=gF(l.factura)||'s/n '+(l.asiento||'');if(conEsp.has(k)&&!gEsp(l))return;const o=M.get(k)||{k,factura:String(l.factura??'').trim(),fecha:ccIso(l.fecha),anio:String(ej),base:0,cuota:0};o.base=ngR(o.base+num(l.base));o.cuota=ngR(o.cuota+num(l.cuota));M.set(k,o)});return[...M.values()]}
function gCruzarPar(emitidas,recibidas,nifA,nifB,ej){const LE=(emitidas||[]).filter(l=>gN(l.nif)===nifB),LR=(recibidas||[]).filter(l=>gN(l.nif)===nifA),em=gFacturas(LE,nifB,ej),re=gFacturas(LR,nifA,ej),rs=new Map(re.map(x=>[x.k,x])),filas=[];
 em.forEach(x=>{const y=rs.get(x.k);if(y)rs.delete(x.k);filas.push({e:x,r:y||null})});const solasR=[...rs.values()];
 if(solasR.length||filas.some(f=>!f.r)){const otros=(L,nif)=>[...new Set(L.map(gAnio))].filter(a=>a&&a!==String(ej)).flatMap(a=>gFacturas(L,nif,a)),oE=otros(LE,nifB),oR=otros(LR,nifA),clave=x=>x.anio+'|'+x.k,conP=L=>new Set(L.map(clave)),usR=conP(oR),usE=conP(oE);
  const buscar=(x,otras,us)=>x.k.startsWith('s/n ')?-1:otras.findIndex(y=>y.k===x.k&&gIg(x,y)&&!us.has(clave(y)));
  for(let i=solasR.length-1;i>=0;i--){const j=buscar(solasR[i],oE,usR);if(j<0)continue;filas.push({e:oE.splice(j,1)[0],r:solasR.splice(i,1)[0],otroAnio:true})}
  filas.filter(f=>!f.r).forEach(f=>{const j=buscar(f.e,oR,usE);if(j>=0){f.r=oR.splice(j,1)[0];f.otroAnio=true}})}
 filas.filter(f=>!f.r).forEach(f=>{const i=solasR.findIndex(y=>gIg(f.e,y));if(i>=0){f.r=solasR.splice(i,1)[0];f.otroN=true}});
 solasR.forEach(y=>filas.push({e:null,r:y}));return filas}
const gEmpresas=()=>db.emp.filter(x=>gN(x.cfg&&x.cfg.nif));
function gCruce(ej){const lista=gEmpresas(),pares=[],inc=[];
 for(const a of lista)for(const b of lista){if(a.id===b.id)continue;const LA=(a.libro||[]).filter(r=>r.libro==='R'),LB=(b.libro||[]).filter(r=>r.libro==='S');if(!LA.length||!LB.length)continue;
  const filas=gPar(a,b,LA,LB,ej);if(!filas.length)continue;filas.forEach(f=>inc.push(f));
  const tot=(xs,k)=>ngR(xs.reduce((s,x)=>s+(x?x[k]:0),0));
  pares.push({a,b,n:filas.length,nOk:filas.filter(f=>f.est[0]==='ok').length,bE:tot(filas.map(f=>f.e),'base'),bR:tot(filas.map(f=>f.r),'base'),nKo:filas.filter(f=>f.est[0]==='ko').length,nAv:filas.filter(f=>f.est[0]==='aviso').length})}
 return{pares,inc,nEmp:lista.length}}
function gPar(a,b,LA,LB,ej){return gCruzarPar(LA,LB,gN(a.cfg.nif),gN(b.cfg.nif),ej).map(f=>{const dB=f.e&&f.r?ngR(f.e.base-f.r.base):null,dC=f.e&&f.r?ngR(f.e.cuota-f.r.cuota):null;
 f.a=a;f.b=b;f.dB=dB;f.dC=dC;f.est=f.otroAnio?['ok','Cuadra: emitida en '+f.e.anio+', registrada en '+f.r.anio]:!f.r?['ko','Emitida y no recibida']:!f.e?['ko','Recibida y no emitida']
  :Math.abs(dB)>.01||Math.abs(dC)>.01?['ko','Importe distinto']:f.otroN?['aviso','Mismo importe con otro nº de factura']:String(f.e.fecha).slice(0,7)!==String(f.r.fecha).slice(0,7)?['aviso','Distinto mes (afecta al 303 de cada periodo)']:['ok','Cuadra'];return f})}
function vCruceGrupo(e){const ej=presYear(e),{pares,inc,nEmp}=gCruce(ej),mia=e,suyo=x=>x.a.id===mia.id||x.b.id===mia.id,k=x=>inc.filter(f=>suyo(f)&&f.est[0]===x).length,todo=!!ui.grpTodo,
 ver=inc.filter(f=>suyo(f)&&(todo||f.est[0]!=='ok')).sort((x,y)=>(x.est[0]==='ok')-(y.est[0]==='ok')||String(x.a.nombre).localeCompare(y.a.nombre)||String(x.b.nombre).localeCompare(y.b.nombre)||String((x.e||x.r).fecha).localeCompare(String((y.e||y.r).fecha)));
 const bd=s=>'<span class="bd '+(s[0]==='ok'?'g':s[0]==='ko'?'r':'')+'">'+esc(s[1])+'</span>',n=v=>v==null?'—':fmt(v),fd=s=>s?fes(s):'—';
 const tPares=P=>P.length?tablaRes([['Emisora','l'],['Receptora','l'],'Facturas','Cuadran','A revisar','Con diferencia','Base emitida','Base recibida','Diferencia'],P.map(p=>'<tr><td class="l">'+esc(p.a.nombre)+'</td><td class="l">'+esc(p.b.nombre)+'</td><td>'+p.n+'</td><td>'+p.nOk+'</td><td>'+p.nAv+'</td><td>'+p.nKo+'</td><td>'+fmt(p.bE)+'</td><td>'+fmt(p.bR)+'</td><td class="'+(Math.abs(ngR(p.bE-p.bR))>.01?'rd':'gn')+'" style="font-weight:700">'+fmt(ngR(p.bE-p.bR))+'</td></tr>').join('')):'<div class="mut">No hay facturas entre empresas del grupo en '+ej+'.</div>';
 const tFact=V=>V.length?tablaRes([['Emisora','l'],['Receptora','l'],['Factura (emitida)','l'],['Factura (recibida)','l'],['Fecha emitida','l'],['Fecha recibida','l'],'Base emitida','Base recibida','Dif. base','Dif. cuota',['Estado','l']],V.slice(0,1500).map(f=>'<tr><td class="l">'+esc(f.a.nombre)+'</td><td class="l">'+esc(f.b.nombre)+'</td><td class="l">'+esc(f.e?f.e.factura:'—')+'</td><td class="l">'+esc(f.r?f.r.factura:'—')+'</td><td class="l">'+fd(f.e&&f.e.fecha)+'</td><td class="l">'+fd(f.r&&f.r.fecha)+'</td><td>'+n(f.e&&f.e.base)+'</td><td>'+n(f.r&&f.r.base)+'</td><td>'+n(f.dB)+'</td><td>'+n(f.dC)+'</td><td class="l">'+bd(f.est)+'</td></tr>').join(''))+(V.length>1500?'<div class="mut">Se ven 1.500 de '+V.length+'.</div>':''):'<div class="mut">Sin diferencias.</div>';
 const bloque=(t,vale)=>ngCaja(t+' · por pareja de empresas',tPares(pares.filter(vale)))+ngCaja(t+' · facturas'+(todo?'':' con diferencia o a revisar'),tFact(ver.filter(vale)));
 return ngTop(e,'CRUCE DE FACTURAS DEL GRUPO','Emitidas de una empresa frente a recibidas de la otra · '+ej)
  +ngNota('Cruza, para cada pareja de empresas del grupo, el libro de emitidas de una con el de recibidas de la otra, por NIF y número de factura (sin ceros ni símbolos). Marca las que están solo en un lado, las de distinto importe, las que coinciden en importe con otro número y las registradas en distinto mes. Si la otra empresa tiene la factura en otro año con el mismo número e importes, se da por buena. Solo se cruzan las empresas con NIF en Configuración y con los dos libros cargados ('+nEmp+' con NIF). Solo lee.')
  +'<div class="row" style="margin:0 18px 8px;gap:8px;align-items:center"><span class="bd g">'+k('ok')+' cuadran</span><span class="bd">'+k('aviso')+' a revisar</span><span class="bd r">'+k('ko')+' con diferencia o sin pareja</span><button data-grp="todo">'+(todo?'Ver solo las diferencias':'Ver también las que cuadran')+'</button></div>'
  +bloque('Emite '+e.nombre,x=>x.a.id===mia.id)+bloque('Recibe '+e.nombre,x=>x.b.id===mia.id)+'</div>'}

/* ----- espejo del grupo: cada factura de una empresa del grupo a otra debe estar en emitidas de la primera y en recibidas de la segunda ----- */
const gFacE=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(^|[A-Z])0+(?=\d)/g,'$1');
function gFacs(libro,nif){const G=new Map();(libro||[]).forEach(l=>{if(gN(l.nif)!==nif)return;const k=gFacE(l.factura)||'(sin número '+ccIso(l.fecha)+')',ret=/^(R\.)?I\./.test(String(l.codigo??'')),iso=ccIso(l.fecha);
 let f=G.get(k);if(!f)G.set(k,f={k,num:l.factura||'(sin número)',fecha:iso,base:0,cuota:0,ret:0});
 if(ret)f.ret=ngR(f.ret+Math.abs(num(l.cuota)));else{f.base=ngR(f.base+num(l.base));f.cuota=ngR(f.cuota+num(l.cuota))}if(iso&&iso<f.fecha)f.fecha=iso});return[...G.values()]}
const gAn4=f=>String(f.fecha).slice(0,4);
function gEspejo(emi,rec,ej,mesF){const libres=new Set(rec),pares=[],dentro=f=>String(f.fecha).slice(0,4)===String(ej)&&(!mesF||String(f.fecha).slice(5,7)===mesF),ig=(a,b)=>Math.abs(a.base-b.base)<=CC_M&&Math.abs(a.cuota-b.cuota)<=CC_M,anio=emi.filter(f=>gAn4(f)===String(ej)),resto=[];
 anio.forEach(a=>{const b=[...libres].filter(x=>x.k===a.k).sort((x,y)=>Number(ig(a,y))-Number(ig(a,x)))[0];if(b){libres.delete(b);pares.push({a,b,num:true})}else resto.push(a)});
 emi.filter(a=>gAn4(a)!==String(ej)).forEach(a=>{const b=[...libres].find(x=>x.k===a.k&&gAn4(x)===String(ej)&&!a.k.startsWith('(')&&ig(a,x));if(b){libres.delete(b);pares.push({a,b,num:true})}});
 resto.forEach(a=>{const b=[...libres].filter(x=>(a.base||a.cuota)&&ig(a,x)).sort((x,y)=>Math.abs(Date.parse(x.fecha)-Date.parse(a.fecha))-Math.abs(Date.parse(y.fecha)-Date.parse(a.fecha)))[0];if(b){libres.delete(b);pares.push({a,b,num:false})}else pares.push({a,b:null})});
 libres.forEach(b=>pares.push({a:null,b}));
 return pares.filter(({a,b})=>a&&gAn4(a)===String(ej)?dentro(a):b?dentro(b):dentro(a)).map(({a,b,num:nu})=>{let st,txt;
  if(!a){st='ko';txt='Recibida sin emitida (o es de otro ejercicio)'}else if(!b){st='ko';txt='Falta en la receptora'}
  else if(!ig(a,b)){st='ko';txt='Importe distinto (base '+fmt(ngR(b.base-a.base))+', cuota '+fmt(ngR(b.cuota-a.cuota))+')'}
  else if(Math.abs(a.ret-b.ret)>CC_M){st='ko';txt='Retención distinta ('+fmt(a.ret)+' / '+fmt(b.ret)+')'}
  else if(!nu){st='wa';txt='Coincide el importe, número distinto ('+b.num+')'}
  else if(gAn4(a)!==gAn4(b)){st='ok';txt='Coincide: emitida en '+gAn4(a)+', registrada en '+gAn4(b)}
  else if(String(a.fecha).slice(0,7)!==String(b.fecha).slice(0,7)){st='wa';txt='Coincide, registrada en otro mes'}else{st='ok';txt='Coincide'}return{a,b,st,txt}})}
function vEspejo(e){const ej=presYear(e),L=gEmpresas(),mf=ui.ngEsMes||'',ver=ui.ngEsVer||'mal',out=[],sin=[];
 L.forEach(x=>{if(!(x.libro||[]).length)sin.push(x.nombre)});
 L.forEach(A=>L.forEach(B=>{if(A.id===B.id||(A.id!==e.id&&B.id!==e.id))return;const lA=(A.libro||[]).filter(r=>r.libro==='R'),lB=(B.libro||[]).filter(r=>r.libro==='S');if(!lA.length||!lB.length)return;
  gEspejo(gFacs(lA,gN(B.cfg.nif)),gFacs(lB,gN(A.cfg.nif)),ej,mf).forEach(p=>out.push({A,B,...p}))}));
 const ord={ko:0,wa:1,ok:2};out.sort((x,y)=>ord[x.st]-ord[y.st]||x.A.nombre.localeCompare(y.A.nombre)||x.B.nombre.localeCompare(y.B.nombre)||String((x.a||x.b).fecha).localeCompare(String((y.a||y.b).fecha)));
 const nn={ko:0,wa:0,ok:0};out.forEach(x=>nn[x.st]++);const vv=out.filter(x=>ver==='todas'||x.st!=='ok'),fd=s=>s?fes(s):'—',n=v=>v==null?'—':fmt(v);
 const tabla=V=>V.length?tablaRes([['Emite','l'],['Recibe','l'],['Factura','l'],['Fecha emisión','l'],'Base emitida','Cuota emitida',['Fecha registro','l'],'Base recibida','Cuota recibida',['Resultado','l']],V.slice(0,1500).map(x=>'<tr><td class="l">'+esc(x.A.nombre)+'</td><td class="l">'+esc(x.B.nombre)+'</td><td class="l">'+esc((x.a||x.b).num)+'</td><td class="l">'+(x.a?fd(x.a.fecha):'—')+'</td><td>'+n(x.a&&x.a.base)+'</td><td>'+n(x.a&&x.a.cuota)+'</td><td class="l">'+(x.b?fd(x.b.fecha):'—')+'</td><td>'+n(x.b&&x.b.base)+'</td><td>'+n(x.b&&x.b.cuota)+'</td><td class="l"><span class="bd '+(x.st==='ok'?'g':x.st==='ko'?'r':'')+'">'+esc(x.txt)+'</span></td></tr>').join(''))+(V.length>1500?'<div class="mut">Se ven 1.500 de '+V.length+'.</div>':''):'<div class="mut">Nada que revisar con estos filtros.</div>';
 const MS=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 return ngTop(e,'ESPEJO DEL GRUPO','Cada factura entre empresas del grupo, en las dos empresas · '+ej)
  +'<div class="row" style="margin:0 18px 8px;gap:8px;flex-wrap:wrap;align-items:center"><select id="ngEsMes"><option value="">Todo '+ej+'</option>'+MS.map((m,i)=>{const v=String(i+1).padStart(2,'0');return '<option value="'+v+'"'+(mf===v?' selected':'')+'>'+m+'</option>'}).join('')+'</select><select id="ngEsVer"><option value="mal"'+(ver==='mal'?' selected':'')+'>Solo lo que hay que revisar</option><option value="todas"'+(ver==='todas'?' selected':'')+'>Todas</option></select><span class="bd r">'+nn.ko+' a revisar</span><span class="bd">'+nn.wa+' con aviso</span><span class="bd g">'+nn.ok+' coinciden</span></div>'
  +ngNota('Se emparejan por NIF y número de factura y, si el número no coincide, por base y cuota. Si la emisora tiene en otro año una factura recibida en este (mismo número e importes), se da por buena. Solo se cruzan las empresas con NIF en Configuración que tienen cargados el libro de emitidas de una y el de recibidas de la otra. Solo lee.')
  +ngCaja('Emite '+e.nombre+' ('+vv.filter(x=>x.A.id===e.id).length+')',tabla(vv.filter(x=>x.A.id===e.id)))+ngCaja('Recibe '+e.nombre+' ('+vv.filter(x=>x.B.id===e.id).length+')',tabla(vv.filter(x=>x.B.id===e.id)))
  +(sin.length?ngNota('Sin libros cargados (no entran en el cruce): '+esc(sin.join(', ')),1):'')+'</div>'}
Acc.on('change',ev=>{const t=ev.target;if(!t)return;if(t.id==='ngEsMes'){ui.ngEsMes=t.value;render()}if(t.id==='ngEsVer'){ui.ngEsVer=t.value;render()}});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-grp]');if(b&&b.dataset.grp==='todo'){ui.grpTodo=!ui.grpTodo;render()}});

nuevoMod('Conciliaciones contables',['472 / 477','Cruce facturas grupo','Espejo del grupo'],(e,t)=>t===0?vIva4772(e):t===1?vCruceGrupo(e):vEspejo(e));
