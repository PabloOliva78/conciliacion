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
const estadoConc=(dif,noConcilia)=>noConcilia?['no','No concilia','']:dif==null?['pend','Pendiente','y']:fuera(dif)?['dif','Diferencia','r']:['ok','Cuadra','g'];
const badgeConc=(dif,noConcilia)=>{const[,t,c]=estadoConc(dif,noConcilia);return`<span class="bd${c?' '+c:''}">${t}</span>`};
const cls=d=>fuera(d)?'rd':'gn';
const dc=d=>`<td class="${cls(d)}">${fmt(d)}</td>`;
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
