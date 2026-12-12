/* Lector de texto de PDF, local y sin librerías (nada sale del equipo).
   Entiende lo habitual de los justificantes de la AEAT: objetos comprimidos (Flate), flujos de objetos (ObjStm), fuentes
   Type0 con tabla ToUnicode y posiciones de texto. Devuelve el texto por líneas, con las columnas de izquierda a derecha.
   Si el PDF es una imagen o está cifrado, devuelve [] (no inventa nada). */
const pdfL1=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return s};
async function pdfInflar(d){try{return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}catch(e){return null}}
/* todos los objetos del PDF: número → {d: diccionario (texto), s: bytes del flujo ya descomprimidos o null} */
async function pdfObjetos(u){
 const s=pdfL1(u),obj={},re=/(\d+)\s+(\d+)\s+obj\b/g;let m;
 while((m=re.exec(s))){const ini=m.index+m[0].length;let fin=s.indexOf('endobj',ini);const st=s.indexOf('stream',ini);let d=null,bytes=null;
  if(st>=0&&(fin<0||st<fin)){const b=s.indexOf('endstream',st);if(b<0)break;fin=s.indexOf('endobj',b);if(fin<0)fin=s.length;
   d=s.slice(ini,st);let a=st+6;if(s[a]==='\r')a++;if(s[a]==='\n')a++;bytes={a,b}}
  else{if(fin<0)break;d=s.slice(ini,fin)}
  obj[+m[1]]={d,s:bytes};re.lastIndex=fin>ini?fin:ini}
 for(const n of Object.keys(obj)){const o=obj[n];if(!o.s||o.s.a===undefined)continue;const{a,b}=o.s;let L=(o.d.match(/\/Length\s+(\d+)(?![\d]|\s+\d+\s+R)/)||[])[1],r=(o.d.match(/\/Length\s+(\d+)\s+\d+\s+R/)||[])[1];if(L===undefined&&r&&obj[r])L=String(obj[r].d).trim().match(/^\d+/)?.[0];
  let by=L!==undefined&&a+ +L<=b+2?u.subarray(a,a+ +L):u.subarray(a,b>a&&u[b-1]===10?(u[b-2]===13?b-2:b-1):b);
  if(/\/FlateDecode/.test(o.d)){let x=await pdfInflar(by);if(!x&&by.length>1)x=await pdfInflar(by.subarray(0,by.length-1));if(!x)x=await pdfInflar(u.subarray(a,b));by=x}
  o.s=by}
 for(const n of Object.keys(obj)){const o=obj[n];
  if(/\/Type\s*\/ObjStm/.test(o.d)&&o.s){const N=+(o.d.match(/\/N\s+(\d+)/)||[])[1],F=+(o.d.match(/\/First\s+(\d+)/)||[])[1],t=pdfL1(o.s),h=t.slice(0,F).trim().split(/\s+/).map(Number);
   for(let i=0;i<N;i++){const num=h[2*i],off=h[2*i+1],fin2=i+1<N?h[2*i+3]:t.length-F;if(!(num in obj))obj[num]={d:t.slice(F+off,F+fin2),s:null}}}}
 return obj}
/* diccionario « <<…>> » con paréntesis equilibrados que empieza en la posición pos de t */
function pdfDict(t,pos){const i=t.indexOf('<<',pos);if(i<0)return'';let n=0;for(let k=i;k<t.length-1;k++){if(t[k]==='<'&&t[k+1]==='<'){n++;k++}else if(t[k]==='>'&&t[k+1]==='>'){n--;k++;if(!n)return t.slice(i,k+1)}}return t.slice(i)}
const pdfRef=(t,k)=>{const m=String(t).match(new RegExp('/'+k+'\\s+(\\d+)\\s+\\d+\\s+R'));return m?+m[1]:null};
/* valor de una clave que puede ser referencia o diccionario en línea */
function pdfValorDict(obj,t,k){const r=pdfRef(t,k);if(r&&obj[r])return obj[r].d;const i=t.search(new RegExp('/'+k+'\\s*<<'));return i>=0?pdfDict(t,i):''}
const pdfUni=h=>{let s='';for(let i=0;i+3<h.length+3;i+=4)if(h.slice(i,i+4))s+=String.fromCharCode(parseInt(h.slice(i,i+4),16));return s};
function pdfCMap(t){const m=new Map(),cs=t.match(/begincodespacerange\s*<([0-9A-Fa-f]+)>/),nb=cs?Math.max(1,cs[1].length/2):1;
 for(const b of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(const x of b[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g))m.set(parseInt(x[1],16),pdfUni(x[2]));
 for(const b of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))for(const x of b[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[((?:\s*<[0-9A-Fa-f]+>)+)\s*\])/g)){
  const a=parseInt(x[1],16),z=parseInt(x[2],16);
  if(x[3]){const base=parseInt(x[3].slice(-4),16);for(let c=a;c<=z&&c-a<65536;c++)m.set(c,String.fromCharCode(base+c-a))}
  else{const arr=[...x[4].matchAll(/<([0-9A-Fa-f]+)>/g)];for(let c=a;c<=z&&c-a<arr.length;c++)m.set(c,pdfUni(arr[c-a][1]))}}
 return{m,nb}}
