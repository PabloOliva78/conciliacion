/* Presentados · Documentos PDF: sitio donde dejar los PDF de las declaraciones presentadas (justificantes de la AEAT, etc.).
   Los PDF se guardan SOLO en este equipo (almacén del navegador, aparte de los datos de la empresa); en la ficha de la empresa
   queda únicamente la lista: nombre, modelo, periodo, tamaño y fecha. Nada sale del equipo. */
const PDF_MODELOS=['036','037','111','115','123','130','131','180','190','193','200','202','232','303','347','349','390','583','592','A22','INT'];
/* Intrastat no tiene número de modelo: se reconoce por estas palabras del nombre o del texto */
const PDF_INTRASTAT=/INTRASTAT|EXPORTACIONES?\s*(?:UE|INTRA)|EXPEDICION|INTRACOMUNIT|ENTREGAS?\s*(?:UE|INTRA)|ADQUISICIONES?\s*(?:UE|INTRA)|INTRODUCCION/;
const pdfMB=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
const pdfEtiqPer=p=>{if(/^\d{4}-0A$/.test(String(p)))return'0A · año '+String(p).slice(0,4);const m=String(p).match(/^(\d{4})-(\d{2})$/),q=String(p).match(/^(\d{4})-T([1-4])$/);return m?MESES_ES[+m[2]-1].charAt(0).toUpperCase()+MESES_ES[+m[2]-1].slice(1)+' '+m[1]:q?q[2]+'T '+q[1]:/^\d{4}$/.test(p)?'Ejercicio '+p:'—'};
/* texto de las operaciones de texto de un flujo de contenido PDF ((…) Tj y […] TJ) */
function pdfTextoDe(t){const out=[];for(const g of String(t).matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj|\[((?:\\.|[^\]])*)\]\s*TJ/g)){
 let cad=g[1];if(cad===undefined){cad='';for(const x of g[2].matchAll(/\(((?:\\.|[^\\)])*)\)|(-?\d+(?:\.\d+)?)/g)){if(x[1]!==undefined)cad+=x[1];else if(+x[2]<-200)cad+=' '}}out.push(cad.replace(/\\([()\\])/g,'$1'))}return out.join(' ')}
/* Extrae el texto de un PDF sencillo (flujos sin cifrar, con o sin compresión Flate). Si no puede, devuelve ''. */
async function pdfTexto(buf){try{
 const u=new Uint8Array(buf),s=new TextDecoder('latin1').decode(u),re=/stream\r?\n/g,out=[];let m,n=0;
 while((m=re.exec(s))&&n<300){const ini=m.index+m[0].length,fin=s.indexOf('endstream',ini);if(fin<0)break;re.lastIndex=fin;
  const cab=s.slice(Math.max(0,m.index-300),m.index);let d=u.subarray(ini,fin);
  if(/FlateDecode/.test(cab)){try{d=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}catch(e){continue}}
  const t=new TextDecoder('latin1').decode(d);if(!/\b(Tj|TJ)\b/.test(t))continue;n++;out.push(pdfTextoDe(t))}
 return out.join(' ')}catch(e){return''}}
/* Modelo y periodo a partir del nombre del fichero y del texto del PDF (si se pudo leer). Siempre se pueden corregir a mano. */
function pdfDetectar(nombre,texto,anioPorDefecto){
 const T=(String(nombre)+' '+String(texto||'')).toUpperCase();
 let modelo=((T.match(/MOD(?:ELO)?\.?\s*(?:N[º°O]?\.?\s*)?(\d{3})/)||[])[1])||'';
 if(!PDF_MODELOS.includes(modelo))modelo=(String(nombre).match(/(?<!\d)\d{3}(?!\d)/g)||[]).find(x=>PDF_MODELOS.includes(x))||'';
 if(!modelo&&/(?<![A-Z0-9])A22(?![A-Z0-9])/.test(T))modelo='A22';
  if(!modelo&&PDF_INTRASTAT.test(T.normalize('NFD').replace(/[\u0300-\u036f]/g,'')))modelo='INT';
 const y=(T.match(/(?<!\d)(20\d{2})(?!\d)/)||[])[1]||String(anioPorDefecto||'');
 let per='';const q=T.match(/(?<![\dA-Z])([1-4])\s*T(?![A-Z])/)||T.match(/(?<![A-Z])T([1-4])(?![\dA-Z])/)||T.match(/([1-4])\s*(?:º|°)?\s*TRIM/);
 const mi=MESES_ES.findIndex(x=>T.includes(x.toUpperCase()));
 if(q&&y)per=y+'-T'+q[1];else if(mi>=0&&y)per=y+'-'+String(mi+1).padStart(2,'0');else{const mm=String(nombre).match(/(20\d{2})[-_. ](0[1-9]|1[0-2])(?!\d)/);if(mm)per=mm[1]+'-'+mm[2];else if(y&&['180','190','193','200','232','347','390'].includes(modelo))per=y}
 return{modelo,per}}
