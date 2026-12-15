/* ===== Traído de ContaGestión: registros a mano por empresa (listas, fichas y documentos) =====
   Sirve al área Empresa (liquidaciones, pagos, calendario, avisos), Registro Mercantil, Proveedores y Seguridad Social.
   Todo queda en la ficha de la empresa (e.reg, e.rgdoc, e.rmdatos, e.terc) y los archivos en el almacén local (cifrado como los PDF de Presentados).
   No se copia ningún dato de ContaGestión: solo lo que hace cada pantalla. Nada sale del equipo. */
const rgC=(k,l,t,o)=>({k,l,t:t||'text',o});
const RG_EST=['Pendiente','Presentado'],RG_HECHO=['Presentado','Cargado','Pagado','Aplicado'];
const RG_MODELOS=['303','111','115','123','349','390','190','180','193','347','200','202','036/037'];
const rgPers=e=>perList(e,presYear(e)).concat(['Anual']);
const rgPerN=p=>p==='Anual'?'Anual':perName(p);
const RG={
 liq:{t:'Liquidaciones a presentar',d:'Todas las empresas',todas:1,cols:[rgC('modelo','Modelo','sel',RG_MODELOS),rgC('periodo','Periodo','sel',rgPers),rgC('importe','Importe','eur'),rgC('vencimiento','Vencimiento','date'),rgC('estado','Estado','sel',RG_EST)]},
 venc:{t:'Pagos domiciliados',d:'Todas las empresas',todas:1,cols:[rgC('modelo','Modelo','sel',RG_MODELOS),rgC('periodo','Periodo','sel',rgPers),rgC('importe','Importe','eur'),rgC('fecha','Fecha de cargo','date'),rgC('banco','Banco / cuenta'),rgC('estado','Estado','sel',['Pendiente','Cargado'])]},
 iloc:{t:'Impuestos locales',d:'IBI · IAE · IVTM',ej:0,cols:[rgC('impuesto','Impuesto','sel',['IBI','IAE','IVTM','Vados','Basura','Otros']),rgC('municipio','Municipio'),rgC('per','Periodo'),rgC('objeto','Objeto tributario'),rgC('importe','Importe','eur'),rgC('vencimiento','Fecha límite','date'),rgC('fecha_pago','Fecha de pago','date'),rgC('estado','Estado','sel',['Pendiente','Pagado']),rgC('ref','Id. recibo'),rgC('archivo','PDF','arch')]},
 dua:{t:'DUA-H1',d:'Importaciones · IVA diferido',cols:[rgC('fecha','Fecha','date'),rgC('dua','Nº DUA'),rgC('proveedor','Proveedor'),rgC('base','Base','eur'),rgC('iva','IVA diferido','eur'),rgC('estado','Estado','sel',['Pendiente','Aplicado']),rgC('archivo','Archivo','arch')]},
 otros:{t:'Otros documentos',d:'Archivos de la empresa sin clasificar',ej:0,cols:[rgC('nombre','Documento'),rgC('cargado','Cargado el','date'),rgC('archivo','Archivo','arch')]},
 trl:{t:'Titularidad real',d:'Titulares reales',ej:0,cols:[rgC('nombre','Titular real'),rgC('nif','NIF'),rgC('pct','% titularidad','num'),rgC('tipo','Tipo','sel',['Directa','Indirecta','Control']),rgC('fecha','Desde','date')]},
 acc:{t:'Organigrama',d:'Socios y participadas',ej:0,cols:[rgC('relacion','Relación','sel',['Socio','Participada']),rgC('nombre','Nombre'),rgC('nif','NIF'),rgC('pct','% capital','num'),rgC('notas','Notas')]},
 rmesc:{t:'Escrituras',d:'Notariales',ej:0,cols:[rgC('fecha','Fecha','date'),rgC('notario','Notario'),rgC('protocolo','Nº protocolo'),rgC('tipo','Tipo'),rgC('desc','Descripción'),rgC('archivo','Archivo','arch')]}
};
/* documentos por ejercicio: cada uno con sus huecos de archivo */
const RGD_COM=[['instancia','Instancia'],['acuse','Acuse de entrada'],['nota','Nota de despacho'],['asiento','Asiento']];
const RGD={
 rmca:{t:'Cuentas anuales',d:'Depósito en el Registro',h:[['cuentas','Cuentas anuales depositadas'],['cert','Certificación del acta de la junta'],['acta','Acta de aprobación de cuentas'],['informe','Informe de auditoría'],['gestion','Informe de gestión'],['memoria','Memoria'],['acuse','Acuse de entrada'],['nota','Nota de despacho']]},
 rmactas:{t:'Actas',d:'Libro de actas',h:[['libro','Libro de actas'],...RGD_COM]},
 rmsocios:{t:'Socios',d:'Libro registro de socios',h:[['libro','Libro registro de socios'],['escritura','Escritura o contrato de compraventa'],['titular','Titularidad real'],...RGD_COM.slice(0,3)]},
 rmlibros:{t:'Libros',d:'Libros contables',h:[['diario','Libro diario'],['mayor','Libro mayor'],['sys','Balance de sumas y saldos'],['bsit','Balance de situación'],...RGD_COM]}
};
const RM_DATOS=[['nif','NIF'],['irus','IRUS'],['cnae','CNAE'],['registro','Registro Mercantil de'],['tomo','Tomo'],['folio','Folio'],['hoja','Hoja'],['inscripcion','Inscripción'],['constitucion','Fecha de constitución','date'],['capital','Capital social'],['ejercicio_social','Ejercicio social'],['domicilio','Domicilio social'],['objeto','Objeto social','area']];
const rgF=d=>d?String(d).split('-').reverse().join('/'):'';
const rgOpts=(c,e)=>typeof c.o==='function'?c.o(e):c.o;
const rgInp=(c,v,e)=>c.t==='sel'?'<select data-rgf="'+c.k+'"><option value=""></option>'+rgOpts(c,e).map(o=>'<option value="'+esc(o)+'"'+(o===v?' selected':'')+'>'+esc(c.k==='periodo'?rgPerN(o):o)+'</option>').join('')+'</select>'
 :c.t==='arch'?'<input type="file" data-rgf="'+c.k+'">'+(v?'<br><span class="mut">'+esc(v.nombre)+'</span>':'')
 :c.t==='area'?'<textarea data-rgf="'+c.k+'" rows="2" style="width:100%">'+esc(v??'')+'</textarea>'
 :'<input data-rgf="'+c.k+'" type="'+(c.t==='date'?'date':c.t==='eur'||c.t==='num'?'number':'text')+'"'+(c.t==='eur'?' step="0.01"':c.t==='num'?' step="any"':'')+' value="'+esc(v??'')+'"'+(c.t==='date'?'':' style="width:'+(c.t==='text'?'150':'110')+'px"')+'>';
