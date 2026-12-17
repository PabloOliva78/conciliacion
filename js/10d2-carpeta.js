/* Presentados · Documentos PDF: en vez de subir los PDF, la app los lee de la carpeta de impuestos del PC (todos los ejercicios).
   Solo lee: no copia los PDF, guarda la ruta, el modelo, el periodo, los importes y las casillas (van en la copia de seguridad).
   Entran los PDF con el nombre de la empresa abierta y un modelo reconocible; los borradores no cuentan. Nada sale del equipo. */
const pdfNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
const pdfNomEmp=n=>pdfNorm(String(n||'').replace(/[,\s]+S\.?\s*[AL]\.?(\s*U\.?)?\s*$/i,''));
function pdfEsDeclaracion(nombre,emp){const n=' '+pdfNorm(String(nombre).replace(/\.pdf$/i,''))+' ';return /\.pdf$/i.test(nombre)&&!!emp&&n.includes(' '+emp+' ')&&!/ BORRADOR| PARA EDITAR/.test(n)&&!!pdfDetectar(nombre,'','').modelo}
/* periodo escrito en el nombre («MOD 303 11 …», «MOD 111 1T …») cuando el PDF no lo dice */
function pdfPerNombre(n,anio){const m=/MOD\w*\.?\s*\d{3}\s+(0[1-9]|1[0-2]|[1-4]\s?T|0A)(?!\d)/i.exec(n),y=(String(n).match(/(?<!\d)20\d{2}(?!\d)/)||[])[0]||anio;if(!m||!y)return'';const p=m[1].toUpperCase().replace(/\s/g,'');return p==='0A'?String(y):p.endsWith('T')?y+'-T'+p[0]:y+'-'+p}
/* si el PDF dice trimestre (p. ej. un 115 mensual marcado 1T) pero el nombre trae el mes de ese trimestre («MOD 115 03 …»), manda el mes del nombre */
function pdfPerSegunNombre(n,per){const q=/^(\d{4})-T([1-4])$/.exec(String(per||'')),m=/MOD\w*\.?\s*\d{3}\s+(0[1-9]|1[0-2])(?!\d)/i.exec(String(n));return q&&m&&Math.ceil(+m[1]/3)===+q[2]?q[1]+'-'+m[1]:per}
/* mes escrito en el nombre del fichero: «MOD 115 03 …» o «… JUNIO 2026» */
function pdfMesNombre(n){const m=/MOD\w*\.?\s*\d{3}\s+(0[1-9]|1[0-2])(?!\d)/i.exec(String(n));if(m)return m[1];const i=MESES_ES.findIndex(x=>String(n).toUpperCase().includes(x.toUpperCase()));return i<0?'':String(i+1).padStart(2,'0')}
/* un PDF ya cargado se vuelve a leer si no dio importes, si no están en Presentados o si quedó en un mes que no es el de su nombre */
function pdfSospechoso(e,d){if(!d.modelo||!MODELOS[d.modelo])return false;if(!d.imp||!d.per)return true;const m=pdfMesNombre(d.nombre);if(m&&!String(d.per).endsWith('-'+m)&&/-(\d\d|T\d)$/.test(d.per))return true;return !((e.pres||{})[d.modelo]||{})[pdfClave(d)]}
/* quita lo que pasaron los PDF mal colocados y vuelve a pasar lo de los que de verdad son de esos periodos */
function pdfRecolocar(e,viejos){const claves=new Set();for(const d of viejos){if(!d.imp||!d.per||!MODELOS[d.modelo])continue;const k=pdfClave(d),t=((e.pres||{})[d.modelo]||{})[k];claves.add(d.modelo+'|'+k);if(!t)continue;for(const c in d.imp)if(c[0]!=='_'&&t[c]===d.imp[c])delete t[c];if(!Object.keys(t).length)delete e.pres[d.modelo][k]}
 let n=0;for(const d of e.pdf||[])if(d.imp&&d.per&&MODELOS[d.modelo]){const k=d.modelo+'|'+pdfClave(d);if(claves.has(k)||!d.ap){const x=pdfAplicar(e,d,false);if(x){d.ap=x;n+=x}}}return n}
