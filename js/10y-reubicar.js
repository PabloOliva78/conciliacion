/* ===== Reubicación pedida: Impuestos locales (grupo Impuestos), DUA-H1 (CBAM), Checking fiscal (Conciliaciones fiscales) y Alertas de umbrales (área Empresa). Las pantallas son las mismas que antes; solo cambian de sitio ===== */
nuevoMod('Impuestos locales',['Impuestos locales'],e=>vRgLista(e,'iloc'));
nuevoMod('Alertas de umbrales',['Alertas de umbrales'],e=>vUmbrales(e));
{const nf=NUEVOS['CBAM'],v0=nf.v,ORIG=nf.t.slice();nf.t.push('DUA-H1');nf.v=(e,t)=>nf.t[t]==='DUA-H1'?vRgLista(e,'dua'):v0(e,ORIG.indexOf(nf.t[t]))}
{const nf=NUEVOS['Conciliaciones fiscales'],v0=nf.v,ORIG=nf.t.slice();nf.t.push('Checking fiscal');nf.v=(e,t)=>nf.t[t]==='Checking fiscal'?vObl(e,['fiscal'],'CHECKING FISCAL','Obligaciones, plazos y límites'):v0(e,ORIG.indexOf(nf.t[t]))}