const rgCelda=(c,v)=>c.t==='eur'?'<td>'+(v==null||v===''?'':fmt(v))+'</td>':c.t==='date'?'<td>'+esc(rgF(v))+'</td>'
 :c.t==='arch'?'<td>'+(v?'<button data-rg="abrir" data-f="'+esc(v.id)+'" data-n="'+esc(v.nombre)+'">'+esc(v.nombre)+'</button>':'')+'</td>'
 :c.k==='estado'?'<td>'+(v?'<span class="bd '+(RG_HECHO.includes(v)?'g':'r')+'">'+esc(v)+'</span>':'')+'</td>'
 :c.k==='periodo'?'<td>'+esc(v?rgPerN(v):'')+'</td>':'<td class="'+(c.t==='num'?'':'l')+'">'+esc(v??'')+'</td>';
/* filas de un tipo: de la empresa abierta o, si es «todas», de todas las empresas */
function rgFilas(tp,e0){const c=RG[tp],y=presYear(e0),out=[];
 for(const e of c.todas?db.emp:[e0])for(const r of(e.reg||[]))if(r.tp===tp&&(c.ej===0||r.ej===y))out.push({e,r});
 const k=x=>x.r.d.fecha||x.r.d.vencimiento||x.r.d.periodo||x.r.d.nombre||'';return out.sort((a,b)=>String(k(a)).localeCompare(String(k(b))))}