/* modelo por un número de 3 cifras en la cabecera del documento (si el texto no dice «Modelo …») */
const pdfModeloDe=P=>{for(const it of P.slice(0,3)){const x=it.find(i=>PDF_MODELOS.includes(i.t.trim())&&/^\d{3}$/.test(i.t.trim())&&i.y>=700&&i.x>=480);if(x)return x.t.trim()}return''};
const pdfOpcionesPer=(sel,y)=>'<option value="">—</option>'+[y,...[1,2,3,4].map(q=>y+'-T'+q),...Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0')),(y-1)+'-0A'].map(p=>'<option value="'+p+'"'+(p===sel?' selected':'')+'>'+pdfEtiqPer(p)+'</option>').join('')+(sel&&!String(sel).startsWith(y)?'<option value="'+esc(sel)+'" selected>'+esc(pdfEtiqPer(sel))+'</option>':'');
const pdfImpCelda=d=>d.imp?esc(pdfResumenImp(d))+(d.aviso?' <span class="bd y" title="'+esc(d.aviso)+'">revisar</span>':'')+(d.ap?' <span class="bd g">en Importes</span>':''):d.legible===false?'<span class="mut">PDF sin texto (imagen): no se puede leer</span>':d.modelo==='200'?'<span class="mut" title="No se ha encontrado la hoja resumen del 200 (cuota íntegra y resultado). Escribe los importes en Presentados · Importes.">importes a mano (no se encuentra la hoja resumen)</span>':'<span class="mut">—</span>';
function vPresPdf(e){
 const todos=(e.pdf||[]).slice().sort((a,b)=>(a.modelo?0:1)-(b.modelo?0:1)||(a.modelo||'').localeCompare(b.modelo||'',undefined,{numeric:true})||(a.per||'').localeCompare(b.per||'')||String(a.nombre).localeCompare(String(b.nombre))),y=String(presYear(e)),anio=d=>String(d.per||'').slice(0,4),
  anios=[...new Set([y,...todos.map(anio).filter(Boolean)])].sort().reverse(),ej=ui.pdfEj==='*'||anios.includes(ui.pdfEj)?ui.pdfEj:y,l=ej==='*'?todos:todos.filter(d=>anio(d)===ej);
 const filas=l.map(d=>'<tr><td class="l">'+esc(d.nombre)+'</td><td><select data-pdfm="'+d.id+'"><option value="">—</option>'+PDF_MODELOS.map(m=>'<option value="'+m+'"'+(m===d.modelo?' selected':'')+'>'+(m==='INT'?'Intrastat':m)+'</option>').join('')+'</select></td><td><select data-pdfp="'+d.id+'">'+pdfOpcionesPer(d.per,String(d.per||y).slice(0,4)||y)+'</select></td><td class="l" style="white-space:nowrap"><div style="max-width:33vw;overflow:hidden;text-overflow:ellipsis" title="'+esc(d.imp?pdfResumenImp(d):'')+'">'+pdfImpCelda(d)+'</div></td><td style="white-space:nowrap">'+pdfMB(d.tam)+'</td><td style="white-space:nowrap">'+esc(d.fecha||'')+'</td><td style="white-space:nowrap"><div style="display:flex;gap:6px;justify-content:center;align-items:center">'+(d.imp&&d.per&&MODELOS[d.modelo]?'<button class="pdfi" data-pdfi="'+d.id+'" title="Pasar a Importes los importes leídos de este PDF">Importes</button>':'<span style="width:72px"></span>')+'<button class="pdfb" data-pdfa="'+d.id+'" title="Abrir el PDF">PDF</button>'+(d.cas?'<button class="pdfb" data-pdfcas="'+d.id+'" title="Ver las casillas leídas">Casillas</button>':'')+'<button class="pdfx" data-pdfq="'+d.id+'" title="Quitar este PDF">✕</button></div></td></tr>'+(ui.pdfCas===d.id&&d.cas?pdfFilaCas(d):'')).join('');
 const css='<style>.pdft td,.pdft th{white-space:nowrap;padding:3px 7px}.pdft th{position:sticky;top:0;z-index:2;background:#e8f0fe;box-shadow:0 2px 0 #1a73e8}.pdft td{font-size:15px}.pdft select{font-size:14px;padding:2px 6px;min-height:0}.pdft button.pdfi{border:1.5px solid #1a73e8;background:#e8f0fe;color:#16355f;border-radius:10px;padding:2px 9px;font-size:13px;width:72px;cursor:pointer}.pdft button.pdfb{border:1.5px solid #d93025;background:#fdecea;color:#d93025;border-radius:9px;padding:0;width:36px;height:28px;font-weight:800;font-size:12px;letter-spacing:.3px;cursor:pointer}.pdft button.pdfx{border:1.5px solid #d93025;background:#fff;color:#d93025;border-radius:50%;padding:0;width:28px;height:28px;font-size:15px;line-height:1;cursor:pointer}.pdft button.pdfx:hover,.pdft button.pdfb:hover{background:#fdecea}</style>',
  barra=todos.length?'<div class="row" style="margin:0 18px 8px;gap:10px;align-items:center"><b>Ejercicio</b><select id="pdfEj">'+anios.map(a=>'<option value="'+a+'"'+(a===ej?' selected':'')+'>'+a+'</option>').join('')+'<option value="*"'+(ej==='*'?' selected':'')+'>Todos</option></select><span class="mut">Ordenados por impuesto (modelo) y, dentro de cada uno, por periodo. Los PDF sin periodo solo salen en «Todos».</span></div>':'';
 return'<div class="mar"><div class="mtop"><b>DOCUMENTOS PDF</b><span>Declaraciones presentadas · '+esc(e.nombre)+'</span><span class="mtag">'+l.length+(l.length<todos.length?' de '+todos.length:'')+' documento'+(todos.length===1?'':'s')+'</span></div>'
  +vPdfCarpeta()
  +barra+(l.length?css+'<div class="mc pdfsc" style="margin:0 14px 12px;overflow:auto;max-height:calc(100vh - 360px);min-height:180px">'+tablaRes([['Documento','l'],'Modelo','Periodo',['Importes leídos','l'],'Tamaño','Cargado','Acciones'],filas,'pdft')+'</div>':'<div class="empty">'+(todos.length?'No hay PDF de este ejercicio. Elige «Todos» para ver el resto.':'Esta empresa no tiene PDF cargados.')+'</div>')
  +'<div class="mut" style="margin:0 18px 10px">El modelo y el periodo se deducen del nombre del fichero y del texto del PDF; si no acierta, corrígelo en la lista.</div></div>'}
/* texto, modelo, periodo, importes y casillas de un PDF */
async function pdfAnalizar(nombre,buf,anio){const P=await pdfPaginas(buf);let tx=pdfLineasDe(P).join(' ');if(tx.replace(/\f|\s/g,'').length<5)tx=await pdfTexto(buf);
 const legible=tx.replace(/\f|\s/g,'').length>=5,det=pdfDetectar(nombre,tx,anio);if(!det.modelo)det.modelo=pdfModeloDe(P);if(!det.modelo){const mm=/Modelo\s+(A22|\d{3})\b/i.exec(tx);if(mm&&PDF_MODELOS.includes(mm[1].toUpperCase()))det.modelo=mm[1].toUpperCase()}const pp=pdfPeriodoDe(P);if(pp)det.per=pp;
 det.per=pdfPerSegunNombre(nombre,det.per);if(det.modelo==='583'){const q=pdf583Per(tx);if(q)det.per=q}if(['180','190','193','200','232'].includes(det.modelo))det.per=(String(det.per).match(/^\d{4}/)||[String(anio)])[0];
 const lec=det.modelo?pdfImportes(det.modelo,P):null;if(det.modelo==='INT'&&lec&&lec.imp._per)det.per=lec.imp._per; // el Intrastat lleva su periodo dentro
 return{det,legible,lec,cas:det.modelo?pdfCasillasCG(P):null}}
/* carga común: selector y arrastrar-soltar. Devuelve el aviso para el usuario. */
async function cargarPdfs(files){const e=E();if(!e)return'Primero crea o selecciona una empresa.';
 const fs=[...files],nuevos=[],res=[];let aplicados=0;
 await Progreso.con('Cargando PDF',async p=>{let i=0;
  for(const f of fs){const a=100*i/fs.length,b=100*(i+1)/fs.length,ct=f.name+' ('+(i+1)+'/'+fs.length+')';i++;
   await p(a,ct);
   if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){res.push(f.name+' → no es un PDF');continue}
   if((e.pdf||[]).some(d=>d.nombre===f.name&&d.tam===f.size)){res.push(f.name+' → ya estaba cargado');continue}
   const buf=await Progreso.leer(f,p,a,a+(b-a)*.5);
   if(new TextDecoder('latin1').decode(new Uint8Array(buf,0,5))!=='%PDF-'){res.push(f.name+' → no parece un PDF válido');continue}
    await p(a+(b-a)*.6,'Leyendo '+f.name);const{det,legible,lec}=await pdfAnalizar(f.name,buf,presYear(e));
   const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
   await p(a+(b-a)*.85,'Guardando '+f.name);await Almacen.guardarArchivo(id,buf);
   const meta={id,nombre:f.name,tam:f.size,fecha:new Date().toLocaleDateString('es-ES'),modelo:det.modelo,per:det.per,legible};if(lec){meta.imp=lec.imp;if(lec.aviso)meta.aviso=lec.aviso}
   (e.pdf??=[]).push(meta);if(lec&&lec.imp._per&&det.modelo==='INT'){meta.per=lec.imp._per}if(lec&&meta.per){meta.ap=pdfAplicar(e,meta,false);if(meta.ap)aplicados+=meta.ap}nuevos.push(f.name)}
  await p(98,'Guardando…');save()});
 return nuevos.length+' PDF cargado'+(nuevos.length===1?'':'s')+'.'+(aplicados?'\n'+aplicados+' importe'+(aplicados===1?'':'s')+' pasado'+(aplicados===1?'':'s')+' a Presentados · Importes (solo en celdas vacías).':'')+(res.length?'\n'+res.join('\n'):'')}
