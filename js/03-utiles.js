const E=()=>db.emp.find(e=>e.id===db.sel);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=s=>{s=String(s??'').trim().replace(/\s|€/g,'');if(!s)return 0;if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(',','.');return parseFloat(s)||0};
/* un único formateador: crear uno nuevo con toLocaleString en cada celda costaba segundos con decenas de miles de líneas */
const NF_ES=new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'});
const fmt=n=>typeof n==='number'?NF_ES.format(Math.abs(n)<.005?0:n):(Math.abs(n)<.005?0:n).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'});
const MES_C=new Map();
const mes=f0=>{if(typeof f0==='string'){const c=MES_C.get(f0);if(c!==undefined)return c}let f=String(f0||'').trim(),r;let m=f.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);if(m)r=m[3]+'-'+m[2].padStart(2,'0');else{m=f.match(/^(\d{4})-(\d{2})/);r=m?m[1]+'-'+m[2]:'sin fecha'}if(typeof f0==='string'){if(MES_C.size>200000)MES_C.clear();MES_C.set(f0,r)}return r};
/* Estado de conciliación: UN solo juez para toda la app (tolerancia db.aj.tol) */
const MARGEN_CUADRE=1; /* una cuenta, un libro o un modelo se dan por cuadrados con ±1 € de diferencia (o la tolerancia de Ajustes si es mayor) */
const fuera=d=>d!=null&&Math.abs(d)>Math.max(db.aj.tol,MARGEN_CUADRE)+1e-9;
/* Márgenes de «cuadra» por tipo de comparación: todos aquí (antes el 0,9 estaba escrito a mano en 4 ficheros). cuadra(dif,tipo) es el único juez; sin tipo vale el margen general. */
const MARGEN={c303:.9,sociedades:.9,laboral:.9,nominas:.9};
const cuadra=(d,t)=>Math.abs(+d||0)<=(MARGEN[t]??MARGEN_CUADRE)+1e-9;
const margenTxt=t=>'±'+fmt(MARGEN[t]??MARGEN_CUADRE)+' €';
const ngR=x=>Math.round((+x||0)*100)/100+0; /* redondeo a céntimos común (el -0 pasa a 0) */
/* Pieza ASIENTO: lo que se sabe de un número de asiento, en un solo sitio.
   · clave: el número sin el HER- delante, para comparar un asiento del libro con el del mayor
   · esLiquidacion: HER- y exactamente cuatro cifras (la liquidación mensual del ERP)
   · delDebe: nuevo número de un asiento con importe en el debe (4720.0): liquidación -> OD-dddd, 02… -> HER-02…, 01… -> OD-01…; null si no cambia */
const Asiento={txt:a=>String(a==null?'':a).trim(),clave:a=>Asiento.txt(a).replace(/^HER-/i,''),esLiquidacion:a=>/^HER-\d{4}$/i.test(Asiento.txt(a)),delDebe:a=>{a=Asiento.txt(a);return Asiento.esLiquidacion(a)?'OD-'+a.slice(4):/^02/.test(a)?'HER-'+a:/^01/.test(a)?'OD-'+a:null}};
const estadoConc=(dif,noConcilia)=>noConcilia?['no','No concilia','']:dif==null?['pend','Pendiente','y']:fuera(dif)?['dif','Diferencia','r']:['ok','Cuadra','g'];
const badgeConc=(dif,noConcilia)=>{const[,t,c]=estadoConc(dif,noConcilia);return`<span class="bd${c?' '+c:''}">${t}</span>`};
const cls=d=>fuera(d)?'rd':'gn';
const dc=d=>`<td class="${cls(d)}">${fmt(d)}</td>`;
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
