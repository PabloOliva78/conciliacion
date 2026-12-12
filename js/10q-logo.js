/* ===== Logo de la empresa: se sube en Empresas → Configuración → Identificación e IVA y sustituye al rótulo «Conciliación» del menú lateral.
   La imagen se reduce y se guarda dentro de los datos de la empresa (e.cfg.logo, como imagen incrustada): no sale del equipo. ===== */
function logoCab(e){const l=e&&e.cfg&&e.cfg.logo;
 if(l)return'<div class="logoemp"><img src="'+esc(l)+'" alt="'+esc(e.nombre)+'"></div>';
 return e?'<h1>'+esc(e.nombre)+'</h1>':'<h1></h1>'}
function logoReducir(url,tipo){return new Promise((ok,ko)=>{if(/svg/.test(tipo)){ok(url);return}
 const im=new Image();im.onload=()=>{const k=Math.min(1,360/im.width,140/im.height),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);ok(c.toDataURL('image/png'))};
 im.onerror=()=>ko(new Error('No se puede leer la imagen'));im.src=url})}
Acc.on('change',ev=>{const t=ev.target;if(!t||t.id!=='cfgLogo')return;const e=E(),f=t.files&&t.files[0];t.value='';if(!e||!f)return;
 if(!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(f.type)){alert('El logo tiene que ser una imagen PNG, JPG, WEBP, GIF o SVG.');return}
 if(f.size>2*1024*1024){alert('La imagen pesa más de 2 MB: usa una más pequeña.');return}
 Progreso.con('Cargando el logo · '+f.name,async p=>{await p(20,'Leyendo la imagen…');const url=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ko(new Error('No se puede leer el fichero'));r.readAsDataURL(f)});
  await p(60,'Ajustando el tamaño…');const pq=await logoReducir(url,f.type);if(pq.length>400000)throw new Error('La imagen es demasiado grande incluso reducida');(e.cfg??={}).logo=pq;await p(90,'Guardando…');save()}).then(()=>render()).catch(x=>alert(x.message))});
Acc.on('click',ev=>{const b=ev.target.closest&&ev.target.closest('#cfgLogoQ');if(!b)return;const e=E();if(!e||!e.cfg)return;delete e.cfg.logo;save();render()});
MODS.Empresas.t.push('Copia de seguridad'); // última pestaña de Empresas (la dibuja vCopiaSeg en 10g-nuevos.js); va en el último fichero 10x para quedar detrás de Códigos D365