/* tokens de un flujo de contenido */
function pdfTokens(t){const out=[],re=/(\((?:\\[\s\S]|[^\\()])*\))|<([0-9A-Fa-f\s]*)>|(\[)|(\])|\/([^\s\/\[\]()<>]*)|(-?\d*\.?\d+)|([A-Za-z'"*]+)/g;let m;
 while((m=re.exec(t))){if(m[1]!==undefined)out.push({s:m[1].slice(1,-1).replace(/\\([nrtbf])/g,(a,c)=>({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'}[c])).replace(/\\([0-7]{1,3})/g,(a,o)=>String.fromCharCode(parseInt(o,8))).replace(/\\([\s\S])/g,'$1')});
  else if(m[2]!==undefined)out.push({h:m[2].replace(/\s/g,'')});else if(m[3])out.push({o:'['});else if(m[4])out.push({o:']'});
  else if(m[5]!==undefined)out.push({n:m[5]});else if(m[6]!==undefined)out.push({v:+m[6]});else out.push({o:m[7]})}
 return out}
const pdfMul=(a,b)=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3],a[4]*b[0]+a[5]*b[2]+b[4],a[4]*b[1]+a[5]*b[3]+b[5]];
/* texto de una página con su posición: [{x,y,t}] (y hacia arriba) */
/* anchos de glifo de una fuente (simple: /Widths · Type0: /W y /DW) para saber dónde acaba cada texto y separar palabras por la distancia */
function pdfAnchos(obj,d){const W=new Map();let dw=null;
 const arr=(txt,clave)=>{const i=txt.search(new RegExp('/'+clave+'(?![A-Za-z])'));if(i<0)return null;let s=txt.slice(i+clave.length+1).trimStart();if(s[0]==='['){let dep=0,j=0;for(;j<s.length;j++){if(s[j]==='[')dep++;else if(s[j]===']'){dep--;if(!dep)break}}return s.slice(1,j)}const m=s.match(/^(\d+)\s+\d+\s+R/);if(m&&obj[+m[1]]){const q=obj[+m[1]].d||'',k=q.indexOf('[');return k>=0?q.slice(k+1,q.lastIndexOf(']')):null}return null};
 try{const ds=d.match(/\/DescendantFonts\s*\[?\s*(\d+)\s+\d+\s+R/);
  if(ds&&obj[+ds[1]]){const fd=obj[+ds[1]].d,m=fd.match(/\/DW\s+(\d+)/);dw=m?+m[1]:1000;const a=arr(fd,'W');if(a){const tk=a.match(/\[[^\]]*\]|[\d.]+/g)||[];for(let i=0;i<tk.length;){const c=+tk[i];if(tk[i+1]&&tk[i+1][0]==='['){tk[i+1].slice(1,-1).trim().split(/\s+/).map(Number).forEach((x,k)=>W.set(c+k,x));i+=2}else{const c2=+tk[i+1],w=+tk[i+2];for(let k=c;k<=c2&&k-c<70000;k++)W.set(k,w);i+=3}}}}
  else{const fc=d.match(/\/FirstChar\s+(\d+)/),a=arr(d,'Widths');if(fc&&a)a.trim().split(/\s+/).map(Number).forEach((x,k)=>W.set(+fc[1]+k,x));const mw=d.match(/\/MissingWidth\s+(\d+)/);dw=mw?+mw[1]:500}}catch(e){}
 return{w:W,dw}}
function pdfItems(contenido,fuentes,xo,ctm0){
 const tk=pdfTokens(contenido),items=[];let ctm=ctm0?ctm0.slice():[1,0,0,1,0,0],pila=[],tm=[1,0,0,1,0,0],fnt=null,tl=0,args=[];
  let lw=0,fs0=1;const dec=(tok)=>{const cm=fnt&&fnt.m.size,nb=cm?fnt.nb:1,codes=[];
   if(tok.h!==undefined){const h=tok.h.length%2?tok.h+'0':tok.h;for(let i=0;i<h.length;i+=2*nb)codes.push(parseInt(h.slice(i,i+2*nb),16))}
   else{const b=tok.s;for(let i=0;i+nb<=b.length;i+=nb){let c=0;for(let k=0;k<nb;k++)c=c*256+b.charCodeAt(i+k);codes.push(c)}}
   let r='',w=0;for(const c of codes){r+=cm?(fnt.m.has(c)?fnt.m.get(c):''):String.fromCharCode(c);w+=((fnt&&fnt.w&&fnt.w.has(c))?fnt.w.get(c):(fnt&&fnt.dw!=null?fnt.dw:500))/1000}
   lw=w;return r};

  const poner=(t,wu)=>{if(!t)return;const X=ctm[0]*tm[4]+ctm[2]*tm[5]+ctm[4],Y=ctm[1]*tm[4]+ctm[3]*tm[5]+ctm[5],h=fs0*Math.hypot(tm[0],tm[1])*Math.hypot(ctm[0],ctm[1]);items.push({x:X,y:Y,t,w:wu*h,h})};
 for(let i=0;i<tk.length;i++){const k=tk[i];
  if(k.o===undefined){args.push(k);continue}
  if(k.o==='['){let j=i+1,txt='';const arr=[];while(j<tk.length&&tk[j].o!==']'){arr.push(tk[j]);j++}args.push({arr});i=j;continue}
  const o=k.o,nums=args.filter(a=>a.v!==undefined).map(a=>a.v);
  if(o==='q')pila.push(ctm.slice());else if(o==='Q'){if(pila.length)ctm=pila.pop()}
  else if(o==='cm'&&nums.length>=6)ctm=pdfMul(nums.slice(-6),ctm);
  else if(o==='BT')tm=[1,0,0,1,0,0];
   else if(o==='Tf'){const nm=args.find(a=>a.n!==undefined);fnt=nm?fuentes[nm.n]||null:null;fs0=nums.length?nums[nums.length-1]:1}
  else if(o==='Tm'&&nums.length>=6)tm=nums.slice(-6);
  else if(o==='Td'||o==='TD'){const[tx,ty]=nums.slice(-2);tm=[tm[0],tm[1],tm[2],tm[3],tm[4]+tx*tm[0]+ty*tm[2],tm[5]+tx*tm[1]+ty*tm[3]];if(o==='TD')tl=-ty}
  else if(o==='TL')tl=nums[nums.length-1]||0;
  else if(o==='T*'||o==="'"||o==='"'){tm=[tm[0],tm[1],tm[2],tm[3],tm[4]-tl*tm[2],tm[5]-tl*tm[3]];if(o!=='T*'){const s=args.filter(a=>a.s!==undefined||a.h!==undefined).pop();if(s)poner(dec(s))}}
   else if(o==='Tj'){const s=args.filter(a=>a.s!==undefined||a.h!==undefined).pop();if(s){const t=dec(s);poner(t,lw)}}
   else if(o==='TJ'){const a=args.find(x=>x.arr);if(a){let r='',wt=0;for(const e of a.arr){if(e.v!==undefined){wt-=e.v/1000;if(e.v<-200)r+=' '}else if(e.s!==undefined||e.h!==undefined){r+=dec(e);wt+=lw}}poner(r,wt)}}
   else if(o==='Do'){const nm=args.find(a=>a.n!==undefined),f=nm&&xo?xo(nm.n):null;if(f)for(const it of pdfItems(f.c,f.fu,f.xo,pdfMul(f.mat,ctm)))items.push(it)}
  args=[]}
 return items}
/* líneas de texto de todo el PDF: cada línea une, de izquierda a derecha, lo que está a la misma altura */
async function pdfPaginas(buf){try{
 const u=new Uint8Array(buf),obj=await pdfObjetos(u),res=[],cache={};
 const cmap=n=>cache[n]??=(()=>{const o=obj[n];return o&&o.s?pdfCMap(pdfL1(o.s)):{m:new Map(),nb:1}})();
 const fuentesDe=rs=>{const fd=pdfValorDict(obj,rs,'Font'),fuentes={};for(const f of fd.matchAll(/\/([^\s\/\[\]()<>]+)\s+(\d+)\s+\d+\s+R/g)){const fo=obj[+f[2]];if(!fo)continue;const tu=pdfRef(fo.d,'ToUnicode');{const bs=tu?cmap(tu):{m:new Map(),nb:1};fuentes[f[1]]={m:bs.m,nb:/\/Subtype\s*\/Type0/.test(fo.d)?bs.nb:1,...pdfAnchos(obj,fo.d)}}}return fuentes};
  const xoDe=(rs,prof)=>{if(prof>3)return null;const xd=pdfValorDict(obj,rs,'XObject');if(!xd)return null;const mp={};for(const f of xd.matchAll(/\/([^\s\/\[\]()<>]+)\s+(\d+)\s+\d+\s+R/g))mp[f[1]]=+f[2];
   return nm=>{const o=obj[mp[nm]];if(!o||!o.s||!/\/Subtype\s*\/Form/.test(o.d))return null;const mt=(o.d.match(/\/Matrix\s*\[([^\]]*)\]/)||[])[1],mat=mt?mt.trim().split(/\s+/).map(Number):[1,0,0,1,0,0],rs2=pdfValorDict(obj,o.d,'Resources')||rs;
    return{c:pdfL1(o.s),fu:fuentesDe(rs2),xo:xoDe(rs2,prof+1),mat}}};
  const paginas=Object.keys(obj).map(Number).filter(n=>/\/Type\s*\/Page(?![\w])/.test(obj[n].d)).sort((a,b)=>a-b);
 for(const n of paginas){let t=obj[n].d,rs=pdfValorDict(obj,t,'Resources');
  for(let p=0,pr=t;!rs&&p<6;p++){const pa=pdfRef(pr,'Parent');if(!pa||!obj[pa])break;pr=obj[pa].d;rs=pdfValorDict(obj,pr,'Resources')}
  const fuentes=fuentesDe(rs),xo=xoDe(rs,0);
  const cs=[],cm=t.match(/\/Contents\s*(?:(\d+)\s+\d+\s+R|\[([^\]]*)\])/);
  if(cm){if(cm[1])cs.push(+cm[1]);else for(const r of cm[2].matchAll(/(\d+)\s+\d+\s+R/g))cs.push(+r[1])}
  let items=[];for(const c of cs){if(obj[c]&&obj[c].s)items=items.concat(pdfItems(pdfL1(obj[c].s),fuentes,xo))}
  res.push(items.sort((a,b)=>b.y-a.y||a.x-b.x))}
 return res}catch(e){return[]}}
/* líneas de texto: cada línea une, de izquierda a derecha, lo que está a la misma altura; \f separa páginas */
async function pdfLineas(buf){return pdfLineasDe(await pdfPaginas(buf))}
function pdfLineasDe(paginas){const lineas=[];for(const items of paginas){const filas=[];for(const it of items){const f=filas.find(r=>Math.abs(r.y-it.y)<2.5);if(f)f.it.push(it);else filas.push({y:it.y,it:[it]})}
  for(const f of filas){f.it.sort((a,b)=>a.x-b.x);let l='',pv=null;for(const i of f.it){if(pv){const sep=(pv.w!==undefined&&i.w!==undefined)?((i.x-(pv.x+pv.w))>0.15*(i.h||pv.h||10)):true;if(sep)l+=' '}l+=i.t;pv=i}l=l.replace(/\s+/g,' ').trim();if(l)lineas.push(l)}
  lineas.push('\f')}
 return lineas}
