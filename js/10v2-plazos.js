/* ===== Traído de ContaGestión: plazos, calendario fiscal, avisos, obligaciones y umbrales =====
   Motor común: de cada empresa y ejercicio sale la lista de obligaciones (modelo, periodo, fin de plazo, último día para domiciliar y si ya está presentado).
   «Presentado» = hay datos del modelo en Presentados, o una marca a mano (e.marcas), o una liquidación marcada como presentada.
   Calendario de la AEAT 2026 incluido (303, 111, 115, 123, 592, 202 y 200); el resto de plazos y años siguen la regla general.
   Todo es local: el .ics de avisos se descarga como archivo y no se envía a ningún servicio. No se copia ningún dato de ContaGestión. */
const PL_D=864e5;
const plIso=ms=>new Date(ms).toISOString().slice(0,10);
const plFes=ms=>ms==null?'—':plIso(ms).split('-').reverse().join('/');
const plMs=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));return m?Date.UTC(+m[1],+m[2]-1,+m[3]):null};
const plHoy=()=>{if(ui.hoy)return plMs(ui.hoy);const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())};
const PL_FC=new Map();
function plFest(y){let s=PL_FC.get(y);if(s)return s;
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),q=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*q+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),pm=Math.floor((h+l-7*m+114)/31),pd=((h+l-7*m+114)%31)+1;
 s=new Set([[0,1],[0,6],[4,1],[7,15],[9,12],[10,1],[11,6],[11,8],[11,25]].map(([mm,dd])=>Date.UTC(y,mm,dd)).concat([Date.UTC(y,pm-1,pd)-2*PL_D]));PL_FC.set(y,s);return s}
const plHabil=t=>{const w=new Date(t).getUTCDay();return w!==0&&w!==6&&!plFest(new Date(t).getUTCFullYear()).has(t)};
const plHabilF=(y,m,d)=>{let t=Date.UTC(y,m-1,d);while(!plHabil(t))t+=PL_D;return t};
const plDomDeFin=f=>{let t=f-5*PL_D;while(!plHabil(t))t-=PL_D;return t};
/* fin de plazo por la regla general (primer día hábil desde la fecha legal) */
function plRegla(mod,y,per){
 if(['180','190','193'].includes(mod))return plHabilF(y+1,1,31);
 if(mod==='390')return plHabilF(y+1,1,30);
 if(mod==='347')return plHabilF(y+1,2,new Date(Date.UTC(y+1,2,0)).getUTCDate());
 if(mod==='200')return plHabilF(y+1,7,25);
 if(mod==='202')return per==='1P'?plHabilF(y,4,20):per==='2P'?plHabilF(y,10,20):plHabilF(y,12,20);
 if(mod==='232')return plHabilF(y+1,11,30);
 if(mod==='583')return per==='0A'?plHabilF(y+1,11,30):plHabilF(y,11,20);
 if(mod==='Intrastat'){const m=+per;return m===12?plHabilF(y+1,1,12):plHabilF(y,m+1,12)}
 if(mod==='349'){const q=/^[1-4]T$/.test(per),m=q?+per[0]*3:+per;if(m===12)return plHabilF(y+1,1,30);return!q&&m===7?plHabilF(y,9,20):plHabilF(y,m+1,20)}
 const iva=mod==='303';
 if(/^[1-4]T$/.test(per)){const q=+per[0];return q===4?plHabilF(y+1,1,iva?30:20):plHabilF(y,q*3+1,20)}
 const m=+per;return m===12?plHabilF(y+1,1,iva?30:20):plHabilF(y,m+1,iva?Math.min(30,new Date(Date.UTC(y,m+1,0)).getUTCDate()):20)}
/* Calendario del contribuyente de la AEAT 2026 (plazos oficiales de presentación y de domiciliación) */
const PL_CAL={2026:{
 ret_m:{'12M25':{dom:'2026-01-15',fin:'2026-01-20'},'1M26':{dom:'2026-02-17',fin:'2026-02-20'},'2M26':{dom:'2026-03-16',fin:'2026-03-20'},'3M26':{dom:'2026-04-15',fin:'2026-04-20'},'4M26':{dom:'2026-05-15',fin:'2026-05-20'},'5M26':{dom:'2026-06-17',fin:'2026-06-22'},'6M26':{dom:'2026-07-15',fin:'2026-07-20'},'7M26':{dom:'2026-08-17',fin:'2026-08-20'},'8M26':{dom:'2026-09-16',fin:'2026-09-21'},'9M26':{dom:'2026-10-15',fin:'2026-10-20'},'10M26':{dom:'2026-11-17',fin:'2026-11-20'},'11M26':{dom:'2026-12-16',fin:'2026-12-21'}},
 ret_t:{'4T25':{dom:'2026-01-15',fin:'2026-01-20'},'1T26':{dom:'2026-04-15',fin:'2026-04-20'},'2T26':{dom:'2026-07-15',fin:'2026-07-20'},'3T26':{dom:'2026-10-15',fin:'2026-10-20'}},
 iva_m:{'12M25':{dom:'2026-01-27',fin:'2026-01-30'},'1M26':{dom:'2026-02-25',fin:'2026-03-02'},'2M26':{dom:'2026-03-25',fin:'2026-03-30'},'3M26':{dom:'2026-04-27',fin:'2026-04-30'},'4M26':{dom:'2026-05-27',fin:'2026-06-01'},'5M26':{dom:'2026-06-25',fin:'2026-06-30'},'6M26':{dom:'2026-07-27',fin:'2026-07-30'},'7M26':{dom:'2026-08-26',fin:'2026-08-31'},'8M26':{dom:'2026-09-25',fin:'2026-09-30'},'9M26':{dom:'2026-10-27',fin:'2026-10-30'},'10M26':{dom:'2026-11-25',fin:'2026-11-30'},'11M26':{dom:'2026-12-24',fin:'2026-12-30'}},
 iva_t:{'4T25':{dom:'2026-01-27',fin:'2026-01-30'},'1T26':{dom:'2026-04-15',fin:'2026-04-20'},'2T26':{dom:'2026-07-15',fin:'2026-07-20'},'3T26':{dom:'2026-10-15',fin:'2026-10-20'}},
 pf:[{dom:'2026-04-15',fin:'2026-04-20'},{dom:'2026-10-15',fin:'2026-10-20'},{dom:'2026-12-16',fin:'2026-12-21'}],is200:{dom:'2026-07-22',fin:'2026-07-27'}}};