function vRgLista(e0,tp,nota){const c=RG[tp],F=rgFilas(tp,e0),ed=ui.rgEd&&ui.rgEd.tp===tp?ui.rgEd:null,cur=ed&&ed.id?F.find(x=>x.r.id===ed.id):null,d=cur?cur.r.d:{};
 const form='<div id="rgForm" class="row" style="flex-wrap:wrap;gap:10px;margin:0 0 12px;align-items:flex-end">'+(c.todas?'<label>Empresa<br><select data-rgf="__emp">'+db.emp.map(x=>'<option value="'+x.id+'"'+((cur?cur.e.id:e0.id)===x.id?' selected':'')+'>'+esc(x.nombre)+'</option>').join('')+'</select></label>':'')
  +c.cols.map(k=>'<label>'+esc(k.l)+'<br>'+rgInp(k,d[k.k],cur?cur.e:e0)+'</label>').join('')+'<button data-rg="guardar" data-tp="'+tp+'">'+(cur?'Guardar cambios':'Añadir')+'</button>'+(cur?'<button data-rg="cancelar">Cancelar</button>':'')+'</div>';
 const filas=F.map(({e,r})=>'<tr>'+(c.todas?'<td class="l">'+esc(e.nombre)+'</td>':'')+c.cols.map(k=>rgCelda(k,r.d[k.k])).join('')+'<td style="white-space:nowrap"><button data-rg="edit" data-tp="'+tp+'" data-id="'+r.id+'">Editar</button> <button data-rg="del" data-id="'+r.id+'" data-e="'+e.id+'">Borrar</button></td></tr>').join('');
 const cab=(c.todas?[['Empresa','l']]:[]).concat(c.cols.map(k=>[k.l,k.t==='eur'||k.t==='num'?'':'l']),['']);
 return ngTop(e0,c.t.toUpperCase(),c.d)+ngNota(nota||'Registros escritos a mano, guardados solo en este equipo.'+(c.ej===0?'':' Se ven los del ejercicio '+presYear(e0)+'.'))
  +ngCaja(cur?'Editar registro':'Nuevo registro',form)+ngCaja(c.t+' · '+F.length,F.length?tablaRes(cab,filas):'<div class="mut">Sin registros.</div>')+'</div>'}
/* documentos por ejercicio: un archivo por hueco */
const rgDocs=(e,id)=>(e.rgdoc||{})[id+'|'+presYear(e)]||{};
function vRgDocs(e,id){const c=RGD[id],D=rgDocs(e,id);
 const filas=c.h.map(([k,n])=>'<tr><td class="l">'+esc(n)+'</td><td class="l">'+(D[k]?'<button data-rg="abrir" data-f="'+esc(D[k].id)+'" data-n="'+esc(D[k].nombre)+'">'+esc(D[k].nombre)+'</button> <span class="mut">'+esc(pdfMB(D[k].tam))+'</span>':'<span class="mut">Sin archivo</span>')+'</td><td style="white-space:nowrap"><input type="file" data-rgdoc="'+id+'|'+k+'" style="max-width:190px">'+(D[k]?' <button data-rg="quitardoc" data-doc="'+id+'|'+k+'">Quitar</button>':'')+'</td></tr>').join('');
 return ngTop(e,c.t.toUpperCase(),c.d)+ngNota('Un archivo por documento y ejercicio ('+presYear(e)+'). Se guardan solo en este equipo, cifrados como el resto de los datos.')
  +ngCaja(c.t,tablaRes([['Documento','l'],['Archivo','l'],'Subir'],filas))+'</div>'}
/* ficha de datos registrales */
function vRmDatos(e){const D=e.rmdatos||{};
 const form='<div id="rgForm" class="row" style="flex-wrap:wrap;gap:10px;align-items:flex-end">'+RM_DATOS.map(([k,l,t])=>'<label'+(t==='area'?' style="flex-basis:100%"':'')+'>'+esc(l)+'<br>'+rgInp(rgC(k,l,t),D[k],e)+'</label>').join('')+'<button data-rg="ficha">Guardar datos</button></div>';
 return ngTop(e,'DATOS REGISTRALES','NIF, IRUS, CNAE, Registro')+ngNota('Datos de la inscripción de la sociedad en el Registro Mercantil. Se guardan solo en este equipo.')+ngCaja('Ficha registral',form)+'</div>'}
