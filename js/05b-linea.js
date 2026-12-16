// MÓDULO «LÍNEA DE LIBRO»: todo lo que se decide sobre una línea de los libros de IVA vive aquí.
// Interfaz: Linea.describir(línea, libro) → { lado, pais, paisTxt, exencion, clasif, casillas303, nifCorregido }
// Las vistas (08), el cálculo de modelos (07) y el SII (09) preguntan aquí; no vuelven a interpretar el código, el NIF o el libro por su cuenta.
// Depende de: CODES/isRet (01), UE/NOMBRE_PAIS/ISO3_A_ISO2/paisDeSiglas (01b), ACEPTA_R (04), num (03).
// Pestaña de la línea: la del "Tipo de libro" del fichero, salvo que sea un código de repercutidos cargado como libro de repercutidos (se muestra siempre en Repercutido aunque venga como Soportado) o que se haya cambiado a mano
const ladoDe=r=>{const o=r.src==='S'?'S':(r.orig||r.libro);if(r.origM)return r.orig||r.libro;const c=r.codigo;if(SIGNO_R.has(c))return'R';if(o==='R')return ACEPTA_R.has(c)?'R':'D';return ACEPTA_S.has(c)?'S':'D'}; // el libro lo decide el código y el «Tipo de libro» del Excel; lo que no encaja va a «Dif. códigos» (D) // cargado como repercutidos: el libro lo decide el código (ver REP_BASE en 04-cargas.js)
// Clasificación y exención de cada línea, igual que en ContaGestión
const CLASIF=[[/^R\.NC\.EX$/,'Operación interior exenta (art. 20)'],[/^R\.NC\./,'Operación interior sujeta'],[/^R\.UE\.S$/,'Prestación intracomunitaria de servicios'],[/^R\.UE$/,'Entrega intracomunitaria de bienes'],[/^R\.UE\./,'Adquisición intracomunitaria (autorrepercusión)'],[/^R\.EX\.S$/,'Prestación de servicios fuera de la UE'],[/^R\.EX/,'Exportación'],[/^R\.NAC\.NS/,'Operación no sujeta'],[/^R\.RC\./,'Recargo de equivalencia'],[/^(R\.ISP|S\.NC\.ISP\.A)/,'Inversión del sujeto pasivo'],[/^S\.NC\.EX/,'Compra exenta (art. 20)'],[/^(S\.NC\.ISP|S\.ISP)/,'Inversión del sujeto pasivo'],[/^S\.NC\./,'Operación interior soportada'],[/^S\.UE\./,'Adquisición intracomunitaria'],[/^S\.NAC\.NS/,'Compra no sujeta'],[/^S\.EX\./,'Importación exenta (art. 21)'],[/^IN\./,'Bien de inversión'],[/^DUA/,'Importación (DUA)'],[/^I\.PR/,'Retención · profesionales'],[/^I\.ALQ/,'Retención · alquiler'],[/^I\.INT/,'Retención · intereses'],[/^I\.DV/,'Retención · dividendos']];
const exenDe=c=>{c=String(c||'').toUpperCase();if(/^R\.(NC|RC)\.EX/.test(c))return'E1';if(c==='R.EX.S')return'N.S.R.L.';if(c==='R.EX'||c.startsWith('R.EX.'))return'E2';if(c==='R.ISP'||c.startsWith('R.ISP.'))return'Art. 84.1.2º.c';if(c==='R.UE')return'E5';if(c==='R.UE.S')return'N.S.R.L.';if(/^R\.NAC\.NS/.test(c))return'Art. 7-14';return''};
const EXEN_OPC=['E1','E2','E3','E4','E5','E6','N.S.R.L.','Art. 7-14','Art. 84.1.2º.c'];
// celda de exención del libro: desplegable; muestra la automática y, si la cambias a mano, se guarda en la línea (r.exenc)
const exenSel=(r,i)=>{const v=exenV(r),man=r.exenc!==undefined,auto=Math.abs(num(r.cuota))>0.004?'':exenDe(r.codigo),ops=EXEN_OPC.includes(v)||v===''?EXEN_OPC:EXEN_OPC.concat([v]);
 return'<td class="c-exe'+(man?' man':'')+'"><select class="sx" data-exen="'+i+'" title="'+(man?'Corregida a mano':'Automática')+'"><option value=""'+(v===''?' selected':'')+'>—</option>'+ops.map(o=>'<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>').join('')+(man?'<option value="__auto">↺ Automática'+(auto?' ('+esc(auto)+')':'')+'</option>':'')+'</select></td>'};