function plOficial(mod,ej,per){const d=s=>s?plMs(s):null;
 if(mod==='200'){const c=PL_CAL[ej+1];return c&&c.is200&&c.is200.fin?{fin:d(c.is200.fin),dom:d(c.is200.dom)}:null}
 if(mod==='202'){const x=((PL_CAL[ej]||{}).pf||[])[{'1P':0,'2P':1,'3P':2}[per]];return x&&x.fin?{fin:d(x.fin),dom:d(x.dom)}:null}
 const tri=/^[1-4]T$/.test(per),ult=tri?per==='4T':per==='12',c=PL_CAL[ult?ej+1:ej];if(!c)return null;
 const etq=tri?per[0]+'T'+String(ej).slice(2):(+per)+'M'+String(ej).slice(2),g=mod==='303'?(tri?c.iva_t:c.iva_m):['111','115','123','592'].includes(mod)?(tri?c.ret_t:c.ret_m):null,x=g&&g[etq];
 return x&&x.fin?{fin:d(x.fin),dom:d(x.dom)}:null}
const PL_MODS_PAGO=['303','111','115','123','202','200','592','583'];
const PL_NOM={'303':'IVA','111':'Retenciones trabajo y profesionales','115':'Retenciones alquileres','123':'Retenciones capital mobiliario','349':'Operaciones intracomunitarias','390':'Resumen anual IVA','190':'Resumen anual retenciones','180':'Resumen anual alquileres','193':'Resumen anual capital mobiliario','200':'Impuesto sobre Sociedades','202':'Pagos fraccionados IS','232':'Operaciones vinculadas','347':'Operaciones con terceros','583':'Energía eléctrica','592':'Envases de plástico','Intrastat':'Estadística de intercambio de bienes'};
const plNom=m=>(/^\d+$/.test(m)?'Modelo '+m:m)+' · '+(PL_NOM[m]||'');
const PL_OPC=[['115','Retenciones de alquileres (115)'],['123','Retenciones de capital (123)'],['349','Operaciones intracomunitarias (349)'],['202','Pagos fraccionados del IS (202)'],['592','Envases de plástico (592)'],['583','Energía eléctrica (583)'],['Intrastat','Intrastat'],['232','Operaciones vinculadas (232)'],['180','Resumen anual de alquileres (180)'],['193','Resumen anual de capital (193)']];
const plModo=(e,m)=>(e.oblcfg&&e.oblcfg[m])||'auto';
const plSig=e=>String(e.nombre||'').replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ. ]/g,'').trim().split(/\s+/).filter(w=>!/^(S\.?[AL]\.?U?\.?|SLU|SAU|DE|DEL|LA|EL|Y)$/i.test(w)).map(w=>w[0]).join('').slice(0,4).toUpperCase();
const plKey=(tok,y)=>/^\d\d$/.test(tok)?y+'-'+tok:/^[1-4]T$/.test(tok)?y+'-T'+tok[0]:/^[1-3]P$/.test(tok)?y+'-'+tok:tok==='0A'?(y+1)+'-0A':y+'-A';
const plTieneDatos=(e,m,key)=>{const v=e.pres&&e.pres[m]&&e.pres[m][key];return!!v&&Object.values(v).some(x=>x!=null&&x!=='')};
const plUso=(e,m,y)=>{const d=e.pres&&e.pres[m];return!!d&&Object.keys(d).some(k=>{const yy=+String(k).slice(0,4);return yy>=y-1&&yy<=y+1&&plTieneDatos(e,m,k)})};
/* meses con líneas de retención de un modelo en el libro (independiente de la empresa abierta) */
const PL_RC=new WeakMap();
function plRetMeses(e,m){let c=PL_RC.get(e);const sig=(typeof VER_DATOS==='number'?VER_DATOS:0)+'|'+(e.libro||[]).length;if(!c||c.sig!==sig){c={sig,m:{}};PL_RC.set(e,c)}
 if(!c.m[m]){const s=new Set(),g=RETM['m'+m];for(const l of e.libro||[])if((CODES[l.codigo]||{}).g===g){const k=mes(l.fecha);if(k&&k!=='sin fecha')s.add(k)}c.m[m]=s}return c.m[m]}
const plRetPer=(e,m,key)=>{const S=plRetMeses(e,m);if(/-T\d$/.test(key)){const y=key.slice(0,4),q=+key.slice(-1);return[0,1,2].some(i=>S.has(y+'-'+String((q-1)*3+i+1).padStart(2,'0')))}return S.has(key)};
/* ¿presentada? devuelve 'datos', 'liq', 'marca' o '' */
function plHecha(e,o){const m=o.mod==='Intrastat'?'INT':o.mod;
 if(plTieneDatos(e,m,o.key))return'datos';
 if((e.marcas||{})[o.mod+'|'+o.key])return'marca';
 for(const r of e.reg||[])if(r.tp==='liq'&&r.d&&r.d.estado==='Presentado'&&r.d.modelo===o.mod&&(r.d.periodo===o.key||(r.d.periodo==='Anual'&&/-A$/.test(o.key)&&(r.ej===o.yP||r.ej===o.yP+1))))return'liq';
 return''}