async function rgArchivar(f){const buf=await f.arrayBuffer(),id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await Almacen.guardarArchivo(id,buf);return{id,nombre:f.name,tam:f.size}}
Acc.on('click',async ev=>{const t=ev.target.closest&&ev.target.closest('[data-rg]');if(!t)return;const e=E();if(!e)return;const a=t.dataset.rg;
 if(a==='edit'){ui.rgEd={tp:t.dataset.tp,id:t.dataset.id};render();return}
 if(a==='cancelar'){ui.rgEd=null;render();return}
 if(a==='abrir'){const b=await Almacen.leerArchivo(t.dataset.f);if(!b){alert('No se encuentra el archivo en este equipo (¿se limpiaron los datos del navegador?).');return}
  const n=t.dataset.n||'',pdf=/\.pdf$/i.test(n),url=URL.createObjectURL(new Blob([b],{type:pdf?'application/pdf':'application/octet-stream'}));
  if(pdf)window.open(url,'_blank');else{const l=document.createElement('a');l.href=url;l.download=n;l.click()}setTimeout(()=>URL.revokeObjectURL(url),60000);return}
 if(a==='del'){const ow=db.emp.find(x=>x.id===t.dataset.e),r=ow&&(ow.reg||[]).find(x=>x.id===t.dataset.id);if(!r||!confirm('¿Borrar el registro y sus archivos?'))return;
  for(const v of Object.values(r.d))if(v&&v.id)await Almacen.borrarArchivo(v.id);ow.reg=ow.reg.filter(x=>x!==r);ui.rgEd=null;save();render();return}
 if(a==='guardar'){const tp=t.dataset.tp,c=RG[tp],ed=ui.rgEd&&ui.rgEd.tp===tp?ui.rgEd:null,g=k=>document.querySelector('#rgForm [data-rgf="'+k+'"]');
  const emp0=c.todas?db.emp.find(x=>x.id===g('__emp').value):e;let ow=null,it=null;
  if(ed&&ed.id)for(const x of db.emp){const f=(x.reg||[]).find(r=>r.id===ed.id);if(f){ow=x;it=f}}
  const d={};for(const k of c.cols){const el=g(k.k);if(!el)continue;
   if(k.t==='arch'){const f=el.files&&el.files[0],old=it&&it.d[k.k];if(f){d[k.k]=await rgArchivar(f);if(old)await Almacen.borrarArchivo(old.id)}else if(old)d[k.k]=old}
   else if(k.t==='eur'||k.t==='num')d[k.k]=el.value===''?null:parseFloat(el.value);else d[k.k]=el.value}
  if(!Object.values(d).some(v=>v!==''&&v!=null)){alert('Rellena al menos un campo.');return}
  if(it){it.d=d;if(ow!==emp0){ow.reg=ow.reg.filter(x=>x!==it);(emp0.reg??=[]).push(it)}}
  else(emp0.reg??=[]).push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),tp,ej:c.ej===0?null:presYear(e),d});
  ui.rgEd=null;save();render();return}
 if(a==='ficha'){const D={};for(const[k]of RM_DATOS){const el=document.querySelector('#rgForm [data-rgf="'+k+'"]');if(el)D[k]=el.value}e.rmdatos=D;save();render();return}
 if(a==='quitardoc'){const[id,k]=t.dataset.doc.split('|'),D=(e.rgdoc||{})[id+'|'+presYear(e)];if(D&&D[k]&&confirm('¿Quitar este archivo? Se borra de este equipo.')){await Almacen.borrarArchivo(D[k].id);delete D[k];save();render()}}});
Acc.on('change',async ev=>{const t=ev.target;if(!t||!t.dataset)return;const e=E();if(!e)return;
 if(t.dataset.rgdoc&&t.files&&t.files[0]){const[id,k]=t.dataset.rgdoc.split('|'),key=id+'|'+presYear(e),D=((e.rgdoc??={})[key]??={}),f=t.files[0],old=D[k];D[k]=await rgArchivar(f);if(old)await Almacen.borrarArchivo(old.id);save();render();return}
 if(t.dataset.rgpais!==undefined){(e.terc??={})[t.dataset.rgpais]={pais:t.value};save();render();return}
 if(t.id==='rgPaisF'){ui.rgPais=t.value;render()}});

/* ================= Información tributaria (lo que falta de ContaGestión) ================= */
const INFO_TRIB=['Liquidaciones a presentar','Pagos domiciliados','Calendario fiscal','Avisos de vencimientos','Otros documentos'];
/* cada una es un módulo de la barra de la izquierda (área Empresa) */
nuevoMod('Liquidaciones a presentar',['Liquidaciones a presentar'],e=>vRgLista(e,'liq'));nuevoMod('Pagos domiciliados',['Pagos domiciliados'],e=>vRgLista(e,'venc'));nuevoMod('Calendario fiscal',['Calendario fiscal'],e=>vCalFiscal(e));nuevoMod('Avisos de vencimientos',['Avisos de vencimientos'],e=>vAvisos(e));nuevoMod('Otros documentos',['Otros documentos'],e=>vRgLista(e,'otros'));

