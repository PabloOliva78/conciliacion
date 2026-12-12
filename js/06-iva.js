function vIVA(e){
 const L=e.libro.filter(inP),M=e.mayor.filter(inP),t=calc(e,L,M),C=byCode(L.filter(r=>!isRet(r.codigo)&&!(CODES[r.codigo]?.t<0)||!CODES[r.codigo])),av=C.filter(x=>x.aviso).length;
 return`<div class="k">${kpi('Repercutido, dif.',fmt(t.dr),`Mayor ${db.aj.rep} (${fmt(t.mr)}) − libro (${fmt(t.rep)})`,cls(t.dr))}${kpi('Soportado, dif.',fmt(t.ds),`Mayor ${db.aj.sop} (${fmt(t.ms)}) − libro (${fmt(t.sop)})`,cls(t.ds))}${kpi('Resultado 303 (libro)',fmt(t.rep-t.sop),`Repercutido ${fmt(t.rep)} − soportado ${fmt(t.sop)}`)}${kpi('Códigos con aviso',av,'Códigos no válidos, cruzados o con cuota distinta de base × tipo',av?'rd':'gn')}</div>
 <div class="sec"><b>Por código de impuesto</b><span>Doble clic en una fila: ver facturas</span></div>
 <table><tr><th>Código</th><th>Líneas</th><th>Base</th><th>Cuota libro</th><th>Cuota esperada</th><th>Dif.</th><th class="l">Estado</th></tr>
 ${C.map(x=>{const id='c'+x.k;return`<tr class="rw" data-x="${id}"><td>${esc(x.k||'(vacío)')}</td><td>${x.n}</td><td>${fmt(x.b)}</td><td>${fmt(x.q)}</td><td>${fmt(x.e)}</td>${dc(x.df)}<td class="l">${badge(x.aviso)}</td></tr>${ui.open[id]?`<tr class="x"><td colspan="7">${lineList(x.rows)}</td></tr>`:''}`}).join('')||'<tr><td colspan="7" class="empty">Sin datos del libro en este periodo</td></tr>'}</table>`;
}
function vMes(e,cuadro){
 const ms=meses(e).filter(m=>cuadro||!ui.per||m===ui.per);let T={rep:0,sop:0,mr:0,ms:0};
 const rows=ms.map(m=>{const L=libroPer(e,m),M=e.mayor.filter(r=>enPeriodo(r,m)),t=calc(e,L,M);T.rep+=t.rep;T.sop+=t.sop;T.mr+=t.mr;T.ms+=t.ms;
  const id='m'+m;let det='';if(ui.open[id]){const mm=M.filter(r=>String(r.cuenta).startsWith(db.aj.rep)||String(r.cuenta).startsWith(db.aj.sop));det=`<tr class="x"><td colspan="7"><b>Asientos del mayor (${db.aj.rep} y ${db.aj.sop})</b><div class="ibox"><table><tr><th>Fecha</th><th>Cuenta</th><th>Debe</th><th>Haber</th><th class="l">Concepto</th></tr>${mm.slice(0,40).map(r=>`<tr><td>${esc(r.fecha)}</td><td>${esc(r.cuenta)}</td><td>${fmt(r.debe)}</td><td>${fmt(r.haber)}</td><td class="l">${esc(r.concepto)}</td></tr>`).join('')}</table></div></td></tr>`}
  return`<tr class="rw" data-x="${id}"><td>${perName(m)}</td><td>${fmt(t.rep)}</td><td>${fmt(t.mr)}</td>${dc(t.mr-t.rep)}<td>${fmt(t.sop)}</td><td>${fmt(t.ms)}</td>${dc(t.ms-t.sop)}</tr>${det}`}).join('');
 return`<table><tr><th>Periodo</th><th>Repercutido libro</th><th>Repercutido mayor</th><th>Dif.</th><th>Soportado libro</th><th>Soportado mayor</th><th>Dif.</th></tr>${rows||'<tr><td colspan="7" class="empty">Sin datos</td></tr>'}
 <tr style="font-weight:500"><td>Total</td><td>${fmt(T.rep)}</td><td>${fmt(T.mr)}</td>${dc(T.mr-T.rep)}<td>${fmt(T.sop)}</td><td>${fmt(T.ms)}</td>${dc(T.ms-T.sop)}</tr></table>`;
}
function vRet(e){
 const C=byCode(e.libro.filter(inP).filter(r=>isRet(r.codigo)||CODES[r.codigo]?.t<0)),out=RETG.map(g=>{const cs=C.filter(x=>(CODES[x.k]?.g===g)||(g==='Retenciones modelo 200'&&x.k.startsWith('R.I.')));return{g,cs,q:sum(cs,x=>x.q),b:sum(cs,x=>x.b)}});
 return`<div class="k">${out.map(o=>kpi(o.g.replace('Retenciones ',''),fmt(o.q),`Base ${fmt(o.b)} · retención según libro`)).join('')}</div>
 <table><tr><th>Código</th><th class="l">Modelo</th><th>Líneas</th><th>Base</th><th>Retención libro</th><th>Esperada</th><th>Dif.</th><th class="l">Estado</th></tr>${C.map(x=>{const id='r'+x.k;return`<tr class="rw" data-x="${id}"><td>${esc(x.k)}</td><td class="l">${esc((CODES[x.k]?.g||'').replace('Retenciones ',''))}</td><td>${x.n}</td><td>${fmt(x.b)}</td><td>${fmt(x.q)}</td><td>${fmt(x.e)}</td>${dc(x.df)}<td class="l">${badge(x.aviso)}</td></tr>${ui.open[id]?`<tr class="x"><td colspan="8">${lineList(x.rows)}</td></tr>`:''}`}).join('')||'<tr><td colspan="8" class="empty">Sin retenciones en el libro</td></tr>'}</table>`;
}