function plImp(e,o){const m=MODELOS[o.mod];if(!m)return null;const c=(m.pres&&m.pres.sum)||(o.mod==='200'||o.mod==='202'?['res']:null);if(!c)return null;const v=c.map(k=>presV(e,o.mod,o.key,k)).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0):null}
/* obligaciones de una empresa para un ejercicio: periodos según sea gran empresa (meses) o pyme (trimestres); los modelos opcionales, según haya datos o lo fije la empresa (e.oblcfg) */
function plObl(e,ej){const gran=e.cfg&&e.cfg.tipo==='gran',MM=Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')),per=gran?MM:['1T','2T','3T','4T'],out=[];
 const add=(mod,tok,yP)=>{const key=plKey(tok,yP),o={e,mod,tok,yP,key},of=plOficial(mod,yP,tok);o.fin=(of&&of.fin)||plRegla(mod,yP,tok);o.dom=PL_MODS_PAGO.includes(mod)?((of&&of.dom)||plDomDeFin(o.fin)):null;o.por=plHecha(e,o);o.hecha=!!o.por;o.imp=plImp(e,o);out.push(o);return o};
 per.forEach(t=>{add('303',t,ej);add('111',t,ej)});
 const ret=m=>{const mo=plModo(e,m);if(mo==='no')return false;let n=0;per.forEach(t=>{const k=plKey(t,ej);if(mo==='si'||plTieneDatos(e,m,k)||plRetPer(e,m,k)){add(m,t,ej);n++}});return mo==='si'||n>0};
 const a115=ret('115'),a123=ret('123'),dato=(m,t)=>{const mo=plModo(e,m);return mo==='si'||(mo==='auto'&&t())};
 if(dato('349',()=>per.some(t=>plTieneDatos(e,'349',plKey(t,ej)))))per.forEach(t=>add('349',t,ej));
 if(dato('592',()=>per.some(t=>plTieneDatos(e,'592',plKey(t,ej)))))per.forEach(t=>add('592',t,ej));
 if(plModo(e,'202')==='si'||(plModo(e,'202')==='auto'&&(gran||plUso(e,'202',ej))))['1P','2P','3P'].forEach(t=>add('202',t,ej));
 if(dato('583',()=>plUso(e,'583',ej))){add('583','3T',ej);add('583','0A',ej-1)}
 if(dato('Intrastat',()=>plUso(e,'INT',ej)))MM.forEach(t=>add('Intrastat',t,ej));
 if(dato('232',()=>plUso(e,'232',ej)))add('232','A',ej-1);
 add('390','A',ej);add('190','A',ej);add('347','A',ej);add('200','A',ej);
 if(plModo(e,'180')==='si'||(plModo(e,'180')==='auto'&&a115))add('180','A',ej);
 if(plModo(e,'193')==='si'||(plModo(e,'193')==='auto'&&a123))add('193','A',ej);
 return out}
const plTxt=o=>(/^\d+$/.test(o.mod)?'Mod. '+o.mod:o.mod)+' · '+(o.tok==='A'||o.tok==='0A'?'anual '+o.yP:o.tok+'/'+o.yP);
/* vencimientos (fin de plazo y último día para domiciliar) de las empresas, sin repetir */
function plEventos(ys,soloE){const ev=[],vist=new Set();
 for(const e of db.emp){if(soloE&&e!==soloE)continue;
  for(const y of ys)for(const o of plObl(e,y)){const k=e.id+'|'+o.mod+'|'+o.key;if(vist.has(k))continue;vist.add(k);
   const b={txt:plTxt(o),id:e.id,emp:e.nombre,sig:plSig(e),pres:o.hecha,por:o.por,imp:o.imp,mod:o.mod,key:o.key,domF:o.dom};
   ev.push(Object.assign({t:'plazo',fecha:o.fin},b));
   if(o.dom!=null&&!(o.hecha&&o.imp!=null&&o.imp<=0.005))ev.push(Object.assign({t:'dom',fecha:o.dom},b))}}
 return ev}
function plPend(ev,hoy,atras,delante){const V=new Set();return ev.filter(o=>!o.pres&&o.fecha>=hoy-atras*PL_D&&o.fecha<=hoy+delante*PL_D&&(o.t==='plazo'||o.fecha>=hoy)).filter(o=>{const k=o.t+'|'+o.fecha+'|'+o.txt+'|'+o.id;if(V.has(k))return false;V.add(k);return true}).sort((a,b)=>a.fecha-b.fecha||String(a.emp).localeCompare(String(b.emp))||a.txt.localeCompare(b.txt))}
/* fichero .ics (calendario) generado en el equipo: un evento por día, impuesto y tipo, con las empresas dentro */
const plEsc=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/([;,])/g,'\\$1').replace(/\r?\n/g,'\\n');
function plPleg(l){const T=[''];for(const c of l){const n=T[T.length-1]+c;if(new TextEncoder().encode(n).length>73)T.push(c);else T[T.length-1]=n}return T.join('\r\n ')}
const plDiaI=ms=>plIso(ms).replace(/-/g,'');
const plHue=s=>{let h=0;for(const c of s)h=(Math.imul(h,31)+c.codePointAt(0))>>>0;return h.toString(36)};
function plIcs(ev,ahora){ahora=ahora||new Date();const G=new Map();
 for(const o of ev){const k=plDiaI(o.fecha)+'|'+o.t+'|'+o.txt;if(!G.has(k))G.set(k,Object.assign({},o,{emps:new Set()}));G.get(k).emps.add(o.emp)}
 const sello=ahora.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Conciliacion//Vencimientos//ES','CALSCALE:GREGORIAN'];
 for(const[k,g]of G){const tit=(g.t==='dom'?'Domiciliar':'Vence')+': '+g.txt+' ('+g.emps.size+(g.emps.size===1?' empresa':' empresas')+')';
  L.push('BEGIN:VEVENT','UID:'+plHue(k)+'-'+plDiaI(g.fecha)+'@conciliacion','DTSTAMP:'+sello,'DTSTART;VALUE=DATE:'+plDiaI(g.fecha),'DTEND;VALUE=DATE:'+plDiaI(g.fecha+PL_D),'SUMMARY:'+plEsc(tit),'DESCRIPTION:'+plEsc([...g.emps].sort().join('\n')),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+plEsc(tit),'TRIGGER:-P3D','END:VALARM','END:VEVENT')}
 L.push('END:VCALENDAR');return L.map(plPleg).join('\r\n')+'\r\n'}