/* ================= Registro Mercantil: las pestañas de ContaGestión ================= */
const RM_TABS=['Datos registrales','Titularidad real','Organigrama','Cuentas anuales','Escrituras','Actas','Socios','Libros','Plazos registrales'];
nuevoMod('Registro Mercantil',RM_TABS,(e,t)=>[vRmDatos,e=>vRgLista(e,'trl'),e=>vRgLista(e,'acc'),e=>vRgDocs(e,'rmca'),e=>vRgLista(e,'rmesc'),e=>vRgDocs(e,'rmactas'),e=>vRgDocs(e,'rmsocios'),e=>vRgDocs(e,'rmlibros'),e=>vObl(e,['mercantil','contable'],'PLAZOS REGISTRALES','Libros y depósito de cuentas')][t](e));

/* ================= Proveedores: clientes y proveedores con su país, sacados de los libros de IVA ================= */
const RG_PAIS={ES:'España',PT:'Portugal',FR:'Francia',DE:'Alemania',IT:'Italia',NL:'Países Bajos',BE:'Bélgica',LU:'Luxemburgo',IE:'Irlanda',AT:'Austria',GR:'Grecia',FI:'Finlandia',SE:'Suecia',DK:'Dinamarca',PL:'Polonia',CZ:'Chequia',SK:'Eslovaquia',HU:'Hungría',RO:'Rumanía',BG:'Bulgaria',HR:'Croacia',SI:'Eslovenia',EE:'Estonia',LV:'Letonia',LT:'Lituania',MT:'Malta',CY:'Chipre',GB:'Reino Unido',XI:'Irlanda del Norte',CH:'Suiza',NO:'Noruega',US:'Estados Unidos',CA:'Canadá',MX:'México',BR:'Brasil',AR:'Argentina',CL:'Chile',CO:'Colombia',PE:'Perú',MA:'Marruecos',DZ:'Argelia',TN:'Túnez',EG:'Egipto',TR:'Turquía',CN:'China',HK:'Hong Kong',IN:'India',JP:'Japón',KR:'Corea del Sur',SA:'Arabia Saudí',AE:'Emiratos Árabes',IL:'Israel',RU:'Rusia',UA:'Ucrania',ZA:'Sudáfrica',AU:'Australia'};
const rgEsNifEsp=n=>/^[0-9]{8}[A-Z]$/.test(n)||/^[XYZKLM][0-9]{7}[A-Z]$/.test(n)||/^[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J]$/.test(n);
/* país deducido del NIF: NIF español → ES; prefijo de dos letras → ese país */
const rgPaisNif=nif=>{const n=String(nif||'').toUpperCase().replace(/[\s.\-/]/g,'');if(!n)return'';if(rgEsNifEsp(n))return'ES';const p=n.slice(0,2);return/^[A-Z]{2}$/.test(p)?(p==='EL'?'GR':p):''};
function rgTerceros(e,lado){const y=presYear(e),M=new Map(),T=e.terc||{};
 for(const l of(e.libro||[])){if(l.libro!==lado||String(mes(l.fecha)).slice(0,4)!==String(y)||/^(R\.)?I\./.test(l.codigo||''))continue;
  const k=String(l.nif||'').toUpperCase().replace(/[\s.\-/]/g,'')||'SIN NIF|'+(l.tercero||''),g=M.get(k)||M.set(k,{k,nif:l.nif||'',nombre:l.tercero||'',n:0,base:0,cuota:0,ult:''}).get(k);
  g.n++;g.base+=num(l.base);g.cuota+=num(l.cuota);if(String(l.fecha)>String(g.ult))g.ult=l.fecha}
 return[...M.values()].map(g=>({...g,base:ngR(g.base),cuota:ngR(g.cuota),pais:(T[g.k]&&T[g.k].pais)||rgPaisNif(g.nif),manual:!!(T[g.k]&&T[g.k].pais)})).sort((a,b)=>b.base-a.base)}
