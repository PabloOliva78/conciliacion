/* ===== Conciliación Cuentas - Impuestos (copiada de ContaGestión): saldo acumulado de cada cuenta a fin del periodo frente al impuesto presentado; las cuentas sin impuesto van aparte ===== */
const CI_DIG=n=>{const[g,s]=String(n).replace(/\*/g,'').split('.');return s==null||s===''?g:g+String(s).padStart(9-g.length,'0')}; // 4752.01 → 475200001
/* qué impuesto toca a cada cuenta (null = cuenta sin impuesto); tres = la empresa tiene la 4751.03 (111 de nóminas y de profesionales en cuentas separadas) */
function ciTipo(a,tres){const n=CI_DIG(a.n),g=n.slice(0,4),s=+n.slice(4)||0;
 if(a.contra==='m202'||(g==='4730'&&s===5))return'202';
 if(g==='4700')return'303c';if(g==='4709')return'200d';
 if(g==='4750')return s===10?null:'303i';
 if(g==='4751')return s===1?(tres?'111n':'111'):s===2?(tres?'111p':'115'):s===3?'115':s===4?'123':null;
 if(g==='4752')return'200i';if(g==='4760')return'ss';
 return null}
const CI_MOD={'303c':'MODELO 303 IVA A COMPENSAR','303i':'MODELO 303 IVA A INGRESAR','111':'MODELO 111 RETENCIONES RDTOS DEL TRABAJO Y ACTIV. ECONOMICAS','111n':'MODELO 111 RETENCIONES RDTOS DEL TRABAJO','111p':'MODELO 111 RETENCIONES ACTIV. ECONOMICAS',
 '115':'MODELO 115 RETENCIONES ALQUILERES','123':'MODELO 123 RETENCIONES DEL CAPITAL MOBILIARIO','200i':'MODELO 200 IMPUESTO SOBRE SOCIEDADES A INGRESAR','200d':'MODELO 200 IMPUESTO SOBRE SOCIEDADES A DEVOLVER','202':'MODELO 202 PAGO A CUENTA IMPUESTO SOBRE SOCIEDADES','ss':'SEGURIDAD SOCIAL MES EN CURSO'};
/* importe presentado (o de la nómina, para la SS) con el signo del saldo: acreedoras en negativo. null = no hay dato */
function ciImporte(e,t,y,m1){const gran=e.cfg&&e.cfg.tipo==='gran',per=y+'-'+(gran?String(m1).padStart(2,'0'):'T'+Math.ceil(m1/3)),V=(m,cols,p=per)=>ngPres(e,m,p,cols),
  H=v=>v==null?null:ngR(-v),suma=(a,b)=>a==null&&b==null?null:ngR((a||0)+(b||0));
 if(t==='303c'){const c87=V('303',['c87']),liq=V('303',['liq']);return c87==null&&liq==null?null:ngR((c87||0)+(liq<0?-liq:0))}
 if(t==='303i'){const v=V('303',['liq']);return H(v==null?null:Math.max(0,v))}
 if(t==='111')return H(suma(V('111',['retN']),V('111',['retP'])));
 if(t==='111n')return H(V('111',['retN']));if(t==='111p')return H(V('111',['retP']));
 if(t==='115')return H(V('115',['ret']));
 if(t==='123')return H(V('123',['ret'])??V('123',['retd','retr']));
 if(t==='200i'||t==='200d'){const v=V('200',['res'],(y-1)+'-A');return v==null?null:t==='200i'?H(Math.max(0,v)):ngR(Math.max(0,-v))}
 if(t==='202'){const ps=[['1P',4],['2P',10],['3P',12]].filter(([,m])=>m1>=m).map(([p])=>V('202',['res'],y+'-'+p));return ps.length?(ps.some(v=>v!=null)?ngR(ps.reduce((s,v)=>s+(v||0),0)):null):0}
 if(t==='ss'){const ym=y+'-'+String(m1).padStart(2,'0'),L=Object.entries(e.nom||{}).filter(([k,x])=>String(k).slice(0,7)===ym&&x.ss!=null);return L.length?ngR(-L.reduce((s,[,x])=>s+(+x.ss||0),0)):null}
 return null}