const PL_C={plazo:['#b07d00','#fff6cf'],dom:['#2a62c9','#e8f0ff'],ok:['#2e8b57','#e6f6ec'],ko:['#c0392b','#fdeaea']};
const plSt=c=>'border:1px solid '+c[0]+';background:'+c[1]+';border-radius:8px';
const plCap=s=>s.charAt(0).toUpperCase()+s.slice(1);

/* ================= Calendario fiscal ================= */
function vCalFiscal(e){const h=new Date(plHoy()),def=h.getUTCFullYear()+'-'+String(h.getUTCMonth()+1).padStart(2,'0'),ym=ui.calMes||def,y=+ym.slice(0,4),mo=+ym.slice(5,7),solo=!!ui.calSolo,hoy=plHoy();
 const ev=plEventos([y-1,y],solo?e:null).filter(o=>{const d=new Date(o.fecha);return d.getUTCFullYear()===y&&d.getUTCMonth()+1===mo});
 const por={};ev.forEach(o=>{const d=new Date(o.fecha).getUTCDate();(por[d]=por[d]||[]).push(o)});
 const nd=new Date(Date.UTC(y,mo,0)).getUTCDate(),off=(new Date(Date.UTC(y,mo-1,1)).getUTCDay()+6)%7,hoyD=h.getUTCFullYear()===y&&h.getUTCMonth()+1===mo?h.getUTCDate():0;
 const ico=t=>t==='plazo'?'📄':'🏦',tipoTxt=t=>t==='plazo'?'Fin de plazo de presentación':'Último día para domiciliar';
 const col=o=>o.pres?PL_C.ok:o.t==='plazo'&&o.fecha<hoy?PL_C.ko:PL_C[o.t];
 const ord=(a,b)=>a.t===b.t?0:a.t==='dom'?-1:1;
 const chip=o=>'<div title="'+esc(tipoTxt(o.t)+' · '+o.txt+' · '+o.emp+(o.imp!=null?' · '+fmt(o.imp):'')+(o.pres?' · presentado':''))+'" style="'+plSt(col(o))+';padding:2px 6px;margin-top:3px;font-size:12px;line-height:1.25"><b>'+ico(o.t)+' '+esc(o.sig)+'</b> '+esc(o.txt)+(o.pres?' ✓':'')+'</div>';
 const agrupa=es=>{const G=new Map();es.forEach(o=>{const k=o.t+'|'+o.txt;if(!G.has(k))G.set(k,{t:o.t,txt:o.txt,its:[]});G.get(k).its.push(o)});
  return[...G.values()].sort((a,b)=>ord(a,b)||a.txt.localeCompare(b.txt)).map(g=>{const todas=g.its.every(o=>o.pres),venc=!todas&&g.t==='plazo'&&g.its.some(o=>!o.pres&&o.fecha<hoy);
   return'<div title="'+esc(tipoTxt(g.t)+' · '+g.txt+'\n'+g.its.map(o=>o.emp+(o.imp!=null?' · '+fmt(o.imp):'')+(o.pres?' · presentado':'')).join('\n'))+'" style="'+plSt(todas?PL_C.ok:venc?PL_C.ko:PL_C[g.t])+';padding:2px 6px;margin-top:3px;font-size:12px;line-height:1.25"><b>'+ico(g.t)+' '+esc(g.txt)+'</b> <span class="mut">'+esc(g.its.map(o=>o.sig+(o.pres?'✓':'')).join(', '))+'</span></div>'}).join('')};
 let celdas='<div></div>'.repeat(off);
 for(let d=1;d<=nd;d++){const es=(por[d]||[]).sort((a,b)=>ord(a,b)||String(a.sig).localeCompare(String(b.sig))),fds=((off+d-1)%7)>=5;
  celdas+='<div style="border:1px solid '+(d===hoyD?'#2a62c9':'#c9d3e6')+';border-radius:10px;background:'+(d===hoyD?'#e8f0ff':fds?'#eef1f7':'#f7f9fd')+';min-height:96px;padding:4px 6px;min-width:0"><b>'+d+'</b>'+(solo?es.map(chip).join(''):agrupa(es))+'</div>'}
 const P=ev.filter(o=>o.t==='plazo').sort((a,b)=>a.fecha-b.fecha||String(a.emp).localeCompare(String(b.emp))||a.txt.localeCompare(b.txt)),nP=P.length,nPend=P.filter(o=>!o.pres).length,nD=ev.filter(o=>o.t==='dom').length;
 const mesAnt=mo===1?(y-1)+'-12':y+'-'+String(mo-1).padStart(2,'0'),mesSig=mo===12?(y+1)+'-01':y+'-'+String(mo+1).padStart(2,'0');
 const filas=P.map(o=>{const ow=db.emp.find(x=>x.id===o.id),dis=o.por==='datos'||o.por==='liq';
  return'<tr><td class="l">'+esc(o.emp)+'</td><td class="l">'+esc(o.txt)+'</td><td>'+plFes(o.fecha)+(!o.pres&&o.fecha<hoy?' <span class="bd r">vencido</span>':'')+'</td><td>'+(o.domF!=null?plFes(o.domF):'—')+'</td><td>'+(o.imp==null?'':fmt(o.imp))+'</td><td class="l"><label><input type="checkbox" data-pl="marca" data-e="'+o.id+'" data-k="'+esc(o.mod+'|'+o.key)+'"'+(o.pres?' checked':'')+(dis?' disabled':'')+'> Presentado</label>'+(dis?' <span class="mut">'+(o.por==='datos'?'(datos en Presentados)':'(liquidación presentada)')+'</span>':'')+'</td></tr>'}).join('');
 const cfg=PL_OPC.map(([m,n])=>{const v=plModo(e,m);return'<label style="margin-right:14px">'+esc(n)+' <select data-pl="oblcfg" data-m="'+m+'">'+[['auto','Según datos'],['si','Sí tiene'],['no','No tiene']].map(([a,b])=>'<option value="'+a+'"'+(a===v?' selected':'')+'>'+b+'</option>').join('')+'</select></label>'}).join('');
 return ngTop(e,'CALENDARIO FISCAL','Plazos y domiciliaciones')
  +ngNota('Fin de plazo de presentación (📄) y último día para domiciliar (🏦) de cada obligación. Plazos del calendario de la AEAT 2026 donde lo hay; en el resto, la regla general (fin de plazo y domiciliación cinco días antes, pasando al día hábil anterior). Verde = presentado.')
  +ngCaja(plCap(MESES_ES[mo-1])+' '+y,'<div class="row" style="gap:8px;align-items:center;margin:0 0 8px"><button data-pl="mes" data-m="'+mesAnt+'">‹</button><button data-pl="mes" data-m="'+def+'">Hoy</button><button data-pl="mes" data-m="'+mesSig+'">›</button><label style="margin-left:10px"><input type="checkbox" data-pl="solo"'+(solo?' checked':'')+'> Solo '+esc(e.nombre)+'</label><span class="mut" style="margin-left:auto">📄 fin de plazo ('+nP+', '+nPend+' sin presentar) · 🏦 domiciliar ('+nD+')</span></div>'
   +'<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px">'+['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map(t=>'<div class="mut" style="text-align:center">'+t+'</div>').join('')+celdas+'</div>')
  +ngCaja('Vencimientos del mes · '+P.length,P.length?tablaRes([['Empresa','l'],['Obligación','l'],'Fin de plazo','Domiciliar hasta','Importe',['Estado','l']],filas):'<div class="mut">Sin vencimientos este mes.</div>')
  +'<details style="margin:0 14px 12px"><summary><b>Qué obligaciones tiene '+esc(e.nombre)+'</b></summary><div style="padding:8px 4px">'+cfg+'<div class="mut" style="margin-top:6px">«Según datos»: aparece la obligación si hay datos suyos en Presentados o retenciones en el libro. Los 303, 111, 390, 190, 347 y 200 salen siempre; el 202 sale siempre en gran empresa.</div></div></details></div>'}

/* ================= Avisos de vencimientos ================= */
function plAvisos(e){const hoy=plHoy(),y=new Date(hoy).getUTCFullYear();return plPend(plEventos([y-1,y,y+1],ui.avSolo?e:null),hoy,90,+(ui.avDias||15))}
function vAvisos(e){const hoy=plHoy(),L=plAvisos(e),dias=+(ui.avDias||15);
 const cuando=o=>{const d=Math.round((o.fecha-hoy)/PL_D);return d<0?'<span class="bd r">hace '+(-d)+(d===-1?' día':' días')+'</span>':d===0?'<span class="bd r">hoy</span>':'en '+d+(d===1?' día':' días')};
 const tabla=(tit,F)=>ngCaja(tit+' · '+F.length,F.length?tablaRes(['Fecha','Cuándo',['Qué','l'],['Empresa','l'],'Importe'],F.map(o=>'<tr><td>'+plFes(o.fecha)+'</td><td>'+cuando(o)+'</td><td class="l">'+(o.t==='dom'?'🏦 Domiciliar · ':'📄 Presentar · ')+esc(o.txt)+'</td><td class="l">'+esc(o.emp)+'</td><td>'+(o.imp==null?'':fmt(o.imp))+'</td></tr>').join('')):'<div class="mut">Nada pendiente.</div>');
 return ngTop(e,'AVISOS DE VENCIMIENTOS','Vencido y próximo')
  +ngNota('Lo vencido sin presentar en los últimos 90 días y lo que vence en los próximos días, con los mismos plazos que el Calendario fiscal. El fichero .ics se genera en este equipo y se puede importar en cualquier calendario; no se envía a ningún servicio.')
  +'<div class="row" style="margin:0 18px 10px;gap:12px;align-items:center"><label>Próximos <select data-pl="avdias">'+[7,15,30,60].map(n=>'<option value="'+n+'"'+(n===dias?' selected':'')+'>'+n+' días</option>').join('')+'</select></label><label><input type="checkbox" data-pl="avsolo"'+(ui.avSolo?' checked':'')+'> Solo '+esc(e.nombre)+'</label><button data-pl="ics">Descargar calendario (.ics)</button></div>'
  +tabla('Vencido sin presentar',L.filter(o=>o.fecha<hoy))+tabla('Próximos '+dias+' días',L.filter(o=>o.fecha>=hoy))+'</div>'}
function plDescargarIcs(){const e=E();if(!e)return;const L=plAvisos(e);if(!L.length){alert('No hay vencimientos pendientes que descargar.');return}
 const url=URL.createObjectURL(new Blob([plIcs(L)],{type:'text/calendar'})),a=document.createElement('a');a.href=url;a.download='vencimientos.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}

/* ================= Obligaciones (Checking fiscal, Plazos registrales, Obligaciones laborales) ================= */
const OBL_AREAS={fiscal:'Fiscal',contable:'Contable',laboral:'Laboral',mercantil:'Registro Mercantil'},OBL_EST={pendiente:'Pendiente',en_curso:'En curso',presentado:'Presentado'};
const oblId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const oblVencida=(o,hoy)=>o.estado!=='presentado'&&!!o.vencimiento&&plMs(o.vencimiento)<hoy;
function oblConDatos(e,o){const m=/Modelo (\w+)/.exec(o.nombre||'');return!!m&&!!o.periodo&&plTieneDatos(e,m[1],o.periodo)}
function oblGuardar(e,d,id){if(!d.nombre)return'Escribe el nombre de la obligación.';const L=(e.obl??=[]);
 if(id){const o=L.find(x=>x.id===id);if(!o)return'No encuentro la obligación.';Object.assign(o,d);return''}
 L.push(Object.assign({id:oblId()},d));return''}
/* calendario estándar del ejercicio: modelos (con los plazos del motor), cuentas anuales, libros y Seguridad Social; no repite lo que ya está */
function oblCalEstandar(e,ej){const nuevo=[],y1=ej+1,pad=n=>String(n).padStart(2,'0');
 plObl(e,ej).forEach(o=>nuevo.push(['fiscal',plNom(o.mod),o.key,plIso(o.fin)]));
 nuevo.push(['contable','Formulación de cuentas anuales',String(ej),y1+'-03-31'],['contable','Aprobación de cuentas por la Junta',String(ej),y1+'-06-30'],['mercantil','Legalización de libros contables',String(ej),y1+'-04-30'],['mercantil','Depósito de cuentas anuales en el Registro Mercantil',String(ej),y1+'-07-30']);
 for(let m=1;m<=12;m++)nuevo.push(['laboral','Seguros Sociales (RLC/RNT)',ej+'-'+pad(m),ej+'-'+pad(m)+'-'+pad(new Date(Date.UTC(ej,m,0)).getUTCDate())]);
 const L=(e.obl??=[]),V=new Set(L.map(o=>o.nombre+'|'+o.periodo));let n=0;
 for(const[area,nombre,periodo,vencimiento]of nuevo){if(V.has(nombre+'|'+periodo))continue;V.add(nombre+'|'+periodo);L.push({id:oblId(),area,nombre,periodo,vencimiento,estado:'pendiente',notas:''});n++}
 return n}
function vObl(e,areas,tit,desc){const hoy=plHoy(),fil=ui.oblEst||'',ed=ui.oblEd&&ui.oblEd.t===tit?ui.oblEd:null,todas=(e.obl||[]).filter(o=>areas.includes(o.area)),L=todas.filter(o=>!fil||o.estado===fil).sort((a,b)=>String(a.vencimiento||'').localeCompare(String(b.vencimiento||''))||String(a.nombre).localeCompare(String(b.nombre)));
 const cur=ed&&ed.id?(e.obl||[]).find(o=>o.id===ed.id):null,d=cur||{area:areas[0],estado:'pendiente'},A={};areas.forEach(a=>A[a]=OBL_AREAS[a]);
 const sel=(k,O,v)=>'<select data-oblf="'+k+'">'+Object.entries(O).map(([a,b])=>'<option value="'+a+'"'+(a===v?' selected':'')+'>'+esc(b)+'</option>').join('')+'</select>';
 const form='<div id="oblForm" class="row" style="flex-wrap:wrap;gap:10px;margin:0 0 12px;align-items:flex-end">'+(areas.length>1?'<label>Área<br>'+sel('area',A,d.area)+'</label>':'')
  +'<label>Obligación<br><input data-oblf="nombre" style="width:260px" value="'+esc(d.nombre||'')+'"></label><label>Periodo<br><input data-oblf="periodo" style="width:90px" placeholder="2026-T1" value="'+esc(d.periodo||'')+'"></label><label>Vence<br><input data-oblf="vencimiento" type="date" value="'+esc(d.vencimiento||'')+'"></label><label>Estado<br>'+sel('estado',OBL_EST,d.estado)+'</label><label>Notas<br><input data-oblf="notas" style="width:200px" value="'+esc(d.notas||'')+'"></label>'
  +'<button data-pl="oblguardar" data-areas="'+areas.join(',')+'">'+(cur?'Guardar cambios':'Añadir')+'</button>'+(cur?'<button data-pl="oblcancel">Cancelar</button>':'')+'<button data-pl="oblstd">Calendario estándar</button></div>';
 const filas=L.map(o=>{const v=oblVencida(o,hoy),dat=o.estado!=='presentado'&&oblConDatos(e,o);
  return'<tr'+(v?' style="background:#fdeaea"':'')+'>'+(areas.length>1?'<td class="l">'+esc(OBL_AREAS[o.area]||o.area)+'</td>':'')+'<td class="l">'+esc(o.nombre)+(o.notas?'<br><span class="mut">'+esc(o.notas)+'</span>':'')+'</td><td class="l">'+esc(o.periodo||'')+'</td><td>'+esc(o.vencimiento?rgF(o.vencimiento):'')+(v?' <span class="bd r">vencida</span>':'')+'</td><td class="l"><select data-pl="oblest" data-id="'+o.id+'">'+Object.entries(OBL_EST).map(([a,b])=>'<option value="'+a+'"'+(a===o.estado?' selected':'')+'>'+b+'</option>').join('')+'</select>'+(dat?' <span class="bd g" title="Hay datos de este modelo en Presentados">datos cargados</span>':'')+'</td><td style="white-space:nowrap"><button data-pl="obledit" data-t="'+esc(tit)+'" data-id="'+o.id+'">Editar</button> <button data-pl="obldel" data-id="'+o.id+'">Borrar</button></td></tr>'}).join('');
 const nP=todas.filter(o=>o.estado!=='presentado').length,nV=todas.filter(o=>oblVencida(o,hoy)).length;
 return ngTop(e,tit,desc)+ngNota('Obligaciones de la empresa escritas a mano o generadas con «Calendario estándar» (ejercicio '+presYear(e)+'). Se guardan solo en este equipo.')
  +ngCaja(cur?'Editar obligación':'Nueva obligación',form)
  +ngCaja('Obligaciones · '+L.length+' · '+nP+' pendientes'+(nV?' · <span class="bd r">'+nV+' vencidas</span>':''),'<div class="row" style="margin:0 0 8px"><label>Estado <select data-pl="oblfil"><option value="">Todos</option>'+Object.entries(OBL_EST).map(([a,b])=>'<option value="'+a+'"'+(a===fil?' selected':'')+'>'+b+'</option>').join('')+'</select></label></div>'
   +(L.length?tablaRes((areas.length>1?[['Área','l']]:[]).concat([['Obligación','l'],['Periodo','l'],'Vence',['Estado','l'],'']),filas):'<div class="mut">No hay obligaciones que mostrar.</div>'))+'</div>'}

/* ================= Alertas de umbrales ================= */
const UMB={vol:6010121.04,incn:10000000,m583:500000,t347:3005.06};
const umbR=x=>Math.round(((+x||0)+(x<0?-1e-9:1e-9))*100)/100;
const umbAno=f=>String(mes(f)).slice(0,4);
function umbVol(e,y){let v=0,n=0;for(const l of e.libro||[]){if(l.libro!=='R'||umbAno(l.fecha)!==String(y)||/^(R\.)?I\./.test(l.codigo||''))continue;v+=num(l.base);n++}return n?umbR(v):null}
function umbIncn(e,y){let v=0,n=0;for(const r of e.mayor||[]){if(umbAno(r.fecha)!==String(y)||!/^70/.test(String(r.cuenta).replace(/\D/g,'')))continue;v+=num(r.haber)-num(r.debe);n++}return n&&v>0?umbR(v):null}
function umb347(e,y){const M=new Map();for(const l of e.libro||[]){if(umbAno(l.fecha)!==String(y)||/^(R\.)?I\./.test(l.codigo||'')||/\.UE\.|^(R|S)\.UE/.test(l.codigo||''))continue;const k=String(l.nif||'').toUpperCase().replace(/[\s.\-/]/g,'')||'SIN-NIF|'+(l.tercero||'');M.set(k,(M.get(k)||0)+num(l.base)+num(l.cuota))}return[...M.values()].map(umbR)}
const umbCol=p=>p>100?PL_C.ko:p>=80?PL_C.plazo:PL_C.ok;
const umbFila=(tit,sub,val,pct,eti,det)=>{const c=umbCol(pct);return'<div style="display:flex;gap:14px;align-items:center;padding:8px 4px;border-bottom:1px solid #e3e9f4"><div style="flex:1.4;min-width:0"><b>'+tit+'</b><br><span class="mut">'+sub+'</span></div><div style="flex:1;background:#e8edf6;border-radius:8px;height:12px;overflow:hidden"><div style="width:'+Math.min(100,Math.max(2,pct))+'%;height:100%;background:'+c[0]+';border-radius:8px"></div></div><div style="flex:1;text-align:right">'+val+(det?'<br><span class="mut">'+det+'</span>':'')+'</div><div style="'+plSt(c)+';padding:2px 10px;min-width:74px;text-align:center">'+eti+'</div></div>'};
function vUmbrales(e){const ej=presYear(e),money=v=>fmt(v)+' €',base=e.cfg&&e.cfg.tipo||'',T={gran:'Gran empresa (mensual)',pyme:'Pyme (trimestral)'};
 const vol=y=>{const l=umbVol(e,y);if(l!==null)return{v:l,f:'libro'};const b=umbIncn(e,y);return b!==null?{v:b,f:'balance'}:{v:null,f:''}};
 const filasT=[ej+1,ej,ej-1,ej-2].map(y=>{const ref=vol(y-1),prop=ref.v===null?null:ref.v>UMB.vol?'gran':'pyme';
  return'<tr><td class="l"><b>'+y+'</b>'+(y===ej+1?' <span class="mut">previsión</span>':y===ej?' <span class="mut">abierto</span>':'')+'</td><td>'+(ref.v===null?'—':money(ref.v))+'<br><span class="mut">'+(ref.f==='libro'?'facturas emitidas '+(y-1):ref.f==='balance'?'cifra de negocios '+(y-1)+' (aprox.)':'sin libro ni mayor de '+(y-1))+'</span></td><td class="l">'+(prop?'<b>'+T[prop]+'</b>':'—')+'</td></tr>'}).join('');
 const prop=(()=>{const r=vol(ej-1);return r.v===null?null:r.v>UMB.vol?'gran':'pyme'})(),al=[];
 const v0=vol(ej);if(v0.v!==null){const p=v0.v/UMB.vol*100;al.push(umbFila('Volumen de operaciones '+ej,money(UMB.vol)+' → el año siguiente pasa a gran empresa (mensual)',money(v0.v),p,p>100?'Superado':Math.round(p)+' %',v0.f==='balance'?'cifra de negocios (aprox.)':'facturas emitidas hasta ahora'))}
 const i1=umbIncn(e,ej-1);if(i1!==null){const p=i1/UMB.incn*100;al.push(umbFila('Cifra de negocios '+(ej-1),money(UMB.incn)+' → deja de ser empresa de reducida dimensión y el 202 va al 24 %',money(i1),p,p>100?'Superado':Math.round(p)+' %',''))}
 const b583=presV(e,'583',ej+'-0A','base');if(b583!=null){const p=b583/UMB.m583*100;al.push(umbFila('Producción eléctrica '+(ej-1)+' (modelo 583)',money(UMB.m583)+' → cuatro pagos fraccionados en vez de pago único',money(b583),p,p>100?'Superado':Math.round(p)+' %',''))}
 const t=umb347(e,ej),sobre=t.filter(v=>Math.abs(v)>UMB.t347).length,cerca=t.filter(v=>Math.abs(v)>=UMB.t347*0.8&&Math.abs(v)<=UMB.t347).length;
 if(t.length)al.push(umbFila('Modelo 347 · '+ej,money(UMB.t347)+' por tercero y año',sobre+' declarables',sobre?100:cerca?85:10,cerca?cerca+' cerca':sobre?'Revisar':'Sin riesgo',cerca+' terceros entre el 80 y el 100 % del límite'));
 const aplicar=prop&&prop!==base?'<div style="margin:8px 0">La app tiene a la empresa como <b>'+esc(T[base]||'sin tipo')+'</b>; por el volumen de '+(ej-1)+' correspondería <b>'+T[prop]+'</b>. <button data-pl="aplicartipo" data-v="'+prop+'">Aplicar '+(prop==='gran'?'gran empresa':'pyme')+'</button> <span class="mut">Cambia los periodos (meses o trimestres) de todas las pantallas de esta empresa.</span></div>':'<div class="mut" style="margin:8px 0">Tipo aplicado en la app: <b>'+esc(T[base]||'sin tipo')+'</b>'+(prop?' · coincide con lo que correspondería por el volumen de '+(ej-1)+'.':'.')+'</div>';
 return ngTop(e,'ALERTAS DE UMBRALES','Tipo gran empresa / pyme y otros límites')
  +ngNota('Cada ejercicio la empresa es gran empresa (periodos mensuales) si el volumen de operaciones del año anterior supera '+money(UMB.vol)+'; si no, pyme (trimestral). El volumen es la base de las facturas emitidas del libro de IVA (sin retenciones); si no hay libro de ese año se usa la cifra de negocios del mayor (cuentas 70), de forma aproximada.')
  +ngCaja('Tipo de empresa por ejercicio',tablaRes([['Ejercicio','l'],'Volumen de operaciones del año anterior',['Corresponde','l']],filasT)+aplicar)
  +ngCaja('Otros límites que cambian las obligaciones',al.length?al.join(''):'<div class="mut">Sin datos: carga los libros de IVA, el mayor o el modelo 583.</div>')+'</div>'}

/* ================= Acciones ================= */
Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-pl]');if(!t||/^(INPUT|SELECT)$/.test(t.tagName))return;const e=E();if(!e)return;const a=t.dataset.pl;
 if(a==='mes'){ui.calMes=t.dataset.m;render();return}
 if(a==='obledit'){ui.oblEd={t:t.dataset.t,id:t.dataset.id};render();return}
 if(a==='oblcancel'){ui.oblEd=null;render();return}
 if(a==='obldel'){if(!confirm('¿Borrar esta obligación?'))return;e.obl=(e.obl||[]).filter(o=>o.id!==t.dataset.id);save();render();return}
 if(a==='oblguardar'){const g=k=>{const el=document.querySelector('#oblForm [data-oblf="'+k+'"]');return el?el.value:''},areas=t.dataset.areas.split(','),d={area:areas.length>1?g('area'):areas[0],nombre:g('nombre').trim(),periodo:g('periodo').trim(),vencimiento:g('vencimiento'),estado:g('estado')||'pendiente',notas:g('notas').trim()},er=oblGuardar(e,d,ui.oblEd&&ui.oblEd.id);if(er){alert(er);return}ui.oblEd=null;save();render();return}
 if(a==='oblstd'){const n=oblCalEstandar(e,presYear(e));alert(n?'Añadidas '+n+' obligaciones del calendario estándar de '+presYear(e)+'.':'Ese calendario ya existe para la empresa.');if(n){save();render()}return}
 if(a==='ics'){plDescargarIcs();return}
 if(a==='aplicartipo'){if(!confirm('¿Cambiar el tipo de la empresa? Los periodos de todas las pantallas pasarán a '+(t.dataset.v==='gran'?'meses':'trimestres')+'.'))return;(e.cfg??={}).tipo=t.dataset.v;save();render()}});
Acc.on('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.pl)return;const e=E();if(!e)return;const a=t.dataset.pl;
 if(a==='solo'){ui.calSolo=t.checked;render();return}
 if(a==='avsolo'){ui.avSolo=t.checked;render();return}
 if(a==='avdias'){ui.avDias=t.value;render();return}
 if(a==='oblfil'){ui.oblEst=t.value;render();return}
 if(a==='oblest'){const o=(e.obl||[]).find(x=>x.id===t.dataset.id);if(o){o.estado=t.value;save();render()}return}
 if(a==='marca'){const ow=db.emp.find(x=>x.id===t.dataset.e);if(!ow)return;const m=(ow.marcas??={});if(t.checked)m[t.dataset.k]=true;else delete m[t.dataset.k];save();render();return}
 if(a==='oblcfg'){const c=(e.oblcfg??={});if(t.value==='auto')delete c[t.dataset.m];else c[t.dataset.m]=t.value;save();render()}});