const PdfCarpeta=(()=>{
 let h=null,leida=false;
 const kv=(modo,fn)=>new Promise((res,rej)=>{const q=indexedDB.open('conc-pdfdir',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{try{const tx=q.result.transaction('kv',modo),r=fn(tx.objectStore('kv'));tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error)}catch(e){rej(e)}};q.onerror=()=>rej(q.error)});
 async function dir(cambiar){
  if(typeof showDirectoryPicker!=='function')throw new Error('abre la app en Edge o Chrome');
  if(!h&&!leida){leida=true;try{h=await kv('readonly',s=>s.get('dir'))||null}catch(e){}}
  if(!h||cambiar){h=await showDirectoryPicker({id:'conc-impuestos',mode:'read'});try{await kv('readwrite',s=>s.put(h,'dir'))}catch(e){}}
  if(await h.queryPermission({mode:'read'})!=='granted'&&await h.requestPermission({mode:'read'})!=='granted')throw new Error('sin permiso para leer la carpeta');
  return h}
 async function*recorrer(d,rel){for await(const[n,x]of d.entries()){const r=rel?rel+'/'+n:n;if(x.kind==='directory')yield*recorrer(x,r);else yield[r,n,x]}}
 async function bytes(rel){try{const partes=rel.split('/');let d=await dir(false);for(const p of partes.slice(0,-1))d=await d.getDirectoryHandle(p);return await(await(await d.getFileHandle(partes[partes.length-1])).getFile()).arrayBuffer()}catch(e){return null}}
 async function leer(cambiar){const e=E();if(!e)return'Primero crea o selecciona una empresa.';
  const raiz=await dir(cambiar),emp=pdfNomEmp(e.nombre);let nuevos=0,ya=0,mal=0,sin=0,aplicados=0;
  await Progreso.con('Leyendo la carpeta de impuestos',async p=>{
   await p(1,'Buscando los PDF de '+e.nombre+'…');
   const visto=new Map((e.pdf||[]).map(d=>[d.nombre+'|'+d.tam,d])),cand=[],viejos=[],hechos=new Set();
   for await(const[rel,n,x]of recorrer(raiz,'')){if(!pdfEsDeclaracion(n,emp))continue;const f=await x.getFile(),k=f.name+'|'+f.size;if(hechos.has(k))continue;hechos.add(k);const d=visto.get(k);if(d){if(!pdfSospechoso(e,d)){ya++;continue}viejos.push(d)}cand.push({rel,f,d})}
   cand.sort((a,b)=>b.f.lastModified-a.f.lastModified); // lo más reciente manda: los importes solo rellenan celdas vacías
   for(let i=0;i<cand.length;i++){const{rel,f,d:antes}=cand[i];await p(2+96*i/cand.length,f.name+' ('+(i+1)+'/'+cand.length+')');
    try{const buf=await f.arrayBuffer();if(new TextDecoder('latin1').decode(new Uint8Array(buf,0,5))!=='%PDF-'){mal++;continue}
     const anio=(rel.match(/(?:^|\/)(20\d{2})\//)||[])[1]||(f.name.match(/(?<!\d)20\d{2}(?!\d)/)||[])[0]||presYear(e);
     const{det,legible,lec,cas}=await pdfAnalizar(f.name,buf,anio);if(!det.per)det.per=pdfPerNombre(f.name,anio);
     const meta={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),nombre:f.name,rel,tam:f.size,fecha:new Date(f.lastModified).toLocaleDateString('es-ES'),modelo:det.modelo,per:det.per,legible};
     if(lec){meta.imp=lec.imp;if(lec.aviso)meta.aviso=lec.aviso}else sin++;
     if(cas&&Object.keys(cas).length)meta.cas=cas;
     if(antes){meta.id=antes.id;e.pdf=e.pdf.filter(z=>z!==antes)}(e.pdf??=[]).push(meta);if(antes)ya++;else nuevos++}
    catch(x){mal++}
    if(i%50===49)save()}
   await p(99,'Guardando…');aplicados=pdfRecolocar(e,viejos);save()});
  return nuevos+' declaraciones nuevas leídas; '+ya+' ya estaban.\n'+aplicados+' importes pasados a Presentados (solo en celdas vacías).'+(sin?'\n'+sin+' sin importes legibles: revísalas en la lista.':'')+(mal?'\n'+mal+' no se pudieron abrir.':'')+(!nuevos&&!ya?'\nNo hay PDF con el nombre «'+emp+'» en esa carpeta.':'')}
 return{leer,bytes}})();
const vPdfCarpeta=()=>'<div style="margin:0 18px 10px;border:1px solid var(--azul);background:var(--azul-t);border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>Carpeta de impuestos del PC</b><div class="mut">Lee todos los ejercicios de la carpeta que elijas (IMPUESTOS EMPRESAS). Los borradores no cuentan. No se sube nada.</div></div><button data-pdfc="leer" style="border-radius:999px;font-weight:600">Leer la carpeta</button><button data-pdfc="cambiar" style="border-radius:999px">Cambiar carpeta</button></div>';
const pdfFilaCas=d=>'<tr><td class="l" colspan="7" style="white-space:normal"><div style="display:flex;flex-wrap:wrap;gap:6px;padding:4px">'+Object.keys(d.cas).sort((a,b)=>+a-+b).map(k=>'<span style="border:1px solid var(--azul);background:var(--azul-t);border-radius:999px;padding:1px 10px"><span class="mut">['+esc(k)+']</span> <b>'+fmt(d.cas[k])+'</b></span>').join('')+'</div></td></tr>';
if(typeof Acc!=='undefined')Acc.on('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-pdfc],[data-pdfcas]');if(!t)return;
 if(t.dataset.pdfc){PdfCarpeta.leer(t.dataset.pdfc==='cambiar').then(m=>{alert(m);render()}).catch(x=>{if(x.name!=='AbortError')alert('No se pudo leer la carpeta: '+x.message)});return}
 ui.pdfCas=ui.pdfCas===t.dataset.pdfcas?'':t.dataset.pdfcas;render()});
