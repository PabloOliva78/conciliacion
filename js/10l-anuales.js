/* ===== Resúmenes anuales 180 · 190 · 193 (copiados de ContaGestión): por perceptor, mes a mes (o trimestre a trimestre) y total del año ===== */
const RA={
 190:{tit:'Modelo 190 · Resumen anual de retenciones del trabajo y actividades económicas',m:'111',g:'m111',cmp:'casilla 28 del 111',
  grupos:[{tit:'RENDIMIENTOS DEL TRABAJO',codes:[['I.NM',null,'A']]},{tit:'RENDIMIENTOS DE ACTIVIDADES ECONÓMICAS',codes:[['I.PR.GN',15,'G'],['I.PR.PRA',7,'G'],['I.PR.SR',1,'H']]}],
  nota:'Claves de percepción: A trabajo por cuenta ajena, G actividades profesionales, H actividades agrícolas y ganaderas (el 1 % es el de engorde de porcino y avicultura). No se ponen subclaves: confírmalas antes de presentar.'},
 180:{tit:'Modelo 180 · Resumen anual de retenciones por arrendamiento de inmuebles urbanos',m:'115',g:'m115',cmp:'casilla 03 del 115',
  grupos:[{tit:'RENDIMIENTOS CAPITAL INMOBILIARIO',codes:[['I.ALQ',19,'']]}],
  nota:'El 180 pide además, por cada arrendador, la referencia catastral y la situación del inmueble. Esos datos no vienen en el libro de IVA: añádelos al presentarlo.'},
 193:{tit:'Modelo 193 · Resumen anual de retenciones del capital mobiliario',m:'123',g:'m123',cmp:'casilla 09 del 123',
  grupos:[{tit:'RENDIMIENTOS CAPITAL MOBILIARIO · Intereses',codes:[['I.INT',19,'']]},{tit:'RENDIMIENTOS CAPITAL MOBILIARIO · Dividendos',codes:[['I.DV',19,''],['I.DV.E',0,'']]}],
  nota:'Los dividendos exentos (I.DV.E) se muestran aparte y sin retención. El 193 pide también la naturaleza, la clave y otros datos del perceptor que no vienen en el libro.'}};
/* inmueble de cada factura de alquiler según arrendador y nº de factura (180) */
const RA_INM={T:{nom:'Torre Cautiva - Sede',ref:'7723401VG4172D0001IR'},A:{nom:'Nueva Nave Sevilla',ref:'4817003TG3341N0001JF'},L:{nom:'Local Nueva Sede',ref:'7723401VG4172D0120QB'},PROF:{nom:'Nave Profitegra',ref:'3540127VG3034S0000PP'},SEV:{nom:'Nave Sevilla',ref:'4610014TG3341S0001QX'}};
const raNorm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function raInmueble(l){const nom=raNorm(l.tercero),fac=String(l.factura??'').trim().toUpperCase();
 if(/herogra/.test(nom)&&fac.startsWith('A/'))return RA_INM.SEV;if(/alientagr/.test(nom))return RA_INM[fac.charAt(0)]||null;if(/inverprode/.test(nom))return RA_INM.PROF;return null}
/* retención presentada del periodo, para comprobar el resumen contra el modelo mensual */
function raPresentado(e,k,p){const c=k===190?['retN','retP']:['ret'],v=ngPres(e,RA[k].m,p,c);return v}
function raDatos(e,k,y){const A=RA[k],ps=perList(e,y),G=RA[k].g;
 const m=ps.map(p=>{const L=(e.libro||[]).filter(r=>enPeriodo(r,p)&&CODES[r.codigo]?.g===GRUPO_RET[G]).map(r=>({...r,ret:ngR(-num(r.cuota)),base:num(r.base)})),
  N=k===190?ngNomP(e,p):[],nom=N.length?{s:ngR(N.reduce((s,x)=>s+num(x.dev),0)),r:ngR(N.reduce((s,x)=>s+num(x.irpf),0))}:null;return{p,L,nom,n:L.length+(nom?1:0),cmp:raPresentado(e,k,p)}});
 const usarNom=k===190&&m.some(x=>x.nom),todas=m.flatMap(x=>x.L),avisos=[];
 const conD=m.filter(x=>x.n).length;if(conD<ps.length)avisos.push('Hay datos de '+conD+' de '+ps.length+(e.cfg&&e.cfg.tipo==='gran'?' meses':' trimestres')+'. Carga el libro de soportado del resto.');
 const sinNif=todas.filter(l=>!l.nif).length;if(sinNif)avisos.push(sinNif+' línea(s) sin NIF: el perceptor se identifica por el nombre y así no se puede presentar');
 const listados=new Set(A.grupos.flatMap(g=>g.codes.map(x=>x[0]))),otros=todas.filter(l=>!listados.has(l.codigo)),grupos=A.grupos.map(g=>({tit:g.tit,codes:g.codes}));
 if(otros.length){grupos.push({tit:'OTRAS RETENCIONES ASIGNADAS A ESTE MODELO',codes:[...new Set(otros.map(l=>l.codigo))].map(x=>[x,null,''])});avisos.push('Hay retenciones con códigos fuera de la lista de este modelo (se muestran aparte): '+[...new Set(otros.map(l=>l.codigo||'(sin código)'))].join(', '))}
 if(usarNom)avisos.unshift('Rendimientos del trabajo desde la pestaña Nóminas: base = total devengado y retención = IRPF de cada mes. Las líneas I.NM del libro no se suman para no contar dos veces');
 avisos.push('Los perceptores se agrupan por NIF. Se usan las líneas con retención asignadas a este modelo.');
 return{k,A,ps,m,todas,grupos,usarNom,avisos,y}}