function avisarPdfs(p){return p.then(m=>{alert(m);render()}).catch(x=>alert('No se pudo cargar el PDF: '+x.message))}
/* eventos propios de esta pestaña */
Acc.on('change',ev=>{const t=ev.target;if(!t)return;
 if(t.id==='pdfFile'&&t.files&&t.files.length){const fs=[...t.files];t.value='';avisarPdfs(cargarPdfs(fs));return}
 const e=typeof E==='function'?E():null;if(!e)return;
 if(t.dataset&&t.dataset.pdfm!==undefined){const d=(e.pdf||[]).find(x=>x.id===t.dataset.pdfm);if(d){d.modelo=t.value;save()}}
 if(t.dataset&&t.dataset.pdfp!==undefined){const d=(e.pdf||[]).find(x=>x.id===t.dataset.pdfp);if(d){d.per=t.value;save();render()}}});
Acc.on('click',async ev=>{const t=ev.target.closest&&ev.target.closest('[data-pdfa],[data-pdfq],[data-pdfi]');if(!t)return;const e=E();if(!e)return;
 if(t.dataset.pdfi){const d=(e.pdf||[]).find(x=>x.id===t.dataset.pdfi);if(d){if(confirm('Se escribirán en Presentados · Importes ('+d.modelo+' · '+pdfEtiqPer(d.per)+') los importes leídos de este PDF, sustituyendo lo que haya en esas celdas. ¿Continuar?')){d.ap=pdfAplicar(e,d,true);save();render()}}return}
 if(t.dataset.pdfa){const doc=(e.pdf||[]).find(x=>x.id===t.dataset.pdfa),b=doc&&doc.rel?await PdfCarpeta.bytes(doc.rel):await Almacen.leerArchivo(t.dataset.pdfa);if(!b){alert('No se encuentra el PDF en este equipo (¿se limpiaron los datos del navegador?).');return}
  const url=URL.createObjectURL(new Blob([b],{type:'application/pdf'}));window.open(url,'_blank');setTimeout(()=>URL.revokeObjectURL(url),60000)}
 else{const d=(e.pdf||[]).find(x=>x.id===t.dataset.pdfq);if(d&&confirm('¿Quitar «'+d.nombre+'» de esta empresa? Se borra el PDF de este equipo y los importes que pasó a Presentados (los que hayas corregido a mano se quedan).')){await Almacen.borrarArchivo(d.id);e.pdf=e.pdf.filter(x=>x.id!==d.id);pdfRetirar(e,d);save();render()}}});
Acc.on('change',ev=>{const t=ev.target;if(t&&t.id==='pdfEj'){ui.pdfEj=t.value;render()}});
Acc.on('dragover',ev=>{const z=ev.target.closest&&ev.target.closest('#pdfDrop');if(z){ev.preventDefault();z.classList.add('over')}});
Acc.on('dragleave',ev=>{const z=ev.target.closest&&ev.target.closest('#pdfDrop');if(z)z.classList.remove('over')});
Acc.on('drop',ev=>{const z=ev.target.closest&&ev.target.closest('#pdfDrop');if(!z)return;ev.preventDefault();z.classList.remove('over');if(ev.dataTransfer.files.length)avisarPdfs(cargarPdfs([...ev.dataTransfer.files]))});