/* p = '' (todo el ejercicio), 'aaaa-mm' o 'aaaa-Tn' */
function ciCalc(e,y,p){const q=/-T(\d)$/.exec(p||''),m1=q?+q[1]*3:p?+String(p).slice(5):12,corte=y+'-'+String(m1).padStart(2,'0'),
  L=selCtas(e),tres=L.some(a=>CI_DIG(a.n)==='475100003');
 const filas=L.slice().sort((a,b)=>CI_DIG(a.n).localeCompare(CI_DIG(b.n))).map(a=>{const movs=ctaLineas(e,a.n).filter(l=>{const f=ccIso(l.fecha);return f&&f.slice(0,7)<=corte}),
   saldo=ngR(movs.reduce((s,l)=>s+(+l.debe||0)-(+l.haber||0),0)),t=ciTipo(a,tres),imp=t?ciImporte(e,t,y,m1):null;
  return{hoja:'ExCta'+a.n,cuenta:[...new Set(movs.map(l=>l.cuenta))].join(', ')||CI_DIG(a.n),nombre:a.nom,saldo,t,modelo:t?CI_MOD[t]:'',imp,dif:ngR(saldo-(imp||0))}});
 return{m1,con:filas.filter(f=>f.t),sin:filas.filter(f=>!f.t)}}
function vCuentasImp(e){const y=presYear(e),ps=['',...perList(e,y)],p=ui.ciPer&&ps.includes(ui.ciPer)?ui.ciPer:'',D=ciCalc(e,y,p),tot=(L,k)=>ngR(L.reduce((s,f)=>s+(f[k]||0),0)),
  sel='<select id="ciPer"><option value="">Todo el ejercicio</option>'+ps.slice(1).map(x=>'<option value="'+x+'"'+(x===p?' selected':'')+'>'+perName(x)+'</option>').join('')+'</select>',
  base=f=>'<td class="l">'+esc(f.hoja)+'</td><td class="l">'+esc(f.cuenta)+'</td><td class="l" style="white-space:normal;min-width:120px">'+esc(f.nombre)+'</td><td>'+fmt(f.saldo)+'</td>',
  dif=v=>'<td class="'+(Math.abs(v)>.005?'rd':'gn')+'" style="font-weight:700">'+fmt(v)+'</td>',
  cab=[['Hoja','l'],['Cuenta','l'],['Nombre','l'],'Saldo del periodo'];
 const con=D.con.length?tablaRes(cab.concat([['Modelo / impuesto','l'],'Impuesto AEAT','Diferencia']),D.con.map(f=>'<tr>'+base(f)+'<td class="l" style="white-space:normal;min-width:150px">'+esc(f.modelo)+'</td><td>'+(f.imp==null?'—':fmt(f.imp))+'</td>'+dif(f.dif)+'</tr>').join('')
   +'<tr class="tt"><td class="l">TOTAL</td><td></td><td></td><td>'+fmt(tot(D.con,'saldo'))+'</td><td></td><td>'+fmt(tot(D.con,'imp'))+'</td>'+dif(tot(D.con,'dif'))+'</tr>'):'<div class="mut">No hay cuentas con impuesto marcadas.</div>';
 const sin=D.sin.length?tablaRes(cab,D.sin.map(f=>'<tr>'+base(f)+'</tr>').join('')+'<tr class="tt"><td class="l">TOTAL</td><td></td><td></td><td>'+fmt(tot(D.sin,'saldo'))+'</td></tr>'):'<div class="mut">No hay cuentas sin impuesto marcadas.</div>';
 return ngTop(e,'CONCILIACIÓN CUENTAS - IMPUESTOS','Saldo de cada cuenta frente a su impuesto')
  +ngNota('Saldo = todo el mayor hasta el final del periodo (debe − haber). Impuesto AEAT = lo que hay en Presentados (la Seguridad Social, en Nóminas), con el mismo signo que el saldo; «—» es que no hay dato. Las cuentas salen de las marcadas en Configuración (doble clic en la empresa).')
  +((e.mayor||[]).length?'':ngNota('⚠ Falta cargar el mayor (extracto contable).',1))
  +'<div class="row" style="margin:0 18px 8px;gap:8px;align-items:center"><b>Periodo</b>'+sel+'</div>'
  +ngCaja('Cuentas con impuestos',con)+ngCaja('Cuentas sin impuestos',sin)+'</div>'}
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='ciPer'){ui.ciPer=t.value;render()}});
anadirTab('Conciliaciones contables','Cuentas - Impuestos',e=>vCuentasImp(e));
