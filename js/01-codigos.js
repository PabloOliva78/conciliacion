const CODES={};const add=(l,t,g,s)=>s.split(' ').forEach(c=>CODES[c]={l,t,g});
add('R',.21,'Régimen general','R.NC.NR');add('R',.1,'Régimen general','R.NC.RD');add('R',.05,'Régimen general','R.NC.RDN');add('R',.04,'Régimen general','R.NC.SR');add('R',.02,'Régimen general','R.NC.SRN');
add('R',.052,'Recargo de equivalencia','R.RC.NR');add('R',.014,'Recargo de equivalencia','R.RC.RD');add('R',.005,'Recargo de equivalencia','R.RC.SR');
add('R',0,'Exento y no sujeto','R.NC.EX R.NAC.NS');add('R',0,'Exportaciones, entregas UE e ISP','R.EX R.UE R.ISP');add('R',0,'Servicios fuera de la UE','R.EX.S');add('R',0,'Servicios intracomunitarios','R.UE.S');add('R',0,'Exento y no sujeto','R.UE.VA');
add('R',.21,'Autorrepercutido','R.UE.NR R.UE.NR.SR S.NC.ISP.A R.ISP.NR');add('R',.1,'Autorrepercutido','R.UE.RD R.UE.RD.SR R.ISP.RD');add('R',.04,'Autorrepercutido','R.UE.SR R.UE.SR.SR');add('R',.21,'Servicios intracomunitarios','R.UE.NR.S');add('R',.1,'Servicios intracomunitarios','R.UE.RD.S');add('R',.04,'Servicios intracomunitarios','R.UE.SR.S');
add('R',-.19,'Retenciones modelo 200','R.I.ALQ R.I.INT');
add('S',.21,'Régimen general','S.NC.NR');add('S',.1,'Régimen general','S.NC.RD');add('S',.05,'Régimen general','S.NC.RDN');add('S',.04,'Régimen general','S.NC.SR');add('S',.02,'Régimen general','S.NC.SRN');
add('S',.21,'Inversión sujeto pasivo','S.NC.ISP S.ISP.NR');add('S',.1,'Inversión sujeto pasivo','S.ISP.RD');
add('S',.21,'Bienes de inversión','IN.NR');add('S',.1,'Bienes de inversión','IN.RD');add('S',.04,'Bienes de inversión','IN.SR');
add('S',.21,'Adquisiciones intracomunitarias','S.UE.NR S.UE.NR.SR S.UE.NR.S');add('S',.1,'Adquisiciones intracomunitarias','S.UE.RD S.UE.RD.SR S.UE.RD.S');add('S',.04,'Adquisiciones intracomunitarias','S.UE.SR S.UE.SR.SR S.UE.SR.S');
add('S',0,'Exento e importaciones','S.NC.EX S.EX.NR S.EX.RD S.EX.SR');add('S',0,'No sujeto','S.NAC.NS7-14 S.NAC.NS');
add('S',.21,'IVA diferido (DUA)','DUA DUALCNR');add('S',.1,'IVA diferido (DUA)','DUARED DUALCRED');
add('S',-.15,'Retenciones modelo 111','I.PR.GN');add('S',-.07,'Retenciones modelo 111','I.PR.PRA');add('S',-.01,'Retenciones modelo 111','I.PR.SR');add('S',0,'Retenciones modelo 111','I.NM');
add('S',-.19,'Retenciones modelo 115','I.ALQ');add('S',-.19,'Retenciones modelo 123','I.INT I.DV');add('S',0,'Retenciones modelo 123','I.DV.E');
/* ===== Código de impuesto: UNA sola tabla de clases =====
   Qué códigos son autorrepercutidos, adquisiciones intracomunitarias, de qué cuenta 472/477 cuelgan, etc.
   Los modelos (303, 349, Intrastat), las cuentas contables y la carga de libros preguntan AQUÍ; ninguno lleva su propia lista.
   Para dar de alta un código nuevo: una fila en CODES (arriba) y su clase en CLASES_COD. */
// Códigos que son LO MISMO (regla del usuario, 14/12/2026): el 390 y el 303 los tratan igual. La clave es la variante «.S», el valor el código del catálogo del 390.
const EQUIV_COD={'S.UE.NR.S':'S.UE.NR.SR','S.UE.RD.S':'S.UE.RD.SR','S.UE.SR.S':'S.UE.SR.SR','R.UE.NR.S':'R.UE.NR.SR','R.UE.RD.S':'R.UE.RD.SR','R.UE.SR.S':'R.UE.SR.SR'};
const CLASES_COD={
 autorrepR:['S.NC.ISP.A','R.ISP.NR','R.ISP.RD','R.UE.NR','R.UE.NR.SR','R.UE.RD.SR','R.UE.SR.SR','R.UE.RD','R.UE.SR','R.UE.NR.S','R.UE.RD.S','R.UE.SR.S'], // autorrepercutidos: base y cuota con el mismo signo que su gemelo soportado
 entregaUE:['R.UE'],srvPrestUE:['R.UE.S'], // 349 claves E y S
 aib:['S.UE.NR','S.UE.RD','S.UE.SR'], // adquisiciones intracomunitarias de bienes (349 A, Intrastat llegadas)
 srvAdqUE:['S.UE.NR.SR','S.UE.RD.SR','S.UE.SR.SR','S.UE.NR.S','S.UE.RD.S','S.UE.SR.S'], // servicios adquiridos en la UE (349 I)
 c4720:['S.NC.NR','S.NC.RD','S.NC.RDN','S.NC.SR','S.NC.SRN','S.NC.ISP','S.ISP.NR','S.ISP.RD','IN.NR','IN.RD'],
 c4722:['S.UE.NR','S.UE.NR.SR','S.UE.NR.S','S.UE.RD','S.UE.RD.SR','S.UE.RD.S','S.UE.SR','S.UE.SR.S'],
 c47221:['DUA','DUARED','DUALCNR','DUALCRED'],
 c4770:['R.NC.NR','R.NC.RD','R.NC.RDN','R.NC.SR','R.NC.SRN','R.RC.NR','R.RC.RD','R.RC.SR']};
const CodigoImp={ficha:c=>CODES[c]||null,existe:c=>!!CODES[c],lista:k=>(CLASES_COD[k]||[]).slice(),es:(k,c)=>(CLASES_COD[k]||[]).indexOf(c)>=0,
 clases:c=>Object.keys(CLASES_COD).filter(k=>CLASES_COD[k].indexOf(c)>=0)};
const isRet=k=>CODES[k]&&CODES[k].g.startsWith('Retenciones');
/* Pieza FAMILIA DE CÓDIGO: los nombres de grupo de CODES se escriben una sola vez aquí (antes, en ~15 sitios de 8 ficheros) y Fam responde a las preguntas que se repetían. */
const GR={rg:'Régimen general',dua:'IVA diferido (DUA)',bi:'Bienes de inversión',isp:'Inversión sujeto pasivo',intra:'Adquisiciones intracomunitarias',auto:'Autorrepercutido',sic:'Servicios intracomunitarios',re:'Recargo de equivalencia',exe:'Exento e importaciones',nsuj:'No sujeto'};
const Fam={dua:g=>g===GR.dua,intra:g=>g===GR.intra,ret:g=>/^Retenciones/.test(g||'')};
const RETG=['Retenciones modelo 111','Retenciones modelo 115','Retenciones modelo 123','Retenciones modelo 200'];