/* Presentados · Importes: botón que abre el PDF de ese impuesto y periodo desde la carpeta de impuestos (con varios, deja elegir) */
const presPdfs=(e,m,p)=>(e.pdf||[]).filter(d=>d.modelo===m&&d.per&&MODELOS[m]&&pdfClave(d)===p);
function presPdfBtn(e,m,p){if(!(e.pdf||[]).length)return'';const l=presPdfs(e,m,p),s='display:inline-block;vertical-align:middle;margin-left:8px;border-radius:999px;padding:0 9px;font-size:12px;min-height:0;';
 return l.length?'<button contenteditable="false" data-prpdf="'+m+'|'+p+'" title="'+esc(l.map(d=>d.nombre).join('\n'))+'" style="'+s+'border:1px solid var(--rojo);background:var(--rojo-t);color:var(--rojo);font-weight:600;cursor:pointer">PDF'+(l.length>1?' '+l.length:'')+'</button>':'<span class="mut" style="'+s+'border:1px dashed #c9d3e3">sin PDF</span>'}
if(typeof Acc!=='undefined')Acc.on('click',async ev=>{const t=ev.target.closest&&ev.target.closest('[data-prpdf]');if(!t)return;const e=E();if(!e)return;const[m,p]=t.dataset.prpdf.split('|'),l=presPdfs(e,m,p);if(!l.length)return;
 let d=l[0];if(l.length>1){const n=prompt('Hay '+l.length+' declaraciones de ese periodo. Escribe el número:\n'+l.map((x,i)=>(i+1)+'. '+x.nombre).join('\n'),'1');if(n===null)return;d=l[+n-1];if(!d)return}
 const b=d.rel?await PdfCarpeta.bytes(d.rel):await Almacen.leerArchivo(d.id);if(!b){alert('No se puede abrir «'+d.nombre+'»: comprueba la carpeta en Documentos PDF.');return}
 const url=URL.createObjectURL(new Blob([b],{type:'application/pdf'}));window.open(url,'_blank');setTimeout(()=>URL.revokeObjectURL(url),60000)});