/* filas: cada una trae g(x) = {base,cuota} para el periodo x */
function raFilas(D){const k=D.k,F=[],sumL=ls=>({base:ngR(ls.reduce((s,l)=>s+l.base,0)),cuota:ngR(ls.reduce((s,l)=>s+l.ret,0))}),nomV=x=>x.nom?{base:x.nom.s,cuota:x.nom.r}:{base:0,cuota:0};
 D.grupos.forEach(g=>{if(k!==180){F.push({sec:g.tit});if(k===190)F.push({gap:true})}g.codes.forEach(([cod,tipo,clave])=>{
  if(cod==='I.NM'&&D.usarNom){if(k!==190)F.push({txt:'Nóminas de la gestoría',cab:true});F.push({txt:'Total devengado e IRPF (pestaña Nóminas)',nif:'',clave,g:nomV});F.push({txt:'Total rendimientos del trabajo',sub:true,g:nomV});if(k===190)F.push({gap:true});return}
  const ls=D.todas.filter(l=>l.codigo===cod),pers=[...new Map(ls.map(l=>[l.nif||'(sin NIF) '+l.tercero,l.tercero])).entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1])));
  if(k!==180&&k!==190)F.push({txt:cod+(tipo!==null?' · '+tipo+' %':''),cab:true});
  pers.forEach(([nif,nom])=>{const dePer=l=>l.codigo===cod&&(l.nif||'(sin NIF) '+l.tercero)===nif;
   if(k===180){const inms=[...new Map(ls.filter(dePer).map(l=>{const i=raInmueble(l);return[i?i.ref:'',i]})).entries()].sort((a,b)=>a[0].localeCompare(b[0]));
    inms.forEach(([ref,i])=>F.push({txt:nom+' · '+(i?i.nom+' · Ref. catastral '+ref:'inmueble sin identificar'),nif,clave,g:x=>sumL(x.L.filter(l=>dePer(l)&&((raInmueble(l)||{}).ref||'')===ref))}));return}
   F.push({txt:nom,nif,clave,g:x=>sumL(x.L.filter(dePer))})});
  if(!pers.length)F.push({txt:'(sin perceptores en el ejercicio)',vacia:true,g:()=>({base:0,cuota:0})});
  if(k!==180){F.push({txt:'Total '+cod+(k===190&&tipo!==null?' · '+tipo+' %':''),sub:true,g:x=>sumL(x.L.filter(l=>l.codigo===cod))});if(k===190)F.push({gap:true})}})});
 F.push({txt:'TOTAL MODELO '+k,verde:true,g:x=>{if(!D.usarNom)return sumL(x.L);const s=sumL(x.L.filter(l=>l.codigo!=='I.NM')),v=nomV(x);return{base:ngR(s.base+v.base),cuota:ngR(s.cuota+v.cuota)}}});
 const sinNom=l=>!D.usarNom||l.codigo!=='I.NM';
 F.push({txt:D.usarNom?'Nº de perceptores (sin contar los trabajadores de nóminas)':'Nº de perceptores',cnt:true,g:x=>({base:new Set(x.L.filter(sinNom).map(l=>l.nif||l.tercero)).size,cuota:null}),anualN:new Set(D.todas.filter(sinNom).map(l=>l.nif||l.tercero)).size});
 F.push({txt:'Comprobación: '+D.A.cmp,cmp:true,g:x=>({base:null,cuota:x.cmp})});return F}
