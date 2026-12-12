/* ===== Celdas: guardar lo que se teclea, en un solo sitio =====
   Cada pestaña con casillas escribía su propia versión de «leer el texto, convertirlo, guardarlo en e.a.b.c y limpiar los huecos».
   Celdas.poner(e, ruta, v)    escribe v en la ruta, creando los objetos (o listas si la clave siguiente es un número); no borra nada
   Celdas.guardar(e, ruta, v)  igual, pero con v === null borra el dato y quita los contenedores que se queden vacíos
   Celdas.leer(e, ruta)        el dato o undefined
   Celdas.importe(txt)         texto tecleado → número con 2 decimales (acepta 1.234,56 · 1234,56 · 1234.56 · 21 %) */
const Celdas={
 poner(e,ruta,v){let o=e;for(let i=0;i<ruta.length-1;i++){const k=ruta[i];if(o[k]==null)o[k]=/^\d+$/.test(String(ruta[i+1]))?[]:{};o=o[k]}o[ruta[ruta.length-1]]=v},
 guardar(e,ruta,v){const pila=[e];let o=e;for(const k of ruta.slice(0,-1)){if(v===null&&o[k]===undefined)return;o=o[k]??={};pila.push(o)}
  const u=ruta[ruta.length-1];if(v===null)delete o[u];else o[u]=v;
  for(let i=pila.length-1;i>0;i--){if(Object.keys(pila[i]).length)break;delete pila[i-1][ruta[i-1]]}},
 leer(e,ruta){let o=e;for(const k of ruta){if(o==null)return undefined;o=o[k]}return o},
 importe(txt){return Math.round(num(String(txt==null?'':txt).replace('%',''))*100)/100}};