function vTerceros(e,lado){const y=presYear(e),R=rgTerceros(e,lado),nom=lado==='R'?'Clientes':'Proveedores',f=ui.rgPais||'',paises=[...new Set(R.map(x=>x.pais).filter(Boolean))].sort(),L=f?R.filter(x=>f==='-'?!x.pais:x.pais===f):R;
 const sel=p=>'<select data-rgpais="'+esc(p.k)+'"><option value=""></option>'+Object.entries(RG_PAIS).map(([c,n])=>'<option value="'+c+'"'+(c===p.pais?' selected':'')+'>'+c+' · '+n+'</option>').join('')+(p.pais&&!RG_PAIS[p.pais]?'<option value="'+esc(p.pais)+'" selected>'+esc(p.pais)+'</option>':'')+'</select>';
 const filas=L.map(x=>'<tr><td class="l">'+esc(x.nif)+'</td><td class="l">'+esc(x.nombre)+'</td><td class="l">'+sel(x)+(x.manual?' <span class="bd y">a mano</span>':'')+'</td><td>'+x.n+'</td><td>'+fmt(x.base)+'</td><td>'+fmt(x.cuota)+'</td><td>'+esc(fes(x.ult))+'</td></tr>').join('');
 return ngTop(e,nom.toUpperCase(),'Listado con país')+ngNota('Salen de las líneas del libro de IVA '+(lado==='R'?'repercutido':'soportado')+' del ejercicio '+y+' (sin retenciones), agrupadas por NIF. El país se deduce del NIF (español → España; prefijo de dos letras → ese país) y se puede corregir a mano.')
  +'<div class="row" style="margin:0 18px 8px;gap:10px;align-items:center"><b>País</b><select id="rgPaisF"><option value="">Todos</option><option value="-"'+(f==='-'?' selected':'')+'>Sin país</option>'+paises.map(p=>'<option value="'+p+'"'+(p===f?' selected':'')+'>'+p+' · '+esc(RG_PAIS[p]||'')+'</option>').join('')+'</select><span class="mut">'+L.length+' de '+R.length+' '+nom.toLowerCase()+'</span></div>'
  +ngCaja(nom,L.length?tablaRes([['NIF','l'],[nom==='Clientes'?'Cliente':'Proveedor','l'],['País','l'],'Líneas','Base','Cuota','Última factura'],filas):'<div class="mut">No hay líneas de '+(lado==='R'?'repercutido':'soportado')+' en '+y+'.</div>')+'</div>'}
nuevoMod('Proveedores',['Clientes','Proveedores'],(e,t)=>vTerceros(e,t===0?'R':'S'));

