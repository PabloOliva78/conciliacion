/* ===== Tabla: tope de filas común =====
   Una lista con decenas de miles de filas bloqueaba la pantalla (el 349 llegó a pintar 5 MB). Todas las listas largas pasan por aquí:
   Tabla.tope(clave, filas, n) → { filas: las que se pintan, nota: aviso con el botón «Mostrar todas» (o '' si caben) }. */
const Tabla={TOPE:300,
 tope(clave,filas,n){n=n||this.TOPE;const todo=!!(ui.tablaTodo&&ui.tablaTodo[clave]);if(filas.length<=n)return{filas,nota:''};
  return{filas:todo?filas:filas.slice(0,n),nota:'<div class="mut" style="margin:0 0 6px">'+(todo?'Se muestran las '+filas.length+'. <button data-tabla-todo="'+clave+'|0">Mostrar solo las primeras '+n+'</button>':'Se muestran las primeras '+n+' de '+filas.length+' (los totales y resúmenes las incluyen todas). <button data-tabla-todo="'+clave+'|1">Mostrar todas</button>')+'</div>'}}};
Acc.sel('click','[data-tabla-todo]',b=>{const a=b.dataset.tablaTodo.split('|');(ui.tablaTodo??={})[a[0]]=a[1]==='1';render()});