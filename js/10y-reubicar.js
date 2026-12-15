/* ===== Reubicación pedida: Impuestos locales (grupo Impuestos), DUA-H1 (CBAM), Checking fiscal (Conciliaciones fiscales) y Alertas de umbrales (área Empresa). Las pantallas son las mismas que antes; solo cambian de sitio ===== */
nuevoMod('Impuestos locales',['Impuestos locales'],e=>vRgLista(e,'iloc'));
nuevoMod('Alertas de umbrales',['Alertas de umbrales'],e=>vUmbrales(e));
anadirTab('CBAM','DUA-H1',e=>vRgLista(e,'dua'));
anadirTab('Conciliaciones fiscales','Checking fiscal',e=>vObl(e,['fiscal'],'CHECKING FISCAL','Obligaciones, plazos y límites'));