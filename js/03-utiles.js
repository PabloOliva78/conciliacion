const E=()=>db.emp.find(e=>e.id===db.sel);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=s=>{s=String(s??'').trim().replace(/\s|€/g,'');if(!s)return 0;if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(',','.');return parseFloat(s)||0};
const fmt=n=>(Math.abs(n)<.005?0:n).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'});
const mes=f=>{f=String(f||'').trim();let m=f.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);if(m)return m[3]+'-'+m[2].padStart(2,'0');m=f.match(/^(\d{4})-(\d{2})/);return m?m[1]+'-'+m[2]:'sin fecha'};
const cls=d=>Math.abs(d)>db.aj.tol?'rd':'gn';
const dc=d=>`<td class="${cls(d)}">${fmt(d)}</td>`;
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
