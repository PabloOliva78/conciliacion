/* Dónde estaba el usuario antes de repintar: UN solo sitio.
   render() repinta toda la pantalla, y al repintar cada zona con su propio scroll (la página, el menú, el extracto y el resumen de cada cuenta, los libros)
   volvería al principio y se perdería el foco de la celda que se estaba editando. Pos.capturar() apunta todo eso y devuelve la función que lo deja como estaba. */
const Pos={
 capturar(){
  const ls0=document.querySelector('.libscroll'),lp=ls0?[ls0.scrollTop,ls0.scrollLeft]:null;
  // extracto y resumen de cada cuenta (.mc.fixh) tienen su propio scroll
  const mnf=document.getElementById('mn'),fx0=(mnf?[...mnf.querySelectorAll('.mc.fixh')]:[]).map(x=>[x.scrollTop,x.scrollLeft]);
  const mn0=document.getElementById('mn'),els0=[mn0,mn0&&mn0.parentElement,document.scrollingElement,...(mn0?[...mn0.querySelectorAll('.dos .card')]:[])].filter(Boolean),sc0=els0.map(x=>x.scrollTop),dp0=mn0&&mn0.querySelector('.dos .card')?[...mn0.querySelectorAll('.dos .card')].map(x=>x.scrollTop):[];
  return()=>{
   const m=document.getElementById('mn');[m,m&&m.parentElement,document.scrollingElement].forEach((x,i)=>{if(x&&sc0[i]!=null)x.scrollTop=sc0[i]});if(m)m.querySelectorAll('.dos .card').forEach((x,i)=>{if(dp0[i])x.scrollTop=dp0[i]});
   const ls=document.querySelector('.libscroll');if(ls&&lp){ls.scrollTop=lp[0];ls.scrollLeft=lp[1]}
   if(m)m.querySelectorAll('.mc.fixh').forEach((x,i)=>{if(fx0[i]){x.scrollTop=fx0[i][0];x.scrollLeft=fx0[i][1]}});
   Pos.foco()}},
 // la celda a la que debe ir el cursor tras repintar (Tab, Intro o clic en otra celda la apuntan en ui.focoLb)
 foco(){if(ui.focoLb){const x=document.querySelector(ui.focoLb);ui.focoLb=null;if(x){x.focus({preventScroll:true});x.scrollIntoView({block:'nearest',inline:'nearest'});const g=document.createRange();g.selectNodeContents(x);const s=getSelection();s.removeAllRanges();s.addRange(g)}}}};
