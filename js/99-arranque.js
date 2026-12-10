if(Almacen.asincrono)Almacen.cargar().then(d=>{db=d;render();Copia.arrancar()}).catch(x=>{alert('No se pudo abrir el almacén local: '+x.message);render()});else render();