const exenV=r=>r.exenc!==undefined?r.exenc:(Math.abs(num(r.cuota))>0.004?'':exenDe(r.codigo));
// País de la línea (listado de países de la AEAT, ISO 3166). El escrito a mano manda; si no, el prefijo del NIF (2 letras, o 3 en ISO3: PRT, FRA…).
// En las operaciones de la UE sin prefijo en el NIF: el mismo NIF en otra línea, la forma jurídica del nombre (LDA → PT, SARL → FR, GMBH → DE…) y, por último, el NIF de 9 cifras (formato portugués).
const FORMA_PAIS=[[/\b(LDA|LIMITADA|UNIPESSOAL)\b/,'PT'],[/\b(SARL|SAS|SASU|EURL)\b/,'FR'],[/\b(GMBH|GMBH & CO|UG)\b/,'DE'],[/\b(S\.?P\.?A|S\.?R\.?L)\b/,'IT'],[/\b(B\.?V\.?|N\.?V\.?)\b/,'NL'],[/\b(SP\.? Z O\.?O)\b/,'PL'],[/\b(LTD)\b/,'GB']];
const esUE=c=>/^(R|S)\.UE/.test(String(c||''));
const paisNif=nif=>{const n=String(nif??'').toUpperCase().replace(/\s|-/g,'');if(/^[A-HJ-NP-SUVW]\d{7}[0-9A-J]$/.test(n)||/^[XYZ]\d{7}[A-Z]$/.test(n)||/^\d{8}[A-Z]$/.test(n))return'ES';
 const p3=n.slice(0,3),p2=n.slice(0,2);if(/^[A-Z]{3}\d/.test(p3+n[3])&&ISO3_A_ISO2[p3]&&p3!=='ESP')return ISO3_A_ISO2[p3];
 if(/^[A-Z]{2}/.test(n)){const c=p2==='EL'?'GR':p2;if(c!=='ES'&&NOMBRE_PAIS[c])return c}
 return''};
let _pm=null,_pmL=null;
const mapaNif=L=>{if(_pmL===L&&_pm)return _pm;const m=new Map();for(const r of L||[]){const c=paisNif(r.nif);if(c&&c!=='ES'){const k=String(r.nif).toUpperCase().replace(/^[A-Z]{2,3}/,'');if(k&&!m.has(k))m.set(k,c)}}_pmL=L;_pm=m;return m};
const paisC=(r,L)=>{if(r.pais){const x=paisDeSiglas(r.pais);return x?x.c:String(r.pais).toUpperCase()}
 const c=paisNif(r.nif);if(c==='ES'&&/^R\.EX/.test(String(r.codigo||'')))return'ESX';if(c)return c;
 if(!esUE(r.codigo))return'ES';
 const nn=String(r.nif||'').toUpperCase().replace(/\s|-/g,''),m=mapaNif(L).get(nn);if(m)return m;
 const nom=String(r.tercero||'').toUpperCase();for(const[re,p]of FORMA_PAIS)if(re.test(nom))return p;
 if(/^\d{9}$/.test(nn))return'PT';return''};
// NIF de la UE con las siglas bien (2 letras del IVA intracomunitario: PT, FR, EL…): devuelve el NIF corregido o null si ya está bien o no es de la UE
const prefIVA=c=>c==='GR'?'EL':c;
const nifCorr=(r,L)=>{if(!esUE(r.codigo)||r.pais)return null;const c=paisC(r,L);if(!c||c==='ES'||!UE.has(c))return null;
 const n=String(r.nif||'').toUpperCase().replace(/\s|-/g,''),cuerpo=n.replace(/^[A-Z]{2,3}(?=\d)/,''),nuevo=prefIVA(c)+cuerpo;return nuevo===n?null:nuevo};
const paisV=(r,L)=>{const c=paisC(r,L);return c?(NOMBRE_PAIS[c]?c+' - '+NOMBRE_PAIS[c].toUpperCase():c):''};

