// MÓDULO «FILTROS EN CADENA» (puro, sin DOM ni estado global).
// FC = [[clave, nombre, valor(línea)]]; F = { clave: valor elegido }; base = líneas del libro/periodo.
// Interfaz: filtroPasa(FC,F,línea,saltar) · filtroOpciones(FC,F,base,clave,numericas) · filtroLimpiar(FC,F,base,numericas)
// Regla: las opciones de cada filtro salen de las líneas que dejan pasar los OTROS filtros; el valor vacío se codifica como VACIO («(vacío)» en pantalla).
const VACIO='\u2205';
const filtroV=(f,r)=>{const v=f(r);return v===''?VACIO:v};
const filtroPasa=(FC,F,r,skip)=>FC.every(([k,,f])=>k===skip||!F[k]||filtroV(f,r)===F[k]);
const filtroOpciones=(FC,F,base,k,NUMK)=>{const f=FC.find(x=>x[0]===k)[2],esNum=NUMK.has(k);return[...new Set(base.filter(r=>filtroPasa(FC,F,r,k)).map(r=>filtroV(f,r)))].sort((a,b)=>a===VACIO?-1:b===VACIO?1:esNum?num(a)-num(b):a.localeCompare(b,'es',{numeric:true}))};
// una selección que ya no tiene líneas (porque otro filtro la dejó sin opciones) se quita sola
const filtroLimpiar=(FC,F,base,NUMK)=>{for(let i=0;i<FC.length;i++)for(const[k]of FC)if(F[k]&&!filtroOpciones(FC,F,base,k,NUMK).includes(F[k]))delete F[k]};
