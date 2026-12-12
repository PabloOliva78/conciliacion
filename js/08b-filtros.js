// MÓDULO «FILTROS EN CADENA» (puro, sin DOM ni estado global).
// FC = [[clave, nombre, valor(línea)]]; F = { clave: valor elegido }; base = líneas del libro/periodo.
// Interfaz: filtroPasa(FC,F,línea,saltar) · filtroOpciones(FC,F,base,clave,numericas) · filtroLimpiar(FC,F,base,numericas)
// Regla: las opciones de cada filtro salen de las líneas que dejan pasar los OTROS filtros; el valor vacío se codifica como VACIO («(vacío)» en pantalla).
const VACIO='\u2205';
const filtroV=(f,r)=>{const v=f(r);return v===''?VACIO:v};
const filtroPasa=(FC,F,r,skip)=>FC.every(([k,,f])=>k===skip||!F[k]||filtroV(f,r)===F[k]);
const COL_ES=new Intl.Collator('es',{numeric:true});
// Con muchos valores distintos (asientos, facturas, importes de decenas de miles de líneas) el comparador Intl es lento: se ordena por una clave de texto precalculada (sin mayúsculas ni tildes, números con ceros a la izquierda), que da el mismo orden y es mucho más rápido.
const FILTRO_RAPIDO=3000;
const filtroClave=v=>String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\d+/g,m=>m.length<16?'0'.repeat(16-m.length)+m:m);
const filtroOpciones=(FC,F,base,k,NUMK)=>{const f=FC.find(x=>x[0]===k)[2],esNum=NUMK.has(k),L=[...new Set(base.filter(r=>filtroPasa(FC,F,r,k)).map(r=>filtroV(f,r)))];
 if(L.length>FILTRO_RAPIDO&&!esNum){const K=new Map(L.map(v=>[v,v===VACIO?'':filtroClave(v)]));return L.sort((a,b)=>{const x=K.get(a),y=K.get(b);return x<y?-1:x>y?1:0})}
 if(L.length>FILTRO_RAPIDO&&esNum){const K=new Map(L.map(v=>[v,v===VACIO?-Infinity:num(v)]));return L.sort((a,b)=>K.get(a)-K.get(b))}
 return L.sort((a,b)=>a===VACIO?-1:b===VACIO?1:esNum?num(a)-num(b):COL_ES.compare(a,b))};
// una selección que ya no tiene líneas (porque otro filtro la dejó sin opciones) se quita sola
const filtroLimpiar=(FC,F,base,NUMK)=>{if(!FC.some(([k])=>F[k]))return;for(let i=0;i<FC.length;i++)for(const[k]of FC)if(F[k]&&!filtroOpciones(FC,F,base,k,NUMK).includes(F[k]))delete F[k]};
