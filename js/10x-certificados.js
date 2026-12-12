/* ===== Certificados de retenciones en PDF, como los generaba ContaGestión =====
   · Profesionales (111/190): el borrador de certificado de la AEAT (plantilla js/cert111.js) rellenado con los datos del perceptor y los totales del ejercicio.
   · Intereses y dividendos (123/193): certificado de rendimientos del capital mobiliario dibujado con el mismo estilo del modelo de la AEAT.
   Todo se hace en este equipo: pdf-lib (js/pdf-lib.min.js) y la plantilla están en la carpeta de la app, sin internet. */
const CERT_MES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
const certLim=v=>String(v??'').replace(/[^\x20-\x7E\xA0-\xFF]/g,'');
const certCargarJs=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ok();s.onerror=()=>ko(new Error('No se ha podido cargar '+src));document.head.appendChild(s)});
async function certPdfLib(){if(!window.PDFLib)await certCargarJs('js/pdf-lib.min.js');return window.PDFLib}
async function certPlantilla(){if(!window.CERT111_B64)await certCargarJs('js/cert111.js');return window.CERT111_B64}
function certBajar(bytes,nombre){const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
/* datos de quien paga (la empresa): NIF, razón social con la forma jurídica y municipio del domicilio fiscal */
function certPagador(e){const nif=String((e.cfg&&e.cfg.nif)||(e.censo&&e.censo.censo&&e.censo.censo.nif)||''),cen=(e.censo&&e.censo.censo)||{};
 let razon=String(cen.razon||e.nombre||'').toUpperCase().trim();if(!/\bS\.?\s?[AL]\.?U?\.?$/.test(razon))razon+=/^A/.test(nif)?' S.A.':/^B/.test(nif)?' S.L.':'';
 return{nif,razon,muni:String((cen.fiscal&&cen.fiscal.municipio)||(cen.social&&cen.social.municipio)||'GRANADA').toUpperCase(),hoy:new Date()}}
/* líneas de retención de un perceptor en el ejercicio (misma clave que certDatos) */
const certLineas=(e,y,g,x)=>(e.libro||[]).filter(r=>String(mes(r.fecha)).slice(0,4)===String(y)&&CERT_GR[g][1](r)&&String(r.nif||r.tercero||'sin NIF')===String(x.nif||x.no||'sin NIF')).map(r=>({...r,ret:-num(r.cuota),bas:num(r.base)}));
const certEjDividendo=l=>{const t=[l.factura,l.concepto,l.desc].filter(Boolean).join(' ');const m=t.match(/(?:DIVIDEND\w*|BENEFICIO\w*|RESULTADO\w*|EJERCICIO|EJ\.?|A CUENTA)\D{0,25}(20\d{2})/i)||t.match(/\b(20\d{2})\b/);return m?m[1]:null};
const certPeriodoInteres=l=>{const t=[l.factura,l.concepto,l.desc].filter(Boolean).join(' '),m=t.match(/(20\d{2})(\d{2})(\d{2})\D{1,3}(20\d{2})(\d{2})(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]+' a '+m[6]+'/'+m[5]+'/'+m[4]:null};
async function certPdf(e,y,g,x){const L=certLineas(e,y,g,x);if(!L.length)return;const nomP=String(x.no||'').toUpperCase(),nifP=x.nif||'(sin NIF)',P=certPagador(e),ej=String(y);
 await certPdfLib();const {PDFDocument,StandardFonts,rgb}=window.PDFLib;
 if(g===0){ /* profesionales: borrador de certificado de la AEAT rellenado */
  const B64=await certPlantilla(),agr=l=>/I\.PR\.SR/.test(l.codigo||''),sm=(LL,k)=>ngR(LL.reduce((s,l)=>s+(k==='bas'?(Math.abs(l.bas)*(Math.sign(l.bas)||1)):Math.abs(l.ret)),0)),Pr=L.filter(l=>!agr(l)),A=L.filter(agr);
  const doc=await PDFDocument.load(Uint8Array.from(atob(B64),c=>c.charCodeAt(0))),f=await doc.embedFont(StandardFonts.Helvetica),[p1,p2]=doc.getPages();
  const t=(p,px,py,v,dcha)=>{v=certLim(v);if(!v)return;const w=f.widthOfTextAtSize(v,9);p.drawText(v,{x:dcha?px-w:px,y:py,size:9,font:f,color:rgb(0,0,0)})};
  const imp=v=>Math.abs(v)<.005?'':fmt(v);
  t(p1,532.31,690.02,ej);t(p1,533.98,99.15,ej);t(p1,35,762.51,nifP);t(p1,143.62,762.84,nomP);t(p1,34,719.25,P.nif);t(p1,143.96,719.92,P.razon);
  t(p2,532.33,695.9,ej);t(p2,532.67,392.38,ej);t(p2,531.66,180.09,ej);t(p2,34.31,762.96,nifP);t(p2,143.64,762.95,nomP);t(p2,32.3,719.04,P.nif);t(p2,142.42,719.04,P.razon);
  if(Pr.length){t(p2,380.64,646.6,imp(sm(Pr,'bas')),true);t(p2,474.15,646.27,imp(sm(Pr,'ret')),true)}
  if(A.length){t(p2,380.64,600.6,imp(sm(A,'bas')),true);t(p2,474.15,600.27,imp(sm(A,'ret')),true)}
  t(p2,43.19,53.68,P.muni);t(p2,350,53.68,String(P.hoy.getDate()));t(p2,393,53.68,CERT_MES[P.hoy.getMonth()].toLowerCase());t(p2,526,53.68,String(P.hoy.getFullYear()));t(p2,79.98,20.8,P.razon);
  doc.setTitle('Certificado de retenciones '+ej+' - '+certLim(nomP));
  return certBajar(await doc.save(),'Certificado retenciones '+ej+' - '+certLim(nomP).replace(/[\\/:*?"<>|]/g,'')+'.pdf')}
 /* intereses y dividendos: certificado del capital mobiliario (modelos 123 / 193) */
 const sociedad=/^[A-HJNPQRSUVW]/.test(nifP),impuesto=sociedad?'Impuesto sobre Sociedades':'Impuesto sobre la Renta de las Personas Físicas',G=new Map();
 L.sort((a,b)=>String(fkey(a.fecha)).localeCompare(String(fkey(b.fecha)))).forEach(l=>{const cd=l.codigo||'',dv=/^I\.DV/.test(cd),k=dv?'D|'+(certEjDividendo(l)||''):'I|'+(certPeriodoInteres(l)||'');
  const gr=G.get(k)||{dv,ejB:dv?certEjDividendo(l):null,per:dv?null:certPeriodoInteres(l),exento:true,b:0,r:0,L:[]};
  gr.b=ngR(gr.b+(l.bas||0));gr.r=ngR(gr.r+Math.abs(l.ret||0));if(cd!=='I.DV.E'&&Math.abs(l.ret||0)>.005)gr.exento=false;gr.L.push(l);G.set(k,gr)});
 const grupos=[...G.values()].sort((a,b)=>a.dv===b.dv?0:a.dv?-1:1);
 const doc=await PDFDocument.create(),fR=await doc.embedFont(StandardFonts.Helvetica),fB=await doc.embedFont(StandardFonts.HelveticaBold),pg=doc.addPage([595.28,841.89]),K=rgb(0,0,0),GR=rgb(.35,.35,.35);
 const T=(px,py,v,o={})=>{v=certLim(v);const f=o.b?fB:fR,s=o.s||9,w=f.widthOfTextAtSize(v,s);pg.drawText(v,{x:o.dcha?px-w:o.centro?px-w/2:px,y:py,size:s,font:f,color:o.c||K})};
 const Rc=(px,py,w,h,gr)=>pg.drawRectangle({x:px,y:py,width:w,height:h,borderColor:K,borderWidth:gr||.8});
 const caja=(px,py,w,v,o={})=>{Rc(px,py,w,13);if(v!==undefined&&v!=='')T(o.dcha?px+w-3:px+3,py+3.4,v,{dcha:o.dcha})};
 const seccion=(py,h,tit)=>{Rc(30,py-h,535,h);const w=fB.widthOfTextAtSize(tit,9)+26;pg.drawRectangle({x:40,y:py-6,width:w,height:13,color:rgb(1,1,1),borderColor:K,borderWidth:.8});T(46,py-2.6,'•  '+tit,{b:1})};
 let py=800;Rc(30,py-6,535,26,1.6);T(297.6,py+2,'Certificado de retenciones e ingresos a cuenta del '+impuesto,{b:1,s:sociedad?11.5:10.8,centro:1});py-=30;
 seccion(py,42,'Datos del perceptor');T(36,py-17,'NIF',{s:5.5,c:GR});T(143,py-17,'Apellidos y nombre, denominación o razón social',{s:5.5,c:GR});caja(34,py-32,100,nifP);caja(141,py-32,418,nomP);py-=52;
 seccion(py,42,'Datos de la entidad pagadora');T(36,py-17,'NIF',{s:5.5,c:GR});T(143,py-17,'Denominación o razón social',{s:5.5,c:GR});caja(34,py-32,100,P.nif);caja(141,py-32,418,P.razon);py-=56;
 Rc(30,py-20,330,24,1.6);T(36,py-12,'Rendimientos del capital mobiliario',{b:1,s:10});Rc(370,py-20,195,24,1.6);T(375,py-12,'Datos correspondientes al ejercicio',{b:1,s:8.4});caja(526,py-17,35,ej);py-=36;
 const fisica=!sociedad,CL={A:'A - Rendimientos o rentas obtenidas por la participación en los fondos propios de cualquier entidad.',B:'B - Rendimientos o rentas obtenidos por la cesión a terceros de capitales propios cuando no corresponden a la clave D.',D:'D - Rendimientos o rentas obtenidos por la cesión a terceros de capitales propios procedentes de entidades vinculadas cuando el perceptor sea contribuyente del IRPF.'},
  NAT={A02:'02 - Dividendos y participaciones en beneficios en cualquier tipo de entidad cuando no proceda la naturaleza 07 ni 08.',A08:'08 - Dividendos y participaciones en beneficios no sometidos a retención o ingreso a cuenta.',B03:'03 - Intereses de préstamos no bancarios.',D03:'03 - Intereses de préstamos no bancarios.'};
 grupos.forEach(gr=>{gr.clave=gr.dv?'A':(fisica?'D':'B');gr.nat=gr.dv?(gr.exento?'08':'02'):'03';gr.claves=['Clave de percepción: '+CL[gr.clave],'Naturaleza: '+NAT[gr.clave+gr.nat],'Tipo de percepción: 1 - Dinerarias.','Clave código: 1 - El código emisor corresponde a un NIF.']});
 const partir=(v,ancho,sz)=>{const out=[];let lin='';String(v).split(' ').forEach(w=>{const t=lin?lin+' '+w:w;if(fR.widthOfTextAtSize(certLim(t),sz)>ancho&&lin){out.push(lin);lin=w}else lin=t});if(lin)out.push(lin);return out};
 grupos.forEach(gr=>{gr.lineasClaves=gr.claves.flatMap(c=>partir(c,515,7.2))});
 const altoG=gr=>34+(gr.L.length*12)+(gr.exento?12:0)+8+gr.lineasClaves.length*9.5,hDet=30+grupos.reduce((s,gr)=>s+altoG(gr)+18,0);seccion(py,hDet,'Detalle de las percepciones y de las retenciones e ingresos a cuenta');py-=22;
 for(const gr of grupos){
  T(36,py,gr.dv?'Rendimientos obtenidos por la participación en fondos propios de entidades (dividendos y participaciones en beneficios)':'Rendimientos obtenidos por la cesión a terceros de capitales propios (intereses)',{b:1,s:8.6});py-=12;
  T(36,py,gr.dv?'Ejercicio al que corresponden los beneficios distribuidos: '+(gr.ejB||'no indicado'):'Periodo de devengo: '+(gr.per||'no indicado')+' · ejercicio de percepción '+ej,{s:8.5});
  T(392,py+1,'Importe íntegro satisfecho',{s:5.5,c:GR});T(486,py+1,'Retenciones practicadas',{s:5.5,c:GR});py-=16;
  T(42,py+3.4,'Contraprestaciones dinerarias '+'.'.repeat(70),{s:8,c:GR});caja(365,py,110,fmt(gr.b),{dcha:1});caja(482,py,80,fmt(gr.r),{dcha:1});py-=6;
  for(const l of gr.L){py-=12;T(48,py,fes(l.fecha)+'   '+certLim(l.factura||''),{s:7.5,c:GR});T(470,py,fmt(l.bas||0),{s:7.5,c:GR,dcha:1});T(559,py,fmt(Math.abs(l.ret||0)),{s:7.5,c:GR,dcha:1})}
  if(gr.exento){py-=12;T(48,py,'Exento de retención: dividendos percibidos por una entidad con derecho a la exención del art. 21 de la Ley del Impuesto sobre Sociedades',{s:7.5})}
  py-=6;const h=gr.lineasClaves.length*9.5+6;pg.drawRectangle({x:40,y:py-h,width:521,height:h,color:rgb(.95,.95,.95),borderColor:rgb(.6,.6,.6),borderWidth:.5});
  gr.lineasClaves.forEach((tx,i)=>T(45,py-9-i*9.5,tx,{s:7.2}));py-=h;py-=20}
 py=Math.min(py,170);seccion(py,60,'Fecha y firma');py-=18;
 T(36,py,'Para que conste y sirva de justificante al interesado, en cumplimiento de lo dispuesto en la normativa del '+impuesto+', se expide la presente',{s:sociedad?7:6.6});py-=18;
 T(36,py+3.4,'En',{s:8});caja(48,py,250,P.muni);T(306,py+3.4,'a',{s:8});caja(316,py,30,String(P.hoy.getDate()));T(352,py+3.4,'de',{s:8});caja(366,py,120,CERT_MES[P.hoy.getMonth()].toLowerCase());T(492,py+3.4,'de',{s:8});caja(506,py,54,String(P.hoy.getFullYear()));py-=12;
 Rc(36,py-40,250,38);T(40,py-9,'Firma y sello de la entidad pagadora',{s:5.5,c:GR});T(40,py-34,'Fdo.: D. / D.ª',{s:6,c:GR});T(80,py-34,P.razon,{s:9});
 T(559,py-34,'La presente certificación deberá ser firmada por el retenedor, su apoderado o su representante',{s:5.5,c:GR,dcha:1});
 doc.setTitle('Certificado de retenciones '+ej+' - '+certLim(nomP));
 certBajar(await doc.save(),'Certificado retenciones capital mobiliario '+ej+' - '+certLim(nomP).replace(/[\\/:*?"<>|]/g,'')+'.pdf')}