function vAnual(e,k){const y=presYear(e),D=raDatos(e,k,y),F=raFilas(D),tot=F.find(r=>r.verde),trim=D.ps.length===4;
 if(!D.m.some(x=>x.n))return ngTop(e,RA[k].tit.split(' · ')[0].toUpperCase(),'Resumen anual por perceptor')+ngNota('Sin datos: carga el libro de IVA soportado (y las nóminas para el 190) de '+y+'.')+'</div>';
 const desc=D.ps.filter((p,i)=>{const c=D.m[i].cmp;return D.m[i].n&&c!=null&&Math.abs(tot.g(D.m[i]).cuota-c)>.01}).map(p=>perName(p).replace(' '+y,'').toLowerCase());
 if(desc.length)D.avisos.unshift('El total no cuadra con la '+D.A.cmp+' en: '+desc.join(', '));
 const cols=D.ps.map(p=>perName(p).replace(' '+y,'')).concat(['Año '+y]),sumAnual=(r,c)=>ngR(D.ps.reduce((s,_,i)=>s+(D.m[i].n?(r.g(D.m[i])[c]||0):0),0)),nPer=(F.find(r=>r.cnt)||{}).anualN;
 const cab=[['Perceptor','l'],['NIF','l'],['Clave','l']];cols.forEach(c=>{cab.push(c+' · Base');cab.push(c+' · Retención')});
 const num0=v=>v==null||Math.abs(v)<.005?'-':fmt(v);
 const iDat=F.findIndex(r=>!r.sec&&!r.cab&&!r.gap),iTot=F.findIndex(r=>r.verde),VD=' background:#e4f5ec;border-top:2px solid #188038;border-bottom:2px solid #188038;font-weight:700;',CM=' background:#fff6cf;border-top:2px solid #f2c200;border-bottom:2px solid #f2c200;';
 /* cada mes (Base + Retención) es una zona verde con borde y relleno tenue desde el primer perceptor hasta el total; el año, lo mismo en rojo */
 const caja=(i,j,esAno)=>{if(i<iDat||i>iTot)return '';const c=esAno?'#d93025':'#188038',f=esAno?'#fdecea':'#eef8f2',izq=esAno?j===0:j%2===0,der=esAno?j===1:j%2===1;return 'background:'+f+';'+(izq?'border-left:2px solid '+c+';':'')+(der?'border-right:2px solid '+c+';':'')+(i===iDat?'border-top:2px solid '+c+';':'')+(i===iTot?'border-bottom:2px solid '+c+';':'')};
 /* modelo 190: cada bloque de perceptores y su total es un recuadro por mes (borde del mismo grosor y esquinas redondeadas), separados por una fila y una columna finas */
 const g190=k===190,NC=3+cols.length*2,esC=r=>!!r&&!r.sec&&!r.cab&&!r.gap,
  caja190=(i,j,esAno)=>{if(!esC(F[i])||i>iTot)return '';const T=!!(F[i].sub||F[i].verde),c=(esAno||T)?'#d93025':'#188038',f=(esAno||T)?'#fdecea':'#eef8f2',iz=esAno?j===0:j%2===0,dr=esAno?j===1:j%2===1,mi=esAno?-1:Math.floor(j/2),ult=mi===cols.length-2,top=T||!(i>0&&esC(F[i-1])),bot=T||!(i+1<=iTot&&esC(F[i+1])),rd='12px',izqE=!esAno&&!T&&mi===0&&iz,drE=esAno&&dr,B=(l,x)=>'border-'+l+':2px solid '+c+';';return 'background:'+f+(T||esAno?' !important':'')+';'+(iz?B('left'):'')+((dr&&(esAno||ult))?B('right'):'')+(top?B('top'):'')+(bot?B('bottom'):'')+(top&&izqE?'border-top-left-radius:'+rd+';':'')+(bot&&izqE?'border-bottom-left-radius:'+rd+';':'')+(top&&drE?'border-top-right-radius:'+rd+';':'')+(bot&&drE?'border-bottom-right-radius:'+rd+';':'')},
  gapTd=r=>'<td style="padding:0;width:6px;border:0;background:#fff'+(r&&r.cmp?';background:#fff6cf;border-top:2px solid #f2c200;border-bottom:2px solid #f2c200':'')+'"></td>';
 const cuerpo=F.map((r,i)=>{if(r.gap)return '<tr><td colspan="'+NC+'" style="padding:0;height:6px;border:0;background:#fff"></td></tr>';if(r.sec||r.cab)return '<tr class="'+(r.sec?'tt':'')+'"><td class="l" colspan="'+NC+'" style="font-weight:700;background:var(--zA,#e8f0fe)">'+esc(r.sec||r.txt)+'</td></tr>';
  const vals=D.ps.map((_,i)=>D.m[i].n?r.g(D.m[i]):null);let tb=0,tc=0;vals.forEach(v=>{if(v){tb+=v.base||0;tc+=v.cuota||0}});
  const RT=g190&&(r.verde||r.sub),VR=' background:#fdecea !important;border-top:2px solid #d93025;border-bottom:2px solid #d93025;font-weight:700;',base=RT?VR:r.verde?VD:r.cmp?CM:'',td=(txt,j,ano)=>'<td style="'+(RT?'':r.verde?VD:'')+(r.cmp?CM:'')+(k===180?caja(i,j,ano):g190?caja190(i,j,ano):'')+(g190&&r.cmp&&ano&&j===1?'border-right:2px solid #f2c200;border-top-right-radius:12px;border-bottom-right-radius:12px;':'')+'">'+txt+'</td>';
  const cel=vals.map(v=>v===null?['-','-']:[(v.base===null?'':r.cnt?(v.base?v.base:'-'):num0(v.base)),(v.cuota===null?'':num0(v.cuota))]).flatMap(x=>x),soloCuota=vals.every(v=>!v||v.base===null),
   anoV=[(r.cmp?'':r.cnt?(nPer??'-'):soloCuota?'':num0(ngR(tb))),(r.cnt?'':num0(ngR(tc)))];
  const cs=(g190?cel.map((x,j)=>td(x,j,false)).join(''):cel.map((x,j)=>td(x,j,false)).join(''))+anoV.map((x,j)=>td(x,j,true)).join(''),
   h=(s,n)=>'<td class="l" style="'+base+(g190&&(r.verde||r.sub||r.cmp)&&n===0?'border-left:2px solid '+(r.verde||r.sub?'#d93025':'#f2c200')+';border-top-left-radius:12px;border-bottom-left-radius:12px;':'')+'">'+s+'</td>';
  return '<tr'+(r.verde||r.sub?' class="tt"':'')+'>'+h(esc(r.txt),0)+h(esc(r.nif||''),1)+h(esc(r.clave||''),2)+cs+'</tr>'}).join(''); return ngTop(e,D.A.tit.split(' · ')[0].toUpperCase(),D.A.tit.split(' · ')[1])
  +(k===190?'':'<div class="row" style="margin:0 18px 8px;gap:8px;flex-wrap:wrap"><span class="bd">Base de retenciones '+fmt(sumAnual(tot,'base'))+'</span><span class="bd g">Retenciones '+fmt(sumAnual(tot,'cuota'))+'</span><span class="bd">'+(D.usarNom?'Perceptores (sin nóminas) ':'Perceptores ')+nPer+'</span><span class="bd">'+D.m.filter(x=>x.n).length+' de '+D.ps.length+(trim?' trimestres':' meses')+' con datos</span></div>')
  +(k===190?'':D.avisos.map(a=>ngNota('⚠ '+esc(a))).join(''))
  +ngCaja('Modelo '+k+' · '+y,(k===180?D.grupos.map(g=>'<div style="margin:0 0 8px;padding:6px 12px;font-weight:700;color:#16355f;background:#e4f5ec;border:2px solid #188038;border-radius:12px">'+esc(g.tit)+'</div>').join(''):'')+'<table class="res"'+(g190?' style="border-collapse:separate;border-spacing:0"':'')+'><tr><th class="l" rowspan="2">Perceptor</th><th class="l" rowspan="2">NIF</th><th class="l" rowspan="2">Clave</th>'+cols.map((c,n)=>'<th colspan="2" style="text-align:center">'+esc(c)+'</th>').join('')+'</tr><tr>'+cols.map(()=>'<th>Base</th><th>Retención</th>').join('')+'</tr>'+cuerpo+'</table>')
  +ngNota('Resumen del ejercicio '+(trim?'trimestre a trimestre':'mes a mes')+' y por perceptor, con los mismos datos que el modelo '+D.A.m+' de cada periodo. '+esc(D.A.nota))+'</div>'}
INFO_V['180']=e=>vAnual(e,180);INFO_V['190']=e=>vAnual(e,190);INFO_V['193']=e=>vAnual(e,193);
