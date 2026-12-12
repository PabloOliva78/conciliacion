/* ===== Acciones: una sola entrada de eventos para toda la app =====
   Antes cada pantalla registraba sus propios clics y cambios sobre document (54 oyentes). Ahora hay un único oyente por tipo de evento
   que reparte a los manejadores en el orden en que se registraron, y un fallo en uno no impide que corran los demás.
   Acc.on(tipo, fn)               fn(evento)
   Acc.sel(tipo, selector, fn)    fn(elemento, evento), solo si el clic cae dentro de un elemento que cumple el selector */
const Acc=(()=>{const L={},puestos=new Set();
 const reparte=ev=>{for(const fn of L[ev.type]||[]){try{const r=fn(ev);if(r&&typeof r.catch==='function')r.catch(x=>console.error('Acc',ev.type,x))}catch(x){console.error('Acc',ev.type,x)}}};
 return{on(tipo,fn){(L[tipo]??=[]).push(fn);if(!puestos.has(tipo)){puestos.add(tipo);document.addEventListener(tipo,reparte)}},
  sel(tipo,selector,fn){this.on(tipo,ev=>{const t=ev.target&&ev.target.closest?ev.target.closest(selector):null;if(t)return fn(t,ev)})},
  cuantos(){return Object.fromEntries(Object.entries(L).map(([k,v])=>[k,v.length]))}}})();