/* ================= Seguridad Social: lo de Nóminas y Conciliación laboral + Control de nóminas ================= */
const SS_TABS=['Nóminas','Resumen anual','Conciliación laboral','Control de nóminas','Obligaciones laborales'];
function vCnom(e){const y=presYear(e),PL=perList(e,y),mm=i=>y+'-'+String(i+1).padStart(2,'0'),N=Array.from({length:12},(_,i)=>(e.nom||{})[mm(i)]||null),hay=N.some(Boolean);
 const g=(x,k)=>x?(nomVal(x,k)||0):0,base=x=>x?g(x,'dev')+g(x,'ind'):null,r=ngR;
 const n=v=>v==null||isNaN(v)?'—':fmt(r(v)),pc=v=>v==null||!isFinite(v)?'—':(v*100).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})+' %';
 const dd=(a,b)=>a==null||b==null?'<td class="mut">—</td>':cuadra(a-b,'nominas')?'<td><span class="bd g">✓</span></td>':'<td class="rd">'+fmt(r(a-b))+'</td>';
 const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const pers=PL.map(p=>{const m=/-T(\d)$/.exec(p);return{p,l:perName(p),ix:m?[0,1,2].map(i=>(+m[1]-1)*3+i):[+p.slice(5)-1]}});
 let f1='';for(const{p,l,ix}of pers){const xs=ix.map(i=>N[i]).filter(Boolean),b=xs.length?r(xs.reduce((s,x)=>s+base(x),0)):null,rr=xs.length?r(xs.reduce((s,x)=>s+g(x,'irpf'),0)):null,pb=presV(e,'111',p,'base'),pr=presV(e,'111',p,'retN');
  if(b==null&&pb===undefined)continue;f1+='<tr><td class="l">'+esc(l)+'</td><td>'+n(b)+'</td><td>'+n(pb)+'</td>'+dd(b,pb)+'<td>'+n(rr)+'</td><td>'+n(pr)+'</td>'+dd(rr,pr)+'<td>'+(b?pc(rr/b):'—')+'</td></tr>'}
 const anual=k=>r(N.reduce((s,x)=>s+g(x,k),0)),sumP=c=>r(pers.reduce((s,{p})=>s+(+presV(e,'111',p,c)||0),0)),b190=presV(e,'190',String(y),'base'),r190=presV(e,'190',String(y),'retN');
 const bEsp=r(anual('dev')+anual('ind')+sumP('baseP')),rEsp=r(anual('irpf')+sumP('retP'));
 const R=MESES_ES.map((m,i)=>({m:cap(m),x:N[i]})).filter(o=>o.x).map(({m,x})=>{const b=base(x)||0,s=g(x,'dev');return{m,tI:b?g(x,'irpf')/b:null,tS:s?g(x,'tss')/s:null,sT:s?g(x,'dto')/s:null,coste:r(s+g(x,'ind')+g(x,'tss'))}});
 const al=[];R.forEach((q,i)=>{const a=R[i-1];
  if(q.tS!=null&&q.tS<0.25)al.push(q.m+': Seguridad Social de la empresa '+pc(q.tS)+' del salario (normal ≈ 30 %): ¿bonificaciones, bases máximas, IT o error de la gestoría?');
  if(a){if(q.tI!=null&&a.tI!=null&&Math.abs(q.tI-a.tI)>0.03)al.push(q.m+': el tipo medio de IRPF pasa de '+pc(a.tI)+' a '+pc(q.tI)+' (revisar regularizaciones, altas/bajas o paga extra)');
   if(a.coste&&Math.abs(q.coste-a.coste)/a.coste>0.2)al.push(q.m+': el coste de personal varía '+pc((q.coste-a.coste)/a.coste)+' frente a '+a.m+' ('+n(a.coste)+' → '+n(q.coste)+')')}});
 const f4=R.map(q=>'<tr><td class="l">'+esc(q.m)+'</td><td>'+pc(q.tI)+'</td><td>'+pc(q.tS)+'</td><td>'+pc(q.sT)+'</td><td>'+n(q.coste)+'</td></tr>').join('');
 return ngTop(e,'CONTROL DE NÓMINAS','Cuadrante · 111 · 190 · ratios')
  +ngNota('Control de lo cargado en Nóminas frente al 111 y al 190 de Presentados. Base sujeta = devengado − kilometraje − dietas (exentos); las indemnizaciones se toman como sujetas. ✓ = cuadra ('+margenTxt('nominas')+').'+(hay?'':' <b>No hay nóminas de '+y+': cárgalas en Nóminas.</b>'))
  +ngCaja('1 · Cuadrante frente al modelo 111 (rendimientos del trabajo) · '+y,f1?tablaRes([[pers.length===4?'Trimestre':'Mes','l'],'Base cuadrante','111 percepciones [02+05]','Dif.','IRPF cuadrante','111 retenciones [03+06]','Dif.','Tipo medio'],f1):'<div class="mut">Sin datos.</div>')
  +ngCaja('2 · Cuadrante frente al modelo 190 · '+y,tablaRes([['Concepto','l'],'Cuadrante + profesionales 111','Modelo 190','Dif.'],'<tr><td class="l">Percepciones</td><td>'+n(hay?bEsp:null)+'</td><td>'+n(b190)+'</td>'+dd(hay?bEsp:null,b190)+'</tr><tr><td class="l">Retenciones</td><td>'+n(hay?rEsp:null)+'</td><td>'+n(r190)+'</td>'+dd(hay?rEsp:null,r190)+'</tr>'))
  +ngCaja('3 · Ratios del cuadrante',f4?tablaRes([['Mes','l'],'Tipo medio IRPF','SS empresa / salario','SS trabajador / salario','Coste de personal'],f4):'<div class="mut">Sin datos.</div>')
  +(al.length?ngCaja('Alertas','<ul style="margin:6px 18px">'+al.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>','border-color:#b07d00;background:#fff6cf'):'')+'</div>'}
nuevoMod('Seguridad Social',SS_TABS,(e,t)=>[vNominas,vNomAnual,vConcLab,vCnom,e=>vObl(e,['laboral'],'OBLIGACIONES LABORALES','RLC/RNT y nóminas')][t](e));