// REGLAS DEL MODELO 303: cada fila es «si se cumple esto → a estas casillas». Se aplica la primera fila que se cumple de cada tabla.
// x = {r (línea), c (código), g (ficha del código), G (grupo), ue, fuera}. Pares [base, cuota]; 'tipo' = casilla donde se anota el % (opcional).
const TIPO_R={0.21:['07','09'],0.1:['04','06'],0.04:['01','03'],0.05:['150','152'],0.02:['153','155']},TIPO_RC={0.052:['22','24'],0.014:['16','18'],0.005:['156','158']};
const REG303={
 // IVA devengado (libro repercutido)
 devengado:[
  [x=>x.G===GR.rg&&TIPO_R[x.g.t],x=>[TIPO_R[x.g.t],x.g.t===0.05?'151':x.g.t===0.02?'154':null]],
  [x=>x.G===GR.re&&TIPO_RC[x.g.t],x=>[TIPO_RC[x.g.t]]],
  [x=>x.G===GR.auto||(x.G===GR.sic&&x.g.t),x=>[x.ue?['10','11']:['12','13']]]],
 // Información adicional del libro repercutido (solo base)
 informacion:[
  [x=>x.c==='R.UE'||x.c==='R.UE.S','c59'],
  [x=>x.c==='R.EX.S'||(exenV(x.r)==='N.S.R.L.'&&x.fuera),'c120'],
  [x=>x.c.startsWith('R.EX'),'c60'],
  [x=>x.c==='R.ISP','c122']],
 // IVA deducible (libro soportado)
 deducible:[
  [x=>x.G===GR.rg||x.G===GR.isp||(x.G===GR.auto&&!x.ue)||(x.G===GR.sic&&!x.ue&&x.g.t),['28','29']],
  [x=>x.G===GR.bi,['30','31']],
  [x=>x.G===GR.dua,['32','33']],
  [x=>x.G===GR.intra||x.G===GR.auto||(x.G===GR.sic&&x.g.t),['36','37']]]};
const primera=(T,x)=>T.find(([si])=>si(x));
// Casillas del modelo 303 a las que aporta una línea. Devuelve [[campo,'b'|'q'|'t',valorFijo?]]: 'b' suma la base, 'q' suma la cuota, 't' fija un tipo %.
function casillas303(r,L){
 const c=r.codigo,g=CODES[c],o=[];if(!g||isRet(c))return o;const G=g.g,ps=paisC(r,L),x={r,c,g,G,ue:/^[RS]\.UE/.test(c)||G===GR.intra,fuera:!!ps&&!UE.has(ps)&&ps!=='ES'};
 const put=(p,y)=>{o.push(['c'+p[0],'b']);o.push(['c'+p[1],'q']);if(y)o.push(['c'+y,'t',g.t*100])};
 if(G===GR.dua)o.push(['c77','q']); // casilla 77: IVA a la importación liquidado por la Aduana (DUA, DUARED, DUALCNR, DUALCRED)
 if(r.libro==='R'){
  const d=primera(REG303.devengado,x);if(d)put(...d[1](x));
  const i=primera(REG303.informacion,x);if(i)o.push([i[1],'b']);
 }else{const d=primera(REG303.deducible,x);if(d)put(d[1])}
 return o}
/* si la exención se cambia a mano, la clasificación la sigue */
const CLASIF_EXEN={'E1':'Operación interior exenta (art. 20)','E2':'Exportación','E3':'Operación asimilada a la exportación (art. 22)','E4':'Exenta por régimen aduanero (arts. 23 y 24)','E5':'Entrega intracomunitaria de bienes','E6':'Exenta por otras causas','N.S.R.L.':'No sujeta por reglas de localización','Art. 7-14':'Operación no sujeta','Art. 84.1.2º.c':'Inversión del sujeto pasivo'};
/* texto que se ve: el escrito a mano manda, salvo que sea uno de los textos estándar de exención (se quedaba fijado solo con pinchar la celda): entonces manda la exención */
function clasifTxt(r){return r.clasif&&!Object.values(CLASIF_EXEN).includes(r.clasif)?r.clasif:clasifDe(r)}
function clasifDe(r){return(r.exenc&&CLASIF_EXEN[r.exenc])||(CLASIF.find(([re])=>re.test(r.codigo))||[0,r.codigo])[1]}
const Linea={describir:(r,L)=>({lado:ladoDe(r),pais:paisC(r,L),paisTxt:paisV(r,L),exencion:exenV(r),clasif:clasifDe(r),casillas303:casillas303(r,L),nifCorregido:nifCorr(r,L)})};
