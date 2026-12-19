{
// ================= base =================
const $=s=>document.querySelector(s);
const G={fast:false,auto:false,mode:'idle',log:[]};window.GAME=G;
const wait=ms=>new Promise(r=>setTimeout(r,G.fast?0:ms));
const stage=$('#stage'),bgEl=$('#bg'),cv=$('#cv'),X=cv.getContext('2d'),veil=$('#veil');
const dlg=$('#dlg'),por=$('#por'),nm=$('#nm'),txt=$('#txt'),more=$('#more'),chEl=$('#ch');
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY='lanza-eclipse-prologo-v1';

// ================= escalado, giro, pantalla completa =================
// La pantalla se mide con el área visible real (visualViewport) y el escenario se centra en píxeles,
// así en iPhone (app instalada, giro de pantalla, volver de segundo plano) nunca queda corrido.
function unscroll(){try{if(scrollX||scrollY)scrollTo(0,0);const de=document.documentElement,b=document.body;
  if(de.scrollTop||de.scrollLeft){de.scrollTop=0;de.scrollLeft=0}if(b&&(b.scrollTop||b.scrollLeft)){b.scrollTop=0;b.scrollLeft=0}}catch(e){}}
let fitKey='';
function fit(){unscroll();const vv=window.visualViewport;
  const W=Math.round(vv?vv.width:innerWidth),H=Math.round(vv?vv.height:innerHeight),ox=vv?vv.offsetLeft:0,oy=vv?vv.offsetTop:0,port=H>W;
  // En vertical el juego se dibuja girado 90°, así se ve en horizontal aunque el teléfono tenga el giro bloqueado
  const s=port?Math.min(H/960,W/540):Math.min(W/960,H/540);
  fitKey=[W,H,ox,oy].join();
  stage.style.left=(ox+W/2)+'px';stage.style.top=(oy+H/2)+'px';
  stage.style.setProperty('--s',s);stage.style.setProperty('--r',port?'90deg':'0deg');$('#rot').hidden=true}
function refit(){const vv=window.visualViewport;const k=[Math.round(vv?vv.width:innerWidth),Math.round(vv?vv.height:innerHeight),vv?vv.offsetLeft:0,vv?vv.offsetTop:0].join();
  if(k!==fitKey||scrollX||scrollY||document.documentElement.scrollTop||document.body.scrollTop||document.body.scrollLeft)fit()}
addEventListener('orientationchange',()=>{fit();setTimeout(fit,250);setTimeout(fit,800)});
addEventListener('resize',fit);addEventListener('scroll',unscroll,{passive:true});addEventListener('pageshow',()=>setTimeout(fit,60));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){fit();setTimeout(fit,300)}});
document.addEventListener('scroll',unscroll,{capture:true,passive:true});
if(window.visualViewport){visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit)}
setInterval(refit,700);fit();
async function fullscreen(){
  const el=document.documentElement;
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
    const f=el.requestFullscreen||el.webkitRequestFullscreen;
    if(!f)throw 0;
    await f.call(el,{navigationUI:'hide'});
    try{await screen.orientation.lock('landscape')}catch(e){}
  }catch(e){toast(window.top!==window?'Aquí no se puede abrir a pantalla completa. Instala el juego como app para jugar sin barras.':'Tu navegador no permite pantalla completa. Agrega el juego a la pantalla de inicio y ábrelo desde el ícono.',3800)}
  setTimeout(fit,300);
}
for(const id of ['#bfs','#bfs2','#bfs3'])$(id).onclick=e=>{e.stopPropagation();fullscreen()};

let toastT;
function toast(t,ms=2200){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),G.fast?1:ms)}

// ================= audio (efectos simples) =================
const sfx=t=>{try{window.AUDIO&&AUDIO.sfx(t)}catch(e){}};
const music=n=>{try{window.AUDIO&&AUDIO.music(n)}catch(e){}};

// ================= estado =================
const NEW=()=>({v:1,ch:0,lv:1,exp:0,hp:0,mp:0,pot:3,seals:0,aff:{mary:0,alice:0,vanessa:0,melanie:0,felix:0,stephanie:0,natalie:0},f:{},eclipse:false,pulse:0});
let S=NEW();
function stats(L=S.lv){const w=S.f&&S.f.lanza,wa=w==='apolo'?11:w==='eclipse'?8:w==='tormenta'?4:0,wm=w==='apolo'?11:w==='eclipse'?7:w==='tormenta'?3:0;return{hp:56+18*(L-1)+(w==='apolo'?10:0),mp:20+5*(L-1)+(w==='apolo'?6:0),atk:10+3*(L-1)+wa,mag:11+3*(L-1)+wm,def:4+2*(L-1)+(w==='apolo'?3:w==='eclipse'?2:0)}}
function foeHpBase(L=S.lv){const w=S.f&&S.f.lanza;return 56+14*(L-1)+(w==='apolo'?10:0)}
// Desde el Acto 5, la sangre de Vanessa en la lanza: el primer ataque roba vida
function vDrain(){if(!S||!S.f||typeof A5START==='undefined'||(S.ch||0)<A5START)return 0;const r=S.f.rtVanessa;return (r==='unica'||r==='abierta'||(S.aff&&(S.aff.vanessa||0)>=15))?.45:.3}
function heal(){const st=stats();S.hp=st.hp;S.mp=st.mp}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function loadSave(){try{const t=JSON.parse(localStorage.getItem(KEY));if(t&&t.v===1)return Object.assign(NEW(),t,{aff:Object.assign(NEW().aff,t.aff),f:Object.assign({},t.f)})}catch(e){}return null}
function aff(k,n){S.aff[k]=(S.aff[k]||0)+n;if(n>0)toast(`${CH[k].n} recordará eso`);G.log.push('aff '+k+' '+n)}

// ================= personajes =================
const CH={
  cam:{n:'Cam Drake',c:'#c4a8ff',get img(){return S.f&&S.f.solarOn?(S.f.eclTotal?'cam_total':'cam_solar'):S.f&&S.f.lanza==='apolo'?'cam_apolo':ver()?'cam_ver':S.f&&S.f.lanza==='eclipse'?'cam_eclipse':S.f&&S.f.uni?'cam_uni':'campobre'}},
  mary:{n:'Mary Jace',c:'#9fd4ff',get img(){return ver()?'mary_ver':uni()?'mary_uni':'mary'}},
  vanessa:{n:'Vanessa Baltimore',c:'#ff7b88',get img(){return ver()?'vanessa_ver':uni()?'vanessa_uni':'vanessa'}},
  alice:{n:'Alice Goddess',c:'#ffd76a',get img(){return ver()?'alice_ver':uni()?'alice_uni':'alice'}},
  melanie:{n:'Melanie Ashcroft',c:'#ffa066',get img(){return ver()?'melanie_ver':uni()?'melanie_uni':'melanie'}},
  felix:{n:'Felix Harrow',c:'#9fe8b0',get img(){return ver()?'felix_ver':'felix'}},brin:{n:'Brin',c:'#ffb878',img:'brin'},
  grey:{n:'Profesor Grey',c:'#d8dce6',img:'grey'},corwin:{n:'Corwin Hale',c:'#e6c27a',get img(){return ver()?'corwin_ver':'corwin'}},
  cazador:{n:'Cazabrazales',c:'#b0a898',img:'cazador'},
  yvel:{n:'Yvel',c:'#e8d9c4',img:'yvel'},mama:{n:'Mamá',c:'#e8d9c4',img:'mama'},
  vale:{n:'Directora Vale',c:'#d6b4ff',img:'vale'},ex:{n:'Examinador',c:'#cfd6e0',img:'examinador'},
  noble:{n:'Aspirante del broche',c:'#e6c27a',img:'noble'},noble2:{n:'Otro aspirante',c:'#e6c27a',img:'noble2'},
  crowd:{n:'Gradas',c:'#e6c27a',img:'gradas'},
  stephanie:{n:'Stephanie Kingless',c:'#ff8ac8',get img(){return ver()?'stephanie_ver':S.f&&S.f.stUni?'stephanie_uni':'stephanie'}},
  iria:{n:'Iria Jace',c:'#bfe8ff',img:'iria'},dama:{n:'La Dama del Invierno',c:'#9fc8ff',img:'iria'},guardia:{n:'Capitana de la Guardia Real',c:'#ff8a7a',img:'guardia'},x1:{n:'???',c:'#9a9a9a',img:'encapuchado1'},x2:{n:'???',c:'#9a9a9a',img:'encapuchado2'}
};
const IMG={};
function uni(){return !!(S.f&&S.f.uni)}
const VERBG=['patio','corredor','salon','porton','dormitorio','aula']; // fondos renovados de verano
function ver(){return !!(S.f&&S.f.verano)} // uniforme de verano (desde el Acto 4)
const ASSETS=['casa','porton','salon','bosque','aula','corredor','enfermeria','crisis','cam_full','campobre_full','mama_full','yvel_full','vale_full','examinador_full','noble_full','noble2_full','gradas_full','encapuchado1_full','encapuchado2_full','mary_full','vanessa_full','alice_full','melanie_full','cam_uni_full','mary_uni_full','vanessa_uni_full','alice_uni_full','melanie_uni_full','felix_full','brin_full','grey_full','corwin_full','cazador_full','dormitorio','barrio','azotea','biblioteca','capilla','patio','cripta','stephanie_full','stephanie_uni_full','iria_full','guardia_full','cam_eclipse_full','despacho','ruinas','archivo','kiss_vanessa','kiss_mary','kiss_stcasi','natalie_uni_full','reina_full','seraphine_full','caius_full','catedral','pozo','torre','kiss_alice','alice_ver_full','arena','arena_luna','brannoc_full','cam_ver_full','corredor_ver','corwin_ver_full','dorian_full','dormitorio_ver','edric_full','felix_ver_full','feria','gemelos_full','kiss_melanie','lago','mary_ver_full','melanie_ver_full','natalie_ver_full','odile_full','pasillo','patio_ver','portador_full','porton_ver','recuerdo','salon_ver','stephanie_ver_full','vanessa_ver_full','aula_ver'];

// ================= capa de texto =================
let adv=null,tapHandler=null;
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(tapHandler){tapHandler(e);return}if(adv)adv()});
addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){if(tapHandler)tapHandler(e);else if(adv)adv();e.preventDefault()}});

function hideText(){dlg.hidden=true}
function say(who,t){
  const c=who?CH[who]:null;
  dlg.hidden=false;dlg.classList.toggle('nar',!who);
  dlg.classList.toggle('np',!(c&&c.img));
  if(c){nm.hidden=false;nm.textContent=c.n;dlg.style.setProperty('--c',c.c);por.style.setProperty('--c',c.c);if(c.img)por.style.backgroundImage=`url(assets/${c.img}_full.jpg)`}else nm.hidden=true;
  txt.textContent='';more.hidden=true;G.log.push((who||'*')+': '+t);if(who)sfx('blip');
  return new Promise(res=>{let i=0,done=false;
    const finish=()=>{done=true;txt.textContent=t;more.hidden=false};
    adv=()=>{if(!done)finish();else{adv=null;sfx('tap');res()}};
    const step=()=>{if(done)return;i+=2;txt.textContent=t.slice(0,i);if(i>=t.length)finish();else setTimeout(step,G.fast?0:24)};step();
    if(G.auto)setTimeout(()=>{if(adv){finish();adv()}},G.fast?0:10);
  });
}
const N=t=>say(null,t);
function choose(opts){
  return new Promise(res=>{adv=null;
    chEl.replaceChildren(...opts.map((o,i)=>{const b=document.createElement('button');b.textContent=o;b.onclick=e=>{e.stopPropagation();sfx('ok');chEl.hidden=true;G.log.push('> '+o);res(i)};return b}));
    chEl.hidden=false;
    if(G.auto)setTimeout(()=>chEl.querySelectorAll('button')[G.pick?G.pick(opts.length):0].click(),0);
  });
}
// el nombre y el título se achican hasta caber en su columna, a la izquierda de la imagen
function fitSplash(){const h=$('#sn'),p=$('#ss');let f=54,s=20;h.style.fontSize=f+'px';p.style.fontSize=s+'px';
  for(let i=0;i<20&&(h.scrollWidth>h.clientWidth+1||h.offsetHeight>f*1.04*2+4)&&f>30;i++){f-=3;h.style.fontSize=f+'px'}
  for(let i=0;i<10&&(p.scrollWidth>p.clientWidth+1||p.offsetHeight>s*1.4*3+4)&&s>14;i++){s-=1;p.style.fontSize=s+'px'}}
async function splash(k,sub){
  const c=CH[k];const sp=$('#splash');sp.style.setProperty('--c',c.c);$('#sn').textContent=c.n;$('#ss').textContent=sub;$('#si').src=`assets/${c.img}_full.jpg`;
  hideText();sp.hidden=false;sfx('ok');fitSplash();
  await new Promise(r=>{adv=()=>{adv=null;r()};if(G.auto)setTimeout(()=>adv&&adv(),0)});
  sp.hidden=true;
}
async function black(lines,cls='',all){
  const b=$('#blk');hideText();b.replaceChildren();b.hidden=false;
  if(all){lines.filter(Boolean).forEach((l,i)=>{const p=document.createElement('p');p.textContent=l;if(cls)p.className=cls;p.style.animationDelay=(i*.22)+'s';b.append(p)});if(G.blkHook)G.blkHook();
    await new Promise(r=>{adv=()=>{adv=null;r()};if(G.auto)setTimeout(()=>adv&&adv(),0)});b.hidden=true;return}
  for(const l of lines){const p=document.createElement('p');p.textContent=l;if(cls)p.className=cls;b.append(p);if(G.blkHook)G.blkHook();
    await new Promise(r=>{adv=()=>{adv=null;r()};if(G.auto)setTimeout(()=>adv&&adv(),0)})}
  b.hidden=true;
}
async function fade(on){veil.style.opacity=on?1:0;await wait(380)}
async function bg(name,cls=''){
  await fade(true);hideText();bgEl.style.backgroundImage=name?`url(assets/${ver()&&cls!=='noche'&&VERBG.includes(name)?name+'_ver':name}.jpg)`:'none';bgEl.className=cls;await fade(false);
}
function flash(){const f=$('#flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go')}
function shake(){stage.classList.remove('shake');void stage.offsetWidth;stage.classList.add('shake');setTimeout(()=>stage.classList.remove('shake'),400)}

// ================= pixel art =================
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function P(c){const x=c.getContext('2d');return{x,
 r(a,b,w,h,col){x.fillStyle=col;x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h))},
 d(a,b,col){x.fillStyle=col;x.fillRect(Math.round(a),Math.round(b),1,1)},
 e(cx,cy,rx,ry,col){x.fillStyle=col;for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-y*y/(ry*ry))));x.fillRect(Math.round(cx-w),Math.round(cy+y),w*2+1,1)}},
 p(pts,col){x.fillStyle=col;const ys=pts.map(q=>q[1]);const a=Math.floor(Math.min(...ys)),b=Math.ceil(Math.max(...ys));for(let y=a;y<b;y++){const sy=y+.5,xs=[];for(let i=0;i<pts.length;i++){const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];if((ay<=sy&&by>sy)||(by<=sy&&ay>sy))xs.push(ax+(sy-ay)/(by-ay)*(bx-ax))}xs.sort((m,n)=>m-n);for(let k=0;k+1<xs.length;k+=2){const l=Math.round(xs[k]),r=Math.round(xs[k+1]);if(r>l)x.fillRect(l,y,r-l,1)}}},
 l(x0,y0,x1,y1,col,t=1){x.fillStyle=col;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)x.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),t,t)}
}}
function outline(c,col='#0d0618'){const x=c.getContext('2d'),W=c.width,H=c.height;let im;try{im=x.getImageData(0,0,W,H)}catch(e){return c}const d=im.data,o=[];if(!d)return c;
 for(let y=0;y<H;y++)for(let i=0;i<W;i++){if(d[(y*W+i)*4+3])continue;
  if([[i-1,y],[i+1,y],[i,y-1],[i,y+1]].some(([a,b])=>a>=0&&b>=0&&a<W&&b<H&&d[(b*W+a)*4+3]>200))o.push([i,y])}
 x.fillStyle=col;for(const [a,b] of o)x.fillRect(a,b,1,1);return c}
// humanoide 24x32 mirando a la derecha
function human(o,frame=0){
  const c=mk(26,34),p=P(c),y0=frame?1:0;
  const sk=o.skin||'#f2c7a5',skS='#d99c7c';
  if(o.cape)p.p([[7,11+y0],[17,11+y0],[19,30],[5,30]],o.cape);
  if(o.dress){p.p([[8,16+y0],[16,16+y0],[20,30],[4,30]],o.dress);p.p([[12,16+y0],[16,16+y0],[20,30],[13,30]],o.dress2||o.dress);if(o.trim)p.r(4,29,16,1,o.trim);p.r(8,30,3,2,o.boot||'#3a2418');p.r(13,30,3,2,o.boot||'#3a2418')}
  else{p.r(9,21+y0,3,8-y0,o.legs);p.r(13,21+y0,3,8-y0,o.legs2||o.legs);p.r(8,28,4,3,o.boot||'#4a2e1c');p.r(13,28,4,3,o.boot||'#4a2e1c')}
  p.r(8,11+y0,8,10,o.top);p.r(12,11+y0,4,10,o.top2||o.top);if(o.belt)p.r(8,18+y0,8,1,o.belt);if(o.chest)p.r(9,12+y0,6,5,o.chest);
  p.r(6,12+y0,2,7,o.sleeve||o.top);p.r(16,12+y0,2,7,o.sleeve||o.top);p.r(6,19+y0,2,2,sk);p.r(16,19+y0,2,2,sk);
  p.r(11,10+y0,2,1,skS);
  // cabeza
  p.r(8,3+y0,8,7,sk);p.r(9,10+y0,6,1,sk);p.r(14,4+y0,2,6,skS);
  const h=o.hair,hy=y0;
  if(o.style==='veil'){p.r(6,1+hy,12,3,o.veil);p.r(6,3+hy,3,15,o.veil);p.r(15,3+hy,3,9,o.veil);p.r(9,4+hy,6,1,h);p.r(8,2+hy,8,1,o.trim||'#f2c14e')}
  else{p.r(7,1+hy,10,3,h);p.r(7,3+hy,2,4,h);p.d(9,4+hy,h);p.r(15,3+hy,2,2,h);
    if(o.style==='short'){p.d(8,0+hy,h);p.d(11,0+hy,h);p.d(14,0+hy,h);p.r(16,2+hy,2,2,h);p.d(12,4+hy,h)}
    if(o.style==='long'){p.r(5,3+hy,3,15,h);p.r(16,4+hy,2,9,h);if(o.hair2)p.r(6,6+hy,1,10,o.hair2)}
    if(o.style==='pony'){p.r(16,2+hy,3,3,h);p.r(17,5+hy,3,10,h);p.r(18,14+hy,2,3,h);p.d(17,3+hy,o.ribbon||h)}
    if(o.hair2)p.d(10,1+hy,o.hair2),p.d(14,2+hy,o.hair2);}
  p.d(11,6+hy,o.eye||'#1a1030');p.d(14,6+hy,o.eye||'#1a1030');p.d(11,5+hy,'#ffffff');p.d(13,8+hy,'#a0525a');
  // arma
  if(o.wpn==='lance'&&o.lanceT){const A=o.lanceT==='apolo',sh=A?'#f4ecd8':o.lanceT==='eclipse'?'#1a1028':'#4a5a7a',sh2=A?'#e0b040':o.lanceT==='eclipse'?'#3a2a5a':'#7a8aaa',bl=A?'#ffd24a':o.lanceT==='eclipse'?'#b08cff':'#dfe8f4',bl2=A?'#fff2a0':o.lanceT==='eclipse'?'#9fe8ff':'#9fb0c8';
    p.l(12,32,23,1,sh,1);p.l(13,32,24,1,sh2,1);p.r(16,19+y0,2,2,'#f2c14e');p.r(19,10,2,2,'#f2c14e');p.p([[22,-1],[26,3],[24,8],[20,4]],bl);p.l(22,0,24,6,bl2);p.d(23,2,'#ffffff');p.p([[20,4],[18,7],[21,6]],bl2);p.p([[24,8],[27,9],[25,6]],bl2);
    if(A){p.d(21,-1,'#fff6c0');p.d(27,2,'#ffb020');p.d(19,9,'#ffe27a');p.d(26,8,'#fff');p.d(24,-2,'#ffb020');p.d(28,5,'#ffe27a')}
    if(o.lanceT==='eclipse'){p.d(21,-1,'#c48cff');p.d(27,2,'#9fe8ff');p.d(19,9,'#c48cff');p.d(26,8,'#e8f8ff')}}
  else if(o.wpn==='lance'){p.l(13,31,23,2,'#6b4a2c',1);p.l(14,31,24,2,'#4a3020',1);p.r(17,17+y0,1,2,'#c07a3a');if(o.broken){p.r(18,13+y0,1,1,'#d0803a');p.r(20,9,1,1,'#d0803a');p.p([[22,0],[25,4],[23,6],[21,3]],'#8d8a94');p.d(23,3,'#1a1020')}else{p.p([[22,0],[25,4],[23,6],[21,3]],'#d8d0ff');p.d(23,2,'#ffffff')}if(o.spark){p.d(21,0,'#c48cff');p.d(25,1,'#c48cff');p.d(20,5,'#e8d0ff')}}
  if(o.wpn==='sword'){p.l(17,20+y0,24,9,'#dfe8f4',1);p.l(18,20+y0,25,9,'#9fb0c8',1);p.r(16,19+y0,3,2,'#f2c14e')}
  if(o.wpn==='staff'){p.r(18,4,1,27,'#c9a04a');p.e(18,3,2,2,'#ffe27a');p.d(18,3,'#fff')}
  if(o.wpn==='orb'){p.e(19,18+y0,2,2,o.orb||'#ff3550');p.d(19,17+y0,'#ffd0d8')}
  if(o.wpn==='chain'){for(let i=0;i<7;i++)p.d(17+i,19+y0+((i%2)?1:0),'#d8dce8');p.r(23,20+y0,2,2,'#aeb6c8')}
  if(o.badge)p.d(10,13+y0,o.badge);
  return outline(c);
}
const LOOK={
  // Cam pobre: camisa de lino remendada, sin capa, lanza rota amarrada con alambre
  cam:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#9a8460',top2:'#7a6646',sleeve:'#9a8460',legs:'#5a3e2a',belt:'#8a6a3a',wpn:'lance',broken:1,eye:'#2a1a40'},
  camacad:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#2c4a52',top2:'#22393f',sleeve:'#2c4a52',legs:'#4a3a2e',belt:'#6b4a2c',cape:'#3a2a20',wpn:'lance',spark:1,eye:'#2a1a40'},
  mary:{skin:'#f6d8c4',hair:'#eef2ff',hair2:'#b9c4ea',style:'long',top:'#2f7fd0',top2:'#2364ad',sleeve:'#3f92e6',dress:'#2f7fd0',dress2:'#2364ad',trim:'#f2c14e',belt:'#f2c14e',wpn:'orb',eye:'#2e6ee0'},
  vanessa:{skin:'#f3d6d6',hair:'#16101a',hair2:'#c4263d',style:'long',top:'#2a1018',top2:'#1a0a10',sleeve:'#16101a',dress:'#6e1424',dress2:'#4a0c18',trim:'#c4263d',wpn:'orb',eye:'#e0203a'},
  alice:{skin:'#f6dcc8',hair:'#f2d27a',style:'veil',veil:'#f4f0e6',top:'#f4f0e6',top2:'#dcd4c0',dress:'#f4f0e6',dress2:'#d8cfb8',trim:'#d8a83a',wpn:'staff',eye:'#3a9a5a'},
  melanie:{skin:'#f2cdb4',hair:'#d8401f',hair2:'#ff7a3a',style:'pony',top:'#aab6c8',top2:'#7d8aa0',chest:'#c8d2e0',sleeve:'#26385e',legs:'#26385e',belt:'#5a3a20',cape:'#2a4a8a',wpn:'sword',eye:'#c48a1a',ribbon:'#2a4a8a'},
  // uniforme de la academia (Acto 1): azul noche con plata, limpio
  camU:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',legs:'#141b3d',boot:'#121018',cape:'#10163a',wpn:'lance',spark:1,eye:'#2a1a40'},
  maryU:{skin:'#f6d8c4',hair:'#eef2ff',hair2:'#b9c4ea',style:'long',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',dress:'#1c2550',dress2:'#141b3d',trim:'#c8d0e0',boot:'#121018',wpn:'orb',orb:'#9fe0ff',eye:'#2e6ee0'},
  vanessaU:{skin:'#f3d6d6',hair:'#16101a',hair2:'#c4263d',style:'long',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',sleeve:'#16101a',dress:'#1c2550',dress2:'#141b3d',trim:'#c8d0e0',boot:'#121018',wpn:'orb',eye:'#e0203a'},
  aliceU:{skin:'#f6dcc8',hair:'#f2d27a',style:'veil',veil:'#f4f0e6',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',dress:'#1c2550',dress2:'#141b3d',trim:'#d8a83a',boot:'#121018',wpn:'staff',eye:'#3a9a5a'},
  melanieU:{skin:'#f2cdb4',hair:'#d8401f',hair2:'#ff7a3a',style:'pony',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',legs:'#141b3d',boot:'#121018',cape:'#10163a',wpn:'sword',eye:'#c48a1a',ribbon:'#2a4a8a'},
  felix:{skin:'#efc8a4',hair:'#8a5226',hair2:'#b8763a',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',legs:'#141b3d',boot:'#121018',eye:'#2a6a3a'},
  corwin:{skin:'#f4d6bc',hair:'#e6c45a',hair2:'#fff0a0',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',legs:'#141b3d',boot:'#121018',cape:'#10163a',wpn:'sword',eye:'#3a5a9a'},
  cazador:{skin:'#c89a7a',hair:'#3a2e26',style:'short',top:'#4a3e30',top2:'#362c22',sleeve:'#4a3e30',legs:'#3a3028',belt:'#8a6a3a',cape:'#6a6a70',wpn:'chain',eye:'#1a1010'},
  stephanie:{skin:'#f8dcd0',hair:'#ff8ac8',hair2:'#ffc0e0',style:'long',top:'#ffd0ea',top2:'#f4a8d0',sleeve:'#ffe0f0',dress:'#ffd0ea',dress2:'#f4a8d0',trim:'#f2c14e',belt:'#f2c14e',boot:'#f2c14e',wpn:'orb',orb:'#ff5ab0',eye:'#c03a8a'},
  stephanieU:{skin:'#f8dcd0',hair:'#ff8ac8',hair2:'#ffc0e0',style:'long',top:'#1c2550',top2:'#141b3d',sleeve:'#ff8ac8',belt:'#ff8ac8',chest:'#eef0f6',badge:'#c8d0e0',dress:'#1c2550',dress2:'#141b3d',trim:'#ff8ac8',boot:'#121018',wpn:'orb',orb:'#ff5ab0',eye:'#c03a8a'},
  guardia:{skin:'#e8c0a0',hair:'#5a3a2a',style:'pony',top:'#b8c0d0',top2:'#8a92a8',chest:'#d8e0ec',sleeve:'#8a1a1a',legs:'#5a1010',belt:'#f2c14e',cape:'#b01818',boot:'#2a1a14',wpn:'sword',eye:'#3a2a1a',ribbon:'#b01818'},
  camS:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',legs:'#141b3d',boot:'#121018',cape:'#10163a',wpn:'lance',lanceT:'storm',eye:'#2a1a40'},
  camA:{skin:'#e8b996',hair:'#16121c',hair2:'#f2c14e',style:'short',top:'#f4ecd8',top2:'#d8c8a0',sleeve:'#1c2550',belt:'#f2c14e',chest:'#ffffff',badge:'#ffb020',legs:'#141b3d',boot:'#121018',cape:'#e0a020',wpn:'lance',lanceT:'apolo',eye:'#c08a10'},
  camSol:{skin:'#e8b996',hair:'#fffaf0',hair2:'#ffe27a',style:'short',top:'#f4ecd8',top2:'#d8c8a0',sleeve:'#1c2550',belt:'#f2c14e',chest:'#ffffff',badge:'#ffb020',legs:'#141b3d',boot:'#121018',cape:'#e0a020',wpn:'lance',lanceT:'apolo',eye:'#ffb020',spark:1},
  camT:{skin:'#e8b996',hair:'#fffaf0',hair2:'#ffd060',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#f2c14e',chest:'#eef0f6',badge:'#ffb020',legs:'#141b3d',boot:'#121018',cape:'#10163a',wpn:'lance',lanceT:'apolo',eye:'#ffb020',spark:1},
  camE:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#c8d0e0',chest:'#eef0f6',badge:'#c8d0e0',legs:'#141b3d',boot:'#121018',cape:'#10163a',wpn:'lance',lanceT:'eclipse',eye:'#2a1a40'},
  hueso:{skin:'#e6e0cc',hair:'#3a3440',style:'short',top:'#4a4458',top2:'#38344a',sleeve:'#e6e0cc',legs:'#e6e0cc',belt:'#8a7a5a',boot:'#38344a',wpn:'lance',broken:1,eye:'#ff3550'}
};
const SPR={};
function wolfArt(alpha){const c=mk(48,34),p=P(c),b=alpha?'#3a1018':'#2a2240',b2=alpha?'#6a1a28':'#40366a';
 p.p([[1,9],[9,14],[11,19],[4,16]],b);p.e(22,19,13,7,b);p.e(22,16,11,4,b2);
 p.r(12,22,3,11,b);p.r(17,23,3,10,b);p.r(27,23,3,10,b);p.r(32,22,3,11,b);
 p.e(36,14,7,6,b);p.p([[40,12],[47,15],[41,19]],b);p.p([[31,10],[33,2],[37,9]],b);p.p([[36,9],[39,3],[41,10]],b);
 p.r(38,12,2,2,alpha?'#ffb020':'#ff4d6a');p.d(43,18,'#fff');p.d(45,17,'#fff');p.l(14,14,30,13,b2);
 if(alpha)for(const [a,q] of [[16,12],[22,11],[28,12]])p.l(a,q,a+2,q-4,'#ff6a3a');
 return outline(c,'#0a0718')}
function slimeArt(){const c=mk(40,32),p=P(c);
 p.e(20,21,16,10,'#2d8a6a');p.e(20,19,14,9,'#3fc08a');p.e(15,15,4,3,'#a8ffd8');p.r(12,13,2,2,'#fff');
 p.r(14,20,3,4,'#0d1b2a');p.r(23,20,3,4,'#0d1b2a');p.d(15,21,'#fff');p.d(24,21,'#fff');p.r(18,26,4,1,'#0d1b2a');
 return outline(c,'#0d1430')}
function golemArt(awake){const c=mk(64,64),p=P(c),s='#3a3036',s2='#5a4a50',s3='#221a20',cr=awake?'#b06aff':'#ff5a3a';
 p.r(18,46,10,14,s3);p.r(36,46,10,14,s3);p.r(15,58,15,6,s);p.r(34,58,15,6,s2);
 p.p([[14,20],[50,20],[54,48],[10,48]],s);p.p([[32,20],[50,20],[54,48],[32,48]],s2);
 p.e(10,22,8,7,s2);p.e(54,22,8,7,s);p.r(2,26,10,22,s3);p.r(52,26,10,22,s3);p.e(7,51,6,5,s);p.e(57,51,6,5,s2);
 p.r(24,6,16,14,s2);p.r(24,6,16,3,s);p.e(32,13,3,2,cr);p.r(31,12,2,1,'#fff0d0');
 for(const [a,b,cc,dd] of [[22,24,28,34],[28,34,24,42],[40,26,44,36],[44,36,40,44],[32,28,32,40],[6,30,9,40],[56,30,58,42]])p.l(a,b,cc,dd,cr);
 p.p([[32,30],[36,35],[32,40],[28,35]],cr);p.d(32,35,'#ffe0c0');
 p.p([[38,4],[44,0],[42,8]],'#8a8a9a');p.p([[26,4],[20,0],[22,8]],'#8a8a9a');
 return outline(c,'#050208')}
function gargArt(){const c=mk(52,48),p=P(c),s='#6a6a78',s2='#8a8a9a',s3='#4a4a58';
 p.p([[2,10],[16,18],[14,30],[4,26]],s3);p.p([[50,10],[36,18],[38,30],[48,26]],s3);
 p.e(26,30,12,12,s);p.e(26,27,10,8,s2);p.r(17,38,6,9,s3);p.r(29,38,6,9,s3);
 p.e(26,14,8,7,s2);p.p([[19,9],[17,1],[23,7]],s3);p.p([[33,9],[35,1],[29,7]],s3);
 p.r(22,13,3,2,'#ffb020');p.r(28,13,3,2,'#ffb020');p.r(23,18,7,1,'#2a2a34');
 for(const [a,b] of [[20,26],[30,30],[25,34]])p.l(a,b,a+3,b+3,'#3a3a46');return outline(c,'#0a0718')}
function ratArt(){const c=mk(36,22),p=P(c),b='#4a3a3a',b2='#6a5454';
 p.l(1,14,9,12,'#c08a8a');p.e(16,14,10,6,b);p.e(16,12,8,3,b2);p.e(27,12,6,5,b);p.p([[31,10],[35,13],[31,15]],b);
 p.e(24,7,2,2,'#c08a8a');p.r(29,10,2,2,'#ff3a3a');p.r(10,19,2,3,b);p.r(20,19,2,3,b);p.d(34,13,'#fff');return outline(c,'#0a0718')}
function impArt(){const c=mk(40,44),p=P(c),b='#2a1418',b2='#4a2028';
 p.p([[4,14],[14,20],[12,30]],'#1a0a10');p.p([[36,14],[26,20],[28,30]],'#1a0a10');
 p.e(20,28,9,10,b);p.e(20,26,7,7,b2);p.r(13,36,4,8,b);p.r(23,36,4,8,b);
 p.e(20,14,7,6,b2);p.p([[14,10],[11,1],[17,8]],'#c8a070');p.p([[26,10],[29,1],[23,8]],'#c8a070');
 p.r(16,13,3,2,'#ffd040');p.r(22,13,3,2,'#ffd040');p.l(16,18,24,18,'#ff5030');
 for(let i=0;i<5;i++)p.d(12+i*4,4+(i%2)*2,'#ff7a30');return outline(c,'#050208')}
function hungerArt(awake){const c=mk(96,72),p=P(c),g='#5a5a66',g2='#7a7a88',g3='#3a3a46',eye=awake?'#ff3550':'#c8c8d8';
 p.e(30,56,22,12,g3);p.e(60,52,26,16,g);p.e(62,46,22,10,g2);p.p([[70,40],[96,20],[92,40],[80,52]],g);
 p.e(78,30,14,12,g2);p.p([[66,34],[94,26],[90,40],[70,42]],'#1a1020');
 for(let i=0;i<7;i++){p.p([[70+i*3,34],[72+i*3,40],[74+i*3,34]],'#f0ece0');p.p([[71+i*3,42],[73+i*3,36],[75+i*3,42]],'#f0ece0')}
 for(let i=0;i<9;i++){const a=10+i*8,b=40+(i%3)*6;p.e(a,b,4,3,'rgba(150,150,170,.5)')}
 for(let i=0;i<5;i++)p.p([[40+i*8,40],[43+i*8,30],[46+i*8,40]],g3);
 p.r(80,22,3,2,eye);p.r(86,24,2,2,eye);if(awake){p.l(46,50,60,44,'#ff3550');p.l(60,44,70,50,'#ff3550')}
 return outline(c,'#050208')}
function ecoArt(){const c=mk(34,40),p=P(c);
 p.e(17,18,11,13,'rgba(150,210,255,.55)');p.e(17,16,8,10,'#bfe8ff');p.e(17,14,5,6,'#eef8ff');p.p([[8,24],[17,39],[26,24]],'rgba(150,210,255,.5)');
 p.r(13,13,2,3,'#1a2a5a');p.r(19,13,2,3,'#1a2a5a');p.e(17,20,2,2,'#1a2a5a');for(const [a,b] of [[4,8],[29,10],[6,30],[28,28]])p.d(a,b,'#ffffff');return outline(c,'#0a1430')}
function iceWolfArt(){const c=wolfArt(false),x=c.getContext('2d');let im;try{im=x.getImageData(0,0,c.width,c.height)}catch(e){return c}const d=im.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=(d[i]+d[i+1]+d[i+2])/3;if(d[i]>200&&d[i+1]<120){d[i]=120;d[i+1]=230;d[i+2]=255;continue}if(l<80){d[i]=40+l*.6;d[i+1]=70+l;d[i+2]=120+l}}
 x.putImageData(im,0,0);const p=P(c);for(const [a,q] of [[16,12],[22,11],[28,12]])p.l(a,q,a+1,q-4,'#dff6ff');return c}
function guardianArt(){const c=golemArt(false),x=c.getContext('2d');let im;try{im=x.getImageData(0,0,c.width,c.height)}catch(e){return c}const d=im.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=(d[i]+d[i+1]+d[i+2])/3;if(d[i]>200&&d[i+1]<120){d[i]=150;d[i+1]=240;d[i+2]=255}else if(l<120){d[i]=60+l*.7;d[i+1]=90+l*.9;d[i+2]=140+l}}
 x.putImageData(im,0,0);return c}
function damaArt(cracked){const c=mk(60,78),p=P(c),w='#dff2ff',w2='#9fc8ff',w3='#6a8ac8',sk='#e8f4ff';
 p.p([[18,30],[42,30],[56,76],[4,76]],w2);p.p([[30,30],[42,30],[56,76],[30,76]],w3);for(let i=0;i<8;i++)p.p([[6+i*6,76],[9+i*6,66],[12+i*6,76]],w);
 p.r(20,24,20,10,w);p.r(14,26,6,22,w2);p.r(40,26,6,22,w2);p.e(10,50,4,3,sk);p.e(50,50,4,3,sk);p.p([[2,40],[10,50],[4,52]],w2);p.p([[58,40],[50,50],[56,52]],w2);
 p.r(16,4,28,8,'#f4fbff');p.r(14,8,6,30,'#f4fbff');p.r(40,8,6,26,'#f4fbff');p.e(30,16,9,10,sk);p.r(26,25,8,4,sk);
 for(let i=0;i<7;i++)p.p([[15+i*5,6],[17+i*5,-1],[19+i*5,6]],i%2?'#bfe8ff':'#ffffff');
 const eye=cracked?'#ff3550':'#05060c';p.r(25,15,3,3,eye);p.r(33,15,3,3,eye);p.l(26,22,34,22,'#5a6a9a');
 if(cracked){p.l(30,4,28,12,'#05060c');p.l(28,12,32,19,'#05060c');p.l(32,19,29,27,'#05060c');p.l(29,27,31,40,'#05060c');p.l(31,40,27,60,'#05060c');p.d(29,13,'#8a4dff');p.d(31,20,'#8a4dff')}
 return outline(c,'#071030')}
function buildSprites(){for(const k in LOOK){SPR[k]=[human(LOOK[k],0),human(LOOK[k],1)]}
 SPR.wolf=[wolfArt(false)];SPR.gargola=[gargArt()];SPR.rata=[ratArt()];SPR.diablillo=[impArt()];SPR.hambre=[hungerArt(false)];SPR.hambre2=[hungerArt(true)];SPR.alpha=[wolfArt(true)];SPR.slime=[slimeArt()];SPR.golem=[golemArt(false)];SPR.golem2=[golemArt(true)];SPR.eco=[ecoArt()];SPR.lobohielo=[iceWolfArt()];SPR.guardian=[guardianArt()];SPR.dama=[damaArt(false)];SPR.dama2=[damaArt(true)];SPR.vela=[velaArt()];SPR.centinela=[centinelaArt()];SPR.vitral=[vitralArt()];SPR.angel=[angelArt(false)];SPR.angel2=[angelArt(true)]}
function drawSpr(k,x,y,sc=1,flip=false,frame=0){if(k==='cam'&&S.f.solarOn)k=S.f.eclTotal?'camT':'camSol';else if(k==='cam'&&uni()&&S.f.lanza)k=S.f.lanza==='apolo'?'camA':S.f.lanza==='eclipse'?'camE':'camS';else if(uni()&&SPR[k+'U'])k+='U';const a=SPR[k];const c=a[frame%a.length];X.save();X.imageSmoothingEnabled=false;
 if(flip){X.translate(Math.round(x+c.width*sc),Math.round(y));X.scale(-sc,sc)}else{X.translate(Math.round(x),Math.round(y));X.scale(sc,sc)}X.drawImage(c,0,0);X.restore()}

// ================= bosque (exploración) =================
const MAP=[
'########################################',
'#####,,,,f,####,,,,,,,,,,,####,,,,,EE###',
'####,,..,,,,###,,f.....,,,,###,,,,,A.###',
'###,,..##,,,,#,,,..##...,,,,#,,,,,,..,##',
'##,,..####,s,,,,,..###..,,,,,,,,,,,..,,#',
'##,...####,,,,,,...####..,,r,,,,,,,..,,#',
'#,,..,,##,,,,,....#####..,,,,,,~~~~,..,#',
'#,..,,,,,,,f,,..,,,###,..,,,,,~~~~~..,,#',
'#,..,,,r,,,,,,..,,,,,,,..,w,,,~~~~~V.,,#',
'#,,..,,,,,####..,,,,,,..,,,,,,~~~~~,..,#',
'##,,..,,,######..,,s,..,,,,,,,,~~~,,..,#',
'###,,..,,,####,,..,,,..,,,####,,,,,..,,#',
'####,,..,,,,,,,,,..,...,,,######,,,..,,#',
'#S,,,,,..,,,,w,,,,.....,,#######,,..,,,#',
'#,,,,,,,..,,,,,,,,,..,,,,,#####,,..,,,##',
'##,,f,,,,..,,,r,,,,,..,,,,,,,,,,..,,,###',
'###,,,,,,,..,,,,,,,,,..,,,s,,,,..,,,####',
'####,,,,,,,..,,,,####..,,,,,,,..,,,#####',
'#####,,,,,,,..,,,######..,,,,,..,,,S####',
'######,,,,,,,..,,,####,,..,,,..,,,,,####',
'#######,,P,,,,......,,,,,.......,,,#####',
'########,,,,,,,,,,,,,,,,,,,,,,,,,#######',
'########################################'];
const MW=40,T=16;let MH=MAP.length;
// definición del mapa actual (bosque del prólogo o cripta del Acto 1)
const FOREST={id:'bosque',pre:'',theme:'forest',need:3,hud:'Sellos',vflag:'vanessa',foes:{w:'wolf',s:'slime',A:'alpha'},map:MAP,get:()=>S.seals,set:n=>{S.seals=n}};
let FD=FOREST;
let FM,FS,FL=null;
function tileAt(x,y){return(FM[y]||'')[x]||'#'}
const solid=ch=>'#~r'.includes(ch);
function buildForestLayer(){
  const c=mk(MW*T,MH*T),p=P(c),x=p.x;
  let sd=5;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  x.fillStyle='#132424';x.fillRect(0,0,c.width,c.height);
  const M=FD.map;if(FD.theme==='grieta')return buildGrietaLayer(c,p,r);if(FD.theme==='crypt')return buildCryptLayer(c,p,r);if(FD.theme==='ice')return buildIceLayer(c,p,r);if(FD.theme==='tower')return buildTowerLayer(c,p,r);
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const ch=M[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='.'||ch==='P'||ch==='S'||ch==='E'){p.r(X0,Y0,T,T,'#2a3a3a');for(let i=0;i<3;i++)p.r(X0+r()*12,Y0+r()*12,4,3,'#3c4e50')}
    else if(ch==='~'){p.r(X0,Y0,T,T,'#04040c');for(let i=0;i<3;i++)p.r(X0+r()*10,Y0+r()*14,6,1,'#22284a')}
    else{p.r(X0,Y0,T,T,'#1a3a30');for(let i=0;i<4;i++)p.r(X0+r()*14,Y0+r()*14,1,2,'#2c5a44')}
    if(ch==='f'){for(let i=0;i<4;i++){const a=X0+2+r()*11,b=Y0+2+r()*11;p.r(a,b,2,2,r()<.5?'#5ff0e0':'#c48cff');p.d(a,b,'#fff')}}
    if(ch==='r'){p.e(X0+8,Y0+9,7,6,'#3a3a48');p.e(X0+7,Y0+8,5,4,'#55556a');p.l(X0+5,Y0+6,X0+9,Y0+11,'#ff4a3a');p.l(X0+9,Y0+6,X0+6,Y0+11,'#ff4a3a')}
    if(ch==='E'){p.r(X0,Y0,T,T,'#2a3a3a');p.r(X0+1,Y0-8,3,24,'#6a6a7a');p.r(X0+12,Y0-8,3,24,'#6a6a7a');p.r(X0,Y0-10,16,4,'#8a8aa0')}
  }
  // árboles: tronco + copa
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(M[ty][tx]!=='#')continue;const X0=tx*T,Y0=ty*T;
    p.r(X0+6,Y0+8,4,8,'#3a2418');}
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(M[ty][tx]!=='#')continue;const X0=tx*T+8,Y0=ty*T+4;
    p.e(X0,Y0,10,9,'#0b2a22');p.e(X0-1,Y0-1,8,7,'#14402f');p.e(X0-3,Y0-3,4,3,'#1f5a40');}
  return c;
}
function buildCryptLayer(c,p,r){const M=FD.map,x=p.x;
  x.fillStyle='#0c0a12';x.fillRect(0,0,c.width,c.height);
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const ch=M[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='#'){p.r(X0,Y0,T,T,'#1c1826');p.r(X0,Y0+T-3,T,3,'#120f1a');for(let i=0;i<2;i++)p.r(X0+(i?0:8),Y0+i*7+2,7,1,'#2a2436');continue}
    if(ch==='~'){p.r(X0,Y0,T,T,'#070410');for(let i=0;i<3;i++)p.r(X0+r()*10,Y0+r()*14,6,1,'#3a0e1a');continue}
    p.r(X0,Y0,T,T,ch==='.'?'#2e2a3a':'#26222f');p.r(X0,Y0,T,1,'#1a1724');p.r(X0,Y0,1,T,'#1a1724');
    if(r()<.15)p.r(X0+r()*12,Y0+r()*12,3,2,'#3a1420');
    if(ch==='r'){p.r(X0+4,Y0-6,8,20,'#4a4458');p.r(X0+4,Y0-6,8,3,'#6a6478');p.r(X0+9,Y0-3,2,16,'#38344a');p.e(X0+8,Y0+14,6,2,'#14101c')}
    if(ch==='E'){p.r(X0,Y0-10,T,26,'#2a1a14');p.r(X0+2,Y0-8,12,22,'#4a2e1c');p.d(X0+7,Y0+4,'#c8d0e0');p.r(X0,Y0-12,16,3,'#6a6a7a')}}
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(M[ty][tx]==='#'&&(M[ty+1]||'')[tx]!=='#'&&r()<.12){p.r(tx*T+6,ty*T+4,3,6,'#6a4a20');p.r(tx*T+6,ty*T+1,3,3,'#ffb040')}}
  return c}
function buildIceLayer(c,p,r){const M=FD.map,x=p.x;
  x.fillStyle='#1a2a44';x.fillRect(0,0,c.width,c.height);
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const ch=M[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='#'){p.r(X0,Y0,T,T,'#3a5078');p.r(X0,Y0,T,4,'#dff2ff');p.r(X0,Y0+4,T,2,'#9fc8ff');p.r(X0+2,Y0+8,5,5,'#1a2a44');p.r(X0+9,Y0+8,5,5,'#1a2a44');p.d(X0+3,Y0+9,'#ffd76a');continue}
    if(ch==='~'){p.r(X0,Y0,T,T,'#8ac8f0');p.r(X0,Y0,T,1,'#dff6ff');for(let i=0;i<2;i++)p.l(X0+r()*10,Y0+r()*12,X0+r()*14,Y0+r()*14,'#eef8ff');continue}
    p.r(X0,Y0,T,T,ch==='.'?'#6a8ab0':'#c8dcf0');
    if(ch==='.'){p.r(X0,Y0,T,1,'#58789e');p.r(X0,Y0,1,T,'#58789e');p.r(X0+8,Y0+8,8,1,'#58789e')}
    else for(let i=0;i<3;i++)p.r(X0+r()*13,Y0+r()*13,2,2,'#eef6ff');
    if(ch==='r'){p.e(X0+8,Y0+14,5,2,'#58789e');p.r(X0+5,Y0+1,6,13,'#9fc8ff');p.e(X0+8,Y0+1,3,3,'#bfe8ff');p.r(X0+3,Y0+5,2,6,'#9fc8ff');p.r(X0+11,Y0+5,2,6,'#9fc8ff');p.r(X0+6,Y0+2,1,10,'#eef8ff')}
    if(ch==='E'){p.r(X0,Y0-10,T,26,'#3a5078');p.r(X0+2,Y0-8,12,22,'#8ac8f0');p.r(X0+5,Y0-6,6,16,'#dff6ff');p.r(X0,Y0-12,16,3,'#eef8ff')}}
  return c}
const FLC={};
function forestInit(){
  MH=FD.map.length;
  FM=FD.map.map(r=>r.padEnd(MW,'#').slice(0,MW).split(''));
  FS={x:0,y:0,dir:1,foes:[],seals:FD.get(),vDone:!!S.f[FD.vflag],t:0,moving:null,cool:0,busy:false,frame:0,flowT:0};
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const ch=FM[y][x];
    if(ch==='P'){FS.x=x;FS.y=y;FM[y][x]='.'}
    if(ch==='w'||ch==='s'||ch==='A'){FS.foes.push({k:FD.foes[ch],st:ch==='A',x,y,hx:x,hy:y});FM[y][x]=','}
    if(ch==='S'&&S.f[FD.pre+'seal'+x+'_'+y])FM[y][x]=',';
  }
  const fp=S.f[FD.pre+'fpos'];if(fp){FS.x=fp[0];FS.y=fp[1]}
  FS.foes=FS.foes.filter(f=>!S.f[FD.pre+'foe'+f.hx+'_'+f.hy]);
  MH=FD.map.length;FL=FLC[FD.id]||(FLC[FD.id]=buildForestLayer());
}
function drawForest(){
  const vw=320,vh=180;const camX=clamp(FS.x*T+8-vw/2,0,MW*T-vw),camY=clamp(FS.y*T+8-vh/2,0,MH*T-vh);
  X.imageSmoothingEnabled=false;X.clearRect(0,0,vw,vh);X.drawImage(FL,-Math.round(camX),-Math.round(camY));
  const t=FS.t;
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const ch=FM[y][x];
    if(ch==='S'){const px=x*T-camX,py=y*T-camY;X.fillStyle=`rgba(255,215,106,${.35+.25*Math.sin(t/6)})`;X.beginPath();X.arc(px+8,py+8,9,0,7);X.fill();X.fillStyle='#ffd76a';X.fillRect(px+5,py+4,6,8);X.fillStyle='#7a4a10';X.fillRect(px+7,py+6,2,4)}
    if(ch==='V'){const px=x*T-camX,py=y*T-camY;X.fillStyle=`rgba(255,60,80,${.25+.2*Math.sin(t/8)})`;X.fillRect(px,py,T,T)}}
  const ents=[...FS.foes.map(f=>({k:f.k,x:f.x,y:f.y,foe:1,st:f.st,dir:f.dir})),{k:'cam',x:FS.x,y:FS.y}].sort((a,b)=>a.y-b.y);
  for(const e of ents){const px=e.x*T-camX,py=e.y*T-camY;
    if(e.foe){const sk=SPR[e.k]?e.k:(FOES[e.k]&&SPR[FOES[e.k].spr]?FOES[e.k].spr:'wolf');const c=SPR[sk][0],sc=e.st?.7:e.k==='rata'?.6:.5;drawSpr(sk,px+8-c.width*sc/2,py+16-c.height*sc,sc,e.dir>0,0)}
    else drawSpr('cam',px-5,py-18,1,FS.dir<0,FS.moving?(FS.frame>>2)&1:0)}
  // oscuridad con luz alrededor de Cam
  const lx=FS.x*T+8-camX,ly=FS.y*T+4-camY;
  const g=X.createRadialGradient(lx,ly,18,lx,ly,95);g.addColorStop(0,'rgba(4,4,20,0)');g.addColorStop(1,FD.theme==='crypt'||FD.theme==='grieta'?'rgba(10,2,8,.9)':FD.theme==='ice'?'rgba(8,14,40,.78)':FD.theme==='tower'?'rgba(20,6,34,.8)':'rgba(4,4,20,.88)');X.fillStyle=g;X.fillRect(0,0,vw,vh);
  X.fillStyle='rgba(120,90,255,.06)';X.fillRect(0,0,vw,vh);
}
const DIRS={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
let held=null;
function padSetup(){
  for(const [id,k] of [['#pu','u'],['#pd','d'],['#pl','l'],['#pr','r']]){const b=$(id);
    b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();held=k;b.classList.add('on')};
    const up=e=>{if(held===k)held=null;b.classList.remove('on')};b.onpointerup=up;b.onpointerleave=up;b.onpointercancel=up}
  addEventListener('keydown',e=>{const m={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',w:'u',s:'d',a:'l',d:'r'}[e.key];if(m&&G.mode==='forest'){held=m;e.preventDefault()}});
  addEventListener('keyup',e=>{const m={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',w:'u',s:'d',a:'l',d:'r'}[e.key];if(m===held)held=null});
}
function bfs(sx,sy,goal){const q=[[sx,sy]],prev={},k=(x,y)=>x+','+y;prev[k(sx,sy)]=null;
  while(q.length){const [x,y]=q.shift();if(goal(x,y)){const path=[];let c=k(x,y);while(prev[c]){path.unshift(c);c=prev[c]}return path.map(s=>s.split(',').map(Number))}
    for(const [dx,dy] of Object.values(DIRS)){const nx=x+dx,ny=y+dy,kk=k(nx,ny);if(kk in prev||solid(tileAt(nx,ny)))continue;if(tileAt(nx,ny)==='E'&&FS.seals<FD.need&&!goal(nx,ny))continue;prev[kk]=k(x,y);q.push([nx,ny])}}return null}
function autoDir(){
  const want=(x,y)=>{const ch=tileAt(x,y);if(ch==='S')return true;if(ch==='V'&&!FS.vDone)return true;if(ch==='E'&&FS.seals>=FD.need)return true;return false};
  const path=bfs(FS.x,FS.y,want);if(!path||!path.length)return null;const [nx,ny]=path[0];
  return Object.keys(DIRS).find(d=>DIRS[d][0]===nx-FS.x&&DIRS[d][1]===ny-FS.y);
}
function fhud(){$('#fh').textContent=`${FD.hud}${FD.need?' '+FS.seals+'/'+FD.need:''} · Nv ${S.lv} · PV ${S.hp}/${stats().hp}`}
async function forest(events,def){
  FD=def||FOREST;G.mode='forest';hideText();forestInit();cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;bgEl.style.backgroundImage='none';fhud();
  let last=performance.now(),acc=0,foeAcc=0;
  return new Promise(resolve=>{
    let ended=false;
    const tick=async now=>{
      if(ended)return;const dt=Math.min(100,(G.fast?60:now-last));last=now;FS.t++;
      if(!FS.busy){
        acc+=dt;foeAcc+=dt;
        const dir=G.auto?autoDir():held;
        if(dir&&acc>=140){acc=0;const [dx,dy]=DIRS[dir];if(dx)FS.dir=dx;const nx=FS.x+dx,ny=FS.y+dy,ch=tileAt(nx,ny);
          if(!solid(ch)){
            if(ch==='E'&&FS.seals<FD.need){toast(FD.lock?FD.lock(FS.seals):FD.theme==='crypt'?`La puerta no cede. Te faltan pistas: ${FS.seals} de ${FD.need}`:FD.theme==='ice'?`El hielo no deja pasar. Te faltan recuerdos: ${FS.seals} de ${FD.need}`:`El arco no se abre: tienes ${FS.seals} de 3 sellos`);}
            else{FS.x=nx;FS.y=ny;FS.frame++;FS.moving=true;if(FS.frame%2)sfx('step');
              if(ch==='S'){FM[ny][nx]=',';FS.seals++;FD.set(FS.seals);S.f[FD.pre+'seal'+nx+'_'+ny]=1;save();
                if(events.pick){FS.busy=true;held=null;await events.pick(FS.seals);hideText();fhud();FS.busy=false}else{sfx('seal');toast(`Sello de runa ${FS.seals}/3`)}}
              if(ch==='E'){ended=true;cleanup();resolve();return}
              if(ch==='V'&&!FS.vDone){FS.busy=true;held=null;FS.vDone=true;S.f[FD.vflag]=S.f[FD.vflag]||1;FM[ny][nx]=',';await (events.v||events.vanessa)();hideText();FS.seals=FD.get();fhud();FS.busy=false}
            }}
        }else if(!dir)FS.moving=false;
        if(foeAcc>=420&&!FS.busy){foeAcc=0;
          for(const f of FS.foes){if(f.st)continue;const d=Math.abs(f.x-FS.x)+Math.abs(f.y-FS.y);let mv;
            if(d<6&&Math.random()<.7){const opts=Object.values(DIRS).filter(([dx,dy])=>Math.abs(f.x+dx-FS.x)+Math.abs(f.y+dy-FS.y)<d);mv=opts[Math.random()*opts.length|0]}
            else mv=Object.values(DIRS)[Math.random()*4|0];
            if(mv&&!solid(tileAt(f.x+mv[0],f.y+mv[1]))&&!'SEV'.includes(tileAt(f.x+mv[0],f.y+mv[1]))&&Math.abs(f.x+mv[0]-f.hx)+Math.abs(f.y+mv[1]-f.hy)<7){f.x+=mv[0];f.y+=mv[1];f.dir=mv[0]||f.dir}}}
        const hit=FS.foes.find(f=>Math.abs(f.x-FS.x)+Math.abs(f.y-FS.y)<=(f.st?1:0));
        if(hit){FS.busy=true;held=null;S.f[FD.pre+'fpos']=[FS.x,FS.y];
          const won=await events.fight(hit.k);
          if(won){FS.foes=FS.foes.filter(f=>f!==hit);S.f[FD.pre+'foe'+hit.hx+'_'+hit.hy]=1;save()}else{FS.x=hit.hx;FS.y=hit.hy+0;const p=bfs(hit.hx,hit.hy,(x,y)=>Math.abs(x-hit.hx)+Math.abs(y-hit.hy)>=3);if(p&&p.length){[FS.x,FS.y]=p[p.length-1]}hit.x=hit.hx;hit.y=hit.hy}
          hideText();G.mode='forest';cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;bgEl.style.backgroundImage='none';bgEl.className='';fhud();FS.busy=false}
      }
      if(!ended){drawForest();(G.fast?setTimeout:requestAnimationFrame)(()=>tick(performance.now()),0)}
    };
    const cleanup=()=>{cv.hidden=true;$('#pad').hidden=true;$('#fh').hidden=true;held=null;delete S.f[FD.pre+'fpos']};
    tick(performance.now());
  });
}


// ================= sigilo (Acto 4): cruzar sin que te vean =================
// '#' muro · '.' piso · 'h' escondite (tapiz o estante: ahí no te ven) · 'P' inicio · 'G' lo que hay que buscar · 'E' salida
const SNEAK4={id:'armeria',hud:'Armería de la Torre de Honor',map:[
'##############################',
'#P....#.........h#..........E#',
'#.....#..........#...........#',
'#..h..#....##....#....hh.....#',
'#.....h....##........#######.#',
'#...........................h#',
'####.#######..#####.####.....#',
'#....#.....#..#...#.#..#.....#',
'#.h..#.....h..#.G.#.#h.#..h..#',
'#....#........#...#....#.....#',
'#....###.######.#.#######....#',
'#..........h.......h.........#',
'##############################'],
guards:[{path:[[1,5],[27,5]],v:4},{path:[[28,11],[1,11]],v:4},{path:[[19,2],[27,2]],v:3},{path:[[26,7],[26,10]],v:3}]};
async function sneak(def,ev={}){
  const M=def.map.map(r=>r.split(''));const W=M[0].length,H=M.length;
  const st={x:1,y:1,got:false,caught:0,vis:1,help:0,t:0,dir:1,frame:0,cp:null};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(M[y][x]==='P'){st.x=x;st.y=y;M[y][x]='.'}}
  st.cp=[st.x,st.y];
  const gs=def.guards.map(g=>({x:g.path[0][0],y:g.path[0][1],path:g.path,i:1,dir:[1,0],wait:0,v:g.v}));
  const solidS=(x,y)=>{const c=(M[y]||[])[x];return !c||c==='#'};
  const sees=(g)=>{const out=[];const r=Math.max(0,g.v-st.help);const [dx,dy]=g.dir;
    for(const off of [0,-1,1]){const ox=dy?off:0,oy=dx?off:0;let x=g.x,y=g.y;
      if(off){x+=ox;y+=oy;if(solidS(x,y))continue}
      for(let d=1;d<=r-(off?1:0);d++){x+=dx;y+=dy;if(solidS(x,y))break;out.push(x+','+y)}}
    out.push(g.x+','+g.y);return out};
  const mirrors=(def.mirrors||[]).map(m=>Object.assign({on:true},m));
  const watched=()=>{const w=new Set();for(const g of gs)for(const k of sees(g))w.add(k);
    for(const m of mirrors){if(!m.on)continue;let x=m.x,y=m.y;for(let d=1;d<=m.v;d++){x+=m.dir[0];y+=m.dir[1];if(solidS(x,y))break;w.add(x+','+y)}}return w};
  G.mode='forest';hideText();cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;bgEl.style.backgroundImage='none';
  const hud=()=>{$('#fh').textContent=`${def.hud} · ${st.got?'Ahora, a la salida':def.goalHud||'Busca la vitrina'}${mirrors.length?' · Espejos girados: '+mirrors.filter(m=>!m.on).length+'/'+mirrors.length:''} · Te vieron: ${st.caught}`};hud();
  music('sigilo');
  const draw=()=>{const vw=320,vh=180,camX=clamp(st.x*T+8-vw/2,0,W*T-vw),camY=clamp(st.y*T+8-vh/2,0,Math.max(0,H*T-vh));
    X.imageSmoothingEnabled=false;X.fillStyle='#07050c';X.fillRect(0,0,vw,vh);
    const w=watched();
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=M[y][x],px=x*T-camX,py=y*T-camY;if(px<-T||py<-T||px>vw||py>vh)continue;
      if(c==='#'){X.fillStyle='#1a1428';X.fillRect(px,py,T,T);X.fillStyle='#2e2442';X.fillRect(px,py,T,3)}
      else{X.fillStyle=(x+y)%2?'#2c2638':'#28223a';X.fillRect(px,py,T,T);
        if(w.has(x+','+y)){X.fillStyle='rgba(255,214,110,.22)';X.fillRect(px,py,T,T)}
        if(c==='h'){X.fillStyle='#6a1a2a';X.fillRect(px+1,py-6,14,20);X.fillStyle='#b8902a';X.fillRect(px+1,py-6,14,2)}
        if(c==='G'&&!st.got){X.fillStyle=`rgba(176,106,255,${.35+.25*Math.sin(st.t/6)})`;X.beginPath();X.arc(px+8,py+8,10,0,7);X.fill();X.fillStyle='#3a2a1a';X.fillRect(px+2,py+5,12,7);X.fillStyle='#b06aff';X.fillRect(px+4,py+7,8,2)}
        if(c==='L'){const m=mirrors.find(q=>q.lx===x&&q.ly===y);X.fillStyle=m&&!m.on?'#5a4a6a':'#c8a040';X.fillRect(px+5,py+3,6,10);X.fillStyle='#fff';X.fillRect(px+7,py+(m&&!m.on?10:4),2,2)}
        if(c==='E'){X.fillStyle=st.got?`rgba(120,255,160,${.35+.2*Math.sin(st.t/6)})`:'#3a3048';X.fillRect(px+2,py,12,T)}}}
    const ents=[...gs.map(g=>({k:'vigilante',x:g.x,y:g.y,f:g.dir[0]<0})),{k:'cam',x:st.x,y:st.y,f:st.dir<0,me:1}].sort((a,b)=>a.y-b.y);
    for(const e of ents){const px=e.x*T-camX,py=e.y*T-camY;if(e.me&&M[st.y][st.x]==='h')X.globalAlpha=.45;drawSpr(e.k,px-5,py-18,1,e.f,e.me?(st.frame>>2)&1:(st.t>>4)&1);X.globalAlpha=1}
    for(const g of gs){const px=g.x*T-camX+8,py=g.y*T-camY-20;X.fillStyle='#ffd76a';X.fillRect(px+g.dir[0]*6-1,py+4+g.dir[1]*3,3,3)}
    for(const m of mirrors){const px=m.x*T-camX,py=m.y*T-camY;X.fillStyle=m.on?'#dfe8f4':'#4a4a5a';X.fillRect(px+2,py-4,12,18);X.fillStyle=m.on?`rgba(255,240,160,${.5+.3*Math.sin(st.t/5)})`:'#2a2a36';X.fillRect(px+4,py-2,8,14);X.fillStyle='#b8902a';X.fillRect(px+2,py-4,12,2)}};
  const stepGuards=()=>{for(const g of gs){if(g.wait>0){g.wait--;continue}const [tx,ty]=g.path[g.i];const dx=Math.sign(tx-g.x),dy=Math.sign(ty-g.y);
    if(!dx&&!dy){g.i=(g.i+1)%g.path.length;g.wait=2;const [nx,ny]=g.path[g.i];g.dir=[Math.sign(nx-g.x),Math.sign(ny-g.y)];if(!g.dir[0]&&!g.dir[1])g.dir=[1,0];continue}
    g.dir=[dx,dy&&!dx?dy:0];if(dx){g.x+=dx}else g.y+=dy}};
  const autoDirS=()=>{const w=watched();const nm=mirrors.find(m=>m.on);let goal=st.got?'E':'G';
    if(nm){const tryG=bfsTo(goal,w);if(tryG!==undefined)return tryG;const lv=bfsTo('L',w,nm);return lv===undefined?null:lv}
    return bfsTo(goal,w)};
  const bfsTo=(goal,w,only)=>{const bad=(x,y)=>solidS(x,y)||(w.has(x+','+y)&&M[y][x]!=='h')||gs.some(g=>Math.abs(g.x-x)+Math.abs(g.y-y)<=1);
    const q=[[st.x,st.y]],prev={};prev[st.x+','+st.y]=null;
    while(q.length){const [x,y]=q.shift();if(M[y][x]===goal&&(!only||(only.lx===x&&only.ly===y))){let c=x+','+y,path=[];while(prev[c]){path.unshift(c);c=prev[c]}if(!path.length)return null;const [nx,ny]=path[0].split(',').map(Number);return Object.keys(DIRS).find(d=>DIRS[d][0]===nx-st.x&&DIRS[d][1]===ny-st.y)}
      for(const [dx,dy] of Object.values(DIRS)){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(k in prev||bad(nx,ny))continue;prev[k]=x+','+y;q.push([nx,ny])}}
    return undefined};
  return new Promise(resolve=>{
    let last=performance.now(),acc=0,gacc=0,busy=false,ended=false;
    const caught=async()=>{busy=true;held=null;st.caught++;sfx('bad');shake();hud();
      await N(ev.caughtLine?ev.caughtLine(st.caught):'—¡Eh! ¿Quién anda ahí? Cam se esconde a tiempo, pero tiene que volver atrás.');
      if(ev.selfHelp){for(const [n,h,f] of ev.selfHelp)if(st.caught===n&&st.help<h){st.help=h;await f()}}
      else{if(st.caught===3&&!st.help){st.help=1;await say('felix','(susurrando) Toma. Bomba de humo de la feria. Ven menos. Úsala bien.');toast('Los vigilantes ven menos',2400)}
      if(st.caught===5&&st.help<9){st.help=9;await say('mary','(susurrando) Déjame a mí. Les congelo los faroles.');toast('Los faroles se apagan: ya no te ven',2600)}}
      st.x=st.cp[0];st.y=st.cp[1];for(const g of gs){g.wait=3}hideText();G.mode='forest';cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;busy=false};
    const tick=async now=>{if(ended)return;const dt=Math.min(100,G.fast?60:now-last);last=now;st.t++;
      if(!busy){acc+=dt;gacc+=dt;
        const dir=G.auto?autoDirS():held;
        if(dir&&acc>=150){acc=0;const [dx,dy]=DIRS[dir];if(dx)st.dir=dx;const nx=st.x+dx,ny=st.y+dy;
          if(!solidS(nx,ny)){const c=M[ny][nx];
            if(c==='E'&&!st.got){toast(def.firstTxt||'Primero, la vitrina del fondo.',1400)}
            else{st.x=nx;st.y=ny;st.frame++;if(st.frame%2)sfx('step');
              if(c==='L'){const m=mirrors.find(q=>q.lx===nx&&q.ly===ny);if(m&&m.on){m.on=false;sfx('seal');toast(m.txt||'Cam gira el espejo: ese reflejo ya no ve nada',2000);hud()}}
              if(c==='G'&&!st.got){busy=true;held=null;st.got=true;st.cp=[nx,ny];M[ny][nx]='.';sfx('seal');if(ev.goal)await ev.goal();hideText();G.mode='forest';cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;hud();busy=false}
              if(c==='E'&&st.got){ended=true;cv.hidden=true;$('#pad').hidden=true;$('#fh').hidden=true;held=null;resolve(st.caught);return}}}}
        if(gacc>=(G.fast?300:460)){gacc=0;stepGuards()}
        if(!busy&&M[st.y][st.x]!=='h'&&watched().has(st.x+','+st.y))await caught();
        if(G.auto&&st.t>6000&&!ended){ended=true;cv.hidden=true;$('#pad').hidden=true;$('#fh').hidden=true;resolve(st.caught);return}}
      if(!ended){draw();(G.fast?setTimeout:requestAnimationFrame)(()=>tick(performance.now()),0)}};
    tick(performance.now())});
}

// ================= plataformas 2D (Acto 3) =================
// Mapa: '#' piedra · '=' repisa (se cruza por debajo) · '^' pinchos · 'P' inicio · '1' '2' '3' puntos de recuerdo
// 'V' algo que mirar (opcional) · 'E' salida · 'w' sombra que camina (se puede pisar) · 's' vela (no se pisa)
// 'A' guardián (no se pisa) · 'M' plataforma que se mueve. Caer o tocar pinchos te devuelve al último punto.
const PK=new Set();let PLD=null,PLS=null,PLL=null;
function platControls(on){let el=$('#plc');
  if(!el){el=document.createElement('div');el.id='plc';el.hidden=true;
    el.style.cssText='position:absolute;inset:auto 0 0 0;height:150px;pointer-events:none;z-index:4';
    const mk=(k,txt,css)=>{const b=document.createElement('button');b.textContent=txt;b.dataset.k=k;
      b.style.cssText='position:absolute;bottom:22px;width:96px;height:96px;border-radius:22px;border:3px solid #000;background:#ffffff26;box-shadow:0 0 0 2px #ffffff33 inset;font:900 34px Nunito,sans-serif;color:#fff;pointer-events:auto;touch-action:none;'+css;
      const dn=e=>{e.preventDefault();e.stopPropagation();PK.add(k);b.style.background='#ffffff66'};
      const up=e=>{e.preventDefault();PK.delete(k);b.style.background='#ffffff26'};
      b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
      b.addEventListener('contextmenu',e=>e.preventDefault());return b};
    el.append(mk('l','◀','left:22px'),mk('r','▶','left:132px'),mk('j','⤒','right:26px;width:120px;height:120px;border-radius:60px;font-size:40px'));
    stage.append(el);
    const km={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowUp:'j',w:'j',W:'j',' ':'j'};
    addEventListener('keydown',e=>{if(G.mode!=='plat'||(PLS&&PLS.busy))return;const k=km[e.key];if(k){PK.add(k);e.preventDefault();e.stopImmediatePropagation()}},true);
    addEventListener('keyup',e=>{const k=km[e.key];if(k)PK.delete(k)},true)}
  el.hidden=!on;if(!on){PK.clear();el.querySelectorAll('button').forEach(b=>b.style.background='#ffffff26')}}
const PT={g:.32,jump:-5.5,run:2,maxFall:6.5,w:12,h:30};
function plTile(x,y){if(x<0||x>=PLD.W)return '#';if(y<0)return '.';if(y>=PLD.H)return '.';return PLD.g[y][x]}
function plSolidAt(px,py){const t=plTile(Math.floor(px/T),Math.floor(py/T));return t==='#'}
function plBuildLayer(){const c=document.createElement('canvas');c.width=PLD.W*T;c.height=PLD.H*T;const x=c.getContext('2d');
  const tw=PLD.theme==='tower';
  const C=tw?{st:'#3a2e5c',st2:'#2a2046',hi:'#8a6cff',top:'#b79cff',ol:'#0d0718',led:'#6a4a2a',led2:'#9a6a3a'}:{st:'#4a4262',st2:'#352f4a',hi:'#7a6e9a',top:'#4fbf5a',ol:'#0d0718',led:'#5a4630',led2:'#8a6a40'};
  for(let ty=0;ty<PLD.H;ty++)for(let tx=0;tx<PLD.W;tx++){const ch=PLD.g[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='#'){const up=plTile(tx,ty-1)!=='#';x.fillStyle=C.ol;x.fillRect(X0,Y0,T,T);x.fillStyle=(tx+ty)%2?C.st:C.st2;x.fillRect(X0+1,Y0+1,T-2,T-2);
      x.fillStyle=C.hi;x.fillRect(X0+2,Y0+2,5,1);x.fillRect(X0+9,Y0+9,4,1);
      if(up){x.fillStyle=C.ol;x.fillRect(X0,Y0,T,4);x.fillStyle=C.top;x.fillRect(X0,Y0+1,T,3);if(!tw){x.fillStyle='#8af08a';x.fillRect(X0+2+(tx%3)*4,Y0,2,2)}}}
    if(ch==='='){x.fillStyle=C.ol;x.fillRect(X0,Y0,T,7);x.fillStyle=C.led;x.fillRect(X0,Y0+1,T,5);x.fillStyle=C.led2;x.fillRect(X0,Y0+1,T,2);x.fillStyle=C.ol;x.fillRect(X0+7,Y0+1,1,5)}
    if(ch==='^'){for(let i=0;i<2;i++){const bx=X0+i*8;x.fillStyle=C.ol;x.beginPath();x.moveTo(bx,Y0+T);x.lineTo(bx+4,Y0+5);x.lineTo(bx+8,Y0+T);x.fill();
      x.fillStyle=tw?'#c88cff':'#9adfff';x.beginPath();x.moveTo(bx+1.5,Y0+T-1);x.lineTo(bx+4,Y0+7);x.lineTo(bx+6.5,Y0+T-1);x.fill()}}}
  return c}
function plInit(def){
  PLD={...def,g:def.map.map(r=>r.split('')),H:def.map.length,W:def.map[0].length};
  const pre=def.pre;PLS={x:0,y:0,vx:0,vy:0,on:false,coy:0,buf:0,dir:1,inv:0,t:0,cp:null,foes:[],movers:[],busy:false,exp:0,deaths:0,stuck:0,lastX:0,jHeld:false};
  const cps=[];
  for(let y=0;y<PLD.H;y++)for(let x=0;x<PLD.W;x++){const ch=PLD.g[y][x];
    if(ch==='P'){PLS.sx=x*T+2;PLS.sy=(y+1)*T-PT.h;PLD.g[y][x]='.'}
    if('wsA'.includes(ch)){const id=x+'_'+y;PLD.g[y][x]='.';if(!S.f[pre+'foe'+id])PLS.foes.push({id,k:def.foes[ch],t:ch,x:x*T,y:(y+1)*T-14,vx:ch==='w'?.5:ch==='s'?.28:0,w:16,h:14})}
    if(ch==='M'){PLD.g[y][x]='.';const r=def.mr||40;PLS.movers.push({x0:x*T+r,x:x*T,y:y*T,w:3*T,r,ph:-Math.PI/2,dx:0})}
    if('123'.includes(ch))cps.push({n:+ch,x:x*T,y:(y+1)*T-PT.h});
  }
  PLD.cps=cps.sort((a,b)=>a.x-b.x);
  const cp=S.f[pre+'cp'];const k=cp?PLD.cps.find(c=>c.n===cp):null;
  PLS.cp=k?{x:k.x,y:k.y}:{x:PLS.sx,y:PLS.sy};PLS.x=PLS.cp.x;PLS.y=PLS.cp.y;
  PLL=typeof document!=="undefined"?plBuildLayer():null;G.pl=()=>PLS;
}
function plHud(){const n=PLD.cps.filter(c=>S.f[PLD.pre+'b'+c.n]).length;$('#fh').textContent=`${PLD.hud} ${n}/${PLD.cps.length} · Nv ${S.lv} · PV ${S.hp}/${stats().hp}`}
function plOverlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function plStep(input){
  const P=PLS;P.t++;
  // plataformas móviles
  for(const m of P.movers){const nx=m.x0+Math.sin(P.t/70+m.ph)*m.r;m.dx=nx-m.x;m.x=nx}
  // horizontal
  const want=(input.r?1:0)-(input.l?1:0);
  P.vx=want*PT.run;if(want)P.dir=want;
  // salto con margen (coyote) y salto guardado
  if(input.j&&!P.jHeld)P.buf=7;P.jHeld=input.j;
  if(P.buf>0)P.buf--;if(P.coy>0)P.coy--;
  if(P.buf>0&&(P.on||P.coy>0)){P.vy=PT.jump;P.on=false;P.coy=0;P.buf=0;sfx('step')}
  if(!input.j&&P.vy<-2)P.vy=-2;            // soltar antes = salto más bajo
  P.vy=Math.min(PT.maxFall,P.vy+PT.g);
  // mover en x
  let nx=P.x+P.vx+(P.ride?P.ride.dx:0);
  const hitX=xx=>plSolidAt(xx,P.y+2)||plSolidAt(xx,P.y+PT.h/2)||plSolidAt(xx,P.y+PT.h-2);
  if(nx>P.x){if(hitX(nx+PT.w-.01))nx=Math.floor((nx+PT.w)/T)*T-PT.w}else if(nx<P.x){if(hitX(nx))nx=Math.floor(nx/T+1)*T}
  P.x=nx;
  // mover en y
  const oy=P.y;let ny=P.y+P.vy;P.on=false;P.ride=null;
  const feet=[P.x+1,P.x+PT.w-1];
  if(P.vy>=0){
    for(const fx of feet){const ty=Math.floor((ny+PT.h)/T),t=plTile(Math.floor(fx/T),ty);
      if(t==='#'||(t==='='&&oy+PT.h<=ty*T+.01)){ny=ty*T-PT.h;P.vy=0;P.on=true}}
    for(const m of P.movers){if(P.x+PT.w>m.x+1&&P.x<m.x+m.w-1&&oy+PT.h<=m.y+.5&&ny+PT.h>=m.y){ny=m.y-PT.h;P.vy=0;P.on=true;P.ride=m}}
  }else{
    for(const fx of feet){const ty=Math.floor(ny/T);if(plTile(Math.floor(fx/T),ty)==='#'){ny=(ty+1)*T;P.vy=0}}
  }
  P.y=ny;if(P.on)P.coy=6;
  // enemigos
  for(const f of P.foes){if(!f.vx)continue;let fx=f.x+f.vx;const ahead=f.vx>0?fx+f.w:fx;const tx=Math.floor(ahead/T),ty=Math.floor((f.y+f.h)/T);
    const ground=plTile(tx,ty);const wall=plTile(tx,ty-1);
    if(wall==='#'||!(ground==='#'||ground==='=')||plTile(tx,ty-1)==='^')f.vx=-f.vx;else f.x=fx}
  if(P.inv>0)P.inv--;
}
function plHazard(){const P=PLS;
  if(P.y>PLD.H*T+20)return true;
  for(const [dx,dy] of [[2,PT.h-3],[PT.w-2,PT.h-3],[PT.w/2,PT.h-6]]){const tx=Math.floor((P.x+dx)/T),ty=Math.floor((P.y+dy)/T);if(plTile(tx,ty)==='^'&&(P.y+dy)%T>6)return true}
  return false}
function plDraw(){const P=PLS,vw=320,vh=180;
  const camX=clamp(Math.round(P.x+PT.w/2-vw/2+P.dir*24),0,PLD.W*T-vw),camY=clamp(Math.round(P.y+PT.h/2-vh/2-10),0,PLD.H*T-vh);
  PLS.camX=camX;X.imageSmoothingEnabled=false;X.clearRect(0,0,vw,vh);
  X.fillStyle=PLD.theme==='tower'?'rgba(18,8,34,.35)':'rgba(6,6,22,.25)';X.fillRect(0,0,vw,vh);
  X.drawImage(PLL,-camX,-camY);
  const t=P.t;
  // puntos de recuerdo, cosa que mirar y salida
  for(const c of PLD.cps){const done=S.f[PLD.pre+'b'+c.n],px=c.x-camX,py=c.y-camY;
    X.fillStyle=done?'rgba(255,215,106,.35)':`rgba(190,140,255,${.35+.25*Math.sin(t/9)})`;X.beginPath();X.arc(px+6,py+12,11+2*Math.sin(t/12),0,7);X.fill();
    X.fillStyle=done?'#ffd76a':'#d8c0ff';X.fillRect(px+3,py+6,6,10);X.fillStyle='#120a22';X.fillRect(px+5,py+8,2,6);
    if(PLD.theme==='tower'){X.strokeStyle='#120a22';X.beginPath();X.arc(px+6,py+3,5,0,7);X.stroke();X.fillStyle=done?'#ffd76a':'#fff';X.fillRect(px+5,py,1,4)}}
  for(let y=0;y<PLD.H;y++)for(let x=0;x<PLD.W;x++){const ch=PLD.g[y][x];if(ch!=='V'&&ch!=='E')continue;const px=x*T-camX,py=y*T-camY;if(px<-20||px>vw+20)continue;
    if(ch==='V'&&!S.f[PLD.vflag]){X.fillStyle=`rgba(255,90,120,${.3+.2*Math.sin(t/7)})`;X.beginPath();X.arc(px+8,py+8,9,0,7);X.fill();X.fillStyle='#fff';X.fillRect(px+7,py+3,2,7);X.fillRect(px+7,py+12,2,2)}
    if(ch==='E'&&plTile(x,y-1)!=='E'){X.fillStyle='#120a22';X.fillRect(px-2,py-2,20,34);X.fillStyle=`rgba(255,${200+40*Math.sin(t/10)|0},120,.95)`;X.fillRect(px+1,py+1,14,31);X.fillStyle='#fff8';X.fillRect(px+4,py+4,3,24)}}
  for(const m of P.movers){const px=Math.round(m.x-camX),py=m.y-camY;X.fillStyle='#0d0718';X.fillRect(px,py,m.w,8);X.fillStyle=PLD.theme==='tower'?'#8a6cff':'#9a6a3a';X.fillRect(px+1,py+1,m.w-2,4);X.fillStyle=`rgba(200,160,255,${.4+.3*Math.sin(t/6)})`;X.fillRect(px+2,py+6,m.w-4,2)}
  for(const f of P.foes){const sk=SPR[f.k]?f.k:(FOES[f.k]&&SPR[FOES[f.k].spr]?FOES[f.k].spr:'wolf');const c=SPR[sk][0],sc=f.t==='A'?.6:.42;
    drawSpr(sk,f.x+f.w/2-c.width*sc/2-camX,f.y+f.h-c.height*sc-camY,sc,f.vx>0,0)}
  if(!(P.inv>0&&(P.inv>>2)&1)){const fr=(!P.on)?1:(P.vx?(P.t>>3)&1:0);drawSpr('cam',Math.round(P.x+PT.w/2-13-camX),Math.round(P.y+PT.h-34-camY),1,P.dir<0,fr)}
}
function plAuto(){const P=PLS;const inp={r:true,l:false,j:false};
  const fx=P.x+PT.w+2,fy=P.y+PT.h;
  const tAhead=plTile(Math.floor((fx+6)/T),Math.floor((fy-4)/T));
  const gAhead=[8,16].every(d=>{const t=plTile(Math.floor((P.x+PT.w+d)/T),Math.floor((fy+2)/T));return t!=='#'&&t!=='='});
  const spike=[4,10].some(d=>plTile(Math.floor((P.x+PT.w+d)/T),Math.floor((fy-2)/T))==='^');
  const foe=P.foes.some(f=>f.t==='w'&&f.x-P.x>0&&f.x-P.x<34&&Math.abs(f.y+f.h-fy)<10);
  if(P.ride){const m=P.ride;const docked=m.x>=m.x0+m.r-2;inp.r=docked||P.x+PT.w<m.x+m.w-3;return inp}
  const mover=P.movers.find(m=>m.x0+m.r+m.w>P.x+PT.w&&m.x0-m.r<P.x+PT.w+20);
  if(gAhead&&mover&&P.on){if(mover.x<=mover.x0-mover.r+4&&mover.x<=P.x+PT.w+12)return inp;inp.r=false;return inp}
  if(P.on&&(tAhead==='#'||gAhead||spike||foe))inp.j=true;
  if(!P.on&&P.vy<0)inp.j=true;
  return inp}
async function platformer(events,def){
  hideText();plInit(def);G.mode='plat';
  cv.hidden=false;$('#pad').hidden=true;$('#fh').hidden=false;platControls(true);
  const setBg=()=>{bgEl.style.backgroundImage=`url(assets/${def.bg}.jpg)`;bgEl.className=def.cls||'night'};setBg();plHud();
  const pre=def.pre;
  return new Promise(resolve=>{
    let ended=false,last=performance.now(),acc=0;
    const back=()=>{hideText();G.mode='plat';cv.hidden=false;$('#fh').hidden=false;platControls(true);setBg();plHud();last=performance.now();acc=0};
    const respawn=async why=>{(G.deathLog=G.deathLog||[]).push(def.id+' '+Math.round(PLS.x)+','+Math.round(PLS.y)+' '+why.slice(0,8));PLS.busy=true;platControls(false);sfx('bad');shake();flash();
      const st=stats();S.hp=Math.max(1,S.hp-Math.ceil(st.hp*.08));PLS.deaths++;
      if(G.auto&&PLS.deaths%4===0){PLS.warps=(PLS.warps||0)+1;const nx=PLD.cps.find(c=>c.x>PLS.cp.x);if(nx)PLS.cp={x:nx.x,y:nx.y}}
      toast(why,1600);await wait(450);PLS.x=PLS.cp.x;PLS.y=PLS.cp.y;PLS.vx=PLS.vy=0;PLS.inv=70;save();back();PLS.busy=false};
    const tick=async now=>{
      if(ended)return;
      if(!PLS.busy&&!G.menuOpen){
        const steps=G.fast?4:Math.min(6,Math.floor((acc+=(now-last))/16.67));if(!G.fast)acc-=steps*16.67;last=now;
        for(let i=0;i<steps&&!PLS.busy&&!ended;i++){
          const inp=G.auto?plAuto():{l:PK.has('l'),r:PK.has('r'),j:PK.has('j')};
          plStep(inp);
          if(plHazard()){await respawn(PLS.y>PLD.H*T?'Cam cae. Vuelve al último recuerdo.':'¡Pinchos! Vuelve al último recuerdo.');break}
          // puntos de recuerdo
          for(const c of PLD.cps){if((Math.abs(PLS.x-c.x)<14&&Math.abs(PLS.y-c.y)<20)||(!S.f[pre+'b'+c.n]&&PLS.x>c.x+14)){
            if(!PLS.cp||PLS.cp.x!==c.x){PLS.cp={x:c.x,y:c.y};S.f[pre+'cp']=c.n;save()}
            if(!S.f[pre+'b'+c.n]){S.f[pre+'b'+c.n]=1;def.set(PLD.cps.filter(q=>S.f[pre+'b'+q.n]).length);save();
              PLS.busy=true;platControls(false);sfx('seal');await events.pick(c.n);back();PLS.busy=false;break}}}
          if(PLS.busy)break;
          // cosa que mirar
          const tx=Math.floor((PLS.x+PT.w/2)/T),ty=Math.floor((PLS.y+PT.h-8)/T);
          if(plTile(tx,ty)==='V'&&!S.f[PLD.vflag]){S.f[PLD.vflag]=1;save();PLS.busy=true;platControls(false);await events.v();back();PLS.busy=false;break}
          // salida
          if(plTile(tx,ty)==='E'||plTile(tx,ty-1)==='E'){ended=true;break}
          // enemigos
          const me={x:PLS.x,y:PLS.y,w:PT.w,h:PT.h};
          const hit=PLS.foes.find(f=>plOverlap(me,f));
          if(hit&&(PLS.inv<=0||hit.t!=='w')){
            if(hit.t==='w'&&PLS.vy>0&&PLS.y+PT.h-hit.y<10){PLS.foes=PLS.foes.filter(f=>f!==hit);S.f[pre+'foe'+hit.id]=1;PLS.vy=-4.2;PLS.exp+=8;sfx('ok');toast('¡Pisotón! +8 de experiencia',1100);save()}
            else{PLS.busy=true;platControls(false);const won=await events.fight(hit.k);
              if(won){PLS.foes=PLS.foes.filter(f=>f!==hit);S.f[pre+'foe'+hit.id]=1;PLS.inv=60;save()}
              else{PLS.x=PLS.cp.x;PLS.y=PLS.cp.y;PLS.vx=PLS.vy=0;PLS.inv=90}
              back();PLS.busy=false;break}}
          if(G.auto){if(Math.abs(PLS.x-PLS.lastX)<.2)PLS.stuck++;else PLS.stuck=0;PLS.lastX=PLS.x;
            if(PLS.stuck>900){PLS.stuck=0;PLS.warps=(PLS.warps||0)+1;const nx=PLD.cps.find(c=>c.x>PLS.cp.x+4);if(nx){PLS.cp={x:nx.x,y:nx.y};PLS.x=nx.x;PLS.y=nx.y}else{ended=true}}}
        }
        if(!ended&&!PLS.busy)plHud();
      }else last=now;
      if(ended){platControls(false);cv.hidden=true;$('#fh').hidden=true;delete S.f[pre+'cp'];(G.platLog=G.platLog||[]).push({id:def.id,deaths:PLS.deaths,warps:PLS.warps||0,frames:PLS.t,foes:PLS.foes.length,cps:PLD.cps.filter(c=>S.f[pre+'b'+c.n]).length});
        if(PLS.exp)gainExp(PLS.exp,'Pisotones');save();resolve();return}
      if(!PLS.busy||true){if(!cv.hidden&&G.mode==='plat')plDraw();(G.fast?setTimeout:requestAnimationFrame)(()=>tick(performance.now()),0)}
    };
    tick(performance.now());
  });
}
const PZ_MAP={map:[
'#....................................................................................................................#',
'#....................................................................................................................#',
'#....................................................................................................................#',
'#....................................................................................................................#',
'#....................................................................................................................#',
'#.................................................................................................................E..#',
'#.....................................................................................................3.....A.....E..#',
'#...........................1........................==.............................V................#################',
'#........................########................==..............................=======...........###################',
'#..P................w....########.......^^....................s...2..................w.....^^....#####################',
'#############..##################...###########..........###########M.......##########################################',
'#############..##################...###########..........###########........##########################################']};
const TO_MAP={map:[
'################################################################################################',
'#..............................................................................................#',
'#..............................................................................................#',
'#............................................................................................E.#',
'#.................................................................................3.....A....E.#',
'#...............................................................................################',
'#...................................................................V.w....###.................#',
'#..................................................................######......................#',
'#..............................................................................................#',
'#.............................................................###..............................#',
'#..........................................s..............2....................................#',
'#........................................#####M........######..................................#',
'#..............................................................................................#',
'#..............................1....###........................................................#',
'#...........................######.............................................................#',
'#..............................................................................................#',
'#....................######....................................................................#',
'#...............w..............................................................................#',
'#..............####............................................................................#',
'#..P...........................................................................................#',
'###############^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#',
'################################################################################################']};
const PLAT_POZO={id:'ppozo',pre:'pp_',theme:'field',bg:'pozo',cls:'night',hud:'Ecos',vflag:'poV',set:n=>{S.f.poN=n},foes:{w:'sombra',s:'vela',A:'centinela'},mr:40,map:PZ_MAP.map};
const PLAT_TORRE={id:'ptorre',pre:'pt_',theme:'tower',bg:'torre',cls:'dim',hud:'Relojes',vflag:'toV',set:n=>{S.f.toN=n},foes:{w:'sombra',s:'vela',A:'centinela'},mr:48,map:TO_MAP.map};

// ================= minijuego: Prueba del Pulso =================
async function pulseGame(o={}){
  G.mode='pulse';hideText();cv.hidden=false;
  const cx=160,cy=78,R=22;let hits=0,perf=0,res=[];
  toast(o.tip||'Toca cuando el anillo coincida con el círculo dorado',3000);const NR=o.rounds||5;
  await wait(900);
  for(let round=0;round<NR;round++){
    const dur=(o.speed||1500)-round*(o.step||150);let start=performance.now(),done=false,result=null,ft=0;
    await new Promise(resolve=>{
      const judge=()=>{if(done)return;done=true;const k=1-Math.min(1,(performance.now()-start)/dur);const r=R+70*k;const d=Math.abs(r-R);
        result=d<=4?'perfect':d<=10?'good':'miss';if(result!=='miss'){hits++;sfx('ok')}else sfx('bad');if(result==='perfect')perf++;res.push(result)};
      tapHandler=()=>judge();
      const loop=now=>{const el=now-start;let k=1-el/dur;
        if(G.auto&&!done&&k<.03){start=performance.now()-dur;judge()}
        if(k<-.25&&!done){done=true;result='miss';res.push('miss');sfx('bad')}
        X.clearRect(0,0,320,180);
        // medidor
        X.fillStyle='#000a';X.fillRect(286,20,18,140);X.fillStyle='#5fd0ff';const lv=Math.min(1,(hits*16+perf*4)/100*5/NR);X.fillRect(288,158-136*lv,14,136*lv);X.strokeStyle='#fff';X.strokeRect(286.5,20.5,18,140);
        X.lineWidth=3;X.strokeStyle='#ffd76a';X.beginPath();X.arc(cx,cy,R,0,7);X.stroke();
        if(!done){X.strokeStyle='#9fe8ff';X.lineWidth=2;X.beginPath();X.arc(cx,cy,Math.max(1,R+70*k),0,7);X.stroke()}
        X.font='bold 12px Nunito,sans-serif';X.textAlign='center';X.fillStyle='#fff';X.fillText(o.label?o.label(round):`Pulso ${round+1}/${NR}`,cx,168);
        if(done){X.font='900 18px Nunito,sans-serif';X.fillStyle=result==='perfect'?'#ffd76a':result==='good'?'#9fe8ff':'#ff6f7d';X.fillText(result==='perfect'?'¡PERFECTO!':result==='good'?'BIEN':'FALLO',cx,cy-34);ft++;if(ft>(G.fast?1:40)){tapHandler=null;resolve();return}}
        (G.fast?setTimeout:requestAnimationFrame)(()=>loop(performance.now()),0)};
      loop(performance.now());
    });
    await wait(150);
  }
  tapHandler=null;cv.hidden=true;X.clearRect(0,0,320,180);
  return {hits,perf,score:31+hits*6+perf*2};
}

// ================= combate por turnos =================
const hud=$('#hud'),acts=$('#acts');
function pop(t,x,y,col){const d=document.createElement('div');d.className='pop';d.textContent=t;d.style.color=col;d.style.left=x+'px';d.style.top=y+'px';hud.append(d);setTimeout(()=>d.remove(),900)}
// Ataques de Cam: pow = fuerza, acc = precisión, pm = costo, fx = efecto secundario
const MOVES={
  estocada:{n:'Estocada',kind:'fis',pow:1.25,acc:95,pm:0,d:'Golpe seguro con la lanza'},
  rayo:{n:'Lanza Trueno',kind:'mag',pow:1.7,acc:85,pm:6,fx:{st:'stun',ch:30},d:'30% de aturdir'},
  barrido:{n:'Barrido del Asta',kind:'fis',pow:.8,acc:100,pm:0,fx:{st:'atkDown',ch:100},d:'Baja su ataque'},
  carga:{n:'Carga Temeraria',kind:'fis',pow:2.2,acc:75,pm:0,recoil:.25,d:'Te hace daño a ti'},
  eclipse:{n:'Eclipse',kind:'mag',pow:4.2,acc:90,pm:0,hpCost:.1,ec:1,d:'Cuesta vida'},
  // evoluciones (Cam las aprende solo al subir de nivel; las últimas piden la Lanza del Eclipse)
  estocada2:{n:'Estocada Doble',kind:'fis',pow:.8,hits:2,acc:95,pm:0,d:'Dos golpes seguidos'},
  barrido2:{n:'Remolino del Asta',kind:'fis',pow:1,acc:100,pm:0,fx:{st:'atkDown',ch:100},fx2:{st:'accDown',ch:40},d:'Baja su ataque y quizá su precisión'},
  rayo2:{n:'Trueno Encadenado',kind:'mag',pow:2.05,acc:88,pm:7,fx:{st:'stun',ch:35},d:'35% de aturdir'},
  carga2:{n:'Carga del Halcón Negro',kind:'fis',pow:2.6,acc:80,pm:0,recoil:.2,fx:{st:'bleed',ch:30},d:'Retroceso · 30% de sangrado'},
  estocada3:{n:'Estocada Tormenta',kind:'fis',pow:.85,hits:3,acc:95,pm:0,fx:{st:'stun',ch:12},d:'Tres golpes · puede aturdir'},
  barrido3:{n:'Muro de Escarcha y Rayo',kind:'fis',pow:1.2,acc:100,pm:0,fx:{st:'atkDown',ch:100},guardSelf:1,d:'Baja su ataque · te protege'},
  rayo3:{n:'Relámpago Negro',kind:'mag',pow:2.7,acc:90,pm:9,fx:{st:'stun',ch:40},d:'40% de aturdir'},
  carga3:{n:'Caída del Eclipse',kind:'fis',pow:3.2,acc:82,pm:0,recoil:.15,fx:{st:'defDown',ch:100},d:'Rompe su defensa · retroceso'},
  eclipse2:{n:'Eclipse Verdadero',kind:'mag',pow:5,acc:92,pm:0,hpCost:.07,ec:1,d:'Cuesta menos vida'},
  // Acto 5 · la Lanza de Apolo (después de la transformación solar)
  rayoSol:{n:'Rayo Solar',kind:'mag',pow:3.0,acc:93,pm:8,sol:1,fx:{st:'stun',ch:40},d:'Luz de sol · 40% de aturdir'},
  ojoApolo:{n:'Ojo de Apolo',kind:'mag',pow:1.5,acc:100,pm:4,sol:1,breakWard:1,see:1,fx:{st:'defDown',ch:100},d:'Rompe corazas · ve venir el golpe'},
  carroSol:{n:'Carro del Sol',kind:'fis',pow:3.5,acc:86,pm:6,sol:1,fx:{st:'atkDown',ch:60},d:'Carga de fuego · baja su ataque'},
  mediodia:{n:'Mediodía',kind:'mag',pow:5.6,acc:95,pm:0,hpCost:.05,ec:1,sol:1,healSelf:.08,d:'Ignora defensa · cuesta poca vida'}
};
const FORMA_SOL='Solar Eclipse'; // nombre de la transformación solar (fácil de cambiar)
// cuándo evoluciona cada ataque: [nivel, ¿pide la Lanza del Eclipse?]
const LEARN={estocada:[['estocada2',4],['estocada3',12,1]],barrido:[['barrido2',6],['barrido3',14,1]],rayo:[['rayo2',8],['rayo3',16,1]],carga:[['carga2',10],['carga3',18,1]]};
function camMoves(){if(S.f&&S.f.lanza==='apolo')return['estocada3','ojoApolo','rayoSol','carroSol'];return Object.keys(LEARN).map(k=>{let cur=k;for(const [nk,lv,needL] of LEARN[k]){if(S.lv>=lv&&(!needL||S.f.lanza==='eclipse'))cur=nk}return cur})}
function newMoves(){const have=camMoves(),known=S.f.moves||['estocada','barrido','rayo','carga'],out=[];
  have.forEach((k,i)=>{if(!known.includes(k)){const old=known.find(o=>LEARN[Object.keys(LEARN)[i]]&&(o===Object.keys(LEARN)[i]||o.startsWith(Object.keys(LEARN)[i])));out.push({k,old})}});
  S.f.moves=have;return out}
function learnText(o){return `¡Cam aprendió ${MOVES[o.k].n}!${o.old&&MOVES[o.old]?' Reemplaza a '+MOVES[o.old].n+'.':''}`}
const FOES={
  wolf:{n:'Sombra-lobo',hp:34,atk:9,def:2,exp:14,spr:'wolf',sc:2.2,weak:'mag',act1:1,moves:[
    {n:'Mordida',pow:1,acc:95,fx:{st:'bleed',ch:20},w:5},{n:'Embestida',pow:1.3,acc:80,w:3},{n:'Aullido',buff:'atk',w:2}]},
  slime:{n:'Limo de runa',hp:26,atk:7,def:1,exp:10,spr:'slime',sc:2.2,moves:[
    {n:'Golpe viscoso',pow:.9,acc:95,fx:{st:'accDown',ch:35},w:5},{n:'Absorber maná',pow:.7,acc:90,drainPm:4,w:3}]},
  alpha:{n:'Lobo de Ceniza',hp:78,atk:12,def:4,exp:40,spr:'alpha',sc:2.6,weak:'mag',moves:[
    {n:'Zarpazo',pow:1.1,acc:90,fx:{st:'bleed',ch:30},w:5},{n:'Fauces de Ceniza',pow:2.1,acc:70,w:2},{n:'Gruñido',fx:{st:'defDown',ch:100},w:2},{n:'Aullido',buff:'atk',w:1}]},
  melanie:{n:'Melanie Ashcroft',hp:110,atk:13,def:6,exp:30,spr:'melanie',sc:2.6,human:1,fem:1,moves:[
    {n:'Estocada Ashcroft',pow:1,acc:95,w:5},{n:'Finta',pow:.6,acc:100,fx:{st:'accDown',ch:60},w:2},{n:'Tajo del Halcón',pow:2,acc:75,w:2},{n:'Danza de Acero',pow:.6,acc:85,hits:2,w:2},{n:'Postura del Halcón',buff:'atk',w:1}]},
  golem:{n:'Centinela de Ceniza',hp:240,atk:15,def:7,exp:60,spr:'golem',spr2:'golem2',sc:2,moves:[
    {n:'Puño de Ceniza',pow:1.1,acc:90,w:5},{n:'Lluvia de Ceniza',pow:1.9,acc:80,fx:{st:'bleed',ch:30},w:2},{n:'Pisotón',pow:1.3,acc:85,fx:{st:'stun',ch:30},w:2},{n:'Grito de la Grieta',fx:{st:'atkDown',ch:100},w:2}]}
};
Object.assign(FOES,{
  cazador:{n:'Cazabrazales',hp:76,atk:12,def:4,exp:32,spr:'cazador',sc:2.6,human:1,moves:[
    {n:'Cadena de plata',pow:1,acc:90,fx:{st:'bleed',ch:25},w:5},{n:'Red de plata',fx:{st:'accDown',ch:60},w:2},{n:'Golpe sucio',pow:1.6,acc:75,w:2},{n:'Risa de cazador',buff:'atk',w:1}]},
  gargola:{n:'Gárgola de práctica',hp:96,atk:11,def:9,exp:28,spr:'gargola',sc:2.4,weak:'mag',act1:1,moves:[
    {n:'Garra de piedra',pow:1,acc:90,w:5},{n:'Caída en picada',pow:1.7,acc:70,fx:{st:'stun',ch:30},w:2},{n:'Ala de granito',pow:.8,acc:95,fx:{st:'defDown',ch:40},w:2}]},
  corwin:{n:'Corwin Hale',hp:128,atk:14,def:6,exp:38,spr:'corwin',sc:2.6,human:1,act1:1,moves:[
    {n:'Estocada Hale',pow:1,acc:95,w:5},{n:'Filo de plata',pow:1.3,acc:85,fx:{st:'bleed',ch:30},w:3},{n:'Desarme',fx:{st:'accDown',ch:60},w:2},{n:'Orgullo de casa',buff:'atk',w:1}]},
  rata:{n:'Rata de hollín',hp:32,atk:10,def:2,exp:12,spr:'rata',sc:2.4,act1:1,moves:[
    {n:'Mordisco',pow:1,acc:95,fx:{st:'bleed',ch:25},w:5},{n:'Chillido',fx:{st:'defDown',ch:100},w:2}]},
  hueso:{n:'Guardia de hueso',hp:50,atk:11,def:7,exp:18,spr:'hueso',sc:2.4,human:1,weak:'fis',act1:1,moves:[
    {n:'Lanzazo oxidado',pow:1.1,acc:90,w:5},{n:'Golpe de hueso',pow:1.5,acc:75,fx:{st:'stun',ch:25},w:2},{n:'Crujido',buff:'atk',w:1}]},
  diablillo:{n:'Diablillo de hollín',hp:116,atk:14,def:5,exp:46,spr:'diablillo',sc:2.6,weak:'mag',act1:1,moves:[
    {n:'Zarpa de hollín',pow:1.1,acc:90,fx:{st:'bleed',ch:30},w:4},{n:'Fuego de la Grieta',pow:1.8,acc:75,w:2},{n:'Susurro',fx:{st:'accDown',ch:70},w:2},{n:'Mordida de maná',pow:.8,acc:90,drainPm:5,w:2}]},
  hambre:{n:'El Hambre Gris',hp:480,atk:18,def:8,exp:140,spr:'hambre',spr2:'hambre2',sc:2,weak:'mag',demon:1,act1:1,moves:[
    {n:'Dientes de humo',pow:1.1,acc:90,fx:{st:'bleed',ch:30},w:5},{n:'Devorar',pow:2,acc:75,w:2},{n:'Grito de la Grieta',fx:{st:'atkDown',ch:100},w:2},{n:'Hambre',pow:.9,acc:90,drainPm:6,w:2}]}
});
// Compañeros: qué hace cada uno según la orden de Cam
const ALLY={
  vanessa:{atk:'Garra Carmesí',heal:'Transfusión',guard:'Niebla Roja',col:'#ff7b88'},
  mary:{atk:'Lanza de Hielo',heal:'Escarcha que cierra',guard:'Muro de Escarcha',col:'#9fd4ff'},
  melanie:{atk:'Tajo Ashcroft',heal:'Vendaje firme',guard:'Guardia del Halcón',col:'#ffa066'},
  alice:{atk:'Juicio de Luz',heal:'Plegaria',guard:'Muro de Luz',col:'#ffd76a'},
  felix:{atk:'Cuchillos de Felix',heal:'Botiquín',guard:'Bomba de humo',col:'#9fe8b0'},
  corwin:{atk:'Estocada Hale',heal:'Vendaje de campaña',guard:'Parada Hale',col:'#e6c27a'},
  stephanie:{atk:'Llama Real',heal:'Bendición de la Corona',guard:'Escudo Kingless',col:'#ff8ac8'}
};
const ORD={libre:'Libre',atk:'Atacar',heal:'Curar',guard:'Proteger'};
const STN={stun:'Aturdido',bleed:'Sangrado',atkDown:'Ataque ↓',defDown:'Defensa ↓',accDown:'Precisión ↓',atkUp:'Ataque ↑'};
function needExp(){return 18+(S.lv-1)*20}
function blog(t){$('#log').textContent=t;G.log.push('[b] '+t)}
const say2=async(t,ms=900)=>{blog(t);await wait(ms)};
function stBadges(s){return Object.keys(s).filter(k=>s[k]>0).map(k=>`<i class="s-${k}">${STN[k]}</i>`).join('')}
function bUpd(b){const st=stats();$('#hlv').textContent='Nv '+S.lv;$('#hhp').textContent=`${S.hp}/${st.hp}`;$('#bhp').style.width=(100*S.hp/st.hp)+'%';$('#hmp').textContent=`${S.mp}/${st.mp}`;$('#bmp').style.width=(100*S.mp/st.mp)+'%';
  $('#bxp').style.width=(100*S.exp/needExp())+'%';$('#fn').textContent=b.e.n;$('#fhp').textContent=`${Math.max(0,Math.ceil(b.hp))}/${b.e.hp}`;$('#bfh').style.width=(100*Math.max(0,b.hp)/b.e.hp)+'%';
  $('#mst').innerHTML=stBadges(b.ps);$('#fint').innerHTML=stBadges(b.es)+(b.ward?'<i class="s-ward">Coraza</i>':'')}
function bDraw(b){
  X.clearRect(0,0,320,180);X.imageSmoothingEnabled=false;
  if(b.where==='forest'){const g=X.createLinearGradient(0,0,0,180);g.addColorStop(0,'#0a0c26');g.addColorStop(1,'#12302a');X.fillStyle=g;X.fillRect(0,0,320,180);
    X.fillStyle='#e8f0ff';X.beginPath();X.arc(250,34,16,0,7);X.fill();X.fillStyle='#0a1a16';for(let i=0;i<9;i++){X.beginPath();X.arc(i*40,70+(i%2)*10,34,0,7);X.fill()}X.fillStyle='#1a3a30';X.fillRect(0,128,320,52)}
  else{X.fillStyle='rgba(0,0,0,.25)';X.fillRect(0,0,320,180)}
  X.save();X.translate(0,-18);X.fillStyle='rgba(0,0,0,.45)';X.beginPath();X.ellipse(80,146,26,6,0,0,7);X.fill();X.beginPath();X.ellipse(232,146,38,8,0,0,7);X.fill();
  const bob=(b.t>>4)&1;
  if(b.team){const pos=[[14,104],[112,108],[30,118]];b.team.forEach((k,i)=>drawSpr(k,pos[i][0],pos[i][1],1.2,false,bob))}
  if(b.allies)[['mary',22,100],['alice',38,112],['vanessa',112,104],['melanie',124,114]].forEach(([k,x,y])=>drawSpr(k,x,y,1.2,false,bob));
  const ph=b.shake>0?rnd(-3,3):0;
  drawSpr('cam',56+b.lunge+ph*(b.who==='p'?1:0),148-34*2.2+(b.hurt>0?rnd(-2,2):0),2.2,false,bob);
  const e=b.e,c=SPR[e.spr][0];const ex=232-c.width*e.sc/2+(b.who==='e'?ph:0)-b.elunge,ey=148-c.height*e.sc;
  if(b.ehit>0)X.globalAlpha=(b.t&2)?.4:1;
  drawSpr(e.spr,ex,ey,e.sc,!e.human,e.human?bob:0);X.globalAlpha=1;
  if(b.frozen){X.fillStyle='rgba(160,220,255,.35)';X.fillRect(ex,ey,c.width*e.sc,c.height*e.sc)}
  if(b.es.stun>0&&(b.t>>3)&1){X.fillStyle='#ffe27a';X.fillRect(ex+c.width*e.sc/2-6,ey-6,3,3);X.fillRect(ex+c.width*e.sc/2+4,ey-9,3,3)}
  for(const f of b.fx){f.t--;f.draw(f)}b.fx=b.fx.filter(f=>f.t>0);X.restore();
  if(b.dark){X.fillStyle=`rgba(0,0,0,${b.dark})`;X.fillRect(0,0,320,180)}
  b.shake--;b.hurt--;b.ehit--;b.lunge*=.8;b.elunge*=.8;b.t++;
}
function boltFx(b,col,w=2){const pts=[[80,70]];let x=80,y=70;while(x<230){x+=rnd(14,24);y=clamp(y+rnd(-14,14),40,120);pts.push([x,y])}
  b.fx.push({t:14,draw:f=>{X.strokeStyle=col;X.lineWidth=w+(f.t>8?2:0);X.beginPath();pts.forEach(([a,c],i)=>i?X.lineTo(a,c):X.moveTo(a,c));X.stroke();X.strokeStyle='#fff';X.lineWidth=1;X.stroke()}})}
function slashFx(b,x,y,col='#fff'){b.fx.push({t:10,draw:f=>{X.strokeStyle=col;X.lineWidth=3;X.beginPath();X.moveTo(x-20+(10-f.t)*2,y-20);X.lineTo(x+20,y+16-(10-f.t));X.stroke()}})}
function ringFx(b,x,y,col){b.fx.push({t:16,draw:f=>{X.strokeStyle=col;X.lineWidth=2;X.beginPath();X.arc(x,y,(16-f.t)*3,0,7);X.stroke()}})}
function missFx(b,x,y){b.fx.push({t:18,draw:f=>{X.fillStyle='#cfd6e0';X.font='900 12px Nunito,sans-serif';X.textAlign='center';X.fillText('¡FALLÓ!',x,y-(18-f.t))}})}
function dmgCalc(atk,pow,def){return Math.max(1,Math.round((atk*pow-def*.6)*rnd(.9,1.1)))}
const stage$=s=>1+.25*s; // 1 etapa = ±25%
const defMul=s=>1+.15*((s&&s.defDown)||0); // 0.11.2: cada bajada de defensa, +15% de daño recibido
// el enemigo elige: si estaba cargando, suelta el golpe; cada pocos turnos carga; si Cam está débil, busca rematar
function foeMove(b,e){
  if(b.chg)return{n:e.bigN||'Golpe devastador',pow:b.p2?3.1:2.6,acc:96,big:1,fx:b.p2?{st:'stun',ch:70}:null};
  const ce=b.p2&&e.chEvery?Math.max(3,e.chEvery-1):e.chEvery;
  if(ce&&b.eN%ce===0)return{chargeUp:1};
  const low=S.hp<stats().hp*.35,wt=m=>m.w*(low&&m.pow>=1.6?2:1)*(m.fx&&m.fx.st==='bleed'&&b.ps.bleed>0&&!m.pow?0:1);
  const tot=e.moves.reduce((s,m)=>s+wt(m),0);let r=Math.random()*tot,em=e.moves[0];for(const m of e.moves){r-=wt(m);if(r<0){em=m;break}}return em}
// ---- Dificultad (0.4.2): cada enemigo se mide contra el Cam de ese momento y su equipo.
// tier: común, élite, duelo o jefe. Así ningún combate queda regalado ni imposible, sea cual sea el nivel.
const TIER={golem:'boss',hambre:'boss',dama:'boss',angel:'boss',alpha:'elite',centinela:'elite',guardian:'elite',
  melanie:'duel',corwin:'duel',stephanie:'duel',guardia:'duel',natalie:'duel',vitral:'duel',cazador:'duel',diablillo:'elite',gargola:'elite'};
// rondas que debería durar el combate, golpe típico (fracción de la vida de Cam), defensa (fracción de su ataque), cada cuántos turnos carga un golpe enorme
const TIERS={common:{r:3.4,f:.11,d:.32,ch:0},elite:{r:4.8,f:.13,d:.4,ch:0},duel:{r:8,f:.15,d:.45,ch:5},boss:{r:14,f:.22,d:.6,ch:4}};
function allyBase(k,lv){return{vanessa:10+lv*2,mary:11+lv*2,melanie:13+lv*2.2,alice:9+lv*2,felix:6+lv*1.4,corwin:12+lv*2,stephanie:12+lv*2.1,natalie:12+lv*2.1,nerea:12+lv*2.1}[k]||10+lv*2}
function balanceFoe(e,cfg){const tier=e.tier||TIER[e.key]||'common',T=TIERS[tier],st=stats(),lv=S.lv;e.tierK=tier;e.chEvery=T.ch;
  const shape=Math.min(1.5,Math.max(.7,(FOES[e.key].def/Math.max(1,FOES[e.key].atk))/.42)); // los acorazados siguen siendo acorazados
  e.def=Math.round(st.atk*T.d*shape);
  // daño esperado de Cam por turno (sin Eclipse) contra esa defensa
  const ms=camMoves().map(k=>MOVES[k]).filter(m=>!(cfg.noMag&&m.kind==='mag'));let cam=0;for(const m of ms){const a=m.kind==='mag'?st.mag:st.atk,dd=m.kind==='mag'?e.def*.5:e.def;let v=(m.hits||1)*Math.max(1,a*m.pow-dd*.6)*m.acc/100;if(m.recoil)v*=.85;if(m.pm)v*=.8;if(e.weak&&e.weak===m.kind)v*=1.25;cam=Math.max(cam,v)}
  cam*=.92;
  let team=0;const al=Array.isArray(cfg.allies)?cfg.allies:cfg.allies===true?['melanie','vanessa']:[];
  for(const k of al){const aw=(k==='vanessa'&&S.f.vAwake)||(k==='mary'&&S.f.mAwake)||(k==='alice'&&S.f.aAwake)||(k==='melanie'&&S.f.melAwake);team+=Math.max(1,allyBase(k,lv)*((S.aff[k]||0)>=15?1.25:1)*(aw?1.6:1)-e.def*.3)*(cfg.allies===true?.5:1)}
  e.hp=Math.round(T.r*(cam+team)*(cfg.hpMul||1)*({golem:.6}[e.key]||1)/(1-(cfg.yieldAt||0))); // el primer jefe enseña
  e.atk=Math.round(T.f*foeHpBase()*(1-(cfg.yieldAt||0))*(cfg.noPot?.9:1)*(cfg.atkMul||1)+st.def); // a la cinta: Cam también pierde a medio camino; sin pociones: un poco menos de daño
  if(lv<=4){e.atk=Math.round(e.atk*.85)} // los primeros combates enseñan, no castigan
}
async function battle(cfg){
  const e=Object.assign({key:cfg.foe},FOES[cfg.foe]);
  if(e.act1){const d=S.lv-6;e.hp=Math.round(e.hp*Math.max(.55,1+.12*d));e.atk=Math.max(Math.round(e.atk*.6),Math.round(e.atk+d*1.2));e.def=Math.max(Math.round(e.def*.5),Math.round(e.def+d*.6))}
  if(e.act2){const d=S.lv-10;e.hp=Math.round(e.hp*Math.max(.5,1+.1*d));e.atk=Math.max(Math.round(e.atk*.55),Math.round(e.atk+d*1.6));e.def=Math.max(Math.round(e.def*.45),Math.round(e.def+d*.8))}
  if(e.act3){const d=S.lv-14;e.hp=Math.round(e.hp*Math.max(.5,1+.09*d));e.atk=Math.max(Math.round(e.atk*.55),Math.round(e.atk+d*1.7));e.def=Math.max(Math.round(e.def*.45),Math.round(e.def+d*.8))}
  balanceFoe(e,cfg);
  const b={e,hp:e.hp,turn:0,where:cfg.where||'hall',fx:[],t:0,shake:0,hurt:0,ehit:0,lunge:0,elunge:0,who:'',frozen:false,allies:cfg.allies===true,ally:0,half:false,dark:0,
    ps:{stun:0,bleed:0,atkDown:0,defDown:0,accDown:0},es:{stun:0,bleed:0,atkDown:0,defDown:0,accDown:0,atkUp:0}};
  // reglas especiales del torneo (Acto 4): rendirse «a la cinta», sin magia, sin pociones, asaltos con jueces
  b.cfg=cfg;b.trf=S.f&&S.f.solarOn?1:0;b.koE=cfg.yieldAt?Math.round(e.hp*cfg.yieldAt):cfg.endAt?Math.round(e.hp*cfg.endAt):0;b.koP=cfg.yieldAt?Math.round(stats().hp*cfg.yieldAt):0;b.noMag=!!cfg.noMag;b.noPot=!!cfg.noPot;b.limit=cfg.turnLimit||0;
  const prevMus=window.AUDIO&&AUDIO.current&&AUDIO.current();
  if(!cfg.keepMusic)music(cfg.music||(e.act3?'combate3':e.act2?'combate2':'combate'));
  G.mode='battle';hideText();cv.hidden=false;hud.hidden=false;$('#log').textContent='';
  if(b.where==='forest'){bgEl.style.backgroundImage='none'}
  let running=true;const loop=()=>{if(!running)return;bDraw(b);(G.fast?setTimeout:requestAnimationFrame)(loop,0)};loop();
  const EX=696,EY=270,PX=240,PY=300;
  if(Array.isArray(cfg.allies)){b.team=cfg.allies.slice();b.order='libre';ordPanel(b)}
  bUpd(b);await say2(cfg.intro||`¡${e.n} aparece!`,800);
  if(cfg.rule)await say2(cfg.rule,1700);
  if(b.team&&!S.f.tutOrd){S.f.tutOrd=1;await say2('Arriba, en el centro, das órdenes a tu equipo: Atacar, Curar o Proteger.',1800);await say2('En «Libre» cada uno decide solo. La orden dura hasta que la cambies.',1500)}
  if(!S.f.tutB){S.f.tutB=1;await say2('Elige un ataque. Cada uno tiene su precisión: puede fallar.',1500)}
  for(const o of newMoves()){sfx('lvl');await say2(learnText(o),1700)}
  if(!S.f.tutLearn&&S.lv>=3){S.f.tutLearn=1;await say2('Cada pocos niveles, los ataques de Cam evolucionan solos.',1500)}
  // aplica un efecto secundario sobre quien lo recibe
  const applyFx=async(fx,tgt,isFoe)=>{if(!fx||Math.random()*100>=fx.ch)return;const who=isFoe?e.n:'Cam',o=isFoe&&e.fem?'a':'o';
    const tough=isFoe&&(e.tierK==='boss'||e.tierK==='duel');
    if(fx.st==='stun'){if(tgt.stun>0)return;if(tough&&Math.random()<.5){await say2(`${who} aguanta sin aturdirse.`,700);return}tgt.stun=tough?1:2;sfx('zap');await say2(`¡${who} queda aturdid${o}!`,800)}
    else if(fx.st==='bleed'){if(tgt.bleed>0)return;tgt.bleed=3;sfx('hit');await say2(`¡${who} empieza a sangrar!`,800)}
    else{if(tgt[fx.st]>=2){await say2(`${STN[fx.st]} de ${who} no puede bajar más.`,700);return}tgt[fx.st]=Math.min(2,(tgt[fx.st]||0)+1);sfx('bad');await say2(`¡${STN[fx.st].replace(' ↓','')} de ${who} baja!`,800)}
    bUpd(b)};
  // ¿puede actuar? (aturdido = 50% de perder el turno)
  const canAct=async(s,who,o='o')=>{if(s.stun>0){s.stun--;if(Math.random()<.5){await say2(`${who} está aturdid${o} y no puede moverse.`,850);return false}}return true};
  // daño por sangrado al final del turno
  const bleedTick=async(s,isFoe)=>{if(s.bleed<=0)return;s.bleed--;const max=isFoe?e.hp:stats().hp;const d=Math.max(2,Math.round(max*(isFoe?{boss:.03,duel:.04,elite:.05}[e.tierK]||.06:.06)));
    if(isFoe){b.hp-=d;b.ehit=6;pop(d,EX,EY,'#ff6f7d')}else{S.hp=Math.max(0,S.hp-d);b.hurt=6;pop('-'+d,PX,PY,'#ff6f7d')}
    bUpd(b);await say2(`${isFoe?e.n:'Cam'} pierde ${d} PV por el sangrado.`,700)};
  let outcome=null;
  while(!outcome){
    const st=stats();
    // ---- turno de Cam
    if(trfOn()&&!b.trf&&!cfg.noEc&&!b.noMag){if(!S.f.tutTrf){S.f.tutTrf=1;await say2('Mediodía funciona en tu forma normal. Después de 5 turnos se enciende «Solar Eclipse»: al transformarte, Mediodía se vuelve «Luz del Sol».',2600)}
      if(b.turn===TRF_TURNOS&&!b.trfHint){b.trfHint=1;sfx('lvl');await say2('El sol ya subió: Cam puede transformarse.',1100)}}
    const a=await pickAction(b);b.who='p';
    const xa=typeof a==='string'&&a.startsWith('x:')&&(cfg.extra||[]).find(o=>'x:'+o.k===a);
    if(xa){b.xUsed=b.xUsed||{};b.xUsed[xa.k]=(b.xUsed[xa.k]||0)+1;b.lastX=xa.k;await xa.fn(b)}
    else if(a==='trf'){await trfDo(b);continue}
    else if(a==='pot'){S.pot--;const h=Math.round(st.hp*.45);S.hp=Math.min(st.hp,S.hp+h);b.ps.bleed=0;sfx('heal');ringFx(b,80,100,'#7bff9a');pop('+'+h,PX,PY,'#7bff9a');bUpd(b);await say2(`Cam bebe una poción: +${h} PV. El sangrado se detiene.`)}
    else if(await canAct(b.ps,'Cam')){b.lastX=null;
      const m=MOVES[a];if(m.pm)S.mp-=m.pm;
      if(m.hpCost){const cost=Math.max(1,Math.round(st.hp*m.hpCost*(m.ec&&cfg.ecMul||1)));S.hp=Math.max(1,S.hp-cost);bUpd(b)}
      await say2(`Cam usa ${m.n}.`,500);
      const acc=m.acc*(b.ps.accDown?1-.15*b.ps.accDown:1);
      if(!b.frozen&&Math.random()*100>=acc){missFx(b,232,70);sfx('bad');await say2('¡Pero falló!',800)}
      else{
        if(a==='luzSol'){await luzSolFx(b)}
        else if(m.ec&&m.sol){sfx('big');flash();shake();boltFx(b,'#ffb020',5);boltFx(b,'#fff6c0',2);ringFx(b,232,100,'#ffd24a');ringFx(b,80,100,'#fff2a0')}
        else if(m.ec){sfx('eclipse');b.dark=.6;flash();shake();boltFx(b,'#000',4);boltFx(b,'#8a4dff',2);setTimeout(()=>b.dark=0,600)}
        else if(m.sol&&m.kind==='mag'){sfx('zap');boltFx(b,'#ffd24a',3);ringFx(b,232,100,'#fff2a0')}
        else if(m.sol){b.lunge=40;sfx('big');slashFx(b,232,100,'#ffb020');ringFx(b,232,100,'#ff8a3a')}
        else if(m.kind==='mag'){sfx('zap');boltFx(b,'#c48cff')}else{b.lunge=m.recoil?40:26;sfx('slash');slashFx(b,232,100)}
        const pAtk=(m.kind==='mag'?st.mag:st.atk)*Math.max(.5,stage$(-b.ps.atkDown));
        const eDef=m.ec?0:e.def*(m.kind==='mag'?.5:1)*Math.max(.4,stage$(-b.es.defDown));
        let d=0,crit=false;const weak=e.weak&&e.weak===m.kind,nh=m.hits||1;
        for(let h=0;h<nh;h++){let dd=Math.round(dmgCalc(pAtk,m.pow,eDef)*defMul(b.es));if(weak)dd=Math.round(dd*1.4);if(b.ward&&!m.ec)dd=Math.max(1,Math.round(dd*.5));const c=Math.random()<.08;if(c){dd=Math.round(dd*1.5);crit=true}
          if(cfg.dmgMod)dd=Math.round(cfg.dmgMod(m,dd,b));
          if(dd<0){b.hp=Math.min(e.hp,b.hp-dd);d+=dd;pop('+'+(-dd),EX,EY-h*16,'#c79bff');bUpd(b);if(nh>1)await wait(220);continue}
          d+=dd;b.hp-=dd;b.ehit=12;pop(dd,EX,EY-h*16,m.sol?'#ffe27a':m.kind==='mag'?'#e0c4ff':'#fff');if(h)slashFx(b,232,100-h*8,'#bfe8ff');bUpd(b);if(nh>1)await wait(220)}
        if(d<0)await say2(cfg.absorbTxt?cfg.absorbTxt(-d):`¡${e.n} se traga el golpe y recupera ${-d} PV!`,1000);
        else await say2(`${nh>1?nh+' golpes: ':''}${d} de daño.${crit?' ¡Golpe crítico!':''}${weak?' ¡Le afecta mucho!':''}`,800);
        if(d>0&&a===camMoves()[0]&&vDrain()&&S.hp<st.hp){const hh=Math.max(1,Math.min(st.hp-S.hp,Math.round(d*vDrain())));S.hp+=hh;ringFx(b,80,100,'#ff3550');pop('+'+hh,PX,PY,'#ff7b88');bUpd(b);
          if(!S.f.vDrainVisto){S.f.vDrainVisto=1;await say2('La hoja se tiñe de rojo un instante. La sangre que Vanessa dejó en la lanza despierta.',1400);await say2('Vanessa: «Si alguien se va a desangrar en esta pelea, que sea el otro.»',1500)}
          await say2(`La ${m.n} le roba ${hh} PV a ${e.n}.`,800)}
        if(m.breakWard&&b.ward&&b.hp>0){b.ward=0;b.wardT=0;b.wardCd=3;sfx('big');shake();bUpd(b);await say2(`¡El Ojo de Apolo ve la grieta de la coraza y la parte en dos!`,1000)}
        if(m.see&&b.chg&&b.hp>0){b.guard=1;ringFx(b,80,100,'#ffe27a');await say2('El Ojo de Apolo ve venir el golpe. Cam se aparta a tiempo: le hará la mitad.',1000)}
        if(m.healSelf&&S.hp>0){const hh=Math.round(stats().hp*m.healSelf);S.hp=Math.min(stats().hp,S.hp+hh);pop('+'+hh,PX,PY,'#ffe27a');bUpd(b);await say2(`${m.n==='Luz del Sol'?'La Luz del Sol':'La luz del mediodía'} le devuelve ${hh} PV a Cam y a su equipo.`,800)}
        if(m.ec&&b.ward&&b.hp>0){b.ward=0;b.wardT=0;b.wardCd=3;sfx('big');shake();bUpd(b);await say2(`¡${m.sol?m.n:'El Eclipse'} hace pedazos la coraza de ${e.n}!`,1000)}
        if(m.ec&&b.chg&&b.hp>0){b.chg=0;await say2(`¡${m.sol?m.n:'El Eclipse'} le rompe la concentración! ${e.n} pierde la fuerza que juntaba.`,1000)}
        if(m.guardSelf){b.guard=1;ringFx(b,80,100,'#9fe8ff');await say2('Escarcha y rayo rodean a Cam. El próximo golpe le hará la mitad.',800)}
        if(m.recoil){const r=Math.max(1,Math.round(d*m.recoil));S.hp=Math.max(1,S.hp-r);b.hurt=8;pop('-'+r,PX,PY,'#ff6f7d');bUpd(b);await say2(`El retroceso le cuesta ${r} PV a Cam.`,800)}
        if(b.hp>0&&m.fx){if(m.fx.st==='atkDown'&&b.es.atkUp){b.es.atkUp=0;await say2(`El ataque de ${e.n} vuelve a la normalidad.`,700)}else await applyFx(m.fx,b.es,true)}
        if(b.hp>0&&m.fx2)await applyFx(m.fx2,b.es,true)
      }
    }
    b.who='';
    if(b.hp<=b.koE){outcome='win';break}
    // ---- evento de mitad (jefe)
    if(cfg.onHalf&&!b.half&&b.hp<=e.hp/2){b.half=true;hud.hidden=true;running=false;await cfg.onHalf(b);hud.hidden=false;cv.hidden=false;e.spr=e.spr2||e.spr;e.atk=Math.round(e.atk*1.1)+2;running=true;loop();bUpd(b);hideText()}
    if(e.tierK==='boss'&&!b.p2&&b.hp>0&&b.hp<=e.hp/2){b.p2=1;sfx('bad');shake();await say2(`¡${e.n} se enfurece! Ahora junta fuerzas más seguido y sus golpes cargados aturden.`,1500);
      if((S.eclipse||S.f.lanza==='apolo')&&!b.noMag&&!cfg.noWard){b.ward=1;ringFx(b,232,100,'#b06aff');bUpd(b);await say2(`Una coraza ${e.fem?'la':'lo'} envuelve: le cura cada turno y tus golpes le hacen la mitad. ${S.f.lanza==='apolo'?'El Ojo de Apolo o Mediodía la rompen.':'Solo el Eclipse la rompe.'}`,1700)}}
    // ---- aliados
    if(b.team){for(const k of b.team){await allyAct(b,k);if(b.hp<=b.koE)break}if(b.hp<=b.koE){outcome='win';break}}
    if(b.allies){const k=['mary','melanie','alice','vanessa'][b.ally++%4];const bonus=S.aff[k]>=15?1.3:1;
      if(k==='mary'){b.frozen=true;sfx('frost');ringFx(b,232,100,'#bfe8ff');await say2('Mary: «Escarcha eterna.» El Centinela queda congelado.',850)}
      if(k==='melanie'){const d=Math.round((14+S.lv*2)*bonus);b.hp-=d;b.ehit=10;slashFx(b,226,96,'#ffa066');sfx('hit');pop(d,EX,EY,'#ffa066');bUpd(b);await say2(`Melanie: «¡Por la derecha!» ${d} de daño.`,850)}
      if(k==='alice'){const h=Math.round(stats().hp*.25*bonus);S.hp=Math.min(stats().hp,S.hp+h);b.ps.bleed=0;b.ps.accDown=0;sfx('heal');ringFx(b,80,100,'#ffd76a');pop('+'+h,PX,PY,'#ffd76a');bUpd(b);await say2(`Alice: «No te mueras todavía.» +${h} PV y te limpia los males.`,850)}
      if(k==='vanessa'){const d=Math.round(11*bonus);b.hp-=d;S.hp=Math.min(stats().hp,S.hp+8);sfx('zap');boltFx(b,'#ff3550',1);pop(d,EX,EY,'#ff7b88');bUpd(b);await say2(`Vanessa: «Qué fastidio.» Le drena ${d} y te pasa 8 PV.`,850)}
      if(b.hp<=b.koE){outcome='win';break}}
    // ---- turno enemigo
    b.who='e';
    if(b.frozen&&b.frzCd>0){b.frozen=false;await say2(`${e.n} rompe el hielo al instante.`,750)}
    if(b.frozen){b.frozen=false;b.frzCd=e.tierK==='boss'?2:e.tierK==='duel'?1:0;if(b.chg){b.chg=0;await say2(`${e.n} está congelado. ¡Pierde la fuerza que estaba juntando!`,950)}else await say2(`${e.n} está congelado y no se mueve.`,750)}
    else if(await canAct(b.es,e.n,e.fem?'a':'o')){
      b.eN=(b.eN||0)+1;const em=foeMove(b,e);
      if(em.chargeUp){b.chg=1;ringFx(b,232,100,'#ffd76a');sfx('whoosh');await say2(`¡${e.n} junta fuerzas! Su próximo golpe será enorme.`,1100);
        if(!S.f.tutChg){S.f.tutChg=1;await say2(b.team?'Ordena «Proteger» y el golpe te hará la mitad. Congelarlo también lo corta.':'Protégete con una poción a mano, o golpea fuerte antes de que llegue.',1900)}}
      else{await say2(`${e.n} usa ${em.n}.`,550);if(em.big)b.chg=0}
      if(em.chargeUp){}
      else if(em.buff){b.es.atkUp=Math.min(2,b.es.atkUp+1);b.es.atkDown=0;ringFx(b,232,100,'#ff6f7d');sfx('bad');await say2(`¡El ataque de ${e.n} sube!`,800)}
      else if(!em.pow){await applyFx(em.fx,b.ps,false)}
      else{const n=em.hits||1;let landed=0;
        for(let h=0;h<n;h++){const acc=em.acc*(b.es.accDown?1-.15*b.es.accDown:1);
          if(Math.random()*100>=acc){missFx(b,80,70);sfx('ok');await say2(n>1?'Un golpe falla.':'¡Pero falló!',700);continue}
          landed++;b.elunge=22;const eAtk=e.atk*stage$(b.es.atkUp)*Math.max(.5,stage$(-b.es.atkDown));const pDef=st.def*Math.max(.4,stage$(-b.ps.defDown));
          let d=Math.round(dmgCalc(eAtk,em.pow,pDef)*defMul(b.ps));if(b.guard){d=Math.max(1,Math.round(d*.5));b.guard=0;ringFx(b,80,100,'#bfe8ff');if(em.big)b.blk=1}S.hp=Math.max(0,S.hp-d);b.shake=10;b.hurt=10;shake();sfx(em.pow>=1.8?'big':'hit');pop('-'+d,PX,PY,'#ff6f7d');bUpd(b);await say2(`Cam recibe ${d} de daño.`,700);if(S.hp<=b.koP)break}
        if(landed&&S.hp>0){if(em.drainPm){S.mp=Math.max(0,S.mp-em.drainPm);bUpd(b);await say2(`¡Le roba ${em.drainPm} PM a Cam!`,700)}if(!(em.big&&b.blk))await applyFx(em.fx,b.ps,false);b.blk=0}}
    }
    b.who='';
    if(S.hp<=b.koP){outcome='lose';break}
    // ---- fin de turno
    await bleedTick(b.ps,false);if(S.hp<=b.koP){outcome='lose';break}
    await bleedTick(b.es,true);if(b.hp<=b.koE){outcome='win';break}
    if(cfg.onRound){await cfg.onRound(b);bUpd(b);if(S.hp<=b.koP){outcome='lose';break}if(b.hp<=b.koE){outcome='win';break}}
    S.mp=Math.min(stats().mp,S.mp+2);b.turn++;if(b.frzCd>0)b.frzCd--;
    if(b.ward){b.wardT=(b.wardT||0)+1;if(b.wardT>=7){b.ward=0;b.wardT=0;b.wardCd=4;await say2(`La coraza de ${e.n} se agrieta sola.`,800)}}
    if(b.ward&&b.hp>0&&b.hp<e.hp){const r=Math.max(1,Math.round(e.hp*.02));b.hp=Math.min(e.hp,b.hp+r);pop('+'+r,EX,EY,'#c79bff');await say2(`La coraza le devuelve ${r} PV a ${e.n}.`,700)}
    if(b.p2&&!b.ward&&b.wardCd>0&&--b.wardCd===0){b.ward=1;ringFx(b,232,100,'#b06aff');await say2(`La coraza de ${e.n} vuelve a cerrarse.`,900)}
    bUpd(b);
    if(b.limit){const left=b.limit-b.turn;if(left<=0){const pe=b.hp/e.hp,pc=S.hp/stats().hp;sfx('seal');await say2('¡Tiempo! Los jueces deciden por la vida que le queda a cada uno.',1300);
      await say2(`Cam: ${Math.round(pc*100)}% · ${e.n}: ${Math.round(Math.max(0,pe)*100)}%`,1300);outcome=pc>pe?'win':'lose';if(outcome==='lose')S.hp=Math.min(S.hp,b.koP||S.hp);break}
      else if(left<=3)await say2(left===1?'Último asalto.':`Quedan ${left} asaltos.`,650)}
  }
  bUpd(b);
  if(outcome==='lose'&&cfg.yieldAt&&S.hp>0)await say2('Cam baja la lanza. Los jueces le cortan la cinta: pierde el asalto.',1200);
  if(outcome==='win'){await say2(cfg.endText?cfg.endText:b.limit&&b.hp>b.koE?`¡Los jueces le dan el combate a Cam!`:cfg.yieldAt?`¡${e.n} pide la cinta! Se rinde.`:`¡${e.n} cae!`,900);sfx('ok');
    if(!cfg.noExp){S.exp+=e.exp;let up=false;while(S.exp>=needExp()){S.exp-=needExp();S.lv++;up=true}
      if(up){const st=stats();S.hp=Math.min(st.hp,S.hp+Math.round(st.hp*.5));S.mp=st.mp;blog(`¡Nivel ${S.lv}! Cam se siente más fuerte.`);sfx('lvl');bUpd(b);await wait(1100);for(const o of newMoves()){blog(learnText(o));await wait(1500)}}
      else{blog(`+${e.exp} de experiencia.`);await wait(700)}}}
  if(outcome==='win')sfx('win');if(cfg.after)music(cfg.after);else if(prevMus&&!cfg.keepMusic)music(prevMus);
  running=false;hud.hidden=true;cv.hidden=true;acts.replaceChildren();const op=$('#ord');op&&op.remove();X.clearRect(0,0,320,180);save();
  return outcome==='win';
}
function dmgRange(b,m){const st=stats(),e=b.e,nh=m.hits||1;
  const pAtk=(m.kind==='mag'?st.mag:st.atk)*Math.max(.5,stage$(-b.ps.atkDown));
  const eDef=m.ec?0:e.def*(m.kind==='mag'?.5:1)*Math.max(.4,stage$(-b.es.defDown));
  const w=e.weak&&e.weak===m.kind?1.4:1,base=atk=>Math.max(1,Math.round(Math.max(1,Math.round(atk))*w));
  return [base((pAtk*m.pow-eDef*.6)*.9*defMul(b.es))*nh,base((pAtk*m.pow-eDef*.6)*1.1*defMul(b.es))*nh]}
function ordPanel(b){let el=$('#ord');if(el)el.remove();el=document.createElement('div');el.id='ord';
  const names=b.team.map(k=>CH[k].n.split(' ')[0]).join(' · ');
  el.innerHTML=`<p>Órdenes a ${names}</p>`;const row=document.createElement('div');
  for(const k in ORD){const bt=document.createElement('button');bt.textContent=ORD[k];bt.dataset.k=k;if(b.order===k)bt.className='on';
    bt.onclick=ev=>{ev.stopPropagation();b.order=k;for(const x of row.children)x.className=x.dataset.k===k?'on':'';sfx('tap');blog(`Orden: ${ORD[k]}.`)};row.append(bt)}
  el.append(row);el.addEventListener('pointerdown',ev=>ev.stopPropagation());hud.append(el);
  if(G.auto&&!G.ordFixed)G.ordT=setInterval(()=>{if(!el.isConnected){clearInterval(G.ordT);return}const ks=Object.keys(ORD);const want=G.smartOrd?(b.chg?'guard':S.hp<stats().hp*.45?'heal':'atk'):null;const i=want?ks.indexOf(want):Math.random()*ks.length|0;if(b.order!==ks[i])row.children[i].click()},40)}
async function allyAct(b,k){const A=allyDef(k),st=stats(),e=b.e,lv=S.lv;if(!A)return;
  const bonus=((S.aff[k]||0)>=15?1.25:1)*(tecOn(k)?1.2:1),EX=696,EY=270,PX=240,PY=300,nm=CH[k].n.split(' ')[0];
  if(G.auto&&G.smartOrd)b.order=b.chg?'guard':S.hp<st.hp*.45?'heal':'atk'; // solo en pruebas automáticas
  let o=b.order;
  if(o==='libre'){o=S.hp<st.hp*.4&&b.lh!==b.turn?(b.lh=b.turn,'heal'):(k==='vanessa'||k==='felix')&&!b.es.accDown&&Math.random()<.25?'guard':'atk'}
  if(o==='heal'&&S.hp>=st.hp&&!b.ps.bleed&&!b.ps.accDown&&!b.ps.atkDown)o='atk';
  if(o==='atk'){
    const awake=(k==='vanessa'&&S.f.vAwake)||(k==='mary'&&S.f.mAwake)||(k==='alice'&&S.f.aAwake)||(k==='melanie'&&S.f.melAwake);
    const base={vanessa:10+lv*2,mary:11+lv*2,melanie:13+lv*2.2,alice:9+lv*2,felix:6+lv*1.4,corwin:12+lv*2,stephanie:12+lv*2.1,natalie:12+lv*2.1,nerea:12+lv*2.1}[k]||10+lv*2;
    const hits=k==='felix'?2:1;let tot=0;
    for(let h=0;h<hits;h++){let d=Math.max(1,Math.round((base*bonus*(awake?(k==='mary'||k==='alice'?1.6:1.7):1)-e.def*.3)*rnd(.9,1.1)));
      if(k==='alice'&&e.demon)d=Math.round(d*1.5);tot+=d}
    tot=Math.round(tot*defMul(b.es));if(b.ward)tot=Math.max(1,Math.round(tot*.5));
    b.hp-=tot;b.ehit=10;if(k==='mary'||k==='alice'||k==='stephanie'||k==='natalie'){sfx(k==='mary'?'frost':'zap');ringFx(b,232,100,A.col)}else{sfx('hit');slashFx(b,226,96,A.col)}pop(tot,EX,EY,A.col);
    let extra='';
    if(k==='vanessa'){const hh=awake?14:6;S.hp=Math.min(st.hp,S.hp+hh);extra=` y te pasa ${hh} PV`}
    if(k==='mary'&&!b.frozen&&Math.random()<(S.f.mAwake?.4:.25)){b.frozen=true;extra=' ¡y lo congela!'}
    if((k==='stephanie'||k==='natalie')&&b.hp>0&&!b.es.bleed&&Math.random()<.25){b.es.bleed=3;extra=k==='natalie'?' ¡y lo envuelve en llama negra!':' ¡y lo deja ardiendo!'}
    bUpd(b);await say2(`${nm}: ${A.atk}. ${tot} de daño${extra}.`,850)}
  else if(o==='heal'){
    const pc={vanessa:.2,mary:.15,melanie:.12,alice:S.f.aAwake?.36:.28,felix:.18,corwin:.1,stephanie:.16,natalie:.14,nerea:.16}[k]??.14;
    const h=Math.round(st.hp*pc*bonus);S.hp=Math.min(st.hp,S.hp+h);b.ps.bleed=0;if(k==='alice'){b.ps.accDown=0;b.ps.atkDown=0;b.ps.defDown=0}
    sfx('heal');ringFx(b,80,100,A.col);pop('+'+h,PX,PY,'#7bff9a');bUpd(b);await say2(`${nm}: ${A.heal}. +${h} PV${k==='alice'?' y te limpia los males':''}.`,850)}
  else{
    if(k==='vanessa'||k==='felix'){if(b.es.accDown<2){b.es.accDown=(b.es.accDown||0)+1;ringFx(b,232,100,A.col);sfx('whoosh');bUpd(b);await say2(`${nm}: ${A.guard}. Baja la precisión de ${e.n}.`,850)}else{b.guard=1;await say2(`${nm} se pone delante de ti.`,700)}}
    else if(k==='mary'&&Math.random()<.5){b.frozen=true;sfx('frost');ringFx(b,232,100,A.col);await say2(`${nm}: ${A.guard}. ¡${e.n} queda congelado!`,850)}
    else{b.guard=1;sfx('frost');ringFx(b,80,100,A.col);await say2(`${nm}: ${A.guard}. El próximo golpe te hará la mitad.`,850)}}
}
function pickAction(b){
  const st=stats();
  const mv=k=>{const m=MOVES[k],[lo,hi]=dmgRange(b,m);return{k,t:m.n,d:`Daño ${lo===hi?lo:lo+'–'+hi} · Prec. ${m.acc}%${m.pm?' · '+m.pm+' PM':''}`,e:m.d,dis:m.pm>S.mp||(b.noMag&&m.kind==='mag'),cls:'mv '+m.kind}};
  const cm=camMoves(),slot={estocada:cm[0],barrido:cm[1],rayo:cm[2],carga:cm[3]};
  const m0=mv(slot.estocada);if(vDrain()){m0.e=`${m0.e} · Roba ${Math.round(vDrain()*100)}% del daño en vida`}
  const list=[m0,mv(slot.rayo),mv(slot.barrido),mv(slot.carga),{k:'pot',t:'Poción',d:b.noPot?'Prohibida en este duelo':`Quedan ${S.pot}`,e:'Cura y quita sangrado',dis:b.noPot||S.pot<1||S.hp>=st.hp,cls:'it'}];
  let ek=S.f.eclTotal?'eclTotal':S.f.lanza==='apolo'?'mediodia':S.f.lanza==='eclipse'?'eclipse2':'eclipse';
  const TR=trfOn()&&!S.f.eclTotal&&!b.noMag&&!(b.cfg&&b.cfg.noEc);
  if(TR&&b.trf&&!S.f.eclTotal)ek='luzSol';
  if((S.eclipse||S.f.lanza==='apolo')&&!b.noMag&&!(b.cfg&&b.cfg.noEc))list.push(Object.assign(mv(ek),{cls:'mv ec'}));
  if(TR&&!b.trf){const left=TRF_TURNOS-b.turn;list.push({k:'trf',t:'Solar Eclipse',d:left>0?`Listo en ${left} turno${left>1?'s':''}`:'¡Listo!',e:'Transformarse',dis:left>0,cls:'mv trf'})}
  acts.classList.toggle('hastrf',!!(TR&&!b.trf));
  for(const o of (b.cfg&&b.cfg.extra)||[]){if(o.cond&&!o.cond(b))continue;const used=(b.xUsed||{})[o.k]||0;list.push({k:'x:'+o.k,t:o.t,d:o.d,e:o.e,dis:(o.once&&used>0)||(o.dis&&o.dis(b)),cls:'it'})}
  return new Promise(res=>{
    acts.replaceChildren(...list.map(o=>{const bt=document.createElement('button');bt.className=o.cls||'';bt.disabled=!!o.dis;bt.innerHTML=`${o.t}<small>${o.d}</small><em>${o.e}</em>`;bt.onclick=ev=>{ev.stopPropagation();acts.replaceChildren();res(o.k)};return bt}));
    if(G.auto)setTimeout(()=>{let k=slot.estocada;const xa=b.cfg&&b.cfg.autoX&&b.cfg.autoX(b);if(xa){const bx=[...acts.children][list.findIndex(o=>o.k==='x:'+xa)];if(bx&&!bx.disabled){bx.click();return}}
      if((S.hp<st.hp*.35||(b.chg&&S.hp<st.hp*.5))&&S.pot>0&&!b.noPot)k='pot';else if((S.eclipse||S.f.lanza==='apolo')&&!(b.cfg&&b.cfg.noEc)&&!G.noEc&&!b.noMag&&S.hp>st.hp*.3&&(b.chg||b.ward||(S.hp>st.hp*.55&&b.lastEc!==b.turn-1&&(b.e.tierK==='boss'||b.e.tierK==='duel')))){k=ek;b.lastEc=b.turn}else if(S.f.lanza==='apolo'&&(b.ward||b.chg)&&S.mp>=4)k=slot.barrido;else if(!b.es.atkDown&&b.turn===0)k=slot.barrido;else if(S.mp>=MOVES[slot.rayo].pm&&!b.noMag)k=slot.rayo;else if(S.hp>st.hp*.6)k=slot.carga;
      if(k!=='pot'&&TR&&!b.trf&&b.turn>=TRF_TURNOS)k='trf';
      const bt=[...acts.children][list.findIndex(o=>o.k===k)];bt&&!bt.disabled?bt.click():acts.children[0].click()},0);
  });
}
async function fightUntilWin(cfg,retryText='Cam cae de rodillas. Respira. Se levanta otra vez.'){
  let lost=0;for(;;){const ok=await battle(cfg);if(ok)return true;await N(retryText);const i=await choose(['Reintentar el combate']);heal();
    if(cfg.mercy&&lost<4){lost++;cfg=Object.assign({},cfg,{atkMul:(cfg.atkMul||1)*.94});if(lost===2)toast('Cam ya conoce sus golpes: el rival pega un poco menos',2600)}}
}

// ================= HISTORIA =================
async function c0(){
  music('triste');
  await black(['Hace diez años, el cielo de Solmira se partió en dos.','Lo llamaron la Noche de Ceniza. Una grieta negra sobre la capital, criaturas hechas de hollín y relámpagos de un color que nadie había visto nunca.','Relámpagos negros.','Trescientas doce personas murieron antes del amanecer.']);
  await black(['El tribunal necesitaba un nombre. Eligió el de Aldric Drake, la Lanza Tormenta, héroe de tres guerras.','Lo ejecutaron en la plaza de la catedral. No dijo una sola palabra en su defensa.','A su familia le quitaron el título, las tierras y el derecho a levantar la cabeza.','A su hijo le dejaron una lanza rota.']);
  await black(['LANZA DEL ECLIPSE','Prólogo · La herencia de los Drake'],'big',1);
}
async function c1(){
  music('casa');
  await bg('casa');
  await N('Barrio de las Goteras. Diez años después.');
  await N('Gotea. Siempre gotea. Cam lleva despierto desde antes del alba, sentado en el borde de la cama, mirando la lanza colgada en la pared.');
  await say('yvel','(tose) ¿Cam? ¿Ya es hoy?');
  await say('cam','Ya es hoy. Duérmete otro rato, Yvel.');
  await N('Yvel tiene doce años. Desde el invierno tose un polvo gris, fino como ceniza. En el barrio lo llaman veta gris. Los sanadores de la academia lo llaman de otra forma, pero cobran por decirlo.');
  await say('mama','Te dejé pan. Y esto.');
  await N('Una bolsa con monedas. Demasiadas. Cam no pregunta qué vendió. Ya no queda casi nada en la casa que se pueda vender.');
  await say('mama','Escúchame bien. Allá arriba no digas tu apellido si no te lo preguntan. Y si te lo preguntan...');
  await say('cam','Lo digo con la frente en alto.');
  await say('mama','Lo dices rápido y miras al suelo. La frente en alto fue lo que mató a tu padre.');
  await N('Cam descuelga la lanza. El asta está partida en dos y amarrada con alambre de cobre. La punta tiene una mella negra que ningún herrero supo explicar.');
  await N('Cuando la toca, el alambre zumba. Siempre zumba. Como si algo adentro estuviera despierto.');
  await say('yvel','Cam... ¿vas a volver?');
  const i=await choose(['«Voy a volver con tu cura.»','«Voy a volver con nuestro apellido limpio.»','«Voy a volver. Y nadie nos va a volver a mirar por debajo.»']);
  S.f.motive=['cura','nombre','orgullo'][i];
  if(i===0)await say('yvel','Las curas de la academia cuestan más que esta casa. Pero tú siempre fuiste malo para las cuentas.');
  if(i===1)await say('yvel','Mamá dice que papá decía que un apellido es solo una palabra. Luego lo mataron por una palabra. Así que ten cuidado.');
  if(i===2)await say('yvel','Mamá va a decir que eso es justo lo que no tienes que hacer. Yo digo que lo hagas.');
  await say('yvel','Entonces gana. Aunque sea feo.');
  await N('Cam sale a la calle con la lanza al hombro. A sus espaldas, Yvel vuelve a toser. Él no se da la vuelta. Si se da la vuelta, no se va.');
}
async function c2(){
  music('academia');
  await bg('porton');
  await N('Academia Arcana de Solmira. El examen de ingreso se hace una vez al año. Se presentan cuatrocientos aspirantes. La Clase Superior recibe a doce.');
  await N('Los carruajes de las casas nobles llenan la avenida. Cam llegó caminando, con barro hasta las rodillas.');
  await say('noble','¿Qué traes ahí, una lanza o un palo de escoba?');
  await say('noble2','Mira el escudo de la capa. Un dragón descosido. ¿Ese no es...?');
  await say('noble','Drake. El hijo del carnicero de la Noche de Ceniza. ¿Quién te soltó de la perrera?');
  const i=await choose(['Ignorarlos y seguir subiendo','«Mi padre peleó tres guerras para que tu familia pudiera comprarse ese broche.»']);
  if(i===1){S.f.talkback=1;await say('noble','¿Qué dijiste, rata?')}
  else await say('noble','Ni siquiera te atreves a contestar. De tal palo...');
  shake();sfx('hit');
  await N('Un empujón. La escalinata está mojada. Cam cae de espaldas y se lleva a alguien en la caída.');
  await N('La carta de admisión se le escapa de la mano y cae en un charco. La tinta empieza a correrse.');
  flash();sfx('zap');
  await N('Entonces el agua se congela. De golpe. Un cristal perfecto alrededor del papel.');
  await splash('mary','Aspirante · Magia de escarcha');
  await say('mary','Tu carta. Si la tinta se corre, no te dejan entrar. Sería una forma muy tonta de perder.');
  await say('cam','Gracias. Y perdón, te tumbé.');
  await say('mary','No me tumbaste. Me empujaste un poco. Hay diferencia.');
  await N('Se levanta sin aceptar la mano que él le ofrece. Mira al del broche. El aire alrededor de ella baja diez grados.');
  await say('mary','Si vuelves a empujar a alguien en esta escalinata, lo próximo que congele no va a ser un charco.');
  await N('El noble se va rápido, fingiendo que no tiene prisa. Mary le devuelve la carta a Cam. Lee el nombre. Algo se le cierra en la cara, como una puerta.');
  await say('mary','...Drake.');
  const j=await choose(['«Si tienes algo que decir, dilo de frente.»','«Gracias por lo de la carta. En serio.»','No decir nada']);
  if(j===0){aff('mary',6);await say('mary','Bien. De frente: mi madre murió la Noche de Ceniza. No es tu culpa. Pero tampoco me pidas que me alegre de verte.')}
  if(j===1){aff('mary',10);await say('mary','No lo hice por ti. Lo hice porque odio que ganen los imbéciles.');await say('mary','Mi madre murió la Noche de Ceniza. No es tu culpa. Pero dame tiempo.')}
  if(j===2){await say('mary','Mi madre murió la Noche de Ceniza. Así que, por favor, sigue así. Callado y lejos de mí.')}
  await N('Se va sin mirar atrás. El charco congelado tarda horas en derretirse.');
}
async function c3(){
  music('academia');
  await bg('salon');
  await N('Salón del Examen. Cuatrocientos aspirantes en las gradas. En el centro, el Cristal de Medida flota sobre su pedestal y zumba como una colmena.');
  await say('vale','Aspirantes. Soy Morwen Vale, directora de esta academia.');
  await say('vale','Tres pruebas: Pulso, Bosque y Duelo. Los doce mejores entran a la Clase Superior. Los demás vuelven a casa.');
  await say('vale','Los muertos también vuelven a casa, pero en caja. Todos firmaron que lo entendían.');
  await N('Nadie se ríe. Nadie sabe si es un chiste.');
  await say('ex','Prueba del Pulso. Pongan la mano en el cristal y suelten el maná a ritmo. El cristal no miente.');
  await N('Mary Jace: noventa y ocho. Durante un segundo, el salón entero se queda en silencio. Luego empiezan los murmullos.');
  await N('Una chica de cabello negro con mechas rojas retira la mano antes de tiempo. El cristal marca ochenta y ocho... y por un instante se tiñe de rojo sangre. Nadie más parece notarlo.');
  await N('Una pelirroja con armadura de plata pasa al frente. Noventa y cuatro. Los Ashcroft de la tribuna aplauden como si fuera obvio.');
  await say('ex','Siguiente. Cam... Drake.');
  await N('El murmullo cambia de tono. Cam baja las gradas. A cada paso, el alambre de la lanza zumba más fuerte, como si el cristal lo llamara.');
  shake();sfx('zap');
  await N('Y entonces el alambre revienta. La punta rota sale disparada, gira en el aire y corta limpia la cinta que sujeta el pelo de la pelirroja.');
  await N('El cabello rojo le cae suelto sobre los hombros. La punta se clava en el suelo, a dos centímetros de su bota.');
  await splash('melanie','Aspirante · Casa Ashcroft de la Espada');
  await say('melanie','...¿Tienes idea de lo que acabas de hacer?');
  await say('cam','Fue el alambre. Lo siento, de verdad.');
  await say('melanie','En mi casa, cortarle la cinta a un Ashcroft es un desafío a duelo. Mi bisabuelo se lo hizo a un rey.');
  await say('melanie','Y tú eres el hijo de Aldric Drake. Mi padre fue quien lo arrestó.');
  const i=await choose(['«Entonces acepto el duelo.»','«No quiero pelear contigo. Fue un accidente.»','«Tu padre arrestó a un inocente.»']);
  if(i===0){aff('melanie',6);await say('melanie','Por lo menos no lloras. Algo es algo.')}
  if(i===1){await say('melanie','No me importa lo que quieras. Me importa lo que hiciste.')}
  if(i===2){aff('melanie',10);S.f.melFire=1;await say('melanie','...Eso lo vamos a decidir con acero. No con palabras.')}
  await say('melanie','Tercera prueba. Voy a pedir que me toque contigo. No te mueras antes.');
  await N('Cam amarra la punta otra vez con lo que queda del alambre. Le tiemblan un poco las manos. Pone la palma sobre el cristal.');
  music('prueba');
  const r=await pulseGame();
  music('academia');
  S.pulse=r.score;
  if(r.hits>=4)await N('El cristal sube, sube... y por un instante se apaga. Negro. Una fracción de segundo. Luego vuelve a brillar azul, como si nada.');
  else await N('El cristal sube a tirones, como un corazón enfermo. En el último pulso se apaga un instante. Negro. Luego vuelve a brillar azul, como si nada.');
  await say('ex',`Drake... ${numero(r.score)}. El cristal tuvo un fallo de lectura al final. Lo corrijo y pasa.`);
  await say('vale','No corrija nada. Anote la lectura original.');
  await N('La directora no dice nada más. Pero no deja de mirarlo hasta que vuelve a su sitio.');
}
function numero(n){const u=['','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve'],d={3:'treinta',4:'cuarenta',5:'cincuenta',6:'sesenta',7:'setenta'};const t=Math.floor(n/10),r=n%10;return d[t]+(r?' y '+u[r]:'')}
async function c4(){
  music('cuarto');
  await bg('corredor');
  await N('Galería de las Velas. Fuera del salón, los aspirantes heridos esperan turno con los sanadores.');
  await N('A Cam le sangran las palmas. El alambre de cobre se le clavó en la piel cuando reventó.');
  await splash('alice','Aspirante · Sanadora de la Orden de la Luz');
  await say('alice','Te sangran las manos. Dámelas. No muerdo.');
  sfx('heal');
  await N('La luz dorada le entra en la piel, tibia. Y por un segundo, de la herida brota una chispa negra que muerde la luz como un animal.');
  await say('alice','...Eso no lo había visto nunca. Y he curado cosas muy feas.');
  await say('alice','Tú eres Cam Drake. Lo dijeron en voz alta en el salón.');
  await say('alice','La Orden de la Luz puso su sello al lado del sello del rey en la sentencia de tu padre. Yo tenía nueve años. Vi la ejecución desde el balcón de la catedral.');
  const i=await choose(['«¿Y qué viste?»','«No necesito que me pidas perdón.»','«Entonces tu Orden me debe algo.»']);
  if(i===0){aff('alice',10);S.f.askAlice=1;await say('alice','Que no se defendió. Que miró al cielo todo el tiempo, como si esperara que algo bajara a buscarlo.');await say('alice','Nunca se lo he dicho a nadie. No sé por qué te lo digo a ti.')}
  if(i===1){aff('alice',4);await say('alice','No te lo estoy pidiendo. Te estoy curando. Son cosas distintas.')}
  if(i===2){aff('alice',6);await say('alice','Sí. Te lo debe. Y yo pago las deudas de mi casa, aunque nadie más lo haga.')}
  await say('alice','Ten cuidado esta noche en el bosque. Este año pusieron algo distinto ahí. Lo oí en la capilla. Nadie quiso decirme qué.');
}
async function c5(){
  music('bosque');
  await bg('bosque');
  await N('Prueba del Bosque. Medianoche.');
  await say('ex','Traigan tres sellos de runa y salgan por el arco del norte antes del alba. Si gritan, nadie va a ir. Ese es justamente el punto.');
  await N('Cam entra entre los árboles. Detrás de él, las antorchas del campamento se apagan una por una.');
  heal();save();
  toast('Muévete con la cruceta. Busca 3 sellos dorados. Las sombras te atacan si te tocan.',4200);
  await forest({
    fight:async k=>{const ok=await battle({foe:k,where:'forest',after:'bosque'});if(!ok){heal();await N('Todo se vuelve negro. Cam despierta junto a un tronco, con la boca llena de tierra. Sigue vivo. Por ahora.');hideText()}return ok},
    vanessa:vanessaScene
  });
  await bg('bosque','');
  await N('Cam sale del bosque con la primera luz. Le tiemblan las piernas. Tiene tres sellos en la bolsa y sangre seca en la palma.');
  await say('ex','Drake. Tercer lugar en tiempo. Qué raro.');
  await N('Lo dice como si fuera una acusación.');
}
async function vanessaScene(){
  music('tension');
  shake();sfx('big');
  await N('El borde del barranco cede bajo sus botas. Cam cae entre la niebla, rebota contra una raíz y aterriza de espaldas en el fondo.');
  await N('Abajo, entre la niebla, alguien respira mal.');
  await splash('vanessa','Aspirante · ???');
  await N('Una chica de cabello negro y mechas rojas, con el tobillo atrapado en un cepo. El metal humea contra su piel. Plata.');
  await say('vanessa','No te acerques. Lo digo por ti.');
  await N('Cuando habla, se le ven los colmillos. No muy grandes. Lo suficiente.');
  await say('vanessa','Sí. Eso. Semi vampira. Si le cuentas a un examinador, me expulsan y a mi familia la queman en una plaza. Así que piénsalo rápido, Drake.');
  await say('cam','¿Cómo sabes mi nombre?');
  await say('vanessa','Todo el mundo sabe tu nombre. Es el deporte favorito de los nobles.');
  const i=await choose(['Abrir el cepo con la lanza, sin preguntar nada','Preguntarle primero quién puso la trampa']);
  if(i===0){aff('vanessa',6);await N('Cam mete el asta entre los dientes del cepo y empuja hasta que algo cruje. Ella saca el pie con un siseo.')}
  else{await say('vanessa','¿Quién crees? Alguien que sabía que yo iba a pasar por aquí. Ahora ábrelo, por favor. Me está quemando el hueso.');await N('Cam mete el asta entre los dientes del cepo y empuja hasta que algo cruje.')}
  await say('vanessa','Llevo dos días sin... no importa. No importa.');
  await N('Está pálida incluso para alguien que no ve el sol. Le tiemblan las manos.');
  const j=await choose(['Cortarse la palma y ofrecerle sangre','Vendarle el tobillo y quedarse con ella hasta que pueda caminar']);
  if(j===0){aff('vanessa',20);S.f.blood=1;
    await say('vanessa','...¿Estás loco? ¿Sabes lo que me estás ofreciendo?');
    await N('Ella duda mucho tiempo. Después bebe, muy poco, con los ojos cerrados. Cuando los abre, son del color del vino.');
    await say('vanessa','Tu sangre sabe a tormenta. Y a algo más. Algo que no debería estar vivo.');
    await say('vanessa','Eres un idiota, Drake. Nadie me había ofrecido nada sin pedirme algo a cambio.')}
  else{aff('vanessa',10);await N('Cam le venda el tobillo con un trozo de su capa. Se sienta a su lado, de espaldas, sin decir nada.');await say('vanessa','No me mires así. No necesito lástima. ...Pero gracias por no irte.')}
  await say('vanessa','Mira el cepo. Mira bien.');
  await N('En la base del metal, grabado con cuidado: el sello de la academia. La corona y la estrella.');
  await say('vanessa','Alguien de adentro está poniendo trampas de plata. Para una semi vampira. O para cualquiera que la encuentre.');
  S.seals=Math.min(3,S.seals+1);sfx('ok');
  await say('vanessa','Toma. Encontré este sello antes de caer. Considéralo un pago. Y no me lo vuelvas a mencionar nunca.');
  await say('vanessa','Sube tú primero. Si nos ven juntos, van a hacer preguntas.');
  toast(`Sello de runa ${S.seals}/3`);save();hideText();music('bosque');
}
async function c6(){
  music('academia');
  await bg('salon');
  await N('Al mediodía, el salón ya no parece un salón. Parece una arena. Las gradas están llenas hasta el techo.');
  await say('vale','Tercera prueba: el Duelo. La aspirante Ashcroft pidió rival. Es la primera vez en cuarenta años que un Ashcroft elige a quién enfrentar.');
  await say('vale','Pidió a Drake.');
  await N('El rugido de las gradas le pega a Cam en el pecho como un golpe.');
  await say('melanie','Pelea en serio, Drake. Si me dejas ganar, te mato yo misma después.');
  await say('cam','No pensaba dejarte ganar.');
  await say('melanie','Bien. Por fin dices algo que me gusta.');
  heal();
  toast('Mira lo que va a hacer: cuando prepare un golpe fuerte, usa Guardia.',4200);
  await fightUntilWin({foe:'melanie',where:'hall',music:'duelo',intro:'¡Melanie Ashcroft desenvaina!',after:'academia'},'Melanie baja la espada y espera. «Levántate. No hemos terminado.»');
  await N('La espada de Melanie sale volando y se clava en la madera de las gradas. Ella cae sobre una rodilla. Silencio.');
  await say('melanie','...Usaste el asta rota para cubrir el lado ciego. Eso lo hacía tu padre. Lo leí en los informes del arresto.');
  await say('melanie','¿Sabías que se dejó arrestar? Pudo haber matado a cinco Ashcroft esa mañana. No mató a ninguno.');
  if(S.f.melFire)await say('melanie','Dijiste que mi padre arrestó a un inocente. Todavía no te creo. Pero ahora tengo una duda, y te odio por eso.');
  aff('melanie',8);
  await say('melanie','Me debes una cinta, Drake. No lo olvides.');
}
async function c7(){
  music(null);
  await N('Los aplausos no alcanzan a empezar.');
  shake();sfx('big');bgEl.className='blood';flash();
  await N('Un crujido recorre el salón. El Cristal de Medida se raja de arriba abajo, y de las grietas sale una luz roja y negra.');
  await N('De las grietas cae ceniza. Y de la ceniza se levanta algo.');
  await bg('crisis');shake();sfx('big');music('jefe');
  await say('ex','¡Un Centinela de Ceniza! ¡Eso es imposible! Esas cosas solo aparecieron la Noche de...');
  shake();sfx('big');
  await N('El examinador no termina la frase. El golpe lo lanza contra las gradas y no se vuelve a mover.');
  await say('vale','Sellen las puertas. Nadie sale.');
  await N('La directora no se mueve de su palco. Ni un paso.');
  await N('Mary Jace está frente a la criatura. No huye. Tiene las manos congeladas a medio hechizo y los ojos fijos en el monstruo, como una niña de diez años mirando el cielo partirse.');
  await choose(['Correr hacia Mary']);
  await N('Cam salta las gradas, cae entre Mary y el Centinela y levanta el asta justo a tiempo. El impacto le dobla los brazos.');
  await say('mary','...No necesito que me salves.');
  await say('cam','Entonces sálvame tú a mí. Congélale las piernas.');
  await say('melanie','¡Drake! ¡Tú por la izquierda, yo voy por la derecha!');
  await say('alice','Yo los sostengo. No se mueran, que no sé resucitar.');
  await say('vanessa','Qué fastidio. Bueno. Pero que nadie me mire.');
  await bg('salon','blood');
  heal();S.pot=Math.max(S.pot,2);
  toast('Las chicas te ayudan una por una en cada turno.',3600);
  await fightUntilWin({foe:'golem',where:'hall',allies:true,music:'jefe',after:'oscuro',intro:'¡El Centinela de Ceniza ruge!',onHalf:halfEvent},'Alice te arrastra fuera del golpe. «¡Levántate, Drake! ¡Otra vez!»');
  bgEl.className='dark';
  await N('La criatura se deshace en ceniza. El silencio que queda es peor que el ruido.');
  await say('noble','Relámpago negro... ¡Igual que la Noche de Ceniza! ¡Es un Drake! ¡Fue él, él lo trajo!');
  await say('crowd','¡Asesino! ¡Que lo encierren!');
  await say('vale','Silencio.');
  await N('Una sola palabra. El salón entero obedece.');
  await say('vale','La academia decide quién es un monstruo. No ustedes.');
  await say('vale','Cam Drake. Clase Superior. Número doce.');
  await N('Cuando pasa a su lado, la directora habla tan bajo que solo él la oye.');
  await say('vale','Tu padre tenía la misma mella en la punta de la lanza. Ven a mi despacho cuando estés listo para preguntar por qué.');
}
async function halfEvent(b){
  shake();sfx('big');
  await N('El Centinela gira. No va por Cam. Va por Mary, que todavía tiene las manos levantadas.');
  await N('Cam se mete en medio. El puño de ceniza le atraviesa la guardia y lo estrella contra el pedestal. Algo se le rompe por dentro.');
  S.hp=Math.max(1,Math.round(stats().hp*.3));
  await say('mary','¡DRAKE!');
  await N('El alambre de cobre se funde. La mella de la punta se abre como un ojo.');
  flash();sfx('zap');
  await N('Y el relámpago que sale de la lanza no es violeta. Es negro.');
  await say('alice','Esa es... la chispa de tus manos.');
  await say('vanessa','Ahí está. Eso era lo que sabía tu sangre.');
  S.eclipse=true;sfx('eclipse');
  toast('Nueva técnica: ECLIPSE',3200);
  await N('Nueva técnica: Eclipse. Golpea con todo, pero cada vez le cuesta vida a Cam.');
}
async function c8(){
  music('aula');
  await bg('aula');
  await N('Aula de la Clase Superior. A la mañana siguiente.');
  await N('Sobre el pupitre número doce lo espera un uniforme doblado: azul noche, botones de plata, el escudo de Solmira bordado en el pecho. Es la primera ropa nueva que Cam estrena desde que ejecutaron a su padre.');
  await N('Se cambia en el pasillo. La camisa remendada la dobla con cuidado y la guarda en la mochila. No piensa botarla.');
  S.f.uni=true;save();
  await N('Doce pupitres. Once miradas. Las once dicen lo mismo, de formas distintas.');
  if(S.aff.mary>=14)await say('mary','Te guardé el puesto. No por ti. El otro está junto a la ventana y me da frío.');
  else await say('mary','Ese puesto estaba libre. No significa nada.');
  await say('mary','...Ayer no me moví. Me quedé quieta como una idiota. No se lo cuentes a nadie.');
  if(S.f.blood)await say('vanessa','Mientras no le cuentes a nadie lo del barranco, Drake, tú y yo estamos bien. Y tu sangre sigue siendo un problema. Para mí.');
  else await say('vanessa','No me saludes en público. En privado, tampoco mucho.');
  await say('melanie','Mi cinta. No creas que se me olvidó.');
  if(S.f.askAlice)await say('alice','Le pedí a la Orden los archivos del juicio de tu padre. Me dijeron que no existen. Eso es raro, ¿no? Un juicio sin papeles.');
  else await say('alice','Recé por ti anoche. No pongas esa cara, es lo único gratis que tengo.');
  await N('En el bolsillo, Cam lleva una carta que le llegó al amanecer. La letra es torcida y la tinta está corrida por las lágrimas o por la lluvia.');
  const m=S.f.motive;
  await say('yvel',m==='cura'?'«Hoy tosí menos. Mamá dice que es por la noticia. Yo digo que es porque me prometiste algo. Cumple.»':m==='nombre'?'«Hoy una vecina nos saludó por el apellido. Mamá lloró. Yo no, porque soy fuerte. Bueno, un poquito.»':'«Dicen que el hijo de los Drake hizo temblar la academia. Mamá dice que no te metas en problemas. Yo digo que no pares.»');
}
async function c9(){
  music('misterio');
  await black(['Esa misma noche. Una torre de la academia que no aparece en ningún mapa.']);
  await bg('torre','noche');music('misterio');
  await say('x1','Entró.');
  await say('x2','Con el relámpago negro, delante de cuatrocientos testigos. Mejor de lo planeado.');
  await say('x1','El cristal casi mata a la chica Jace.');
  await say('x2','Casi. Los instrumentos hay que probarlos antes de usarlos.');
  await say('x1','¿Y el chico?');
  await say('x2','El chico es la lanza. Y una lanza no pregunta quién la empuña.');
  await black(['FIN DEL PRÓLOGO','Sigue · Acto 1: Sangre a medias'],'big',1);
  const a=S.aff;
  await black([`Nivel de Cam: ${S.lv}   ·   Lectura del Pulso: ${S.pulse}`,`Mary Jace ♥ ${a.mary}   ·   Alice Goddess ♥ ${a.alice}`,`Vanessa Baltimore ♥ ${a.vanessa}   ·   Melanie Ashcroft ♥ ${a.melanie}`,'Tus decisiones de hoy se recuerdan en el Acto 1.'],'',1);
}
// ================= ACTO 1 · SANGRE A MEDIAS =================
// Mapa de la cripta bajo la biblioteca (misma mecánica que el bosque)
const CRYPT={id:'cripta',pre:'cr_',theme:'crypt',need:3,hud:'Pistas',vflag:'crV',get:()=>S.f.crN||0,set:n=>{S.f.crN=n},foes:{w:'rata',s:'hueso',A:'diablillo'},map:[
'########################################',
'#P,,,,,,#,,,,,,,,,,,#####,,,,,,,,,,,,S,#',
'#,,..,,,#,,,..,,,,,,#####,,,..,,,,,,,,,#',
'#,,..,,,,,,,,..,,s,,,,,,,,,,,..,,####,,#',
'#,,..,,,#,,,,,..,,,,#####,,,,,..,,####,#',
'#,,..,,,#####,,..,,,#####,,r,,,..,,,,,,#',
'#,,..,,,#####,,,..,,,,,,,,,,,,,,..,,,,,#',
'#r,..,,,#####,,,,..,,,,w,,,,~~~,,..,,,,#',
'#,,..,,,,,,,,,,,,,..,,,,,,,,~~~,,,..,,,#',
'##,,..,,,,,w,,,,,,,..,####,,~~~,,,,..,,#',
'##,,,..,,,,,,,,,,,,,..####,,,,,,,,,,,..#',
'#S,,,,..,,,#####,,,,,..,,,,,,,s,,,,,,.,#',
'#,,,,,,..,,#####,,r,,,..,,,,,,,,,,,,,.,#',
'####,,,,..,,,,,,,,,,,,,..,,#######,,,.,#',
'####,,,,,..,,,,,,,,,,,,,,..#######,,,.,#',
'#,,,,,s,,,..,,,,####,,,,,,.V,,,,,,,,.,,#',
'#,,~~~,,,,,..,,,####,,w,,,,..,,,,,,..,,#',
'#,,~~~,,,,,,..,,,,,,,,,,,,,,..,,,,..,,,#',
'#,,,,,,,r,,,,..,,,,,,,,,,r,,,..,,..,,S,#',
'#####,,,,,,,,,..,,,,,,#####,,,....,,,,,#',
'#####,,,,,,,,,,..,,,,,#####,,,,..,,,,A,#',
'#######,,,,,,,,,......,,,,,,,,,,..,,,EE#',
'########################################']};

const A1START=10;
function a1defaults(){ // si no hay partida del prólogo
  if(S.lv<=1&&!S.done){S.lv=5;S.exp=0;S.eclipse=true;S.pot=Math.max(S.pot,3);for(const k of['mary','alice','vanessa','melanie'])S.aff[k]=Math.max(S.aff[k],10);S.f.blood=S.f.blood||0}
  S.eclipse=true;S.f.uni=true;S.aff.felix=S.aff.felix||0;S.pot=Math.max(S.pot,3);heal();save();
}
async function quiz(qs,who='grey'){let ok=0;
  for(const q of qs){await say(who,q.q);const i=await choose(q.o);
    if(i===q.a){ok++;sfx('ok');await say(who,q.good)}else{sfx('bad');await say(who,q.bad)}}
  return ok}
function gainExp(n,why){S.exp+=n;let up=false;while(S.exp>=needExp()){S.exp-=needExp();S.lv++;up=true}
  if(up){heal();const nm=newMoves();toast(`¡Nivel ${S.lv}! ${why||''}${nm.length?' · '+learnText(nm[0]):''}`,3200);sfx('lvl')}else toast(`+${n} de experiencia${why?' · '+why:''}`,2200);save()}

// ---------- 0. El mundo
async function a1c0(){
  music('triste');S.f.act=1;a1defaults();
  await black(['LANZA DEL ECLIPSE','Acto 1 · Sangre a medias'],'big',1);
  await black(['En el reino de Solmira hay tres clases de personas.','Los humanos.','Los monstruos.','Y los que están en medio.']);
  await black(['Los llaman semihumanos. Hijos de un humano y de algo que no lo era: vampiros, bestias del bosque, espíritus del agua, gente de las colinas con orejas largas.','Durante siglos vivieron en los barrios de abajo, trabajando en lo que nadie quería hacer. No los querían. Pero los necesitaban.']);
  await black(['Después de la Noche de Ceniza, el Consejo buscó culpables. Aldric Drake fue uno. Los semihumanos fueron los demás.','El Edicto de Ceniza los obliga a llevar un brazal de hierro con un número. No pueden salir de noche. No pueden tener tierras. No pueden casarse con humanos.','Si un semihumano levanta la mano contra un humano, se la cortan. Si la levanta un humano contra un semihumano, nadie anota nada.']);
  await black(['Hay cazadores que cobran por traer semihumanos sin brazal. Les dicen cazabrazales.','El Consejo paga por cabeza. Viva o no.'],'red');
}

// ---------- 1. Dormitorio
async function a1c1(){
  music('cuarto');
  await bg('dormitorio');
  await N('Torre Este de la academia, tercer piso, habitación catorce. La primera noche de Cam como alumno de la Clase Superior.');
  await N('Dos camas, dos baúles, una ventana que da a la ciudad. Una de las camas ya está ocupada por montañas de libros, mapas y lo que parece un gato disecado.');
  await splash('felix','Compañero de cuarto · Clase Superior, número once');
  await say('felix','¡Por fin! Pensé que me iban a mandar a un noble que ronca. Felix Harrow. Número once. Tú eres el doce, así que técnicamente soy tu superior.');
  await say('felix','Es broma. Bueno, un poquito no es broma.');
  await say('cam','Cam. Drake.');
  await say('felix','Sí, sí, ya sé. El del relámpago negro. Todo el mundo habla de ti. La mitad dice que eres un monstruo y la otra mitad dice que eres un monstruo útil.');
  const i=await choose(['«¿Y tú qué dices?»','«No me interesa lo que digan.»','«¿Ese gato está muerto?»']);
  if(i===0){aff('felix',8);await say('felix','Yo digo que el tipo que se metió entre Mary Jace y un Centinela de Ceniza no puede ser tan malo. Y que si eres un monstruo, prefiero estar de tu lado.')}
  if(i===1){aff('felix',3);await say('felix','Mentira. A todos nos interesa. Pero bueno, te respeto la pose.')}
  if(i===2){aff('felix',10);S.f.gato=1;await say('felix','Se llama Sir Bigotes y está disecado, que es distinto. Era de mi abuelo. Es lo único que no embargaron cuando quebró la casa Harrow.')}
  await N('Felix habla como si las palabras le sobraran. Su familia tenía barcos. Ya no tiene barcos. Tiene deudas, dice, «y un apellido que suena a dinero aunque no haya».');
  await say('felix','Dos pobres en la Clase Superior. Van a escribir canciones sobre nosotros. Canciones tristes.');
  sfx('tap');
  await N('Tocan la puerta. Entra una muchacha con una pila de sábanas limpias que casi le tapa la cara. Tiene orejas de zorro, rojizas, que se mueven cuando escucha. En la muñeca izquierda lleva un brazal de hierro con el número 0417.');
  await splash('brin','Sirvienta de la Torre Este · semihumana');
  await say('brin','Sábanas para el número doce. Y una manta extra. La directora dijo que usted viene del Barrio de las Goteras y que allá no hay mantas buenas.');
  await say('brin','Eso último no lo dijo la directora. Lo digo yo. Me llamo Brin. Si necesita algo, toque la campana dos veces. Una vez es para los nobles y no la contesto rápido.');
  const j=await choose(['«Gracias, Brin. Yo también me crié sin mantas buenas.»','«¿Por qué llevas el brazal aquí adentro? Esto es una academia.»','Darle las gracias sin mirarle el brazal']);
  if(j===0){S.f.brin=2;await say('brin','Entonces sabe lo que vale una manta. A los otros se les olvida.')}
  if(j===1){S.f.brin=3;await say('brin','Porque si me lo quito, me cuelgan. Adentro, afuera, da igual. La ley no se queda en la puerta.');await say('brin','Pero gracias por preguntar. Nadie pregunta.')}
  if(j===2){S.f.brin=1;await say('brin','...Buenas noches, número doce.')}
  await N('Brin se va. Felix espera a que sus pasos se pierdan en la escalera.');
  await say('felix','Ten cuidado con encariñarte con los sirvientes de brazal.');
  await say('cam','¿Por qué?');
  await say('felix','Porque desaparecen. El año pasado se fueron seis. Uno por luna llena, más o menos. La academia dice que se escapan. Pero yo nunca he visto a nadie escaparse dejando sus zapatos.');
  await say('felix','Y mañana empieza el profesor nuevo. Lucan Grey. Demonología y Males del Mundo. Dicen que trabajó para la Inquisición. Dicen que es guapísimo. Dicen muchas cosas.');
  await N('Esa noche Cam no duerme. Desde la ventana se ven las luces del Barrio de los Brazales, abajo, junto al río. A medianoche las apagan todas a la vez, por ley.');
}

// ---------- 2. Clase de Demonología
async function a1c2(){
  music('aula');
  await bg('aula');
  await N('Aula Norte. Primera clase del curso. Los doce de la Clase Superior y treinta alumnos de la clase general, apretados en las bancas de atrás.');
  await N('Cam ve a Vanessa sentada sola en la última fila, junto a la ventana, con guantes negros aunque no hace frío. Nadie se sienta cerca de ella. Ella hace como si lo hubiera elegido.');
  const s=await choose(['Sentarse al lado de Vanessa','Sentarse con Felix, adelante','Sentarse junto a Mary']);
  if(s===0){aff('vanessa',6);S.f.seatV=1;await say('vanessa','Hay puestos libres en todo el salón, Drake.');await say('cam','Uno menos. Este ya está ocupado.');await say('vanessa','...Haz lo que quieras. Pero no me hables durante la clase.')}
  if(s===1){aff('felix',4);await say('felix','Buena elección. Desde aquí se ve todo y el profesor no ve lo que copio.')}
  if(s===2){aff('mary',5);await say('mary','No te sientes ahí. ...Bueno, ya te sentaste. Quédate quieto y no hagas chispas.')}
  sfx('tap');
  await N('La puerta se abre. El profesor entra sin prisa. Alto, pelo gris peinado hacia atrás aunque no parece tener más de treinta y cinco años, guantes blancos, una sonrisa amable que se queda en la boca y nunca llega a los ojos.');
  await splash('grey','Profesor de Demonología y Males del Mundo');
  await say('grey','Buenos días. Soy Lucan Grey. Durante este año voy a enseñarles lo único que de verdad importa en esta academia: qué es lo que nos quiere matar, y por qué.');
  await say('grey','Presten atención. Al final de la clase les voy a hacer preguntas, y lo que respondan va a decirme mucho más que una nota.');
  toast('Presta atención: después hay examen sorpresa',3200);
  await say('grey','El mal del mundo tiene tres órdenes. Primero: los demonios. Nacen de la Grieta, la herida que se abrió en el cielo hace diez años. No tienen cuerpo propio.');
  await say('grey','Un demonio no come carne. Come hambre. Miedo, rabia, deseo, desesperación. Para cruzar a nuestro mundo necesita una puerta. Y la puerta casi siempre es una persona.');
  await say('grey','Segundo orden: los monstruos. Animales que la ceniza de la Grieta torció. Lobos, limos, gusanos de cripta. Son peligrosos, pero son honestos. Un monstruo no miente.');
  await say('grey','Tercer orden: los villanos. Humanos que eligieron el mal sabiendo lo que era. De los tres, son los únicos que se pueden juzgar. Y los únicos que se pueden perdonar.');
  await say('grey','Ahora. ¿Por qué los demonios no se debilitan con fuego, ni con acero, ni con plata?');
  await N('Silencio. El profesor sonríe.');
  await say('grey','Porque no tienen cuerpo. Lo que hiere a un demonio es la voluntad. Un relámpago, por ejemplo, es voluntad hecha luz. Por eso la magia de rayo es la que más les duele.');
  await N('Lo dice mirando a Cam. Solo un segundo.');
  await say('grey','La plata, en cambio, hiere a lo que tiene un pie en cada mundo.');
  await say('grey','Y eso nos lleva al tema que nadie quiere tocar. Los semihumanos.');
  await N('Treinta cabezas se giran hacia la última fila. Vanessa no se mueve.');
  await say('grey','Quiero ser claro: los semihumanos no son demonios. El Edicto de Ceniza es una ley cruel, y una ley cruel es casi siempre una ley tonta.');
  await say('grey','Pero la sangre de un semihumano es frontera. Una puerta entreabierta. Si un demonio busca cruzar, busca primero a quien ya vive en las dos orillas. No es culpa de ellos. Es su naturaleza. Igual que no es culpa del árbol que le caiga el rayo.');
  await say('corwin','Profesor, entonces lo prudente sería tenerlos lejos. Bien lejos. Por ejemplo, fuera de esta aula.');
  await N('Risas en las bancas de atrás. Es el del broche, el de la escalinata. Ahora tiene nombre: Corwin Hale, heredero de la casa Hale, y un pin dorado en la solapa con una mano abierta. El símbolo de la Hermandad Pura.');
  await say('grey','Señor Hale, la prudencia sin conocimiento se llama miedo. Señorita Baltimore, ¿le molestaría ayudarme?');
  await say('grey','Usted viene de una familia de boticarios. Dígale a la clase: ¿qué sabe un vampiro que un humano no sepa?');
  await N('La pregunta es amable. Es una trampa. Todos lo saben. Si Vanessa responde bien, se delata. Si responde mal, Corwin se burlará igual.');
  const i=await choose(['Responder tú antes que ella','Dejar que Vanessa responda sola','Ponerse de pie y preguntarle a Grey por qué se lo pregunta justo a ella']);
  if(i===0){S.f.greyQ='cubrir';aff('vanessa',5);
    await say('cam','Que la sangre dice más que la boca, profesor. Eso lo sabe cualquiera que haya sangrado en la calle.');
    await say('grey','Interesante respuesta, señor Drake. No le pregunté a usted, pero es interesante.');
    await say('vanessa','(en voz baja) No necesitaba que me salvaras.');await say('cam','(en voz baja) Ya sé. Lo hice igual.')}
  if(i===1){S.f.greyQ='sola';aff('vanessa',8);
    await say('vanessa','Que el miedo tiene olor, profesor. Ahora mismo, por ejemplo, el señor Hale huele muchísimo.');
    await N('La clase estalla en risas. Corwin se pone rojo. El profesor Grey aplaude dos veces, despacio.');
    await say('grey','Excelente, señorita Baltimore. Usted acaba de demostrar que el conocimiento también sirve para defenderse.');
    await say('vanessa','(a Cam, sin mirarlo) Gracias por no meterte. Casi nadie sabe no meterse.')}
  if(i===2){S.f.greyQ='retar';aff('vanessa',6);S.f.greyEye=1;
    await say('cam','¿Por qué le pregunta a ella, profesor? Hay cuarenta alumnos.');
    await say('grey','Porque su familia tiene una botica, señor Drake. ¿Por qué otra razón iba a ser?');
    await N('La sonrisa del profesor no se mueve. Pero por primera vez lo mira fijo, como se mira algo que hay que medir.');
    await say('grey','Me gusta un alumno que hace preguntas. Siga haciéndolas. Algún día le van a dar respuestas que no le gusten.')}
  await say('grey','Bien. Examen sorpresa. Sin libros. Solo lo que escucharon.');
  music('prueba');
  const ok=await quiz([
    {q:'Primera: según lo que dije, ¿de qué se alimenta un demonio?',o:['De carne fresca','De hambre: miedo, rabia, deseo','De la luz de la luna'],a:1,good:'Exacto. Un demonio come hambre. Por eso los lugares con más miseria son los que más demonios tienen.',bad:'No. Les dije que un demonio no come carne. Come hambre. Escuchen cuando hablo.'},
    {q:'Segunda: ¿qué magia hiere más a un demonio, y por qué?',o:['El fuego, porque purifica','La plata, porque es sagrada','El relámpago, porque es voluntad hecha luz'],a:2,good:'Correcto. Recuérdenlo: voluntad hecha luz.',bad:'Incorrecto. El relámpago. Es voluntad hecha luz, y un demonio no tiene cuerpo, solo voluntad.'},
    {q:'Tercera: de los tres órdenes del mal, ¿cuál es el único que se puede perdonar?',o:['Los villanos','Los monstruos','Los demonios'],a:0,good:'Sí. Los villanos. Porque eligieron. Y quien elige puede elegir otra vez.',bad:'No. Los villanos. Un monstruo no elige y un demonio no cambia. Solo un humano puede arrepentirse.'},
    {q:'Última: ¿qué hiere la plata, según esta clase?',o:['A todos los monstruos','A lo que tiene un pie en cada mundo','A los demonios sin cuerpo'],a:1,good:'Correcto. A lo que vive entre dos mundos. Tomen nota.',bad:'No. La plata hiere a lo que tiene un pie en cada mundo. Esa es la clave de casi todo.'}
  ]);
  S.f.quiz1=ok;music('aula');
  if(ok===4){await say('grey','Cuatro de cuatro, señor Drake. Usted escucha mejor de lo que aparenta. Eso es raro en un hombre que pelea.');gainExp(30,'Examen perfecto')}
  else if(ok>=2){await say('grey',`${ok} de cuatro. Aceptable. Repase.`);gainExp(15,'Examen aprobado')}
  else await say('grey','Señor Drake, en esta clase la ignorancia mata. Literalmente. Repase.');
  await N('Al salir, el profesor detiene a Vanessa en la puerta. Le dice algo al oído. Ella se queda pálida, incluso para ella.');
  const k=await choose(['Esperarla afuera y preguntarle qué le dijo','No meterse: si quiere contarlo, lo contará']);
  if(k===0){await say('vanessa','Me dijo que mi madre era una alumna brillante. Que la conoció.');await say('cam','¿Tu madre estudió aquí?');await say('vanessa','Mi madre nunca pisó esta academia, Drake. O eso me dijo mi padre toda la vida.');S.f.vMom=1;aff('vanessa',4)}
  else{await N('Vanessa pasa a su lado sin mirarlo. Pero en el pasillo, cuando nadie ve, se detiene un instante y se quita un guante. Le tiembla la mano.')}
}

// ---------- 3. El Barrio de los Brazales
async function a1c3(){
  music('ciudad');
  await bg('barrio');
  await N('Esa tarde, Cam baja a la ciudad. La academia le da a cada alumno de la Clase Superior una beca de treinta coronas al mes. Cam piensa mandarle veinticinco a su madre.');
  await N('El correo queda al otro lado del río, cruzando el Barrio de los Brazales. Calles estrechas, ropa colgada de ventana a ventana, faroles con vidrio rojo: la marca de que aquí vive gente con número.');
  await N('Se oye un grito. En la plaza del pozo, tres hombres con capas grises arrastran a un muchacho por el pelo. El chico tiene escamas en el cuello y no lleva brazal.');
  await say('cazador','¡Sin brazal después de las cuatro! Eso son cuarenta coronas, pescadito. Vivo vale cuarenta. Muerto vale veinte, pero pesa menos.');
  await N('Los vecinos cierran las ventanas. Nadie sale. En una esquina, una figura encapuchada con guantes negros da un paso adelante. Cam conoce esos guantes.');
  const i=await choose(['Meterse antes que Vanessa','Agarrar a Vanessa del brazo: «Si te ven usar magia aquí, te descubren»','Gritar que viene la guardia para distraerlos']);
  if(i===0){S.f.barrio='frente';aff('vanessa',6);
    await say('cam','Suéltenlo. Tiene doce años.');
    await say('cazador','Mira tú. Un uniforme de la academia. ¿Te perdiste, señorito? Esto es trabajo legal. Con sello del Consejo.');
    await say('cam','Y esto es una lanza. Sin sello de nadie.')}
  if(i===1){S.f.barrio='freno';aff('vanessa',2);
    await say('vanessa','Suéltame, Drake.');await say('cam','Si te ven los colmillos, la próxima que arrastren eres tú.');
    await say('vanessa','Entonces no me los van a ver. Pero no me voy a quedar mirando. Tú decides si me ayudas.');
    await N('Ella se baja la capucha hasta la nariz y camina hacia la plaza. Cam la sigue.')}
  if(i===2){S.f.barrio='truco';aff('felix',0);
    await say('cam','¡Guardia! ¡La guardia de la ciudad viene por el puente!');
    await N('Dos de los cazadores sueltan al chico y salen corriendo. El tercero, el más grande, no se mueve. Sonríe.');
    await say('cazador','La guardia no baja a este barrio, chico. Nunca. Buen intento.');
    aff('vanessa',4)}
  await N('El chico de las escamas aprovecha y escapa entre las piernas de la gente. El cazador grande desenrolla una cadena con eslabones de plata.');
  await say('vanessa','Esa cadena es para mí, no para ti. Ten cuidado.');
  await say('vanessa','Escucha: yo no sé pelear al lado de nadie. Así que dime qué hago. Rápido.');
  toast('Combate en equipo: arriba en el centro le das órdenes a Vanessa',4200);
  S.f.tutOrd=0;
  await fightUntilWin({foe:'cazador',where:'street',allies:['vanessa'],intro:'¡El cazabrazales hace girar su cadena!',after:'casa'},'Vanessa te levanta del suelo. «No te mueras en mi barrio, Drake. Qué vergüenza.»');
  await N('El cazador cae sobre el empedrado del pozo. Su cadena de plata queda tirada en el suelo, humeando donde tocó la piel de Vanessa.');
  await N('Las ventanas se abren de a poco. Una anciana con orejas largas le alcanza a Vanessa un trapo húmedo para la quemadura. Nadie dice nada. Nadie tiene que decir nada.');
  await say('vanessa','Mi casa queda aquí cerca. Vamos. Si te quedas en esta plaza, en una hora te están buscando a ti.');
  await N('La Botica Baltimore es un local angosto que huele a anís y a hierro. El padre de Vanessa es un hombre humano, flaco y callado, con las manos manchadas de tinte. Saluda a Cam con una inclinación de cabeza y vuelve a su mortero sin hacer preguntas.');
  await N('En la pared, detrás del mostrador, hay un retrato tapado con una tela negra.');
  await say('vanessa','No preguntes por el retrato.');
  const j=await choose(['No preguntar','«¿Es tu madre?»','«Tu papá no te preguntó por la quemadura.»']);
  if(j===0){aff('vanessa',6);await say('vanessa','...Gracias. Es la segunda vez hoy que no haces lo que todos hacen.')}
  if(j===1){aff('vanessa',2);S.f.vMom=1;await say('vanessa','Sí. Desapareció la Noche de Ceniza. Mi padre tapó el retrato al día siguiente. Nunca lo ha destapado.');await say('vanessa','Y hoy el profesor Grey me dijo que la conoció. Así que no, no estoy de humor.')}
  if(j===2){aff('vanessa',4);await say('vanessa','No necesita preguntar. Ha curado quemaduras de plata desde que yo tenía cinco años.');await say('vanessa','En este barrio, Drake, todos los niños con colmillos aprenden a no llorar cuando les duele algo plateado. Si lloras, te descubren.')}
  await say('vanessa','En la academia no me hables de esto. Allá yo soy la boticaria rara de la última fila. Nada más.');
  await say('vanessa','...Pero si vuelves a bajar al barrio, avísame. Hay cosas que se pueden hacer mejor con dos.');
  await N('Cam manda las veinticinco coronas a su madre. Al volver a la academia, el sol ya se escondió. El brazal 0417 de Brin está colgado en el gancho de la lavandería de la Torre Este.');
  await N('Brin no está.');
  S.f.brinGone=1;
}

// ---------- tardes libres
const FT={
  vanessa:{l:'Vanessa · Azotea de la Torre Este',bg:'azotea',cls:'',async run(v){
    if(v===1){music('triste');await N('La azotea de la Torre Este es el único lugar de la academia donde no llega el olor del incienso de la capilla. Vanessa está sentada en el borde, con las piernas colgando sobre ochenta metros de nada.');
      await say('vanessa','Si vienes a decirme que me baje del borde, te tiro yo.');
      const i=await choose(['Sentarse a su lado, en el borde','«Vengo a ver si tienes hambre. Traje pan.»','«¿Qué le dijo Grey sobre tu madre?»']);
      if(i===0){aff('vanessa',8);await say('vanessa','...Tienes vértigo. Se te nota. Y te sentaste igual.');await say('vanessa','Eres raro, Drake.')}
      if(i===1){aff('vanessa',6);await say('vanessa','Pan. Me trajo pan. Al semi vampiro.');await N('Se ríe. Es la primera vez que Cam la oye reír. Se come el pan igual, en tres mordiscos.');await say('vanessa','Sí como comida normal, ¿sabes? Lo otro es... aparte.')}
      if(i===2){aff('vanessa',3);await say('vanessa','Que mi madre fue su compañera de clase. Que era la mejor alumna de su año. Que tenía un pie en cada mundo, como yo.');await say('vanessa','Mi padre dice que mi madre llegó a Solmira cuando ya tenía veinte años y nunca aprendió a leer. Alguien me está mintiendo, Drake.')}
      await say('vanessa','Desde aquí se ve todo el barrio. Cuando era niña, pensaba que si subía lo bastante alto iba a dejar de ser de allá abajo.');
      await say('vanessa','Pero no. Solo se ve más claro de dónde eres.');}
    else{music('triste');await N('Otra vez la azotea. Esta vez Vanessa trajo dos tazas de té de la botica. Una de ellas tiene un olor raro, metálico.');
      await say('vanessa','La tuya es la normal. No preguntes por la otra.');
      await say('vanessa','Drake... ¿te puedo contar algo que no le he contado a nadie?');
      await say('vanessa','Me da miedo lo que soy. No porque los demás me odien. Eso ya lo sé manejar. Me da miedo porque cuando huelo sangre, por un segundo, no pienso. Y ese segundo es lo que todo el mundo dice que soy.');
      const i=await choose(['«Yo también tengo un segundo así. Se llama relámpago negro.»','«Un segundo no es lo que eres. Lo que eres es lo que haces después.»','Tomarle la mano sin decir nada']);
      if(i===0){aff('vanessa',8);S.f.vShare=1;await say('vanessa','...Ya. Por eso no me tienes miedo. Porque tú también te tienes miedo a ti.')}
      if(i===1){aff('vanessa',10);await say('vanessa','Eso suena a algo que diría un sacerdote. Pero viniendo de ti, no suena mal.')}
      if(i===2){aff('vanessa',12);S.f.vHand=1;await N('Ella no la aparta. Se queda mirando las luces del barrio hasta que se apagan todas a medianoche, por ley.');await say('vanessa','Tienes la mano caliente. Como una tormenta. ...No te acostumbres.')}}
  }},
  mary:{l:'Mary · Biblioteca Mayor',bg:'biblioteca',cls:'',async run(v){
    music('aula');
    if(v===1){await N('Biblioteca Mayor. Mary Jace ocupa una mesa entera con libros sobre la Noche de Ceniza. Tiene la nariz roja de frío: cuando se concentra, la temperatura baja a su alrededor.');
      await say('mary','Si vienes a pedirme apuntes, no. Si vienes a estudiar, esa silla tiene la pata coja. Esa otra no.');
      const i=await choose(['Sentarse en la silla buena y estudiar en silencio','«¿Qué buscas sobre la Noche de Ceniza?»','«Te ves cansada. ¿Dormiste?»']);
      if(i===0){aff('mary',8);await N('Estudian dos horas sin decir una palabra. Al final, Mary le desliza una hoja: los apuntes de Demonología, pasados en limpio, con letra perfecta.');await say('mary','No es un regalo. Es que escribes horrible y me da pena.')}
      if(i===1){aff('mary',5);await say('mary','La lista de muertos. Trescientos doce. Mi madre es la doscientos cuarenta.');await say('mary','Busco un patrón. Todos dicen que fue al azar. Yo no creo en el azar. Creo en las cosas que nadie quiso contar.')}
      if(i===2){aff('mary',3);await say('mary','Duermo poco desde que vi a ese Centinela. Cierro los ojos y vuelvo a tener diez años.');await say('mary','...No sé por qué te digo esto. Olvídalo.')}}
    else{await N('La biblioteca de nuevo. Esta vez Mary no está leyendo: está mirando por la ventana, con un libro cerrado en el regazo.');
      await say('mary','Encontré algo. En la lista de muertos de la Noche de Ceniza hay cuarenta y un semihumanos. Ninguno tiene la causa de muerte anotada. Ninguno tiene tumba.');
      await say('mary','Cuarenta y un cuerpos que nadie enterró. ¿Adónde se fueron, Drake?');
      const i=await choose(['«Vamos a averiguarlo. Juntos.»','«¿Por qué me lo cuentas a mí?»','«Ten cuidado con lo que preguntas aquí.»']);
      if(i===0){aff('mary',10);S.f.maryClue=1;await say('mary','No dije juntos. ...Pero no dije que no.')}
      if(i===1){aff('mary',7);S.f.maryClue=1;await say('mary','Porque tu padre también está en esa lista de culpables sin pruebas. Y porque eres el único que no me mira como a la niña que se quedó quieta.')}
      if(i===2){aff('mary',4);S.f.maryClue=1;await say('mary','Tengo cuidado desde que tenía diez años. Ya me cansé.')}}
  }},
  alice:{l:'Alice · Capilla de la Luz',bg:'capilla',cls:'',async run(v){
    music('aula');
    if(v===1){await N('La Capilla de la Luz, en el ala sur. Alice Goddess está sola, prendiendo velas una por una. Trescientas doce. Lo hace cada semana.');
      await say('alice','No te sientes en la primera banca. Es de los inquisidores. Aunque hoy no hay ninguno, la banca se acuerda.');
      const i=await choose(['Ayudarla a prender las velas','«¿Prendes una por cada muerto de la Noche de Ceniza?»','«¿Le rezas también a mi padre?»']);
      if(i===0){aff('alice',8);await N('Prenden las velas juntos. A Cam se le apagan las primeras cuatro porque las chispas de sus dedos son negras. Alice se ríe sin taparse la boca.');await say('alice','Tu fuego no sirve para rezar, Drake. Sirve para otras cosas.')}
      if(i===1){aff('alice',6);await say('alice','Sí. Y una más, aparte, que no cuenta en la lista.');await say('alice','Esa es para el hombre que miró al cielo en la plaza de la catedral. No se lo digas a la Orden.')}
      if(i===2){aff('alice',10);S.f.aliceAldric=1;await say('alice','...Sí. Todas las semanas. Desde los nueve años.');await say('alice','Es la única oración que nunca le he contado a mi confesor.')}}
    else{await N('La capilla otra vez. Alice tiene un libro de cuentas de la Orden abierto en el altar, cosa que claramente no debería tener.');
      await say('alice','La Orden de la Luz le paga a alguien de la academia doscientas coronas cada luna llena. Desde hace diez años. La partida dice «Mantenimiento del Sello».');
      await say('alice','¿Qué sello necesita mantenimiento cada luna llena, Drake?');
      const i=await choose(['«Los sirvientes desaparecen cada luna llena.»','«¿Robaste ese libro?»','«Esto es peligroso para ti. Dámelo a mí.»']);
      if(i===0){aff('alice',8);S.f.aliceClue=1;await N('Alice cierra el libro muy despacio.');await say('alice','Dios mío.')}
      if(i===1){aff('alice',6);S.f.aliceClue=1;await say('alice','Lo tomé prestado sin pedirlo. Es distinto. La Luz entiende de matices.')}
      if(i===2){aff('alice',4);S.f.aliceClue=1;await say('alice','No. Soy una santa, no una inútil. Lo vamos a cargar los dos.')}}
  }},
  melanie:{l:'Melanie · Patio de Armas',bg:'patio',cls:'',async run(v){
    music('prueba');
    if(v===1){await N('Patio de Armas, al atardecer. Melanie Ashcroft lleva tres horas golpeando un poste de madera. Ya no tiene poste. Tiene astillas.');
      await say('melanie','Drake. ¿Vienes a pagarme la cinta?');
      const i=await choose(['Sacar una cinta azul que compraste en el mercado','«Vengo a entrenar contigo.»','«Vengo a ver si sigues enojada.»']);
      if(i===0){aff('melanie',12);S.f.cinta=1;await N('Melanie mira la cinta un rato largo. Es barata. Es del color exacto del escudo Ashcroft.');await say('melanie','...¿Cómo sabías el color?');await say('cam','Te miré el escudo durante todo el duelo. Era eso o mirarte la espada.');await say('melanie','Idiota. ...Me la quedo.')}
      if(i===1){aff('melanie',8);await N('Entrenan hasta que oscurece. Ella le corrige la postura cinco veces, cada vez más cerca, cada vez más enojada de que él aprenda rápido.');await say('melanie','Mañana otra vez. No es una invitación. Es una orden.')}
      if(i===2){aff('melanie',4);await say('melanie','Siempre estoy enojada, Drake. Es mi estado natural. No te lo tomes como algo personal.')}}
    else{await N('El patio otra vez. Melanie no entrena. Está sentada contra el muro con una carta arrugada en la mano.');
      await say('melanie','Mi padre me escribió. Dice que me aleje de ti. Que los Drake traen ruina. Que si no lo hago, me saca de la academia.');
      const i=await choose(['«Entonces aléjate. No quiero que pierdas esto por mí.»','«¿Y tú qué quieres hacer?»','«Tu padre arrestó al mío. Ahora quiere que nos arreste a los dos.»']);
      if(i===0){aff('melanie',6);await say('melanie','No me digas qué hacer. Ni tú, ni él. Ya estoy harta de los hombres que deciden por mí.')}
      if(i===1){aff('melanie',12);S.f.melChoice=1;await say('melanie','...Nadie me había preguntado eso. Nunca.');await say('melanie','Quiero saber la verdad sobre tu padre. Y quiero ganarte un duelo limpio algún día. Las dos cosas. En ese orden.')}
      if(i===2){aff('melanie',8);await say('melanie','...Sí. Eso pensé yo también. Y por eso no le voy a hacer caso.')}}
  }},
  felix:{l:'Felix · Dormitorio',bg:'dormitorio',cls:'',async run(v){
    music('cuarto');
    if(v===1){await N('Habitación catorce. Felix tiene el piso cubierto de cartas de juego y un mapa de la academia lleno de anotaciones.');
      await say('felix','¿Sabías que hay tres escaleras en esta academia que no llevan a ningún lado? Yo las cuento. Me relaja.');
      const i=await choose(['Jugar a las cartas con él','«¿Por qué tienes un mapa de la academia?»','«¿Cómo quebró la casa Harrow?»']);
      if(i===0){aff('felix',8);await N('Felix pierde tres partidas seguidas. Hace trampa en la cuarta y la pierde igual.');await say('felix','Eres el primero que me gana sin hacer trampa. Me caes bien. Me caes fatal. Las dos cosas.')}
      if(i===1){aff('felix',5);S.f.felMap=1;await say('felix','Porque me gusta saber por dónde se sale de los sitios. Mi papá no sabía. Por eso se hundió con el último barco.')}
      if(i===2){aff('felix',8);await say('felix','Mi padre le debía plata a la gente equivocada. Los barcos se hundieron uno por uno. Ninguno en una tormenta.');await say('felix','Ahora alguien compró las deudas. No sé quién. Me llegan cartas sin firma.')}}
    else{await N('Felix está despierto a las tres de la mañana, sentado en la cama, escribiendo en una libreta que tapa en cuanto Cam se mueve.');
      await say('felix','Insomnio. Escribo poemas. Son malísimos. No los leas.');
      const i=await choose(['«Léeme uno.»','«Felix, ¿estás bien?»','Hacerse el dormido']);
      if(i===0){aff('felix',6);await say('felix','«Había una vez un barco / que se hundió sin hacer ruido / y el que lo hundió sonreía / con guantes blancos y el pelo gris.»');await say('felix','...Te dije que eran malísimos.')}
      if(i===1){aff('felix',8);await say('felix','Sí. No. Más o menos. Si algún día hago algo muy estúpido, Cam, acuérdate de que te gané a las cartas una vez. Bueno, no, nunca te gané. Acuérdate de que lo intenté.')}
      if(i===2){S.f.felSpy=1;await N('Felix escribe un rato más. Luego arranca la hoja, la dobla en cuatro y la mete dentro del forro de su capa.')}}
  }}
};
async function freeTime(n){
  S.f.ft=S.f.ft||{};
  await bg('corredor','gold');music('academia');
  await N(n===1?'Pasan los días. Las clases empiezan a tener ritmo, y la academia empieza a tener rumores.':n===2?'Otra tarde libre. En los pasillos, nadie habla de Brin. Es como si nunca hubiera existido.':'Última tarde antes de la luna llena. Cam tiene la sensación de que después de esta noche nada va a ser igual.');
  await N('Tarde libre. ¿Con quién pasa Cam la tarde?');
  const keys=Object.keys(FT);
  const i=await choose(keys.map(k=>FT[k].l+((S.f.ft[k]||0)>=2?' (ya la conoces bien)':'')));
  const k=keys[i];S.f.ft[k]=(S.f.ft[k]||0)+1;
  await bg(FT[k].bg,FT[k].cls);
  const v=S.f.ft[k];
  if(v<=2)await FT[k].run(v);
  else{await N(k==='felix'?'Felix y Cam juegan a las cartas hasta tarde. No hablan de nada importante, y eso, a veces, es lo más importante.':`Cam pasa la tarde con ${CH[k].n}. No pasa nada especial. Y por eso mismo, se siente especial.`);aff(k,4)}
  S.f.lastFT=k;save();
}
async function a1ft1(){await freeTime(1)}
async function a1ft2(){await freeTime(2)}
async function a1ft3(){await freeTime(3)}

// ---------- 4. Combate práctico + Corwin
async function a1c4(){
  music('academia');
  await bg('patio');
  await N('Patio de Armas. Clase de Combate Práctico. El instructor es el mismo examinador de la prueba de ingreso. Sobrevivió al Centinela: tiene el brazo derecho en cabestrillo y un humor peor que antes.');
  await say('ex','Hoy, combate en pareja. Afuera nadie pelea solo, y el que pelea solo, muere solo. Elijan compañero. Rápido.');
  const opts=[['vanessa','Vanessa'],['mary','Mary'],['alice','Alice'],['melanie','Melanie'],['felix','Felix']];
  const i=await choose(opts.map(o=>'Hacer pareja con '+o[1]));
  const k=opts[i][0];S.f.partner=k;aff(k,6);
  const L={vanessa:'Bien. Pero si me das una orden estúpida, no la cumplo.',mary:'Está bien. Pero yo pongo el hielo y tú pones la cara.',alice:'Yo te curo. Tú no te mueras. Es un buen trato.',melanie:'Por fin algo sensato, Drake. Vamos a ganar. Eso no se discute.',felix:'¿Yo? ¿En serio? Nadie me elige nunca. Voy a llorar. Después. Primero peleamos.'};
  await say(k,L[k]);
  await say('ex','Su rival es una gárgola de práctica. Piedra encantada. No muere, pero se rompe. Rómpanla.');
  if(!S.f.tutOrd)toast('Dale órdenes a tu compañera con los botones de arriba',3800);
  heal();
  await fightUntilWin({foe:'gargola',where:'hall',allies:[k],intro:'¡La gárgola de práctica despierta!',after:'academia'},'«Otra vez», gruñe el examinador. «La gárgola no se cansa. Ustedes sí, pero no tanto.»');
  await say('ex','Mm. No estuvo mal. Drake, deja de pelear como si estuvieras solo. Ya no lo estás.');
  await N('Entonces, desde el otro lado del patio, alguien aplaude. Corwin Hale, con sus dos amigos de la Hermandad Pura.');
  await say('corwin','Qué tierno. El hijo del verdugo de Solmira jugando a los equipos.');
  await say('corwin','Oye, Baltimore. ¿Es verdad que en tu botica venden sangre? Mi hermano pequeño dice que olió algo raro en tu capa.');
  await N('Vanessa se queda quieta. Muy quieta. Cam ve cómo se le marca la mandíbula: está apretando los colmillos.');
  const j=await choose(['«Hale. Tú y yo. Ahora.»','Ponerse entre los dos sin decir nada','«Corwin, tu broche está torcido. Como tu cara.»']);
  if(j===0){aff('vanessa',6);S.f.duelo='reto'}
  if(j===1){aff('vanessa',8);S.f.duelo='muro';await say('vanessa','(muy bajo) Muévete. Si me lo pego, no respondo.');await say('cam','Por eso mismo no me muevo.')}
  if(j===2){aff('felix',4);aff('vanessa',4);S.f.duelo='burla';await N('Felix suelta una carcajada que no logra tragarse.')}
  await say('corwin','¿Me desafías, Drake? Perfecto. Mi familia lleva cuatrocientos años enseñando esgrima. La tuya lleva diez enseñando a morir.');
  await say('ex','...Lo voy a permitir. Así uno de los dos aprende algo. A primera sangre. Nada de matar, que el papeleo es horrible.');
  heal();
  await fightUntilWin({foe:'corwin',where:'hall',music:'duelo',intro:'¡Corwin Hale desenvaina su sable con filo de plata!',after:'academia'},'Corwin se ríe. «¿Ya? Levántate. Quiero que todos lo vean.»');
  await N('El sable de Corwin rueda por la arena. Él cae de espaldas, y por un segundo, con la cara manchada de tierra, parece mucho más joven y mucho más asustado.');
  await N('En la caída se le abre el cuello de la camisa. Cam alcanza a ver algo en su clavícula: un tatuaje de tinta blanca, como el que usan en el norte para tapar marcas de nacimiento. Corwin se lo cubre en el acto.');
  await say('corwin','Esto no termina aquí, Drake.');
  await N('Se va. Sus amigos lo siguen. El pin de la Hermandad Pura se quedó tirado en la arena.');
  const p=await choose(['Guardar el pin','Dejarlo donde está']);
  if(p===0)S.f.pin=1;
  if(S.f.duelo==='reto'||S.f.duelo==='muro')await say('vanessa','No tenías que hacer eso. ...Pero gracias.');
  else await say('vanessa','Eres un idiota, Drake. Un idiota con buena puntería.');
}

// ---------- 5. Noche: la desaparición
async function a1c5(){
  music('tension');
  await bg('dormitorio','night');
  await N('Noche. Cam no puede dormir. Felix tampoco: está sentado en la cama con las rodillas abrazadas.');
  await say('felix','Fui a la lavandería. Pregunté por Brin. Me dijeron que se escapó. Que los semihumanos se escapan todo el tiempo, que es lo que hacen.');
  await say('felix','Su brazal sigue en el gancho, Cam. Nadie se escapa dejando el brazal. Si te encuentran sin él, te cuelgan.');
  sfx('tap');
  await N('Un golpe suave en la ventana. Tres pisos de altura. Cam la abre. Es Vanessa, colgada de la cornisa como si fuera lo más normal del mundo.');
  await say('vanessa','Necesito que vengas. Ahora. Solo tú.');
  await say('felix','¡Hay una chica en la ventana! ¡Una chica! ¡En el tercer piso!');
  await say('vanessa','Hola, Harrow. Duérmete.');
  await bg('azotea','night');music('misterio');
  await N('La azotea de la Torre Este. La luna está casi llena. Vanessa tiene algo en la mano: un mechón de pelo rojizo, áspero, atado con un cordel.');
  await say('vanessa','Pelo de Brin. Lo encontré en la reja de ventilación de la biblioteca. La reja que da para abajo. Hay olor a ella en toda la escalera de servicio, y luego se corta. Como si se la hubiera tragado la piedra.');
  await say('vanessa','Debajo de la biblioteca hay algo, Drake. Huele a plata y a sangre vieja. Mucha sangre vieja.');
  const i=await choose(['«Vamos ahora mismo.»','«Hay que avisarle a la directora.»','«¿Por qué me buscaste a mí?»']);
  if(i===0){S.f.prisa=1;await say('vanessa','No. Esta noche hay ronda de inquisidores en la biblioteca. Por la luna llena. Hay que esperar tres noches. Lo sé porque llevo un año contándolas.')}
  if(i===1){S.f.avisarVale=1;await say('vanessa','La directora firmó el Edicto en esta academia. Con su mano. Yo vi el documento. Así que no, Drake. No le aviso a nadie que haya firmado eso.')}
  if(i===2){aff('vanessa',8);await say('vanessa','Porque eres el único que no me mira como si estuviera a punto de morderle el cuello.');await say('vanessa','Y porque tu sangre sabe a la Grieta. Si allá abajo hay algo de la Grieta, quiero a alguien que ya la conozca por dentro.')}
  await say('vanessa','Hay otra cosa. Mi madre desapareció la Noche de Ceniza. Brin desapareció en luna casi llena. Los sirvientes, cada luna llena.');
  await say('vanessa','Llevo diez años pensando que a mi madre la mató la Grieta. Ahora empiezo a pensar que la Grieta tiene ayudantes.');
  await N('Se quedan callados. Abajo, a medianoche, se apagan todas las luces del barrio a la vez. Vanessa se abraza las rodillas.');
  if(S.f.blood){await say('vanessa','Hace tres días que no bebo nada. Tengo los dientes... raros. Si me ves rara, aléjate.');
    const j=await choose(['Ofrecerle la muñeca otra vez','«No me voy a alejar.»','Darle espacio y sentarse un poco más lejos']);
    if(j===0){aff('vanessa',10);S.f.blood=2;await N('Ella duda. Mucho. Al final acepta, muy poco, como la primera vez, y le devuelve la muñeca vendada con un pañuelo de la botica.');await say('vanessa','Esto no es romántico, ¿entiendes? Es medicina. ...Medicina con muy mal momento.')}
    if(j===1){aff('vanessa',8);await say('vanessa','Eres terco como una mula del barrio.')}
    if(j===2){aff('vanessa',4);await say('vanessa','...Gracias. Eso fue amable. Raro, pero amable.')}}
  else{await say('vanessa','Drake. Lo del barranco. Me vendaste el tobillo y te quedaste. Nunca te di las gracias como se debe.');await say('vanessa','Gracias. Ya. No me hagas decirlo dos veces.');aff('vanessa',4)}
  S.pot=Math.max(S.pot,3);
}

// ---------- 6. La Prueba de Plata
async function a1c6(){
  music('aula');
  await bg('aula');
  await N('Dos días después. Clase de Demonología. El profesor Grey entra con un cofre de madera negra y lo deja sobre la mesa con mucho cuidado.');
  await say('grey','Hoy, práctica. Les dije que los demonios usan personas como puertas. Así que hoy vamos a comprobar que ninguno de ustedes tiene una puerta abierta.');
  await N('Abre el cofre. Adentro hay una vara de plata pura, del largo de un brazo, grabada con runas.');
  await say('grey','La Vara de Pureza. Cada uno la sostiene y canaliza su maná al ritmo del pulso. Un humano no siente nada. Un semihumano... siente algo. Es perfectamente seguro.');
  await say('grey','Es una práctica de la Inquisición. Voluntaria, por supuesto. Aunque el que no la haga va a tener que explicar por qué.');
  await N('Cam mira a Vanessa. Ella mira la vara. Se le fue el color de la cara: está gris como la ceniza. La plata pura, en sus manos, no es una prueba. Es una tortura pública.');
  await N('Los alumnos pasan uno por uno. Corwin Hale sostiene la vara apenas un segundo, la suelta rápido y se frota la palma contra el pantalón. Nadie lo nota. Cam sí.');
  await say('grey','Señor Drake. Su turno.');
  await N('Cam toma la vara. Está helada. Las runas se encienden con su maná y el alambre invisible de adentro empieza a zumbar.');
  music('prueba');
  const r=await pulseGame();
  music('aula');
  S.f.pulso2=r.score;
  await N(r.hits>=4?'Las runas brillan parejo, azul limpio. Pero en el último pulso, una chispa negra recorre la vara de punta a punta. Grey la ve. Sonríe.':'Las runas parpadean torcidas. En el último pulso, una chispa negra recorre la vara de punta a punta. Grey la ve. Sonríe.');
  gainExp(r.hits*5,'Canalización');
  await say('grey','Interesante. Muy interesante. Siguiente: señorita Baltimore.');
  await N('Vanessa se levanta. Camina hacia la mesa como si caminara a una horca. Cam tiene la vara todavía en la mano. Tiene un segundo para decidir.');
  const i=await choose(['Sobrecargar la vara con relámpago negro hasta romperla','Pasarle la vara a Vanessa rozándole la mano con la tuya, para darle valor','No hacer nada: ella ya sabe aguantar']);
  if(i===0){S.f.vara='rota';aff('vanessa',12);shake();flash();sfx('eclipse');
    await N('Cam aprieta. El relámpago negro le sube por el brazo como una serpiente. La vara de plata se pone al rojo, luego al blanco, y revienta en cuarenta pedazos que se clavan en el techo.');
    await say('grey','...Vaya. Eso costó más que su beca de diez años, señor Drake.');
    await say('cam','Lo siento, profesor. Todavía no controlo bien el rayo.');
    await say('grey','No, no. Usted lo controla perfectamente. Ese es justamente el problema.');
    await say('grey','Clase terminada. Señorita Baltimore, otro día será.');
    await N('Vanessa no dice nada. Pero cuando pasa a su lado, le aprieta el brazo un segundo, fuerte, justo donde el rayo le dejó la piel quemada.')}
  if(i===1){S.f.vara='mano';aff('vanessa',8);
    await N('Le pasa la vara despacio. Sus dedos se rozan. Vanessa lo mira, y en sus ojos hay algo nuevo: no miedo, sino rabia, la rabia buena.');
    await N('Ella toma la vara con las dos manos. La plata humea contra sus guantes. Atraviesa la tela. Le quema la piel. Vanessa no suelta. No grita. Canaliza los cinco pulsos completos, perfectos, con la mandíbula apretada.');
    await say('grey','...Muy bien, señorita Baltimore. Todo normal.');
    await N('Lo dice mirándole los guantes, que echan humo. Lo sabe. Todos lo saben. Pero ella no soltó, y él no puede decir nada sin admitir que su prueba «perfectamente segura» quema.');
    await say('vanessa','(en voz baja) Si te ríes de esto alguna vez, te mato.');await say('cam','Nunca me he reído menos de algo.')}
  if(i===2){S.f.vara='nada';aff('vanessa',2);
    await N('Cam le entrega la vara al profesor y vuelve a su puesto. Vanessa la toma. La plata le quema los guantes en tres segundos. Al quinto pulso, suelta la vara.');
    await N('Cae al suelo con un sonido que todo el salón escucha. Vanessa se mira las palmas: tienen ampollas con forma de runa.');
    await say('corwin','Ahí está. ¿Lo vieron? ¡Ahí está!');
    await say('grey','Silencio, Hale. Señorita Baltimore, vaya a la enfermería. Lo que acaba de pasar queda en esta aula.');
    await N('No queda en el aula. Antes de la cena, toda la academia sabe que la boticaria de la última fila tiene sangre de vampiro. Esa noche alguien escribe en su puerta, con pintura roja: BRAZAL.');
    S.f.vOut=1;
    await say('vanessa','No me mires así, Drake. No era tu trabajo protegerme. ...Pero un poco me hubiera gustado que lo intentaras.')}
  // Felix y la libreta
  await bg('dormitorio','night');music('tension');
  await N('Esa noche, Cam vuelve al cuarto antes que Felix. La capa de su compañero está colgada en la silla. Del forro sobresale una esquina de papel.');
  const j=await choose(['Leer el papel','Respetar sus cosas y no leerlo']);
  if(j===1){await N('Cam no lo lee. Pero cuando Felix entra, ve la esquina del papel y se pone blanco. Se sienta en su cama sin quitarse las botas.');
    await say('felix','...No lo leíste. Podías leerlo y no lo leíste.');await say('felix','Mierda, Cam. Eso lo hace todo peor.');aff('felix',6)}
  else await N('Es una hoja doblada en cuatro. Letra de Felix: «Día 9. Drake sale de noche con Baltimore. Rayo negro en clase de Grey, vara rota (o casi). Habla con Jace en la biblioteca. Visita la capilla.» Y abajo, en otra tinta: «Entregar en el buzón de la sección prohibida. Para G.»');
  await say('felix','Te lo iba a decir. Te juro que te lo iba a decir.');
  await say('felix','Alguien compró las deudas de mi padre. Mil cuatrocientas coronas. Me llegó una carta sin firma: si escribo todo lo que haces, las deudas desaparecen. Si no, a mi papá lo meten a la cárcel de deudores. No sale nadie vivo de ahí.');
  await say('felix','Nunca vi quién recoge las notas. Solo sé que firma con una G. Y que la primera carta olía a guantes nuevos.');
  const k=await choose(['Golpearlo','«¿Qué escribiste exactamente? Todo.»','«Sigue escribiendo. Pero desde hoy yo te dicto qué.»']);
  if(k===0){S.f.felix='golpe';aff('felix',-4);shake();sfx('hit');
    await N('El golpe lo tira contra el baúl. Felix no se defiende. Se queda en el suelo tocándose la mandíbula.');
    await say('felix','...Me lo merecía. Ya está. Ahora pregúntame lo que quieras.')}
  if(k===1){S.f.felix='perdon';aff('felix',8);
    await say('felix','Todo. Tus horarios. Con quién hablas. Lo del rayo. Lo del Barrio de los Brazales.');
    await say('felix','No escribí nada de Vanessa con colmillos. Eso no. Escribí que era tu amiga. Nada más. Hay cosas que no se venden.')}
  if(k===2){S.f.felix='doble';aff('felix',12);
    await say('felix','...¿Quieres que le mienta a G?');
    await say('cam','Quiero que G crea que sabe todo de mí. Y que no sepa nada.');
    await say('felix','Eso es... eso es lo más Harrow que he oído en mi vida. Mi abuelo te habría adoptado.')}
  await say('felix','Una cosa más. El buzón de la sección prohibida queda detrás de un estante que se mueve. Yo lo vi una vez moverse solo. Del otro lado había escaleras. Escaleras que bajaban.');
  await say('felix','Si van a bajar allá... llévenme. No sirvo para pelear. Pero sí sé por dónde se sale de los sitios.');
  const m=await choose(['«Vienes con nosotros.»','«No. Esta vez no confío en ti.»']);
  S.f.felixIn=m===0;if(m===0)aff('felix',6);
}

// ---------- 7. La cripta
async function a1c7(){
  music('misterio');
  await bg('biblioteca','night');
  await N('Tres noches después. Luna llena. La Biblioteca Mayor a oscuras, con olor a polvo y a cera.');
  if(S.f.felixIn)await say('felix','Sección prohibida, tercer estante, el libro rojo sin título. Lo empujas y... sí. Ahí. Les dije que se movía.');
  else await N('Cam encuentra el estante que mencionó Felix. El libro rojo sin título. Lo empuja. La pared entera gira sobre un eje, sin hacer un solo ruido.');
  await N('Escaleras de piedra hacia abajo. El aire se pone frío y húmedo, y huele exactamente como dijo Vanessa: plata y sangre vieja.');
  await say('vanessa','Abajo nos separamos un rato. Yo voy por los túneles del agua, tú por las criptas. Si encuentras algo, golpea la piedra tres veces. Te voy a oír.');
  await bg('cripta','night');
  toast('Explora la cripta y encuentra 3 pistas. Llega a la puerta del fondo.',4200);
  heal();S.pot=Math.max(S.pot,3);save();
  music('bosque');
  await forest({
    fight:async k=>{bgEl.style.backgroundImage='url(assets/cripta.jpg)';bgEl.className='night';const ok=await battle({foe:k,where:'crypt',after:'bosque'});if(!ok){heal();await N('Cam despierta en el suelo de la cripta, con el sabor de la ceniza en la boca. Lo que fuera que lo atacó lo dejó por muerto. Error suyo.');hideText()}return ok},
    pick:cryptClue,
    v:cryptCorwin
  },CRYPT);
  await bg('cripta','night');
  await N('La puerta del fondo es de hierro negro, con la corona y la estrella de la academia grabadas. Del otro lado se oye un canto. Muchas voces. Y debajo del canto, llanto.');
}
async function cryptClue(n){
  const C=[
    async()=>{await N('Pista: un cordel con nudos de colores, de los que usa Brin para contar sábanas. Tiene sangre seca en un extremo.');await N('Está vivo el olor. Pasó por aquí hace poco.')},
    async()=>{await N('Pista: una lista clavada en la pared, escrita con letra elegante. Números de brazal. 0391, 0402, 0417... Al lado de cada número, una fecha de luna llena. Al lado del 0417, la de esta noche.');await N('Arriba de la lista, un título: «Mantenimiento del Sello».');if(S.f.aliceClue)await N('Las mismas palabras que Alice encontró en el libro de cuentas de la Orden. Doscientas coronas cada luna llena.')},
    async()=>{await N('Pista: un molde de herrero, de hierro, para fundir cepos. En la base, invertido, el sello de la academia. La corona y la estrella.');await N('Es el mismo sello que tenía la trampa de plata del bosque. La que atrapó a Vanessa.');if(S.f.maryClue)await N('Junto al molde hay un cajón con cuarenta y un brazales oxidados. Todos de la misma fecha: la Noche de Ceniza. Los muertos sin tumba que encontró Mary.')}
  ];
  sfx('seal');await C[Math.min(n,3)-1]();hideText();
}
async function cryptCorwin(){
  music('tension');shake();sfx('big');
  await N('En una celda lateral, detrás de barrotes de plata, alguien golpea el hierro con los puños. Tiene la camisa rota y la cara llena de golpes.');
  await N('Es Corwin Hale.');
  await say('corwin','¡Drake! ¡Drake, sácame de aquí, por lo que más quieras!');
  await say('cam','¿Hale? ¿Qué haces tú en una celda para semihumanos?');
  await N('Corwin no responde. Se tapa la clavícula con la mano, donde estaba el tatuaje blanco. Ahora la tinta está corrida y debajo se ve una marca de nacimiento con forma de hoja. Una marca de elfo de las colinas.');
  await say('corwin','Mi abuela. Mi abuela era de las colinas. Nadie lo sabe. Mi padre me tatuó la marca cuando tenía seis años y me dijo que si alguien la veía, dejaba de ser su hijo.');
  await say('corwin','Grey me vio sacar la mano de la vara de plata. Me quemó apenas. Esa misma noche vinieron por mí.');
  await say('corwin','Toda la vida gritando que los semihumanos son basura, para que nadie me mirara a mí. ¿Te ríes? Ríete. Me lo merezco.');
  const i=await choose(['Romper los barrotes con la lanza y sacarlo','«Te merecías algo, Hale. Pero no esto.» Y sacarlo','Dejarlo: «Que te saque tu Hermandad Pura.»']);
  if(i<2){S.f.corwin='libre';shake();sfx('zap');
    await N('La lanza golpea la cerradura de plata. Una, dos, tres veces. A la tercera, el rayo negro la hace saltar.');
    if(i===1)await say('corwin','...No. No me lo merecía. Pero tampoco merecía que tú me sacaras.');
    await say('corwin','Te debo la vida, Drake. Y a ella también, ¿no? A Baltimore. Le hice la vida imposible.');
    await say('cam','Díselo a ella cuando salgamos.');
    if(S.f.pin)await N('Cam le pone en la mano el pin de la Hermandad Pura que recogió en la arena. Corwin lo mira un rato largo. Después lo tira al canal de agua negra.')}
  else{S.f.corwin='celda';
    await say('corwin','...Sí. Claro. Es justo. Es justo.');
    await N('Cam sigue caminando. A sus espaldas, Corwin deja de golpear los barrotes. Ese silencio pesa más que los golpes.')}
  hideText();music('bosque');
}

// ---------- 8. El Sello
async function a1c8(){
  music('jefe');
  await bg('cripta','blood');
  await N('Una cámara redonda, enorme, bajo los cimientos de la academia. En el centro, un círculo de runas talladas en el suelo, y en el centro del círculo, una grieta negra del tamaño de una puerta, flotando en el aire. Respira.');
  await N('Alrededor, jaulas de plata. En las jaulas, semihumanos. Siete. Brin está en la más cercana, con las orejas pegadas al cráneo, demasiado asustada para llorar.');
  await say('brin','¡Número doce! ¡No, no! ¡Váyase! ¡Es una trampa, siempre fue una trampa!');
  await N('Junto a la grieta, de espaldas, con los guantes blancos manchados de rojo, está el profesor Lucan Grey.');
  await say('grey','Señor Drake. Llega puntual. Y acompañado. Qué bien, me ahorra subir a buscar a la señorita Baltimore.');
  await N('Vanessa aparece en la entrada del túnel del agua, empapada hasta la cintura. Cuando ve las jaulas, los ojos se le ponen rojos. Rojos de verdad.');
  await say('grey','Antes de que hagan algo heroico, permítanme explicarles. Es lo que hace un buen profesor.');
  await say('grey','Esto es lo que queda de la Grieta de la Noche de Ceniza. No se cerró. Nunca se cerró. Se encogió. Y para que siga encogida, hay que darle de comer.');
  await say('grey','Cada luna llena come. Si no come, se abre. Si se abre, vuelven los Centinelas, y esta vez no mueren trescientas doce personas. Mueren treinta mil.');
  await say('grey','Alguien tiene que elegir quién come. Yo elijo a los que ya son mitad suyos. Siete por luna llena, a cambio de una ciudad entera. Hagan la cuenta, alumnos. Ustedes aprobaron mi examen.');
  if(S.f.felix==='doble')await say('grey','Y por favor, no se sientan especiales por lo de las notas del señor Harrow. Supe que eran falsas desde la segunda. Pero me pareció tierno.');
  await say('vanessa','La Noche de Ceniza. Los cuarenta y un semihumanos sin tumba.');
  await say('grey','La primera comida. Sí. Su madre estaba entre ellos, señorita Baltimore. Fue muy valiente. Era, de verdad, una alumna brillante. Yo la elegí.');
  await N('El aire se rompe. Vanessa grita, y el grito no es humano.');
  await say('grey','Y usted, señor Drake. ¿De verdad no se preguntó nunca por qué su rayo es negro? ¿Por qué el cristal del examen se apagó cuando lo tocó?');
  await say('grey','Usted también es mitad, muchacho. Mitad humano. Mitad Grieta. No sé qué hizo su padre aquella noche, pero lo que salió de esta herida se le quedó a usted en la sangre.');
  await say('grey','Por eso lo traje aquí. Usted no es comida. Usted es la llave. Con su sangre, la Grieta se cierra para siempre... o se abre del todo. Todavía no sé cuál. Vamos a averiguarlo juntos.');
  const i=await choose(['«Usted es un villano. Y los villanos se pueden juzgar.»','«Abra las jaulas. Ahora.»','No decir nada. Levantar la lanza.']);
  if(i===0){S.f.greyFinal='juicio';await say('grey','Vaya. Sí escuchó la clase. Cuatro de cuatro.')}
  if(i===1){S.f.greyFinal='jaulas';await say('grey','No. Pero puede intentar obligarme. Eso también es una forma de examen.')}
  if(i===2){S.f.greyFinal='lanza';await say('grey','La respuesta Drake. Igual que su padre.')}
  await say('grey','Hambre. Cena servida.');
  shake();sfx('big');flash();
  await N('La grieta se estira. De ella sale algo largo, gris, hecho de dientes y de humo. No tiene ojos. No los necesita: huele el miedo.');
  const allies=['vanessa'];
  if(S.f.felixIn)allies.push('felix');
  if(S.f.corwin==='libre')allies.push('corwin');
  if(S.f.felixIn)await say('felix','¡Yo no peleo! ¡Pero tiro cosas! ¡Tengo muchas cosas para tirar!');
  if(S.f.corwin==='libre')await say('corwin','Cuatrocientos años de esgrima Hale, Drake. Por una vez, que sirvan para algo decente.');
  await say('vanessa','Drake. Dime qué hago. Esta vez sí te hago caso.');
  heal();S.pot=Math.max(S.pot,3);
  await fightUntilWin({foe:'hambre',where:'crypt',allies,music:'jefe',after:'oscuro',intro:'¡El Hambre Gris sale de la Grieta!',onHalf:hungerHalf},'Vanessa te arrastra lejos de los dientes. «¡Levántate! ¡No me dejes sola con esto!»');
  bgEl.className='dark';
  await N('El Hambre Gris se deshace en un humo que la grieta vuelve a tragar, chillando. La herida en el aire se encoge hasta ser una línea negra, delgada como un pelo.');
  await N('Grey ya no está. Donde estaba, en el suelo, quedan sus guantes blancos. Y escrito con sangre en la piedra, con letra elegante:');
  await N('«Pregúntele a Morwen Vale quién firmó el primer sello. — L.G.»');
  await N('Vanessa rompe las jaulas una por una con las manos desnudas. La plata le quema hasta el hueso. No para hasta abrir la última.');
  await say('brin','...Número doce. Vino. Usted vino.');
  await say('cam','Te dije que yo también me crié sin mantas buenas.');
  gainExp(40,'Rescate');
}
async function hungerHalf(b){
  shake();sfx('big');
  await N('El Hambre Gris deja de atacar a Cam. Gira la cabeza sin ojos hacia Vanessa. Huele algo en ella. Algo conocido.');
  await N('La atraviesa. Los dientes de humo se le clavan en el costado. Vanessa cae de rodillas, y la sangre que pierde no es roja: es negra como la tinta.');
  await say('vanessa','...Ah. Así que esto es lo que olía en mí. La Grieta. Mi madre. Las dos cosas.');
  await say('vanessa','Drake... me estoy quedando sin...');
  const i=await choose(['Ofrecerle tu sangre: «Bebe. La Grieta contra la Grieta.»','Cubrirla con tu cuerpo y aguantar el golpe']);
  if(i===0){S.f.awake='sangre';aff('vanessa',12);
    await N('Ella bebe. Esta vez no duda. La sangre de Cam le corre por la barbilla, y el relámpago negro le sube por los brazos.');
    flash();sfx('eclipse');
    await N('Cuando se levanta, sus ojos ya no son rojos. Son negros con un anillo carmesí. Las heridas se le cierran solas, humeando.');
    await say('vanessa','Sabe a tormenta, Drake. Y ahora la tormenta es mía también.');
    S.hp=Math.max(S.hp,Math.round(stats().hp*.45))}
  else{S.f.awake='escudo';aff('vanessa',10);
    S.hp=Math.max(1,Math.round(stats().hp*.3));shake();
    await N('Cam se tira encima de ella. Los dientes de humo le rasgan la espalda. Duele como si le arrancaran recuerdos.');
    await N('Vanessa, debajo de él, le pone la mano en la herida. Le chupa la sangre de los dedos, rápido, sin pedir permiso. Y se levanta distinta.');
    await say('vanessa','Te dije que no te hicieras el héroe. ...Ahora me toca a mí.')}
  S.f.vAwake=1;
  toast('Vanessa despierta: Sangre Carmesí',3200);
  await N('Vanessa despierta su Sangre Carmesí. Sus ataques ahora pegan mucho más fuerte y le pasan vida a Cam.');
}

// ---------- 9. Consecuencias
async function a1c9(){
  music('tension');
  await bg('salon','dark');
  await N('A la mañana siguiente, la directora convoca a toda la academia al Salón del Examen. Cuatrocientas personas. Inquisidores de capa blanca en la puerta.');
  await N('En el centro, los siete semihumanos rescatados, todavía con los brazales puestos. Y Cam, y Vanessa, con el costado vendado.');
  await say('vale','Anoche, un profesor de esta academia fue descubierto realizando sacrificios bajo nuestros cimientos. El profesor Lucan Grey ha huido. La Inquisición lo busca.');
  await say('crowd','(una voz joven) ¡Pero los sacrificios eran semihumanos! ¡Los cazaron porque eran puertas para los demonios! ¡Eso lo dijo Grey en clase!');
  await N('Es el hermano pequeño de Corwin Hale, en la clase general, repitiendo lo que aprendió en casa. Las gradas murmuran. El miedo empieza a buscar un lugar donde caer.');
  await say('crowd','¡La Baltimore es vampira! ¡Lo vimos en la clase de plata! ¡Que les pongan brazal a todos los mestizos de la academia!');
  if(S.f.corwin==='libre'){await N('Entonces Corwin Hale, el verdadero, se pone de pie en la primera fila. Se abre la camisa. Todo el salón ve la marca de hoja en su clavícula, ya sin tinta encima.');
    await say('corwin','Mi abuela era de las colinas. Grey me metió en una jaula por eso. Drake me sacó. Si quieren ponerle brazal a alguien, empiecen por mí.');
    await N('El silencio dura un buen rato. Su hermano pequeño se sienta muy despacio.');}
  await N('Vanessa da un paso adelante. Se quita los guantes negros. Las palmas tienen ampollas con forma de runa y cicatrices viejas de plata, de toda una vida.');
  await say('vanessa','Me llamo Vanessa Baltimore. Mi madre era vampira. Mi padre es boticario en el Barrio de los Brazales. Tengo colmillos. Mírenlos bien.');
  await say('vanessa','Anoche bajé a una cripta para sacar a siete personas que su profesor iba a dar de comer a una grieta. Ninguno de ustedes bajó.');
  await say('vanessa','Así que antes de decidir qué soy, decidan qué son ustedes.');
  const i=await choose(['Ponerse de pie al lado de ella','Hablar: «Si ella lleva brazal, yo también.»','Quedarse quieto: es su momento, no el tuyo']);
  if(i===0){aff('vanessa',8);await N('Cam se para a su lado. No dice nada. No hace falta. Uno a uno, Felix, Mary, Alice y Melanie bajan de las gradas y se paran detrás.')}
  if(i===1){aff('vanessa',10);S.f.brazalCam=1;await say('cam','Grey dijo que yo también soy mitad. Mitad Grieta. Así que si ella lleva brazal, yo también. Que me lo pongan aquí, delante de todos.');await N('Felix, Mary, Alice y Melanie bajan de las gradas y se paran detrás de ellos.')}
  if(i===2){aff('vanessa',6);await N('Cam no se mueve. Vanessa no lo necesita: lo dijo todo sola. Y él la mira como se mira a alguien que acaba de hacerse más grande que el salón.')}
  await say('vale','Silencio.');
  await N('La directora baja del palco. Camina hasta Brin, que tiembla con el brazal 0417 en la muñeca. Saca una llave pequeña de su manga.');
  await say('vale','Dentro de estos muros, desde hoy, nadie lleva brazal. La Academia de Solmira no reconoce el Edicto de Ceniza. Que el Consejo venga a discutirlo conmigo, si se atreve.');
  sfx('seal');
  await N('El brazal 0417 cae al suelo. Suena como una campana. Detrás, uno por uno, caen los otros seis.');
  await say('vale','Drake. Baltimore. Mi despacho. Esta noche.');
  if(S.f.avisarVale)await N('Cam recuerda lo que dijo Vanessa: que la directora firmó el Edicto con su mano. Y lo que escribió Grey con sangre: que le preguntaran quién firmó el primer sello.');
  else await N('Cam recuerda lo que escribió Grey con sangre en la piedra: que le preguntaran a Morwen Vale quién firmó el primer sello.');
  await N('La directora acaba de quitar siete brazales delante de cuatrocientas personas. Y sin embargo, no lo mira a los ojos.');
}

// ---------- 10. Azotea
async function a1c10(){
  music('triste');
  await bg('azotea','night');
  await N('Antes de ir al despacho de la directora, la azotea. Vanessa está otra vez sentada en el borde. Esta vez no tiene guantes.');
  await say('vanessa','No me quedan guantes. Los quemé todos sacando a esa gente. Mi padre dice que es una señal. Mi padre nunca dice nada, así que debe ser una señal grande.');
  await say('vanessa','Drake. Grey dijo que eres mitad Grieta. Yo tengo algo de la Grieta en la sangre de mi madre. Tú me diste tu sangre. Yo ahora tengo tu rayo.');
  await say('vanessa','No sé qué somos. Pero ya no me da miedo saberlo.');
  const a=S.aff.vanessa;
  if(a>=55){
    await N('Ella se acerca. Apoya la cabeza en su hombro. Se quedan así mientras las luces del barrio se encienden abajo, una por una. Hoy nadie las apaga a medianoche.');
    await say('vanessa','Te voy a preguntar algo y quiero la verdad, aunque sea fea.');
    await say('vanessa','Mary te guarda el puesto en clase. Alice reza por ti. Melanie te pide cintas. Y yo... yo bebo de ti. ¿Soy una más, Drake?');
    const i=await choose(['«No. Eres tú.»','«No te voy a mentir: todavía no sé lo que siento por todas. Pero sé lo que siento ahora, aquí, contigo.»','«Eres la única que me amenaza de muerte con cariño.»','«Eres mi amiga, Vanessa. Y para mí eso ya es muchísimo.»']);
    if(i===0){S.f.rtVanessa='unica';aff('vanessa',10);
      await kissScene('vanessa','unica')}
    if(i===1){S.f.rtVanessa='abierta';aff('vanessa',6);
      await say('vanessa','...Eso es lo más honesto que me ha dicho un chico nunca. Y lo odio un poco.');
      await say('vanessa','Está bien. Yo tampoco soy de las que piden permiso. Si un día quiero ser la única, te lo voy a hacer saber. Y si no, también.');
      await kissScene('vanessa','abierta')}
    if(i===2){S.f.rtVanessa='broma';aff('vanessa',4);
      await kissScene('vanessa','broma');
      await N('Se ríe, y esta vez no se tapa los colmillos.')}
    if(i===3){S.f.rtVanessa='amiga';
      await say('vanessa','...Amiga. Está bien. Lo acepto. Por ahora.');
      await N('No se aparta. Se quedan así, hombro con hombro, sin decir nada más.')}
  } else {
    await N('Se quedan callados, mirando el barrio. Hoy las luces no se apagan a medianoche.');
    await say('vanessa','Eres un buen amigo, Drake. De verdad. Eso es mucho más de lo que esperaba encontrar en esta academia.');
    S.f.rtVanessa='amiga';
    await say('vanessa','Bueno. Vamos a ver a la directora. Si nos mata, te mato.');
  }
  await say('vanessa','Vamos. La directora nos debe muchas respuestas. Y yo ya no tengo guantes para esconder las manos.');
}

// ---------- 11. Epílogo
async function a1c11(){
  music('misterio');
  await black(['Esa misma noche. La torre que no aparece en ningún mapa.']);
  await bg('torre','noche');music('misterio');
  await say('x1','Grey falló.');
  await say('x2','Grey hizo exactamente lo que tenía que hacer. La semi vampira tiene el rayo del chico en la sangre. Y el chico ya sabe lo que es.');
  await say('x1','La directora quitó los brazales delante de todos. El Consejo va a pedir su cabeza.');
  await say('x2','Que la pida. Morwen Vale lleva diez años pagando una deuda que no es suya. Ya era hora de que alguien le cobrara los intereses.');
  await say('x1','¿Y la próxima luna llena? La Grieta no comió.');
  await say('x2','No. No comió. Y tiene hambre.');
  await black(['FIN DEL ACTO 1','Continuará · Acto 2'],'big',1);
  const a=S.aff;
  const ruta={unica:'Le dijiste a Vanessa que es la única.',abierta:'Le dijiste a Vanessa la verdad: todavía no sabes lo que sientes por todas.',broma:'Vanessa cree que es la única. Tú no lo negaste.',amiga:'Vanessa te ve como un amigo, por ahora.'}[S.f.rtVanessa]||'';
  await black([`Nivel de Cam: ${S.lv}`,`Vanessa ♥ ${a.vanessa}   ·   Mary ♥ ${a.mary}`,`Alice ♥ ${a.alice}   ·   Melanie ♥ ${a.melanie}   ·   Felix ★ ${a.felix||0}`,ruta,'Tus decisiones del Acto 1 se recuerdan en el Acto 2.'],'',1);
}
const ACT1=[a1c0,a1c1,a1c2,a1c3,a1ft1,a1c4,a1c5,a1ft2,a1c6,a1ft3,a1c7,a1c8,a1c9,a1c10,a1c11];

// ================= ACTO 2 · LO QUE VIO LA NIÑA DE HIELO =================
// Ruinas heladas del Barrio Alto (misma mecánica que el bosque y la cripta)
const RUINAS={id:'ruinas',pre:'ru_',theme:'ice',need:3,hud:'Recuerdos',vflag:'ruV',get:()=>S.f.ruN||0,set:n=>{S.f.ruN=n},foes:{w:'lobohielo',s:'eco',A:'guardian'},map:[
'########################################',
'#P,,,,,,,,####,,,,,,,,,,,,,,####,,,,,S,#',
'#,,..,,,,,####,,,..,,,,s,,,,####,,,,,,,#',
'#,,..,,r,,,,,,,,..,,,,,,,,,,,,,,,,r,,,,#',
'#,,..,,,,,,,,,,..,,####,,,,,,,,,,..,,,,#',
'#,,,..,,,####,..,,,####,,,w,,,,,..,,,,,#',
'#,,,,..,,####..,,,,####,,,,,,,,..,,,####',
'####,,..,,,,..,,,,,,,,,,,,,,,,..,,,,####',
'####,,,..,,..,,,,r,,,,,~~~~,,..,,,,,,,,#',
'#S,,,,,,....,,,,,,,,,~~~~~~,..,,,,r,,,,#',
'#,,,,,,,,..,,,,,w,,,,~~~~~~..,,,,,,,,,,#',
'#,,r,,,,,,..,,,,,,,,,,~~~~..,,,,####,,,#',
'####,,,,,,,..,,,,,,,,,,,,..V,,,,####,,,#',
'####,,,s,,,,..,,,,####,,..,,,,,,,,,,,,,#',
'#,,,,,,,,,,,,..,,,####,..,,,,,,s,,,,,,,#',
'#,,,,,####,,,,..,,,,,,..,,,,,,,,,,,,,,,#',
'#,,r,,####,,,,,..,,,,..,,,,####,,,,r,,,#',
'#,,,,,,,,,,,,w,,...S..,,,,,####,,,,,,,,#',
'####,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
'####,,,,,r,,,,,,,,####,,,,,,,,,,,,,,,,,#',
'#####,,,,,,,,,,,,,####,,,,,,,,,,,,,,,A,#',
'#######,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,EE#',
'########################################']};

Object.assign(FOES,{
  eco:{n:'Eco de escarcha',hp:80,atk:24,def:8,exp:30,spr:'eco',sc:2.2,weak:'fis',act2:1,moves:[
    {n:'Roce helado',pow:1,acc:95,fx:{st:'accDown',ch:25},w:5},{n:'Lamento',fx:{st:'atkDown',ch:100},w:2},{n:'Beber calor',pow:.8,acc:90,drainPm:5,w:2}]},
  lobohielo:{n:'Lobo de escarcha',hp:100,atk:26,def:9,exp:36,spr:'lobohielo',sc:2.2,weak:'mag',act2:1,moves:[
    {n:'Colmillo helado',pow:1,acc:95,fx:{st:'bleed',ch:25},w:5},{n:'Embestida en la nieve',pow:1.4,acc:80,w:3},{n:'Aullido blanco',buff:'atk',w:2}]},
  guardian:{n:'Guardián de la Fuente',hp:300,atk:28,def:13,exp:120,spr:'guardian',sc:2,weak:'mag',act2:1,moves:[
    {n:'Puño de hielo',pow:1.1,acc:90,w:5},{n:'Lluvia de carámbanos',pow:1.8,acc:78,fx:{st:'bleed',ch:30},w:2},{n:'Pisotón helado',pow:1.3,acc:85,fx:{st:'stun',ch:30},w:2},{n:'Escarcha en las venas',fx:{st:'defDown',ch:100},w:2}]},
  stephanie:{n:'Stephanie Kingless',hp:260,atk:27,def:10,exp:90,spr:'stephanie',sc:2.6,human:1,fem:1,act2:1,moves:[
    {n:'Llama Real',pow:1,acc:95,fx:{st:'bleed',ch:20},w:5},{n:'Lluvia de pétalos ardientes',pow:.55,acc:90,hits:3,w:2},{n:'Mirada de heredera',fx:{st:'accDown',ch:70},w:2},{n:'Corona de fuego',pow:2,acc:75,w:2},{n:'¡Exijo ganar!',buff:'atk',w:1}]},
  guardia:{n:'Capitana de la Guardia Real',hp:280,atk:28,def:12,exp:90,spr:'guardia',sc:2.6,human:1,fem:1,act2:1,moves:[
    {n:'Tajo de la Corona',pow:1.1,acc:92,w:5},{n:'Escudo al frente',fx:{st:'atkDown',ch:100},w:2},{n:'Doble tajo',pow:.7,acc:88,hits:2,w:2},{n:'Grito de la guardia',buff:'atk',w:1}]},
  dama:{n:'La Dama del Invierno',hp:950,atk:30,def:13,exp:300,spr:'dama',spr2:'dama2',sc:1.7,weak:'mag',demon:1,fem:1,act2:1,moves:[
    {n:'Caricia helada',pow:1.1,acc:92,fx:{st:'accDown',ch:30},w:5},{n:'Ventisca de la Fuente',pow:1.9,acc:78,w:2},{n:'Canción de cuna',fx:{st:'stun',ch:55},w:2},{n:'Abrazo de carámbanos',pow:.65,acc:88,hits:3,fx:{st:'bleed',ch:25},w:2},{n:'Beberse el calor',pow:.9,acc:90,drainPm:8,w:2}]}
});
function a2defaults(){ // si alguien entra al Acto 2 sin haber jugado el Acto 1
  S.f.act=2;S.eclipse=true;S.f.uni=true;
  if(!S.f.rtVanessa){if(S.lv<=1){S.lv=7;S.exp=0}S.f.vAwake=1;S.f.rtVanessa='amiga';S.f.felixIn=true;S.f.corwin=S.f.corwin||'libre';
    for(const k of['mary','alice','vanessa','melanie'])S.aff[k]=Math.max(S.aff[k]||0,14);S.aff.felix=Math.max(S.aff.felix||0,8)}
  S.aff.stephanie=S.aff.stephanie||0;S.pot=Math.max(S.pot,3);heal();save();
}

// ---------- 0. El reino
async function a2c0(){
  music('misterio');a2defaults();
  await black(['LANZA DEL ECLIPSE','Acto 2 · Lo que vio la niña de hielo'],'big',1);
  await black(['El reino de Solmira lo gobierna la casa Kingless desde hace trescientos años.','Dicen que el nombre es una broma vieja. El primer Kingless juró que nunca sería rey de nadie, solo guardián de todos. Sus hijos se pusieron la corona igual.']);
  await black(['La Noche de Ceniza, el palacio cerró sus puertas antes que nadie.','La familia real sobrevivió entera. Trescientas doce personas, no.','A la mañana siguiente, el rey firmó dos papeles. Uno lo conoce todo el mundo: la sentencia de Aldric Drake.','El otro no lo ha leído nadie.']);
  await black(['En el Barrio Alto hay una plaza que no se ha descongelado en diez años.','La corona la cerró con una cerca y un cartel: «Prohibido el paso por orden real».','Los niños del barrio dicen que de noche, en la plaza, alguien canta una canción de cuna.'],'red');
}

// ---------- 1. El despacho de la directora
async function a2c1(){
  music('tension');
  await bg('despacho','night');
  await N('El despacho de la directora queda en lo alto de la Torre Norte. Libros hasta el techo, un mapa de Solmira clavado con agujas negras y una chimenea apagada.');
  await N('Morwen Vale está de pie junto a la ventana. Tiene en la mano la llave pequeña con la que abrió los brazales. No la ha soltado en todo el día.');
  await say('vale','Siéntense. No les voy a ofrecer té. El té es para las conversaciones que terminan bien.');
  await say('vanessa','Grey escribió su nombre con sangre en el suelo. Dijo que usted sabe quién firmó el primer sello.');
  await say('vale','Lo sé. Lo firmamos tres personas. Una fui yo.');
  await say('vale','La otra fue tu padre, Drake.');
  await N('Cam siente que el suelo se inclina. Su padre, el hombre al que ejecutaron por abrir la Grieta, firmó el sello que la cerró.');
  const i=await choose(['«¿Mi padre cerró la Grieta? ¿Y lo dejaron morir por abrirla?»','«¿Quién fue la tercera persona?»','«Usted firmó el Edicto de Ceniza. ¿Por qué deberíamos creerle?»']);
  if(i===0){S.f.valeQ='padre';await say('vale','Lo dejaron morir porque alguien tenía que morir. Y porque él aceptó. No me preguntes por qué aceptó. Esa respuesta no es mía.')}
  if(i===1){S.f.valeQ='tercera';await say('vale','Una maga de escarcha. La mejor que ha tenido este reino. Murió esa misma noche.');await say('vale','Su hija duerme hoy en la Torre Oeste, Drake. Saca la cuenta.')}
  if(i===2){S.f.valeQ='edicto';aff('vanessa',4);await say('vale','No deberían. Firmé el Edicto porque el Consejo me puso dos papeles delante: el Edicto o el cierre de la academia.');await say('vale','Elegí mal. Hoy intenté empezar a pagarlo. Va a tomar mucho tiempo.')}
  await say('vale','Escúchenme bien, porque no lo voy a repetir. La Grieta no comió en la última luna llena. Eso es bueno. Y es terrible.');
  await say('vale','Una herida con hambre busca primero lo que ya probó. Lo que perdió aquella noche. Y lo que perdió aquella noche fue un pedazo de hielo que sigue vivo.');
  await say('vanessa','Habla claro. Estoy cansada de los adultos que hablan en acertijos.');
  await say('vale','Mary Jace no duerme desde el Centinela. ¿Verdad, Drake? Vigílala. Si un día la ves caminar dormida, no la despiertes de golpe. Síguela.');
  if(S.f.maryClue)await say('cam','Mary encontró cuarenta y un semihumanos sin tumba en la lista de muertos. Grey dijo que fueron la primera comida.');
  if(S.f.maryClue)await say('vale','Lo sé. Y ella va a seguir tirando de ese hilo hasta encontrar a su madre en el otro extremo. No la detengas. Solo no la dejes sola.');
  await say('vale','Una cosa más. Mañana llega una alumna nueva a la Clase Superior. Viene del palacio.');
  await say('vale','Stephanie Kingless. La hija del rey.');
  await say('vanessa','¿La princesa? ¿Aquí? ¿Ahora? ¿Justo cuando usted le quita los brazales a medio reino?');
  await say('vale','No la invité yo. La mandó su padre. O ella se mandó sola, que con esa muchacha es más probable.');
  await say('vale','No le cuenten nada de lo que hablamos aquí. No porque sea mala. Porque es una Kingless, y los Kingless tienen la mala costumbre de que todo lo que saben termina en un papel con sello.');
  const j=await choose(['«Entendido.»','«¿Y si me pregunta por mi padre?»','«No le voy a mentir a nadie por usted.»']);
  if(j===1)await say('vale','Le va a preguntar. Lo sé de buena fuente. Respóndele lo que sepas. Lo que no sabes, todavía no se lo puedes contar. Problema resuelto.');
  if(j===2){S.f.valeNo=1;await say('vale','Bien. Eso dijo tu padre también, con esas mismas palabras. Le costó la cabeza. Espero que a ti te salga más barato.')}
  await N('Al salir, Vanessa le da un codazo suave.');
  if(S.f.rtVanessa==='unica')await say('vanessa','Una princesa. Genial. Si se te acerca mucho, la muerdo. Es broma. Un treinta por ciento broma.');
  else if(S.f.rtVanessa==='broma')await say('vanessa','Una princesa. Ya sé que te vas a portar bien, porque soy la única. Me lo dijiste. Más o menos.');
  else await say('vanessa','Una princesa. Lo que nos faltaba. Ten cuidado, Drake. La gente con corona siempre quiere algo.');
}

// ---------- 2. La princesa
async function a2c2(){
  music('princesa');
  await bg('porton','gold');
  await N('A la mañana siguiente, toda la academia está en el patio de entrada. Nadie los obligó. Nadie quiere perderse a una princesa.');
  await N('El carruaje real entra por el portón. Blanco, con ruedas doradas y seis caballos que nunca han pisado un charco. Los guardias de capa roja abren la puerta.');
  await N('Primero baja un zapato rosado. Después, un vestido que parece hecho de pétalos y de luz. Después, un pelo rosado, largo y peinado en ondas perfectas que el viento despeina en el acto.');
  await splash('stephanie','Princesa de Solmira · Casa Kingless');
  await say('guardia','¡Su Alteza Real, Stephanie Kingless, primera de su nombre, heredera de la Corona de Solmira y...!');
  await say('stephanie','Sí, sí, sí. Ya saben quién soy. Gracias, capitana. Puede descansar. O irse. Mejor irse.');
  await N('La directora Vale da un paso al frente con el discurso de bienvenida en la mano. La princesa pasa de largo. Pasa de largo por los profesores, por los inquisidores, por la Clase Superior en fila.');
  await N('Se detiene frente a Cam. Muy cerca. Lo mira de arriba abajo, con los ojos entrecerrados, como un joyero que examina una piedra sospechosa.');
  await say('stephanie','Tú. Cam Drake. Hijo de Aldric Drake.');
  await say('stephanie','¿Es verdad que partiste un Centinela de Ceniza con un rayo negro? ¿Es verdad que bajaste a una cripta a sacar a siete semihumanos? ¿Es verdad que rompiste una Vara de Pureza con la mano?');
  const i=await choose(['«Sí, sí y... más o menos.»','«¿Quién quiere saberlo?»','Hacer una reverencia: «Alteza.»']);
  if(i===0){aff('stephanie',8);S.f.stFirst='si';await say('stephanie','¿Más o menos? ¿Qué parte es más o menos? No, no me digas. Lo voy a averiguar yo sola.')}
  if(i===1){aff('stephanie',5);S.f.stFirst='quien';await say('stephanie','¿Quién quiere...? ¿Quién quiere saberlo? ¡La princesa de este reino quiere saberlo! ¡Hay un carruaje entero detrás de mí que lo dice!');await say('stephanie','...Me gusta. Nadie me contesta así. Lo anoto.')}
  if(i===2){aff('stephanie',3);S.f.stFirst='reverencia';await say('stephanie','No. No, no. No me hagas reverencias. Todo el mundo me hace reverencias y nadie me dice nada. Mírame a la cara y contesta como una persona.')}
  await N('La princesa saca de entre los pliegues del vestido un cuaderno forrado en terciopelo rosado. En la tapa, con letra dorada: «Investigación Real n.º 1».');
  await say('stephanie','Desde hoy eres mi objeto de estudio, Cam Drake. Voy a saber todo de ti. Lo que comes, cómo peleas, qué piensas de tu padre y por qué tu rayo es negro.');
  await say('stephanie','No es una petición. Es un decreto. Bueno, no tengo sello para decretos todavía. Pero suena igual de bonito.');
  await N('Un murmullo recorre la fila. Felix hace un ruido raro, como un pájaro que se atraganta.');
  await N('Entonces la temperatura baja de golpe. A Cam se le empaña el aliento. Mary Jace está a dos puestos de él, con los brazos cruzados y la escarcha subiéndole por las mangas.');
  await say('mary','Alteza. La directora tiene un discurso. Lleva una semana escribiéndolo. Sería una lástima que nadie lo oyera.');
  await say('stephanie','¿Y tú quién eres?');
  await say('mary','Mary Jace. Primera del examen de ingreso. Noventa y ocho.');
  await say('stephanie','¿Jace? ¿Como la maga Jace? ¿La de la estatua que quitaron del Puente Viejo?');
  await N('Mary no contesta. La escarcha se le detiene en los codos. Algo se le cierra en la cara, como aquella vez en la escalinata.');
  const j=await choose(['Cambiar de tema: «Alteza, el discurso. De verdad, es largo.»','«Mary, ¿estás bien?»','Quedarse callado']);
  if(j===0){aff('mary',6);aff('stephanie',2);await say('stephanie','Uf. Bueno. Está bien. Discurso. Qué emoción.');await N('Mary le lanza a Cam una mirada que podría ser de gracias. O de que no vuelva a hacerlo. Con Mary nunca se sabe.')}
  if(j===1){aff('mary',4);await say('mary','Estoy perfectamente. Y si me lo vuelves a preguntar delante de una princesa, te congelo los zapatos al suelo.')}
  if(j===2){await N('Mary vuelve a su puesto. La princesa la sigue con los ojos, curiosa, y anota algo en el cuaderno.')}
  await N('La directora da su discurso. Dura cuarenta minutos. La princesa no escucha ni uno: se pasa los cuarenta minutos mirando a Cam y escribiendo.');
  await bg('corredor');music('cuarto');
  await N('Esa tarde, el rumor llega antes que nadie a la Torre Este: la princesa rechazó las habitaciones reales del ala sur. Pidió un cuarto en la Torre Este. Junto al del número doce.');
  await say('felix','Vale le dijo que no. Que ni loca. Así que la princesa pidió el cuarto de arriba. El que está justo encima del nuestro. Y Vale no tenía ninguna regla en contra de eso.');
  await say('felix','Cam. Hay una princesa encima de nuestro techo. Literalmente. Se oyen sus zapatos.');
  sfx('tap');await N('Toc, toc, toc. Pasos arriba. Luego se detienen justo encima de la cama de Cam.');
  await say('felix','...Se paró justo encima de tu cama. Eso no es normal. Eso no es normal, ¿verdad? Dime que no es normal.');
  S.f.stUni=1;
  await N('A la mañana siguiente, la princesa aparece en el desayuno con el uniforme azul noche de la academia, como todos. Pero le cosió cintas rosadas en los puños y en el cuello. Nadie se atreve a decirle nada.');
  await say('stephanie','Buenos días, objeto de estudio. Primera pregunta del día: ¿por qué comes el pan antes que la sopa? ¿Es una costumbre de tu barrio o una manía personal?');
}

// ---------- 3. Clase de Historia del Reino + la sonámbula
async function a2c3(){
  music('aula');
  await bg('aula');
  await N('Aula Norte. Como el profesor Grey huyó, la directora Vale toma en persona la clase de Historia del Reino. Nadie se atreve a hablar. Ni siquiera Felix.');
  await N('La princesa se sienta al lado de Cam sin preguntar. Abre el cuaderno rosado. Lo mira a él, escribe. Mira la pizarra, mira a Cam otra vez, escribe más.');
  const s=await choose(['«Alteza, la pizarra está allá.»','Ignorarla y prestar atención','Escribir tú también en su cuaderno: «Deja de mirarme.»']);
  if(s===0){aff('stephanie',4);await say('stephanie','La pizarra no partió un Centinela. Tú sí. Prioridades, Drake.')}
  if(s===1){aff('stephanie',2);await N('Cam no la mira. Ella se acerca más, hasta que su pelo rosado le roza el hombro. Huele a jabón de rosas y a tinta cara.')}
  if(s===2){aff('stephanie',8);S.f.stNote=1;await N('La princesa lee la nota. Se pone roja hasta las orejas. Escribe debajo, con letra furiosa: «NO». Y luego, más chiquito: «¿Me prestas tu pluma? La mía se secó.»')}
  await say('vale','Hoy hablaremos de la Noche de Ceniza. La versión oficial. La que está en los libros de este reino.');
  await say('vale','Hace diez años, Aldric Drake, comandante de la Guardia de Tormenta, abrió la Grieta sobre la capital usando un ritual prohibido. Murieron trescientas doce personas. Fue juzgado y ejecutado.');
  await say('vale','La Grieta fue cerrada al amanecer por los magos de la corona. Fin de la versión oficial.');
  await N('Lo dice como quien lee la etiqueta de un frasco de veneno. Sin mirar a nadie. Cuarenta cabezas se giran hacia Cam.');
  await say('stephanie','Directora. ¿Qué magos de la corona? ¿Cómo se llamaban?');
  await say('vale','No están en el libro, Alteza.');
  await say('stephanie','Qué raro. Mi padre tiene un libro con el nombre de cada cocinero que le ha hecho una sopa. Pero no el de los magos que salvaron la capital.');
  await N('Silencio total. Alguien en la clase general deja caer una pluma.');
  await say('vale','Examen. Sin libros. Sobre la versión oficial.');
  music('prueba');
  const ok=await quiz([
    {q:'Primera. Según la versión oficial, ¿quién abrió la Grieta?',o:['Los semihumanos del Barrio de los Brazales','Aldric Drake, con un ritual prohibido','Un demonio que cruzó solo'],a:1,good:'Correcto. Eso dice el libro.',bad:'No. El libro dice Aldric Drake. Aprenda lo que dice el libro, aunque no le guste.'},
    {q:'Segunda. ¿Cuántas personas murieron esa noche, según el registro?',o:['Trescientas doce','Cuarenta y una','Treinta mil'],a:0,good:'Trescientas doce. Recuérdelo. Detrás de cada número hay un nombre.',bad:'Trescientas doce. No lo olvide nunca.'},
    {q:'Tercera. ¿Qué barrio de la capital quedó cerrado por orden real después de esa noche?',o:['El Barrio de las Goteras','El Barrio de los Brazales','El Barrio Alto, con su plaza'],a:2,good:'El Barrio Alto. Correcto. La Plaza de la Fuente sigue cerrada.',bad:'No. El Barrio Alto. La Plaza de la Fuente sigue cerrada hasta hoy.'},
    {q:'Última. Pregunta personal, señor Drake. ¿Usted cree la versión oficial?',o:['Sí. Es lo que dice el libro.','No. Mi padre no dijo nada en su juicio, y nadie calla así si es culpable.','No lo sé todavía. Por eso estoy aquí.'],a:2,good:'...Buena respuesta. La única honesta. Cinco puntos más.',bad:'Esa pregunta no tenía respuesta correcta, señor Drake. Pero había una honesta, y no era esa.'}
  ],'vale');
  S.f.quiz2=ok;music('aula');
  if(ok===4){await say('vale','Cuatro de cuatro. Su padre también sabía exactamente lo que el libro decía. Y nunca le creyó.');gainExp(40,'Examen perfecto')}
  else if(ok>=2){await say('vale',`${ok} de cuatro. Suficiente. La historia es un campo de batalla, señor Drake. Hay que conocer el terreno.`);gainExp(20,'Examen aprobado')}
  else if(ok===0)await a2casi();
  else await say('vale','Repase, señor Drake. Uno no puede desmentir un libro que no ha leído.');
  if(ok!==0){
  await N('Cuando la directora nombra la Plaza de la Fuente, Mary se levanta. No pide permiso. Sale del aula con la cara blanca y deja detrás un camino de escarcha en el suelo de madera.');
  await say('stephanie','(en voz baja) Anotado. La de hielo y la Plaza de la Fuente. Hay algo ahí.');}
  // de noche
  await bg('corredor','night');music('hielo');
  await N('Esa noche, a las tres de la mañana, Cam se despierta de frío. La ventana está cubierta de escarcha por dentro. Felix ronca con la nariz roja.');
  await N('En el pasillo hay huellas de pies descalzos. Cada huella es una flor de hielo.');
  await N('Al fondo, junto a la escalera, Mary Jace camina en camisón, con los ojos abiertos y vacíos. No parpadea. Las antorchas se apagan cuando pasa a su lado.');
  await say('mary','(dormida) Quieta... quieta. Mamá dijo quieta. Si me muevo se rompe. Si me muevo se la lleva.');
  const i=await choose(['Seguirla sin despertarla, como dijo Vale','Tomarla de la mano con cuidado','Llamarla por su nombre, despacio']);
  if(i===0){S.f.sonam='seguir';aff('mary',4);await N('Cam la sigue escaleras abajo, por el patio, hasta el portón de la academia. Mary pone las manos en el hierro. El hierro se congela. Al otro lado, lejos, se ve el Barrio Alto.')}
  if(i===1){S.f.sonam='mano';aff('mary',8);await N('La mano de Mary está tan fría que quema. Pero al contacto, ella deja de caminar. Aprieta los dedos de Cam con una fuerza que no tiene despierta.');await say('mary','(dormida) Tú otra vez. El niño de las chispas. No me sueltes. No me sueltes esta vez.')}
  if(i===2){S.f.sonam='nombre';aff('mary',5);await say('cam','Mary. Mary, soy yo. Drake.');await say('mary','(dormida) Drake. ...Drake no. El niño no tenía nombre. Tenía chispas.')}
  sfx('tap');
  await N('Un ruido detrás. Cam se gira. En lo alto de la escalera, la princesa Stephanie, en bata de seda rosada, con el cuaderno apretado contra el pecho y una vela en la mano.');
  await say('stephanie','¡No te estaba siguiendo! Estaba... paseando. A las tres de la mañana. Es una costumbre real. Muy antigua.');
  await say('stephanie','...¿Qué le pasa? Tiene los ojos abiertos. Y está nevando. Adentro. Drake, está nevando adentro.');
  const j=await choose(['«Ayúdame a llevarla a su cuarto. Y no lo anotes.»','«Vuelve a tu cuarto, Alteza. Esto no es para tu cuaderno.»','«Shh. Si la despiertas de golpe, puede pasar algo malo.»']);
  if(j===0){aff('stephanie',8);S.f.stHelp=1;await N('Entre los dos llevan a Mary a la Torre Oeste. La princesa le pone su propia bata encima, aunque se queda tiritando en camisón.');await say('stephanie','No lo voy a anotar. ...Bueno, lo voy a anotar. Pero en una página aparte. Una página que nadie va a leer. Ni yo.')}
  if(j===1){aff('stephanie',2);await say('stephanie','No me des órdenes. ...Pero está bien. Por esta vez. Solo porque está nevando adentro y eso me da miedo.')}
  if(j===2){aff('stephanie',5);await N('La princesa se tapa la boca con las dos manos. Baja la escalera de puntitas, como si el suelo fuera de cristal.');await say('stephanie','(susurrando) ¿Así? ¿Así está bien?')}
  await N('Cuando Mary está en su cama, dormida de verdad, Cam ve algo en su mesa de noche: una cinta azul de niña, vieja, descolorida. Y un papel arrugado con una sola frase escrita una y otra vez: «No me moví».');
}

// ---------- tardes libres del Acto 2
const FT2={
  mary:{l:'Mary · Biblioteca Mayor',bg:'biblioteca',async run(v){
    music('hielo');
    if(v===1){await N('Mary está en la misma mesa de siempre. Pero esta vez no lee. Dibuja. Una plaza con una fuente, una y otra vez, siempre desde el mismo ángulo: como la vería una niña bajita.');
      await say('mary','No preguntes. Es un ejercicio de memoria. Dibujo lo que recuerdo para ver qué falta.');
      const i=await choose(['«¿Y qué falta?»','Sentarse a su lado y mirar el dibujo en silencio','«Anoche caminaste dormida. Te llevé a tu cuarto.»']);
      if(i===0){aff('mary',8);await say('mary','Falta un pedazo. Mi madre está en la fuente. Yo estoy en el borde. Y entre las dos hay... algo. Alguien. No lo puedo dibujar. Cada vez que lo intento, me tiembla la mano.')}
      if(i===1){aff('mary',10);await N('Ella sigue dibujando. Al rato, sin mirarlo, pone otra hoja delante de Cam y le pasa un carboncillo.');await say('mary','Dibuja tú algo. Lo que sea. Me pone nerviosa que me mires.');await N('Cam dibuja una lanza. Mary la mira mucho tiempo. Demasiado.')}
      if(i===2){aff('mary',6);S.f.maryKnows=1;await say('mary','...Lo sé. Me desperté con un olor a tormenta en las manos. Pensé que lo había soñado.');await say('mary','Gracias. No se lo digas a nadie. Y menos a la de rosado.')}}
    else{await N('La biblioteca, ya de noche. Mary tiene el dibujo de la fuente terminado. Entre la madre y la niña dibujó, por fin, una figura pequeña. Un niño. Con chispas negras en las manos.');
      await say('mary','Lo soñé otra vez. El niño de las chispas. Me tomaba de la mano y me decía algo. No me acuerdo qué.');
      await say('mary','Drake. ¿Tú dónde estabas la Noche de Ceniza?');
      const i=await choose(['«En mi casa. Creo. No me acuerdo bien de esa noche.»','«No lo sé, Mary. Y eso me asusta.»','«¿Por qué? ¿Crees que era yo?»']);
      if(i===0){aff('mary',6);await say('mary','Nadie se acuerda bien de esa noche. Es raro, ¿no? Toda una ciudad con el mismo agujero en la memoria.')}
      if(i===1){aff('mary',10);await say('mary','A mí también. Es lo primero que nos asusta igual.')}
      if(i===2){aff('mary',8);S.f.maryDrew=1;await N('Mary no contesta. Mira el dibujo, mira a Cam, y guarda la hoja en su libro de escarcha sin decir nada.')}}
  }},
  stephanie:{l:'Stephanie · Jardín del ala sur',bg:'patio',cls:'gold',async run(v){
    music('princesa');
    if(v===1){await N('La princesa tomó el Patio de Armas. Literalmente. Mandó traer una mesa de té, un mantel bordado y cuatro guardias que miran a todos lados menos a ella.');
      await say('stephanie','¡Drake! Siéntate. Te invito el té. Bueno, el reino te invita el té. Es lo mismo pero suena más grande.');
      await say('stephanie','Pregunta número cuarenta y siete: ¿qué se siente ser odiado por todo un reino?');
      const i=await choose(['«Se siente igual que tomar té con la princesa de ese reino.»','«Uno se acostumbra. Mi madre no.»','«¿Qué se siente ser amada por todo un reino?»']);
      if(i===0){aff('stephanie',8);await say('stephanie','...Eso fue muy grosero. Y muy bueno. Lo anoto con estrellita.')}
      if(i===1){aff('stephanie',10);S.f.stMama=1;await say('stephanie','Tu madre. No había pensado en tu madre. En los libros solo sale tu padre. Como si las familias de los traidores no tuvieran madres.');await say('stephanie','...Le voy a mandar algo. No sé qué. Algo útil. Una manta, o diez.')}
      if(i===2){aff('stephanie',6);await say('stephanie','Nadie me ama, Drake. Aman la corona. La corona va encima de mi cabeza, y la gente le habla al sombrero.');await say('stephanie','...No anotes eso. Digo, no lo recuerdes.')}}
    else{await N('La mesa de té otra vez. Esta vez no hay guardias. La princesa los mandó a «contar palomas».');
      await say('stephanie','Drake, te voy a confesar algo. Pero si se lo cuentas a alguien, te mando a la torre de los presos. Tengo una. Bueno, mi padre tiene una.');
      await say('stephanie','No tengo amigos. Ni uno. Tengo damas de compañía que me dicen que todo me queda precioso. Eres la primera persona que me dice que no a la cara.');
      const i=await choose(['«Entonces tienes uno.»','«Sigue haciendo preguntas raras y tendrás más.»','«Las damas de compañía tienen razón. Ese moño te queda precioso.»']);
      if(i===0){aff('stephanie',12);S.f.stFriend=1;await say('stephanie','...Uno. Tengo uno. Lo voy a escribir en la primera página del cuaderno. Con tinta de oro.')}
      if(i===1){aff('stephanie',6);await say('stephanie','Mis preguntas no son raras. Son científicas. Y reales. Científicas y reales.')}
      if(i===2){aff('stephanie',8);await say('stephanie','¡No! ¡No hagas eso! ¡Tú no! Tú eres el que dice la verdad. Si tú también me dices que estoy preciosa, ya no sé a quién creerle.');await N('Se tapa la cara con el cuaderno. Pero se le ven las orejas, rojas como fresas.')}}
  }},
  vanessa:{l:'Vanessa · Botica Baltimore',bg:'barrio',async run(v){
    music('ciudad');
    if(v===1){await N('El Barrio de los Brazales sin toque de queda. La gente sale de noche por primera vez en diez años. Hay música en la plaza del pozo. La Botica Baltimore tiene la puerta abierta.');
      await N('Detrás del mostrador, el retrato ya no tiene la tela negra. Es una mujer de pelo oscuro y ojos rojos, sonriendo con los colmillos al aire.');
      await say('vanessa','Mi padre lo destapó anoche. No dijo nada. Lo destapó y se sentó a mirarlo dos horas. Después se fue a dormir.');
      const i=await choose(['«Se parece a ti cuando sonríes.»','«¿Cómo se llamaba?»','Ayudarla a moler hierbas en el mortero']);
      if(i===0){aff('vanessa',10);await say('vanessa','Yo no sonrío así. ...Bueno, ahora sí. Por tu culpa.')}
      if(i===1){aff('vanessa',8);await say('vanessa','Selina. Selina Baltimore. Es la primera vez que lo digo en voz alta fuera de esta casa.')}
      if(i===2){aff('vanessa',6);await N('Muelen hierbas una hora. El padre de Vanessa pasa, ve a Cam con el mortero, y por primera vez dice una frase entera: «Muy fino. Más grueso».')}}
    else{await N('La azotea de la Torre Este. Vanessa trajo dos tazas otra vez. Esta vez las dos huelen normal.');
      if(S.f.rtVanessa==='unica')await say('vanessa','La princesa te sigue como un perrito con corona. No me molesta. Me molesta muchísimo. Son cosas distintas.');
      else await say('vanessa','La princesa te sigue a todas partes. Felix ya hace apuestas. Yo aposté a que te cansas tú primero.');
      await say('vanessa','Y Mary... Mary está mal, Drake. Huele a nieve todo el tiempo. Hasta en sueños. Ten cuidado con ella. No porque sea peligrosa. Porque está rota, y lo roto corta.');
      const i=await choose(['«Tú también estabas rota. Y mírate.»','«¿Celosa?»','«Lo sé. Por eso no la voy a dejar sola.»']);
      if(i===0){aff('vanessa',10);await say('vanessa','Yo sigo rota. Solo aprendí dónde están los pedazos. ...Gracias por ayudarme a encontrarlos.')}
      if(i===1){aff('vanessa',6);await say('vanessa','Hija de boticario, Drake. Sé exactamente cuánto veneno lleva un té. No me provoques.')}
      if(i===2){aff('vanessa',8);await say('vanessa','Eso. Eso es lo que me gusta de ti. Aunque a veces me gustaría que te quedaras un poco menos con todos.')}}
  }},
  alice:{l:'Alice · Capilla de la Luz',bg:'capilla',async run(v){
    music('aula');
    if(v===1){await N('Alice prende las velas de la Noche de Ceniza. Pero hoy son trescientas trece. Prendió una nueva. La deja aparte, junto a las otras dos que nunca cuenta.');
      await say('alice','Por la madre de Vanessa. No estaba en la lista. Grey la borró. Yo la vuelvo a escribir con fuego.');
      await say('alice','La princesa vino a la capilla ayer. Se arrodilló. No rezó. Me preguntó si la Luz sabe mentir.');
      const i=await choose(['«¿Y qué le dijiste?»','«¿La Luz sabe mentir?»','Prender una vela para la madre de Mary']);
      if(i===0){aff('alice',8);await say('alice','Que la Luz no. Que los que hablan en su nombre, todo el tiempo. Se fue muy pensativa. Creo que le gustó.')}
      if(i===1){aff('alice',6);await say('alice','La Luz no habla, Drake. Por eso nunca miente. Los que mienten somos los que la traducimos.')}
      if(i===2){aff('alice',10);S.f.aliceIria=1;await N('Cam la prende. Esta vez la chispa sale azul, no negra. Alice abre mucho los ojos.');await say('alice','...Eso no lo había visto nunca. Tu fuego cambió de color. Por ella.')}}
    else{await N('La capilla de noche. Alice tiene otra vez el libro de cuentas de la Orden. Esta vez lo tiene abierto en una página arrancada a medias.');
      await say('alice','La Orden tiene una partida más vieja que la de Grey. Diez años. «Pensión de la Casa Jace.» Cada mes, desde la Noche de Ceniza. Firmada por la Corona.');
      await say('alice','La Corona le paga una pensión a la hija de una mujer que, según los libros, murió por accidente. ¿Desde cuándo la Corona paga los accidentes, Drake?');
      const i=await choose(['«Desde que no fueron accidentes.»','«¿Mary lo sabe?»','«Alice, deja de robar libros de la Orden.»']);
      if(i===0){aff('alice',8);S.f.alicePension=1;await say('alice','Eso pienso yo. La pensión no es caridad. Es silencio, pagado a plazos.')}
      if(i===1){aff('alice',6);S.f.alicePension=1;await say('alice','No. Y no voy a ser yo quien se lo diga. Pero alguien tiene que hacerlo. Y creo que va a ser alguien con chispas en las manos.')}
      if(i===2){aff('alice',4);await say('alice','No los robo. Los leo fuera de su sitio. La Luz entiende de geografía.')}}
  }},
  melanie:{l:'Melanie · Patio de Armas',bg:'patio',async run(v){
    music('prueba');
    if(v===1){await N('Melanie entrena con la cinta azul en el pelo. La princesa está sentada en la valla, mirando. Melanie hace como que no la ve. Lo hace muy mal.');
      await say('melanie','Drake. Dile a tu princesa que deje de mirarme. Me pone nerviosa. Cada vez que fallo, anota.');
      const i=await choose(['«No es mi princesa.»','«Entrena conmigo. Así te mira a los dos.»','«Fallas porque estás pensando en tu padre.»']);
      if(i===0){aff('melanie',6);await say('melanie','Ah, ¿no? Pues ella cree que sí. Lo dice en voz alta. Muy alta.')}
      if(i===1){aff('melanie',10);await N('Entrenan juntos. La princesa aplaude cada golpe, incluso los que fallan. Melanie termina riéndose, contra su voluntad.');await say('melanie','Bueno. Es útil para algo. Aplaude con ganas.')}
      if(i===2){aff('melanie',8);S.f.melPadre=1;await say('melanie','...Mi padre me volvió a escribir. Dice que la princesa está aquí para vigilarte. Que el rey la mandó. Que me aleje antes de que caiga la corona encima de todos.')}}
    else{await N('Melanie te espera en el patio con dos espadas de práctica. Te lanza una.');
      await say('melanie','Te prometí que algún día te iba a ganar un duelo limpio. Hoy no. Hoy solo quiero pegarle a algo que no sea un poste.');
      await say('melanie','Mi padre arrestó al tuyo la mañana después de la Noche de Ceniza. Esta semana le pregunté por carta dónde lo arrestó. Me contestó: «En la Plaza de la Fuente. Tenía a su hijo en brazos».');
      const i=await choose(['«¿A mí? ¿Yo estaba ahí?»','«Tu padre nunca lo dijo en el juicio.»','Bajar la espada sin decir nada']);
      if(i===0){aff('melanie',10);S.f.melPlaza=1;await say('melanie','Eso dice. Que tenías diez años y no te despertabas. Que tenías las manos negras como el carbón.')}
      if(i===1){aff('melanie',8);S.f.melPlaza=1;await say('melanie','No. Porque no hubo juicio de verdad. Alice tiene razón: no hay papeles. Mi padre arrestó a un hombre con un niño dormido en brazos, y lo mataron a la semana.')}
      if(i===2){aff('melanie',6);S.f.melPlaza=1;await N('Melanie baja la suya también. Se sientan en la arena, uno al lado del otro, sin pelear.');await say('melanie','Lo arrestó en la Plaza de la Fuente. Contigo en brazos. Perdón. No sé por qué te pido perdón yo.')}}
  }},
  felix:{l:'Felix · Habitación catorce',bg:'dormitorio',async run(v){
    music('cuarto');
    if(v===1){await N('Felix tiene un plato de pasteles de crema en la cama. Pasteles caros. Del palacio.');
      await say('felix','Antes de que digas nada: sí, la princesa me sobornó. Seis pasteles a cambio de tu horario. Ya me comí cuatro. No hay devoluciones.');
      const i=await choose(['Comerse uno de los dos que quedan','«Felix. Otra vez vendiéndome.»','«¿Al menos le diste un horario falso?»']);
      if(i===0){aff('felix',8);await say('felix','¡Eh! ...Bueno, es justo. Es tu horario. Te corresponde un pastel por derechos de autor.')}
      if(i===1){aff('felix',4);await say('felix','¡No es lo mismo! ¡Ella no quiere hacerte daño! Quiere saber a qué hora te bañas para... no, eso suena mal. Para saber cuándo no buscarte. Eso.')}
      if(i===2){aff('felix',10);S.f.felFalso=1;await say('felix','Le dije que los martes cantas en el coro de la capilla. Mañana la vas a ver ahí esperándote con su cuaderno. Es mi obra maestra.')}}
    else{await N('Felix está sentado en la ventana, con una carta abierta en las rodillas. Por primera vez desde que lo conoces, no habla primero.');
      await say('felix','Las deudas de mi padre desaparecieron. Todas. Alguien las pagó esta mañana. Sin firma. Con sello rojo.');
      await say('felix','El sello tiene una corona, Cam. La corona de los Kingless.');
      const i=await choose(['«¿La princesa?»','«¿El rey?»','«Lo que sea, no se lo debes a nadie. Las deudas eran de tu padre.»']);
      if(i===0){aff('felix',6);await say('felix','Le pregunté. Se puso roja y me dijo que no sabe de qué le hablo. Luego me regaló otro pastel. Así que sí, fue ella. Y no quiere que se sepa.')}
      if(i===1){aff('felix',6);S.f.felRey=1;await say('felix','Eso me da miedo. Grey compró las deudas para que te vigilara. Si ahora las compra el rey... ¿qué va a querer él?')}
      if(i===2){aff('felix',10);await say('felix','...Eso es lo más bonito que me han dicho desde que me dijiste que te gané a las cartas. Lo cual, aclaro, nunca pasó.')}}
  }}
};
async function freeTime2(n){
  S.f.ft2=S.f.ft2||{};
  await bg('corredor','gold');music('academia');
  await N(n===4?'La academia vuelve a respirar. Por primera vez en semanas, una tarde entera sin nada que salvar.':n===1?'Pasan unos días. La princesa ya tiene el cuaderno por la mitad. Mary sigue sin dormir.':n===2?'Otra tarde libre. Los rumores dicen que la Plaza de la Fuente cruje de noche, como un lago que se va a romper.':'Mañana es luna llena. La primera desde que la Grieta se quedó con hambre.');
  await N('Tarde libre. ¿Con quién pasa Cam la tarde?');
  const keys=Object.keys(FT2);
  const i=await choose(keys.map(k=>FT2[k].l+((S.f.ft2[k]||0)>=2?' (ya la conoces bien)':'')));
  const k=keys[i];S.f.ft2[k]=(S.f.ft2[k]||0)+1;
  await bg(FT2[k].bg,FT2[k].cls||'');
  const v=S.f.ft2[k];
  if(v<=2)await FT2[k].run(v);
  else{await N(k==='felix'?'Felix y Cam se quedan despiertos hasta tarde, hablando de nada. A veces eso es justo lo que hace falta.':`Cam pasa la tarde con ${CH[k].n}. No pasa nada especial. Y por eso mismo, se siente especial.`);aff(k,4)}
  S.f.lastFT2=k;save();
}
async function a2ft1(){await freeTime2(1)}
async function a2ft2(){await freeTime2(2)}
async function a2ft3(){await freeTime2(3)}

// ---------- 4. La princesa no se rinde
async function a2c4(){
  music('princesa');
  await bg('corredor');
  await N('Día doce de la Investigación Real. La princesa aparece en todas partes.');
  await N('En el comedor, sentada enfrente. En la biblioteca, detrás del estante de Botánica. En el Patio de Armas, en la valla. En la puerta del baño de los chicos, de espaldas, con el cuaderno, «solo para saber cuánto tardas».');
  await say('felix','Cam, tienes que esconderte. Por tu salud mental. Y por la mía, que duermo debajo de sus zapatos.');
  toast('Escóndete de la princesa: tres intentos',3200);
  const spots=[['Detrás de la estatua del fundador','En el armario de las escobas','Entre los alumnos de la clase general'],['En la torre del reloj','En la cocina, detrás de los sacos de harina','Debajo de la mesa del comedor'],['En la capilla, en la primera banca','En el tejado de la Torre Este','En la cama de Felix, bajo las mantas']];
  const caught=['¡Ajá! El fundador no tiene sombra de lanza. Tú sí. Anotado: escondite número uno, pésimo.','¡Te encontré! Huele a escoba y a vergüenza. Anotado: escondite número dos, peor.','¡AJÁ! ¡Te vi! Bueno, te olí. Anotado: escondite número tres. No hay escondite número cuatro, Drake. Ya me sé todos.'];
  let hid=0;
  for(let r=0;r<3;r++){const j=await choose(spots[r]);
    if(r===2&&j===1){hid=1;await N('Desde el tejado de la Torre Este se ve toda la academia. Cam ve a la princesa abajo, dando vueltas por el patio, cada vez más enojada.');await N('Al rato se sienta en un banco y deja el cuaderno a un lado. Y se queda mirando al cielo, sola, como si de verdad hubiera perdido algo.');break}
    await say('stephanie',caught[r])}
  S.f.hide=hid;
  if(hid){await N('Cam baja del tejado. No sabe muy bien por qué. Se sienta en el otro extremo del banco.');await say('stephanie','...Ganaste. Una vez. No te acostumbres.');aff('stephanie',8)}
  else aff('stephanie',4);
  await say('stephanie','Drake. Ya sé lo que comes, cuánto duermes y que roncas bajito. Me falta lo único importante. Y no te lo puedo preguntar. Te lo tengo que ver.');
  await say('stephanie','Quiero ver tu rayo. De cerca. En un duelo. Ahora.');
  const i=await choose(['«No peleo con princesas.»','«Está bien. Pero no me voy a dejar ganar.»','«¿Y si te hago daño? Tu padre me manda a la plaza de la catedral.»']);
  if(i===0)await say('stephanie','Qué bueno, porque no vas a pelear con una princesa. Vas a pelear con Stephanie. Ella sí pelea. La princesa mira.');
  if(i===1){aff('stephanie',6);await say('stephanie','Si te dejas ganar, te mando a la torre de los presos. Y si me ganas, también, pero con una manta.')}
  if(i===2){aff('stephanie',3);await say('stephanie','Mi padre ya mandó a un Drake a esa plaza. No va a mandar a otro. No mientras yo... no mientras yo esté mirando.')}
  await bg('patio');
  await N('Patio de Armas. Media academia se juntó en la valla. El examinador, con el brazo todavía en cabestrillo, se frota la cara con la mano buena.');
  await say('ex','Primero un Hale, ahora una Kingless. Drake, ¿tú no puedes pelear con gente normal? A primera sangre. Y que nadie le rompa nada a la heredera, que el papeleo de eso es una guerra.');
  await N('La princesa se quita los guantes de encaje. Entre sus palmas se enciende una llama rosada, brillante, que no quema el aire sino que lo hace cantar.');
  await say('stephanie','Llama Real. La tienen todos los Kingless. Mi padre la usa para prender la chimenea. Yo la uso para esto.');
  heal();
  await fightUntilWin({foe:'stephanie',where:'hall',music:'duelo',intro:'¡Stephanie Kingless enciende la Llama Real!',after:'princesa'},'La princesa baja las manos. «¿Ya? ¿Eso era todo? Levántate, Drake. No vine desde el palacio para esto.»');
  await N('Al último golpe, el rayo negro de Cam y la llama rosada chocan en el aire. Por un instante, el patio entero se llena de chispas de los dos colores.');
  await N('La princesa cae sentada en la arena. Tiene el pelo despeinado, una mancha de hollín en la nariz y la sonrisa más grande que nadie le ha visto nunca.');
  await say('stephanie','Es el mismo. Es el mismo rayo.');
  await say('cam','¿El mismo que qué?');
  await N('Ella mira a los lados. Hay demasiada gente. Lo toma de la manga y se lo lleva detrás de la armería, donde no hay nadie.');
  music('triste');
  await say('stephanie','La Noche de Ceniza yo tenía diez años. Mi padre cerró las puertas del palacio y nos encerró a mi madre, a mi hermanita y a mí en la torre más alta. Desde la ventana se veía toda la ciudad ardiendo.');
  await say('stephanie','Y vi un rayo. Negro. Subió desde el Barrio Alto, desde una plaza con una fuente. Pegó en la Grieta. Y la Grieta se cerró.');
  await say('stephanie','Al día siguiente, mi padre dijo que Aldric Drake había abierto la Grieta con un rayo negro. Y yo pensé: no. Yo lo vi. El rayo la cerró.');
  await say('stephanie','Tenía diez años. Nadie le cree a una niña de diez años. Ni siquiera la niña. Diez años pensando que me lo había inventado.');
  await say('stephanie','Hasta que el mes pasado llegó un informe al palacio: el hijo de Drake partió un Centinela de Ceniza con un rayo negro. Y me escapé. Bueno, le dije a mi padre que quería estudiar. Pero me escapé.');
  const k=await choose(['«¿Por eso me sigues a todas partes?»','«No sé qué pasó esa noche. No me acuerdo de nada.»','«Gracias por creerle a esa niña.»']);
  if(k===0){aff('stephanie',6);await say('stephanie','Te sigo porque quiero saber si eres real. Si lo que hiciste es verdad. Si lo que yo vi es verdad. Si tú eres verdad, entonces yo no estaba loca.')}
  if(k===1){aff('stephanie',8);S.f.stMem=1;await say('stephanie','¿Nada? ¿Nada de nada? ...Entonces somos dos con un agujero en la misma noche. Lo vamos a llenar juntos. Es una orden real. Con sello.')}
  if(k===2){aff('stephanie',12);S.f.stThanks=1;await N('La princesa abre la boca. La cierra. Se le llenan los ojos de lágrimas, de golpe, como a los niños.');await say('stephanie','¡No me hagas llorar detrás de una armería! ¡Soy la heredera de un reino! ...Gracias. Idiota. Gracias.')}
  await say('stephanie','Una cosa más. Escuché a la directora hablar con un inquisidor. La Plaza de la Fuente cruje de noche. Y la que está escuchando ese ruido desde la Torre Oeste es tu amiga de hielo.');
}

// ---------- 5. La Plaza de la Fuente
async function a2c5(){
  music('hielo');
  await bg('biblioteca');
  await N('Esa misma tarde, Mary encuentra a Cam en la biblioteca. Tiene el abrigo puesto y la cinta azul de niña atada a la muñeca.');
  await say('mary','Voy a ir a la Plaza de la Fuente. Hoy. Llevo diez años sin atreverme y esta mañana me desperté con la cara llena de escarcha y la palabra «ven» escrita en el espejo. Con mi letra.');
  await say('mary','No te estoy pidiendo que vengas. Te estoy avisando. Por si no vuelvo, que alguien sepa dónde buscar.');
  const i=await choose(['«Voy contigo.»','«Mary, eso suena exactamente a una trampa.»','«Si no vuelves, te voy a buscar. Así que mejor voy de una vez.»']);
  if(i===0)aff('mary',6);
  if(i===1){aff('mary',4);await say('mary','Claro que es una trampa. Por eso voy. Las trampas son la única forma de saber quién las puso.')}
  if(i===2)aff('mary',10);
  await say('mary','...Está bien. Pero la plaza está cerrada por orden real. Hay guardias de la corona en la cerca. No nos van a dejar...');
  await say('stephanie','¿Cerrada por orden real? ¿Alguien dijo orden real?');
  await N('La princesa sale de detrás del estante de Botánica. Tiene el cuaderno, un abrigo de piel rosado y una sonrisa de quien lleva media hora escuchando.');
  await say('mary','...¿Nos estabas espiando?');
  await say('stephanie','Estaba investigando. En voz baja. Y mi orden real es más real que cualquier cerca. Así que o voy con ustedes, o no van.');
  const j=await choose(['«Viene con nosotros.»','Mirar a Mary: «Tú decides.»']);
  if(j===1){aff('mary',6);await say('mary','...Que venga. Pero si anota algo de mi madre en ese cuaderno, se lo congelo.');await say('stephanie','Trato hecho. Anotaré en el aire.')}
  else{aff('stephanie',4);await N('Mary suspira. Una nubecita de escarcha le sale de la boca.')}
  await bg('ruinas','night');
  await N('El Barrio Alto. Calles de casas ricas, con balcones y escudos de familia. Todas vacías. Todas con las ventanas reventadas hacia afuera, como si algo hubiera respirado muy fuerte desde dentro.');
  await N('La princesa enseña su anillo al guardia de la cerca. El guardia palidece, hace una reverencia y abre el candado sin decir nada.');
  await N('Del otro lado, todo es hielo. Las calles, las fuentes, los faroles. Hay gente congelada en mitad de la carrera, con la boca abierta, desde hace diez años. Mary camina entre ellos sin mirarlos.');
  await say('stephanie','(muy bajo) Mi padre dijo que esta plaza se cerró por peligro de derrumbe. No dijo que había gente adentro.');
  await say('mary','Mi madre está en la fuente. En el centro. Lo sé. Siempre lo supe. Busquemos tres cosas antes de llegar. Las tres cosas que yo dejé aquí.');
  await say('mary','Mi cinta. Mi recuerdo. Y el niño.');
  toast('Explora las ruinas heladas: 3 recuerdos y la salida al centro de la plaza',4200);
  heal();S.pot=Math.max(S.pot,3);save();
  music('bosque');
  await forest({
    fight:async k=>{bgEl.style.backgroundImage='url(assets/ruinas.jpg)';bgEl.className='night';const ok=await battle({foe:k,where:'ice',allies:['mary','stephanie'],after:'bosque'});if(!ok){heal();await N('Cam abre los ojos en la nieve. Mary le está frotando las manos para que no se le congelen. La princesa le grita al monstruo que se fue, en idioma real.');hideText()}return ok},
    pick:ruinaClue,
    v:ruinaEstatuas
  },RUINAS);
  await bg('ruinas','night');
  await N('El centro de la plaza. La fuente es un bloque de hielo del tamaño de una casa, azul y transparente.');
  await N('Adentro, flotando, hay una mujer de pelo blanco con los brazos abiertos. Tiene los ojos cerrados. Parece dormida. Lleva diez años así.');
  await say('mary','...Mamá.');
  await N('Mary pone la mano en el hielo. Y el hielo responde. Desde dentro, despacio, la mujer abre los ojos.');
  await N('Son negros. Completamente negros. Y sonríe con una boca que es demasiado ancha para una cara humana.');
  shake();sfx('big');
  await say('dama','Ya era hora, mi amor. Te tardaste diez años.');
  await N('Mary retrocede. La fuente cruje. La sonrisa de la mujer se cierra despacio, y sus ojos vuelven a cerrarse, como si nunca se hubieran abierto.');
  await say('stephanie','Eso... eso no era una persona. ¿Verdad? Díganme que no era una persona.');
  await say('mary','Era la cara de mi madre. Pero no era mi madre. Mi madre nunca me llamaba «mi amor». Me llamaba «copito».');
  await N('Salen de la plaza sin hablar. Detrás, en el silencio del hielo, alguien empieza a cantar una canción de cuna.');
  gainExp(30,'Ruinas heladas');
}
async function ruinaClue(n){
  const C=[
    async()=>{await N('Recuerdo: una cinta azul de niña, congelada al borde de una fuente pequeña. Es igual a la que Mary lleva en la muñeca. Es la otra mitad.');
      await say('mary','Mi madre me hizo dos trenzas esa noche. Para la fiesta del barrio. Una cinta se perdió. Diez años guardando una sola.');aff('mary',3)},
    async()=>{await N('Recuerdo: una página de cuaderno, protegida en un bloque de hielo como en un frasco. Letra de mujer, apurada.');
      await N('«Si el sello funciona, Mary no va a recordar nada. Morwen dice que es mejor así. Que una niña no puede cargar con esto. Perdóname, copito. Quédate quieta. Quédate quieta y no tengas miedo.»');
      await say('mary','...Quédate quieta. Era ella. Era su voz. Durante diez años pensé que me había congelado de miedo.');await N('Mary aprieta el papel contra el pecho. No llora. La escarcha sí: le cae de las pestañas como si lloviera hacia abajo.')},
    async()=>{await N('Recuerdo: una lanza de juguete, de madera, quemada de negro de punta a punta. Tallado en el mango, con letra torcida de niño: «C. D.».');
      await say('stephanie','C. D. ...Cam Drake. Drake, esta es tuya.');
      await N('Cam la toma. Y por un segundo no está en la plaza. Está aquí mismo, pero diez años antes, y le arden las manos, y una voz grave le dice: «No sueltes, hijo. Si sueltas, se la lleva».');
      await N('El recuerdo se corta como un hilo. Cam está de rodillas en la nieve. Mary le está sujetando la cara con las dos manos heladas.');
      await say('mary','Estabas aquí. Tú estabas aquí esa noche. El niño de las chispas eras tú.');S.f.lanzita=1;aff('mary',5)}
  ];
  sfx('seal');await C[Math.min(n,3)-1]();hideText();
}
async function ruinaEstatuas(){
  music('misterio');
  await N('En una esquina de la plaza, doce personas congeladas forman un círculo. No huían. Estaban tomadas de las manos, mirando hacia la fuente.');
  await N('En las capas llevan bordada una estrella de seis puntas. La princesa la reconoce antes que nadie.');
  await say('stephanie','Es el escudo de los magos de la corona. Los que, según la versión oficial, cerraron la Grieta al amanecer.');
  await say('stephanie','No la cerraron al amanecer. No la cerraron nunca. Están aquí. Congelados. Sosteniendo algo.');
  const i=await choose(['«Están sosteniendo el sello. Desde hace diez años.»','Poner la mano en el hombro de la princesa','«Tu padre lo sabía.»']);
  if(i===0){aff('mary',4);await say('mary','Doce magos y mi madre. Trece personas haciendo de cerca para que la Grieta no se mueva. Y el libro dice «accidente».')}
  if(i===1){aff('stephanie',8);await N('La princesa no se aparta. Le tiembla el hombro. Respira hondo, dos veces, como le enseñaron en el palacio para no llorar en público.');await say('stephanie','Estoy bien. Las princesas siempre están bien. Es lo primero que te enseñan.')}
  if(i===2){aff('stephanie',2);S.f.stAcusa=1;await say('stephanie','¡No lo sabes! ¡No sabes nada de mi padre!');await say('stephanie','...Perdón. Perdón. Es que yo tampoco lo sé. Y eso es peor.')}
  hideText();music('bosque');
}

// ---------- 6. El Archivo Real
async function a2c6(){
  music('princesa');
  await bg('dormitorio','night');
  await N('Dos noches después. Golpes en la ventana del cuarto catorce. Felix ni se mueve: ya se acostumbró a las chicas en la ventana.');
  await N('Es la princesa. Colgada de una cuerda de sábanas atadas, con la capucha de un abrigo negro y el pelo rosado asomando por todos lados.');
  await say('stephanie','Vístete. Nos vamos al palacio. Al Archivo Real. Esta noche.');
  await say('cam','¿Al palacio? ¿De tu padre?');
  await say('stephanie','Hay un papel. La mañana después de la Noche de Ceniza, mi padre firmó dos. La sentencia de tu padre la conoce todo el mundo. El otro está en el Archivo, en la cámara de los sellos. Y yo tengo la llave.');
  await say('stephanie','Bueno. Tengo un dibujo de la llave. Y una horquilla. Es casi lo mismo.');
  await N('Mary los espera abajo, en el patio, sin abrigo. Ya no siente el frío. Desde la plaza, nada le da frío.');
  await say('mary','La de rosado me lo dijo. Si hay un papel con el nombre de mi madre, quiero leerlo con mis ojos.');
  await bg('archivo','night');music('tension');
  await N('Los túneles del palacio son de mármol blanco y huelen a cera de abeja. Cada veinte pasos, una antorcha y un guardia de capa roja.');
  toast('Llega a la cámara de los sellos sin que te vean',3000);
  let seen=0;
  const st=[
    ['Hay un guardia en el cruce. ¿Qué hacen?',['Esperar a que dé la vuelta','Que la princesa lo distraiga','Que Mary congele el suelo para que resbale'],[0,2]],
    ['Una puerta de hierro con tres cerraduras. Pasos que se acercan.',['Que la princesa use la horquilla','Romper la cerradura con el rayo','Esconderse detrás de un tapiz'],[0,2]],
    ['La cámara de los sellos. Una guardia dormida en una silla, justo delante.',['Pasar de puntitas','Que Mary le enfríe la taza para que se despierte a buscar otra','Que Cam le quite las llaves del cinto'],[1,0]]];
  for(const [t,o,good] of st){await N(t);const k=await choose(o);
    if(good.includes(k)){sfx('ok');await N(['Funciona. Pasan por detrás sin que nadie los vea.','Funciona, por poco. Nadie se entera.'][good.indexOf(k)])}
    else{seen++;sfx('bad');await N('Un ruido. El guardia mira. Por un segundo, nadie respira.');if(seen<2)await N('Pasa de largo. Suerte.')}}
  if(seen>=2){await say('guardia','¡Alto! ¿Quién anda ahí?');
    await say('stephanie','¡Nadie! ¡Es decir, yo! ¡La princesa! ¡Volviendo de una cena! ¡Muy tarde!');
    await say('guardia','Alteza. Con todo respeto, la cámara de los sellos está prohibida incluso para usted. Órdenes de Su Majestad. Le pido que se aleje.');
    await say('stephanie','Y yo le pido que se haga a un lado. Con todo respeto también.');
    heal();await fightUntilWin({foe:'guardia',where:'hall',allies:['mary','stephanie'],music:'duelo',intro:'¡La capitana de la guardia desenvaina!',after:'oscuro'},'La capitana te desarma. La princesa grita: «¡Otra vez! ¡Exijo otra vez!» Y, extrañamente, la capitana obedece.');
    await N('La capitana cae de rodillas, sin aliento. Mira a la princesa con algo que no es enojo. Es cansancio.');
    await say('guardia','Su madre también se escapaba a esta cámara, Alteza. A su edad. Yo nunca la vi. Hoy tampoco la vi a usted.');S.f.capitana=1}
  else gainExp(20,'Sigilo');
  await N('La cámara de los sellos es pequeña y redonda. En las paredes, cajones de bronce con fechas. Mary encuentra el de la Noche de Ceniza antes que nadie: está escarchado por fuera.');
  await N('Adentro hay un solo papel. Pergamino grueso. Sello de cera negra.');
  await N('«ACTA DEL PRIMER SELLO. Por orden de Su Majestad el Rey de Solmira, de la Casa Kingless, se autoriza el Rito de Cierre sobre la Plaza de la Fuente.»');
  await N('«Ejecutores: Aldric Drake, Lanza Tormenta. Iria Jace, Maga Mayor de Escarcha. Morwen Vale, Maga Mayor de Sellos.»');
  await N('«Anclas del sello, por ser los únicos de la sangre adecuada: el hijo de Drake, para la mitad del rayo. La hija de Jace, para la mitad del hielo. Mientras las anclas vivan, el sello resiste.»');
  await N('Y más abajo, con otra tinta, otra letra, la letra del rey:');
  await N('«Que el pueblo no sepa que el sello existe. Que nadie busque a las anclas. Que alguien cargue con la noche. Drake se ofreció.»');
  music('hielo');
  await say('mary','...Anclas. Nos usaron de anclas. A dos niños de diez años.');
  await say('mary','Por eso no duermo. Por eso hace frío donde me siento. No es miedo. Es el sello. Lo llevo dentro.');
  await say('cam','Y mi padre... se ofreció. Para que nadie buscara al hijo de Drake. Para que nadie me buscara a mí.');
  await N('La princesa tiene el papel en las manos. Lee la última línea una vez, dos, tres. Las manos le tiemblan tanto que el sello de cera se agrieta.');
  await say('stephanie','Mi padre. Mi padre escribió esto. «Que alguien cargue con la noche.» Como quien pide que alguien cargue con un baúl.');
  const i=await choose(['«No es tu culpa, Stephanie.»','«Ahora sabes lo mismo que nosotros. ¿Qué vas a hacer?»','Abrazar a Mary, que no se ha movido']);
  if(i===0){aff('stephanie',10);S.f.stName=1;await say('stephanie','...Me dijiste Stephanie. No Alteza. Stephanie.');await say('stephanie','No es mi culpa. Pero es mi apellido. Y voy a hacer algo con él. Todavía no sé qué. Algo que no quepa en un papel con sello.')}
  if(i===1){aff('stephanie',8);await say('stephanie','Lo que hago siempre: averiguar. Pero esta vez no para mi cuaderno. Para ustedes.');await N('Arranca la página de «Investigación Real n.º 1» donde dice «Objeto de estudio: Cam Drake». Debajo escribe: «Aliados». Dos nombres.')}
  if(i===2){aff('mary',12);S.f.maryHug=1;await N('Mary no se mueve. Durante diez años no se movió. Pero cuando Cam la abraza, ella levanta las manos, despacio, y le agarra la capa por la espalda con los puños cerrados.');await say('mary','No me sueltes. Esta vez no me sueltes.')}
  music('misterio');
  await N('Antes de irse, la princesa se detiene frente a un armario de cristal al fondo de la cámara. Adentro, sobre terciopelo rojo, hay una lanza. Una de verdad.');
  await N('El asta es de acero azul, con anillos de oro. La punta tiene forma de rayo. Una etiqueta de papel amarillo cuelga del mango: «Prueba del crimen de Aldric Drake. Que nadie la toque».');
  await say('stephanie','La Lanza Tormenta. La que usaba tu padre en las tres guerras. Mi padre la guardó aquí como si fuera un trofeo.');
  const lz=await choose(['Tomarla','«No es mía. Era de él.»','Mirar a la princesa: «Si me la llevo, es robo.»']);
  if(lz===1){aff('mary',4);await say('mary','Era de él. Y él te la dejaba a ti, Drake. Lo dijo esa noche en la plaza. «No sueltes.» Tómala.')}
  if(lz===2){aff('stephanie',6);await say('stephanie','No es robo. Es una devolución. Te la devuelvo yo, en nombre de la casa Kingless. Es una orden real. Con sello. Ponle tú el sello.')}
  await N('Cam abre el cristal. Al tocar el asta, la lanza está fría y muerta, como un instrumento al que le cortaron las cuerdas. Pero es mucho más ligera de lo que parece. Y le cabe en la mano como si alguien la hubiera hecho para ella.');
  await N('Deja su lanza vieja en el terciopelo, con el alambre y todo. Que el rey encuentre eso en su vitrina.');
  S.f.lanza='tormenta';sfx('seal');
  toast('Cam consigue la Lanza Tormenta: ataque y magia suben',3600);
  await N('La Lanza Tormenta reemplaza a la vieja. Sube el ataque y la magia de Cam. Todavía no responde a su rayo. Está dormida.');
  await N('Salen del palacio antes del amanecer. Nadie los detiene. Arriba, en una ventana de la torre más alta, una sombra los mira irse. Tiene corona.');
}

// ================= Recuerdo animado: la Noche de Ceniza vista por los ojos de Cam niño (Acto 2, pelea con la Dama) =================
// Solo es el fondo (la ilustración assets/recuerdo.jpg, animada): el texto sigue saliendo flotante con black(). Cada línea nueva avanza el recuerdo.
function memoriaFondo(){
  const W=1280,H=720;
  const c=document.createElement('canvas');c.id='mem';c.width=W;c.height=H;
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:#000';
  const blk=$('#blk');blk.before(c);
  const oldBg=blk.style.background,oldSh=blk.style.textShadow;
  blk.style.background='transparent';blk.style.textShadow='0 2px 3px #000,0 0 14px #000,0 0 28px #000';
  const x=c.getContext('2d');
  const im=new Image();let ok=false;im.onload=()=>{ok=true};im.src='assets/recuerdo.jpg';
  // puntos de la ilustración (en píxeles de 1280x720)
  const P={lanza:[677,80],hielo:[925,192],libro:[168,326],manoP:[380,528],manoM:[818,612],iria:[770,330],aldric:[470,250],grieta:[700,110]};
  // a dónde mira el niño en cada línea del recuerdo: [x, y, zoom]
  const LOOK=[[640,380,1.12],[660,190,1.2],[600,560,1.26],[790,320,1.32],[470,240,1.3],[660,250,1.1],[640,360,1.16],[640,380,1.2]];
  const bolt=(pts,t,col,w)=>{x.beginPath();x.moveTo(pts[0][0],pts[0][1]);
    for(let s=0;s<pts.length-1;s++){const a=pts[s],b=pts[s+1];for(let i=1;i<=6;i++){const k=i/6,j=i<6?Math.sin(t*41+s*9+i*12.9)*10:0;x.lineTo(a[0]+(b[0]-a[0])*k+j,a[1]+(b[1]-a[1])*k+(i<6?Math.cos(t*33+i*7.3+s)*7:0))}}
    x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';x.stroke()};
  const zap=(pts,t,a,c1='80,140,255',c2='150,205,255')=>{x.save();x.globalCompositeOperation='lighter';bolt(pts,t,`rgba(${c1},${a*.35})`,24);bolt(pts,t,`rgba(${c2},${a*.8})`,9);bolt(pts,t+.07,`rgba(245,250,255,${a})`,3);x.restore()};
  const glow=(p,r,col,a)=>{if(a<=0)return;x.save();x.globalCompositeOperation='lighter';const g=x.createRadialGradient(p[0],p[1],0,p[0],p[1],r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(p[0]-r,p[1]-r,r*2,r*2);x.restore()};
  const st={ph:0,ti:0,t:0,blink:0,nb:3,lid:1,flashA:0,sky:0,end:false,ember:[],snow:[]};
  for(let k=0;k<46;k++)st.ember.push({x:Math.random()*W,y:Math.random()*H,s:.4+Math.random()*1.2,r:1+Math.random()*2.5});
  const ease=(a,b,k)=>a+(b-a)*Math.min(1,Math.max(0,k));
  let cx=640,cy=380,zoom=1.12,shk=0;
  function frame(dt){
    st.t+=dt;st.ti+=dt;const t=st.t,ph=Math.min(st.ph,LOOK.length-1),L=LOOK[ph];
    // cámara: el niño mira, respira y se mueve un poco (vista en primera persona)
    cx=ease(cx,L[0]+Math.sin(t*.7)*12,dt*1.3);cy=ease(cy,L[1]+Math.sin(t*1.1)*7+(ph>=6?Math.sin(t*.8)*14:0),dt*1.2);zoom=ease(zoom,L[2]+Math.sin(t*.5)*.01,dt*.9);
    if(shk>0)shk=Math.max(0,shk-dt*18);
    // parpadeo: abre los ojos al principio, parpadea, se le hacen pesados en el rojo y se cierran al final
    st.nb-=dt;if(st.nb<=0){st.blink=.22;st.nb=ph>=6?1.4:3+Math.random()*3}
    if(st.blink>0)st.blink-=dt;
    let lidT=ph===0&&st.ti<1.5?1-st.ti/1.5:ph===6?.38:ph>=7?.7:0;if(st.end)lidT=1;
    st.lid=ease(st.lid,Math.max(lidT,st.blink>0?1:0),dt*(st.blink>0?22:ph>=6?1.6:5));
    const flow=ph>=5?Math.min(1,st.ti/2+(ph>5?1:0)):0,close=ph>=6?1:ph===5?Math.min(1,Math.max(0,(st.ti-1.6)/1.8)):0;
    // relámpagos de la Grieta que iluminan el cielo de vez en cuando
    if(Math.random()<dt*(ph>=5?2.2:.9))st.sky=1;st.sky=Math.max(0,st.sky-dt*4);
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,W,H);
    const zx=zoom,hw=W/2/zx+14,hh=H/2/zx+14;cx=Math.min(W-hw,Math.max(hw,cx));cy=Math.min(H-hh,Math.max(hh,cy));const sx=(Math.random()-.5)*shk,sy=(Math.random()-.5)*shk;
    x.setTransform(zx,0,0,zx,W/2-cx*zx+sx,H/2-cy*zx+sy);
    if(ok)x.drawImage(im,0,0,W,H);
    // la Grieta late (se cierra al final)
    const pul=(.25+Math.sin(t*1.7)*.12+st.sky*.5)*(1-close);
    if(ok&&pul>0){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=pul;x.beginPath();x.rect(0,0,W,300);x.clip();x.filter='saturate(1.6)';x.drawImage(im,0,0,W,H);x.restore()}
    glow(P.grieta,520,'255,70,190',.18*(1-close)+st.sky*.15);
    if(close>0){x.save();x.globalAlpha=close*.75;const g=x.createLinearGradient(0,0,0,320);g.addColorStop(0,'#0a0614');g.addColorStop(1,'rgba(10,6,20,0)');x.fillStyle=g;x.fillRect(0,0,W,320);x.restore()}
    // la lanza del padre, el hielo de Iria y el libro de Vale brillan
    glow(P.lanza,90+Math.sin(t*6)*12,'140,200,255',.55);
    if(Math.random()<.6)zap([P.lanza,[P.lanza[0]+30,P.lanza[1]-70],[P.lanza[0]-10,P.lanza[1]-140]],t,.35+st.sky*.4);
    glow(P.hielo,110+Math.sin(t*4)*10,'190,235,255',.5);
    glow(P.libro,70+Math.sin(t*5)*8,'255,215,130',.55);
    // chispas que suben
    x.fillStyle='rgba(255,150,90,.85)';for(const e of st.ember){e.y-=e.s*55*dt;e.x+=Math.sin(t+e.y*.01)*.4;if(e.y<-10){e.y=H+10;e.x=Math.random()*W}x.beginPath();x.arc(e.x,e.y,e.r,0,7);x.fill()}
    // el niño aprieta las dos manos cuando mira hacia abajo
    if(ph===2){const q=Math.sin(Math.min(1,st.ti/.7)*Math.PI);glow(P.manoP,70,'255,220,180',q*.35);glow(P.manoM,70,'200,230,255',q*.35)}
    // el rayo baja por el brazo del padre y el hielo por el de Iria, y pasan por las manos del niño
    if(flow>0){
      zap([P.lanza,[600,200],[520,330],[430,450],P.manoP],t,flow);
      zap([P.hielo,[880,300],[850,420],[830,520],P.manoM],t+.5,flow,'120,200,255','200,240,255');
      zap([P.manoP,[520,620],[680,640],P.manoM],t+.3,flow*.9,'150,120,255','210,190,255');
      zap([P.lanza,[720,0],[690,-80]],t+.2,flow*.8);zap([P.hielo,[960,40],[900,-40]],t+.6,flow*.8,'120,200,255','200,240,255');
      glow(P.manoP,90+Math.sin(t*9)*10,'190,170,255',flow*.45);glow(P.manoM,90+Math.sin(t*11)*10,'190,230,255',flow*.45)}
    x.setTransform(1,0,0,1,0,0);
    if(close>.85&&ph===5)st.flashA=Math.min(1,st.flashA+dt*2.2);else st.flashA=Math.max(0,st.flashA-dt*.9);
    if(st.flashA>0){x.fillStyle=`rgba(235,240,255,${st.flashA*.8})`;x.fillRect(0,0,W,H)}
    // detrás del texto la imagen se oscurece un poco para que se pueda leer; en la parte roja, todo se tiñe
    x.fillStyle=ph>=6?'rgba(70,0,12,.5)':'rgba(10,4,20,.36)';x.fillRect(0,0,W,H);
    const v=x.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.85)');x.fillStyle=v;x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,255,255,.05)';for(let k=0;k<60;k++)x.fillRect(Math.random()*W,Math.random()*H,2,2);
    if(st.lid>.01){const h=st.lid*H/2+4;x.fillStyle='#000';x.beginPath();x.moveTo(0,0);x.lineTo(W,0);x.lineTo(W,h*.9);x.quadraticCurveTo(W/2,h*1.25,0,h*.9);x.fill();
      x.beginPath();x.moveTo(0,H);x.lineTo(W,H);x.lineTo(W,H-h*.9);x.quadraticCurveTo(W/2,H-h*1.25,0,H-h*.9);x.fill()}
  }
  let last=performance.now(),alive=true,n=0;
  const loop=now=>{if(!alive)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;try{frame(dt)}catch(e){}requestAnimationFrame(loop)};
  requestAnimationFrame(loop);
  G.blkHook=()=>{st.ph=n++;st.ti=0;if(st.ph===5){sfx('zap');shake();shk=26}};
  return{async stop(){G.blkHook=null;st.end=true;await wait(900);alive=false;c.remove();blk.style.background=oldBg;blk.style.textShadow=oldSh}};
}

// ---------- 7. Luna llena
async function a2c7(){
  music('tension');
  await bg('despacho','night');
  await N('La noche de luna llena. La directora Vale los manda llamar a todos: Cam, Vanessa, Mary, Alice, Melanie, Felix. Y la princesa, que no fue llamada pero ya estaba sentada.');
  await say('vale','Leyeron el acta. No pregunten cómo lo sé. Esta academia tiene más paredes que oídos, pero tiene muchos oídos.');
  await say('vale','Iria Jace no murió. Hizo de hielo su propio cuerpo para tapar la Grieta desde adentro. Doce magos sostienen el sello desde afuera. Y dos niños lo anclaron.');
  await say('vale','Durante diez años la Grieta solo tuvo hambre. Grey le daba de comer para que no mordiera el sello. Ahora no come. Y lo único que tiene a mano para comer es a Iria.');
  await say('vale','La cosa que vieron en la fuente no es ella. Es la Grieta usando su cara. Lleva diez años aprendiendo a ser ella. Y esta noche va a llamar a su hija con su voz.');
  sfx('big');shake();
  await N('Un estruendo. Todas las ventanas de la torre se cubren de escarcha a la vez. Felix corre al pasillo y vuelve blanco.');
  await say('felix','¡Mary! ¡Mary no está! ¡Hay un camino de hielo desde la Torre Oeste hasta el portón!');
  await N('Cam se gira. Mary estaba sentada a su lado hace un minuto. En la silla queda solo la cinta azul.');
  await say('vale','Ya la llamó. Drake, las anclas se sienten. Si alguien puede traerla de vuelta, eres tú.');
  await say('stephanie','Voy. No me miren así. Tengo el anillo, y la cerca, y una llama rosada que quema demonios. Voy.');
  await N('A la plaza solo pueden ir tres. Más gente congela el sello y lo rompe, dice la directora. Cam, la princesa, y una persona más.');
  const opts=[['vanessa','Vanessa'],['alice','Alice'],['melanie','Melanie'],['felix','Felix']];
  const i=await choose(opts.map(o=>'Llevar a '+o[1]));
  const k=opts[i][0];S.f.a2ally=k;aff(k,6);
  const L={vanessa:'Bien. Sangre de la Grieta contra la Grieta. Esta vez sabemos de qué va el juego.',alice:'La Luz no se lleva bien con el frío. Pero yo sí. Vamos.',melanie:'Por fin. Llevo un acto entero esperando pegarle a algo que lo merezca.',felix:'¿Yo? ¿Otra vez yo? ...Llevo pasteles. Por si acaso. Los demonios no comen pasteles, pero yo sí, cuando tengo miedo.'};
  await say(k,L[k]);
  if(k==='melanie')await say('melanie','Mi padre arrestó al tuyo en esa plaza. Esta noche voy a pelear en ella. Me parece justo.');
  await bg('ruinas','night');music('hielo');
  await N('La Plaza de la Fuente. La luna llena está justo encima, blanca como un ojo. El bloque de hielo de la fuente se ha abierto en dos, como una flor.');
  await N('Mary está de pie delante, descalza, con los brazos abiertos igual que su madre. La escarcha le sube por las piernas. Ya le llega a la cintura.');
  await N('Frente a ella, la mujer de pelo blanco sale del hielo, flotando, con un vestido hecho de carámbanos y una corona de agujas de escarcha. Tiene una grieta negra que le cruza la cara de la frente a la barbilla.');
  await splash('dama','Lo que la Grieta hizo con Iria Jace');
  await say('dama','Copito. Mi copito. Ven con mamá. Ya no tienes que quedarte quieta. Ya puedes moverte. Ven.');
  await say('mary','(dormida) Mamá...');
  await say('cam','¡Mary! ¡No es ella! ¡Te dijo «mi amor»! ¡Tu madre te decía «copito» solo cuando estaba asustada!');
  await N('La Dama gira la cabeza hacia Cam. Despacio. Demasiado despacio.');
  await say('dama','El niño de las chispas. El ancla del rayo. Tu padre te puso la mano en mi herida y me quemaste por dentro durante diez años.');
  await say('dama','Esta noche me como a las dos anclas. Primero el hielo. Después el rayo. Y después, la ciudad.');
  const allies=['stephanie',k];
  await say('stephanie','¡Drake! ¡Órdenes! ¡Dame órdenes! ¡Por una vez en la vida quiero que alguien me diga qué hacer!');
  heal();S.pot=Math.max(S.pot,3);
  await fightUntilWin({foe:'dama',where:'ice',allies,music:'jefe2',after:'hielo',intro:'¡La Dama del Invierno abre los brazos!',onHalf:damaHalf},'Cam cae en la nieve. La voz de la princesa lo atraviesa: «¡NO! ¡Levántate! ¡Te lo ordeno! ¡Por favor!»');
  bgEl.className='';
}
async function damaHalf(b){
  shake();sfx('big');
  if(S.f.mAwake&&S.f.lanza==='eclipse'){ // si Cam ya había caído y repite el combate
    await N('La Dama vuelve a tender la mano hacia Mary. Esta vez Mary no se queda quieta: le tira un carámbano a la cara.');
    await say('mary','No me vuelvas a llamar copito. Ese nombre no es tuyo.');
    if(!b.team.includes('mary')){b.team.push('mary');if(b.team.length>3)b.team.shift()}ordPanel(b);return}
  music('triste');
  await N('La Dama deja de pelear. Se ríe, con la voz de Iria. Extiende la mano hacia Mary, y el hielo de Mary le sube hasta el cuello.');
  await say('dama','¿Quieres ver lo que pasó aquella noche, niño? Te lo regalo. Es lo último que vas a ver.');
  flash();
  const mem=memoriaFondo();
  await black(['Diez años antes. La Plaza de la Fuente.','La Grieta sobre la ciudad, enorme, abierta como una boca. Un hombre alto con una lanza de tormenta. Una mujer de pelo blanco. Una maga joven con un libro de sellos: Morwen Vale.','Dos niños de diez años, de la mano, en el borde de la fuente. Un niño de pelo negro. Una niña con dos trenzas y una sola cinta.']);
  await black(['«Quédate quieta, copito. Quédate quieta y no tengas miedo.»','«No sueltes, hijo. Pase lo que pase, no sueltes su mano. Si sueltas, se la lleva.»','El rayo baja por el brazo del padre y pasa al hijo. El hielo baja por el brazo de la madre y pasa a la hija. Los dos niños se toman fuerte de la mano. Y la Grieta se cierra.'],'');
  await black(['El niño le dice algo a la niña antes de desmayarse. Ella nunca lo recordó. Hasta ahora.','«Si tú te quedas quieta, yo me quedo contigo.»'],'red');
  await mem.stop();
  await N('Mary abre los ojos. Ojos de verdad, despiertos. Llenos de lágrimas que se congelan antes de caer.');
  await say('mary','...Te quedaste conmigo. Hace diez años. Te quedaste conmigo hasta el final.');
  await say('cam','Y me quedo ahora. Dame la mano, Mary. Igual que esa noche.');
  toast('Sujeta la mano de Mary: toca cuando el anillo coincida con el círculo',3600);
  const r=await pulseGame();
  S.f.anclaPulso=r.score;
  flash();sfx('eclipse');
  if(r.hits>=3)await N('Los dos pulsos se encuentran. El rayo negro de Cam y la escarcha de Mary se enredan entre sus dedos, como aquella noche. El hielo que le subía por el cuello se rompe en mil pedazos.');
  else await N('Al principio los pulsos no coinciden. Mary aprieta más fuerte. Cam también. Al final se encuentran, a tirones. El hielo que le subía por el cuello se rompe en mil pedazos.');
  await say('mary','Mamá me dijo que me quedara quieta. Y me quedé quieta diez años.');
  await say('mary','Ya me puedo mover.');
  S.f.mAwake=1;
  toast('Mary despierta: Invierno de Iria',3200);
  await N('Mary despierta el Invierno de Iria. Su hielo ahora pega mucho más fuerte y congela al enemigo mucho más seguido.');
  if(!b.team.includes('mary')){b.team.push('mary');if(b.team.length>3)b.team.shift()}
  ordPanel(b);
  // la lanza del padre despierta
  music('epico');flash();sfx('eclipse');shake();
  await N('Entonces la Lanza Tormenta, dormida en la mano de Cam, se calienta. El rayo negro de él y la escarcha de ella le suben por el asta al mismo tiempo, igual que aquella noche.');
  await N('El acero azul se vuelve negro como el cielo sin luna. La punta se abre en una hoja de cristal violeta, con escarcha viva en los bordes. Ya no es la lanza de Aldric Drake.');
  S.f.lanza='eclipse';
  await splash('cam','La Lanza del Eclipse despierta');
  await N('La Lanza del Eclipse. Sube mucho el ataque, la magia y la defensa de Cam. Su Eclipse cuesta menos vida y pega más fuerte. Y sus ataques pueden evolucionar a su forma final.');
  for(const o of newMoves()){sfx('lvl');await N(learnText(o))}
  if(r.hits>=4){b.hp-=Math.round(b.e.hp*.08);await N('El golpe de los dos juntos le arranca a la Dama un pedazo de su vestido de hielo.')}
  S.hp=Math.max(S.hp,Math.round(stats().hp*.6));
  music('jefe2');
}

// ---------- 8. Copito
async function a2c8(){
  music('hielo');
  await bg('ruinas','night');
  await N('La Dama del Invierno se rompe como un espejo. Primero la corona. Después el vestido. Después la grieta negra de la cara, que se deshace en humo y vuelve al cielo, chillando.');
  await N('Lo último que queda es una mujer de pelo blanco, en camisón, de pie sobre la fuente. Transparente como el aliento en el invierno. Esta vez tiene los ojos azules.');
  await say('iria','Copito.');
  await N('Mary no corre. Camina. Despacio, como si el suelo fuera a romperse. Se detiene delante de su madre.');
  await say('mary','Me dijiste que me quedara quieta.');
  await say('iria','Y lo hiciste. Lo hiciste tan bien, mi niña. Diez años. Nadie en este reino ha sido tan valiente como tú.');
  await say('iria','Perdóname por hacerte olvidar. Perdóname por la pensión, por la estatua, por el libro. Perdóname por no estar.');
  await say('mary','No te perdono. Te extraño. No es lo mismo. Las dos cosas son verdad.');
  await N('Iria se ríe. Es la risa de Mary, la que nadie le ha oído nunca.');
  await say('iria','Así eres. Igual que yo. ...Niño de las chispas. Ven aquí.');
  await say('iria','Tu padre no abrió la Grieta. La cerró contigo en brazos. Y cuando vinieron a buscar a quién culpar, se puso delante de ti y no dijo una palabra. Para que nadie preguntara por qué el hijo de Drake tenía las manos negras.');
  await say('iria','No te enojes con él por callar. Fue la única forma que encontró de quedarse contigo.');
  const i=await choose(['«Gracias por decírmelo.»','«¿Dónde está mi padre ahora? ¿También está en la Grieta?»','No poder hablar']);
  if(i===0){aff('mary',4);await say('iria','Gracias a ti por quedarte con mi hija. Las dos veces.')}
  if(i===1){S.f.preguntaPadre=1;await N('Iria lo mira largo rato. Abre la boca. La cierra. Y por primera vez en toda la noche, parece asustada.');await say('iria','...Busca en la Grieta, niño. No te digo más. No puedo decirte más.')}
  if(i===2){aff('mary',6);await N('Cam no puede hablar. Mary le toma la mano sin mirarlo. Fría, y firme.')}
  await say('iria','Princesa. Ven también. No tengas miedo.');
  await say('stephanie','...¿Yo? ¿A mí también?');
  await say('iria','Tu madre también se escapaba a la cámara de los sellos. Te pareces a ella. Ella sí hubiera venido a esta plaza.');
  await say('iria','Cuídalos. Tu apellido les debe una noche entera.');
  await say('stephanie','...Se lo prometo. Con sello. Con todos los sellos que tenga.');
  await N('El sol empieza a salir por detrás del Barrio Alto. La luz toca la fuente. Iria se vuelve más transparente, como la escarcha en una ventana.');
  await say('iria','Ya te puedes mover, copito. Ve. Ve a donde quieras.');
  await N('Y se va. Sin ruido. Como se va el frío cuando sale el sol.');
  await N('Por primera vez en diez años, la Plaza de la Fuente empieza a gotear. El hielo se derrite. Los doce magos de la corona caen de rodillas en la nieve blanda, vivos, tosiendo, sin entender qué año es.');
  await N('Mary se queda mirando la fuente vacía mucho tiempo. Después se agacha, recoge la otra cinta azul del borde, y se hace una trenza. Solo una. Torcida.');
  await say('mary','Nunca supe hacer trenzas. Ella me las hacía.');
  const j=await choose(['Hacerle la otra trenza','«Te queda bien así. Torcida.»','Quedarte a su lado en silencio']);
  if(j===0){aff('mary',10);S.f.trenza=1;await N('Cam no sabe hacer trenzas. Le queda horrible. Mary se toca el pelo, se mira en el agua de la fuente, y se ríe. Fuerte. Por primera vez.')}
  if(j===1){aff('mary',8);await say('mary','Mentiroso. ...Gracias.')}
  if(j===2){aff('mary',6);await N('Se quedan así hasta que el sol está alto. Nadie tiene frío.')}
  gainExp(60,'La Dama del Invierno');
}

// ---------- 9. La corona viene a buscar a la princesa
async function a2c9(){
  music('palacio');
  await bg('porton','gold');
  await N('Tres días después. El carruaje blanco vuelve a entrar por el portón. Esta vez con veinte guardias, no seis.');
  await N('La capitana de capa roja baja primero. Trae un papel con sello de cera negra.');
  await say('guardia','Alteza. Por orden de Su Majestad, debe volver al palacio hoy mismo. El rey sabe que estuvo en la cámara de los sellos. Y en la plaza.');
  if(S.f.capitana)await say('guardia','(más bajo) No fui yo quien se lo dijo, Alteza. Se lo juro por su madre.');
  await say('stephanie','No.');
  await say('guardia','Alteza...');
  await say('stephanie','¡No! ¡Dije que no! ¿Hay alguna parte de «no» que no se entienda en el palacio? ¡Se la explico!');
  await N('La princesa se planta delante del carruaje con los puños cerrados. Las cintas rosadas de los puños se le encienden con la Llama Real.');
  await say('stephanie','Díganle a mi padre que su hija está estudiando. Que tiene un examen el martes. Y que si quiere hablar con ella, que venga él mismo. Sin papeles con sello.');
  const i=await choose(['Ponerse a su lado','«Alteza, no rompas con tu padre por nosotros.»','«Capitana. Ella se queda. Yo respondo por ella.»']);
  if(i===0){aff('stephanie',8);await N('Cam se para a su lado. Luego Mary, con el hielo en las manos. Luego Vanessa, Alice, Melanie y Felix, que se esconde un poco detrás de Melanie.')}
  if(i===1){aff('stephanie',4);await say('stephanie','No es por ustedes. Es por mí. Es la primera vez en mi vida que decido algo. No me lo quites, Drake.')}
  if(i===2){aff('stephanie',12);S.f.stDefend=1;await say('guardia','¿Usted? ¿Un Drake responde por la heredera de los Kingless?');await say('cam','Mi padre respondió por todo el reino una vez. Yo solo respondo por una princesa terca.');await N('La princesa se gira hacia él con la boca abierta. Por una vez, no tiene ninguna pregunta.')}
  await N('La capitana mira a la princesa. Mira a la fila de alumnos. Mira a la directora Vale, que observa desde lo alto de la escalinata con los brazos cruzados.');
  await say('guardia','...Le diré a Su Majestad que la heredera tiene un examen el martes.');
  await N('Antes de subir al carruaje, la capitana le deja a la princesa un sobre pequeño. Lacrado con cera rosada, no negra.');
  await say('stephanie','Es... es el sello de mi madre. Mi madre murió hace cinco años.');
  await N('La princesa no lo abre. Lo guarda dentro del cuaderno rosado, en la última página.');
  await bg('despacho');music('triste');
  await N('Esa noche, Cam sube solo al despacho de la directora. La puerta está abierta.');
  await say('vale','Sí. Yo sellé la memoria de Mary. Me lo pidió su madre, la última vez que la vi entera. También intenté sellar la tuya. No pude. Tu rayo se comió mi sello en dos días.');
  await say('vale','Por eso te dejé en el Barrio de las Goteras. Lejos. Pobre. Invisible. Pensé que así nadie te buscaría.');
  await say('vale','Me equivoqué. Siempre hay alguien que busca.');
  const j=await choose(['«¿Quién más me buscaba?»','«Mi madre pasó hambre diez años porque usted decidió esconderme.»','«Gracias por intentarlo.»']);
  if(j===0){S.f.valeQuien=1;await say('vale','Los que no salen en los libros. Los de las capuchas. Los que pagaron a Grey. Ellos sabían lo que eras antes que tú. Y ahora saben que tú también lo sabes.')}
  if(j===1){S.f.valeCulpa=1;await say('vale','Sí. Y no tengo nada que decir a eso. La beca que tienes es lo único que he podido darle. No es suficiente. Nada lo va a ser.')}
  if(j===2){S.f.valeGracias=1;await say('vale','...Tu padre me habría dicho lo mismo. Con esa misma cara de no estar muy seguro.')}
}

// ---------- 10. El balcón de la biblioteca
async function a2c10(){
  music('hielo');
  await bg('biblioteca','night');
  await N('La Biblioteca Mayor de noche. Mary está en el balcón, con las dos trenzas hechas. Esta vez bien hechas. Se las hizo Vanessa, aunque las dos lo niegan.');
  await N('Hace frío. Pero un frío normal. El de diciembre, no el de ella.');
  await say('mary','Dormí. Anoche. Ocho horas. Sin soñar con la fuente. Soñé con un examen que no había estudiado. Un sueño de persona normal. Lloré de felicidad al despertarme.');
  await say('mary','Drake. Hace diez años me dijiste: «Si tú te quedas quieta, yo me quedo contigo». Ya no estoy quieta. ¿Te vas a quedar igual?');
  const a=S.aff.mary;
  if(a>=55){
    await N('Lo dice mirando al frente, a la ciudad. Pero tiene la mano en la baranda, muy cerca de la de él. A un dedo de distancia.');
    const i=await choose(['Tomarle la mano: «Me quedo. Contigo. Solo contigo.»','«Me quedo. Pero no te voy a mentir: no sé todavía lo que siento por todas.»','«Me quedo. Alguien tiene que hacerte las trenzas mal.»','«Me quedo, Mary. Como tu amigo. Siempre.»']);
    if(i===0){S.f.rtMary='unica';aff('mary',10);
      await kissScene('mary','unica')}
    if(i===1){S.f.rtMary='abierta';aff('mary',6);
      await say('mary','...Es la respuesta más Drake posible. Honesta hasta doler.');
      await say('mary','Está bien. Yo tampoco sé hacer trenzas y aquí estoy. Las cosas se aprenden. Pero si un día eliges, quiero saberlo primero. Antes que el cuaderno rosado.');
      await kissScene('mary','abierta')}
    if(i===2){S.f.rtMary='broma';aff('mary',4);
      await kissScene('mary','broma');
      await N('Se ríe otra vez. Le está tomando el gusto.')}
    if(i===3){S.f.rtMary='amiga';
      await say('mary','Amigo. Está bien. Es más de lo que he tenido en diez años.');
      await N('Le aprieta la mano un segundo y la suelta. No es una despedida. Es un trato.')}
  } else {
    await say('cam','Me quedo, Mary. Como amigo. Siempre.');
    await say('mary','Bien. Me basta. Por ahora me basta muchísimo.');
    S.f.rtMary='amiga';
  }
  // la princesa
  sfx('tap');
  await N('Un ruido detrás de las estanterías. Una cinta rosada asoma por encima de la sección de Historia del Reino.');
  await say('mary','Alteza. La estamos oyendo respirar.');
  await say('stephanie','¡No estaba escuchando! Bueno, sí. Pero en voz baja. Y no anoté nada. Miren, el cuaderno está cerrado.');
  await N('La princesa sale. No tiene el cuaderno de la Investigación Real. Tiene uno nuevo, blanco, sin título.');
  await say('stephanie','Drake. Mi investigación terminó. Eres real. Lo que hiciste es verdad. Lo que yo vi es verdad. Ya no te tengo que seguir.');
  await say('stephanie','...Pero quiero. ¿Te puedo seguir igual? No como objeto de estudio. Como... como lo que sea que soy ahora.');
  const k=await choose(['«Sígueme. Pero camina a mi lado, no detrás.»','«Solo si dejas de anotar cuánto tardo en el baño.»','«Ya no tienes que seguir a nadie, Stephanie. Puedes ir donde quieras.»']);
  if(k===0){S.f.rtSteph='lado';aff('stephanie',10);await say('stephanie','A tu lado. ...A tu lado está bien. Lo pongo en la primera página del cuaderno nuevo.')}
  if(k===1){S.f.rtSteph='broma';aff('stephanie',6);await say('stephanie','¡Eso fue ciencia! ...Está bien. Lo dejo. Casi seguro. Probablemente.')}
  if(k===2){S.f.rtSteph='libre';aff('stephanie',8);await say('stephanie','Donde yo quiera.');await N('Lo piensa un rato muy largo. Luego se sienta en el balcón, entre Mary y Cam, con las piernas colgando.');await say('stephanie','Quiero aquí. Por ahora, aquí.')}
}

// ---------- 11. Epílogo
async function a2c11(){
  music('misterio');
  await black(['Esa misma noche. La torre que no aparece en ningún mapa.']);
  await bg('torre','noche');music('misterio');
  await say('x1','La Dama del Invierno cayó. El ancla del hielo despertó. El sello de la fuente ya no tiene a nadie adentro.');
  await say('x2','Entonces la Grieta ya no tiene a quién comerse. Solo le queda el rayo.');
  await say('x1','Y la princesa leyó el acta.');
  await say('x2','Bien. El rey quería que la leyera. Por eso dejó la cámara sin llave. Por eso su capitana se dejó ganar.');
  await say('x1','¿Y el sobre con el sello rosado? Ese no lo mandó el rey.');
  await say('x2','No. Ese lo mandamos nosotros.');
  await black(['FIN DEL ACTO 2','Continuará · Acto 3'],'big',1);
  const a=S.aff;
  const rv={unica:'Vanessa cree que es la única.',abierta:'Vanessa sabe que todavía no has elegido.',broma:'Vanessa cree que es la única. Tú no lo negaste.',amiga:'Vanessa te ve como un amigo, por ahora.'}[S.f.rtVanessa]||'';
  const rm={unica:'Le dijiste a Mary «solo contigo».',abierta:'Le dijiste a Mary la verdad: todavía no sabes lo que sientes por todas.',broma:'Mary sabe que te quedas. Lo demás, después.',amiga:'Mary te ve como un amigo, por ahora.'}[S.f.rtMary]||'';
  await black([`Nivel de Cam: ${S.lv}`,`Mary ♥ ${a.mary}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Vanessa ♥ ${a.vanessa}`,`Alice ♥ ${a.alice}   ·   Melanie ♥ ${a.melanie}   ·   Felix ★ ${a.felix||0}`,S.f.lanza==='eclipse'?'Arma: Lanza del Eclipse':'',rm,rv,'Tus decisiones del Acto 2 se recuerdan en el Acto 3.'],'',1);
}


// ---------- 2a-extra. Cero de cuatro: el pasillo (solo si Cam falla todo el examen de la directora)
async function a2casi(){
  await say('vale','Cero de cuatro, señor Drake. Ni siquiera la pregunta que no tenía respuesta incorrecta.');
  await say('vale','Salga del aula. Tome aire en el pasillo y vuelva cuando sepa qué dice el libro que quiere desmentir.');
  await N('Cuarenta pares de ojos lo siguen hasta la puerta. Alguien se ríe bajito en las bancas de atrás. Cam no se da vuelta.');
  sfx('tap');
  await N('Detrás de él, una silla raspa el suelo de madera.');
  await say('stephanie','Yo también salgo, directora.');
  await say('vale','Alteza, usted no falló ninguna.');
  await say('stephanie','Y el sujeto de mi investigación acaba de salir por esa puerta. Una investigadora no se queda sentada cuando el sujeto se escapa.');
  await N('La directora cierra los ojos un segundo, como quien cuenta hasta diez en un idioma muy antiguo.');
  await say('vale','Diez minutos. Los dos.');
  await bg('corredor','gold');music('princesa');
  await N('El pasillo está vacío. El sol entra por las ventanas altas y la glicina del patio se cuela por los arcos. Cam se sienta en un banco de piedra.');
  await say('stephanie','Cero de cuatro. Impresionante. Ni a propósito se saca un cero. Yo lo intenté una vez con mi tutor de historia y saqué un uno.');
  const i=await choose(['«¿Viniste a burlarte?»','«No quería repetir lo que dice el libro sobre mi padre.»','«Gracias por salir conmigo.»']);
  if(i===0){aff('stephanie',3);await say('stephanie','Vine a acompañarte. Burlarme es un extra. Viene incluido.')}
  if(i===1){aff('stephanie',7);S.f.casiPadre=1;await N('La princesa deja de sonreír. Se sienta a su lado. Muy cerca. El banco es corto.');await say('stephanie','...Yo tampoco quería oírlo. Lo dijo como quien lee una receta. Trescientas doce. Como si fueran huevos.')}
  if(i===2){aff('stephanie',6);await say('stephanie','No salí contigo. Salí detrás de ti. Es distinto. Es... científicamente distinto.')}
  await N('En el tablón de avisos, arriba de todo, alguien clavó un papel con la letra temblorosa de Felix: «SE BUSCA: PLUMA ROSADA. RECOMPENSA: MI GRATITUD ETERNA».');
  await say('stephanie','¡Esa es mi pluma! ¡La que se me secó! ¿Por qué tu compañero de cuarto anda buscando MI pluma?');
  await N('La princesa se sube al banco de un salto. Se pone de puntillas. Le faltan dos dedos para llegar al papel. Se estira un poco más. Un poco más.');
  const j=await choose(['«Bájate, te vas a caer.»','Sujetar el banco para que no se mueva','Subirte tú a bajar el papel']);
  if(j===0)await say('stephanie','Las princesas no se caen. Las princesas... descienden con elegancia.');
  if(j===1)await N('Cam sujeta el banco. El banco no se mueve. La princesa sí.');
  if(j===2)await N('Cam se pone de pie para alcanzarlo. Justo en ese momento ella da un saltito.');
  sfx('hit');shake();
  await N('La princesa pierde el equilibrio, suelta un grito muy poco real y cae hacia atrás.');
  await N('Cam la atrapa. Por los hombros primero, después por la cintura, para que no se dé contra el suelo. Los dos terminan contra la columna, sin aire.');
  S.f.stCasi='si';save();
  await kissScene('stcasi','si');
  await say('stephanie','¡NO! ¡No interrumpes nada! ¡Me caí! ¡Por una pluma! ¡Fue un accidente científico!');
  await N('La princesa se suelta tan rápido que casi se cae otra vez. Tiene la cara del mismo color que el pelo.');
  const k=await choose(['«Se cayó. La atrapé. Eso es todo.»','«Sí, Vanessa. Interrumpiste algo.»','No decir nada']);
  if(k===0){aff('vanessa',3);await say('vanessa','Ajá. Qué buenos reflejos, Drake. Lástima que en el examen no.')}
  if(k===1){aff('stephanie',6);aff('vanessa',-2);S.f.casiDijo=1;await N('La princesa se tapa la cara con el cuaderno.');await say('vanessa','...Bueno. Para la próxima: los pasillos tienen ojos. Y orejas. Y vampiras.')}
  if(k===2){aff('vanessa',4);await say('vanessa','El silencio también es una respuesta, Drake. Una muy mala.')}
  await N('Vanessa da media vuelta. Al pasar junto al tablón, despega el papel de Felix y se lo tiende a la princesa sin mirarla.');
  await say('vanessa','Tu pluma la tiene Felix en el bolsillo, Alteza. La próxima vez, pídela.');
  aff('stephanie',6);
  await N('Antes de que lleguen a la puerta, la puerta se abre sola. Mary Jace sale del aula sin pedir permiso, con la cara blanca. Pasa entre los tres sin verlos y deja detrás un camino de escarcha en el suelo de madera.');
  await say('vanessa','La directora nombró la Plaza de la Fuente. Y ella se levantó así, sin más.');
  await say('stephanie','(en voz baja, todavía roja) Anotado. La de hielo y la Plaza de la Fuente. Hay algo ahí.');
  hideText();
}

// ================= escenas de beso (animadas, reutilizables) =================
const KISS={
  alice:{t:'Alice · La capilla de las velas',bg:'capilla',flag:'rtAlice',lines:{
    unica:[['*','Alice le pone las manos en las mejillas. Lo besa. En los labios. Despacio, con los ojos cerrados, como quien reza por primera vez de verdad.'],['*','Las trescientas catorce velas se inclinan hacia los dos a la vez.'],['alice','«Solo tú.» Lo dijiste en una capilla, Cam. Eso es casi un voto. Te lo voy a cobrar.']],
    abierta:[['*','Alice lo besa. Un beso corto, valiente, que la deja con las mejillas rojas.'],['alice','Gracias por no mentirme. Esto es para que lo pienses bien cuando elijas.']],
    broma:[['alice','Sí, es una confesión. Y sí, es el sitio exacto. Calla.'],['*','Y lo besa, antes de que le dé tiempo a hacer otro chiste. Las velas se encienden todas a la vez.'],['alice','...Eso no lo aprendí en la Orden.']]}},
  stcasi:{t:'Stephanie · Casi, en el pasillo',bg:'corredor',cls:'gold',flag:'stCasi',lines:{si:[
    ['*','Ninguno de los dos se mueve. La princesa tiene las manos en el pecho de Cam. Él todavía la sujeta. Hay medio palmo entre sus caras. Después, menos.'],
    ['stephanie','(muy bajito) ...Esto no está en el cuaderno.'],
    ['*','Ella cierra los ojos. Él no sabe si respirar. La glicina deja caer un pétalo entre los dos.'],
    ['!','—Drake.'],
    ['vanessa','La directora dice que ya pasaron los diez minutos. ...¿Interrumpo algo, Alteza?'],
    ['*','Vanessa está al final del pasillo, con los brazos cruzados y una ceja tan levantada que casi le toca el flequillo.']]}},
  vanessa:{t:'Vanessa · La azotea',bg:'azotea',flag:'rtVanessa',lines:{
    unica:[['*','Vanessa lo mira un largo rato. Después lo besa. En los labios. Despacio, como alguien que por fin deja de pedir permiso.'],['*','Abajo, las luces del barrio siguen encendidas. Por una vez, nadie tiene prisa.'],['vanessa','Te voy a cobrar esa palabra, Drake. Con intereses. Soy hija de boticario.']],
    abierta:[['*','Lo besa. Un beso corto en los labios, casi un desafío. Después lo empuja del hombro, como si lo hubiera hecho él.'],['vanessa','Eso es para que no se te olvide quién llegó primero.']],
    broma:[['vanessa','Idiota.'],['*','Y lo besa, para que se calle. Funciona.'],['vanessa','...Sí. La única. Que no se te olvide.']]}},
  mary:{t:'Mary · El balcón de la biblioteca',bg:'biblioteca',flag:'rtMary',lines:{
    unica:[['*','Ella mira las dos manos juntas. Luego lo mira a él. Y lo besa. Tiene los labios fríos. Después ya no.'],['*','Alrededor de los dos, la escarcha de la baranda se derrite en gotas que brillan como chispas.'],['mary','Esa palabra, «solo», te la voy a recordar. Tengo buena memoria. Ahora sí.']],
    abierta:[['*','Se pone de puntillas y le da un beso. Breve. Decidido. Como quien firma algo.'],['mary','Para que lo tengas en cuenta cuando elijas.']],
    broma:[['mary','Idiota. ...Sí. Te quedas.'],['*','Le tira de la corbata y lo besa, rápido, antes de pensarlo dos veces.'],['mary','Eso es todo lo que quería oír. Lo demás lo decides después.']]}}
};
async function kissScene(key,route,replay){
  const K=KISS[key],L=K.lines[route];if(!L)return;
  const el=$('#kiss');el.querySelector('.ki').style.backgroundImage=`url(assets/${K.img?K.img(route):'kiss_'+key}.jpg)`;
  const ks=el.querySelector('.ks');ks.replaceChildren();
  for(let i=0;i<16;i++){const p=document.createElement('i');p.style.left=(Math.random()*100)+'%';p.style.animationDuration=(5+Math.random()*6)+'s';p.style.animationDelay=(-Math.random()*8)+'s';p.style.transform=`scale(${.5+Math.random()})`;ks.append(p)}
  hideText();music('romance');sfx('ok');
  el.classList.remove('on','out');el.hidden=false;void el.offsetWidth;el.classList.add('on');
  await wait(1500);flash();
  let cut=false;
  for(const [w,t] of L){
    if(w==='!'){cut=true;sfx('bad');shake();music('tension');el.classList.add('out');await wait(500);el.hidden=true;el.classList.remove('on','out');await N(t);continue}
    if(w==='*')await N(t);else await say(w,t)}
  if(!cut){hideText();el.classList.add('out');await wait(800);el.hidden=true;el.classList.remove('on','out')}
}
const KISS_ORDER=['vanessa','mary','stcasi','alice'];
function kissUnlocked(sv){const f=(sv&&sv.f)||{};const ks=Object.keys(KISS).sort((a,b)=>(KISS_ORDER.indexOf(a)+99)%99-(KISS_ORDER.indexOf(b)+99)%99);return ks.filter(k=>KISS[k].lines[f[KISS[k].flag]])}
async function kissGallery(){
  const sv=loadSave();const ks=kissUnlocked(sv);if(!ks.length||G.mode!=='title')return;
  const box=document.createElement('div');box.id='mn';box.style.cssText='position:absolute;inset:0;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;z-index:9';
  const h=document.createElement('p');h.textContent='Recuerdos · vuelve a ver sus escenas';h.style.cssText='font:900 26px Cinzel,serif;margin:0 0 6px;color:#ffc4e4';box.append(h);
  const mkb=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='width:380px;padding:14px;border-radius:12px;border:3px solid #150b28;background:linear-gradient(180deg,#6a2450,#3a1430);font-weight:800;font-size:20px';b.onclick=ev=>{ev.stopPropagation();box.remove();f()};return b};
  for(const k of ks)box.append(mkb('♥ '+KISS[k].t,async()=>{
    const keep=S;S=JSON.parse(JSON.stringify(sv));G.mode='replay';$('#title').hidden=true;$('#brec').hidden=true;
    await bg(KISS[k].bg,KISS[k].cls||'night');await kissScene(k,sv.f[KISS[k].flag],true);S=keep;showTitle()}));
  box.append(mkb('Volver',()=>{}));
  box.addEventListener('pointerdown',ev=>ev.stopPropagation());stage.append(box);
}

// ---------- 2b. Interrogatorio en el cuarto 214
async function a2n1(){
  music('princesa');
  await bg('dormitorio','night');
  await N('Esa misma noche. Cuarto 214, ala de los chicos. Felix ya está dormido, o lo finge muy bien. Alguien llama a la ventana. Es un segundo piso.');
  sfx('tap');
  await N('Es la princesa. Colgada del alféizar, con el vestido recogido en un nudo y un cuaderno rosado entre los dientes.');
  await say('stephanie','¡Ábreme! ¡Rápido! Los guardias dan la vuelta cada siete minutos. Llevo seis colgada.');
  const i=await choose(['Abrir la ventana','«Alteza, existen las puertas.»','Cerrar la cortina']);
  if(i===0){aff('stephanie',4);await N('Cam abre. La princesa entra rodando, se levanta, se sacude el vestido y se sienta en la cama de Cam como si fuera un trono.')}
  if(i===1){aff('stephanie',3);await say('stephanie','Las puertas tienen bisagras. Las bisagras chirrían. Las bisagras son las enemigas de la investigación.');await N('Cam abre igual. Ella entra rodando.')}
  if(i===2){aff('stephanie',1);await N('Cam corre la cortina. Tres segundos después, la cortina se aparta sola. La princesa ya está dentro, con una horquilla en la mano y cara de no haber hecho nada.');await say('stephanie','El pestillo es del siglo pasado. Te hago un favor avisándote.')}
  await say('felix','(sin abrir los ojos) Alteza, con todo respeto, esta es una habitación de chicos.');
  await say('stephanie','La corona entra donde quiere. Y tú estás dormido. Los dormidos no opinan.');
  await say('felix','...Justo.');
  await N('La princesa abre el cuaderno. En la tapa, con letra de colegio caro: «INVESTIGACIÓN REAL Nº 1. SUJETO: CAM DRAKE».');
  await say('stephanie','Pregunta uno. Dicen que hace diez años un niño cerró la Grieta con un rayo negro. Dicen que ese niño eres tú. ¿Es verdad?');
  const a=await choose(['«No me acuerdo. De verdad. Tengo un agujero en esa noche.»','«Si fuera verdad, ¿crees que viviría en el barrio bajo?»','«Pregúntale a tu padre. Él firmó la sentencia del mío.»']);
  if(a===0){aff('stephanie',8);await N('La princesa deja de escribir. Lo mira como si esa fuera la respuesta más rara que ha oído.');await say('stephanie','Todos me mienten para quedar bien. Tú me dices que no sabes. Eso... eso lo voy a subrayar.')}
  if(a===1){aff('stephanie',5);await say('stephanie','Esa es justo la pregunta dos.');await say('stephanie','Tu padre era Aldric Drake. Héroe de tres guerras. Y tu familia vive en una casa con el techo remendado. ¿Por qué?')}
  if(a===2){aff('stephanie',3);S.f.stPadre=1;await say('stephanie','...Ya le pregunté. Me mandó a mi cuarto. Mi padre nunca me manda a mi cuarto. Por eso estoy aquí.')}
  await say('cam','A mi padre lo arrestaron la mañana después de esa noche. A la semana lo ejecutaron en la plaza de la catedral, delante de toda la ciudad, por las trescientas doce muertes. No dijo una palabra para defenderse.');
  await say('cam','Después nos quitaron la pensión, la casa grande, el apellido limpio.');
  await say('cam','Mi madre lava ropa ajena. Yvel, mi hermana, cose uniformes que nunca va a poder ponerse. Todo lo que tengo aquí lo pagaron ellas.');
  await N('Silencio. Hasta Felix deja de fingir que ronca.');
  const b=await choose(['«No quiero tu lástima. Solo querías la verdad. Ahí la tienes.»','«Por eso no me puedo dar el lujo de fallar. Ni una vez.»','«Ahora te toca a ti. ¿Qué viste esa noche desde la torre?»']);
  if(b===0){aff('stephanie',5);await say('stephanie','No es lástima. Es... rabia. Mi casa tiene cuarenta habitaciones vacías. Y la tuya no tiene techo. Eso no está bien.')}
  if(b===1){aff('stephanie',6);await say('stephanie','Falla una vez. Delante de mí. Te lo ordeno. Quiero ver qué pasa. Seguro que no se cae el mundo.')}
  if(b===2){aff('stephanie',9);S.f.stTorre=1;await say('stephanie','...Esa es la pregunta que nadie me hace.');await say('stephanie','Vi un relámpago negro que subía en vez de bajar. Y vi que mi padre lo miraba desde la otra ventana. Y que no parecía sorprendido.')}
  sfx('tap');await N('Pasos en el pasillo. Siete minutos exactos.');
  await say('stephanie','Fin de la sesión uno. Mañana, sesión dos. No me esperes despierto. Bueno, sí. Espérame.');
  await N('Sale por la ventana. Desde abajo se oye un golpe seco, un «¡estoy bien!» y unos pasos que se alejan corriendo.');
  await say('felix','Drake. Te persigue una princesa. Y yo debo mil cuatrocientas coronas. Uno de los dos tiene mejor suerte, y no soy yo.');
  hideText();save();
}

// ---------- 4b. Clase práctica en el patio
async function a2n2(){
  music('academia');
  await bg('patio');
  await N('Lunes. Clase práctica de combate en el patio cubierto. El examinador de la prueba de ingreso ahora da la materia. Sigue sin sonreír.');
  await say('ex','Hoy, combate en pareja contra un eco de escarcha. Los ecos son lo que sale de la Grieta cuando se enfría. No sienten dolor. Ustedes sí. Elijan pareja.');
  const opts=[['melanie','Melanie'],['vanessa','Vanessa'],['alice','Alice'],['stephanie','la princesa']];
  const i=await choose(opts.map(o=>'Hacer pareja con '+o[1]));
  const k=opts[i][0];aff(k,5);
  const L={melanie:['Bien. Tú atacas por la izquierda, yo por la derecha. Si te cruzas en mi espada, es tu culpa.','Llevo una semana mirando cómo cambia tu forma de mover la lanza. Ya no peleas como un chico de barrio. Peleas como alguien que piensa.'],
    vanessa:['Pareja. Qué palabra tan peligrosa, Drake. Me gusta.','Si te sangra algo, avísame. No para ayudarte. Para no distraerme.'],
    alice:['La Luz dice que los compañeros se eligen con el corazón. Yo digo que me elegiste porque curo. Las dos cosas pueden ser verdad.','Quédate cerca. Si caes, te levanto. Si me caigo yo, haz como que no lo viste.'],
    stephanie:['¡Me elegiste a mí! ¡Delante de todos! Esto va al cuaderno. En la portada.','Advertencia: no sé pelear en pareja. Nunca tuve pareja. En el palacio todos se dejaban ganar.']};
  await say(k,L[k][0]);
  await N('El examinador rompe un frasco de hielo negro en el suelo. Del vapor se levanta una figura sin cara, hecha de escarcha y lamentos.');
  await fightUntilWin({foe:'eco',where:'hall',allies:[k],intro:'¡El eco de escarcha se despierta!',after:'academia'},'El examinador ni se inmuta. «Otra vez. Los ecos no esperan a que respires.»');
  await say(k,L[k][1]);
  await say('ex','Drake. Aprobado. Y no se emocione: el eco era de los pequeños.');
  await N('Al salir del patio, Cam se da cuenta de algo. Mary no estuvo en clase. Mary nunca falta a clase.');
  await bg('enfermeria','dim');music('hielo');
  await N('La encuentra en la enfermería, sentada en una camilla, con las manos metidas en un balde de agua tibia. El agua se congela una y otra vez. La enfermera la cambia una y otra vez.');
  await say('mary','No me mires las manos. Esta mañana toqué a un compañero en el hombro para pedirle una pluma. Le dejé la marca de cinco dedos de hielo en la piel.');
  await say('mary','Antes lo controlaba. Desde que vimos la fuente, ya no.');
  const j=await choose(['Meter las manos en el mismo balde','«Lo vamos a arreglar. Juntos. Como esa noche.»','«Mi rayo también se escapa a veces. No eres un monstruo, Mary.»']);
  if(j===0){aff('mary',10);S.f.balde=1;await N('El agua se congela alrededor de las cuatro manos. Y luego, despacio, se calienta. Chispas negras pequeñas suben por la escarcha y la deshacen.');await say('mary','...Ya no me duele. ¿Cómo hiciste eso?');await say('cam','No tengo idea. Pero no las saques todavía.')}
  if(j===1){aff('mary',7);await say('mary','Juntos. Dices eso como si fuera fácil. Hace diez años éramos dos niños y casi nos morimos.');await say('mary','...Pero sí. Juntos. Prefiero eso a solos.')}
  if(j===2){aff('mary',6);await say('mary','No dije que fuera un monstruo. Lo pensé. Que es peor.');await N('Pero por primera vez en el día, saca una mano del balde. No pasa nada.')}
  hideText();save();
}

// ---------- 5b. Carta de casa
async function a2n3(){
  music('academia');
  await bg('biblioteca','gold');
  await N('Dos días después de las ruinas. Llega correo del barrio bajo. Un sobre de papel barato, cosido con hilo azul en vez de pegamento, porque el pegamento cuesta.');
  await N('Cam lo abre en la biblioteca. Mary está en la mesa de al lado. No pregunta. Pero tampoco finge que no mira.');
  await say('mama','«Cam, hijo. ¿Estás comiendo? No me mientas, que te conozco la letra cuando mientes.»');
  await say('mama','«Aquí todo bien. El techo aguantó la lluvia. Yvel cosió un cuello de encaje para la hija del panadero y nos pagaron con pan de una semana.»');
  await say('yvel','«¡Hermano! Mamá no quiere que te lo diga, pero lo digo: ¡en verano vamos a ir al Festival de Verano de la academia! Ya empecé a ahorrar. Quiero ver a la princesa. ¿Es bonita? ¿Es mala? ¿Te habla?»');
  await say('mama','«Una cosa más. Ayer soñé con tu padre. Estaba en la plaza de la fuente con su amiga de pelo blanco, la que nos traía pan en invierno cuando eras chico. Tú no te acuerdas. Ella te decía chispita.»');
  await N('Cam se queda quieto. Mary deja caer la pluma.');
  await say('mary','...Chispita. Mi madre te decía chispita. Yo era copito. Tú eras chispita. Nuestras madres se conocían, Drake.');
  const i=await choose(['Leerle la carta entera a Mary','«Escríbele tú también. A mi madre. Le va a gustar.»','Guardar la carta y tomarle la mano a Mary']);
  if(i===0){aff('mary',8);await N('Cam lee la carta otra vez, en voz alta. Mary se ríe con lo del cuello de encaje. Se pone seria con lo del pan. Y cuando oye «chispita» otra vez, cierra los ojos.')}
  if(i===1){aff('mary',10);S.f.cartaMary=1;await N('Mary escribe tres líneas. Tacha dos. Escribe cuatro. Al final el papel dice solo: «Señora Drake: soy Mary Jace. Su hijo come poco. Yo me encargo».');await say('mary','No se lo leas. Bueno, sí. No. Mándalo así.')}
  if(i===2){aff('mary',7);await N('Mary no aparta la mano. Esta vez no está fría. Está tibia, como la de cualquiera.')}
  sfx('tap');
  await say('stephanie','(desde detrás de una estantería) ¿Tu hermana quiere conocerme? ¡Que venga! ¡Le reservo un asiento en el palco real! Y que traiga más cuellos de encaje. Los del palacio pican.');
  await say('mary','Alteza. Otra vez.');
  await say('stephanie','¡Era una investigación pasiva! Yo estaba aquí primero. Bueno, segunda. Bueno, llegué después pero me escondí antes.');
  hideText();save();
}

// ---------- 6b. Patrulla en los tejados
async function a2n4(){
  music('tension');
  await bg('azotea','night');
  await N('Después del archivo, la directora pone patrullas nocturnas. De a dos, por los tejados. Esta noche le toca a Cam con Vanessa.');
  const rv=S.f.rtVanessa;
  if(rv==='unica'||rv==='broma'){
    await say('vanessa','Llevas tres días con la princesa pegada a la espalda. Tres. Los conté. Soy hija de boticario: cuento todo.');
    const i=await choose(['«Me sigue ella. Yo te sigo a ti.»','«¿Estás celosa, Baltimore?»','Tomarle la mano sin decir nada']);
    if(i===0){aff('vanessa',8);await say('vanessa','...Esa frase te la estudiaste. Igual funciona. Qué rabia.')}
    if(i===1){aff('vanessa',5);await say('vanessa','Celosa no. Territorial. Es distinto. Lo dicen los libros de mi madre sobre murciélagos.')}
    if(i===2){aff('vanessa',9);await N('Ella mira las dos manos. No dice nada tampoco. Pero aprieta.')}
  } else if(rv==='abierta'){
    await say('vanessa','La princesa te mira como yo te miraba en primero. Te aviso para que no digas que no te avisé.');
    const i=await choose(['«¿Y cómo me miras ahora?»','«Tú me avisas de todo. Es tu forma de cuidar.»','«Gracias por el aviso.»']);
    if(i===0){aff('vanessa',9);await say('vanessa','Como alguien que todavía no ha elegido. Igual que tú.')}
    if(i===1){aff('vanessa',7);await say('vanessa','No digas «cuidar». Me salen ronchas.')}
    if(i===2){aff('vanessa',3);await say('vanessa','De nada. Es gratis. Por ahora.')}
  } else {
    await say('vanessa','Patrulla nocturna. Tú y yo. Si nos pasa algo, que conste que fue idea de la directora.');
    const i=await choose(['«Si nos pasa algo, te cubro.»','«Prefiero esto a dormir con Felix roncando.»']);
    if(i===0){aff('vanessa',7);await say('vanessa','Eso lo dicen todos. Tú lo haces. Por eso vine.')}
    if(i===1){aff('vanessa',4);aff('felix',1);await say('vanessa','Felix no ronca. Murmura apuestas. Lo oí desde el pasillo.')}
  }
  sfx('big');shake();
  await N('Algo cruje en la escarcha del tejado vecino. Dos ojos blancos. Luego cuatro. Luego seis.');
  await say('vanessa','Lobos de escarcha. En la academia. Eso no estaba en el horario.');
  await fightUntilWin({foe:'lobohielo',where:'street',allies:['vanessa'],intro:'¡La manada de escarcha salta entre los tejados!',after:'oscuro'},'Vanessa lo sujeta del cuello del uniforme antes de que resbale. «Arriba, Drake. Los lobos no esperan.»');
  await N('Cuando cae el último lobo, Vanessa se queda mirando hacia el este, por encima de los tejados, hacia el campo vacío detrás de la muralla.');
  await say('vanessa','Drake. ¿Ves esa luz? Allá. Alta. Como una ventana encendida.');
  await N('Cam la ve. Un punto de luz violeta, flotando en el aire, demasiado alto para ser una casa. Parpadea dos veces. Se apaga.');
  await say('vanessa','Ahí no hay nada. Me crié en este barrio. Detrás de la muralla solo hay pasto y un pozo seco. Nunca hubo una torre.');
  await say('cam','...Nunca hubo una torre.');
  await N('Ninguno de los dos lo anota en el informe de patrulla. Ninguno de los dos sabe por qué.');
  hideText();save();
}

// ---------- 9b. El Baile de Invierno
async function a2n5(){
  music('baile');
  await bg('salon','gold');
  await N('El Baile de Invierno. Lo organizó la princesa en tres días, con un presupuesto que nadie se atreve a preguntar. Hay velas flotando y nieve falsa que no moja.');
  await N('Yvel y la madre de Cam llegaron en la carreta del correo. Yvel no deja de mirar todo con la boca abierta. La madre se acomoda el único vestido bueno que tiene.');
  await say('yvel','¡Hermano! ¡Esa es la princesa! ¡Es rosada! ¡Toda! ¡Hasta los zapatos!');
  await say('stephanie','¡Tú debes de ser Yvel! ¿Me trajiste cuellos de encaje? Mentira, no hace falta. Ven, te presento a todo el mundo. Te sientas conmigo.');
  await N('Yvel tose. Se tapa la boca con el pañuelo y lo dobla rápido, antes de que nadie vea el polvo gris. Cam lo ve igual.');
  await say('stephanie','Y para que lo sepas, Yvel: en verano viene el Festival de Verano. Lo cierra el Torneo de la Luna de Hielo, la única noche del año en que la luna sale blanca como la escarcha. Ahí pelean los mejores de la academia.');
  await say('yvel','¿Y mi hermano va a pelear? ¡Entonces vuelvo! Aunque tenga que ahorrar otros seis meses.');
  await say('mama','(a Cam, en voz baja) Hijo. Esa niña de pelo blanco que no deja de mirarte. ¿Es la hija de Iria?');
  await say('cam','Sí, mamá.');
  await say('mama','Tiene sus ojos. Y su forma de quedarse quieta cuando está asustada. Ve a sacarla a bailar. O a alguien. Pero no te quedes aquí parado como tu padre.');
  await N('La música empieza. Cam tiene, por lo visto, una sola oportunidad de abrir el baile antes de que Felix lo empuje a la pista.');
  const opts=[['mary','Mary'],['vanessa','Vanessa'],['alice','Alice'],['melanie','Melanie'],['stephanie','la princesa']];
  const i=await choose(opts.map(o=>'Abrir el baile con '+o[1]));
  const k=opts[i][0];S.f.baile=k;aff(k,10);
  const D={
    mary:[['mary','No sé bailar. Nunca fui a un baile. Me pasé diez años sin que nadie me tocara la mano porque la congelaba.'],['*','Cam le toma la mano igual. No se congela. Bailan mal, chocan dos veces, y Mary se ríe tanto que la mitad del salón se da vuelta a mirarla.'],['mary','...Gracias. Esa risa no era mía hace un mes.']],
    vanessa:[['vanessa','¿A mí? ¿Delante de todos los nobles? Drake, vas a arruinar tu reputación.'],['*','Vanessa baila como pelea: rápido, segura y sin pedir perdón. Al final de la pieza, lo inclina hacia atrás ella a él.'],['vanessa','Así se baila en el barrio bajo. Que aprendan.']],
    alice:[['alice','En la iglesia no bailamos. Dicen que la Luz no lo ve bien.'],['*','Alice tropieza en el primer paso. En el segundo ya cuenta en voz baja. En el tercero cierra los ojos y sonríe.'],['alice','Si la Luz no lo ve bien, que no mire. Esta pieza es mía.']],
    melanie:[['melanie','Bailo como peleo. Te advierto que voy a llevar yo.'],['*','Y lleva. Firme, precisa, sin un paso de más. Cuando termina la música, no le suelta la mano enseguida.'],['melanie','No está mal, Drake. Para alguien que aprendió a pelear con un palo.']],
    stephanie:[['stephanie','¡Sí! ¡Sí! ¡Abro el baile con el sujeto de mi investigación! ¡Esto es histórico!'],['*','La princesa baila de maravilla. Le enseñaron desde los cuatro años. Pero a mitad de la pieza deja de contar los pasos y empieza a hacer preguntas.'],['stephanie','¿Te gusta esta música? ¿Bailabas en el barrio? ¿Alguna vez bailaste con alguien? ...No me contestes la última. Mejor no.']]};
  for(const [w,t] of D[k]){if(w==='*')await N(t);else await say(w,t)}
  await N('Más tarde, Felix baila con Brin, la sirvienta de la Torre Este, que hoy tiene la noche libre y trajo pasteles. Melanie arrastra a Alice a la pista. Vanessa le roba el postre a un duque.');
  await say('felix','Drake. Mira. Bailo. Con una chica. Que me trajo pasteles. Esto es mejor que ganar una apuesta.');
  music('hielo');
  await N('Cerca de la medianoche, Cam se da cuenta de que Mary ya no está en el salón. En la silla queda su abrigo. Y una huella de escarcha que va hacia la escalera de la biblioteca.');
  await N('Esta vez no es sonambulismo. Esta vez camina despierta. Cam sabe dónde encontrarla.');
  hideText();save();
}

// ---------- 10b. La mañana siguiente
async function a2n6(){
  music('academia');
  await bg('salon');
  await N('A la mañana siguiente, en el comedor. Cam no ha dormido. Y por lo visto, la academia entera tampoco, porque todo el mundo lo está mirando.');
  await say('felix','Te vieron en el balcón. No me preguntes quién. Fui yo. Bueno, y media academia, porque fui a contarlo.');
  const rm=S.f.rtMary,rv=S.f.rtVanessa;
  if(rm&&rm!=='amiga'&&rv&&rv!=='amiga'){
    await N('Vanessa entra en el comedor. Se sienta frente a Cam. Le quita el pan del plato. Se lo come mirándolo a los ojos.');
    await say('vanessa','Buenos días, Drake. ¿Dormiste bien? Yo no. Estuve pensando. Pienso mucho cuando alguien me hace pensar.');
    const i=await choose(['«Tenemos que hablar. Los tres.»','«Vanessa, no te voy a mentir nunca. Ni a ti ni a ella.»','Devolverle el pan']);
    if(i===0){aff('vanessa',5);aff('mary',5);S.f.hablarTres=1;await say('vanessa','Los tres. Bien. Por lo menos eres valiente. Eso te lo concedo.')}
    if(i===1){aff('vanessa',7);await say('vanessa','Lo sé. Por eso duele un poco menos. Un poco.')}
    if(i===2){aff('vanessa',3);await say('vanessa','No. Este pan es mío. Es un impuesto.')}
  } else if(rm&&rm!=='amiga'){
    await say('vanessa','(pasando) Por fin. Esa chica lleva diez años esperando que alguien se quede. Cuídala, Drake. O te muerdo.')}
  await say('alice','Que la Luz bendiga lo que haya pasado anoche. Y que nadie me lo cuente con detalles, que me confieso los jueves.');
  await say('melanie','Drake. Duelo, a las cuatro, en el patio. No es por nada. Tengo ganas de pegarle a alguien feliz.');
  await say('stephanie','¡Cuaderno nuevo, página uno! «El sujeto tiene sentimientos». Lo sospechaba desde la sesión tres. Ahora es oficial.');
  await N('Mary entra la última. Se sienta al lado de Cam, como siempre, en el puesto que le guarda desde el primer día. No dice nada. Le roba a Vanessa el pan robado. Vanessa, por primera vez en su vida, se ríe en el desayuno.');
  hideText();save();
}
async function a2ft4(){await freeTime2(4)}

const ACT2=[a2c0,a2c1,a2c2,a2n1,a2c3,a2ft1,a2c4,a2n2,a2ft2,a2c5,a2n3,a2c6,a2n4,a2ft3,a2c7,a2c8,a2ft4,a2c9,a2n5,a2c10,a2n6,a2c11];


// ================= ACTO 3 · LA TORRE DEL ALBA =================
Object.assign(CH,{
  natalie:{n:'Natalie Kingless',c:'#b48cff',get img(){return ver()?'natalie_ver':'natalie_uni'}},
  reina:{n:'La Reina Rosalind',c:'#e05a9a',img:'reina'},
  seraphine:{n:'Seraphine Goddess',c:'#ffe7a0',img:'seraphine'},
  caius:{n:'Arzobispo Caius',c:'#f2e6c0',img:'caius'},
  angel:{n:'El Ángel de Ceniza',c:'#cfc6e0',img:'encapuchado2'}
});
Object.assign(LOOK,{
  natalie:{skin:'#f2dcd8',hair:'#14101c',hair2:'#4a3070',style:'long',top:'#1c2550',top2:'#141b3d',sleeve:'#14101c',belt:'#c8d0e0',chest:'#2a2030',badge:'#c8d0e0',dress:'#1c2550',dress2:'#141b3d',trim:'#9a7ad8',boot:'#121018',wpn:'orb',orb:'#8a4dff',eye:'#8a4dff'},
  caballero:{skin:'#e8e0ff',hair:'#f2c14e',style:'short',top:'#d8a83a',top2:'#b0882a',chest:'#9fd4ff',sleeve:'#c04a8a',legs:'#5a3a8a',belt:'#f2c14e',cape:'#f4f0e6',boot:'#3a2a50',wpn:'sword',eye:'#ffffff'}
});
function velaArt(){const c=mk(30,40),p=P(c);
 p.e(15,20,11,13,'rgba(255,210,120,.45)');p.r(10,16,10,20,'#f4ecd8');p.r(10,16,10,3,'#fff8e8');p.r(17,18,2,14,'#d8ccb0');
 p.p([[15,4],[11,12],[15,15],[19,12]],'#ffb040');p.p([[15,7],[13,12],[15,14],[17,12]],'#fff0a0');p.r(12,24,2,3,'#3a2a10');p.r(16,24,2,3,'#3a2a10');
 p.e(15,37,8,2,'rgba(60,40,10,.5)');return outline(c,'#2a1a08')}
function centinelaArt(){const c=gargArt(),x=c.getContext('2d');let im;try{im=x.getImageData(0,0,c.width,c.height)}catch(e){return c}const d=im.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=(d[i]+d[i+1]+d[i+2])/3;if(l<200){d[i]=60+l*.6;d[i+1]=40+l*.45;d[i+2]=110+l*.8}}
 x.putImageData(im,0,0);const p=P(c);p.r(20,14,3,3,'#e0b0ff');p.r(29,14,3,3,'#e0b0ff');return c}
function vitralArt(){const c=golemArt(false),x=c.getContext('2d');let im;try{im=x.getImageData(0,0,c.width,c.height)}catch(e){return c}const d=im.data;
 const pal=[[230,80,120],[80,170,255],[255,210,80],[120,220,140],[180,110,255]];
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=(d[i]+d[i+1]+d[i+2])/3;if(l<20)continue;const px=(i/4)%c.width,py=((i/4)/c.width)|0;const q=pal[((px>>3)+(py>>3)*2)%pal.length];
  d[i]=q[0]*(.55+l/400);d[i+1]=q[1]*(.55+l/400);d[i+2]=q[2]*(.55+l/400)}
 x.putImageData(im,0,0);const p=P(c);for(let k=0;k<64;k+=8){p.l(k,0,k,63,'#1a1020');p.l(0,k,63,k,'#1a1020')}return outline(c,'#120a1a')}
function angelArt(cracked){const c=mk(84,80),p=P(c),w='#e8e4f0',w2='#bdb6d0',w3='#8a82a6',gold='#d8b450';
 // alas
 for(let i=0;i<5;i++){p.p([[40,30],[4+i*3,8+i*9],[14+i*2,22+i*8]],i%2?w2:w);p.p([[44,30],[80-i*3,8+i*9],[70-i*2,22+i*8]],i%2?w2:w)}
 p.p([[30,30],[54,30],[64,78],[20,78]],w2);p.p([[42,30],[54,30],[64,78],[42,78]],w3);for(let i=0;i<7;i++)p.p([[22+i*6,78],[25+i*6,68],[28+i*6,78]],w);
 p.r(28,30,28,6,gold);p.r(32,36,20,2,gold);
 p.e(42,18,10,11,'#f4f0fa');p.r(33,8,18,3,gold);p.e(42,4,12,3,'rgba(255,220,120,.7)');p.e(42,4,9,2,'#fff4c0');
 const eye=cracked?'#b06aff':'#1a1428';p.r(37,17,3,2,eye);p.r(45,17,3,2,eye);p.l(38,24,46,24,'#8a82a6');
 if(cracked){p.l(42,8,39,16,'#1a0a28');p.l(39,16,44,22,'#1a0a28');p.l(44,22,40,30,'#1a0a28');p.l(40,30,46,50,'#1a0a28');p.l(46,50,41,70,'#1a0a28');
  for(const [a,b] of [[41,15],[43,22],[44,40],[42,60]])p.d(a,b,'#b06aff');p.e(42,46,5,5,'rgba(176,106,255,.55)')}
 return outline(c,'#100818')}

// (sprites del Acto 3: se agregan en buildSprites)
Object.assign(FOES,{
  vela:{n:'Vela errante',hp:90,atk:30,def:9,exp:34,spr:'vela',sc:2.2,weak:'fis',act3:1,moves:[
    {n:'Cera ardiente',pow:1,acc:95,fx:{st:'bleed',ch:25},w:5},{n:'Destello',fx:{st:'accDown',ch:70},w:2},{n:'Beber la llama',pow:.8,acc:90,drainPm:5,w:2}]},
  sombra:{n:'Sombra de ceniza',hp:110,atk:32,def:10,exp:38,spr:'alpha',sc:2.2,weak:'mag',act3:1,moves:[
    {n:'Zarpazo de ceniza',pow:1,acc:93,fx:{st:'bleed',ch:25},w:5},{n:'Embestida',pow:1.4,acc:80,w:3},{n:'Aullido violeta',buff:'atk',w:2}]},
  centinela:{n:'Centinela del Alba',hp:150,atk:33,def:14,exp:50,spr:'centinela',sc:2.4,weak:'mag',act3:1,moves:[
    {n:'Garra de amatista',pow:1,acc:90,w:5},{n:'Caída del alba',pow:1.7,acc:72,fx:{st:'stun',ch:30},w:2},{n:'Ala de vidrio',pow:.8,acc:95,fx:{st:'defDown',ch:40},w:2}]},
  natalie:{n:'Natalie Kingless',hp:300,atk:31,def:12,exp:110,spr:'natalie',sc:2.6,human:1,fem:1,act3:1,moves:[
    {n:'Llama Velada',pow:1,acc:95,fx:{st:'bleed',ch:25},w:5},{n:'Velo de ceniza',fx:{st:'accDown',ch:70},w:2},{n:'Corona negra',pow:1.9,acc:76,w:2},{n:'Tres velas',pow:.55,acc:90,hits:3,w:2},{n:'Desprecio real',buff:'atk',w:1}]},
  vitral:{n:'Caballero de Vitral',hp:520,atk:34,def:15,exp:180,spr:'vitral',sc:2,weak:'fis',act3:1,moves:[
    {n:'Espada de vidrio',pow:1.1,acc:92,fx:{st:'bleed',ch:30},w:5},{n:'Lluvia de colores',pow:.6,acc:88,hits:3,w:2},{n:'Destello del rosetón',fx:{st:'accDown',ch:80},w:2},{n:'Juicio de la Orden',pow:2,acc:74,w:2}]},
  angel:{n:'El Ángel de Ceniza',hp:1150,atk:36,def:15,exp:400,spr:'angel',spr2:'angel2',sc:1.6,weak:'mag',demon:1,act3:1,moves:[
    {n:'Pluma de ceniza',pow:1.1,acc:92,fx:{st:'bleed',ch:30},w:5},{n:'Himno al revés',fx:{st:'stun',ch:50},w:2},{n:'Alas de la Grieta',pow:.6,acc:88,hits:3,w:2},{n:'Luz robada',pow:.9,acc:90,drainPm:8,w:2},{n:'Caída del cielo',pow:2.1,acc:72,w:2}]}
});
ALLY.natalie={atk:'Llama Velada',heal:'Vela negra',guard:'Velo de ceniza',col:'#b48cff'};
// Campo del pozo seco, más allá de la muralla este
const POZO={id:'pozo',pre:'po_',theme:'forest',need:3,hud:'Ecos de la torre',vflag:'poV',get:()=>S.f.poN||0,set:n=>{S.f.poN=n},
  lock:n=>`La luz violeta no deja pasar. Te faltan ecos: ${n} de 3`,foes:{w:'sombra',s:'vela',A:'centinela'},map:[
'########################################',
'#P....,,,,,,###,,,,,,,,,,,,,,,###,,,,S,#',
'#,,,,.,,,,,,###,,,,,w,,,,,,,,,###,,,,,,#',
'#,,r,.,,,,,,,,,,,,,,,,,,,r,,,,,,,,,,,,,#',
'#,,,,..,,,,,,,,,,,###,,,,,,,,,,,,..,,,,#',
'#,,,,,.,,,,s,,,,,,###,,,,,,,,,,,..,,,,,#',
'###,,,..,,,,,,,,,,,,,,,,,,,,,,,..,,,,###',
'###,,,,..,,,,,,,,,,,,~~~~,,,,,..,,,,,###',
'#S,,,,,,.....,,,,,,,~~~~~~,,..,,,,r,,,,#',
'#,,,,,,,,,,,..,,,,w,~~~~~~,..,,,,,,,,,,#',
'#,,r,,,,,,,,,..,,,,,,~~~~,..,,,,###,,,,#',
'###,,,,,,,,,,,..,,,,,,,,,..V,,,,###,,,,#',
'###,,,s,,,,,,,,..,,,,,,,..,,,,,,,,,,,,,#',
'#,,,,,,,,,,,,,,,..,,,,..,,,,,,,s,,,,,,,#',
'#,,,,,###,,,,,,,,..,,..,,,,,,,,,,,,,,,,#',
'#,,r,,###,,,,,,,,,....,,,,,###,,,,r,,,,#',
'#,,,,,,,,,,,,w,,,,,S,,,,,,,###,,,,,,,,,#',
'###,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
'###,,,,,r,,,,,,,,###,,,,,,,,,,,,,,,,A,,#',
'#####,,,,,,,,,,,,###,,,,,,,,,,,,,,,,,EE#',
'########################################']};
// Interior de la torre: pisos detenidos en la Noche de Ceniza
const TORRE={id:'torre',pre:'to_',theme:'tower',need:3,hud:'Relojes',vflag:'toV',get:()=>S.f.toN||0,set:n=>{S.f.toN=n},
  lock:n=>`La escalera sigue dormida. Te faltan relojes: ${n} de 3`,foes:{w:'centinela',s:'vela',A:'centinela'},map:[
'########################################',
'#P,,,,,,,,,#,,,,,,,,,,,,,,,,#,,,,,,,,S,#',
'#,,,,,,,,,,#,,,,,,,s,,,,,,,,#,,,,,,,,,,#',
'#,,r,,,,,,,,,,,,,,,,,,,,,,,,,,,,,r,,,,,#',
'#,,,,,,,,,,#,,,,,,,,,,,,,,,,#,,,,,,,,,,#',
'#####,,#####,,,,,,,,,,,,,,,,#####,,#####',
'#,,,,,,,,,,#######,,#########,,,,,,,,,,#',
'#,,,,w,,,,,#,,,,,,,,,,,,,,,,#,,,,,,,,,,#',
'#S,,,,,,,,,,,,,,,~~~~~~,,,,,,,,,,,,r,,,#',
'#,,,,,,,,,,#,,,,,~~~~~~,,,,,#,,,,,,,,,,#',
'#,,r,,,,,,,#,,,,,,,,,,,,,,,,#,,,,s,,,,,#',
'#####,,#####,,,,,,,,,,,,,,,,#####,,#####',
'#,,,,,,,,,,#######,,#########,,,,,,,,,,#',
'#,,,,,,,,,,#,,,,,,,,,,,,,,,,#,,,,,,,,,,#',
'#,,,s,,,,,,,,,,,,,,V,,,,,,,,,,,,,,,,,,,#',
'#,,,,,,,,,,#,,,,,,,,,,,,,,,,#,,,,w,,,,,#',
'#,,r,,,,,,,#,,,,,,,,S,,,,,,,#,,,,,,,,,,#',
'#####,,#####,,,,,,,,,,,,,,,,#####,,#####',
'#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,A,#',
'#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,EE#',
'########################################']};
function buildTowerLayer(c,p,r){const M=FD.map,x=p.x;
  x.fillStyle='#120c20';x.fillRect(0,0,c.width,c.height);
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const ch=M[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='#'){p.r(X0,Y0,T,T,'#2a2040');p.r(X0,Y0+T-3,T,3,'#1a1430');p.r(X0+(ty%2?0:8),Y0+3,7,1,'#3a3058');p.r(X0+(ty%2?8:0),Y0+10,7,1,'#3a3058');continue}
    if(ch==='~'){p.r(X0,Y0,T,T,'#08040e');for(let i=0;i<2;i++)p.r(X0+r()*10,Y0+r()*14,5,1,'#6a3aaa');continue}
    p.r(X0,Y0,T,T,(tx+ty)%2?'#3a3050':'#342a4a');p.r(X0,Y0,T,1,'#2a2240');p.r(X0,Y0,1,T,'#2a2240');
    if(r()<.08)p.r(X0+r()*12,Y0+r()*12,3,2,'#8a6ac8');
    if(ch==='r'){p.e(X0+8,Y0+14,6,2,'#120c20');p.r(X0+6,Y0-2,4,16,'#d8b450');p.e(X0+8,Y0-2,5,5,'#f4ecd8');p.e(X0+8,Y0-2,3,3,'#3a2a10');p.l(X0+8,Y0-2,X0+8,Y0-5,'#3a2a10');p.l(X0+8,Y0-2,X0+10,Y0-2,'#3a2a10')}
    if(ch==='E'){p.r(X0,Y0-10,T,26,'#2a2040');p.r(X0+2,Y0-8,12,22,'#6a3aaa');p.r(X0+5,Y0-6,6,16,'#c8a0ff');p.r(X0,Y0-12,16,3,'#d8b450')}}
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(M[ty][tx]==='#'&&(M[ty+1]||'')[tx]!=='#'&&r()<.1){p.r(tx*T+6,ty*T+4,3,6,'#f4ecd8');p.r(tx*T+6,ty*T+1,3,3,'#c8a0ff')}}
  return c}

function a3defaults(){ // si alguien entra al Acto 3 sin haber jugado el Acto 2
  S.f.act=3;S.eclipse=true;S.f.uni=true;S.f.stUni=1;
  if(!S.f.lanza){if(S.lv<=1){S.lv=12;S.exp=0}S.f.lanza='eclipse';S.f.mAwake=1;S.f.vAwake=1;S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.felixIn=true;
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,16);S.aff.felix=Math.max(S.aff.felix||0,10)}
  S.aff.natalie=S.aff.natalie||0;S.pot=Math.max(S.pot,3);heal();save();
}
const A3MUS={a:'combate3',j:'jefe3'};
function a3team(n=3){const t=['alice'];for(const k of(S.f.a3team||['mary','stephanie']))if(!t.includes(k))t.push(k);return t.slice(0,n)}

// ---------- 0. La otra princesa
async function a3c0(){
  a3defaults();music('misterio');
  await black(['ACTO 3','La Torre del Alba'],'big',1);
  await black(['Tres semanas después de la noche de la Fuente.','El Acta de Ceniza no salió del Archivo. Pero en Solmira los secretos no necesitan papeles: basta con que una princesa no vuelva a casa.','La heredera Kingless sigue en la academia. Dice que tiene examen el martes. Hace tres martes que tiene examen el martes.']);
  await bg('porton','gold');music('palacio');
  await N('Un carruaje negro sin escudo se detiene en el portón de la academia. No baja ningún guardia. Baja una sola persona, con una maleta pequeña y un paraguas cerrado, aunque no llueve.');
  await say('stephanie','No. No, no, no. Ese carruaje es de mi casa.');
  await say('felix','¿El rey? ¿Viene el rey? Cam, escóndeme. Debo plata en todo el reino.');
  await say('stephanie','Peor que el rey.');
  await splash('natalie','Segunda princesa de Solmira · Casa Kingless');
  await N('Pelo negro, liso, con flequillo recto. Uniforme de la academia, pero con encaje negro en el cuello y guantes sin dedos. Mira el portón como quien mira una deuda.');
  await say('natalie','Hola, Steph. Papá dice que vuelvas. Yo digo que no me importa. Así que vine a decirte las dos cosas en persona.');
  await say('stephanie','¡Nat! ¡Viniste! ...¿Por qué viniste?');
  await say('natalie','Porque si volvía al palacio sin ti, me casaban con el duque de Marrow. Tiene sesenta años y una colección de cucharas. Me matriculé. Ya está hecho.');
  await N('Entonces Natalie mira a Cam. Después a Mary, que está a su izquierda. A Vanessa, que está a su derecha. A Melanie, que acaba de llegar con la espada al hombro. Y a la princesa, que le tiene agarrada la manga.');
  await say('natalie','Ah. Así que tú eres Cam Drake.');
  await say('natalie','Me habían dicho que eras el hijo de un traidor. Nadie me dijo que venías con séquito.');
  const i=await choose(['«No es un séquito. Son mis amigas.»','«Bienvenida a la academia, alteza.»','«Si te molesta, hay otro portón.»']);
  if(i===0){aff('natalie',1);await say('natalie','«Amigas». Todas. Qué casualidad. Yo tengo «amigos» en el palacio. Les pagan.');S.f.natAmigas=1}
  if(i===1){aff('natalie',2);await say('natalie','No me digas alteza. Esa palabra la usan los que quieren algo. Y tú tienes cara de querer muchas cosas.')}
  if(i===2){aff('natalie',3);S.f.natPorton=1;await N('Por primera vez, algo se mueve en la cara de Natalie. Casi una sonrisa. La aplasta enseguida.');await say('natalie','...Por lo menos no eres empalagoso. Algo es algo.')}
  await say('vanessa','(bajito) Me cae bien. Me odia, pero me cae bien.');
  await say('mary','A mí no me odia. Me miró dos segundos. Para ella eso es un abrazo.');
  await say('natalie','Steph, ¿dónde está la directora? Tengo una carta del rey. No la voy a entregar. Pero quiero ver su cara cuando no se la entregue.');
  await N('Se va hacia el edificio principal sin esperar respuesta. El paraguas cerrado golpea el suelo a cada paso, como un reloj.');
  await say('stephanie','Perdón. Es... así. Era así desde chiquita. Cuando mamá murió se volvió más así.');
  S.f.nat=1;hideText();save();
}

// ---------- 1. La santa elegida
async function a3c1(){
  await bg('aula');music('aula');
  await N('Clase de Historia de la Fe. La directora Vale no está sola en la tarima. A su lado hay un hombre alto, de túnica blanca y dorada, con un sol bordado en el pecho y unos guantes tan blancos que parecen nuevos todos los días.');
  await say('vale','Clase, el arzobispo Caius, cabeza de la Orden de la Luz. Viene a hacer un anuncio. Escuchen. Y no hagan preguntas, que hoy no tengo paciencia para responderlas.');
  await say('caius','Gracias, directora. Seré breve. Lo bueno siempre es breve.');
  await say('caius','En treinta días se celebra el Festival de la Luz. Y este año, por primera vez en un siglo, la Orden va a consagrar a una Santa Viva.');
  await say('caius','La elegida está en esta aula. Alice Goddess, por favor. Póngase de pie.');
  await N('Toda la clase se gira. Alice se levanta despacio. Sonríe. Es la sonrisa de siempre, perfecta. Pero Cam ve que tiene los nudillos blancos de apretar la pluma.');
  await say('alice','Es un honor, eminencia. No lo merezco.');
  await say('caius','Nadie lo merece, hija. Por eso es un honor. Tu madre habría llorado de alegría.');
  await N('Alice no dice nada. Se sienta. La pluma, en su mano, está partida en dos.');
  await say('natalie','(desde el fondo) Pregunta.');
  await say('vale','Dije que no hay preguntas.');
  await say('natalie','Ya sé. Por eso la hago. ¿Qué le pasa a una Santa Viva después de que la consagran?');
  await say('caius','Vive en la catedral, alteza. Reza por el reino. Ilumina a los fieles.');
  await say('natalie','O sea, la encierran. Con buena iluminación.');
  await N('Silencio. Felix se tapa la boca para no reírse. Vanessa no se la tapa.');
  await say('caius','La princesa Natalie, supongo. Su madre era muy devota. Que en paz descanse.');
  await say('natalie','Mi madre era muy devota. Y se murió igual. Que en paz descanse.');
  const i=await choose(['Mirar a Alice','«Eminencia, ¿Alice puede decir que no?»','No decir nada']);
  if(i===0){aff('alice',4);await N('Alice siente la mirada. Levanta los ojos. Por un segundo, la sonrisa se le cae. Debajo hay una niña de nueve años en un balcón, mirando una ejecución.');await N('Después la sonrisa vuelve a su sitio, como un cuadro torcido que alguien endereza.')}
  if(i===1){aff('alice',6);aff('natalie',3);S.f.camNo=1;await say('caius','Claro que puede, joven. Nadie le dice que no a Dios. Pero puede.');await say('natalie','(bajito) Primera cosa sensata que dices, séquito.')}
  if(i===2){aff('natalie',-1);await say('natalie','(bajito) Claro. El héroe no dice nada. Qué útil.')}
  await say('vale','Suficiente. Clase terminada. Goddess, quédese un momento.');
  await bg('corredor');music('cuarto');
  await N('En el pasillo, Natalie alcanza a Cam. Camina a su lado sin mirarlo.');
  await say('natalie','Dime una cosa, Drake. ¿Tú qué opinas del Edicto de Ceniza?');
  const j=await choose(['«Que es una vergüenza. Vanessa no debería llevar un brazal.»','«Que lo firmaron por miedo. Y el miedo hace leyes feas.»','«¿Por qué me preguntas a mí?»']);
  if(j===0){aff('natalie',5);await say('natalie','Bien. Respuesta fácil, pero bien.')}
  if(j===1){aff('natalie',7);S.f.natMiedo=1;await say('natalie','...Esa me la voy a robar. Para un discurso. No te voy a dar crédito.')}
  if(j===2){aff('natalie',2);await say('natalie','Porque eres el único hijo de un ejecutado que tiene un asiento en esta academia. Si tú no tienes opinión, nadie la tiene.')}
  await say('natalie','Quiero que se derogue. El Edicto, el Consejo de Nobles, la ley de las tierras. Todo. Papá dice que soy una niña. Tengo diecinueve años y leí más leyes que él.');
  await say('natalie','Pero eso no cambia que me caes mal. Siempre estás rodeado de chicas. Es sospechoso.');
  await say('cam','No lo hago a propósito.');
  await say('natalie','Eso dicen todos los que lo hacen a propósito.');
  hideText();save();
}

// ---------- 1b. Trescientas catorce velas
async function a3n1(){
  await bg('capilla','night');music('triste');
  await N('Esa noche, Cam no puede dormir. Baja a buscar agua y ve luz en la Capilla de la Luz. Mucha luz. Demasiada para las tres de la mañana.');
  await N('Alice está sola, de rodillas, prendiendo velas. Hay cientos. Las filas llegan hasta el altar.');
  await say('alice','Trescientas doce. Una por cada muerto de la Noche de Ceniza. Las prendo todos los meses desde que tengo nueve años.');
  await N('Alice prende una más. Y otra. Después se queda mirando las dos últimas, separadas de las demás, en un rincón.');
  await say('cam','¿Y esas dos? Siempre prendes dos más. Nunca las cuentas.');
  await say('alice','...Te diste cuenta. Nadie se da cuenta.');
  await say('alice','Esta es para mi madre. Seraphine Goddess. Fue la Santa de la Orden antes que yo. Murió hace cinco años de fiebre gris.');
  await say('alice','Y esta es para la reina. La madre de Stephanie y de Natalie. Mi madre era su confesora. La cuidó cuando se enfermó. Se contagió. Murieron la misma semana.');
  await say('alice','Las enterraron con ataúd cerrado. Por la fiebre. Nunca les vi la cara. Yo tenía catorce años y me dieron la vela de mi madre para que la prendiera en el funeral.');
  const i=await choose(['Ayudarla a prender las dos velas','«¿Por qué no aceptas la consagración si no quieres?»','«Alice, ¿tú quieres ser Santa Viva?»']);
  if(i===0){aff('alice',8);await N('Cam prende la vela de la reina. Alice prende la de su madre. Las dos llamas se inclinan hacia el mismo lado, como si alguien hubiera abierto una ventana al este.');await say('alice','...Hacia el este. Siempre se inclinan hacia el este. Pensé que era el viento.');S.f.velasEste=1}
  if(i===1){aff('alice',5);await say('alice','Porque si digo que no, la Orden pregunta por qué. Y no tengo una respuesta que pueda decir en voz alta.')}
  if(i===2){aff('alice',10);S.f.aliceQuiere=1;await N('Alice tarda mucho en contestar. Una vela se apaga sola.');await say('alice','Nadie me lo había preguntado. Nunca. Ni el arzobispo, ni mi madre, ni Dios.');await say('alice','No. No quiero. Y no sé decir que no.')}
  await say('alice','Te voy a contar un secreto, Cam. El peor que tengo.');
  await say('alice','Desde la noche del Archivo, desde que leí lo que la Orden pagó, mi luz se apaga. Rezo y no pasa nada. Toco una herida y no se cierra.');
  await say('alice','Una santa sin luz. Si el arzobispo se entera antes del Festival, no sé qué me hace. Y si no se entera, me consagra igual. No sé cuál me da más miedo.');
  await N('Cam le pone una vela en las manos. Ella la mira. La mecha no prende. Después de un rato, prende sola. Pequeña. Torcida hacia el este.');
  hideText();save();
}

// ---------- 2. Una santa sin luz
async function a3c2(){
  await bg('patio');music('academia');
  await N('Práctica de combate en grupo. El profesor de armas soltó en el Patio unas velas errantes que la Orden presta a la academia para entrenar. Cera viva que quema y no se rinde.');
  await say('ex','Grupos de tres. Drake, Goddess y... la princesa nueva. Kingless menor. A ver si se llevan bien.');
  await say('natalie','No pienso llevarme bien. Pienso ganar.');
  await say('alice','(muy bajo) Cam. Si me ves fallar, no digas nada. Por favor.');
  await fightUntilWin({foe:'vela',where:'hall',allies:['alice','natalie'],music:A3MUS.a,intro:'¡Las velas errantes se encienden!'},'Cam se cae entre la cera. Natalie le tiende la mano de mala gana. «Arriba, séquito.»');
  await N('Ganan. Pero Cam lo vio: tres veces Alice levantó el báculo y tres veces no salió nada. La gente pensó que estaba dejando el lucimiento para los demás. Natalie no lo pensó.');
  await say('natalie','Tu luz no sale, Goddess.');
  await say('alice','Estoy cansada. Es todo.');
  await say('natalie','Mientes muy mal para ser santa. Me cae bien eso.');
  await N('Entonces llega un mensajero de la Orden, con el sol bordado en el pecho, y le entrega a Alice un sobre sellado. Ella lo abre. Se pone pálida.');
  await say('alice','La Orden me cambió la habitación. Desde esta noche duermo en la capilla. «Para prepararme». Con un hermano de guardia en la puerta.');
  const i=await choose(['«Eso es una celda, Alice.»','«Voy a hablar con Vale.»','«Si necesitas salir, golpea la ventana dos veces. Yo bajo.»']);
  if(i===0){aff('alice',4);aff('natalie',3);await say('natalie','Gracias. Alguien más lo dijo. Pensé que estaba sola en esta academia de ciegos.')}
  if(i===1){aff('alice',5);S.f.valeAlice=1;await say('alice','Vale no puede contra el arzobispo. Nadie puede. Pero gracias.')}
  if(i===2){aff('alice',9);S.f.ventana=1;await say('alice','...Dos veces. Me lo voy a aprender. Aunque no lo use.');await N('Esa noche, a las dos y cuarto, Cam oye dos golpes suaves en su ventana. Cuando se asoma, no hay nadie. Solo una vela pequeña en el alféizar, todavía tibia.')}
  gainExp(30,'Práctica en grupo');hideText();save();
}

// ---------- tiempo libre del Acto 3
const FT3={
  alice:{l:'Alice · Capilla de la Luz',bg:'capilla',async run(v){
    music('catedral');
    if(v===1){await N('El hermano de guardia duerme sentado en la puerta. Alice está adentro, practicando. Junta las manos, cierra los ojos, las abre. Nada.');
      await say('alice','Mi madre decía que la luz es una conversación. Que uno habla y Dios contesta. Yo llevo semanas hablando sola.');
      const i=await choose(['«Entonces háblame a mí.»','«¿Y si nunca fue Dios el que contestaba?»','Sentarse a su lado sin decir nada']);
      if(i===0){aff('alice',9);S.f.aHabla=1;await say('alice','...Eso es casi una herejía, Cam.');await N('Pero se ríe. Y en la punta de sus dedos, un segundo, brilla algo.')}
      if(i===1){aff('alice',6);S.f.aDuda=1;await say('alice','Esa pregunta me la hago todas las noches. Tú eres el primero que la dice en voz alta. Gracias. Creo.')}
      if(i===2){aff('alice',8);await N('Se quedan así una hora. Alice no reza. Cam no habla. Al final ella apoya la cabeza en su hombro, solo un momento, y la quita rápido.')}}
    else{await N('Alice tiene en las manos una carta vieja, con la letra redonda de su madre. La lee por décima vez.');
      await say('alice','«Alice, la luz no es tuya. Te la prestan. Devuélvela cuando te la pidan.» Me lo escribió a los diez años. Lo tomé como un consejo. Ahora parece una orden.');
      const i=await choose(['«Nadie te prestó nada. Esa luz la haces tú.»','«¿Quién te la va a pedir?»','«Tu madre te quería. Eso no quita que se equivocara.»']);
      if(i===0){aff('alice',10);S.f.aPropia=1;await say('alice','Si eso es verdad, todo lo que me enseñaron está al revés.');await say('alice','...Me gusta cómo suena al revés.')}
      if(i===1){aff('alice',6);await say('alice','No lo sé. Pero desde que ella murió, siento que alguien está esperando que se la devuelva.')}
      if(i===2){aff('alice',8);await say('alice','Nunca me dejé pensar eso. Que ella se equivocara. Duele. Pero es un dolor limpio.')}}
  }},
  natalie:{l:'Natalie · Observatorio de la Torre Oeste',bg:'azotea',cls:'night',async run(v){
    music('natalie');
    if(v===1){await N('Natalie se apropió del observatorio viejo. Hay libros de leyes por todas partes, abiertos boca abajo, y un telescopio apuntando al este.');
      await say('natalie','¿Qué haces aquí, séquito? ¿Se te perdió una chica?');
      const i=await choose(['«Vine a ver qué lees.»','«¿Por qué apuntas el telescopio al este?»','«Me voy si quieres.»']);
      if(i===0){aff('natalie',6);await say('natalie','El Código de Tierras de hace doscientos años. Dice que un semihumano no puede heredar ni una maceta. Lo escribió mi tatarabuelo. Lo estoy subrayando para quemarlo bien.')}
      if(i===1){aff('natalie',8);S.f.natEste=1;await say('natalie','...Porque hay una luz violeta detrás de la muralla. Aparece a las tres y doce de la mañana. Todas las noches desde que llegué.');await say('natalie','No se lo he dicho a nadie. Si se lo cuentas a mi hermana, te tiro por la ventana. Es el piso nueve.')}
      if(i===2){aff('natalie',4);await say('natalie','No dije eso. Quédate. Pero calladito. Me molesta la gente que habla y la gente que se va. Tú haz lo del medio.')}}
    else{await N('Natalie está sentada en el alféizar, con las piernas colgando hacia el vacío. Tiene un paraguas cerrado en las rodillas.');
      await say('natalie','¿Sabes por qué llevo el paraguas? Mi madre me lo regaló. Decía que una princesa siempre tiene que estar lista para la tormenta.');
      await say('natalie','La tormenta llegó y ella se murió. El paraguas no hizo nada. Lo llevo igual.');
      const i=await choose(['Sentarse a su lado en el alféizar','«Lo llevas para que ella siga contigo.»','«Tu madre tenía razón. Aquí estás, lista.»']);
      if(i===0){aff('natalie',9);await N('Cam se sienta. El viento del piso nueve le despeina el flequillo a Natalie. Ella no se lo arregla.');await say('natalie','No me caes bien. Pero tampoco me caes tan mal. Anota eso, que no lo voy a repetir.')}
      if(i===1){aff('natalie',8);S.f.natParaguas=1;await say('natalie','...Cállate. Eso no se dice en voz alta.')}
      if(i===2){aff('natalie',6);await say('natalie','Lista para qué. Para pelear con un reino entero con un paraguas. Suena a plan de mi hermana.')}}
  }},
  mary:{l:'Mary · Biblioteca Mayor',bg:'biblioteca',async run(v){
    music('hielo');
    if(v===1){await N('Mary ya no dibuja la fuente. Ahora lee. Desde que despertó, lee como quien recupera años: novelas, poemas, recetas, todo lo que se perdió estando quieta.');
      await say('mary','Descubrí que me gustan las novelas de piratas. Diez años sin saberlo. Es ridículo.');
      const i=await choose(['«Léeme una página.»','«¿Y qué más te gusta que no sabías?»','«Me alegra verte así, Mary.»']);
      if(i===0){aff('mary',8);await N('Mary lee en voz alta, con voces distintas para cada pirata. El capitán le sale con voz de Vale. Cam se ríe tan fuerte que el bibliotecario los echa.')}
      if(i===1){aff('mary',9);S.f.maryGusta=1;await say('mary','La lluvia. Los higos. Correr sin que se me congelen los zapatos.');await say('mary','Y que me tomen de la mano. Eso ya lo sabía. Pero ahora sé que me gusta.')}
      if(i===2){aff('mary',7);await say('mary','A mí también. Es raro alegrarse de una misma. Me estoy acostumbrando.')}}
    else{await N('Mary tiene un libro de sellos de Morwen Vale abierto. Desde lo de la fuente, la directora le enseña en privado.');
      await say('mary','Vale me dijo que el sello de la fuente era un ancla. Que tú y yo éramos las dos puntas. Que ahora que yo me desperté, toda la fuerza que queda está de tu lado.');
      await say('mary','Cam, si algo quiere tirar de ti, te va a tirar entero. Prométeme que si te pasa algo raro, me lo dices. No a Vale. A mí.');
      const i=await choose(['«Te lo prometo.»','«Si me pasa algo raro, tú serás la primera en notarlo.»','Tomarle la mano']);
      if(i===0){aff('mary',8);S.f.maryPromesa=1;await say('mary','Bien. Tengo buena memoria ahora. No se me va a olvidar.')}
      if(i===1){aff('mary',7);await say('mary','Eso no es una promesa, es un pronóstico. Pero lo acepto.')}
      if(i===2){aff('mary',10);await N('La mano de Mary ya no está fría. Está tibia. Ella misma parece sorprendida.');await say('mary','...Mira eso. Ni escarcha.')}}
  }},
  vanessa:{l:'Vanessa · Botica Baltimore',bg:'barrio',async run(v){
    music('ciudad');
    if(v===1){await N('La botica está llena. Desde la noche de la fuente, la gente del Barrio de los Brazales viene a preguntar por la «chica de los colmillos que salvó a la princesa».');
      await say('vanessa','Me piden autógrafos, Drake. A mí. Firmo con el brazal puesto, para que lo vean bien.');
      const i=await choose(['«Te lo ganaste.»','«Natalie quiere derogar el Edicto. Deberías hablar con ella.»','Ayudar a atender el mostrador']);
      if(i===0){aff('vanessa',7);await say('vanessa','Me lo gané yo, sí. Pero lo empezaste tú. No te hagas el humilde, que no te queda.')}
      if(i===1){aff('vanessa',6);aff('natalie',3);S.f.vanNat=1;await say('vanessa','¿La princesa gótica? ...Ya me buscó. Me hizo veinte preguntas y anotó todo con letra de ministro. Me cayó bien. No se lo digas.')}
      if(i===2){aff('vanessa',9);await N('Cam atiende el mostrador una hora. Se equivoca con dos recetas. El padre de Vanessa lo corrige sin hablar, poniéndole el frasco correcto en la mano.');await say('vanessa','Te está adoptando. Así adopta él. En silencio y con frascos.')}}
    else{await N('Vanessa está en el patio de atrás, quemando algo en un balde. Son brazales viejos, de hierro, con números.');
      await say('vanessa','Los de mi madre. Mi padre los guardó diez años. Hoy me dijo: «Ya no hacen falta». Primera vez que dice cuatro palabras seguidas.');
      const i=await choose(['«Todavía hacen falta. Pero algún día no.»','Echar uno al fuego con ella','«¿Tu madre está viva, Vanessa?»']);
      if(i===0){aff('vanessa',7);await say('vanessa','Algún día. Me gusta que digas «algún día» como si lo fueras a ver tú.')}
      if(i===1){aff('vanessa',10);await N('El hierro no se quema. Pero se pone rojo, y el número se borra. Vanessa mira el balde con los ojos brillantes.');await say('vanessa','Gracias, Drake. Por no preguntar nada.')}
      if(i===2){aff('vanessa',5);S.f.vMadre=1;await say('vanessa','...No lo sé. Grey dijo que la conoció. Iria dijo que la Grieta guarda cosas. No me atrevo a esperar nada.')}}
  }},
  melanie:{l:'Melanie · Patio de Armas',bg:'patio',async run(v){
    music('duelo');
    if(v===1){await N('Melanie practica con una espada nueva. Hoja corta, sin escudo de familia.');
      await say('melanie','Mi padre me cortó la mensualidad. Dice que una Ashcroft no se junta con Drakes ni con princesas que huyen. Vendí la espada de la familia y me compré esta.');
      const i=await choose(['«¿Estás bien?»','«Esa espada te queda mejor.»','«Entrena conmigo.»']);
      if(i===0){aff('melanie',7);await say('melanie','Estoy libre. No sé si es lo mismo que estar bien. Pregúntame en un mes.')}
      if(i===1){aff('melanie',9);S.f.melEspada=1;await say('melanie','...Lo sé. Pesa menos. Y no tiene el nombre de nadie grabado. Solo el mío, cuando le haga muescas.')}
      if(i===2){aff('melanie',8);await N('Entrenan hasta que se va la luz. Melanie gana cuatro de siete. Cuando Cam gana el quinto, ella se ríe. Nunca la había oído reírse peleando.')}}
    else{await N('Melanie tiene una carta en la mano. Esta vez no es de su padre. Es del Capitán de la Guardia de la Ciudad: le ofrecen un puesto de cadete al graduarse.');
      await say('melanie','Me lo ofrecen por lo de la Plaza de la Fuente. Por pelear al lado de un Drake. Qué ironía. Mi padre lo va a odiar.');
      const i=await choose(['«Acéptalo. Te lo ganaste.»','«¿Y tú qué quieres?»','«Tu padre arrestó al mío. Tú puedes arrestar a los que mintieron.»']);
      if(i===0){aff('melanie',6);await say('melanie','Me lo gané. Sí. Gracias por decirlo sin dudar.')}
      if(i===1){aff('melanie',10);await say('melanie','Otra vez esa pregunta. Eres el único que la hace.');await say('melanie','Quiero... quiero que mi nombre signifique otra cosa. No sé qué todavía. Algo que no sea «el que arrestó a Drake».')}
      if(i===2){aff('melanie',8);S.f.melJusticia=1;await say('melanie','...Esa idea me va a quitar el sueño. Te odio un poco por eso. Como siempre.')}}
  }},
  stephanie:{l:'Stephanie · Jardín del ala sur',bg:'patio',cls:'gold',async run(v){
    music('princesa');
    if(v===1){await N('La princesa tiene el cuaderno de la Investigación Real abierto. Pero ya no escribe sobre Cam. Escribe sobre su hermana.');
      await say('stephanie','«Sujeto número dos: Natalie Kingless. Odia: a Cam, al duque de Marrow, las cucharas. Le gusta: nada. Sospecha: está triste desde hace cinco años y nadie se dio cuenta, ni yo.»');
      const i=await choose(['«Tú sí te diste cuenta. Por eso lo escribiste.»','«Natalie me odia, ¿sabes?»','«Habla con ella.»']);
      if(i===0){aff('stephanie',8);await say('stephanie','...Tarde. Me di cuenta tarde. Pero me di cuenta. Eso cuenta un poquito, ¿no?')}
      if(i===1){aff('stephanie',5);await say('stephanie','No te odia. Odia que yo te quiera tanto. Bueno. Que te... investigue tanto. Eso. Investigue.')}
      if(i===2){aff('stephanie',7);S.f.stNat=1;await say('stephanie','Lo intento. Me dice «ajá». Natalie tiene cuarenta tipos de «ajá». Me sé treinta y uno.')}}
    else{await N('La princesa está sentada en el borde de la fuente del jardín, con el sobre de lacre rosado en la mano. Todavía cerrado.');
      await say('stephanie','Lo tengo desde antes de venir a la academia. Llegó a mi cuarto sin cartero. Tiene el sello de mi madre. Mi madre murió hace cinco años.');
      await say('stephanie','No lo abro porque si adentro hay algo bonito, me voy a romper. Y si hay algo feo, también.');
      const i=await choose(['«Cuando lo abras, quiero estar ahí.»','«A lo mejor es algo que ella dejó escrito antes de morir.»','«Ábrelo con Natalie. Es de las dos.»']);
      if(i===0){aff('stephanie',9);await say('stephanie','...Trato. Pero no te rías si lloro. Las princesas lloran feo.')}
      if(i===1){aff('stephanie',5);await say('stephanie','Eso pensé. Pero el lacre está fresco, Drake. Huele a rosa todavía. Un sobre de hace cinco años no huele a nada.')}
      if(i===2){aff('stephanie',8);aff('natalie',2);S.f.sobreJuntas=1;await say('stephanie','...De las dos. Sí. Tienes razón. Tienes razón y me molesta mucho.')}}
  }},
  felix:{l:'Felix · Habitación catorce',bg:'dormitorio',async run(v){
    music('cuarto');
    if(v===1){await N('Felix tiene la cama cubierta de folletos del Festival de la Luz. Los está doblando en forma de pájaro.');
      await say('felix','Vendo pájaros de papel en el festival. Cinco cobres cada uno. Primera vez en mi vida que gano plata sin que nadie me la deba.');
      const i=await choose(['Ayudarlo a doblar','«¿Y las cartas sin firma?»','«Te pago diez cobres por uno.»']);
      if(i===0){aff('felix',8);await N('A Cam le salen los pájaros con forma de sapo. Felix los vende igual, como «edición especial».')}
      if(i===1){aff('felix',6);S.f.felixCartas=1;await say('felix','Se acabaron. Desde que pagaron las deudas, nada. Eso me asusta más. El que paga y no pide nada, va a pedir algo grande.')}
      if(i===2){aff('felix',5);await say('felix','No. A ti no te cobro. Toma. El mejor que tengo. Tiene cara de sapo, pero vuela.')}}
    else{await N('Felix está sentado en la cama, serio, con una carta abierta. Sello de lacre rosado.');
      await say('felix','Cam. La carta que pagó mis deudas. La guardé. Mira el sello.');
      await N('Es el mismo sello que tiene el sobre de la princesa. Una rosa.');
      const i=await choose(['«Alguien te usó para vigilarme. Y después te pagó para que pararas.»','«Hay que decírselo a Stephanie.»','«Gracias por enseñármela, Felix.»']);
      if(i===0){aff('felix',6);S.f.felixRosa=1;await say('felix','Sí. Eso pensé. Soy un peón. Por lo menos un peón con las deudas pagadas.')}
      if(i===1){aff('felix',5);aff('stephanie',2);S.f.felixRosa=1;await say('felix','Ya. Mañana. Hoy no tengo valor para ver a una princesa llorar.')}
      if(i===2){aff('felix',9);S.f.felixRosa=1;await say('felix','Para eso están los compañeros de cuarto. Para enseñarse cartas raras y roncar.')}}
  }}
};
async function freeTime3(n){
  S.f.ft3=S.f.ft3||{};
  await bg('corredor','gold');music('academia');
  await N(n===1?'Pasan unos días. Alice duerme en la capilla con un hermano en la puerta. Natalie todavía no le ha dado la carta del rey a nadie.':n===2?'Faltan dos semanas para el Festival de la Luz. Los pasillos huelen a cera nueva.':n===3?'Faltan tres días para la consagración. Alice ya casi no habla en clase.':'La academia respira. Desde el balcón de la Torre Oeste se ve algo nuevo en el horizonte.');
  await N('Tarde libre. ¿Con quién pasa Cam la tarde?');
  const keys=Object.keys(FT3);
  const i=await choose(keys.map(k=>FT3[k].l+((S.f.ft3[k]||0)>=2?' (ya la conoces bien)':'')));
  const k=keys[i];S.f.ft3[k]=(S.f.ft3[k]||0)+1;
  await bg(FT3[k].bg,FT3[k].cls||'');
  const v=S.f.ft3[k];
  if(v<=2)await FT3[k].run(v);
  else{await N(k==='felix'?'Felix y Cam se quedan despiertos hasta tarde, hablando de nada. A veces eso es justo lo que hace falta.':k==='natalie'?'Natalie lee leyes en voz alta. Cam escucha. Ninguno de los dos dice que le gusta la compañía.':`Cam pasa la tarde con ${CH[k].n}. No pasa nada especial. Y por eso mismo, se siente especial.`);aff(k,4)}
  S.f.lastFT3=k;hideText();save();
}
async function a3ft1(){await freeTime3(1)}
async function a3ft2(){await freeTime3(2)}
async function a3ft3(){await freeTime3(3)}
async function a3ft4(){await freeTime3(4)}

// ---------- 3. Duelo con la otra princesa
async function a3c3(){
  await bg('patio','gold');music('natalie');
  await N('Natalie aparece en el Patio de Armas con el paraguas cerrado y la cara de siempre. Detrás, media academia. Los rumores corren más rápido que ella.');
  await say('natalie','Drake. Te reto a un duelo. Delante de todos.');
  await say('cam','¿Por qué?');
  await say('natalie','Porque mi hermana dejó el palacio por ti. Porque la santa no come por ti. Porque la vampira, la de hielo y la espadachina te siguen como si fueras alguien.');
  await say('natalie','Quiero saber si eres alguien. O solo un chico con suerte y un rayo raro.');
  await say('stephanie','¡Nat! ¡No puedes retar a la gente porque te cae mal!');
  await say('natalie','Tú lo hiciste. En este mismo patio. Me lo contaron.');
  await say('stephanie','...Ah. Sí. Bueno. Es de familia, entonces.');
  const i=await choose(['«Acepto. Pero si gano, me dejas de llamar séquito.»','«No quiero pelear contigo.»','«Acepto. Y si gano, me cuentas qué miras desde el observatorio.»']);
  if(i===0){aff('natalie',4);S.f.natApuesta='nombre'}
  if(i===1){aff('natalie',2);await say('natalie','Lo que quieras tú me da igual. Saca la lanza o te mojo con el paraguas.');S.f.natApuesta='nada'}
  if(i===2){aff('natalie',6);S.f.natApuesta='torre';await say('natalie','...¿Cómo sabes que miro algo? ...Trato. Pero no vas a ganar.')}
  await N('Natalie abre el paraguas. No es para la lluvia: la tela se enciende con una llama negra con bordes violeta. Fuego que no da luz.');
  await say('stephanie','(bajito) La Llama Velada... Ella nunca la usa delante de nadie. Mi padre le prohibió usarla. Dice que no es una llama Kingless.');
  await fightUntilWin({foe:'natalie',where:'hall',music:'duelo',intro:'¡Natalie Kingless abre el paraguas en llamas!'},'Cam cae de espaldas. Natalie cierra el paraguas. «¿Ya? Qué decepción.» Cam se levanta. Ella lo vuelve a abrir.');
  await N('El último golpe de Cam le quita el paraguas de las manos. Rueda por el patio. Natalie lo mira irse sin moverse.');
  await N('Su llama negra y el rayo de Cam siguen flotando en el aire, enredados. Por un segundo, los dos tienen el mismo color.');
  await say('natalie','...Tu rayo es como mi llama. Negro. Nadie tiene una llama negra. Ni mi padre, ni Steph. Solo yo. Y ahora tú.');
  if(S.f.natApuesta==='nombre')await say('natalie','Está bien. Cam. Te llamo Cam. No te acostumbres.');
  if(S.f.natApuesta==='torre'){await say('natalie','Una luz violeta, detrás de la muralla este. A las tres y doce de la mañana. Todas las noches.');await say('natalie','Y una vez, una sola vez, vi una torre. Una torre que no está en ningún mapa.');S.f.natEste=1}
  const j=await choose(['Devolverle el paraguas','«Peleas bien. Mejor que yo.»','«¿Por qué tu llama es negra?»']);
  if(j===0){aff('natalie',8);await N('Cam le devuelve el paraguas. Ella lo toma. Sus dedos se tocan medio segundo y ella retira la mano como si quemara. Esta vez no es la llama.')}
  if(j===1){aff('natalie',4);await say('natalie','Mentira. Pero gracias por mentir bien.')}
  if(j===2){aff('natalie',6);S.f.natLlama=1;await say('natalie','No lo sé. Mi madre la tenía. Me la enseñó a escondidas. Me dijo que no se lo contara a nadie. Que algún día iba a entender para qué servía.')}
  aff('natalie',3);hideText();save();
}

// ---------- 3b. El sobre de lacre rosado
async function a3n2(){
  await bg('azotea','night');music('triste');
  await N('Medianoche. Azotea de la Torre Este. Stephanie y Natalie están sentadas en el suelo, una frente a la otra. Entre las dos, el sobre de lacre rosado.');
  await say('stephanie','Te llamé porque te lo prometí, Drake. Y porque si lloro, alguien tiene que sujetar el cuaderno.');
  await say('natalie','Ábrelo de una vez, Steph. Hace cinco años que no tenemos nada de mamá. Si es una lista del mercado, igual la quiero.');
  await N('Stephanie rompe el lacre. Adentro hay una rosa seca, aplastada, y una hoja doblada en cuatro. Letra pequeña, elegante, inclinada hacia la derecha.');
  await N('«Steph: ve a la Academia de Solmira. Busca al hijo de Drake. Síguelo. Cuando sepa quién es, llévalo a la cámara de los sellos. Tu padre no debe saberlo. Te quiero. Mamá.»');
  await say('natalie','Es su letra. Es su letra, Steph.');
  await N('Stephanie no contesta. Da vuelta la hoja. Abajo, con la misma letra, una fecha.');
  await N('La fecha es de hace cuatro meses.');
  music('misterio');shake();
  await say('stephanie','...Cuatro meses. Esto lo escribió hace cuatro meses.');
  await say('stephanie','Yo pensé que me había escapado sola. Que había venido porque quería. Que era MI investigación.');
  await say('stephanie','No era mía. Era de ella. Me mandó a buscarte como quien manda a un perro a buscar un palo.');
  await say('natalie','Mamá está muerta. Yo estuve en el cuarto la última noche. Tosía. Me echaron. A la mañana, ataúd cerrado.');
  await say('natalie','Ataúd cerrado. Por la fiebre, dijeron. Nunca le vi la cara.');
  const i=await choose(['Abrazar a Stephanie','«Alice tampoco vio la cara de su madre. Las enterraron la misma semana.»','«Natalie. ¿Tú lo sabías?»']);
  if(i===0){aff('stephanie',10);await N('Stephanie se deja abrazar. No llora. Tiembla. Natalie mira a otro lado, pero al rato pone su mano encima de la de su hermana.')}
  if(i===1){aff('natalie',6);S.f.dosAtaudes=1;await say('natalie','...La misma semana. Dos ataúdes cerrados. La reina y su confesora.');await say('natalie','No es una coincidencia. Es un plan.')}
  if(i===2){aff('natalie',3);S.f.natSabia=1;await say('natalie','No. Pero lo sospechaba. Por eso miro al este. Mamá me enseñó la llama negra a escondidas. Una vez me dijo: «Si un día desaparezco, mira hacia donde sale el sol».')}
  await say('natalie','Mañana voy al archivo de la Orden. Los certificados de defunción los firma el arzobispo. Quiero ver esa firma.');
  await say('stephanie','No te dejan entrar. Eres de la familia real. Te vigilan.');
  await say('natalie','A mí no. Pero a una santa sí la dejan entrar.');
  S.f.sobre=1;hideText();save();
}

// ---------- 4. El archivo de la Orden
async function a3c4(){
  await bg('archivo','dim');music('misterio');
  await N('El archivo de la Orden de la Luz ocupa tres sótanos debajo de la catedral. Alice tiene llave porque es la Santa elegida. El hermano de guardia la deja pasar con una reverencia.');
  await N('Detrás de ella pasan Cam y Mary, con túnicas de novicio prestadas que les quedan cortas.');
  await say('alice','Esto es lo más feo que he hecho en mi vida. Mentirle a un hermano de la Orden. Me siento... me siento viva. Es horrible.');
  await say('mary','Libro de defunciones, hace cinco años. Yo busco. Tengo práctica buscando cosas que nadie quiso contar.');
  toast('Encuentra los papeles correctos',2600);
  const ok=await quiz([
    {q:'Mary: Tres estantes de libros de defunciones. ¿Por dónde empezamos?',o:['Por el año de la fiebre gris','Por la letra G, de Goddess','Por el libro más nuevo'],a:0,good:'Bien. Año de la fiebre gris. Aquí está.',bad:'No, perdemos tiempo. Mejor por el año de la fiebre gris. Aquí está.'},
    {q:'Alice: Dos certificados. La reina y mi madre. Mira las firmas. ¿Qué tienen de raro?',o:['Son de médicos distintos','Las firmó el arzobispo Caius, la misma noche, a la misma hora','No tienen firma'],a:1,good:'Caius. Los dos. Misma noche, misma hora, misma tinta.',bad:'Míralo mejor. Las dos las firmó Caius. Misma noche, misma hora.'},
    {q:'Mary: Hay un libro de pagos de la Orden encima. Mira esta línea. «Obra del Alba». ¿Qué compraron?',o:['Velas y piedra, durante cinco años','Pan para los pobres','Nada, está vacía'],a:0,good:'Piedra, vidrio violeta, velas. Cinco años de pagos. Alguien construyó algo grande.',bad:'Lee bien: piedra, vidrio violeta, velas. Cinco años de pagos.'}
  ],'mary');
  if(ok===3)gainExp(30,'Investigación perfecta');
  await N('Al final de los pagos de la Obra del Alba hay un dibujo a pluma. Una torre alta y fina, sobre un pozo. Debajo, una frase en latín de la Orden y una traducción en el margen, con la letra de Seraphine Goddess.');
  await N('«Donde la luz de la santa toque la piedra, la puerta abrirá.»');
  await say('alice','Es la letra de mi madre. Mi madre dibujó esto. Y está fechado... está fechado después de su muerte.');
  sfx('bad');await N('Pasos en la escalera. Una luz de vela. Una túnica blanca y dorada.');
  await say('caius','¿Alice? ¿Qué hace la Santa elegida en el sótano a medianoche? ¿Y con dos novicios que no conozco?');
  const i=await choose(['Esconderse detrás del estante','Dar un paso al frente','Mirar a Alice']);
  if(i===1){aff('alice',2);await say('cam','Eminencia, fue idea mía.')}
  await N('Alice se pone delante de los dos. Respira. Y por primera vez en su vida, miente.');
  await say('alice','Eminencia, son dos novicios de la academia. Les pedí que me ayudaran a buscar las oraciones de mi madre. Quiero leerlas en la consagración. Es una sorpresa.');
  await N('Caius la mira mucho rato. Mira los libros. Mira a Cam, que tiene la capucha baja y el pelo negro asomando.');
  await say('caius','Qué hermoso gesto, hija. Tu madre estaría orgullosa.');
  await say('caius','Pero estas horas no son para santas. A dormir. Los tres. Y Alice... la puerta del sótano se cierra con llave desde esta noche.');
  await N('Salen. Arriba, en la nave de la catedral, Alice se apoya en una columna y se tapa la cara con las manos.');
  await say('alice','Mentí. Le mentí al arzobispo en la casa de Dios. Y no pasó nada. Ningún rayo. Nada.');
  const j=await choose(['«Mentiste para protegernos. Eso no es pecado.»','«Gracias, Alice.»','«Lo hiciste muy bien. Demasiado bien.»']);
  if(j===0){aff('alice',7);await say('alice','No lo sé. Pero si es pecado, lo volvería a hacer. Eso es lo que me asusta.')}
  if(j===1){aff('alice',8);await say('alice','No me agradezcas. Me gustó. Eso es peor.')}
  if(j===2){aff('alice',6);await N('Alice se ríe. Una risa corta, rota, sorprendida de sí misma.');await say('alice','La santa mentirosa. Qué título.')}
  await say('mary','Cam. Caius te miró el pelo. Te reconoció. Sabe que estuvimos aquí. Y no dijo nada.');
  await say('mary','El que no dice nada cuando te pilla es porque ya tiene otro plan.');
  S.f.archivoOrden=1;hideText();save();
}

// ---------- 5. El pozo seco, más allá de la muralla este
async function a3c5(){
  await bg('azotea','night');music('misterio');
  await N('Tres y diez de la mañana. Natalie golpea la puerta del cuarto 214 con la punta del paraguas. Una sola vez. Fuerte.');
  await say('natalie','Arriba, Cam. Si quieres ver la luz violeta, es ahora. Ya despertí a la santa. No me preguntes cómo saqué a una santa vigilada. Tengo mis métodos.');
  await say('felix','(dormido) ...Su Alteza número dos. Qué honor. Cierren al salir.');
  await N('Alice los espera en el patio, con una capa gris encima del camisón y la cara de alguien que ya decidió algo.');
  await say('alice','El hermano de la puerta duerme. Le di una infusión de valeriana. ...Otra cosa que nunca había hecho.');
  await say('natalie','Mírala. Una semana con nosotros y ya droga a la Orden. Me cae mejor cada día.');
  const i=await choose(['«¿Llamamos a los demás?»','«Solo nosotros tres. Menos ruido.»','«Alice, ¿estás segura?»']);
  if(i===0){S.f.poTodos=1;await say('natalie','Ya les avisé. La de hielo y la vampira nos alcanzan en la muralla. Mi hermana no, que habla dormida y despierta a todo el piso.')}
  if(i===1){aff('natalie',3);await say('natalie','Por fin dices algo sensato. Lo anoto en el cuaderno de mi hermana.')}
  if(i===2){aff('alice',5);await say('alice','No. Pero mi madre dibujó esa torre. Si no voy, me paso la vida preguntándome qué había detrás.')}
  await bg('pozo','night');music('torre');
  await N('Detrás de la muralla este hay un campo de pasto alto que nadie siega. En el centro, un pozo de piedra seco y antiguo, cubierto de hiedra.');
  await N('A las tres y doce en punto, del pozo sube una luz violeta. Y encima del campo, medio transparente, aparece una torre. Altísima. Fina como una aguja de cristal.');
  await say('alice','La Torre del Alba. Es la del dibujo.');
  await say('natalie','No sale en ningún mapa. Revisé ochenta y cuatro. Mi padre tiene una sala entera de mapas. Ni uno.');
  await N('Cam da un paso hacia el pozo y la lanza le vibra en la mano, como un perro que reconoce un olor.');
  toast('Cruza el campo del pozo hasta la puerta de la torre. ◀ ▶ para moverte, ⤒ para saltar. Pisa a las sombras',4800);
  heal();S.pot=Math.max(S.pot,3);save();
  await platformer({
    fight:async k=>{bgEl.style.backgroundImage='url(assets/pozo.jpg)';bgEl.className='night';const ok=await battle({foe:k,where:'forest',allies:['alice','natalie'],music:A3MUS.a,after:'torre'});if(!ok){heal();await N('Cam despierta con la cara en el pasto. Alice le tiene la mano en la frente. No brilla. Pero está tibia.');hideText()}return ok},
    pick:pozoEco,
    v:pozoPiedra
  },PLAT_POZO);
  await bg('pozo','night');music('torre');
  await N('La puerta de la torre está al borde del pozo. Es de piedra lisa, sin cerradura, sin bisagras. En el centro hay grabado un sol con una mano abierta.');
  await say('alice','«Donde la luz de la santa toque la piedra, la puerta abrirá.»');
  await N('Alice pone la mano en el sol. Cierra los ojos. Empuja la luz desde adentro, como le enseñaron desde los cinco años.');
  await N('Un resplandor débil. Un parpadeo. Nada más.');
  await N('Lo intenta otra vez. Y otra. A la cuarta, le sangra la nariz.');
  shake();sfx('bad');
  await N('Desde arriba, desde alguna ventana de la torre, una voz de mujer. Suave. Cansada. Cercana como si estuviera al lado.');
  await say('x1','Todavía no, niña. Esa luz no es la tuya. Vuelve cuando la encuentres.');
  await N('La torre se apaga. El pozo se apaga. Son las tres y trece y en el campo no hay nada más que pasto y hiedra.');
  await say('alice','...Esa voz.');
  const j=await choose(['Sostener a Alice antes de que caiga','«Alice, ¿conoces esa voz?»','Mirar a Natalie']);
  if(j===0){aff('alice',8);await N('Alice no se cae. Pero se apoya entera en Cam, como si las piernas ya no fueran suyas.')}
  if(j===1){aff('alice',4);await say('alice','No. No sé. Sí. No lo sé, Cam. No me preguntes eso ahora.')}
  if(j===2){aff('natalie',4);await N('Natalie tiene el paraguas apretado contra el pecho. Por primera vez desde que llegó, parece una chica de veinte años y no una princesa.');await say('natalie','Yo también la conozco. O la conocía. Vámonos.')}
  S.f.torreVista=1;gainExp(40,'El campo del pozo');hideText();save();
}
async function pozoEco(n){
  const C=[
    async()=>{await N('Eco: una cinta de seda rosada atada a una rama, deshecha por el tiempo. Tiene bordada una rosa.');
      await say('natalie','Es de mamá. Mamá ataba cintas en los árboles cuando paseábamos. Decía que así el bosque sabía que habíamos pasado.');aff('natalie',4)},
    async()=>{await N('Eco: un rosario de cuentas doradas con un sol en la punta, enredado en la hiedra. Las cuentas están limpias. Alguien lo usa.');
      await say('alice','Mi madre tenía uno igual. La enterraron con él. Eso me dijeron.');await N('Alice lo guarda en el bolsillo sin decir nada más.');aff('alice',4)},
    async()=>{await N('Eco: una placa de bronce caída entre el pasto. «Obra del Alba. Que alguien cargue con la noche.»');
      await say('natalie','«Que alguien cargue con la noche.» Steph me dijo que eso escribió papá en el acta de tu padre. Pero no es de papá. Es de mamá. Lo decía cuando apagaba las velas. Como una oración.');S.f.cargueNoche=1}
  ];sfx('seal');await C[Math.max(0,Math.min(C.length-1,n-1))]()}
async function pozoPiedra(){
  await N('Una piedra blanca en el pasto, cubierta de nombres tallados. Son muchos. Trescientos doce, si alguien los contara.');
  await N('Debajo, uno más. Recién tallado, la piedra todavía blanca: «C. D.».');
  await say('natalie','...Esto es una lista de muertos, Cam. Y tú estás al final.');
  S.f.piedraCD=1;aff('natalie',3);
}

// ---------- 5b. Alice se rompe
async function a3n3(){
  await bg('capilla','night');music('triste');
  await N('La capilla. Las trescientas catorce velas siguen encendidas. Todas inclinadas hacia el este.');
  await N('Alice está sentada en el suelo, de espaldas al altar, con el rosario de oro en las manos. No reza.');
  await say('alice','Era su voz, Cam. «Todavía no, niña.» Así me decía cuando quería salir antes de terminar las oraciones. «Todavía no, niña».');
  await say('alice','Me pasé cinco años rezándole a mi madre muerta. Pidiéndole que me devolviera la luz. Y ella estaba viva. A media hora de aquí. Viéndome apagarme.');
  await N('Le tiemblan las manos. Una vela, la más cercana, se apaga sola.');
  await say('alice','Todo lo que soy me lo enseñó ella. A rezar, a curar, a perdonar. Si ella mintió en lo grande, ¿en qué más mintió? ¿Quién soy yo, si todo eso es mentira?');
  const i=await choose(['Sentarse a su lado y abrazarla','«Eres la que me curó la mano en el Pabellón. Eso no lo inventó nadie.»','«No lo sé, Alice. Pero lo vamos a averiguar juntos.»']);
  if(i===0){aff('alice',10);await N('Alice se deja abrazar. Al principio, rígida, como una estatua de la Orden. Después, de golpe, se rompe. Llora como alguien que nunca tuvo permiso para llorar.');await N('Cam no dice nada. La sostiene hasta que se le acaban las lágrimas. Tarda mucho.')}
  if(i===1){aff('alice',8);S.f.aPabellon=1;await say('alice','...Te curé mal. Te quedó la cicatriz.');await say('cam','La cicatriz es mía. La cura fue tuya.');await N('Alice se ríe en medio del llanto. Un sonido feo y hermoso.')}
  if(i===2){aff('alice',9);await say('alice','Juntos. ...Nadie me dijo nunca «juntos». Me decían «tú». «Tú serás la Santa». «Tú cargarás con la luz». Siempre tú, sola.')}
  await N('Cuando Alice se calma, la vela que se apagó vuelve a encenderse. Nadie la tocó. Su llama no se inclina al este. Se inclina hacia Alice.');
  await say('alice','¿Viste eso?');
  await say('cam','Lo vi.');
  await say('alice','...Esa sí fue mía. Creo. No le recé a nadie. Solo... dejé de tener miedo un segundo.');
  S.f.velaAlice=1;aff('alice',3);hideText();save();
}

// ---------- 6. El plan de Natalie
async function a3c6(){
  await bg('barrio');music('ciudad');
  await N('Domingo. Botica Baltimore. Natalie llega con un rollo de papeles bajo el brazo y el paraguas abierto aunque no llueve.');
  await say('vanessa','Alteza dos. Te traje té. Sin veneno. Esta vez.');
  await say('natalie','Qué detalle. Siéntense todos. Tengo un plan, y tiene cuatro partes, y la cuarta es ilegal.');
  await N('Despliega el mapa de la catedral. Encima pone una lista con nombres, todos con número de brazal.');
  await say('natalie','En el Festival de la Luz, el arzobispo va a consagrar a Alice delante de veinte mil personas. Mi padre va a estar en el balcón. El Consejo entero. Los de la Hermandad Pura.');
  await say('natalie','Y en la plaza, detrás de las vallas, los semihumanos. Siempre detrás de las vallas. Este año no.');
  await say('vanessa','Quiere que el barrio entre a la catedral. Con los brazales puestos. Todos a la vez. Mi padre ya dijo que sí. Mi padre. Que no dice nada.');
  const i=await choose(['«Es peligroso para ellos.»','«Me apunto.»','«¿Y qué tiene que ver con Alice?»']);
  if(i===0){aff('vanessa',5);await say('vanessa','Todo es peligroso para nosotros, Drake. Quedarse afuera también. Al menos así es peligroso adentro, donde nos ven.')}
  if(i===1){aff('natalie',6);aff('vanessa',4);await say('natalie','No te pregunté. Pero bien.')}
  if(i===2){aff('natalie',4);S.f.natPlanAlice=1;await say('natalie','Todo. Caius necesita una santa que brille delante del pueblo. Si la santa no brilla, la Orden queda como lo que es: un teatro. Y si el teatro cae, alguien va a tener que mirar quién compraba la piedra para la Obra del Alba.')}
  await say('natalie','Parte cuatro, la ilegal: mientras todos miran el altar, alguien baja a la cripta de la catedral. Las dos tumbas. La de mi madre y la de la madre de Alice. Quiero saber si hay alguien adentro.');
  await N('Silencio. El padre de Vanessa deja de moler hierbas.');
  await say('mary','Yo bajo. Sé moverme en lugares fríos sin que nadie me oiga. Es lo único bueno que me dejaron diez años congelada.');
  if(S.f.rtMary)aff('mary',3);
  await N('Natalie enrolla el mapa. Por un segundo, mira a Cam. Después a Vanessa. Después a Mary.');
  await say('natalie','...Está bien. Lo admito. No te rodean las mujeres porque seas un mujeriego. Te rodean porque cuando hay que hacer algo difícil, estás ahí. Es más molesto. Pero es distinto.');
  const j=await choose(['«Gracias, Natalie.»','«¿Eso es una tregua?»','«Tú también estás aquí.»']);
  if(j===0){aff('natalie',5);await say('natalie','No me agradezcas. Me cuesta mucho decir cosas amables. Se me gasta la cara.')}
  if(j===1){aff('natalie',7);S.f.natTregua=1;await say('natalie','Una tregua. Con fecha de vencimiento. La pongo yo.')}
  if(j===2){aff('natalie',8);S.f.natTregua=1;await N('Natalie abre la boca. La cierra. Se pone de pie y se va a mirar por la ventana. Desde atrás, se le ven las orejas rojas.')}
  S.f.natTregua=S.f.natTregua||1;hideText();save();
}

// ---------- 7. El Festival de la Luz
async function a3c7(){
  await bg('catedral','gold');music('catedral');
  await black(['El Festival de la Luz.','Veinte mil personas en la plaza. Doscientas en la nave. Una santa en el altar.']);
  await N('La catedral está llena hasta las columnas. En el balcón real, el rey. A su lado, un sillón vacío con una rosa encima: el sillón de la reina muerta, que nadie quita desde hace cinco años.');
  await N('Alice camina por el pasillo central vestida de blanco y oro. No mira a nadie. Le tiemblan los dedos dentro de los guantes.');
  await say('caius','Pueblo de Solmira. Hoy la luz elige de nuevo. Hoy consagramos a Alice Goddess, hija de la Santa Seraphine, como Santa Viva de la Orden.');
  sfx('tap');
  await N('Las puertas de la catedral se abren de par en par. Entran trescientas personas con brazales de hierro, en silencio, en fila. Se quedan de pie en el pasillo lateral. Los guardias no saben qué hacer.');
  await say('natalie','(desde la segunda fila) Parte uno.');
  await N('Murmullos. Caius sonríe. La sonrisa le llega a la boca y no pasa de ahí.');
  await say('caius','Bienvenidos, hijos. La luz es para todos. Alice, hija: muéstrales.');
  await N('Alice levanta las manos hacia el rosetón. Toda la catedral contiene el aliento.');
  await N('No pasa nada.');
  await N('Alice cierra los ojos. Aprieta. Le sale un hilo de luz, débil, gris, que se apaga a medio camino. Alguien en la nave se ríe. Otro chista.');
  const i=await choose(['Ponerse de pie','Gritar su nombre','Quedarse quieto y mirarla a los ojos']);
  if(i===0){aff('alice',4)}
  if(i===1){aff('alice',6);await say('cam','¡Alice! ¡Tú no le debes nada a nadie!')}
  if(i===2){aff('alice',8);await N('Alice abre los ojos. Lo busca entre doscientas caras. Lo encuentra.')}
  await N('Y entonces se rompe el rosetón.');
  shake();sfx('big');flash();
  await N('Los vidrios de colores no caen. Flotan. Se juntan en el aire, uno con otro, cortándose, hasta formar un caballero de vitral de tres metros, con una espada de luz robada.');
  await say('caius','¡Un demonio! ¡Los semihumanos trajeron un demonio al templo! ¡Guardias!');
  await say('vanessa','¡Mentira! ¡Lo trajiste tú, viejo!');
  await N('El caballero de vitral no mira al pueblo. No mira a los guardias. Avanza directo hacia Cam.');
  await say('natalie','Parte dos no era esto. Cam. Saca la lanza.');
  heal();
  await fightUntilWin({foe:'vitral',where:'hall',allies:['alice','natalie'],music:A3MUS.j,intro:'¡El Caballero de Vitral baja del rosetón!',
    onHalf:async b=>{shake();await say('alice','Su espada... su espada es mi luz. La que perdí. Me la está devolviendo a golpes.');await say('natalie','Pues quítasela. Es tuya.')}},
    'Cam cae entre los vidrios. Alice se arrodilla a su lado. «No. No, no. Levántate. No me dejes sola en este altar.»');
  await N('El caballero se rompe en mil pedazos de colores. Uno, el último, el del centro, es un vitral pequeño con la cara de una mujer rubia con un rosario dorado.');
  await N('Cae en las manos de Alice. Es tibio.');
  await say('alice','Es la Santa Seraphine. Es mi madre. Estaba en el rosetón. Siempre estuvo en el rosetón, mirándome.');
  await N('Cuando Cam levanta la vista, el balcón del arzobispo está vacío. Caius se fue. En la cripta, debajo, se oye un golpe de piedra.');
  await bg('cripta','dark');music('misterio');
  await N('Mary sube de la cripta con escarcha en el pelo y la cara muy seria.');
  await say('mary','Las dos tumbas. Las abrí. Las dos están llenas de piedras. Piedras envueltas en sábanas, para que pesaran como un cuerpo.');
  await say('natalie','...Lo sabía. Lo sabía y no quería saberlo.');
  await N('Natalie no llora. Abre el paraguas adentro de la cripta, aunque no llueve, y se queda debajo, sola, un largo rato.');
  S.f.festival=1;S.f.tumbasVacias=1;gainExp(60,'Festival de la Luz');hideText();save();
}

// ---------- 8. Enfermería: la víspera
async function a3c8(){
  await bg('enfermeria','dim');music('triste');
  await N('Alice duerme dos días seguidos. La enfermera de la academia dice que no es una enfermedad. Dice que es como si se le hubiera acabado la luz y el cuerpo estuviera esperando una nueva.');
  await N('Al tercer día abre los ojos. Lo primero que ve es a Cam, dormido en una silla, con la cabeza apoyada en el borde de la cama.');
  await say('alice','...Cam. Cam. Tienes la marca de la sábana en la cara.');
  const i=await choose(['«¿Cómo te sientes?»','«Me quedé. No quería que despertaras sola.»','«Mary, Natalie y Vanessa también vinieron. Por turnos.»']);
  if(i===0){aff('alice',4);await say('alice','Vacía. Pero no la clase de vacío que duele. La clase de vacío que tiene espacio.')}
  if(i===1){aff('alice',9);await N('Alice le pone la mano en la mejilla. Justo donde está la marca de la sábana. No dice nada. No hace falta.')}
  if(i===2){aff('alice',6);await say('alice','Por turnos. Como para un enfermo grave. ...Gracias. A todos.')}
  await say('alice','Tuve un sueño. Mi madre me hablaba desde la torre. Me decía: «La puerta abre la noche del eclipse. Si vienes, ven con quien te quiera de verdad. No con quien te obedezca».');
  await say('alice','El eclipse es en tres noches, Cam. Voy a ir. Contigo o sin ti. Pero prefiero contigo.');
  await say('natalie','(desde la puerta) Y conmigo. Las dos tumbas están vacías. Una de las dos madres es mía.');
  await N('Esa tarde, en la habitación catorce, hay más gente de la que cabe. Todos quieren ir. La torre es estrecha. Cam tiene que elegir quién sube con él y con Alice.');
  toast('Elige a dos compañeros para la torre',3200);
  const pool=['mary','vanessa','melanie','stephanie','natalie'];const team=[];
  for(let r=0;r<2;r++){
    const opts=pool.filter(k=>!team.includes(k));
    const k=opts[await choose(opts.map(k=>CH[k].n+(k==='natalie'?' · llama negra':k==='mary'?' · hielo':k==='vanessa'?' · sangre':k==='melanie'?' · espada':' · luz real')))];
    team.push(k);aff(k,3);
  }
  S.f.a3team=team;
  const fuera=pool.filter(k=>!team.includes(k));
  await N(`Suben ${CH[team[0]].n} y ${CH[team[1]].n}. ${fuera.map(k=>CH[k].n).join(', ')} cuidan el pozo desde afuera.`);
  if(fuera.includes('natalie'))await say('natalie','Me quedo abajo. Pero si no bajan antes del amanecer, subo sola. Con o sin permiso.');
  if(fuera.includes('stephanie'))await say('stephanie','Me quedo abajo. Pero si mamá está ahí arriba, dile... no. No le digas nada. Tráela. Nada más. Tráela.');
  hideText();save();
}

// ---------- 8b. La noche antes del eclipse
async function a3n4(){
  await bg('dormitorio','night');music('cuarto');
  await N('La noche antes del eclipse. Nadie en la academia duerme bien. Cam tampoco. Sale a caminar.');
  const ops=[['mary','Mary · el balcón de la biblioteca'],['vanessa','Vanessa · la azotea'],['melanie','Melanie · el Patio de Armas'],['stephanie','Stephanie · el jardín del ala sur'],['natalie','Natalie · el observatorio']];
  const k=ops[await choose(ops.map(o=>o[1]))][0];S.f.vispera=k;
  if(k==='mary'){await bg('biblioteca','night');music('hielo');
    await say('mary','Sabía que vendrías aquí. Tengo buena memoria ahora, ¿te acuerdas?');
    await say('mary','Si mañana algo tira de ti, Cam, tira de ti entero. Me lo dijo Vale. Las anclas se sienten. Yo voy a sentirlo.');
    await say('mary','Así que no te sueltes. Esta vez yo no me quedo quieta. Esta vez, si te vas, voy detrás.');
    aff('mary',8);await N('Mary le ata la cinta azul en la muñeca. La que guardó diez años.')}
  if(k==='vanessa'){await bg('azotea','night');music('romance');
    await say('vanessa','Drake. Huelo tu miedo desde la escalera. Siéntate.');
    await say('vanessa','Mañana mi barrio va a saber si lo que hicimos en la catedral sirvió de algo. Y tú vas a subir a una torre donde alguien te quiere tirar a un agujero en el cielo.');
    await say('vanessa','Vuelve. No te lo pido. Te lo cobro. Me debes un autógrafo en el brazal.');
    aff('vanessa',8)}
  if(k==='melanie'){await bg('patio','night');music('duelo');
    await N('Melanie le hace muescas a su espada nueva. Tiene tres. Una por la Hermandad, una por la fuente, una por el vitral.');
    await say('melanie','Mañana le hago la cuarta. Y tú vas a estar vivo para verla. Es una orden. No de mi padre. Mía.');
    aff('melanie',8)}
  if(k==='stephanie'){await bg('patio','night');music('princesa');
    await say('stephanie','Si mi madre está viva, Drake... si está viva y me mandó a buscarte para tirarte a la Grieta... yo...');
    await say('stephanie','Yo no sé qué haría. Por primera vez en mi vida no tengo ni una pregunta. Solo tengo miedo.');
    await N('La princesa le toma la mano. No dice nada más. Se quedan así hasta que la luna se pone.');
    aff('stephanie',8)}
  if(k==='natalie'){await bg('azotea','night');music('natalie');
    await say('natalie','Tú. Claro. De todas las puertas, la mía.');
    await say('natalie','Te voy a decir algo que no le he dicho a Steph. La llama negra no es un regalo de mamá. Es una marca. Mamá la tenía porque le tocaba cargar con la noche. Y me la pasó a mí.');
    await say('natalie','Me toca a mí, Cam. La ley de la casa. Una vida Kingless por generación. Mamá huyó para que no me tocara. Por eso hizo todo esto.');
    const i=await choose(['«No te va a tocar a ti.»','«¿Por qué me lo cuentas a mí?»','Sentarse a su lado sin decir nada']);
    if(i===0){aff('natalie',8);await say('natalie','No digas cosas que no puedes cumplir. ...Pero dilo otra vez. Me gustó cómo sonó.')}
    if(i===1){aff('natalie',6);await say('natalie','Porque tú también eres algo que alguien quiere echarle a la noche. Somos del mismo club. Un club horrible.')}
    if(i===2){aff('natalie',9);await N('Natalie apoya la cabeza en el hombro de Cam. Un segundo. Dos. Después se levanta de golpe, como si nada.');await say('natalie','Eso no pasó.')}
    S.f.natLey=1}
  hideText();save();
}

// ---------- 9. La torre se abre
async function a3c9(){
  await bg('pozo','night');music('torre');
  await black(['La noche del eclipse.','La luna se pone negra a las tres y doce.']);
  const t=a3team();
  await N(`Al borde del pozo: Cam, Alice, ${CH[t[1]].n} y ${CH[t[2]].n}. Detrás, en el pasto, los demás forman un círculo con antorchas.`);
  await N('La luna se oscurece. La torre aparece, esta vez entera, sólida, real. La puerta del sol con la mano abierta los espera.');
  await say('alice','Esta vez no le voy a rezar a nadie.');
  await N('Alice pone la mano en la piedra. No empuja la luz. La deja salir, como la vela de la capilla. Un brillo dorado, cálido, pequeño. Suficiente.');
  sfx('seal');flash();
  await N('La puerta se abre hacia adentro sin hacer ruido.');
  await bg('torre','night');
  await N('Adentro, el tiempo está quieto. Decenas de relojes marcan las tres y doce. Las llamas de las velas no se mueven. El polvo flota en el aire sin caer.');
  await say('alice','Es la Noche de Ceniza. Guardaron esa noche aquí adentro, como en un frasco.');
  toast('Sube por la torre hasta la escalera de arriba. Cuidado con los pinchos del suelo',4200);
  heal();S.pot=Math.max(S.pot,4);save();
  await platformer({
    fight:async k=>{bgEl.style.backgroundImage='url(assets/torre.jpg)';bgEl.className='dim';const ok=await battle({foe:k,where:'hall',allies:a3team(),music:A3MUS.a,after:'torre'});if(!ok){heal();await N('Cam abre los ojos en el suelo de mármol. Los relojes siguen marcando las tres y doce. Alice le aprieta la mano.');hideText()}return ok},
    pick:torreReloj,
    v:torreEspejo
  },PLAT_TORRE);
  gainExp(50,'La Torre del Alba');hideText();save();
}
async function torreReloj(n){
  const C=[
    async()=>{await N('Reloj: un reloj de pie con la esfera rota. Cuando Cam lo toca, la aguja avanza un minuto. Y por un segundo, se oye la Noche de Ceniza: gritos, campanas, un trueno negro.');
      await N('Y una voz de hombre, grave, cansada: «No sueltes, hijo».');aff('alice',2)},
    async()=>{await N('Reloj: un reloj de bolsillo colgado de un clavo. Tiene grabado: «A Rosalind, de su confesora. Para que sepas cuánto falta».');
      await say('alice','Rosalind es la reina. Y su confesora... era mi madre.');S.f.relojReina=1},
    async()=>{await N('Reloj: un reloj de pared con un papel metido detrás. Una lista con letra elegante, inclinada a la derecha: «Lanza: el hijo de Drake. Llave: la luz de la Santa. Lente: la torre. Fecha: el eclipse».');
      await N('Al lado de «Llave», alguien tachó con otra tinta, con otra letra redonda: «No. Ella no».');S.f.listaReina=1}
  ];sfx('seal');await C[Math.max(0,Math.min(C.length-1,n-1))]()}
async function torreEspejo(){
  await N('Un espejo alto en medio del piso. Cam se mira. El reflejo tiene diez años, la cara negra de hollín y una lanza de juguete en la mano.');
  await N('El niño del espejo levanta la vista y le habla sin voz. Cam le lee los labios: «Esta vez no estás solo».');
  S.f.espejo=1;aff('alice',2);
}

// ---------- 10. Las caras debajo de las capuchas
async function a3c10(){
  await bg('torre','dark');music('misterio');
  await N('Arriba del todo, la torre termina en una sala redonda sin techo. El cielo está abierto. Y en el cielo, justo encima, la Grieta: una herida negra con bordes violetas, latiendo.');
  await N('Delante de la Grieta hay dos figuras con capucha. Una con guantes negros. Otra con un rosario de oro colgando de la manga.');
  await say('x2','Puntual. Como su padre. Aldric siempre llegaba a la hora exacta, incluso a su propia ejecución.');
  await say('x1','Alice. Te dije que vinieras con quien te quisiera. No con un ejército.');
  await say('alice','Quítate la capucha.');
  await N('La figura del rosario duda. Y se la quita.');
  music('triste');
  await splash('seraphine','La Santa Seraphine · madre de Alice');
  await N('Pelo rubio con mechones grises. Ojos verdes. Los mismos de Alice. La cara de los vitrales, pero cansada, con cinco años más de los que deberían caberle.');
  await say('seraphine','Hola, mi niña.');
  await N('Alice no se mueve. No llora. Solo la mira, como se mira una herida que uno ya sabía que tenía.');
  await say('x2','Bueno. Ya que estamos.');
  await N('La otra capucha cae sola. Pelo rosa oscuro, casi vino, con un mechón plateado. Ojos dorados. Una sonrisa que no llega a ninguna parte.');
  await splash('reina','La Reina Rosalind Kingless · muerta hace cinco años');
  if(a3team().includes('stephanie'))await say('stephanie','...Mamá.');
  else if(a3team().includes('natalie'))await say('natalie','...Mamá.');
  else await N('Detrás, abajo, en el pasto, alguien grita. Dos voces que suenan igual. Las princesas. Vienen subiendo la escalera.');
  await say('reina','Hola, Cam Drake. Te vi crecer de lejos. Desde que tenías diez años y cerraste mi Grieta con un rayo que no sabías tener.');
  await say('reina','Te voy a contar la verdad, porque te la debo. Hay una ley en mi casa. Más vieja que el reino. Cada generación, una vida Kingless se entrega a la Grieta para que se quede cerrada.');
  await say('reina','Hace diez años me tocaba a mí. Mi marido no quiso perderme. Prefirió hacer un sello con dos niños y culpar a un héroe. «Que alguien cargue con la noche.» Le enseñé esa frase y la usó contra tu padre.');
  await say('reina','Cuando el sello empezó a fallar, la ley eligió a la siguiente. A mi hija menor. A Natalie.');
  await say('reina','Así que me morí. Me fui. Construí esta torre. Una lente para apuntar. Y busqué una lanza que pudiera entrar en la Grieta y quedarse ahí para siempre, cerrándola desde adentro. Sin que ninguna Kingless tuviera que morir nunca más.');
  await say('reina','La lanza eres tú, Cam. Lo siento. De verdad lo siento.');
  const i=await choose(['«¿Y mi padre? ¿Él sabía?»','«Me usaste. Usaste a tu hija para traerme.»','«¿Y la llave? ¿Qué le pasa a Alice?»']);
  if(i===0){S.f.preguntaPadre=1;await say('reina','Tu padre lo supo todo. Fue él quien se ofreció. Pidió una sola cosa: que nunca te buscaran. Yo rompí esa promesa. Él me odiaría. Tenía razón en odiarme.')}
  if(i===1){aff('stephanie',3);await say('reina','Sí. A Stephanie le mandé una carta y la dejé creer que era su aventura. Es lo peor que he hecho. Y he hecho cosas muy malas.')}
  if(i===2){aff('alice',5);await say('reina','La luz de una Santa es lo único que puede apuntar la lente. La enciende una sola vez. Después... se apaga. Para siempre.');await say('alice','Me apago yo. Con la lanza.')}
  await say('seraphine','No.');
  await N('Seraphine se pone delante de Alice. Abre los brazos. El rosario le tiembla en la mano.');
  await say('seraphine','Rosalind, cinco años te ayudé. Cinco años mentí, morí, te construí la torre, le enseñé al arzobispo a firmar dos muertes. Por ti. Por Natalie. Porque te quiero como a una hermana.');
  await say('seraphine','Pero no por esto. Tú salvas a tu hija con la mía. No.');
  await say('reina','Sera. Ya no hay otra forma. El eclipse dura doce minutos.');
  await say('seraphine','Entonces que pasen los doce minutos sin lanza.');
  shake();sfx('big');
  await N('La reina sonríe. Por primera vez, la sonrisa le llega a los ojos. Y es lo más triste que Cam ha visto en su vida.');
  await say('reina','Entonces lo hace él.');
  await N('Levanta una mano hacia la Grieta. De la herida del cielo baja algo. Alas de ceniza. Cara de mármol. Una aureola rota. Un ángel hecho de todas las oraciones que la Orden mandó a la torre durante cinco años.');
  await say('seraphine','¡Rosalind, eso no es un ángel! ¡Es la Grieta con la cara que le dimos!');
  S.f.revelacion=1;hideText();save();
}

// ---------- 11. El Ángel de Ceniza
async function a3c11(){
  await bg('torre','dark');heal();
  if(!S.f.angelVisto){await splash('angel','Demonio de la Grieta · nacido de cinco años de oraciones');S.f.angelVisto=1}
  await fightUntilWin({foe:'angel',where:'hall',allies:a3team(),music:A3MUS.j,keepMusic:false,intro:'¡El Ángel de Ceniza abre las alas sobre la torre!',onHalf:angelHalf},
    'Cam cae de rodillas. Las alas de ceniza lo cubren. Desde muy lejos, la voz de Alice: «No. Esta vez la que no suelta soy yo».');
  await N('El Ángel de Ceniza se rompe como un vitral. Las plumas de ceniza suben al cielo y la Grieta las traga, una por una.');
  gainExp(120,'El Ángel de Ceniza');
}
async function angelHalf(b){
  shake();sfx('big');
  if(S.f.aAwake){await N('El ángel vuelve a extender las alas sobre Alice. Ella no retrocede. Su luz dorada lo empuja hacia atrás.');if(!b.team.includes('alice')){b.team.unshift('alice');if(b.team.length>3)b.team.pop()}ordPanel(b);return}
  music('triste');
  await N('El ángel deja a Cam. Se gira hacia Alice. Le habla con la voz de los himnos de la Orden, todos a la vez.');
  await say('angel','Santa. Dame tu luz. Me la debes. Me rezaste cinco años.');
  await N('Alice se queda quieta. Detrás de ella, Seraphine cae de rodillas: el ángel le está sacando la luz a ella primero, como quien vacía un frasco.');
  await say('seraphine','Alice... la luz no es tuya... te la prestan... devuélvela...');
  await say('alice','No.');
  music('alba');flash();
  await N('Alice levanta la cabeza. Le brillan los ojos. Ya no es la luz de antes, blanca y quieta. Es dorada, viva, como el amanecer cuando pega en una ventana sucia.');
  await say('alice','La luz no es de nadie, mamá. No me la prestaron. La hice yo. Cada vez que curé a alguien que nadie quería curar. Cada vez que mentí para proteger a alguien. Cada vez que alguien me dijo «juntos».');
  await say('alice','Y no se la voy a dar a nadie. Ni a la Grieta, ni a la Orden, ni a ti.');
  await N('La luz le sale de las manos y se pega a la Lanza del Eclipse. El rayo negro de Cam se vuelve negro con bordes de oro.');
  S.f.aAwake=1;sfx('seal');
  toast('Alice despierta la Luz del Alba: sus curas y ataques son mucho más fuertes',4200);
  if(!b.team.includes('alice')){b.team.unshift('alice');if(b.team.length>3)b.team.pop()}
  ordPanel(b);music(A3MUS.j);
}

// ---------- 12. Lo que queda cuando sale el sol
async function a3c12(){
  await bg('torre','gold');music('triste');
  await N('El eclipse termina. La luna deja pasar la luz otra vez. Los relojes de la torre, todos a la vez, avanzan un minuto: las tres y trece.');
  await N('La reina está de pie al borde de la sala, de espaldas a la Grieta. El viento le mueve el pelo. Ya no tiene guantes. Las manos le arden con llama negra.');
  await say('reina','Bien hecho. De verdad. Me ganaste, Cam Drake. Y tú, Alice. Y tú, Sera.');
  await say('reina','Pero la ley sigue ahí. Si no es la lanza, va a ser Natalie. En cinco años. En diez. La Grieta tiene paciencia.');
  const i=await choose(['«Entonces encontramos otra forma. Juntos.»','«No te vayas. Tus hijas están subiendo la escalera.»','Tenderle la mano']);
  if(i===0){S.f.reinaJuntos=1;await say('reina','Juntos. Qué palabra tan peligrosa. Tu padre la usaba mucho.')}
  if(i===1){S.f.reinaHijas=1;await say('reina','Lo sé. Por eso me voy. No soy capaz de mirarlas a la cara. Todavía no.')}
  if(i===2){S.f.reinaMano=1;await N('La reina mira la mano de Cam un largo rato. Casi la toma. Casi.')}
  await say('reina','Voy a buscar otra forma. Desde adentro. Si hay una puerta, la voy a encontrar. Diles a mis hijas que las quiero. Que cada cosa mala que hice, la hice por eso. No es una excusa. Es solo la verdad.');
  await N('Y da un paso atrás. Hacia el cielo. La Grieta la recibe como el agua recibe una piedra, sin ruido.');
  shake();
  await N('En la escalera, dos gritos iguales. Stephanie y Natalie llegan arriba justo a tiempo para ver el último mechón plateado desaparecer en la herida negra.');
  await say('stephanie','¡MAMÁ!');
  await N('Natalie no grita. Abre el paraguas. La llama negra le cubre las dos manos. Y se queda mirando el cielo, quieta, como una estatua.');
  music('alba');
  await N('Seraphine está en el suelo. Respira poco. El ángel le quitó casi toda la luz.');
  await say('seraphine','Alice. No. Déjame. Me lo merezco. Te dejé creer que estaba muerta cinco años.');
  await say('alice','Cállate, mamá.');
  await N('Alice le pone las dos manos en el pecho. La luz dorada entra despacio. Sin oraciones. Sin permiso de nadie.');
  await N('Es la primera vez que Alice cura a alguien de verdad. Lo sabe porque le duele. Le duele en el mismo sitio que a su madre.');
  await say('seraphine','...¿Cómo haces eso? Yo nunca pude.');
  await say('alice','Porque tú le rezabas a la luz. Yo le hablo a la gente.');
  await N('Seraphine se echa a llorar. Alice no. Alice la abraza, y por fin parece la mayor de las dos.');
  aff('alice',10);
  await bg('pozo','gold');
  await N('Bajan de la torre con el sol. Cuando el último pisa el pasto, la torre no desaparece. Se queda. Real, de piedra violeta, brillando con el amanecer.');
  await say('natalie','Mañana va a salir en todos los mapas. Me voy a encargar yo.');
  S.f.torreReal=1;hideText();save();
}

// ---------- 12b. Alice: la capilla
async function a3n5(){
  await bg('capilla','night');music('catedral');
  await N('Dos noches después. La Orden suspendió la consagración. El arzobispo Caius no aparece. En la catedral dicen que Alice está enferma. En la academia saben que está en la capilla.');
  await N('Las trescientas catorce velas ya no se inclinan al este. Se inclinan hacia el centro. Hacia Alice.');
  await say('alice','Mi madre se fue a vivir al convento del norte. Dice que necesita aprender a ser una persona antes de volver a ser mi madre. Me parece justo. Raro, pero justo.');
  await say('alice','La Orden quiere que vuelva. Que sea Santa. Que brille en el altar.');
  await say('alice','Les dije que sí. Pero con condiciones. Voy a curar en el Barrio de los Brazales los domingos. Sin vallas. Y el arzobispo nuevo lo elijo yo.');
  await say('cam','Alice Goddess negociando con la Orden. Nadie lo habría creído hace dos meses.');
  await say('alice','Hace dos meses yo no existía, Cam. Había una chica que obedecía. Esta la conociste tú primero.');
  await N('Alice se acerca. Las velas se acercan con ella. Le toma la mano a Cam, la de la cicatriz del Pabellón.');
  await say('alice','Quiero decirte algo, y quiero decirlo antes de que me dé miedo. Me gustas. No como una santa quiere a la gente. Como yo. Como Alice.');
  const r=await choose(['«Tú también me gustas. Solo tú.»','«Me gustas, Alice. Pero todavía no sé qué siento por todas. No te quiero mentir.»','«¿Esto es una confesión? Porque estamos en una capilla. Es el sitio exacto.»','«Eres muy importante para mí, Alice. Como amiga.»']);
  S.f.rtAlice=['unica','abierta','broma','amiga'][r];
  if(r<3){aff('alice',12);save();await kissScene('alice',S.f.rtAlice)}
  else{aff('alice',4);await say('alice','...Está bien. Lo prefiero dicho que adivinado. Una santa sabe esperar. Una Alice también, creo.');await N('Alice le aprieta la mano una vez y la suelta. Las velas se enderezan, despacio.')}
  hideText();save();
}

// ---------- 13. La princesa que no te soportaba
async function a3c13(){
  await bg('corredor','gold');music('academia');
  await N('Una semana después. La Torre del Alba sale en todos los mapas del reino. Al lado, con letra pequeña: «Construida por la Reina Rosalind Kingless». Natalie insistió.');
  await say('natalie','Cam. Ven. No, no traigas al séquito. Solo tú.');
  await bg('azotea','gold');music('natalie');
  await say('natalie','Papá me escribió. Quiere que vuelva al palacio. Le dije que no. Que me quedo en la academia y que voy a presentar al Consejo una ley para derogar el Edicto de Ceniza.');
  await say('natalie','Y otra para derogar la otra ley. La de la noche. La de las vidas Kingless. Si mi madre está buscando otra forma desde adentro, yo la busco desde afuera.');
  await say('natalie','Mi hermana va a firmar conmigo. Vanessa ya está juntando firmas en el barrio. Y la santa dice que la Orden va a apoyarla. Porque la Orden ahora le tiene miedo a la santa.');
  const i=await choose(['«Cuenta conmigo.»','«Natalie, la primera vez que me viste me llamaste séquito.»','«Tu madre estaría orgullosa.»']);
  if(i===0){aff('natalie',8);await say('natalie','Ya contaba contigo. Por eso te lo digo.')}
  if(i===1){aff('natalie',6);await say('natalie','Y lo sigues siendo. Pero ahora sé por qué te siguen. Y... yo también te seguiría. Un poco. Por la espalda, con el paraguas, para que no se note.')}
  if(i===2){aff('natalie',5);await say('natalie','Mi madre está dentro de un agujero en el cielo, Cam. No sé si está orgullosa de nada. Pero yo sí. Eso alcanza por hoy.')}
  await N('Natalie le tiende la mano. Es la primera vez que le toca la mano a alguien sin guante desde que llegó.');
  await say('natalie','Te respeto, Cam Drake. Me costó tres semanas, un ángel y que mi madre se tirara a la Grieta. Pero te respeto.');
  S.f.natRespeto=1;aff('natalie',6);
  await bg('patio','gold');music('ciudad');
  await N('Abajo, en el Patio de Armas, está todo el mundo. Felix vende los últimos pájaros de papel. Melanie le hace la cuarta muesca a su espada, debajo del cartel del Torneo de la Luna de Hielo, que ya anuncia el verano. Mary lee una novela de piratas en voz alta, con voces. Vanessa firma un brazal.');
  await N('La princesa Stephanie está sentada en la fuente del patio, con el cuaderno blanco abierto. Ya no escribe preguntas. Escribe cartas. Todas empiezan igual: «Mamá:».');
  const j=await choose(['Sentarse con Stephanie','Ir con Mary y los piratas','Ayudar a Felix con los pájaros']);
  if(j===0){aff('stephanie',8);await say('stephanie','Le escribo aunque no le llegue. Natalie dice que es tonto. Natalie también le escribe. Lo sé porque le robé una.')}
  if(j===1){aff('mary',6);await N('Mary le da el papel del capitán pirata. Cam lo hace fatal. Vanessa se ríe tan fuerte que se le ven los colmillos. Nadie se aparta.')}
  if(j===2){aff('felix',8);await say('felix','Cam, la reina se tiró al cielo, la santa le ganó a un ángel y yo vendí doscientos pájaros. Todos tuvimos un buen mes.')}
  hideText();save();
}

// ---------- 14. Epílogo
async function a3c14(){
  await bg('pozo','night');music('misterio');
  await N('Esa noche, Alice y Cam vuelven al pozo. La torre está ahí, quieta, con la puerta abierta. Ya no tiene secretos. Solo escaleras.');
  await say('alice','¿Sabes qué es lo más raro? Que ya no tengo miedo de que se me apague la luz. Si se apaga, la vuelvo a encender. Es mía.');
  await say('cam','¿Y la Grieta?');
  await say('alice','La Grieta sigue ahí. Más tranquila. Como si estuviera escuchando.');
  await black(['Esa misma noche. Dentro de la Grieta.']);
  await bg('limbo_rosalind');music('misterio');
  await N('Un atardecer rojo que no termina. Una mujer de pelo rosa oscuro camina sobre nada, con las manos encendidas de llama negra, buscando una puerta.');
  await N('Y en la oscuridad, una voz. Cansada. De hombre. Con olor a tormenta.');
  await N('«Llegas diez años tarde, Rosalind. Pero llegas. Siéntate. Te estaba esperando.»');
  await black(['FIN DEL ACTO 3','Continuará · Acto 4'],'big',1);
  const a=S.aff;
  const ra={unica:'Le dijiste a Alice «solo tú».',abierta:'Alice sabe que todavía no has elegido.',broma:'Alice te besó en una capilla. Lo demás, después.',amiga:'Alice te ve como un amigo, por ahora.'}[S.f.rtAlice]||'';
  await black([`Nivel de Cam: ${S.lv}`,`Alice ♥ ${a.alice}   ·   Natalie ♥ ${a.natalie||0}   ·   Mary ♥ ${a.mary}`,`Vanessa ♥ ${a.vanessa}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Melanie ♥ ${a.melanie}   ·   Felix ★ ${a.felix||0}`,S.f.aAwake?'Alice despertó la Luz del Alba':'',ra,'Tus decisiones del Acto 3 se recuerdan en el Acto 4.'],'',1);
}

const ACT3=[a3c0,a3c1,a3n1,a3c2,a3ft1,a3c3,a3n2,a3c4,a3ft2,a3c5,a3n3,a3c6,a3ft3,a3c7,a3c8,a3n4,a3c9,a3c10,a3c11,a3c12,a3n5,a3c13,a3ft4,a3c14];


// ================= ACTO 4 · EL TORNEO DE LA LUNA DE HIELO =================
Object.assign(CH,{
  edric:{n:'Lord Edric Ashcroft',c:'#d8b07a',img:'edric'},
  dorian:{n:'Dorian Crane',c:'#d8e0f0',img:'dorian'},
  brannoc:{n:'Brannoc Thorne',c:'#e09a5a',img:'brannoc'},
  odile:{n:'Odile Fenwick',c:'#bfe0ff',img:'odile'},
  gemelos:{n:'Ivo e Isa Vael',c:'#9fe8b0',img:'gemelos'},
  portador:{n:'El Portador de Ceniza',c:'#b06aff',img:'portador'},
  heraldo:{n:'Heraldo del torneo',c:'#f2c14e',img:'examinador'}
});
Object.assign(LOOK,{
  vigilante:{skin:'#e0b898',hair:'#3a2a20',style:'short',top:'#5a4a3a',top2:'#463a2e',sleeve:'#5a4a3a',legs:'#3a3028',belt:'#c8a040',cape:'#2a2030',wpn:'staff',eye:'#1a1010'},
  brannoc:{skin:'#d8a07a',hair:'#8a3a1a',style:'short',top:'#1c2550',top2:'#141b3d',chest:'#7a5a3a',sleeve:'#d8a07a',legs:'#141b3d',belt:'#c8d0e0',boot:'#121018',wpn:'staff',eye:'#2a1a10'},
  gemelos:{skin:'#f0d4bc',hair:'#2a6a4a',hair2:'#7ad0a0',style:'long',top:'#1c2550',top2:'#141b3d',sleeve:'#2a6a4a',belt:'#9fe8b0',chest:'#eef0f6',badge:'#9fe8b0',legs:'#141b3d',boot:'#121018',wpn:'chain',eye:'#2a8a5a'},
  dorian:{skin:'#f2dcc8',hair:'#e8ecf4',hair2:'#a8b0c8',style:'short',top:'#eef0f6',top2:'#c8d0e0',chest:'#1c2550',sleeve:'#eef0f6',legs:'#1c2550',belt:'#f2c14e',cape:'#eef0f6',boot:'#121018',wpn:'sword',eye:'#4a6aa8'},
  portador:{skin:'#8a8698',hair:'#e8ecf4',hair2:'#6a4a9a',style:'short',top:'#241a34',top2:'#160f22',chest:'#3a2a5a',sleeve:'#241a34',legs:'#160f22',belt:'#b06aff',cape:'#0e0818',boot:'#0a0610',wpn:'sword',eye:'#b06aff'},
  portador2:{skin:'#6a6478',hair:'#1a1020',hair2:'#b06aff',style:'short',top:'#160f22',top2:'#0a0612',chest:'#5a2a8a',sleeve:'#160f22',legs:'#0a0612',belt:'#ff3550',cape:'#05030a',boot:'#05030a',wpn:'sword',eye:'#ff3550'},
  maton:{skin:'#d8b090',hair:'#5a4030',style:'short',top:'#3a3a48',top2:'#2a2a36',sleeve:'#3a3a48',legs:'#2a2a30',belt:'#f2c14e',chest:'#4a4a5a',badge:'#f2c14e',boot:'#1a1410',wpn:'chain',eye:'#1a1010'}
});
Object.assign(FOES,{
  muneco:{n:'Muñeco de escarcha',hp:120,atk:30,def:14,exp:60,spr:'guardian',sc:1.6,weak:'fis',tier:'common',moves:[
    {n:'Puño de hielo',pow:1,acc:92,w:5},{n:'Escarcha',fx:{st:'accDown',ch:60},w:2},{n:'Caída helada',pow:1.6,acc:74,fx:{st:'stun',ch:25},w:2}]},
  corwin4:{n:'Corwin Hale',hp:200,atk:30,def:13,exp:120,spr:'corwin',sc:2.6,human:1,tier:'duel',moves:[
    {n:'Estocada Hale',pow:1,acc:95,w:5},{n:'Filo de plata',pow:1.3,acc:85,fx:{st:'bleed',ch:30},w:3},{n:'Desarme',fx:{st:'accDown',ch:60},w:2},{n:'Cuatrocientos años',buff:'atk',w:1}]},
  maton:{n:'Matón de la Hermandad',hp:110,atk:32,def:11,exp:55,spr:'maton',sc:2.6,human:1,tier:'common',moves:[
    {n:'Cadena',pow:1,acc:92,w:5},{n:'Golpe bajo',pow:1.5,acc:78,w:2},{n:'Escupitajo',fx:{st:'accDown',ch:60},w:2}]},
  melprac:{n:'Melanie Ashcroft',hp:220,atk:31,def:13,exp:100,spr:'melanie',sc:2.6,human:1,fem:1,tier:'duel',moves:[
    {n:'Tajo Ashcroft',pow:1.1,acc:94,w:5},{n:'Estocada del Norte',pow:1.8,acc:76,w:2},{n:'Guardia del Halcón',buff:'atk',w:1},{n:'Golpe de pomo',pow:.8,acc:92,fx:{st:'stun',ch:30},w:2}]},
  brannoc:{n:'Brannoc Thorne',hp:300,atk:36,def:16,exp:200,spr:'brannoc',sc:3,human:1,tier:'duel',bigN:'Martillo del Glaciar',moves:[
    {n:'Martillazo',pow:1.2,acc:90,w:5},{n:'Temblor',pow:.7,acc:95,fx:{st:'stun',ch:35},w:2},{n:'Embestida',pow:1.8,acc:70,w:2},{n:'Rugido',buff:'atk',w:1}]},
  gemelos:{n:'Ivo e Isa Vael',hp:300,atk:33,def:13,exp:220,spr:'gemelos',sc:2.6,human:1,tier:'duel',bigN:'Doble Espejo',moves:[
    {n:'Cadena doble',pow:.6,acc:92,hits:2,fx:{st:'bleed',ch:25},w:5},{n:'Cambio de lugar',fx:{st:'accDown',ch:70},w:2},{n:'Tijera',pow:1.7,acc:76,w:2},{n:'Risa en eco',fx:{st:'defDown',ch:70},w:2}]},
  dorian:{n:'Dorian Crane',hp:320,atk:34,def:14,exp:180,spr:'dorian',sc:2.6,human:1,tier:'duel',bigN:'Corte del Linaje',moves:[
    {n:'Estocada pura',pow:1.1,acc:95,w:5},{n:'Filo de hielo',pow:1,acc:90,fx:{st:'bleed',ch:30},w:2},{n:'Desprecio',fx:{st:'atkDown',ch:70},w:2},{n:'Corte alto',pow:1.8,acc:74,w:2}]},
  portador:{n:'El Portador de Ceniza',hp:1300,atk:38,def:15,exp:520,spr:'portador',spr2:'portador2',sc:3.4,human:1,demon:1,weak:'mag',tier:'boss',bigN:'Hoja del Hambre',moves:[
    {n:'Tajo de ceniza',pow:1.1,acc:92,fx:{st:'bleed',ch:30},w:5},{n:'Lluvia gris',pow:.55,acc:88,hits:3,w:2},{n:'Grito de la hoja',fx:{st:'stun',ch:50},w:2},{n:'Beber el aliento',pow:.9,acc:90,drainPm:8,w:2},{n:'Ceniza en los ojos',fx:{st:'accDown',ch:80},w:2},{n:'Caída negra',pow:2,acc:72,w:2}]},
  melfinal:{n:'Melanie Ashcroft',hp:400,atk:35,def:15,exp:320,spr:'melanie',sc:2.6,human:1,fem:1,tier:'duel',bigN:'Halcón de Plata',moves:[
    {n:'Tajo Ashcroft',pow:1.1,acc:95,w:5},{n:'Estocada del Norte',pow:1.8,acc:76,w:2},{n:'Tres plumas',pow:.6,acc:90,hits:3,fx:{st:'bleed',ch:25},w:2},{n:'Guardia del Halcón',buff:'atk',w:1},{n:'Golpe de pomo',pow:.8,acc:92,fx:{st:'stun',ch:30},w:2}]}
});
const KISS_MEL={t:'Melanie · Bajo la Luna de Hielo',bg:'arena_luna',cls:'',flag:'rtMelanie',lines:{
  unica:[['*','Melanie se queda quieta un segundo, como antes de un duelo. Después lo besa. En los labios. Firme, sin pedir permiso, como hace todo.'],['*','Arriba, la Luna de Hielo los ilumina a los dos. La cinta azul se le suelta del pelo y Cam la atrapa en el aire.'],['melanie','«Solo tú.» Lo voy a grabar en la espada. Al lado de las muescas. Para que no se te olvide quién la lleva.']],
  abierta:[['*','Melanie lo besa. Rápido, decidido. Como una estocada que no pide revancha.'],['melanie','Gracias por no mentirme. Eso es para que lo tengas en cuenta. Y para que sepas que no pierdo dos veces.']],
  broma:[['melanie','Cállate, Drake.'],['*','Y lo besa, antes de que diga otra tontería. Le sale torcido, porque se está riendo.'],['melanie','...Eso cuenta como empate. Que conste.']]}};
KISS.melanie=KISS_MEL;KISS_ORDER.push('melanie');
function a4defaults(){ // si alguien entra al Acto 4 sin haber jugado el Acto 3
  S.f.act=4;S.eclipse=true;S.f.uni=true;S.f.stUni=1;
  if(!S.f.lanza||!S.f.rtAlice){if(S.lv<=1){S.lv=17;S.exp=0}S.f.lanza='eclipse';S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.felixIn=true;S.f.nat=1;S.f.natRespeto=1;
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,18);S.aff.natalie=Math.max(S.aff.natalie||0,12);S.aff.felix=Math.max(S.aff.felix||0,12)}
  S.pot=Math.max(S.pot,3);heal();save();
}
function a4team(n=3){const t=['melanie'];const p=S.f.pareja;if(p&&!t.includes(p))t.push(p);for(const k of['alice','mary','vanessa','natalie','stephanie'])if(!t.includes(k))t.push(k);return t.slice(0,n)}
const PAREJA={mary:'Mary',vanessa:'Vanessa',alice:'Alice',stephanie:'la princesa Stephanie',natalie:'Natalie'};

// ---------- tiempo libre del Acto 4
const FT4={
  melanie:{l:'Melanie · Patio de Armas',bg:'patio',async run(v){
    music('melanie');
    if(v===1){await N('Melanie entrena sola, con la espada nueva. Repite el mismo tajo cien veces. A la cuarenta y tres se le resbala el pie en el hielo y no se cae de puro orgullo.');
      await say('melanie','No me mires. Cuando alguien me mira, pienso en mi padre mirando. Y fallo.');
      const i=await choose(['«Entonces mírame tú a mí. Yo no te voy a juzgar.»','Ponerse a entrenar al lado, sin decir nada','«¿Qué pasa si pierdes?»']);
      if(i===0){aff('melanie',8);await say('melanie','...Mentira. Me juzgas todo el tiempo. Pero tú me juzgas bien. Es distinto.')}
      if(i===1){aff('melanie',9);await N('Entrenan una hora. Ninguno habla. Al final, Melanie le pasa la cantimplora sin mirarlo.');await say('melanie','No está mal, Drake. Para alguien que aprendió con una lanza amarrada con alambre.')}
      if(i===2){aff('melanie',6);S.f.melPierde=1;await say('melanie','Si pierdo, mi padre me casa con el que le ofrezca más tierras. Si gano, me deja en paz un año. Así funcionan los Ashcroft. Por contrato.')}}
    else{await N('Esta vez Melanie no entrena. Está sentada en la arena con la cinta azul en la mano, la que le diste.');
      await say('melanie','Me la pongo en cada combate. Es lo único que llevo que no compró mi padre.');
      const i=await choose(['«Te queda mejor que el apellido.»','«Gana con ella, entonces.»','Sentarse a su lado']);
      if(i===0){aff('melanie',9);await say('melanie','Eso es una tontería. Y es lo más bonito que me han dicho este verano. No se lo cuentes a nadie.')}
      if(i===1){aff('melanie',6);await say('melanie','¿Contra ti también? ...Sí. Contra ti también.')}
      if(i===2){aff('melanie',8);await N('Ella apoya el hombro en el de él. Un segundo. Después se levanta y le apunta con la espada, como si no hubiera pasado nada.')}}}},
  yvel:{l:'Yvel · La feria',bg:'feria',cls:'night',need:()=>S.f.yvelLlego,async run(v){
    music('feria');
    if(v===1){await N('Yvel quiere verlo todo: los malabaristas, el teatro de títeres, el puesto de helados. Tose cada tanto, se tapa con el pañuelo y sigue caminando como si nada.');
      await say('yvel','Hermano, ¿por qué todos te miran? ¿Eres famoso? ¿Eres famoso feo o famoso bonito?');
      const i=await choose(['«Famoso feo. Por el apellido.»','«Famoso bonito. Por ti.»','Comprarle un helado para cambiar de tema']);
      if(i===0){await say('yvel','Entonces vamos a arreglarlo. Ganas el torneo y pasas a famoso bonito. Es fácil. Yo ya lo decidí.')}
      if(i===1){await say('yvel','Mentiroso. Pero sigue, que me gusta.')}
      if(i===2){await say('yvel','Cambiaste de tema. Mamá hace lo mismo. Se nota en los dos.')}
      S.f.yvelFt=(S.f.yvelFt||0)+1}
    else{await N('Yvel está en la ventana de la enfermería, envuelta en tres mantas, dibujando la arena del torneo en el vidrio empañado.');
      await say('yvel','Dibujé a tus amigas. Esta es la del hielo. Esta, la de los colmillos. Esta, la princesa rosada. Esta, la pelirroja que te mira enojada pero no está enojada.');
      await say('yvel','Y este eres tú. Ganando. Lo dibujé primero para que pase.');
      const i=await choose(['«Si lo dibujaste tú, pasa.»','«¿Y tú dónde estás en el dibujo?»','Abrazarla con mantas y todo']);
      if(i===1){S.f.yvelDibujo=1;await say('yvel','Aquí. En la primera fila. Gritando. Sin toser.')}
      if(i===2){await N('Yvel se queja de que la aplastas. No te suelta.')}
      S.f.yvelFt=(S.f.yvelFt||0)+1}}},
  natalie:{l:'Natalie · La biblioteca',bg:'biblioteca',async run(v){
    music('natalie');
    if(v===1){await N('Natalie tiene doce libros de leyes abiertos al mismo tiempo, como un abanico. Escribe con la mano izquierda y subraya con la derecha.');
      await say('natalie','La Ley del Cáliz. Así la voy a llamar. Que la cura no sea un premio. Que sea un derecho.');
      const i=await choose(['«¿Te ayudo?»','«El Consejo nunca va a votarla.»','«Suena a algo que diría tu madre.»']);
      if(i===0){aff('natalie',8);await say('natalie','Sabes leer leyes tanto como yo sé pelear con lanza. Pero puedes pasarme los libros. Eso es ayudar.')}
      if(i===1){aff('natalie',5);await say('natalie','Ya lo sé. Por eso la voy a escribir tan bien que les dé vergüenza votar que no.')}
      if(i===2){aff('natalie',4);await say('natalie','...No. Mi madre se habría escondido en una torre y la habría hecho a escondidas. Yo la voy a hacer delante de todos.')}}
    else{await N('La biblioteca, tarde. Natalie se quedó dormida encima de la Ley del Cáliz. Tiene tinta en la mejilla.');
      const i=await choose(['Taparla con tu capa','Despertarla: «Alteza, se le corrió la ley.»','Terminarle la página con tu letra horrible']);
      if(i===0){aff('natalie',9);await N('Cuando despierta, se encuentra la capa. No dice nada. Pero al otro día la devuelve doblada, con olor a lavanda.')}
      if(i===1){aff('natalie',5);await say('natalie','No me digas alteza. ...¿Tengo tinta? No me digas dónde. Ya sé dónde.')}
      if(i===2){aff('natalie',7);S.f.natLey=1;await say('natalie','Escribiste «la cura es de todos» con faltas de ortografía. La dejo. Así se ve que la escribió un ciudadano.')}}}},
  stephanie:{l:'Stephanie · La oficina del festival',bg:'salon',cls:'gold',async run(v){
    music('princesa');
    if(v===1){await N('La princesa organiza el Festival de Verano con tres cuadernos, dos sirvientes y una paciencia que se le acaba cada cinco minutos.');
      await say('stephanie','¡Drake! Necesito que pruebes los helados. Los de este puesto y los de este otro. Es un asunto de Estado.');
      const i=await choose(['Probar los helados con toda seriedad','«¿Por qué organizas todo tú sola?»','«Las del primer puesto. Sin dudas.»']);
      if(i===0){aff('stephanie',7);await say('stephanie','Anotado: el sujeto tiene buen paladar y cero capacidad para disimular que tiene hambre.')}
      if(i===1){aff('stephanie',9);await say('stephanie','Porque mamá organizaba el festival del palacio. Y lo hacía sola. Y le salía precioso.');await say('stephanie','...Le estoy escribiendo cómo me está quedando. Todavía no sé a qué dirección mandarlo.')}
      if(i===2){aff('stephanie',5);await say('stephanie','¡Ja! Las del primer puesto las hice yo. Bueno, las mandé hacer. Es casi lo mismo.')}}
    else{await N('Es tarde. La princesa está sola en la oficina, con los pies en la mesa y el cuaderno de preguntas abierto en una página nueva.');
      await say('stephanie','Pregunta nueva. ¿Qué vas a hacer si ganas el Cáliz y la cura sirve? Lo de después. Cuando ya no tengas que pelear por nada.');
      const i=await choose(['«Dormir una semana.»','«No lo sé. Nunca me lo pregunté.»','«Ayudar a Natalie a que la cura sea de todos.»']);
      if(i===0){aff('stephanie',5);await say('stephanie','Respuesta aceptada. Te despierto con helado.')}
      if(i===1){aff('stephanie',9);await say('stephanie','Entonces te lo pregunto yo cada semana hasta que lo sepas. Para eso estoy.')}
      if(i===2){aff('stephanie',7);aff('natalie',3);await say('stephanie','Mi hermana te convirtió. Lo sabía. Tiene ese efecto.')}}}},
  mary:{l:'Mary · La pista del lago',bg:'lago',cls:'night',async run(v){
    music('hielo');
    if(v===1){await N('Mary patina sola sobre el lago, de noche, en una pista de hielo que ella misma congeló en pleno verano. Donde pone el pie, el hielo se hace más liso. Donde se cae, se hace más blando.');
      await say('mary','Mi madre me enseñó a patinar aquí. Antes. Yo pensaba que el hielo era mío porque lo hacía yo. Ahora sé que también era de ella.');
      const i=await choose(['«Enséñame.»','«¿Todavía la escuchas?»','Patinar al lado, cayéndote mucho']);
      if(i===0){aff('mary',8);await say('mary','Pon las rodillas así. No. Así. ...Eres peor que la princesa. Y la princesa se cayó once veces.')}
      if(i===1){aff('mary',7);await say('mary','No. Y está bien. Antes la escuchaba porque estaba atrapada. Ahora no la escucho porque está libre. Prefiero eso.')}
      if(i===2){aff('mary',9);await N('Te caes nueve veces. A la décima, Mary te agarra de la mano para que no te caigas. Después no te la suelta.')}}
    else{await N('Mary está sentada en la orilla, mirando la luna, que todavía no está llena.');
      await say('mary','Faltan pocos días para la Luna de Hielo. Mi madre decía que esa noche el hielo escucha. Que si le pides algo, te lo guarda hasta el invierno.');
      const i=await choose(['«¿Qué le vas a pedir?»','«Yo le voy a pedir la cura de Yvel.»','Pedir algo en silencio']);
      if(i===0){aff('mary',8);await say('mary','Que no te mueras en el torneo. Es poco romántico. Pero es lo que quiero.')}
      if(i===1){aff('mary',6);await say('mary','Entonces le pido lo mismo. Dos pedidos iguales pesan más.')}
      if(i===2){aff('mary',9);await N('Mary te mira pedir. No pregunta qué. Solo sonríe un poco, como si ya lo supiera.')}}}},
  vanessa:{l:'Vanessa · La Botica Baltimore',bg:'barrio',cls:'night',async run(v){
    music('ciudad');
    if(v===1){await N('La Botica Baltimore tiene una fila que da la vuelta a la manzana. Niños con tos. Todos tosen gris.');
      await say('vanessa','Veta gris. Treinta casos esta semana. Mi padre dice que hace un año no había ninguno. Les damos jarabe de anís. No cura. Ayuda a dormir.');
      const i=await choose(['Ayudar a repartir jarabe toda la tarde','«Mi hermana tose así.»','«¿Por qué empezó hace un año?»']);
      if(i===0){aff('vanessa',8);await N('Reparten doscientas cucharadas. Al final, el padre de Vanessa te da una palmada en el hombro. Ella dice que es la primera vez que lo ve hacer eso.')}
      if(i===1){aff('vanessa',9);S.f.vYvel=1;await say('vanessa','Ya lo sé, Drake. La escuché toser en la feria. Por eso te guardé un frasco. No le digas a nadie que tengo corazón.')}
      if(i===2){aff('vanessa',6);S.f.vAnio=1;await say('vanessa','Pregúntale a tu amiga la santa. Hace un año empezó a fallar algo allá arriba. Y lo que cae del cielo cae primero en los barrios pobres. Siempre.')}}
    else{await N('Vanessa está en la azotea de la botica, con los pies colgando sobre el barrio. Abajo, la gente sin brazal camina de noche.');
      await say('vanessa','Dorian Crane le dijo a mi padre «sanguijuela» en la feria. Mi padre no le contestó. Yo sí. Con los colmillos. Casi.');
      const i=await choose(['«Si me toca contra él, pelearé por los dos.»','«Hiciste bien en no morderlo.»','«¿Tu padre está bien?»']);
      if(i===0){aff('vanessa',9);await say('vanessa','No necesito que pelees por mí. ...Pero si lo haces, pégale fuerte. Por mí.')}
      if(i===1){aff('vanessa',5);await say('vanessa','Sí, hice bien. Y me duelen los dientes de tanto apretarlos.')}
      if(i===2){aff('vanessa',8);await say('vanessa','Mi padre está moliendo hierbas como si nada. Así se enoja él. Mañana va a haber jarabe para todo el barrio.')}}}},
  alice:{l:'Alice · La capilla',bg:'capilla',async run(v){
    music('catedral');
    if(v===1){await N('Alice ya no practica en la capilla. Ahora la capilla está llena de gente del barrio esperando su turno. Ella cura de a uno, sin apuro, con la luz en las manos.');
      await say('alice','La veta gris es lo peor. La luz la empuja, pero no la saca. Es como barrer ceniza con el viento en contra.');
      const i=await choose(['Ordenar la fila para que descanse','«¿Y si la luz no alcanza?»','«Gracias por cuidar a Yvel.»']);
      if(i===0){aff('alice',7);await N('Organizas la fila por edades. Los más chicos primero. Alice te mira como si hubieras hecho un milagro de verdad.')}
      if(i===1){aff('alice',8);await say('alice','Entonces sigo. La luz no tiene que alcanzar. Tiene que estar.')}
      if(i===2){aff('alice',9);await say('alice','No me agradezcas. Yvel me contó tres chistes y uno era sobre ti. Ya me pagó.')}}
    else{await N('La capilla vacía. Alice está sentada en el último banco, con las manos apagadas, cansadas.');
      await say('alice','A veces pienso en mi madre. En el convento del norte. Me escribe cartas que empiezan «Querida Santa» y terminan «Tu madre». Como si no supiera cuál de las dos ser.');
      const i=await choose(['«Las dos cosas. Como tú.»','Sentarse en silencio a su lado','«¿Le contestas?»']);
      if(i===0){aff('alice',8);await say('alice','...Eso es muy amable. Y muy cierto. Odio cuando las dos cosas pasan juntas.')}
      if(i===1){aff('alice',9);await N('La capilla se queda en silencio. Después de un rato, las velas se encienden solas. Alice se ríe bajito.')}
      if(i===2){aff('alice',6);await say('alice','Todavía no. Le escribo y rompo la carta. Ya van once. Algún día mando la doce.')}}}}
};
async function freeTime4(n){
  S.f.ft4=S.f.ft4||{};
  await bg('corredor','gold');music('academia');
  await N(n===1?'Pasan unos días. La academia entera huele a limonada y a pasto recién cortado. Alguien colgó faroles de papel en la escalera.':n===2?'Falta una semana para los cuartos de final. Las apuestas de Felix ya tienen libreta propia.':n===3?'La enfermería tiene una ventana que da a la arena. Yvel la reclamó como suya.':'Mañana es la final. La luna ya está casi redonda.');
  await N('Tarde libre. ¿Con quién pasa Cam la tarde?');
  const keys=Object.keys(FT4).filter(k=>!FT4[k].need||FT4[k].need());
  const i=await choose(keys.map(k=>FT4[k].l+((S.f.ft4[k]||0)>=2?' (ya la conoces bien)':'')));
  const k=keys[i];S.f.ft4[k]=(S.f.ft4[k]||0)+1;
  await bg(FT4[k].bg,FT4[k].cls||'');
  const v=S.f.ft4[k];
  if(v<=2)await FT4[k].run(v);
  else{await N(k==='yvel'?'Cam y Yvel juegan a las cartas. Yvel hace trampa. Cam la deja.':k==='natalie'?'Natalie lee leyes en voz alta. Cam escucha. Ninguno de los dos dice que le gusta la compañía.':`Cam pasa la tarde con ${CH[k].n}. No pasa nada especial. Y por eso mismo, se siente especial.`);if(k!=='yvel')aff(k,4)}
  hideText();save();
}
async function a4ft1(){await freeTime4(1)}
async function a4ft2(){await freeTime4(2)}
async function a4ft3(){await freeTime4(3)}
async function a4ft4(){await freeTime4(4)}

// ---------- 0. El cartel
async function a4c0(){
  a4defaults();S.f.verano=1;music('misterio');
  await black(['ACTO 4','El Torneo de la Luna de Hielo'],'big',1);
  await black(['Cuatro meses después de la noche de la torre.','La primavera se fue entre exámenes, cartas del palacio y silencios. El verano llegó a Solmira de golpe, pesado y dorado. La academia sacó los uniformes de verano.','Y en el Barrio de las Goteras, cada mañana, hay un poco más de polvo gris en los alféizares.']);
  await bg('patio','gold');music('academia');
  await N('Patio de Armas. Toda la academia está alrededor del tablón, donde alguien clavó un cartel nuevo, con letras plateadas:');
  await N('«TORNEO DE LA LUNA DE HIELO. Cierre del Festival de Verano. La única noche del año en que la luna sale blanca como la escarcha. Dieciséis plazas: ocho para la Clase de Honor, ocho para quien se las gane en la Criba.»');
  await say('felix','Dieciséis plazas, cuatrocientos alumnos y una sola libreta de apuestas. La mía. Cam, te tengo a tres contra uno. No me hagas quedar mal.');
  await bg('aula');music('aula');
  await say('vale','Silencio. Lo voy a decir una vez, porque el año pasado lo dije dos y la mitad no escuchó ninguna.');
  await say('vale','El Torneo de la Luna de Hielo es de la academia. Pero no termina en la academia. Los dos finalistas forman la delegación de Solmira para el Gran Torneo de las Escuelas, en la capital, cuando empiece la primavera.');
  await say('vale','Cinco escuelas del reino. Un coliseo. Y para el capitán de la escuela que gane, el Favor del Cáliz.');
  await N('Murmullos. Hasta los de la Clase de Honor, que nunca se impresionan por nada, se enderezan en las sillas.');
  const i=await choose(['«¿Qué es el Favor del Cáliz?»','Mirar a Natalie','Quedarse callado y escuchar']);
  if(i===1){aff('natalie',2);await N('Natalie tiene los brazos cruzados y la mandíbula apretada. Cuando nota que la miras, levanta la mano sin pedir permiso.')}
  await say('natalie','Yo lo explico. Es de mi casa, al fin y al cabo.');
  await say('natalie','El Cáliz del Primer Sol. Lo trajo el primer Kingless. Un sorbo cura cualquier mal de ceniza. Cualquier cosa que haya nacido de la Grieta. Quemaduras negras, fiebres grises, la tos que deja polvo.');
  await say('natalie','La Corona lo guarda en una vitrina. Y una vez al año se lo da a un estudiante, para que el pueblo piense que la cura existe para todos. Es un premio. Es teatro.');
  await say('vale','Gracias, alteza. Muy precisa. Muy poco diplomática.');
  await N('Cam no escucha lo que viene después. Solo escucha una palabra: la tos que deja polvo.');
  if(S.f.motive==='cura')await N('Le prometió a Yvel que volvería con su cura. La cura existe. Está en una vitrina. Y la vitrina tiene dueño.');
  else await N('Se acuerda de Yvel tosiendo en la puerta de la casa, el día del examen. Del polvo gris en el pañuelo.');
  const j=await choose(['«Voy a ganarlo.»','«Natalie, ¿un sorbo cura la veta gris?»','Apretar el puño debajo de la mesa']);
  if(j===0){S.f.a4jura=1;await say('vanessa','(desde atrás) Lo dijo en voz alta, Drake. Ahora tienes que cumplir.')}
  if(j===1){aff('natalie',4);S.f.a4pregunta=1;await say('natalie','La veta gris es ceniza en los pulmones. Sí. La cura. Por eso me da tanta rabia que esté en una vitrina.')}
  if(j===2){aff('mary',2);await N('Mary, a su lado, le pone la mano encima del puño. La tiene fría, como siempre. Con este calor, a Cam no le molesta.')}
  await N('En la primera fila, Melanie Ashcroft no se ha dado vuelta ni una vez. Está mirando el cartel del torneo por la ventana como si fuera una sentencia.');
  hideText();save();
}

// ---------- 1. La carta de Lord Ashcroft
async function a4c1(){
  await bg('patio');music('melanie');
  await N('Esa tarde, en el Patio de Armas. Melanie le pega a un muñeco de práctica. No le pega: lo desarma. Pieza por pieza.');
  await say('cam','Melanie. El muñeco ya se rindió hace rato.');
  await say('melanie','El muñeco no tiene padre.');
  await N('Le tira a Cam una carta arrugada. Papel grueso, sello de lacre con un halcón. La letra es recta y apretada, como alguien que nunca se equivocó en su vida.');
  await N('«Melanie: El Torneo de la Luna de Hielo es la última oportunidad que te doy. Una Ashcroft no es finalista. Una Ashcroft es campeona. Encabezarás la delegación de Solmira o volverás a casa, y en casa te espera el compromiso con la casa Marrow. Iré a verte pelear. No me hagas perder el viaje. —E.A.»');
  await say('melanie','La casa Marrow. El duque de las cucharas. El mismo con el que querían casar a Natalie. Por lo visto lo tienen de reserva para todas las hijas que molestan.');
  const i=await choose(['«No vas a casarte con nadie que no elijas.»','«Entonces gana.»','«Melanie... yo también necesito ganar.»']);
  if(i===0){aff('melanie',7);await say('melanie','Qué fácil se dice. Tú no tienes un padre con contrato.')}
  if(i===1){aff('melanie',5);await say('melanie','Ese es el plan, Drake. El único que tengo.')}
  if(i===2){aff('melanie',8);S.f.melSabe=1;await say('melanie','¿Por el Cáliz?');await say('cam','Por Yvel. Mi hermana. Tose ceniza desde el invierno pasado.');await N('Melanie se queda callada mucho tiempo. Después envaina la espada despacio.');await say('melanie','...Claro. Claro que tenía que ser algo así. No podías querer ganar por orgullo, como una persona normal.')}
  await say('melanie','Te lo digo ahora, para que no haya malentendidos. Si nos toca en la final, no me voy a dejar ganar. Ni por tu hermana, ni por nadie.');
  await say('melanie','Y tú tampoco te dejes. Si me dejas ganar, te mato. Literalmente. Tengo una espada.');
  await say('cam','Duelo limpio.');
  await say('melanie','Duelo limpio. Eso te lo prometí hace meses. Es lo único que voy a cumplir este verano por mí y no por él.');
  S.f.duelLimpio=1;hideText();save();
}

// ---------- 1b. Carta de casa
async function a4n1(){
  await bg('dormitorio');music('cuarto');
  await N('Esa noche llega una carta. Papel barato, letra de dos personas distintas.');
  await say('mama','«Hijo: Aquí todo bien. El techo aguanta. La vecina de abajo dice que su nieto también tose. Ya son cuatro en la calle.»');
  await say('mama','«Yvel está más cansada. Duerme mucho. Dice que es por el calor. Yo digo que también. Las dos sabemos que no.»');
  await say('yvel','«¡Hermano! No le hagas caso a mamá, estoy perfecta. Bueno, casi. Mamá dice que no puedo ir al torneo. Yo digo que sí. Ya junté para la carreta del correo.»');
  await say('yvel','«Quiero verte pelear. Y quiero ver a la princesa otra vez. Y a la chica de hielo. Y a la de los colmillos, que me dio miedo y me gustó.»');
  await say('yvel','«No pierdas. Pero si pierdes, no importa. Pero no pierdas.»');
  await N('Debajo, con la letra de su madre, más chiquita: «No le digas que te escribí esto. Tose de noche. Mucho.»');
  const i=await choose(['Escribirle a Yvel: «Te guardo un asiento en primera fila.»','Escribirle a mamá: «Tráela. Aquí está Alice.»','Quedarse mirando la carta hasta que se apaga la vela']);
  if(i===0){S.f.a4asiento=1;await N('Felix lee por encima del hombro y anota en su libreta: «Primera fila. Una niña. Gratis.» Dice que es su primera apuesta que no cobra.')}
  if(i===1){S.f.a4alice=1;aff('alice',2);await N('Al otro día, Alice lee la carta y dobla la esquina de la página, como hace con las oraciones importantes.')}
  if(i===2){await N('Felix, desde la otra cama, no dice nada. Después de un rato, la vela se vuelve a encender sola. Felix tiene un fósforo en la mano.');await say('felix','Para que la termines de mirar. Yo duermo con luz. No es por ti.')}
  hideText();save();
}

// ---------- 2. La Criba
async function a4c2(){
  await bg('patio','gold');music('torneo');
  await N('La Criba. Cuarenta y ocho alumnos para ocho plazas. Hay que ganar dos combates seguidos, sin descanso en el medio.');
  await say('heraldo','¡Primera prueba! Muñecos de escarcha, encantados por la directora en persona. Quien caiga, se va a casa con frío.');
  await fightUntilWin({foe:'muneco',music:'combate4',intro:'¡El Muñeco de escarcha cruje y se pone en guardia!'},'Cam resbala en el hielo. El muñeco espera. Los muñecos de la directora tienen modales.');
  gainExp(10,'Primera prueba de la Criba');
  await N('Sin tiempo para respirar, el heraldo cambia la bandera. Plata con una línea roja.');
  await say('heraldo','¡Segunda prueba! Ronda de acero: sin magia. Solo el arma. Cam Drake contra... Corwin Hale.');
  await N('Corwin sale a la arena con la espada de su familia. No lleva el pin de la Hermandad. Hace meses que no lo lleva.');
  if(S.f.corwin==='libre')await say('corwin','Drake. Me sacaste de una celda una vez. No esperes que te devuelva el favor aquí. Eso sería insultarte.');
  else await say('corwin','Drake. Cuatrocientos años de esgrima Hale. Sin rayos negros, tú y yo somos iguales. Veamos.');
  await fightUntilWin({foe:'corwin4',noMag:true,atkMul:.85,music:'duelo',rule:'Ronda de acero: sin magia ni Eclipse. Solo la lanza.',intro:'¡Corwin Hale levanta la espada de su casa!'},'Corwin le tiende la mano para levantarlo. «Otra vez, Drake. Así no te ganas nada.»');
  await say('corwin','...Bien. Muy bien. Mi abuela de las colinas se habría reído. Ella decía que un Hale que pierde con honor gana el doble.');
  await N('Los nombres de los ocho de la Criba aparecen en el tablón. El tercero es Cam Drake. El primero, con la mejor marca de la mañana, es Melanie Ashcroft.');
  await say('stephanie','¡Los dos! ¡Anotado! Página nueva: «El torneo». Esto va a ser el mejor capítulo.');
  hideText();save();
}

// ---------- 3. La Clase de Honor
async function a4c3(){
  await bg('salon','gold');music('palacio');
  await N('Banquete de presentación. Los dieciséis del torneo comparten mesa. Los ocho de la Clase de Honor se sentaron todos del mismo lado, como si la mesa tuviera frontera.');
  await N('La Clase de Honor: los alumnos de último año, hijos de las casas grandes. Llevan el chaleco blanco con hilo de oro. Nadie se lo dio. Lo compraron.');
  await splash('odile','Clase de Honor · Primera cabeza de serie');
  await say('odile','Odile Fenwick. Tres veces campeona de este torneo. Supongo que tú eres el Drake. Esperaba algo más alto.');
  await say('odile','No te preocupes. No te voy a tocar. Me toca la Ashcroft en la otra llave. Tú eres un problema para otro.');
  await splash('brannoc','Clase de Honor · El Muro de Thornwall');
  await say('brannoc','Brannoc Thorne. Te toca conmigo en primera ronda. No es nada personal. Es que soy grande.');
  await say('brannoc','...Y me gustan los helados del primer puesto. Si gano, te invito. Si pierdes, también. No soy rencoroso.');
  await splash('gemelos','De intercambio desde Vael-Nor · Los gemelos de Vael');
  await say('gemelos','(los dos a la vez) Hola. Somos Ivo e Isa. No, no sabemos cuál es cuál. Nuestra madre tampoco.');
  await splash('dorian','Clase de Honor · Heredero de la casa Crane');
  await say('dorian','Dorian Crane. Encantado, Drake. De verdad. Mi abuelo era amigo de tu padre. Antes, claro. Antes de que tu padre se convirtiera en un problema de higiene pública.');
  await N('Dorian es amable. Muy amable. Tiene los ojos azules y la sonrisa del profesor Grey: se le queda en la boca y no le llega a los ojos.');
  await say('dorian','Y tú debes de ser la señorita Baltimore. Qué valiente, comer con cubiertos de plata. ¿No te arden?');
  await N('Vanessa deja el tenedor en la mesa. Despacio. Muy despacio.');
  const i=await choose(['«Dorian. Pídele perdón.»','Ponerle la mano en el hombro a Vanessa','«Los cubiertos son de acero, genio. La plata está en tu apellido. Y es falsa.»']);
  if(i===0){aff('vanessa',5);await say('dorian','¿Perdón por qué? Fue una pregunta. Me interesa la ciencia.')}
  if(i===1){aff('vanessa',7);await N('Vanessa respira hondo. Los colmillos se le esconden otra vez.');await say('vanessa','Gracias, Drake. Una mordida más y me expulsan.')}
  if(i===2){aff('vanessa',4);aff('felix',3);S.f.a4dorianBurla=1;await N('Felix escupe el vino. Brannoc se ríe tan fuerte que tiembla la mesa. Dorian sigue sonriendo, pero la sonrisa ya no está en ninguna parte.')}
  await say('natalie','Crane. Tu familia financia a la Hermandad Pura. Tengo los libros de cuentas del Consejo. Si quieres, los leemos juntos en voz alta. Aquí. Ahora.');
  await say('dorian','Alteza. Siempre un placer. Algún día va a tener que elegir entre su apellido y sus amigos.');
  await say('natalie','Ya elegí. Por eso estoy en esta mesa y no en la tuya.');
  aff('natalie',3);S.f.a4dorian=1;
  await N('Esa noche, Felix le cuenta a Cam algo que vio en el pasillo: un hombre con capa gris le entregó a Dorian un paquete largo, envuelto en cuero. En la capa, un broche con una mano abierta.');
  await say('felix','La Hermandad Pura. Me sé los broches de memoria. Me debían plata.');
  hideText();save();
}

// ---------- 3b. Práctica con Melanie
async function a4c3b(){
  await bg('patio','noche');music('melanie');
  await N('Medianoche. El Patio de Armas debería estar vacío. Melanie está en el centro, con la espada desenvainada, esperándote.');
  await say('melanie','Mi padre llega mañana. Necesito pelear con alguien que no me tenga miedo. Hasta la mitad. Nada más.');
  const i=await choose(['«Hasta la mitad.»','«Melanie, son las doce. Mañana tienes que estar entera.»','«Si gano yo, te vas a dormir.»']);
  if(i===1){aff('melanie',3);await say('melanie','Mañana tengo que estar entera delante de él. Esta noche puedo estar rota delante de ti. Pelea.')}
  if(i===2){aff('melanie',6);S.f.melApuesta=1;await say('melanie','Trato. Y si gano yo, me cuentas algo que no le hayas contado a nadie.')}
  await fightUntilWin({foe:'melprac',yieldAt:.5,atkMul:.75,hpMul:.9,music:'duelo',rule:'Duelo de práctica: hasta la mitad. Quien quede por debajo, baja el arma.',intro:'¡Melanie ataca sin avisar!'},'Melanie te apunta al cuello y baja la espada. «Otra vez. No me sirves si no me ganas.»');
  await say('melanie','...Ganaste. Otra vez.');
  await N('Se sienta en el pasto. No le tiembla la voz. Le tiemblan las manos.');
  await say('melanie','¿Sabes por qué sigo perdiendo contigo? No es la lanza. Es que tú peleas para que alguien viva. Yo peleo para que alguien no se enoje. No es lo mismo. No pesa igual.');
  const j=await choose(['«Entonces pelea para ti.»','Sentarse en el pasto a su lado','«Mañana vas a ganar. Contra todos menos contra mí.»']);
  if(j===0){aff('melanie',8);await say('melanie','No sé cómo se hace. Nadie me enseñó. Me enseñaron a pelear para la casa.')}
  if(j===1){aff('melanie',9);await N('Se quedan así hasta que se apagan los faroles. Ella no dice gracias. Pero tampoco se va.')}
  if(j===2){aff('melanie',6);await say('melanie','Arrogante. ...Me gusta más eso que la lástima. Sigue así.')}
  if(S.f.melApuesta)await say('melanie','Y te vas a dormir. Lo prometiste. Yo también. Los Ashcroft cumplimos las apuestas. Es lo único que nos queda.');
  hideText();save();
}

// ---------- 4. Llegan Yvel y Mamá
async function a4n2(){
  await bg('feria');music('feria');
  await N('El Festival de Verano ocupa todo el parque de la academia: puestos de helados y limonada, faroles de papel, un teatro de títeres, una pista de hielo en medio del lago que Mary Jace congela cada noche a cambio de que nadie le hable, y música en cada esquina.');
  await N('La carreta del correo para en el portón. Baja la madre de Cam con su único vestido bueno. Y baja Yvel, con un sombrero de paja más grande que ella, las mejillas rojas y los ojos enormes.');
  S.f.yvelLlego=1;
  await say('yvel','¡HERMANO! ¡Hay faroles que flotan! ¡Hay una princesa vendiendo helados! ¿Por qué hay una princesa vendiendo helados?');
  await say('stephanie','¡Yvel! ¡No las vendo, las superviso! Toma, invita la casa. La casa real. O sea, yo.');
  await say('mama','(a Cam, en voz baja) Hijo. Está más delgada que la última vez que la viste. No le digas nada. Hoy está contenta.');
  await N('Yvel tose. Se tapa con el pañuelo y lo guarda rápido en el bolsillo. Pero el empedrado, a sus pies, queda manchado de un polvo fino y gris.');
  await N('Pasean. En el teatro de títeres hay una función. La anuncian con campanas: «¡La Noche de Ceniza! ¡El traidor y el rayo negro!»');
  await N('El títere del traidor tiene una lanza y una capa negra. Los niños le tiran palomitas. El títere grita «¡Abriré el cielo!» y el público abuchea.');
  await say('yvel','...Ese es papá. ¿No? Ese es papá.');
  const i=await choose(['Sacar a Yvel de ahí','«No. Ese es un títere. Papá cerró el cielo. Ahora lo sé.»','Subirse al escenario y quitarle la capa al títere']);
  if(i===0){await N('Cam la lleva de la mano lejos del teatro. Yvel no protesta. Mira para atrás dos veces.')}
  if(i===1){S.f.a4verdad=1;await say('yvel','¿Cerró? ¿El cielo? ...Entonces el títere está mal hecho. Alguien tiene que decírselo al titiritero.');await say('mama','(muy bajito) Lo cerró. Lo supe siempre. Gracias por decírselo tú.')}
  if(i===2){S.f.a4titere=1;await N('Cam sube, le quita la capa negra al títere y se la pone al títere del rey. El público se queda en silencio. Después, alguien se ríe. Después, aplauden.');await say('natalie','(desde el fondo) Esa es la primera reforma de la Corona que se aprueba por aclamación.')}
  await N('Al salir del teatro, tres hombres les cortan el paso. Capas grises. Broches con una mano abierta. Uno mira a Vanessa, que venía detrás con un vaso de vino caliente.');
  await say('maton','Miren. El hijo del traidor pasea con la sanguijuela. Qué familia tan bonita.');
  await say('vanessa','Drake. ¿Me dejas a mí, o los compartimos?');
  await fightUntilWin({foe:'maton',allies:['vanessa'],music:'combate4',intro:'¡Los matones de la Hermandad sacan las cadenas!'},'Cam cae en el barro. Vanessa le levanta del cuello de la camisa. «Arriba. Tu hermana está mirando.»');
  await N('Los tres matones se van arrastrando las cadenas. A uno se le cae algo: un papel con el sello de la casa Crane. «Pago por los servicios del festival. Asustar. No tocar.»');
  S.f.a4papel=1;
  await say('yvel','¡Le ganaste! ¡Con la chica de los colmillos! ¡Fue lo mejor del festival! ¡Mejor que los helados!');
  await say('vanessa','Hola, niña. Me diste miedo cuando me miraste así. Eres igual a tu hermano.');
  aff('vanessa',4);hideText();save();
}

// ---------- 4b. La pista del lago
async function a4n2b(){
  await bg('lago');music('hielo');
  await N('Más tarde, cuando la madre se queda conversando con la directora, Yvel arrastra a Cam hasta la pista de hielo del lago.');
  await say('yvel','Enséñame a patinar. Mamá dice que no puedo correr. Patinar no es correr. Es deslizarse. Es distinto.');
  await N('Patinan despacio. Yvel se agarra del brazo de Cam con las dos manos. Se ríe cada vez que casi se cae. A la tercera vuelta, se queda sin aire y se sientan en la orilla.');
  await say('yvel','Hermano. Escuché a mamá y a la directora. Lo del Cáliz.');
  await say('yvel','No ganes por mí. Si ganas por mí y pierdes, vas a estar triste toda la vida. Gana porque eres el mejor. Y después, si quieres, me das un sorbo.');
  const i=await choose(['«Voy a ganar por los dos.»','«Yvel, no te vas a morir. No te lo permito.»','Abrazarla sin decir nada']);
  if(i===0){S.f.a4dos=1;await say('yvel','Por los dos está bien. Y por mamá. Por los tres. Pero yo voy primero en la lista.')}
  if(i===1){S.f.a4prohibo=1;await say('yvel','No me lo permites. Qué mandón. ...Está bien. Te hago caso. Solo esta vez.')}
  if(i===2){await N('Yvel apoya la cabeza en su hombro. Respira con un silbido chiquito. Cam cuenta los silbidos sin querer. Doce. Trece.')}
  await say('yvel','¿Sabes qué me dijo la chica de hielo? Que esta noche el lago escucha. Que si le pides algo, te lo guarda hasta el invierno.');
  await N('Yvel cierra los ojos y pide algo en voz baja. Cam no escucha qué. Pero el hielo, debajo de ellos, cruje despacio. Como si dijera que sí.');
  hideText();save();
}

// ---------- 5. Primera ronda
async function a4c4(){
  await bg('arena','gold');music('torneo');
  await N('La Arena de la Luna. Gradas de piedra, banderines en los escalones, tres mil personas abanicándose. En el palco de honor, la directora. En la primera fila, una niña con un sombrero de paja enorme, gritando más que nadie.');
  if(S.f.a4asiento)await N('Felix cumplió: Yvel tiene el mejor asiento. Al lado tiene un cartel hecho a mano: «DRAKE». Las letras son de Yvel. La ortografía, de Felix.');
  await say('heraldo','¡Primera ronda! Regla de la Luna: ¡a la cinta! Cada luchador lleva una cinta en el brazo. Cuando un luchador queda muy herido, los jueces le cortan la cinta y pierde. ¡Nadie muere en este torneo!');
  await say('heraldo','¡Cam Drake, de la Criba! ¡Contra Brannoc Thorne, el Muro de Thornwall!');
  await say('brannoc','Hola otra vez. Te aviso: pego fuerte. No es maldad. Es masa.');
  await fightUntilWin({foe:'brannoc',yieldAt:.3,atkMul:.85,music:'combate4',rule:'A la cinta: si a alguien le queda menos de un tercio de vida, los jueces cortan su cinta y pierde.',intro:'¡Brannoc Thorne levanta el martillo como si fuera una rama!'},'Los jueces le cortan la cinta a Cam. Brannoc le da la mano. «La ronda se repite por empate de reglas», dice el heraldo, que no quiere perder la mejor pelea del día.');
  await say('brannoc','¡Ja! ¡Me cortaron la cinta! Primera vez en tres años. Mi madre me va a matar. Bueno, no. Me va a dar helado. Es lo mismo.');
  await say('brannoc','Drake. Ten cuidado en la tercera ronda. El que te toca no pelea por helados.');
  aff('felix',2);
  await say('yvel','¡HERMANOOO! ¡LE GANASTE AL GIGANTE! ¡FELIX, ME DEBES UN HELADO!');
  hideText();save();
}

// ---------- 5b. Melanie contra Odile, y el palco
async function a4n3(){
  await bg('arena','gold');music('duelo');
  await N('El combate siguiente es el que todos vinieron a ver: Melanie Ashcroft contra Odile Fenwick, tres veces campeona.');
  await N('En el palco de honor, al lado de la directora, se sienta un hombre que nadie vio entrar. Alto. Capa azul con un halcón bordado. No aplaude. No se mueve.');
  await splash('edric','Lord Edric Ashcroft · Antiguo capitán de la Guardia Real');
  await N('Melanie lo ve. Se le tensa la espalda. Odile ataca en ese segundo.');
  await N('Es el combate más rápido del torneo. Odile pelea con hielo y estoque, precisa como un reloj. Melanie pelea como si la estuvieran persiguiendo. Dos veces casi le cortan la cinta.');
  await N('A la tercera, Melanie hace algo que Cam reconoce: se cubre el lado ciego con la vaina, como hacía su padre. Como hacía el padre de Cam.');
  await N('Odile cae. Le cortan la cinta. La arena explota.');
  await say('odile','(levantándose, sin rencor) Bien peleado, Ashcroft. Esa guardia... no es de tu casa.');
  await say('melanie','No. Es de un Drake. La aprendí de los informes de un arresto.');
  await N('Melanie levanta la vista al palco. Su padre se pone de pie. Cam piensa, por un segundo, que va a aplaudir.');
  await say('edric','Tardaste once asaltos. Tu abuela lo habría hecho en seis. Y usaste una guardia de traidor.');
  await N('Se da vuelta y se va. Tres mil personas lo vieron. Melanie se queda en el centro de la arena con la espada en la mano y la cinta intacta.');
  const i=await choose(['Bajar a la arena y pararse a su lado','Aplaudir. Fuerte. Solo','Ir a buscar a Lord Ashcroft']);
  if(i===0){aff('melanie',9);await N('Cam baja. No dice nada. Se para a su lado, mirando el palco vacío. Después baja Mary. Después Vanessa. Después la princesa, con su cuaderno. Melanie no llora. Por poco.')}
  if(i===1){aff('melanie',7);await N('Cam aplaude. Solo, en la grada. Después aplaude Yvel, con las dos manos y la boca abierta. Después toda la grada. Melanie levanta la espada hacia ellos. No hacia el palco.')}
  if(i===2){aff('melanie',4);S.f.a4edricPasillo=1;await bg('corredor','noche');await say('edric','El hijo de Aldric. Tienes su cara. Y su mala costumbre de meterse donde no lo llaman.');await say('edric','Aléjate de mi hija, muchacho. Por su bien. Tu apellido trae la noche.');await N('Se va sin esperar respuesta. Cam se queda pensando en esa frase. Alguien la usó antes. «Que alguien cargue con la noche.»')}
  hideText();save();
}

// ---------- 5c. Odile, junto a la fuente
async function a4o1(){
  await bg('patio','gold');music('cuarto');
  await N('Esa tarde, el patio está lleno de banderines del festival. La fuente salpica con el calor. Sentada en el borde, con el pelo azul trenzado y la cinta cortada en las manos, está Odile Fenwick.');
  await say('odile','Drake. Ven. No muerdo. Eso es cosa de tu amiga Baltimore.');
  await say('odile','La guardia de la vaina. La que usó Ashcroft para ganarme. La busqué en la biblioteca toda la tarde. No está en ningún manual. Solo en un informe de arresto con tu apellido.');
  await say('odile','Tres veces campeona. Nunca me había ganado alguien con algo que yo no hubiera leído antes. Es... molesto. Y me gusta un poco.');
  const i=await choose(['«Después del torneo te la enseño. A cambio, tú me enseñas el estoque de hielo.»','«¿No esperabas a alguien más alto? Aquí estoy. Igual de bajo.»','«Fue Melanie la que ganó. Díselo a ella.»']);
  if(i===0){aff('odile',9);S.f.odileDuelo=1;await N('Odile lo mira un segundo largo. Después le tiende la mano. Está fría como el estoque.');await say('odile','Trato hecho, Drake. Al amanecer, después del torneo. Y no llegues tarde. Odio esperar casi tanto como perder.')}
  if(i===1){aff('odile',7);await N('Odile se ríe. Una sola vez, corta, como si se le hubiera escapado.');await say('odile','Lo retiro. Eres de la altura correcta. Para molestar.')}
  if(i===2){aff('odile',3);await say('odile','Ya se lo dije. Pero la guardia era tuya, no de ella. Uno sabe de quién es una estocada, Drake.')}
  await say('odile','Me queda un año en esta academia. Mi familia ya tiene escrito lo que viene después: la Guardia Real, un buen matrimonio, un retrato en la escalera. Todo muy ordenado.');
  await say('odile','Es la primera vez que algo no sale como estaba escrito. Quiero ver qué más no sale.');
  hideText();save();
}

// ---------- 6. Segunda ronda: por parejas
async function a4c5(){
  await bg('arena','gold');music('torneo');
  await say('heraldo','¡Cuartos de final! ¡Regla de la Luna: por parejas! Cada luchador elige a un compañero de la academia que no esté en el torneo. ¡Pelean juntos!');
  await N('Cam mira a las gradas. Varias manos se levantan a la vez.');
  const opts=['mary','vanessa','alice','stephanie'];if(S.f.natRespeto||S.f.natTregua)opts.push('natalie');
  const i=await choose(opts.map(k=>'Pelear con '+PAREJA[k]));
  const k=opts[i];S.f.pareja=k;aff(k,8);
  const L={mary:['mary','Me elegiste a mí. Bien. Así no me quedo mirando cómo te pegan.'],vanessa:['vanessa','Por fin una ronda donde puedo pegarle a alguien de la Clase de Honor sin que me expulsen.'],alice:['alice','La Orden dice que una santa no pelea en torneos. La Orden dice muchas cosas.'],stephanie:['stephanie','¡SÍ! ¡Anotado! «El sujeto confía en mí en combate». Esto va en la primera página. Bueno, en otra primera página.'],natalie:['natalie','Me elegiste a mí, delante de todos. Mi padre se va a enterar mañana. Perfecto.']};
  await say(L[k][0],L[k][1]);
  await say('gemelos','(los dos) Qué tierno. Nosotros también somos pareja. Desde antes de nacer.');
  await fightUntilWin({foe:'gemelos',allies:[k],music:'combate4',rule:'Por parejas: da órdenes a tu compañera arriba. Proteger corta los golpes grandes.',intro:'¡Los gemelos Vael giran las cadenas en espejo!'},'Los gemelos se ríen en eco. «Otra vez», dicen los dos. «Nos gusta repetir.»');
  await say('gemelos','(Ivo, o Isa) Perdimos. (Isa, o Ivo) Perdimos juntos. Eso no cuenta como perder.');
  if(k==='natalie'){aff('natalie',4);await say('natalie','No está mal, Drake. Peleamos bien juntos. No lo repitas. Se me nota en la cara.')}
  if(k==='stephanie'){await say('stephanie','¡Ganamos! ¡Ganamos! ¿Viste mi Llama Real? ¡La vi yo! ¡Fue preciosa!')}
  if(k==='alice'){await say('alice','La Orden me va a mandar una carta. Voy a enmarcarla.')}
  await N('Semifinales. En el tablón, el heraldo escribe los nombres. Melanie Ashcroft contra un alumno de la Criba. Y Cam Drake contra Dorian Crane.');
  await say('felix','(mirando la libreta) Cam. Todos apuestan a Crane. Todos. Hasta gente que no apuesta. Alguien está pagando para que se apueste a Crane. No me gusta.');
  hideText();save();
}

// ---------- 7. Yvel se desmaya
async function a4n4(){
  await bg('enfermeria','noche');music('triste');
  await N('Esa noche, en la feria, Yvel se ríe de un chiste de Felix. Se ríe demasiado. Tose. No para de toser. Y se cae en el pasto, despacio, como un pañuelo.');
  await N('La enfermería de la academia. La madre de Cam sentada al lado de la cama, con la mano de Yvel entre las suyas. Yvel duerme. Respira con un silbido.');
  await say('alice','Déjame a mí.');
  await N('Alice se arrodilla. La Luz del Alba le sube por los brazos, dorada, tibia. Le pone las manos en el pecho a Yvel. El silbido se calma. Un poco.');
  await say('alice','La empujé. Pero no se va. Es como si la ceniza estuviera viva y se agarrara a ella.');
  await say('vale','Porque lo está, señorita Goddess. La veta gris no es una enfermedad. Es ceniza de la Grieta.');
  await say('vale','Cuando el sello empezó a fallar, hace un año, la Grieta volvió a respirar. Y lo que respira cae. Cae sobre el Barrio de las Goteras, que está justo debajo de donde se abrió hace diez años.');
  await say('mama','...Debajo. Nos mandaron a vivir debajo.');
  const i=await choose(['«¿Cuánto tiempo tiene?»','«¿El Cáliz la cura? Sí o no.»','Tomar la otra mano de Yvel']);
  if(i===0){await say('vale','Con la santa a su lado una vez por semana, hasta el otoño. Después, no lo sé. Y no voy a adivinar delante de su madre.')}
  if(i===1){await say('vale','Sí. Un sorbo. El Cáliz se hizo para esto. Es lo único en este reino que se hizo para esto.')}
  if(i===2){await N('La mano de Yvel está fría. Cuando Cam la toma, ella aprieta un poco, dormida. Como cuando era chiquita y tenía pesadillas.')}
  await say('vale','La primavera, Drake. El Gran Torneo es en el primer día de la primavera. Coincidencia o no, es tu plazo.');
  await N('La madre de Cam no llora. Le acomoda el pelo a Yvel. Después mira a su hijo.');
  await say('mama','Tu padre también se quedaba mirando así antes de pelear. Como si ya hubiera ganado y le diera miedo que no fuera verdad.');
  await say('mama','Gana, hijo. Pero vuelve. Una casa no aguanta dos héroes muertos.');
  S.f.yvelCae=1;aff('alice',4);hideText();save();
}

// ---------- 8. El libro de la tesorería
async function a4c6(){
  await bg('archivo','noche');music('misterio');
  await N('La noche después de que Yvel se desmayó, Natalie le pide a Cam que la acompañe al archivo de la academia. Trae una llave que no debería tener y un libro que no debería existir.');
  await say('natalie','El libro de la tesorería real. Lo saqué del despacho de mi padre en verano. No lo extrañó. Mi padre no lee lo que firma.');
  await say('natalie','Busca la columna del Cáliz. Ahí. Diez años. Cuarenta y una veces se sirvió el Cáliz.');
  await N('Cam pasa el dedo por la lista. Lady Marrow, fiebre gris. El hijo del conde Fenwick, quemadura negra. La sobrina del duque Crane, tos de ceniza. Un capitán de la Guardia. Otro. Otro.');
  await N('Cuarenta y un nombres. Todos con apellido de casa grande. Ninguno del Barrio de las Goteras. Ninguno de los Brazales.');
  await say('natalie','Y el premio del Gran Torneo, el Favor del Cáliz... lleva tres años sin entregarse. Siempre gana el Instituto Real de la Capital. Y el capitán del Instituto siempre «renuncia al Favor en nombre de la Corona».');
  await say('natalie','Lo devuelven a la vitrina. Y el pueblo aplaude porque un chico rico fue generoso.');
  const i=await choose(['«Entonces yo no voy a renunciar.»','«¿Hay algo que obligue a tu padre a entregarlo?»','Cerrar el libro. Despacio']);
  if(i===0){aff('natalie',5);await say('natalie','No. Tú no. Por eso te lo enseño a ti y no a otro.')}
  if(i===1){aff('natalie',8);S.f.leyCaliz=1;await say('natalie','La Ley del Cáliz. Tiene trescientos años. Dice que el Favor se pide delante del pueblo y que el rey no puede negarlo en público. En público, Cam. Por eso lo hacen en un coliseo.')}
  if(i===2){aff('natalie',4);await N('Natalie le pone la mano encima del libro, encima de la mano de Cam.');await say('natalie','No lo cierres todavía. Quiero que te acuerdes de la cara que pusiste. La vas a necesitar en primavera.')}
  await say('natalie','Una cosa más. El año que empezó a fallar el sello, mi padre mandó a construir casas nuevas para los guardias. En la colina. Lejos de las Goteras.');
  await say('natalie','Sabía que la ceniza iba a caer, Cam. Sabía dónde. Y movió a los suyos.');
  S.f.libroCaliz=1;hideText();save();
}

// ---------- 9. Melanie y su padre
async function a4c7(){
  await bg('corredor','noche');music('triste');
  await N('Esa misma noche, volviendo del archivo, Cam escucha voces en el pasillo de las habitaciones de invitados.');
  await say('edric','...Tu abuela ganó este torneo tres veces. Tu tía, dos. Tu madre lo habría ganado si no se hubiera casado conmigo.');
  await say('melanie','Mi madre lo ganó, padre. El año que me tuvo. Peleó embarazada de cinco meses. Me lo contó ella. Tú no estabas.');
  await say('edric','Estaba de servicio.');
  await say('melanie','Siempre estás de servicio. ¿Estabas de servicio en la Plaza de la Fuente? ¿Con un niño dormido en los brazos de su padre?');
  await N('Silencio. Un silencio largo, de hombre que se quedó sin órdenes.');
  await say('edric','Eso no es asunto de una cadete.');
  await say('melanie','Es asunto de una Ashcroft. Tú me enseñaste que el apellido lo es todo. Pues ese día el apellido arrestó a un inocente.');
  await N('Una puerta se cierra. Pasos firmes que se alejan. Después, desde la habitación de Melanie, un golpe contra la pared. Uno solo.');
  const i=await choose(['Tocar la puerta','Sentarse en el pasillo, del lado de afuera','Irse y dejarla sola']);
  if(i===0){aff('melanie',6);await say('melanie','(del otro lado) Si eres Drake, vete. Si eres Felix, vete más rápido.');await say('cam','Soy Drake.');await N('La puerta no se abre. Pero se escucha a Melanie sentarse en el suelo, apoyada en la madera, justo del otro lado.');await say('melanie','...Quédate ahí un rato. No entres. Solo quédate.')}
  if(i===1){aff('melanie',9);await N('Cam se sienta en el pasillo, con la espalda contra la pared. No dice nada. Después de un rato, por debajo de la puerta, aparece un pañuelo bordado con un halcón. Cam lo devuelve doblado. Vuelve a salir. Se lo queda.');S.f.melPanuelo=1}
  if(i===2){aff('melanie',2);await N('Cam se va. Al día siguiente, Melanie tiene los nudillos vendados y no dice nada. Nadie le pregunta.')}
  hideText();save();
}

// ---------- 10. La armería
async function a4c8(){
  await bg('corredor','noche');music('sigilo');
  await N('Faltan dos días para la semifinal. Felix entra al cuarto sin tocar, con la libreta abierta y la cara blanca.');
  await say('felix','El paquete de Crane. El largo, envuelto en cuero. Lo guardó en la armería de la Torre de Honor. Hay cuatro guardias. Pagados por los Crane, no por la academia.');
  await say('felix','Y Cam... el paquete gritaba. Bajito. Como un perro encerrado.');
  await say('cam','Voy a entrar.');
  await say('felix','Ya sé. Por eso traje esto. Bombas de humo. Las hice con el polvo de los pájaros de papel. No preguntes. Si te ven, las tiro.');
  if(S.f.mAwake)await say('mary','(desde la puerta) Y si las bombas no alcanzan, congelo las linternas. Nadie ve en la oscuridad. Ni los guardias de los Crane.');
  await N('La armería de la Torre de Honor. Pasillos de armaduras, estanterías de lanzas, linternas que giran. Hay que llegar a la vitrina del fondo sin que te vean, y salir por la ventana del otro lado.');
  await N('Escóndete en los huecos de las armaduras. Mira hacia dónde apuntan las linternas. Si te ven, vuelves al principio.');
  const caught=await sneak(SNEAK4,{
    goal:async()=>{sfx('seal');await N('La vitrina del fondo. Está abierta. Vacía. Dentro, el molde de una espada larga en el terciopelo. Y dos sellos en el cristal: un halcón y una mano abierta.')},
    caughtLine:n=>n===1?'«¿Quién anda ahí?» Una linterna gira. Cam vuelve a las sombras del principio antes de que lo vean bien.':'«¡Otra vez ese ruido!» Cam tiene que volver atrás.'
  });
  await bg('corredor','noche');music('misterio');
  if(caught===0){gainExp(40,'Armería sin ser visto');await N('Nadie vio nada. Ni una sombra. Felix anota algo en la libreta: «Cam: ladrón profesional. No contarle a su mamá».')}
  else gainExp(20,'Armería de la Torre de Honor');
  await say('cam','El halcón es el sello de los Ashcroft. La mano abierta es la Hermandad Pura. Alguien sacó de la academia algo que gritaba. Y lo firmaron las dos casas.');
  await say('felix','¿La familia de Melanie con la Hermandad? Cam... ¿se lo vas a decir?');
  const i=await choose(['«Sí. Mañana. Tiene derecho a saberlo.»','«Todavía no. Primero tengo que saber qué es.»','«Se lo digo a la directora.»']);
  S.f.armeria=['melanie','nadie','vale'][i];
  if(i===0){aff('melanie',4);await N('Al día siguiente, Melanie escucha todo sin pestañear. Después se va a entrenar sola. Cuatro horas. Le rompe la espada a dos muñecos de práctica.');await say('melanie','Gracias por decírmelo a la cara. Mi padre nunca lo hace.')}
  if(i===1){await N('Cam guarda el secreto. Le pesa más que la lanza.')}
  if(i===2){await say('vale','Una vitrina vacía con dos sellos. Bien. No hagas nada más, Drake. Eso no es una sugerencia.');await N('Vale lo dice tranquila. Pero esa noche hay luz en su despacho hasta el amanecer.')}
  hideText();save();
}

// ---------- 11. Semifinal contra Dorian
async function a4c9(){
  await bg('arena','gold');music('torneo');
  await N('Semifinal. La Arena de la Luna llena hasta los escalones del techo. En el palco, Lord Ashcroft. Al lado, sin que nadie lo invitara, un hombre de pelo blanco con un anillo de la casa Crane.');
  await N('Melanie ganó la primera semifinal en cuatro asaltos. Ya espera en la final. Ahora le toca a Cam.');
  await say('heraldo','¡Regla de la Luna: a tiempo! ¡Diez asaltos! Si nadie cae, ganan los jueces: ¡gana quien tenga más vida!');
  await say('dorian','Drake. Te voy a ganar con educación. Delante de tu madre y de tu hermanita. Para que vean cómo pelea un apellido limpio.');
  if(S.f.a4dorianBurla)await say('dorian','Y la plata falsa de mi apellido te la voy a cobrar asalto por asalto.');
  await fightUntilWin({foe:'dorian',turnLimit:10,music:'duelo',rule:'A tiempo: diez asaltos. Si nadie cae, ganan los jueces: gana quien tenga más vida.',intro:'¡Dorian Crane saluda al palco y desenvaina!'},'Los jueces le dan la ronda a Dorian. El público abuchea. «Repetición», dice la directora desde el palco. Nadie se atreve a contradecirla.');
  await say('dorian','...No. No, no, no. Esto no estaba... Él dijo que...');
  await N('Dorian mira al palco. Al hombre de pelo blanco. El hombre se levanta y se va sin mirarlo.');
  await say('dorian','Te crees que ganaste, Drake. No tienes idea de lo que viene. Nadie de tu barrio va a beber de esa copa. Nadie.');
  await N('Dorian sale de la arena por el túnel de los perdedores. Lleva algo debajo de la capa. Algo largo. Envuelto en cuero.');
  hideText();save();
}

// ---------- 12. El Portador de Ceniza
async function a4c10(){
  await bg('arena_luna');music('tension');
  await N('Esa noche, la víspera de la final. La arena está vacía, iluminada por la luna llena. Cam vino a mirar el lugar donde va a pelear mañana. No es el único.');
  await N('En el centro de la arena, Dorian Crane. Arrodillado. Con una espada larga clavada en la arena delante de él. La hoja es gris. Respira. Gotea polvo.');
  await say('dorian','La Hermandad me la dio. Dicen que la forjaron con un pedazo de la Grieta. Que un Crane con esto no pierde. Que nadie de las Goteras va a ganar el Cáliz. Nunca.');
  await say('dorian','La agarré, Drake. Y ya no la puedo soltar.');
  await N('La espada se le mete por los brazos. Venas grises. Los ojos de Dorian se apagan. Lo que se pone de pie ya no es Dorian. Es la espada usando su cuerpo.');
  if(S.f.armeria==='melanie'||S.f.armeria==='vale')await N('Detrás de Cam se escuchan pasos. Llegan todos. La directora los mandó a vigilar la arena esta noche.');
  else await N('Detrás de Cam se escuchan pasos. Llegan todos. Felix fue a buscarlos corriendo cuando vio a Cam salir del cuarto.');
  await say('melanie','La espada de la vitrina. La de los dos sellos. Esa es la que mi padre... ¿mi padre le dio eso a un chico?');
  await say('cam','No sé quién se la dio. Pero sé quién se la va a quitar.');
  await say('melanie','Los dos. Mañana peleamos entre nosotros. Esta noche peleamos juntos. Duelo limpio después.');
  await fightUntilWin({foe:'portador',allies:a4team(3),atkMul:.92,music:'jefe4',intro:'¡El Portador de Ceniza levanta la Hoja del Hambre! La arena entera se llena de polvo gris.',
    onHalf:async()=>{
      await N('La hoja golpea a Melanie. La tira contra el muro de la arena. La espada de los Ashcroft sale volando.');
      await say('melanie','...No. No me voy a quedar en el piso. No delante de él. No delante de ti.');
      await N('Melanie se levanta sin espada. Se le encienden las manos. Una luz plateada, blanca, filosa. La luz toma forma: un halcón enorme de hielo y acero, con las alas abiertas.');
      await say('melanie','Mi abuela tenía esto. Dicen que se perdió en la familia hace dos generaciones. Por lo visto se perdió hasta que alguien me hizo enojar lo suficiente.');
      S.f.melAwake=1;flash();sfx('big');shake();
      await N('Melanie despertó el Halcón de Plata. Sus ataques en equipo ahora son mucho más fuertes.');
    }},'La espada gris le chupa el aire a Cam. Alice lo levanta con las dos manos. «Otra vez. Está más débil que antes. Lo noto.»');
  await N('La Hoja del Hambre se parte en dos. El polvo gris se dispersa con el viento. Dorian cae en la arena, pálido, respirando. Vivo.');
  await say('alice','Está vivo. La espada le comió un año de fuerza, pero está vivo. Va a necesitar tiempo. Y una cama lejos de su familia.');
  hideText();save();
}

// ---------- 13. La confesión de Edric Ashcroft
async function a4n5(){
  await bg('arena_luna');music('triste');
  await N('Las gradas no están vacías. En el palco, desde el principio, mirándolo todo, está Lord Edric Ashcroft. Baja despacio. Recoge la espada de su hija. Se la devuelve.');
  await say('edric','El rey me prometió devolverle a la casa Ashcroft el mando de la Guardia Real. Si mi hija encabezaba la delegación de Solmira. Si el hijo de Aldric Drake no llegaba al Coliseo.');
  await say('edric','No le importa el torneo. No le importa el Cáliz. No quiere a un Drake cerca del palacio. Eso es todo.');
  await say('edric','La Hermandad hizo el resto. Yo puse mi sello en el paquete para que lo dejaran entrar a la academia. No pregunté qué había adentro. Nunca pregunto. Me entrenaron para no preguntar.');
  await say('melanie','...Igual que en la Plaza de la Fuente.');
  await say('edric','Igual que en la Plaza de la Fuente.');
  await N('Lord Ashcroft se da vuelta hacia Cam. Por primera vez, lo mira a los ojos.');
  await say('edric','Tu padre me pidió una sola cosa, ese día. Con las manos atadas. Me pidió que llevara al niño a su casa. Que no lo dejara en la plaza.');
  await say('edric','Te llevé yo. En brazos. Hasta la puerta de tu madre. No se lo dije nunca a nadie. Ni a mi hija.');
  const i=await choose(['«Gracias. Por eso. Solo por eso.»','«Eso no te perdona nada.»','No decir nada']);
  if(i===0){S.f.edric='gracias';await N('Lord Ashcroft cierra los ojos. Asiente una vez. Como un soldado que recibe una orden que no esperaba.')}
  if(i===1){S.f.edric='no';await say('edric','No. No me perdona nada. Tampoco lo pedí.')}
  if(i===2){S.f.edric='nada';await N('Cam no dice nada. El viento levanta polvo gris de la arena y se lo lleva.')}
  await N('Entonces llega la directora. No corre. La directora Vale nunca corre. Pero llega con la capa abierta y las manos encendidas de luz violeta.');
  await say('vale','Lord Ashcroft. Queda expulsado de los terrenos de Solmira. Si mañana lo veo en el palco, lo saco yo. Y no por la puerta.');
  await say('edric','Melanie. Mañana gana. Por la casa.');
  await say('melanie','No, padre. Mañana gano por mí. Mi nombre es mío.');
  aff('melanie',10);S.f.melNombre=1;hideText();save();
}

// ---------- 14. La víspera
async function a4c11(){
  await bg('feria');music('cuarto');
  await N('Es tarde. Mañana es la final. Cam camina por el parque del festival. Los faroles se están apagando uno por uno.');
  await N('En la ventana de la enfermería, hay una niña con un sombrero de paja pegada al vidrio. Lo saluda con las dos manos.');
  await say('yvel','(a través del vidrio) ¡MAÑANA! ¡GANA! ¡O NO! ¡PERO GANA!');
  await N('Después dibuja con tiza en el vidrio: un corazón, un palito con una lanza y una niña con sombrero. Al lado, una copa.');
  const i=await choose(['Dibujar una copa más grande en el lado de afuera','Hacerle un saludo militar','Pegar la frente al vidrio']);
  if(i===0){await N('Cam dibuja la copa en el lado de afuera, encima de la de ella. Yvel se ríe tanto que tose. Pero sigue riendo.')}
  if(i===1){await N('Yvel le devuelve el saludo militar. Con la mano equivocada. La madre de Cam, detrás de ella, se lo corrige. Las dos se ríen.')}
  if(i===2){await N('Yvel pega la frente del otro lado. El vidrio está tibio. Se quedan así hasta que la madre de Cam la manda a dormir.')}
  await N('En el muro del Patio de Armas, sentada sola, está Melanie. Afila la espada que su padre le devolvió.');
  await say('melanie','No puedo dormir. Tú tampoco. Siéntate. Pero no me hables del torneo.');
  await say('melanie','...Dorian va a estar bien, dice Alice. A mi padre lo expulsaron. Y yo, por primera vez en mi vida, mañana no peleo para nadie.');
  await say('melanie','Es aterrador, Drake. No sé cómo se pelea así.');
  const j=await choose(['«Igual que contra mí en el patio. Con rabia y con ganas.»','«Pelea para divertirte. Aunque sea una vez.»','«Pelea para ganarme. Es lo único que te pido.»']);
  if(j===0){aff('melanie',6);await say('melanie','Con rabia sé. Las ganas son nuevas. Veré.')}
  if(j===1){aff('melanie',8);await say('melanie','¿Divertirme? ¿Peleando? ...Mi abuela decía eso. Mi padre decía que era una blasfemia.')}
  if(j===2){aff('melanie',7);await say('melanie','Arrogante. Hasta el final. ...Me alegra que no cambies. Es lo único fijo esta semana.')}
  S.f.vispera4=1;hideText();save();
}

// ---------- 15. La final
async function a4c12(){
  await bg('arena','gold');music('epico');
  await N('El último día del Festival de Verano. Esta noche sale la Luna de Hielo. La Arena de la Luna tiene más gente que nunca. Están los de la Clase de Honor. Están los de la Criba. Está el Barrio de las Goteras entero, que vino caminando.');
  await N('En la primera fila, con su sombrero de paja enorme, al lado de Alice, está Yvel. La madre de Cam le sostiene el cartel. Ahora dice: «DRAKE Y ASHCROFT». Lo corrigió Melanie esa mañana.');
  await say('heraldo','¡Final del Torneo de la Luna de Hielo! ¡Regla de la Luna: duelo de honor! ¡Sin pociones! ¡Solo lo que traigas puesto!');
  await say('heraldo','¡Cam Drake, de la Criba! ¡Contra Melanie Ashcroft, de la casa Ashcroft!');
  await say('melanie','De la casa Ashcroft no. Melanie. Solo Melanie.');
  await say('melanie','Duelo limpio, Drake. Si me dejas ganar, te mato.');
  await say('cam','Duelo limpio.');
  heal();
  await fightUntilWin({foe:'melfinal',noPot:true,music:'combate4',rule:'Duelo de honor: sin pociones. Solo la lanza y lo que tengas dentro.',intro:'¡Melanie Ashcroft abre las alas del Halcón de Plata!'},'Melanie te tiende la mano. «Levántate. No quiero ganar así. Otra vez, desde el principio.»');
  await N('La lanza de Cam toca el cuello de Melanie. Se queda ahí. Un dedo de distancia.');
  await say('melanie','...Ganaste. Limpio.');
  await N('Silencio en la arena. Y entonces Melanie se ríe. Por primera vez, delante de todo el mundo, una carcajada de verdad, con la cabeza para atrás.');
  await say('melanie','¡Me divertí! ¡Perdí y me divertí! ¡Abuela, me divertí!');
  await say('yvel','¡¡¡GANÓ MI HERMANOOO!!!');
  await N('La arena explota. El Barrio de las Goteras canta. La Clase de Honor aplaude, algunos con ganas. Brannoc llora con un helado en la mano.');
  gainExp(60,'Campeón del Torneo de la Luna de Hielo');
  S.f.campeon4=1;hideText();save();
}

// ---------- 16. Bajo la Luna de Hielo
async function a4n6(){
  await bg('arena_luna');music('romance');
  await N('Esa noche, la arena vacía. La Luna de Hielo sale enorme, azul, del tamaño de media muralla. Melanie está sentada en el centro, donde pelearon. Tiene la cinta azul de la final en las manos.');
  await say('melanie','La guardé. La cinta. Me la cortaste tú. Es la primera que pierdo que no me da vergüenza.');
  await say('melanie','Drake. Te voy a decir algo, y te lo voy a decir como un duelo: de frente y una sola vez.');
  await say('melanie','Me gustas. Desde el examen de ingreso. Desde que me ganaste con una lanza rota con alambre. Odio que sea así. Pero es así.');
  const r=await choose(['«Tú también me gustas. Solo tú.»','«Me gustas, Melanie. Pero todavía no sé qué siento por todas. No te quiero mentir.»','«¿Me lo estás declarando o me estás retando a duelo? No sé si sacar la lanza.»','«Eres muy importante para mí, Melanie. Como amiga.»']);
  S.f.rtMelanie=['unica','abierta','broma','amiga'][r];
  if(r<3){aff('melanie',12);save();await kissScene('melanie',S.f.rtMelanie)}
  else{aff('melanie',4);await say('melanie','...Bien. Lo prefiero a una mentira. Las Ashcroft sabemos perder. Hoy aprendí.');await N('Melanie se pone de pie, le pone la cinta azul en la mano y se va. No mira para atrás. Pero camina más despacio de lo normal.')}
  hideText();save();
}

// ---------- 17. La delegación
async function a4c13(){
  await bg('despacho','gold');music('palacio');
  await N('A la mañana siguiente, en el despacho de la directora. Un mapa enorme del reino cubre toda la mesa.');
  await say('vale','La delegación de Solmira para el Gran Torneo de las Escuelas. Capitán: Cam Drake. Segunda: Melanie Ashcroft. Y la regla dice que el capitán elige un tercer integrante. De cualquier curso.');
  await say('vale','Antes de que elijas, mira contra quién vas.');
  await N('Vale pone cuatro figuras de plomo sobre el mapa.');
  await say('vale','El Colegio de la Orden, en la capital. Alumnos de la Luz. Los entrena la misma Orden que te quiso quemar en el Pabellón de Cristal.');
  await say('vale','La Escuela de Runas de Vael-Nor, en las montañas del norte. Los gemelos son de ahí. Escriben hechizos en la piel.');
  await say('vale','La Academia Naval de Puerto Bruma, en la costa. Pelean sobre agua. Nunca perdieron un combate en un barco.');
  await say('vale','Y el Instituto Real de la Capital. Los hijos de la corte. Ganan desde hace tres años. Y siempre renuncian al Favor.');
  await say('vale','El torneo es en el Coliseo Real. En el patio del palacio, Drake. En la casa del rey.');
  const opts=['mary','vanessa','alice','stephanie','felix'];if(S.f.natRespeto||S.f.natTregua)opts.push('natalie');
  const nm={mary:'Mary',vanessa:'Vanessa',alice:'Alice',stephanie:'la princesa Stephanie',felix:'Felix',natalie:'Natalie'};
  const i=await choose(opts.map(k=>'Elegir a '+nm[k]));
  const k=opts[i];S.f.tercera=k;aff(k,8);
  const L={mary:['mary','Me elegiste. Bien. Voy a congelar el Coliseo entero si hace falta. El rey también tiene que responderme algo.'],vanessa:['vanessa','¿Una semivampira en el patio del rey? Drake, eres un genio o estás loco. Me encanta.'],alice:['alice','La Orden va a pelear contra su propia santa. Delante del pueblo. Me parece la mejor predicación del año.'],stephanie:['stephanie','¡Al palacio! ¡A mi casa! ¡Con mi cuaderno! Cam, esto va a ser el mejor capítulo de todos. Y el más peligroso. Pero sobre todo el mejor.'],felix:['felix','¿Yo? ¿En serio? Cam, yo peleo con bombas de humo y pájaros de papel. ...Está bien. Voy a necesitar muchos pájaros.'],natalie:['natalie','Al palacio, con un Drake. Mi padre va a romper un vaso. Espero que sea uno caro.']};
  await say(L[k][0],L[k][1]);
  await say('melanie','Bien elegido, capitán. No se lo digas a nadie, pero me gusta como suena eso. «Capitán.»');
  hideText();save();
}

// ---------- 17b. Odile en el pasillo
async function a4o2(){
  await bg('corredor','gold');music('cuarto');
  await N('Al salir del despacho, alguien espera apoyada en la pared del pasillo, con un libro de reglamentos abierto y una ceja levantada.');
  await say('odile','Capitán Drake. Suena raro. Ya me voy a acostumbrar.');
  await say('odile','El reglamento del Gran Torneo permite un integrante de reserva por escuela. Tiene que ser de último año. Y tiene que pedirlo él mismo.');
  await say('odile','Lo pedí esta mañana. La directora dijo que sí antes de que terminara la frase. Así que voy con ustedes. De reserva. Una Fenwick, de reserva. Mi madre se va a desmayar.');
  S.f.odileDeleg=1;
  const i=await choose(['«Me alegra. De verdad. Vas a ser la mejor reserva del reino.»','«¿Lo haces por el torneo, o por la guardia que te debo?»','«Avísale a tu madre que se siente antes de leer la carta.»']);
  if(i===0){aff('odile',8);await say('odile','La mejor reserva del reino. Lo voy a poner en mi retrato de la escalera. Al lado de «tres veces campeona».')}
  if(i===1){aff('odile',10);await N('Odile cierra el libro. Por primera vez no tiene una respuesta lista.');await say('odile','...Por las dos cosas. Y por una tercera que todavía no tiene nombre. Cuando lo tenga, te lo digo.')}
  if(i===2){aff('odile',7);await say('odile','Ya se lo escribí. Dos veces. La primera la rompí porque se notaba que estaba contenta.')}
  await N('Odile se va por el pasillo. A mitad de camino se da vuelta, como si fuera a decir algo más. No lo dice. Pero sonríe.');
  hideText();save();
}

// ---------- 18. La despedida
async function a4n7(){
  await bg('porton','gold');music('ciudad');
  await N('El portón de la academia. La carreta del correo espera. Yvel tiene la cara más pálida que cuando llegó, y los ojos más brillantes.');
  await say('yvel','Lo vi todo. Lo vi todo, hermano. Le ganaste al gigante y a los gemelos y al de la espada fea y a la chica del halcón. Y a la espada que gritaba. Felix me lo contó.');
  await say('yvel','En primavera voy a ir a la capital a verte. Mamá dice que no. Pero mamá también dijo que no a esta vez.');
  await say('mama','(con una media sonrisa) Esta vez le dije que no y aquí estamos.');
  await say('alice','Voy a ir a verla cada domingo, Cam. Al barrio. Mi luz la va a sostener. Hasta la primavera. Te lo prometo como Alice, no como santa.');
  aff('alice',4);
  const i=await choose(['«Yvel. Te traigo la copa. Entera.»','«Cuida a mamá. Ese es tu trabajo hasta que vuelva.»','Darle la cinta azul de la final']);
  if(i===0){await say('yvel','No quiero la copa entera. Quiero un sorbo. Y que tú la levantes. Así lo vemos todos.')}
  if(i===1){await say('yvel','Ya la cuido. Siempre la cuido. ¡Le escondo las cartas de los acreedores! ...Ups.');await say('mama','¡Yvel!')}
  if(i===2){S.f.cintaYvel=1;await N('Yvel se ata la cinta azul en la muñeca. Se la mira como si fuera una pulsera de reina.');await say('yvel','No me la voy a quitar hasta la primavera. Ni para bañarme. ...Bueno, para bañarme sí.')}
  await N('La carreta se va. Yvel saca la mano por la ventana hasta que el camino da la vuelta.');
  await N('Esta vez no tose. O, si tose, ya está demasiado lejos para que se vea.');
  hideText();save();
}

// ---------- 19. Epílogo
async function a4c14(){
  await bg('salon','noche');music('misterio');
  await black(['Esa misma semana. El palacio real. La capital.']);
  await N('Una sala de techos altos. Un trono. Un rey de pelo gris, con la corona en la mesa y no en la cabeza, lee una lista de cinco escuelas. La lista de Solmira tiene tres nombres.');
  await N('«Capitán: Cam Drake.»');
  await N('El rey arruga la hoja. Despacio. Con una sola mano.');
  await N('«Que venga. El Coliseo es mi casa.»');
  await black(['Y más lejos. Mucho más lejos.','Dentro de la Grieta.']);
  await bg('limbo_solos');music('misterio');
  await N('Un atardecer rojo que no termina. Dos figuras sentadas sobre nada, frente a una puerta que todavía no existe. Una mujer de pelo rosa oscuro. Un hombre con olor a tormenta.');
  await N('«Tu hijo viene en primavera.»');
  await N('«Entonces hay que tener la puerta lista.»');
  await black(['FIN DEL ACTO 4','Continuará · Acto 5'],'big',1);
  const a=S.aff;
  const rm={unica:'Le dijiste a Melanie «solo tú».',abierta:'Melanie sabe que todavía no has elegido.',broma:'Melanie te besó en la arena. Lo llamó empate.',amiga:'Melanie te ve como un amigo, por ahora.'}[S.f.rtMelanie]||'';
  const nm={mary:'Mary',vanessa:'Vanessa',alice:'Alice',stephanie:'Stephanie',felix:'Felix',natalie:'Natalie'};
  await black([`Nivel de Cam: ${S.lv}`,`Melanie ♥ ${a.melanie}   ·   Alice ♥ ${a.alice}   ·   Natalie ♥ ${a.natalie||0}   ·   Mary ♥ ${a.mary}`,`Vanessa ♥ ${a.vanessa}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Odile ♥ ${a.odile||0}   ·   Felix ★ ${a.felix||0}`,S.f.odileDeleg?'Odile Fenwick va con la delegación, de reserva.':'',S.f.melAwake?'Melanie despertó el Halcón de Plata':'',rm,S.f.tercera?`Delegación de Solmira: Cam, Melanie y ${nm[S.f.tercera]}`:'','Tus decisiones del Acto 4 se recuerdan en el Acto 5.'],'',1);
}

const ACT4=[a4c0,a4c1,a4n1,a4c2,a4ft1,a4c3,a4c3b,a4n2,a4n2b,a4c4,a4n3,a4o1,a4ft2,a4c5,a4n4,a4c6,a4c7,a4ft3,a4c8,a4c9,a4c10,a4n5,a4ft4,a4c11,a4c12,a4n6,a4c13,a4o2,a4n7,a4c14];


// ================= ACTO 5: Los secretos del reino =================

// ================= ACTO 5 · LOS SECRETOS DEL REINO =================
Object.assign(CH,{
  rey:{n:'El rey',c:'#e6d2a0',img:'rey'},
  crane:{n:'Lord Ambrose Crane',c:'#c8ccd8',img:'crane'},
  rhys:{n:'Rhys Marrow',c:'#f2c14e',img:'rhys'},
  nerea:{n:'Nerea Brine',c:'#5fe0d8',img:'nerea'},
  saga:{n:'Saga Runeholt',c:'#9fe8b0',img:'saga'},
  lys:{n:'Hermana Lys Aurel',c:'#ffe7a0',img:'lys'},
  aldric:{n:'Aldric Drake',c:'#9fc8ff',img:'aldric'},
  duque:{n:'Duque de Marrow',c:'#e6c27a',img:'noble'},
  madre:{n:'Mamá',c:'#e8d9c4',img:'mama'}
});
Object.assign(LOOK,{
  crane:{skin:'#e8d0bc',hair:'#eef0f6',hair2:'#a8b0c8',style:'short',top:'#3a3a4a',top2:'#2a2a38',chest:'#c8ccd8',sleeve:'#3a3a4a',legs:'#22222e',belt:'#f2c14e',cape:'#1a1a24',boot:'#121018',wpn:'staff',eye:'#6a6a8a'},
  rhys:{skin:'#f2d4b8',hair:'#e8c86a',hair2:'#fff0a0',style:'short',top:'#f4f0e6',top2:'#d8d0bc',chest:'#b01818',sleeve:'#f4f0e6',legs:'#3a1a1a',belt:'#f2c14e',cape:'#b01818',boot:'#1a1010',wpn:'sword',eye:'#3a5a9a'},
  nerea:{skin:'#d8a882',hair:'#3fd8d0',hair2:'#9ff8f0',style:'pony',top:'#f4f0e6',top2:'#2a5a8a',chest:'#2a5a8a',sleeve:'#f4f0e6',legs:'#1a3a5a',belt:'#f2c14e',boot:'#d8a882',wpn:'sword',eye:'#1a6a6a',ribbon:'#f2c14e'},
  saga:{skin:'#f0d4bc',hair:'#2a6a4a',hair2:'#7ad0a0',style:'long',top:'#e8e0c8',top2:'#c8bca0',sleeve:'#2a6a4a',belt:'#9fe8b0',chest:'#3a8a5a',legs:'#2a3a30',boot:'#121018',wpn:'staff',eye:'#2a8a5a'},
  lys:{skin:'#f6dcc8',hair:'#f2e6a0',style:'veil',veil:'#ffffff',top:'#ffffff',top2:'#e8e0d0',dress:'#ffffff',dress2:'#e8e0d0',trim:'#f2c14e',wpn:'staff',eye:'#f2c14e'},
  greyF:{skin:'#e0d0c4',hair:'#c8ccd8',hair2:'#8a90a8',style:'short',top:'#2a2a38',top2:'#1e1e2a',chest:'#eef0f6',sleeve:'#2a2a38',legs:'#1e1e2a',belt:'#eef0f6',cape:'#141420',boot:'#121018',wpn:'staff',eye:'#8a8aa8'}
});
function solNegroArt(big){const c=mk(big?96:72,big?96:72),p=P(c),R=big?40:30,cx=c.width/2,cy=c.height/2;
  for(let k=0;k<12;k++){const a=k*Math.PI/6,a2=a+.18,r2=R+(big?16:12);p.p([[cx+Math.cos(a)*R*.8,cy+Math.sin(a)*R*.8],[cx+Math.cos(a+.09)*r2,cy+Math.sin(a+.09)*r2],[cx+Math.cos(a2)*R*.8,cy+Math.sin(a2)*R*.8]],k%2?'#5a2a8a':'#2a1438')}
  p.e(cx,cy,R,R,'#160b22');p.e(cx,cy,R-3,R-3,'#24123a');p.e(cx,cy-2,R-8,R-9,'#2e1848');
  // cara de hombre viejo
  const ey=cy-R*.18;p.r(cx-R*.42,ey,R*.26,3,'#ff3550');p.r(cx+R*.16,ey,R*.26,3,'#ff3550');p.d(cx-R*.3,ey+1,'#fff');p.d(cx+R*.28,ey+1,'#fff');
  p.r(cx-R*.32,cy+R*.32,R*.64,2,'#b06aff');p.r(cx-R*.5,ey-6,R*.3,2,'#a8b0c8');p.r(cx+R*.2,ey-6,R*.3,2,'#a8b0c8');
  if(big)for(let k=0;k<8;k++){const a=k*Math.PI/4;p.l(cx+Math.cos(a)*R*.55,cy+Math.sin(a)*R*.55,cx+Math.cos(a)*R*.95,cy+Math.sin(a)*R*.95,'#b06aff')}
  return outline(c,'#05030a')}
Object.assign(FOES,{
  marino:{n:'Nerea Brine y sus marinos',hp:320,atk:34,def:13,exp:200,spr:'nerea',sc:2.6,human:1,fem:1,tier:'duel',bigN:'Ola de Puerto Bruma',moves:[
    {n:'Sable de proa',pow:1.1,acc:93,w:5},{n:'Red de pesca',fx:{st:'accDown',ch:70},w:2},{n:'Arpón',pow:1.7,acc:76,fx:{st:'bleed',ch:30},w:2},{n:'Grito de abordaje',buff:'atk',w:1}]},
  saga:{n:'Saga Runeholt',hp:320,atk:33,def:13,exp:210,spr:'saga',sc:2.6,human:1,fem:1,weak:'fis',tier:'duel',bigN:'Runa Mayor',moves:[
    {n:'Trazo de runa',pow:1,acc:94,w:5},{n:'Runa de hielo',pow:.9,acc:90,fx:{st:'accDown',ch:50},w:2},{n:'Runa que muerde',pow:1.5,acc:80,fx:{st:'bleed',ch:30},w:2}]},
  centinela5:{n:'Centinela de Ceniza',hp:200,atk:33,def:15,exp:60,spr:'centinela',sc:2.4,weak:'mag',tier:'common',moves:[
    {n:'Puño de ceniza',pow:1.1,acc:90,w:5},{n:'Lluvia gris',pow:1.4,acc:80,fx:{st:'bleed',ch:30},w:2},{n:'Grito de la Grieta',fx:{st:'atkDown',ch:70},w:2}]},
  centinelas3:{n:'Tres Centinelas de Ceniza',hp:260,atk:34,def:15,exp:120,spr:'centinela',sc:2.4,weak:'mag',tier:'elite',moves:[
    {n:'Puños de ceniza',pow:.6,acc:90,hits:2,w:5},{n:'Lluvia gris',pow:1.4,acc:80,fx:{st:'bleed',ch:30},w:2},{n:'Grito de la Grieta',fx:{st:'atkDown',ch:70},w:2}]},
  lys:{n:'Hermana Lys Aurel',hp:340,atk:34,def:14,exp:230,spr:'lys',sc:2.6,human:1,fem:1,tier:'duel',bigN:'Juicio Vendado',moves:[
    {n:'Bastón de luz',pow:1.05,acc:95,w:5},{n:'Vela que ciega',fx:{st:'accDown',ch:70},w:2},{n:'Sentencia',pow:1.7,acc:78,w:2},{n:'Oración',buff:'atk',w:1}]},
  rhys:{n:'Rhys Marrow',hp:380,atk:36,def:16,exp:300,spr:'rhys',sc:2.6,human:1,tier:'duel',bigN:'Corte del Heredero',moves:[
    {n:'Estocada Marrow',pow:1.1,acc:95,w:5},{n:'Parada perfecta',fx:{st:'atkDown',ch:70},w:2},{n:'Tajo cruzado',pow:.7,acc:90,hits:2,w:2},{n:'Herencia',buff:'atk',w:1}]},
  crane1:{n:'Lord Crane, el Sol Negro',hp:1400,atk:38,def:16,exp:0,spr:'crane',sc:3,human:1,demon:1,tier:'boss',bigN:'Sol de Ceniza',moves:[
    {n:'Mano de ceniza',pow:1.1,acc:92,fx:{st:'bleed',ch:30},w:5},{n:'Lluvia de hollín',pow:.55,acc:88,hits:3,w:2},{n:'Mirada gris',fx:{st:'atkDown',ch:70},w:2},{n:'Beber la luz',pow:.9,acc:90,drainPm:8,w:2}]},
  grey5:{n:'Profesor Lucan Grey',hp:420,atk:36,def:15,exp:200,spr:'greyF',sc:2.6,human:1,tier:'elite',moves:[
    {n:'Examen sorpresa',pow:1.1,acc:93,w:5},{n:'Tiza de ceniza',fx:{st:'accDown',ch:70},w:2},{n:'Suspenso',pow:1.6,acc:78,fx:{st:'stun',ch:25},w:2}]},
  crane2:{n:'Lord Crane, el Sol Negro',hp:1400,atk:38,def:16,exp:0,spr:'crane',sc:3,human:1,demon:1,weak:'mag',tier:'boss',bigN:'Sol de Ceniza',moves:[
    {n:'Mano de ceniza',pow:1.1,acc:92,fx:{st:'bleed',ch:30},w:5},{n:'Lluvia de hollín',pow:.55,acc:88,hits:3,w:2},{n:'Mirada gris',fx:{st:'atkDown',ch:70},w:2},{n:'Caída del linaje',pow:2,acc:72,w:2}]},
  cranesol:{n:'El Sol Negro',hp:1600,atk:40,def:16,exp:900,spr:'solnegro2',sc:1.4,demon:1,weak:'mag',tier:'boss',bigN:'Noche Eterna',moves:[
    {n:'Llamarada gris',pow:1.1,acc:92,fx:{st:'bleed',ch:30},w:5},{n:'Eclipse falso',fx:{st:'accDown',ch:70},w:2},{n:'Mil cenizas',pow:.5,acc:88,hits:3,w:2},{n:'Corona negra',pow:1.8,acc:76,w:2}]}
});
SPR.solnegro=[solNegroArt(false)];SPR.solnegro2=[solNegroArt(true)];
Object.assign(TIER,{marino:'duel',saga:'duel',lys:'duel',rhys:'duel',centinela5:'common',crane1:'boss',centinelas3:'elite',grey5:'elite',crane2:'boss',cranesol:'boss'});

// ---------- escena especial animada (como el recuerdo de la Dama): una ilustración, cámara por fases, luz y partículas
// o.look: [[x,y,zoom],...] por línea de black(); o.parts: 'petal'|'gold'|'ember'|'ash'; o.rays: {p:[x,y],from}; o.tint(ph); o.crack: fase en que la ceniza se rompe en oro
function escenaFondo(src,o={}){
  const W=1280,H=720,c=document.createElement('canvas');c.id='mem';c.width=W;c.height=H;
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:#000';
  const blk=$('#blk');blk.before(c);const oldBg=blk.style.background,oldSh=blk.style.textShadow;
  blk.style.background='transparent';blk.style.textShadow='0 2px 3px #000,0 0 14px #000,0 0 28px #000';
  const x=c.getContext('2d'),im=new Image();let ok=false;im.onload=()=>{ok=true};im.src=`assets/${src}.jpg`;
  // seq: [[fase,imagen],...] cambia de ilustración en esa fase, con fundido
  const SQ=(o.seq||[]).map(([f,s0])=>{const q={f,im:new Image(),ok:false,a:0};q.im.onload=()=>{q.ok=true};q.im.src=`assets/${s0}.jpg`;return q});
  const LK=o.look||[[640,360,1.1]],st={ph:0,ti:0,t:0,flash:0,crack:0,end:false,parts:[]};
  const pc={petal:['255,214,90','255,150,190','255,240,200'],gold:['255,220,120','255,250,210','255,180,60'],ember:['255,150,90','255,200,120'],ash:['180,176,190','120,116,130']}[o.parts||'gold'];
  for(let k=0;k<(o.nParts||60);k++)st.parts.push({x:Math.random()*W,y:Math.random()*H,s:.3+Math.random()*1.1,r:1.5+Math.random()*3,c:pc[k%pc.length],w:Math.random()*6});
  const cracks=[];if(o.crack!=null){for(let k=0;k<14;k++){let a=Math.random()*7,px=640,py=360;const seg=[[px,py]];for(let j=0;j<7;j++){a+=(Math.random()-.5)*.9;px+=Math.cos(a)*rnd(40,90);py+=Math.sin(a)*rnd(30,70);seg.push([px,py])}cracks.push(seg)}}
  const ease=(a,b,k)=>a+(b-a)*Math.min(1,Math.max(0,k));let cx=LK[0][0],cy=LK[0][1],zoom=LK[0][2],shk=0;
  const glow=(p,r,col,a)=>{if(a<=0)return;x.save();x.globalCompositeOperation='lighter';const g=x.createRadialGradient(p[0],p[1],0,p[0],p[1],r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(p[0]-r,p[1]-r,r*2,r*2);x.restore()};
  function frame(dt){st.t+=dt;st.ti+=dt;const t=st.t,ph=Math.min(st.ph,LK.length-1),L=LK[ph];
    cx=ease(cx,L[0]+Math.sin(t*.6)*10,dt*1.2);cy=ease(cy,L[1]+Math.sin(t*.9)*6,dt*1.1);zoom=ease(zoom,L[2]+Math.sin(t*.45)*.01,dt*.8);if(shk>0)shk=Math.max(0,shk-dt*16);
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,W,H);
    const zx=zoom,hw=W/2/zx+14,hh=H/2/zx+14;cx=Math.min(W-hw,Math.max(hw,cx));cy=Math.min(H-hh,Math.max(hh,cy));
    x.setTransform(zx,0,0,zx,W/2-cx*zx+(Math.random()-.5)*shk,H/2-cy*zx+(Math.random()-.5)*shk);
    const ashy=o.crack!=null&&st.crack<1;
    if(ok){if(ashy){x.filter=`grayscale(${.75*(1-st.crack)}) brightness(${.82+.18*st.crack})`;x.drawImage(im,0,0,W,H);x.filter='none'}else x.drawImage(im,0,0,W,H)}
    for(const q of SQ){if(st.ph>=q.f)q.a=Math.min(1,q.a+dt*1.4);if(q.ok&&q.a>0){x.globalAlpha=q.a;x.drawImage(q.im,0,0,W,H);x.globalAlpha=1}}
    // rayos de sol
    if(o.rays&&ph>=o.rays.from){const a=Math.min(1,(ph>o.rays.from?1:0)+st.ti/1.6),[sx,sy]=o.rays.p;x.save();x.globalCompositeOperation='lighter';
      for(let k=0;k<12;k++){const an=k/12*Math.PI*2+t*.12;x.fillStyle=`rgba(255,226,140,${.07*a})`;x.beginPath();x.moveTo(sx,sy);x.lineTo(sx+Math.cos(an-.07)*1500,sy+Math.sin(an-.07)*1500);x.lineTo(sx+Math.cos(an+.07)*1500,sy+Math.sin(an+.07)*1500);x.fill()}
      x.restore();glow(o.rays.p,300+Math.sin(t*3)*20,'255,230,150',.55*a)}
    for(const g of o.glow||[])if(ph>=(g.from||0)&&ph<=(g.to==null?99:g.to))glow(g.p,g.r+Math.sin(t*(g.sp||4))*g.r*.1,g.col,g.a);
    // la ceniza se rompe en grietas de oro
    if(o.crack!=null&&st.ph>=o.crack){st.crack=Math.min(1.2,st.crack+dt*.55);const k=Math.min(1,st.crack);x.save();x.globalCompositeOperation='lighter';x.lineCap='round';
      for(const seg of cracks){const n=Math.floor(seg.length*k);x.beginPath();x.moveTo(seg[0][0],seg[0][1]);for(let j=1;j<n;j++)x.lineTo(seg[j][0],seg[j][1]);x.strokeStyle=`rgba(255,200,80,${.9*(1.2-st.crack)+.2})`;x.lineWidth=10;x.stroke();x.strokeStyle='rgba(255,250,220,.95)';x.lineWidth=3;x.stroke()}
      x.restore();if(st.crack>.95&&!st.cf){st.cf=1;st.flash=1;shk=24;sfx('big')}}
    // partículas
    for(const p of st.parts){p.y-=p.s*(o.parts==='petal'?-30:45)*dt;p.x+=Math.sin(t*.8+p.w)*(o.parts==='petal'?.9:.4);if(p.y<-10){p.y=H+10;p.x=Math.random()*W}if(p.y>H+10){p.y=-10;p.x=Math.random()*W}
      const col=ashy&&o.parts!=='ash'?'200,196,210':p.c;x.fillStyle=`rgba(${col},.85)`;x.beginPath();if(o.parts==='petal')x.ellipse(p.x,p.y,p.r*1.6,p.r,t+p.w,0,7);else x.arc(p.x,p.y,p.r,0,7);x.fill()}
    x.setTransform(1,0,0,1,0,0);
    if(st.flash>0){x.fillStyle=`rgba(255,246,220,${st.flash*.85})`;x.fillRect(0,0,W,H);st.flash=Math.max(0,st.flash-dt*.8)}
    const tc=o.tint&&o.tint(ph);x.fillStyle=tc||'rgba(10,4,20,.24)';x.fillRect(0,0,W,H);
    const v=x.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.7)');x.fillStyle=v;x.fillRect(0,0,W,H)}
  let last=performance.now(),alive=true,n=0;
  const loop=now=>{if(!alive)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;try{frame(dt)}catch(e){}requestAnimationFrame(loop)};requestAnimationFrame(loop);
  G.blkHook=()=>{st.ph=n++;st.ti=0;if((o.flash||[]).includes(st.ph)){st.flash=1;sfx('zap');shk=18}if((o.shake||[]).includes(st.ph)){shk=26;shake()}if(o.onPh)o.onPh(st.ph)};
  return{async stop(){G.blkHook=null;st.end=true;await wait(700);alive=false;c.remove();blk.style.background=oldBg;blk.style.textShadow=oldSh}};
}

// ---------- minijuego: la Sala de los Espejos (llevar el sol del mediodía hasta el pergamino)
const LUZ5={map:['.m...m.R','.m.#....','#R......','.T...m.m','..#.....'],sol:[1,1],dir:[1,0]};
async function luzEspejos(){
  const Lm=LUZ5.map,Hh=Lm.length,Ww=Lm[0].length,ms=[];for(let y=0;y<Hh;y++)for(let x0=0;x0<Ww;x0++)if(Lm[y][x0]==='m')ms.push({x:x0,y,s:(x0+y)%2?'/':'\\'});
  const trace=()=>{let x0=-1,y=LUZ5.sol[1],dx=1,dy=0,red=false;const pts=[[x0,y]],seen=new Set();
    for(let i=0;i<120;i++){x0+=dx;y+=dy;if(x0<0||y<0||x0>=Ww||y>=Hh){pts.push([x0,y]);return{pts,r:'out',red}}const k=x0+','+y+','+dx+','+dy;if(seen.has(k))return{pts,r:'loop',red};seen.add(k);
      const ch=Lm[y][x0];if(ch==='#'){pts.push([x0,y]);return{pts,r:'col',red}}if(ch==='R')red=true;if(ch==='T'){pts.push([x0,y]);return{pts,r:'T',red}}
      const m=ms.find(q=>q.x===x0&&q.y===y);if(m){pts.push([x0,y]);if(m.s==='/'){[dx,dy]=[-dy,-dx]}else{[dx,dy]=[dy,dx]}}}
    return{pts,r:'loop',red}};
  G.mode='puzzle';hideText();
  const box=document.createElement('div');box.id='luz';box.style.cssText='position:absolute;inset:0;z-index:6;background:#0008';
  const CW=96,CH0=84,OX=(960-CW*Ww)/2,OY=70;
  const cvs=document.createElement('canvas');cvs.width=960;cvs.height=540;cvs.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';box.append(cvs);
  const g=cvs.getContext('2d');const info=document.createElement('p');info.style.cssText='position:absolute;left:0;right:0;top:14px;margin:0;text-align:center;font:900 22px Nunito,sans-serif;color:#ffe7a0;text-shadow:0 2px 4px #000';box.append(info);
  const bar=document.createElement('div');bar.style.cssText='position:absolute;left:180px;right:180px;bottom:26px;height:14px;border:3px solid #150b28;border-radius:8px;background:#2a1a3a;overflow:hidden';const fill=document.createElement('i');fill.style.cssText='display:block;height:100%;width:100%;background:linear-gradient(90deg,#ffb020,#fff2a0)';bar.append(fill);box.append(bar);
  const btns=[];for(const m of ms){const b=document.createElement('button');b.style.cssText=`position:absolute;left:${OX+m.x*CW+8}px;top:${OY+m.y*CH0+6}px;width:${CW-16}px;height:${CH0-12}px;border-radius:12px;border:3px solid #150b28;background:#dfe8f4cc;font:900 40px Nunito,sans-serif;color:#2a2a3a`;
    b.onclick=ev=>{ev.stopPropagation();m.s=m.s==='/'?'\\':'/';sfx('tap');paint()};b.addEventListener('pointerdown',ev=>ev.stopPropagation());btns.push(b);box.append(b)}
  stage.append(box);
  let solved=false,red=false;
  const paint=()=>{g.clearRect(0,0,960,540);
    for(let y=0;y<Hh;y++)for(let x0=0;x0<Ww;x0++){const ch=Lm[y][x0],px=OX+x0*CW,py=OY+y*CH0;g.fillStyle=(x0+y)%2?'rgba(60,40,80,.55)':'rgba(80,56,100,.55)';g.fillRect(px,py,CW,CH0);
      if(ch==='#'){g.fillStyle='#8a7a9a';g.fillRect(px+18,py+4,CW-36,CH0-8);g.fillStyle='#b8a8c8';g.fillRect(px+18,py+4,CW-36,8)}
      if(ch==='R'){g.fillStyle='rgba(220,40,60,.55)';g.fillRect(px+8,py+8,CW-16,CH0-16);g.strokeStyle='#ffd0d8';g.lineWidth=3;g.strokeRect(px+8,py+8,CW-16,CH0-16)}
      if(ch==='T'){g.fillStyle='#6a4a2a';g.fillRect(px+10,py+30,CW-20,CH0-40);g.fillStyle='#f4e6c0';g.fillRect(px+20,py+20,CW-40,24)}}
    g.fillStyle='#ffd24a';g.beginPath();g.arc(OX-30,OY+LUZ5.sol[1]*CH0+CH0/2,26,0,7);g.fill();
    ms.forEach((m,i)=>{btns[i].textContent=m.s==='/'?'╱':'╲'});
    const tr=trace();red=tr.red;g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
    const P0=([a,b])=>[OX+a*CW+CW/2,OY+b*CH0+CH0/2];g.beginPath();tr.pts.forEach((q,i)=>{const [px,py]=P0(q);i?g.lineTo(px,py):g.moveTo(px,py)});
    g.strokeStyle=tr.red?'rgba(255,60,80,.6)':'rgba(255,210,90,.55)';g.lineWidth=18;g.stroke();g.strokeStyle=tr.red?'#ffb0bc':'#fff6d0';g.lineWidth=5;g.stroke();g.restore();
    if(tr.r==='T'&&!tr.red&&!solved){solved=true;sfx('seal');flash()}
    info.textContent=tr.r==='T'?(tr.red?'La luz llega roja: el vitral la tiñe y no revela nada':'¡El sol toca el pergamino!'):'Toca los espejos para girarlos. Lleva el sol hasta la mesa sin pasar por el vitral rojo.'};
  paint();
  const T0=G.fast?2:180;let left=T0,hints=0;
  await new Promise(res=>{const iv=setInterval(()=>{if(!box.isConnected){clearInterval(iv);return}
      if((G.auto||hints>=3)&&!solved){const sol=['/','\\','/','/','/'];ms.forEach((m,i)=>{m.s=sol[i]||m.s});paint();if(!G.auto&&!solved)solved=true}
      if(solved){clearInterval(iv);setTimeout(res,G.fast?0:1200);return}
      left-=G.fast?1:.25;fill.style.width=Math.max(0,100*left/T0)+'%';
      if(left<=0){hints++;left=T0;toast(hints===1?'El sol se movió. Alice lo detiene un rato con su luz: «Otra vez. Empieza por el espejo de la ventana.»':hints===2?'Natalie: «El rojo es una trampa. Sube por el espejo de la izquierda y baja por el de la derecha.»':'Stephanie gira los espejos que faltan: «¡Así! ¡Lo leí en un libro hace cinco minutos!»',4200);sfx('bad')}},G.fast?5:250)});
  box.remove();G.mode='story';return hints;
}

// ---------- duelo de runas: elegir rápido qué runa romper
const RUNAS={fuego:{n:'Fuego',f:'tres puntas, como una llama'},escudo:{n:'Escudo',f:'un círculo cerrado, sin huecos'},cadena:{n:'Cadena',f:'dos anillos enlazados'}};
function runeQuiz(k){return new Promise(res=>{const ks=Object.keys(RUNAS);acts.replaceChildren();let done=false;
  const lab=document.createElement('button');lab.disabled=true;lab.className='it';lab.innerHTML=`Saga traza una runa: ${RUNAS[k].f}<small>¿Cuál es? Rómpela antes de que se complete</small>`;acts.append(lab);
  const end=v=>{if(done)return;done=true;clearInterval(iv);acts.replaceChildren();res(v)};
  for(const r of ks){const b=document.createElement('button');b.className='mv mag';b.innerHTML=`Romper ${RUNAS[r].n}<small>${G.fast?'':'Rápido'}</small>`;b.onclick=ev=>{ev.stopPropagation();end(r)};acts.append(b)}
  let t=G.fast?1:4.5;const iv=setInterval(()=>{t-=.25;lab.querySelector('small').textContent=t>0?`Quedan ${Math.ceil(t)} s`:'¡Se completa!';if(t<=0)end(null)},G.fast?1:250);
  if(G.auto)setTimeout(()=>end(k),0)})}

// ---------- defaults si alguien empieza en el Acto 5
function a5defaults(){
  S.f.act=5;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=1;
  if(!S.f.rtMelanie||!S.f.lanza){if(S.lv<=1){S.lv=21;S.exp=0}S.f.lanza=S.f.lanza==='apolo'?'apolo':'eclipse';S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';S.f.felixIn=true;S.f.nat=1;
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,20);S.aff.natalie=Math.max(S.aff.natalie||0,16);S.aff.felix=Math.max(S.aff.felix||0,14)}
  if(S.f.lanza!=='apolo')S.f.lanza='eclipse';
  S.f.tercera=S.f.tercera||'mary';S.f.edric=S.f.edric||'nada';
  for(const k in S.f)if(/^(lanzaVieja|juicio|kissSteph|kissNat|yvelCurada|reyConfiesa|apoloForm|rtNat5|rtSteph5|caracol|runa|losa|leyFalsa|odileAyuda|odileFirma|reyPlazas|reyMano|calma5|baile5|lysLibre|solarOn)$/.test(k))delete S.f[k];
  if(S.f.lanza==='apolo')S.f.lanza='eclipse';
  delete S.f.ft5;S.pot=Math.max(S.pot,3);heal();save();
}
function a5team(n=3){const t=['melanie'];const p=S.f.tercera||'mary';if(!t.includes(p))t.push(p);for(const k of['alice','mary','vanessa','natalie','stephanie'])if(!t.includes(k))t.push(k);return t.slice(0,n)}
const NOM={odile:'Odile',mary:'Mary',vanessa:'Vanessa',alice:'Alice',stephanie:'Stephanie',natalie:'Natalie',melanie:'Melanie',felix:'Felix'};


// ---------- retratos que cambian en el Acto 5
for(const [k,a,b5] of [['seraphine','seraphine','seraphine_gris'],['yvel','yvel','yvel_primavera']])Object.defineProperty(CH[k],'img',{get(){return S.f&&S.f.act>=5?b5:a},configurable:true});
for(const k of ['stephanie','natalie']){const d=Object.getOwnPropertyDescriptor(CH[k],'img'),g=d.get||(()=>d.value);Object.defineProperty(CH[k],'img',{get(){return S.f&&S.f.baile5?k+'_baile':g()},configurable:true})}
CH.rosalind={n:'Rosalind',c:'#e05a9a',img:'rosalind_limbo'};
ASSETS.push('establo','cuartel','limbo_solos','limbo_rosalind','solar1','solar2','solar3','solar4','cam_solar_full','capital','plaza_catedral','trono','biblioteca_real','espejos','consejo','azotea_palacio','jardines_baile','coliseo','coliseo_agua','coliseo_grieta','tejados',
  'cam_apolo_full','rey_full','crane_full','rhys_full','nerea_full','saga_full','lys_full','aldric_full','rosalind_limbo_full','seraphine_gris_full','yvel_primavera_full','stephanie_baile_full','natalie_baile_full',
  'recuerdo_cadalso','cam_apolo','limbo','kiss_natalie','kiss_stephanie');

// ---------- besos del Acto 5
KISS.natalie={t:'Natalie · La azotea del palacio',bg:'azotea_palacio',cls:'',flag:'rtNat5',lines:{
  unica:[['*','Natalie lo besa primero. Rápido, sin avisar, como quien firma algo antes de leerlo. Después se queda muy cerca, con la frente pegada a la de él.'],['*','Detrás de los dos, el paraguas negro se abre solo, igual que en la Torre del Alba. La llama de sus manos, por un segundo, se vuelve violeta.'],['natalie','«Solo tú.» Lo voy a presentar al Consejo como ley. Aprobada por unanimidad. La mía.']],
  abierta:[['*','Natalie lo besa. Corto. Seguro. Como una nota al pie que dice más que el texto.'],['natalie','Gracias por no mentirme. Odio las leyes que prometen lo que no cumplen. Tú no prometiste. Eso cuenta.']],
  broma:[['natalie','Es una declaración. Con notas al pie. Cállate.'],['*','Y lo besa, antes de que diga otra cosa. El paraguas se abre solo detrás de los dos. La llama de sus manos se vuelve violeta.'],['natalie','...Esto tampoco pasó. Mentira. Pasó.']]}};
KISS.stephanie={t:'Stephanie · El balcón de la torre',bg:'jardines_baile',cls:'night',flag:'rtSteph5',lines:{
  unica:[['*','Esta vez nadie los interrumpe. Stephanie se pone de puntillas y termina el beso que quedó a medias en el Archivo. Despacio. Entero.'],['*','La Llama Real se le escapa de las manos y sube rosada sobre los jardines, como fuegos artificiales. Abajo, los invitados creen que es parte de la fiesta y aplauden.'],['stephanie','«Solo tú.» Eso no lo anoto. Eso me lo aprendo.']],
  abierta:[['*','Stephanie lo besa. Rápido, valiente, con las mejillas del color de su pelo. La Llama Real sube como un cohete sobre los jardines.'],['stephanie','Gracias por decirme la verdad. Igual te voy a ganar. Es un asunto de Estado.']],
  broma:[['stephanie','¡Sí! ¡Era la pregunta tres! ¡Y dijiste que sí!'],['*','Y lo besa, riéndose, antes de que se arrepienta. La Llama Real explota en fuegos artificiales rosados sobre los jardines. Los invitados aplauden.'],['stephanie','...Lo anoto. No. No lo anoto. Esto no va en el cuaderno. Esto va en mí.']]}};
KISS_ORDER.push('natalie','stephanie');

// ---------- tiempo libre en la capital
const FT5={
  stephanie:{l:'Stephanie · Los jardines del palacio',bg:'jardines_baile',async run(v){
    music('princesa');
    if(v===1){await N('Stephanie lo lleva por un caminito de glicinas hasta el pie de una torre. Señala una ventana redonda, arriba de todo.');
      await say('stephanie','Desde ahí vi el rayo. La Noche de Ceniza. Tenía siete años y estaba castigada.');
      await say('stephanie','Se veía todo. La grieta, la lanza, el rayo que bajaba. Y nadie me preguntó nunca qué vi. Tú sí. Hace un año. Con cara de que te importaba.');
      const i=await choose(['«¿Qué viste?»','«Me importaba. Me importa.»','Mirar la ventana con ella, en silencio']);
      if(i===0){aff('stephanie',8);await say('stephanie','Un hombre sosteniendo el cielo con una lanza. Y a un niño en sus brazos. Lo dibujé al día siguiente. Mi padre quemó el dibujo.')}
      if(i===1){aff('stephanie',9);await say('stephanie','Lo anoto. «Le importa.» Con letra grande.')}
      if(i===2){aff('stephanie',7);await N('Se quedan mirando la ventana hasta que un jardinero los echa. Stephanie lo amenaza con decretar su despido. No lo hace.')}}
    else{await N('Una puerta blanca al fondo de un pasillo del ala real. Stephanie tiene una llave dorada en la mano. La tiene hace meses.');
      await say('stephanie','La habitación de mamá. Papá la cerró cuando se fue. Me robé la llave en otoño. Nunca entré.');
      const i=await choose(['«Entramos juntos.»','«Te espero aquí afuera.»','«Cuando tú quieras. No tiene que ser hoy.»']);
      if(i===0){aff('stephanie',9);S.f.stCuarto=1;await N('Adentro huele a lavanda vieja. En el tocador, un cuaderno igual al de Stephanie, con la primera página escrita: «Preguntas para mis hijas cuando crezcan».');await say('stephanie','...Ella también hacía preguntas. Lo saqué de ella. Lo saqué de ella, Cam.')}
      if(i===1){aff('stephanie',7);await N('Stephanie entra sola. Sale veinte minutos después con los ojos rojos y un cuaderno viejo apretado contra el pecho. No dice nada. Te toma de la mano para volver.')}
      if(i===2){aff('stephanie',8);await say('stephanie','Hoy no. Pero me gusta que digas «no tiene que ser hoy». Nadie en este palacio me lo dijo nunca.')}}}},
  natalie:{l:'Natalie · La Sala del Consejo, vacía',bg:'consejo',async run(v){
    music('natalie');
    if(v===1){await N('La Sala del Consejo, vacía. Cuarenta sillas de terciopelo. Natalie, de pie en el estrado, ensaya su discurso delante de nadie.');
      await say('natalie','Drake. Siéntate en la silla del duque de Marrow. Haz de consejero malo. Interrúmpeme.');
      const i=await choose(['«¿Y quién va a pagar el Cáliz para todos, alteza?»','«Objeción: me aburro.»','«Lo que diga Lord Crane.»']);
      if(i===0){aff('natalie',8);await say('natalie','El Cáliz no se gasta, duque. Se llena solo con la luz de la mañana. Lo dice el inventario de su propia casa. Página doce. Siguiente pregunta.')}
      if(i===1){aff('natalie',6);await say('natalie','El duque de Marrow se aburre desde que nació. Eso no es una objeción. Es un diagnóstico.')}
      if(i===2){aff('natalie',7);S.f.natCrane=1;await N('Natalie se queda callada un segundo. Después anota algo en el margen del discurso.');await say('natalie','Eso es exactamente lo que van a hacer. Votar lo que diga Crane. ¿Desde cuándo todo el Consejo vota lo que diga Crane?')}}
    else{await N('Otra vez la sala vacía. Esta vez Natalie está sentada en el suelo, con el discurso en las rodillas.');
      await say('natalie','Léelo tú. En voz alta. Quiero oír cómo suena en la boca de alguien que vivió debajo.');
      const i=await choose(['Leerlo despacio','Leerlo con rabia','Leerlo y cambiar una palabra']);
      if(i===0){aff('natalie',8);await say('natalie','...Suena a verdad. Mi voz lo hace sonar a reclamo. La tuya, a verdad.')}
      if(i===1){aff('natalie',7);await say('natalie','Así no. Con rabia pierdes. Con rabia te dan la razón y te votan en contra. Otra vez, más bajo.')}
      if(i===2){aff('natalie',9);await N('Cam cambia «súbditos» por «vecinos». Natalie lo tacha en su copia. Lo deja.');await say('natalie','Vecinos. Sí. Eso es lo que son.')}}}},
  melanie:{l:'Melanie · El cuartel de la Guardia Real',bg:'cuartel',async run(v){
    music('melanie');
    if(v===1){await N('Un pasillo largo del cuartel de la Guardia Real, lleno de retratos. Doce Ashcroft en fila, todos con la misma mandíbula. El último es una niña de diez años con espada de madera.');
      await say('melanie','Esa soy yo. Me lo pintaron el día que entré a la escuela de cadetes. Mi padre eligió la pose. Yo quería sonreír.');
      const i=await choose(['«Sácalo. Pinta otro.»','«Se te ve valiente.»','«Sonríe ahora. Te lo pinto yo.»']);
      if(i===0){aff('melanie',8);S.f.melRetrato=1;await N('Melanie descuelga el cuadro. Lo pone de cara a la pared. Ningún guardia se atreve a decir nada.')}
      if(i===1){aff('melanie',6);await say('melanie','Estaba muerta de miedo. Pero gracias. Supongo que eso también es valentía.')}
      if(i===2){aff('melanie',9);await N('Cam dibuja con carbón en un papel. Le sale horrible. Melanie se ríe tanto que un guardia viene a ver qué pasa.');await say('melanie','Me lo quedo. Lo voy a colgar al lado de los doce. El número trece.')}}
    else{await N('En el patio del cuartel, Melanie entrena a dos cadetes de doce años. Les enseña la guardia de la vaina.');
      await say('melanie','Les dije de quién es. Que es de un Drake. Ni pestañearon. Los niños no saben odiar si nadie les enseña.');
      const i=await choose(['Ayudarla a enseñar','«Tu padre se va a enterar.»','«Vas a ser una gran capitana.»']);
      if(i===0){aff('melanie',8);await N('Los cadetes aprenden más rápido con los dos. Al final, uno le pregunta a Cam si es verdad que su papá era un héroe. Cam dice que sí. Por primera vez en voz alta.')}
      if(i===1){aff('melanie',5);await say('melanie','Ya se enteró. Me escribió una carta. Decía: «Bien.» Una palabra. Es la carta más larga que me ha mandado.')}
      if(i===2){aff('melanie',9);await say('melanie','...No digas eso tan tranquilo. Me lo voy a creer.')}}}},
  mary:{l:'Mary · El río de la capital',bg:'capital',async run(v){
    music('hielo');
    if(v===1){await N('Junto al río hay una escuela vieja de piedra: la Escuela de Magos de la capital. En la puerta, una placa con los nombres de sus mejores alumnos. Uno está tachado con cincel.');
      await say('mary','«Iria J.» Es mi madre. La tacharon después de la Noche de Ceniza. Por ayudar al traidor.');
      const i=await choose(['Pasar el dedo por el nombre','«Lo van a volver a escribir. Te lo prometo.»','Congelar la placa con ella']);
      if(i===0){aff('mary',8);await N('La piedra está fría. Bajo el dedo de Cam, la escarcha rellena las letras tachadas, como si la piedra recordara.')}
      if(i===1){aff('mary',7);await say('mary','No prometas lo que depende de un rey. ...Pero si lo cumples, te dejo patinar en mi pista sin reírme.')}
      if(i===2){aff('mary',9);await N('Mary pone la mano. Cam la suya encima. El hielo llena las letras tachadas: «Iria Jace». Brilla con el sol. Nadie lo va a poder borrar hasta el verano.')}}
    else{await N('Mary está sentada en el puente, con los pies colgando sobre el río, tirando escarcha al agua como si fueran piedras.');
      await say('mary','Mañana, o pasado, vas a saber todo lo de tu padre. Y yo no voy a saber nada más de mi madre. Ella ya me dijo lo que tenía que decir.');
      await say('mary','No es envidia. Es... que me alegro por ti. Y que me da un poco de frío. Es raro. Yo nunca tengo frío.');
      const i=await choose(['Pasarle el brazo por los hombros','«Lo que sepa de mi padre, lo sabes tú también.»','«Tu madre se rió en la plaza. Eso también es saber algo.»']);
      if(i===0){aff('mary',9);await N('Mary no se mueve. Después apoya la cabeza en su hombro. El río, abajo, se congela un poco en la orilla.')}
      if(i===1){aff('mary',8);await say('mary','Trato. Y lo que yo sepa del hielo, lo sabes tú. Aunque no lo entiendas.')}
      if(i===2){aff('mary',7);await say('mary','...Sí. Se rió. Tienes razón. Odio cuando tienes razón con cosas tristes.')}}}},
  vanessa:{l:'Vanessa · El Barrio de los Brazales',bg:'barrio',cls:'night',async run(v){
    music('ciudad');
    if(v===1){await N('El Barrio de los Brazales de la capital es más estrecho, más alto y más gris que el de Solmira. En cada esquina, un cartel: «REDADA DE ORDEN POR EL TORNEO».');
      await say('vanessa','La Hermandad hace limpieza antes de las fiestas. Para que los nobles no vean brazales desde el palco.');
      const i=await choose(['Ayudar a esconder a una familia','«¿Quién paga a la Hermandad aquí?»','Quedarse a su lado en la esquina']);
      if(i===0){aff('vanessa',8);await N('Esconden a una familia entera en el sótano de una panadería. La panadera le da a Cam un pan gratis. Vanessa dice que es la primera vez que ve a alguien de aquí regalar algo.')}
      if(i===1){aff('vanessa',7);S.f.vPaga=1;await say('vanessa','Las mismas casas de siempre. Pero el dinero llega en sobres con una marca rara. Un sol negro. Mi padre los guarda. Le dan mala espina.')}
      if(i===2){aff('vanessa',9);await N('Los de la Hermandad pasan por la esquina. Ven a Cam con el escudo de Solmira. Ven a Vanessa con los colmillos afuera. Siguen de largo.')}}
    else{await N('La azotea de una casa del barrio. Vanessa mira el palacio a lo lejos, iluminado como un pastel de bodas.');
      await say('vanessa','Si mañana pasa lo que creo que va a pasar, Drake, mañana nadie va a poder decir que tu padre fue un traidor. ¿Y después? ¿Qué pasa con los que seguimos teniendo brazal?');
      const i=await choose(['«Después vamos por los brazales.»','«No lo sé. Pero no te voy a dejar atrás.»','«Después rompes el tuyo. En la plaza.»']);
      if(i===0){aff('vanessa',8);await say('vanessa','«Vamos.» En plural. Te lo voy a cobrar.')}
      if(i===1){aff('vanessa',9);await say('vanessa','...Eso es peor. Ahora me lo creo.')}
      if(i===2){aff('vanessa',7);S.f.vBrazal=1;await say('vanessa','En la Plaza de los Brazales. Delante de todos. Mi padre se va a desmayar. O a reír. Con él nunca se sabe.')}}}},
  alice:{l:'Alice · La catedral',bg:'catedral',async run(v){
    music('catedral');
    if(v===1){await N('La catedral de la capital es tres veces más alta que la de Solmira. Alice tiene que elegir al arzobispo nuevo, y nadie quiere el puesto de Caius.');
      await say('alice','Revisé su despacho. Todo en orden, todo limpio. Demasiado limpio. Menos un cajón que no abre.');
      const i=await choose(['Forzar el cajón','«¿Quieres que llame a Felix?»','«Déjalo. Mañana lo abrimos con testigos.»']);
      if(i===0){aff('alice',6);S.f.cajon=1;await N('El cajón está vacío. Solo tiene un sol tallado en el fondo, al revés. Negro. Alice pasa el dedo y se mancha de ceniza.')}
      if(i===1){aff('alice',8);S.f.cajon=1;await N('Felix abre el cajón con una horquilla en cuatro segundos. Está vacío, salvo por un sol tallado al revés en el fondo.');await say('felix','Un sol negro. Lo vi en una apuesta. No me gusta verlo en una iglesia.')}
      if(i===2){aff('alice',7);await say('alice','Con testigos. Eso diría la santa. ...La Alice quería romperlo con un candelabro.')}}
    else{await N('Alice reza sola en una capilla lateral. Esta vez no hay velas. Solo la luz de la ventana.');
      await say('alice','Mañana voy a sostener a Yvel con mi luz hasta el atardecer. Si me equivoco en algo, Cam, si me canso un segundo...');
      const i=await choose(['«No te vas a equivocar.»','«Si te cansas, te sostengo yo a ti.»','Rezar con ella, aunque no sabe cómo']);
      if(i===0){aff('alice',6);await say('alice','Lo dices porque me quieres. Eso no es una razón teológica. Pero me sirve.')}
      if(i===1){aff('alice',9);await say('alice','...Está bien. Trato. Yo la sostengo a ella. Tú me sostienes a mí. Y alguien te sostiene a ti. Así funciona una iglesia de verdad.')}
      if(i===2){aff('alice',8);await N('Cam junta las manos. No sabe ninguna oración. Dice «por favor» tres veces. Alice dice que es la mejor oración que escuchó en años.')}}}},
  odile:{l:'Odile · Los establos de la Guardia',bg:'establo',need:()=>S.f.odileDeleg,async run(v){
    music('cuarto');
    if(v===1){await N('Odile cepilla a un caballo blanco con la paciencia de quien hace cálculos. Lleva el uniforme de cadete de la Guardia Real.');
      await say('odile','Mi familia me lo prestó. «Para que te vayas acostumbrando.» Me queda perfecto. Eso es lo que más me molesta.');
      const i=await choose(['«¿Y si no quieres acostumbrarte?»','«Te queda bien. Pero te queda mejor el estoque.»','Ayudarla a cepillar el caballo']);
      if(i===0){aff('odile',9);await say('odile','Nadie me había preguntado eso. Ni yo. ...Lo voy a pensar. Es la primera cosa en años que tengo que pensar.')}
      if(i===1){aff('odile',7);await say('odile','El estoque es mío. El uniforme es de ellos. Tienes buen ojo, Drake. Para ser bajo.')}
      if(i===2){aff('odile',6);await N('El caballo se deja cepillar por Cam y le muerde la manga a Odile. Ella dice que es un traidor. El caballo no se arrepiente.')}}
    else{await N('Odile practica el estoque de hielo contra un poste del establo. Es tarde. Cumple lo prometido: le enseña la estocada.');
      await say('odile','Así. El hielo no corta. El hielo se queda. Se queda en la herida y no deja que se cierre. Es feo. Es eficaz.');
      const i=await choose(['Aprender la estocada','Enseñarle la guardia de la vaina','«Gracias por cumplir.»']);
      if(i===0){aff('odile',7);await N('A la cuarta vez, a Cam le sale. Odile asiente, una sola vez, como una profesora que no regala nada.')}
      if(i===1){aff('odile',9);S.f.odileVaina=1;await N('Odile aprende la guardia en tres intentos. Al cuarto, ya la mejora. Se le escapa una sonrisa que dura un segundo entero.')}
      if(i===2){aff('odile',8);await say('odile','Siempre cumplo. Es lo único que me enseñó mi familia que vale la pena.')}}}},
  felix:{l:'Felix · Las casas de apuestas',bg:'capital',async run(v){
    music('ciudad');
    if(v===1){await N('Felix recorre las casas de apuestas de la capital como quien visita museos. Anota todo.');
      await say('felix','Cam, aquí alguien apuesta contra ti con dinero de muchas casas a la vez. Diez nombres, la misma letra. Es como si toda la nobleza tuviera la misma libreta.');
      const i=await choose(['«Sigue la pista.»','«Apuesta a mi favor. Todo.»','«Ten cuidado, Felix.»']);
      if(i===0){aff('felix',7);S.f.felixPista=1;await say('felix','Ya la sigo. Es lo que hago. Lo hago mejor que estudiar.')}
      if(i===1){aff('felix',6);await say('felix','Ya lo hice. Con la plata de Brannoc. Él no sabe. Si ganas, le compro cien helados.')}
      if(i===2){aff('felix',8);await say('felix','¿Cuidado? ¿Yo? Cam, yo soy cuidado. Soy un cuidado con piernas. ...Bueno. Lo tengo.')}}
    else{await N('Felix está sentado en la escalera de una casa de apuestas cerrada. Por una vez, la libreta está guardada.');
      await say('felix','Mi padre era apostador. Perdió la casa en una mano de cartas. Por eso apuesto yo. Para ganarle a algo que le ganó a él.');
      const i=await choose(['«¿Y si dejas de apostar después de esto?»','«Ganaste conmigo. Te gané yo a ti, en realidad.»','Sentarse a su lado']);
      if(i===0){aff('felix',8);await say('felix','¿Dejar? ...Lo pienso. Si ganas mañana, cierro la libreta para siempre. Prometido. Más o menos.')}
      if(i===1){aff('felix',7);await say('felix','Ja. Sí. Gané un amigo. Es la apuesta con mejor retorno de mi vida.')}
      if(i===2){aff('felix',9);await N('Se quedan un rato en la escalera. Felix no hace ningún chiste. Es la primera vez.')}}}}
};
async function freeTime5(n){
  S.f.ft5=S.f.ft5||{};
  await bg('capital','gold');music('capital');
  await N(n===1?'La capital tiene tantas calles que Felix se perdió dos veces el primer día. Hoy no hay combate. Hay una tarde libre.':'Faltan dos días para la semifinal. La ciudad ya huele a flores de primavera y a pólvora de fuegos artificiales.');
  await N('¿Con quién pasa Cam la tarde?');
  const keys=Object.keys(FT5).filter(k=>!FT5[k].need||FT5[k].need());
  const i=await choose(keys.map(k=>FT5[k].l+((S.f.ft5[k]||0)>=2?' (ya la conoces bien)':'')));
  const k=keys[i];S.f.ft5[k]=(S.f.ft5[k]||0)+1;
  await bg(FT5[k].bg,FT5[k].cls||'');
  const v=S.f.ft5[k];
  if(v<=2)await FT5[k].run(v);
  else{await N(`Cam pasa la tarde con ${CH[k].n}. No pasa nada especial. Y por eso mismo, se siente especial.`);aff(k,4)}
  hideText();save();
}
async function a5ft1(){await freeTime5(1)}
async function a5ft2(){await freeTime5(2)}


// ---------- 0. Llegada a la capital
async function a5c0(){
  a5defaults();music('misterio');
  await black(['ACTO 5','Los secretos del reino'],'big',1);
  await black(['Primavera.','En la capital todos saben tres cosas. Que el rey no sonríe. Que el Instituto Real nunca pierde.','Y que el día que ejecutaron a Aldric Drake estaba nublado, pero a las doce en punto salió el sol. Solo un minuto. Solo encima del cadalso.']);
  await bg('capital','gold');music('capital');
  await N('La carreta de la academia entra por la Puerta del Este. La avenida está llena de banderines de las cinco escuelas y de estatuas de los reyes Kingless, uno detrás de otro, todos con cara de no haber sonreído nunca.');
  await say('felix','¡Pájaros de papel! ¡Edición capitán! ¡Con la cara de Cam Drake! ¡Vuelan torcidos, igual que él!');
  await N('Melanie va en el pescante, con la espada en las rodillas, mirando todo como si la ciudad le debiera algo.');
  await say(S.f.tercera==='felix'?'mary':S.f.tercera,S.f.tercera==='felix'?'(desde la carreta de atrás) Felix, si vendes uno más con esa cara, lo congelo.':`Cam. La plaza. Mira.`);
  await bg('plaza_catedral','gold');music('triste');
  await N('La Plaza de la Catedral. En el centro hay una losa de piedra, más gastada que el resto. Ahí estuvo el cadalso. La gente pasa alrededor. Nadie la pisa.');
  await N('Un niño escupe encima. Su madre le da un coscorrón. «Se escupe en la calle, no en la piedra. No porque ese hombre lo merezca.»');
  const i=await choose(['Bajar a tocar la losa','«Seguimos. Primero el torneo.»','Preguntarle a Melanie si su padre estuvo aquí']);
  if(i===0){S.f.losa=1;await N('Cam baja de la carreta y pone la mano en la piedra. Está tibia. Toda la plaza está a la sombra, y la losa está tibia.')}
  if(i===1){await N('Cam no baja. Pero se da vuelta a mirar la losa hasta que la carreta dobla la esquina.')}
  if(i===2){aff('melanie',4);await say('melanie','Estuvo. Arriba, a la derecha del verdugo. Me lo dijo anoche por carta. Es la primera carta suya que no termina en una orden.')}
  hideText();save();
}

// ---------- 1. El salón del trono
async function a5c1(){
  await bg('trono','gold');music('palacio');
  await N('El salón del trono. Columnas de mármol blanco, alfombra roja, cinco delegaciones en fila. Arriba, el trono. La corona está en un cojín, al lado, no en la cabeza del rey.');
  await N('El rey tiene el pelo gris, ojeras de tres inviernos y una voz que no se levanta nunca. A los dos lados del trono, por protocolo, sus dos hijas.');
  await say('heraldo','¡Las escuelas del Gran Torneo!');
  await splash('rhys','Instituto Real de la Capital · Capitán');
  await say('rhys','Rhys Marrow. Encantado. Este año también renunciaré al Favor. Es tradición. Las tradiciones no se discuten, se heredan.');
  await splash('nerea','Academia Naval de Puerto Bruma · Capitana');
  await say('nerea','¡Nerea Brine! El mármol está frío, así que me quité las botas. ¿Alguien tiene un barco? Era broma. Tengo cuatro.');
  await splash('saga','Escuela de Runas de Vael-Nor · Capitana');
  await say('saga','Saga Runeholt. Soy la prima de los gemelos. Sí, los dos me piden perdón por adelantado. No, no sirve.');
  await splash('lys','Colegio de la Orden · Capitana');
  await say('lys','Hermana Lys Aurel. No necesito ver para saber dónde hay sombra. Y en esta sala hay mucha.');
  await N('El rey lee la lista de Solmira. Se detiene en un nombre. Levanta la vista. Mira a Cam por primera vez.');
  await say('rey','Tienes la cara de tu padre. Y la mala costumbre de llegar puntual.');
  await N('Stephanie le hace a Cam una seña con el cuaderno: dos golpecitos. Natalie no lo mira. Pero abre y cierra el paraguas dos veces. Su señal de «aguanta».');
  const i=await choose(['«Vengo a ganar el Cáliz, majestad. Y a pedirlo delante de todos.»','Hacer una reverencia sin decir nada','«Mi padre cerró el cielo. Usted lo sabe.»']);
  if(i===0){S.f.reto=1;await say('rey','La ley te deja pedirlo. No te deja disfrutarlo.')}
  if(i===1){await say('rey','...Él tampoco hablaba. Retírate.')}
  if(i===2){aff('natalie',4);await N('Murmullos. Natalie cierra el paraguas de golpe.');await say('rey','Lo sé. Y aquí sigo sentado. Eso debería decirte algo de cómo funciona un reino.')}
  await bg('trono');music('misterio');
  await N('Al salir, un anciano de pelo blanco se le acerca a Cam. Le da la mano con calidez de abuelo. Lleva un anillo con una grulla de plata. Y un guante, solo en la mano derecha.');
  await splash('crane','Lord Ambrose Crane · Consejero del reino');
  await say('crane','Ambrose Crane. Fui amigo de Aldric. El mejor que tuvo, creo. Mi nieto me contó lo de la arena. Gracias por devolvérmelo vivo.');
  await say('crane','Si necesitas algo en la capital, lo que sea, mi casa es tu casa. Tu padre siempre lo supo.');
  await N('Pasa el duque de Marrow con una cuchara de plata colgada del cuello. «Por si acaso», dice. Nadie sabe por si acaso qué.');
  await say('natalie','(al pasar, sin mirarlo) El duque de las cucharas. Inofensivo. Lo peligroso de él es su hijo, porque piensa.');
  hideText();save();
}

// ---------- 1b. Carta y llegada de Vale
async function a5n1(){
  await bg('dormitorio','noche');music('cuarto');
  await N('El ala de invitados del palacio. Camas con dosel, jarras de agua con limón, una ventana que da a un jardín que alguien poda todos los días. Llega una carta.');
  await say('mama','«Hijo: Alice vino todos los domingos. Sin falta. La niña aguanta. Vamos en la carreta del correo de la semana que viene. No discutas. Ya pagué.»');
  await say('yvel',S.f.cintaYvel?'«Hermano, me compré un sombrero nuevo para la capital. Es amarillo. Se ve desde lejos. Así me encuentras en las gradas. Y tengo la cinta azul puesta todavía.»':'«Hermano, me compré un sombrero nuevo para la capital. Es amarillo. Se ve desde lejos. Así me encuentras en las gradas.»');
  await N('Debajo, con la letra de su madre, más chiquita: «Ya casi no camina. Pero no se lo digas.»');
  await N('Tocan la puerta. La directora Vale, con la capa de viaje todavía puesta y una caja larga envuelta en tela bajo el brazo.');
  await say('vale','Me invitaron como directora. Vine como testigo. Hace diez años firmé un sello y me callé. Esta vez vengo a hablar, si alguien me pregunta.');
  const i=await choose(['«Se lo pregunto ahora.»','«Cuando toque, directora.»']);
  if(i===0)await say('vale','Ahora no, Drake. Lo que sé hay que decirlo una sola vez, delante de quien tiene que oírlo. Una vez. Pero bien.');
  else await say('vale','Bien. Aprendes. Despacio, pero aprendes.');
  hideText();save();
}

// ---------- 2. Ronda 1: Academia Naval (plataformas)
async function a5c2(){
  await bg('coliseo','gold');music('torneo');
  await N('El Coliseo Real. Veinte mil asientos en el patio del palacio. Banderines de las cinco escuelas. Y de golpe, el ruido de compuertas: el agua entra por debajo de la arena.');
  await bg('coliseo_agua','gold');
  await say('heraldo','¡Primera ronda! ¡Solmira contra la Academia Naval de Puerto Bruma! ¡Regla del Gran Torneo: la arena inundada! ¡Que no se ahogue nadie, por favor, el seguro no lo cubre!');
  await say('nerea','¡Esto es mi casa, Drake! ¡Los islotes se hunden cada tanto! ¡Salta o te mojas!');
  const team=a5team(2);
  const plat={extra:[{k:'saltar',t:'Saltar',d:'Gasta el turno',e:'Esquivas el islote que se hunde',cond:b=>b.sink===1,fn:async()=>{sfx('whoosh');await say2('Cam salta a otro islote justo a tiempo.',800)}}],
    autoX:b=>b.sink===1?'saltar':null,
    onRound:async b=>{
      if(b.sink===1){b.sink=0;if(b.lastX==='saltar'){await say2('El islote donde estaba Cam se hunde vacío.',800)}
        else{const d=Math.max(1,Math.round(stats().hp*.1));S.hp=Math.max(1,S.hp-d);sfx('hit');shake();await say2(`¡El islote se hunde y Cam cae al agua! -${d} PV.`,1000)}return}
      if((b.turn+1)%3===0){
        if(S.f.mAwake&&!b.maryIce){b.maryIce=1;sfx('frost');await say2('Mary: «Te congelé el suelo. Gratis. Esta vez.» El islote de Cam no se hunde.',1300)}
        else{b.sink=1;sfx('whoosh');await say2('¡El agua sube! El islote de Cam se hunde: salta en tu próximo turno.',1300)}}}};
  await fightUntilWin(Object.assign({foe:'marino',allies:team,music:'combate5',rule:'Arena inundada: cada tres turnos un islote se hunde. Cuando pase, usa «Saltar» o caerás al agua.',intro:'¡Nerea Brine y sus marinos saltan de islote en islote!'},plat),'Cam sale del agua tosiendo. Nerea le tiende la mano desde un islote. «¡Otra vez! ¡Ahora sí sabes nadar!»');
  await say('nerea','¡Ja! ¡Primera vez que pierdo sobre agua! Fue en un charco con ínfulas, pero cuenta.');
  await N('Nerea saca de la bolsa un caracol rosado, largo como una mano. Se lo pone en la palma a Cam.');
  await say('nerea','Sopla si alguna vez te ahogas. Algo vendrá. Puede que una ballena. Puede que yo. Las dos cosas son igual de grandes.');
  S.f.caracol=1;toast('Cam recibe el caracol de Nerea',2600);
  hideText();save();
}

// ---------- 3. La Biblioteca Cerrada (sigilo con espejos)
const SNEAK5={id:'biblioteca',hud:'Biblioteca Cerrada del rey',map:[
'######################',
'#P...#.........h....E#',
'#....#...............#',
'#.h..#..#######......#',
'#......L#.....#..L...#',
'###.###.#..G..#.....h#',
'#.....#.#.....#......#',
'#..h............h....#',
'######################'],
 guards:[{path:[[16,1],[19,1]],v:2},{path:[[16,6],[19,6]],v:2},{path:[[1,7],[6,7]],v:3}],
 mirrors:[{x:20,y:2,dir:[-1,0],v:6,lx:7,ly:4,txt:'Cam gira el espejo del pasillo de arriba: ese reflejo ya no ve nada'},{x:15,y:7,dir:[-1,0],v:7,lx:17,ly:4,txt:'Cam gira el espejo grande: el pasillo de la sala ya está a oscuras'}],
 goalHud:'Busca la Crónica (la sala del centro)',firstTxt:'Primero la Crónica, en la sala del centro.'};
async function a5c3(){
  await bg('biblioteca_real','noche');music('sigilo');
  await N('Medianoche. Stephanie lo despierta tirándole del pie, con una vela en la mano y el cuaderno bajo el brazo.');
  await say('stephanie','La Biblioteca Cerrada. La de papá. Ahí está la Crónica de la Casa Kingless. La de verdad, no la que enseñan en clase. Y yo sé dónde está la llave porque soy hija, no porque sea ladrona. Bueno, un poco las dos cosas.');
  await N('La biblioteca del rey tiene tres guardias con linternas. Y espejos de cuerpo entero entre las estanterías. Una linterna reflejada también te ve. Las palancas doradas giran los espejos.');
  let caught=0;
  try{caught=await sneak(SNEAK5,{
    goal:async()=>{sfx('seal');await N('La estantería del fondo. Un libro de tapas rojas, más grueso que los otros. «Crónica de la Casa Kingless. Volumen primero.»')},
    caughtLine:n=>n===1?'«¿Quién anda ahí?» Un reflejo delata a Cam. Vuelve a las sombras del principio.':'«¡Otra vez!» Stephanie tira de Cam hacia atrás. Empiezan de nuevo.'})}catch(e){noteErr(e)}
  await bg('biblioteca_real','noche');music('misterio');
  if(caught===0)gainExp(40,'Biblioteca Cerrada sin ser visto');else gainExp(20,'Biblioteca Cerrada');
  await N('La primera página: el primer Kingless, con una copa en la mano. A su lado, un hombre con una lanza. La punta de la lanza tiene forma de sol.');
  await N('La página siguiente está arrancada. En el borde quedan restos de cera negra con forma de sol.');
  await say('stephanie','Alguien arrancó la página que viene después del primer rey. Eso no se hace con un libro. Se hace con una persona.');
  await N('Pasos. Se esconden detrás de una estantería. Entran el rey y Lord Crane.');
  await say('crane','El chico ganó la primera ronda. Te dije que no tenía que llegar ni a la primera.');
  await say('rey','Es un torneo, Ambrose. Gana el que gana.');
  await say('crane','Nada en este reino gana solo, majestad. Ni siquiera usted.');
  await N('Crane se va. El rey se queda solo. Camina hasta una vitrina, la misma de la que Cam sacó la Lanza Tormenta hace un año. Dentro hay una lanza vieja, amarrada con alambre.');
  await say('rey','(en voz baja) Zumbas otra vez. Todas las noches desde que llegó.');
  await N('Stephanie le aprieta la mano a Cam hasta hacerle daño. No llora. Anota en el cuaderno, a oscuras, con letra torcida: «Papá le tiene miedo a alguien.»');
  aff('stephanie',6);hideText();save();
}

// ---------- 3b. La lanza vieja
async function a5n2(){
  await bg('biblioteca_real','noche');music('misterio');
  await N('Cuando el rey se va, Cam pasa junto a la vitrina. La lanza vieja zumba más fuerte. La mella negra de la punta, esa que ningún herrero supo explicar, brilla un instante por dentro. Dorada. Como una brasa.');
  const i=await choose(['Llevársela','«Todavía no. Que se quede.»']);
  if(i===0){S.f.lanzaVieja='cam';await N('Cam abre la vitrina y la saca. Pesa igual que siempre. Pero zumba como si se alegrara.');await say('stephanie','Es la segunda vez que robo esta vitrina contigo. Ya es una tradición. Las tradiciones no se discuten.')}
  else{S.f.lanzaVieja='vitrina';await N('Cam cierra la mano sobre el cristal y la deja. Stephanie se queda mirándola un rato largo, como si tratara de aprenderse dónde está.')}
  hideText();save();
}

// ---------- 4. Ronda 2: Runas de Vael-Nor
async function a5c4(){
  await bg('coliseo','gold');music('torneo');
  await N('Segunda ronda. En las gradas, los gemelos Ivo e Isa sostienen un cartel. Por delante dice «¡VAMOS SAGA!». Por detrás, «¡VAMOS DRAKE!». Lo dan vuelta cada dos minutos.');
  await say('heraldo','¡Solmira contra la Escuela de Runas de Vael-Nor! ¡Duelo de capitanes!');
  await say('saga','Escribo una runa cada tanto. Fuego, escudo o cadena. Si la terminas de ver, rómpela antes de que se complete. Si rompes la equivocada... bueno. Ya verás.');
  const ks=Object.keys(RUNAS);
  const cfg={foe:'saga',music:'combate5',rule:'Duelo de runas: cada tres turnos Saga traza una runa. Elige rápido cuál romper.',intro:'¡Saga Runeholt traza la primera runa en la arena!',
    onRound:async b=>{if((b.turn+1)%3!==0||b.hp<=0)return;const k=ks[(Math.random()*3)|0];sfx('whoosh');await say2('Saga traza una runa en el suelo...',600);
      const r=await runeQuiz(k);
      if(r===k){const d=Math.max(1,Math.round(b.e.hp*.07));b.hp-=d;b.es.stun=1;sfx('big');bUpd(b);await say2(`¡Cam rompe la runa de ${RUNAS[k].n}! Le estalla a Saga en la cara: ${d} de daño y queda aturdida.`,1300);b.runasOk=(b.runasOk||0)+1}
      else{sfx('bad');shake();
        if(k==='fuego'){const d=Math.round(stats().hp*.12);S.hp=Math.max(1,S.hp-d);await say2(`${r?'Rompió la equivocada. ':''}¡La runa de Fuego se completa! -${d} PV.`,1300)}
        if(k==='escudo'){const h=Math.round(b.e.hp*.08);b.hp=Math.min(b.e.hp,b.hp+h);await say2(`${r?'Rompió la equivocada. ':''}¡La runa de Escudo se completa! Saga recupera ${h} PV.`,1300)}
        if(k==='cadena'){b.ps.stun=1;await say2(`${r?'Rompió la equivocada. ':''}¡La runa de Cadena se completa! Cam queda atado.`,1300)}}}};
  await fightUntilWin(cfg,'Cam cae sobre una runa a medio borrar. Saga le tiende la mano. «Mira las formas, no a mí. Otra vez.»');
  await N('Saga se acerca y, sin pedir permiso, le escribe a Cam una runa pequeña en el dorso de la mano. Brilla verde y se apaga.');
  await say('saga','Runa de testigo. Lo que veas en los próximos días, alguien más lo va a recordar. Mi abuela dice que en la capital hace falta.');
  S.f.runa=1;
  await bg('dormitorio','gold');music('misterio');
  await N('Esa tarde, Felix entra con la libreta abierta y una pila de papeles.');
  await say('felix','Cam. Las apuestas en contra tuya. Las paga una sola casa con cinco nombres distintos. Y todos los papeles tienen la misma marca de agua. Mírala a contraluz.');
  await N('Cam levanta un papel hacia la ventana. El sol de la tarde lo atraviesa. En el centro aparece una marca: un sol. Negro.');
  S.f.marcaAgua=1;hideText();save();
}

// ---------- 4b. Odile y la orden de arresto
async function a5n3(){
  const od=!!S.f.odileDeleg,who=od?'odile':'melanie';
  await bg(od?'establo':'cuartel','');music('tension');
  if(od){await N('Los establos de la Guardia Real. Odile, con el uniforme de cadete que le prestó su familia, espera a Cam entre dos caballos.');
    await say('odile','La Guardia tiene una orden firmada. Si el capitán de Solmira gana la final y pide el Favor, se le arresta al bajar del podio. «Por perturbar la paz del reino.»');
    await say('odile','Me tocaría a mí, Drake. Soy la reserva. Los cadetes de último año cubren la arena.')}
  else{await N('El cuartel de la Guardia Real. Melanie espera a Cam en la puerta, con una hoja doblada en la mano.');
    await say('melanie','Un cadete me lo contó porque llevo el apellido. La Guardia tiene una orden: si ganas la final y pides el Favor, te arrestan al bajar del podio.')}
  const i=await choose(['«Haz lo que tengas que hacer. No te voy a pedir que elijas.»','«Ayúdame a que esa orden no se cumpla.»','«¿Quién firmó la orden?»']);
  if(i===0){aff(who,8);await say(who,od?'Eso es lo peor que me podías decir. Ahora tengo que elegir sola.':'Ya elegí, Drake. Hace un año. No me lo preguntes otra vez.')}
  if(i===1){aff(who,6);S.f.odileAyuda=1;await say(who,od?'...Está bien. No sé cómo todavía. Pero está bien.':'Ni lo dudes. Si tienen que arrestarte, que me arresten primero a mí.')}
  if(i===2){S.f.odileFirma=1;await say(who,'El rey. Y abajo, una firma que no conozco. Un sol pequeño, negro.')}
  if(od)await say('odile','Mi familia me escribió la vida entera, Drake. Esta es la primera página que escribo yo. No me la arruines.');
  hideText();save();
}

// ---------- 5. Seraphine
async function a5c5(){
  await bg('catedral','gold');music('catedral');
  await N('La sacristía de la catedral. Alice abre la puerta despacio. Adentro, sentada en un banco, una mujer con hábito gris de convento y el pelo cortado muy corto.');
  await say('alice','Cam. Mi madre. Vino del norte. A pie, casi todo el camino.');
  await say('seraphine','Cinco años trabajé con Rosalind. Pero nunca supe de quién era la idea. Rosalind tampoco. Creíamos que la ley de la noche era más vieja que el reino.');
  await say('seraphine','Dentro de la Orden de la Luz hay otra orden. No tiene nombre en público. Entre ellos se llaman la Orden Darkness. Firman con un sol negro.');
  await say('seraphine','Caius era uno. El que me enseñó a firmar las dos muertes falsas fue él.');
  await say('seraphine','Y la frase. «Que alguien cargue con la noche.» No la inventó Rosalind. Se la dio Caius en confesión, como penitencia. Ella creyó que era una oración vieja.');
  if(S.f.marcaAgua)await N('Cam saca uno de los papeles de las apuestas. Seraphine lo mira al trasluz y palidece.');
  await say('seraphine','Una cosa más. La tinta de la Orden Darkness no se ve con velas. Solo con sol de verdad, del de mediodía. Por eso todos sus papeles se firman de noche.');
  await say('alice','Entonces la ley de la noche... la de las vidas Kingless...');
  await say('seraphine','Búsquenla a mediodía.');
  const i=await choose(['«Gracias por venir. Te costó.»','No decir nada','Tomarle la mano a Alice']);
  if(i===0){aff('alice',6);await N('Seraphine baja la cabeza. Alice le pone una mano en el hombro. Es la primera vez que la toca en todo el juego.')}
  if(i===1){aff('alice',3);await N('Cam no dice nada. Seraphine tampoco lo esperaba.')}
  if(i===2){aff('alice',8);await say('alice','Gracias. No sabía que necesitaba que alguien me tomara la mano aquí. Ahora lo sé.')}
  S.f.sera5=1;hideText();save();
}

// ---------- 6. El Consejo
async function a5c6(){
  await bg('consejo','gold');music('palacio');
  await N('La Sala del Consejo del Reino. Cuarenta sillas de terciopelo, cuarenta nobles. En el centro, de pie, con un libro de leyes abierto, Natalie Kingless.');
  if(S.f.leyCaliz)await say('natalie','La Ley del Cáliz tiene trescientos años. Dice que el Favor se pide delante del pueblo. Hoy les pido que la cumplan también fuera del Coliseo.');
  else await say('natalie','Encontré en los archivos una ley de trescientos años. La Ley del Cáliz. Dice que el Favor se pide delante del pueblo. Hoy les pido que la cumplan.');
  await say('natalie','Cuarenta y una veces se sirvió el Cáliz en diez años. Cuarenta y un apellidos. Ninguno de las Goteras. Ninguno de los Brazales. Ninguno de los barrios donde cae la ceniza.');
  await say('natalie','Esa copa no es un premio. Es un robo con un lazo puesto.');
  if(S.f.natLey)await N('Natalie lee una línea en voz alta, con las faltas de ortografía de Cam intactas: «la cura es de todos». Alguien del público se ríe. Otro aplaude.');
  await N('La votación. Lord Crane vota en contra con voz suave. El duque de Marrow vota en contra levantando la cuchara. El rey se abstiene.');
  await N('Pierde por cuatro votos.');
  await bg('corredor','gold');music('triste');
  await N('Natalie sale sin mostrar nada. En el pasillo abre el paraguas negro, bajo techo, y se queda quieta debajo.');
  const i=await choose(['Quedarse bajo el paraguas con ella, sin hablar','«La vamos a ganar en el Coliseo. Delante de todos.»','«Perdiste por cuatro votos. El año pasado no tenías ninguno.»']);
  if(i===0){aff('natalie',9);await N('El paraguas es chico para dos. Ninguno de los dos se mueve. Después de un rato, Natalie apoya la frente en el hombro de Cam. Un segundo.')}
  if(i===1){aff('natalie',7);await say('natalie','Delante de todos. Eso dije yo en invierno. Me copias.')}
  if(i===2){aff('natalie',8);await say('natalie','...Odio cuando haces cuentas mejor que yo.')}
  await N('Natalie cierra el paraguas. La luz de la ventana pega de lleno en el anillo de Lord Crane, que pasa por el pasillo. Por un instante, el reverso brilla. Hay un sol tallado. Negro.');
  await N('Natalie lo ve. Cam también. Ninguno de los dos dice nada.');
  S.f.anillo=1;hideText();save();
}

// ---------- 7. La azotea: Natalie
async function a5c7(){
  S.f.baile5=1;await bg('azotea_palacio');music('natalie');
  await N('Esa noche, la azotea del palacio. Abajo, la ciudad iluminada de faroles. Natalie está sentada en el borde, con las piernas colgando. Lleva un vestido negro. Sin guantes.');
  await say('natalie','La primera vez que te vi te llamé séquito. La segunda, te ignoré. La tercera, me salvaste de un ángel que tenía la cara de mi madre.');
  await say('natalie',S.f.natLey?'En verano te pedí que me pasaras libros. Y me escribiste «la cura es de todos» con cuatro faltas.':'En verano te pedí que me pasaras libros. Y me los pasaste al revés. Todos.');
  await say('natalie','Hoy perdí delante de todo el Consejo. Y lo único que pensé fue: Cam va a hacer alguna estupidez para arreglarlo. Y me dio gusto.');
  await say('natalie','Eso es un problema, Drake. Yo no tengo problemas. Los resuelvo.');
  const r=await choose(['«Tú también me gustas. Solo tú.»','«Me gustas, Natalie. Pero todavía no sé qué siento por todas. No te quiero mentir.»','«¿Esto es una declaración o un informe para el Consejo?»','«Eres muy importante para mí, Natalie. Como amiga.»']);
  S.f.rtNat5=['unica','abierta','broma','amiga'][r];
  if(r<3){aff('natalie',12);S.f.kissNat=1;save();await kissScene('natalie',S.f.rtNat5);await say('natalie','Esto tampoco pasó. ...Mentira. Pasó. Pero no se lo cuentes a Steph todavía. Quiero ver su cara cuando se entere sola.')}
  else{aff('natalie',4);await say('natalie','...Bien. Lo prefiero a una mentira. Es mi ley favorita: no mentir.');await N('Natalie abre el paraguas aunque no llueve. Se queda debajo un rato más. Cam se queda al lado.')}
  delete S.f.baile5;hideText();save();
}

// ---------- 8. La Sala de los Espejos (puzzle de luz)
async function a5c8(){
  await bg('espejos','gold');music('misterio');
  await N('Mediodía. El Archivo Real. Una sala redonda, alta, con una sola ventana en el techo y espejos de bronce en pedestales giratorios. En la mesa del centro, desenrollado, el pergamino de la ley de la noche. El original.');
  await say('natalie','Stephanie lo sacó del despacho de papá. Yo traje el permiso. Lo falsifiqué. Dos Kingless, dos delitos. Equilibrio.');
  await say('alice','El sol se mueve. Tenemos unos minutos antes de que salga de la ventana. Hay que llevarlo hasta la mesa.');
  await say('stephanie','¡Y no por el vitral rojo! Si la luz pasa por ahí, se tiñe y no revela nada. Lo leí. En un libro. Hace cinco minutos.');
  const h=await luzEspejos();
  await bg('espejos','gold');
  if(h===0)gainExp(40,'Sala de los Espejos a la primera');else gainExp(20,'Sala de los Espejos');
  flash();sfx('seal');
  await N('El sol toca el pergamino. Debajo de las letras viejas aparecen otras. Más viejas todavía. Y arriba de todo, un sello que antes no estaba: un sol negro.');
  await N('El texto de verdad, el de hace trescientos años: «Cada generación, un Kingless guardará la Copa, y un portador guardará la Lanza del Sol. Ninguna vida se entrega. Ninguna. Que la luz no se cobre con vidas.»');
  await N('Y encima, escrito con tinta que solo se ve al sol, la mentira: «Cada generación, una vida Kingless se entrega a la Grieta.»');
  await say('stephanie','Mamá se murió por una ley que escribió otro.');
  await say('natalie','Mamá no se murió. Se fue al cielo a buscar una puerta. Por una mentira.');
  await say('alice','«Un portador guardará la Lanza del Sol.» ¿Qué lanza?');
  await N('Silencio. Todos miran la lanza de Cam.');
  await say('stephanie','La de la página arrancada.');
  S.f.leyFalsa=1;aff('stephanie',4);aff('natalie',4);hideText();save();
}

// ---------- 9. Semifinal: Colegio de la Orden (velas consagradas)
async function a5c9(){
  await bg('coliseo','gold');music('torneo');
  await N('Semifinal. Sobre el Coliseo cuelgan cientos de velas blancas, encendidas a pleno día. Velas consagradas. Cam siente el rayo negro encogerse adentro, como un perro asustado.');
  await say('heraldo','¡Solmira contra el Colegio de la Orden! ¡Regla de la arena: luz consagrada!');
  await say('lys','Tu rayo no es tuyo, Drake. Es de la Grieta. La luz lo sabe.');
  const team=a5team(2);if(!team.includes('alice'))team[1]='alice';
  await fightUntilWin({foe:'lys',allies:team,music:'combate5',ecMul:2,dmgMod:(m,dd)=>m.kind==='mag'&&!m.sol?dd*.5:dd,
    rule:'Luz consagrada: tu magia hace la mitad de daño y el Eclipse cuesta el doble de vida. Gana con el equipo y con la luz de Alice.',intro:'¡La hermana Lys levanta el bastón y las velas se inclinan hacia ella!',
    onRound:async b=>{if(b.team&&b.team.includes('alice')&&b.hp>0){const d=Math.max(1,Math.round(b.e.hp*.03));b.hp-=d;ringFx(b,232,100,'#ffd76a');bUpd(b);await say2(`La luz de Alice también quema a Lys: ${d} de daño.`,800)}}},
    'Las velas brillan más. Alice levanta a Cam con las dos manos. «Esta luz es la misma que la mía. Y yo no te odio. Otra vez.»');
  await N('Lys cae de rodillas. Se quita la venda dorada de los ojos. Debajo, los ojos son normales. Grises. Llenos de lágrimas.');
  await say('lys','Me vendaron a los doce años. Me dijeron que así vería la verdad. Lo único que vi fue lo que el arzobispo me decía que viera.');
  await say('lys','Caius está en la capital. Dirigió nuestros entrenamientos en secreto. Nos dio estas velas. Dijo que eran para apagar a un monstruo.');
  await say('lys','No pareces un monstruo. Pareces cansado.');
  S.f.lysLibre=1;
  await say('felix','(desde la barrera, con la libreta) Cam. En la final, el Instituto Real tiene el cien por cien de las apuestas de las casas del sol negro. Todas. Nadie apuesta eso. Nadie que no sepa algo.');
  hideText();save();
}

// ---------- 9b. Llega Yvel
async function a5n4(){
  await bg('capital','gold');music('triste');
  await N('La carreta del correo para en la Puerta del Este. Baja la madre de Cam. Después baja Alice, que fue a buscarlas. Y después, en brazos de Alice, Yvel. Con un sombrero amarillo enorme.');
  await N('Ya no camina. Tose muy poco, porque casi no le quedan fuerzas para toser. Pero sonríe.');
  await say('yvel','Hermano. Vi la capital. Tiene más estatuas que gente. Ninguna se parece a papá.');
  await say('yvel','Mañana es el primer día de la primavera. Mamá dice que es tu plazo. Yo digo que es mi cumpleaños de mentira. Me lo acabo de inventar. Así, si gano, gano dos cosas.');
  const i=await choose(['«Te traigo la copa. Te lo prometo.»','«Vas a ver la final. Desde la primera fila.»','Quedarse con ella hasta que se duerma']);
  if(i===0)await say('yvel','No prometas. Hazlo. Prometer es de reyes.');
  if(i===1)await say('yvel','¡Con el sombrero amarillo! Así me ves. Y te grito. Fuerte. Bueno, fuerte para mí.');
  if(i===2)await N('Yvel se duerme a la media hora, con la mano de Cam en la suya y el sombrero puesto. Respira con un silbido muy bajito. Cam cuenta. No quiere contar. Cuenta igual.');
  await say('alice','(aparte, en voz baja) Mi luz la sostiene hasta mañana al atardecer. No más. Te lo digo como Alice, Cam: no puedo mentirte con esto.');
  S.f.yvel5=1;hideText();save();
}

// ---------- 10. Persecución por los tejados
async function a5c10(){
  await bg('tejados','noche');music('tension');
  await N('Esa noche, desde la ventana, Cam ve un hábito blanco cruzar un tejado. Un hombre mayor, rápido como un gato. Caius.');
  await N('Cam sale por la ventana. Tejas, chimeneas, cuerdas de ropa tendida. Salta al ritmo: si fallas, Caius se adelanta.');
  const labels=['Saltar la chimenea','Agacharse bajo la cuerda','Cruzar la viga','Saltar al balcón','Rodar por las tejas','Agarrar la canaleta'];
  const r=await pulseGame({tip:'Toca al ritmo para saltar cada obstáculo',rounds:6,speed:1400,step:90,label:i=>labels[i]});
  const miss=6-r.hits;
  if(miss>=3){S.f.chaseLong=1;await N('Cam resbala dos veces. Caius gana distancia. Cam tiene que bajar a la calle y dar la vuelta por la avenida, corriendo. Llega tarde. Pero llega.')}
  else{gainExp(25,'Persecución por los tejados');await N('Cam no pierde ni un paso. Cuando Caius salta al último tejado, Cam ya está ahí.')}
  await bg('plaza_catedral','noche');music('misterio');
  await N('La Plaza de la Catedral, vacía. Caius está de pie encima de la losa del cadalso.');
  await say('caius','Ten paciencia, hijo. Mañana te cuento todo. Bueno, no yo. Alguien con más rango.');
  await say('caius','Aquí murió tu padre. Mirando arriba. Siempre me pregunté qué miraba.');
  await N('Caius rompe un frasco contra el suelo. Ceniza. De la ceniza se levantan tres figuras grises con ojos rojos.');
  await fightUntilWin({foe:'centinelas3',music:'combate5',intro:'¡Tres Centinelas de Ceniza se levantan de la losa!'},'Cam cae de rodillas en la piedra. La losa está tibia. Se levanta otra vez.');
  await N('Caius ya no está. Se fue por la puerta de la cripta. En la losa, quemado en la piedra, queda un sol negro.');
  if(S.f.losa)await N('La losa sigue tibia. Más que la primera vez.');
  await N('Cam pone la mano encima. Y la plaza desaparece.');
  hideText();save();
}

// ---------- 11. Recuerdo: «El minuto de sol»
async function a5c11(){
  hideText();music('alba');flash();
  const mem=escenaFondo('recuerdo_cadalso',{parts:'gold',look:[[640,360,1.06],[640,330,1.2],[960,240,1.4],[640,380,1.25],[540,250,1.55],[540,240,1.7],[640,140,1.35],[640,120,1.15],[260,560,1.5]],
    rays:{p:[620,60],from:6},flash:[6],glow:[{p:[540,230],r:140,col:'255,220,140',a:.35,from:4}],tint:ph=>ph>=6?'rgba(255,200,120,.08)':'rgba(30,20,50,.22)'});
  await black(['Diez años antes. Una semana después de la Noche de Ceniza. El cadalso.','La ciudad entera gritó. Él no miró a la ciudad. Miró a la línea negra que seguía abierta en el cielo, delgada como un pelo.','El tribunal leyó la sentencia. Dos sellos: la corona del rey. Y al lado, muy pequeño, un sol negro que nadie notó.','Alguien le preguntó si tenía algo que decir.','Aldric Drake sonrió. Y por fin dijo una cosa. Muy bajo. Solo la oyó el verdugo.']);
  await black(['«Hoy no muero. Hoy entro.»'],'red');
  await black(['A las doce en punto, el sol rompió las nubes. Un minuto. Solo encima del cadalso.','La línea negra del cielo, que llevaba una semana abriéndose, se cerró un poco más. Y no volvió a abrirse en diez años.','Entre la gente, un hombre de pelo gris, con un guante en una sola mano, dejó de sonreír.']);
  await mem.stop();
  await bg('plaza_catedral','noche');music('triste');
  await N('La plaza otra vez. Cam con la mano en la losa, temblando.');
  if(S.f.mAwake)await N('Mary llegó corriendo detrás de él. No dice nada. Lo abraza por la espalda. El aire alrededor de los dos se llena de escarcha que brilla.');
  else await N('Felix llegó corriendo detrás de él. No hace ningún chiste. Le pone su capa encima de los hombros.');
  await say('cam','No se dejó matar. Entró. Entró en la Grieta para sostenerla desde adentro. Diez años.');
  if(S.f.mAwake)aff('mary',5);else aff('felix',5);
  S.f.minutoSol=1;hideText();save();
}

// ---------- 12. La víspera
async function a5c12(){
  await bg('dormitorio','noche');music('cuarto');
  await N('La víspera de la final. Nadie en el ala de Solmira puede dormir. Una por una, las visitas tocan la puerta.');
  await say('melanie','Si ganamos mañana, quiero ser yo la que te ponga la corona de laurel. En el torneo de la academia me ganaste tú. En este quiero ganar contigo. Es distinto.');
  const i=await choose(['«Trato. Tú me la pones.»','«Ponla tú. Pero después te la pongo yo a ti.»']);
  aff('melanie',i===1?8:6);if(i===1)await say('melanie','...Dos coronas. Qué escándalo. Me encanta.');
  await say('vale','Ya es hora, Drake. Te lo digo una vez.');
  await say('vale','Yo dibujé el primer sello. El rey me lo pidió. Aldric me pidió que lo hiciera bien. Lo hice bien. Y después me callé diez años, porque el rey me ofreció la academia.');
  await say('vale','Mañana voy a hablar. Delante de veinte mil personas. Si me tiemblan las piernas, no me mires.');
  if(S.f.edric!=='no'){await N('Llega una carta con un halcón de lacre. Letra recta.');await say('edric','«Estaré en el Coliseo. Si alguien me pregunta qué pasó en la Plaza de la Fuente, voy a responder. Por primera vez en mi vida, sin órdenes. —E.A.»')}
  else{await N('Llega una carta con un halcón de lacre. Dice una sola línea: «Estaré.» Nada más.')}
  await N('Último, en la puerta, pálido y con bastón: Dorian Crane.');
  await say('dorian','Mi abuelo me dio la espada. Lo dije en Solmira y nadie me creyó, porque soy un Crane. Mañana lo voy a decir en el Coliseo, que es más grande.');
  await say('dorian','No te lo digo para que me perdones, Drake. Te lo digo para que no me mires raro cuando suba.');
  S.f.dorian5=1;heal();hideText();save();
}

// ---------- 13. La final: Instituto Real (regla de la Corona)
async function a5c13(){
  await bg('coliseo','gold');music('epico');
  await N('El primer día de la primavera. Veinte mil personas. El Barrio de las Goteras de la capital llenó las gradas de arriba, de pie, porque no hay sillas para todos.');
  await N('En la primera fila, un sombrero amarillo enorme. Yvel, en brazos de su madre. Al lado, Alice, con las manos encendidas, sosteniéndola con su luz.');
  await say('heraldo','¡FINAL DEL GRAN TORNEO! ¡Solmira contra el Instituto Real! ¡Regla de la Corona: tres contra tres! ¡Cada equipo tiene un rey, su capitán! ¡Si cae el rey, pierde el equipo!');
  await say('rhys','Drake. Peleemos bien. Es lo único que no me eligió mi padre.');
  const team=a5team(2);
  const cfg={foe:'rhys',allies:team,music:'jefe5',rule:'Regla de la Corona: los otros dos del Instituto van a por ti cada turno. Ordena «Proteger» para que tu equipo te cubra.',intro:'¡Rhys Marrow y los dos campeones del Instituto rodean al rey de Solmira!',
    dmgMod:(m,dd,b)=>b.vela&&m.kind==='mag'&&!m.sol?dd*.5:dd,
    onRound:async b=>{
      if(b.vela){b.vela++;if(b.vela>=4){b.vela=0;await say2('Felix tira una bomba de humo contra la vela. Se apaga. «Accidente», grita desde la barrera.',1300)}}
      if(b.hp<=0)return;const g=b.order==='guard',d=Math.max(1,Math.round(stats().hp*(g?.02:.06)));S.hp=Math.max(1,S.hp-d);b.hurt=6;bUpd(b);
      await say2(g?`Tu equipo te cubre: los del Instituto solo te rozan. -${d} PV.`:`Los otros dos del Instituto atacan al rey de Solmira: -${d} PV.`,900)},
    onHalf:async b=>{
      await N('Una vela consagrada cae del techo «por accidente». Rueda hasta el lado de Solmira. El rayo negro de Cam se encoge.');
      if(S.f.odileAyuda||(S.aff.odile||0)>=15){
        await N('Desde la barrera, en uniforme de la Guardia, Odile Fenwick saca el estoque. Un corte limpio. La vela se parte en dos y se apaga.');
        await say('odile','Accidente. Igual que el suyo.');aff('odile',4);S.f.odileVela=1}
      else{b.vela=1;await N('Nadie la apaga. Por ahora.')}}};
  await fightUntilWin(cfg,'El rey de Solmira cae. Los jueces dudan. Rhys levanta la mano: «Así no. Repetimos.» La grada lo aplaude.');
  await N('Rhys cae de rodillas. Se quita el guante. Le tiende la mano a Cam.');
  await say('rhys','Llevo tres años renunciando al Favor. Mi padre lo exige. Nunca supe a quién se lo devolvíamos.');
  await N('Rhys mira al palco. A Lord Crane, que no aplaude.');
  await say('rhys','Ahora tengo una idea.');
  await say('heraldo','¡GANA LA ACADEMIA ARCANA DE SOLMIRA! ¡CAPITÁN, CAM DRAKE!');
  await N('Melanie le pone la corona de laurel. Las gradas de arriba, las de las Goteras, cantan una canción que nadie en el palco conoce.');
  gainExp(60,'Campeón del Gran Torneo de las Escuelas');
  S.f.campeon5=1;hideText();save();
}

// ---------- 14. El Favor del Cáliz y el Juicio del Sol
const PRUEBAS={
  acta:'El Acta del Primer Sello',edric:'La declaración de Lord Ashcroft',ley:'El pergamino de la ley de la noche',marca:'Los papeles con la marca de agua',
  dorian:'El testimonio de Dorian',sera:'El testimonio de Seraphine',cinta:'La cinta azul de la final',caracol:'El caracol de Nerea'};
function crowd(n){const t=['Las gradas abuchean','Las gradas murmuran','Las gradas se quedan en silencio','Las gradas escuchan','Las gradas empiezan a creer','Veinte mil personas a favor de Aldric Drake','Veinte mil personas de pie'];toast(t[Math.max(0,Math.min(6,n))],2400)}
async function juicio(){
  const steps=[
    {w:'crane',t:'Aldric Drake abrió la Grieta con un rayo negro. Lo vio toda la ciudad.',ok:'acta',
     good:async()=>{await N('Cam saca el Acta del Primer Sello. La lee en voz alta: «Rito de Cierre. Ejecutores: Aldric Drake, Iria Jace, Morwen Vale.»');await say('vale','(poniéndose de pie) Yo firmé eso. Era un cierre. Lo juro por mi academia y por mi nombre.')}},
    {w:'rey',t:'No hubo tiempo de juicio. La ciudad pedía un culpable.',ok:'edric',
     good:async()=>{await N('Lord Edric Ashcroft baja de las gradas. Sin capa, sin escolta.');await say('edric',S.f.edric==='no'?'(sin mirar a Cam) Lo arresté con su hijo dormido en brazos. No había rito. Había un padre.':'Lo arresté con su hijo dormido en brazos. No había rito. Había un padre. Y yo llevé a ese niño a su casa. Es ese. El campeón.')}},
    {w:'crane',t:'La ley de la noche exigía una vida Kingless. El rey solo protegió a la reina.',ok:'ley',
     good:async()=>{await N('Natalie salta la barrera con el pergamino. Lo levanta al sol del mediodía. Delante de todos aparecen las letras de verdad, y encima, el sol negro.');
       if(S.f.runa){flash();sfx('seal');await N('La runa de la mano de Cam se enciende, verde. Las letras del pergamino se proyectan enormes sobre la arena, para que las lea hasta la última fila: «NINGUNA VIDA SE ENTREGA. NINGUNA.»')}}},
    {w:'rey',t:'¿Y quién iba a escribir eso? ¿Quién falsifica una ley de trescientos años?',ok:'marca',
     good:async()=>{await N(S.f.odileFirma?'Cam levanta los papeles de las apuestas y la orden de arresto, uno al lado del otro, contra el sol.':'Cam levanta los papeles de las apuestas contra el sol.');await say('felix','(desde la barrera, a los gritos) ¡La misma marca! ¡En todas! ¡Un sol negro! ¡Y la paga una sola casa!')}},
    {w:'crane',t:'Eso es un dibujo, muchacho. Un sol. Hay soles en todas partes.',ok:'dorian',
     good:async()=>{await N('Dorian Crane sube a la arena con su bastón. Le tiembla la mano. No la voz.');await say('dorian','Abuelo. Me diste la espada. Con tu mano. La del guante.')}},
    {w:'crane',t:'Mi nieto está enfermo. La espada le comió la razón.',ok:'sera',
     good:async()=>{await N('Una mujer con hábito gris sube a la arena. Seraphine Goddess.');await say('seraphine','Te vi en las reuniones, Ambrose. Cinco años. Firmabas primero.')}}];
  let ok=0;const all=Object.keys(PRUEBAS);
  crowd(0);
  for(const s of steps){
    await say(s.w,s.t);
    const pool=all.filter(k=>k!==s.ok).sort(()=>Math.random()-.5).slice(0,3);const opts=[s.ok,...pool].sort(()=>Math.random()-.5);
    await N('¿Qué prueba presenta Cam?');
    const i=G.auto&&!G.pick?opts.indexOf(s.ok):await choose(opts.map(k=>'Presentar: '+PRUEBAS[k]));
    if(G.auto&&!G.pick){chEl.hidden=true}
    if(opts[i]===s.ok){ok++;sfx('ok');await s.good();crowd(ok)}
    else{sfx('bad');await N(`Cam presenta ${PRUEBAS[opts[i]].toLowerCase()}. Murmullos. No es lo que hacía falta.`);
      await N('Natalie, desde la barrera, levanta la voz: «¡Otra prueba, Drake! ¡La que corresponde!»');await s.good();crowd(ok)}
  }
  return ok;
}
async function a5c14(){
  await bg('coliseo','gold');music('palacio');
  await N('El rey baja del palco con el Cáliz del Primer Sol en una bandeja de oro. Una copa pequeña, blanca, que brilla sola. Lord Crane camina a su lado, como consejero.');
  await say('heraldo','Por tradición, el campeón puede renunciar al Favor en nombre de la Corona...');
  await say('cam','No renuncio. Pido el Favor delante del pueblo, como dice la Ley del Cáliz. Y pido una cosa más.');
  await N('Natalie, desde la barrera, levanta el libro de leyes: el campeón puede hablar delante del rey antes de recibirlo. Trescientos años de ley. Nadie la usó nunca.');
  await say('cam','Mi padre cerró la Grieta. El reino lo sabía.');
  music('juicio');
  await N('El Juicio del Sol. Crane y el rey responden. Cam presenta las pruebas que reunió. Las gradas escuchan.');
  const ok=await juicio();
  S.f.juicio=ok;if(ok>=4)S.f.reyConfiesa=1;
  await N(ok>=5?'El Coliseo entero está en silencio. Ni un abucheo. Ni uno.':ok>=4?'Las gradas ya no abuchean. Murmuran. A favor.':'Las gradas dudan. Pero escuchan.');
  music('triste');
  await say('rey','Basta, Ambrose.');
  await say('rey','Es verdad. Aldric Drake cerró la Grieta la Noche de Ceniza, con su hijo en brazos. Yo lo sabía. Lo firmé igual.');
  await say('rey','Tenía miedo de perder a mi mujer. Y alguien me dio una frase y una salida. «Que alguien cargue con la noche.» Yo la cargué sobre él. Y la perdí a ella de todos modos.');
  await say('rey','Pueblo de Solmira. Aldric Drake no es un traidor. Es el hombre que nos salvó. Y yo soy el hombre que lo mató por cobarde.');
  await N('Silencio de veinte mil personas. En la primera fila, la madre de Cam se tapa la boca con las dos manos.');
  await say('yvel','¡¡ESE ES MI PAPÁ!!');
  const i=await choose(['«No quiero su perdón. Quiero que lo digan en cada plaza del reino.»','«Ahora entrégueme el Cáliz.»','Tenderle la mano al rey']);
  if(i===0){S.f.reyPlazas=1;await say('rey','En cada plaza. En oro. Lo firmo ahora. Esta vez, leyéndolo.')}
  if(i===1){await N('El rey asiente. Levanta la bandeja.')}
  if(i===2){S.f.reyMano=1;aff('stephanie',4);aff('natalie',4);await N('El rey mira la mano de Cam un largo rato. Después la toma. Le tiembla. A él. Al rey.')}
  hideText();save();
}

// ---------- 15. La Orden Darkness
async function a5c15(){
  await bg('coliseo','gold');music('tension');
  await N('Entonces alguien aplaude. Despacio. Dos veces.');
  await say('crane','Precioso. Un rey que por fin dice la verdad. Lástima que la diga tan tarde. Y tan incompleta.');
  await N('Lord Crane se quita el guante. La mano está gris, hecha de ceniza, y en la palma hay un sol negro grabado.');
  await say('crane','Majestad, usted no escribió nada. Firmó. Siempre firmó. Nosotros escribimos.');
  await say('crane','La Noche de Ceniza no la abrió Aldric. La abrimos nosotros. Llevamos trescientos años abriéndola un poco cada vez. La ceniza es poder, chico. El que tiene la ceniza tiene el miedo. Y el que tiene el miedo tiene el reino.');
  await say('crane','Tu padre era el último portador de la Lanza del Sol. Esa noche se nos escapó, con el sol y todo. Lo escondió. En ti. Debajo de toda esa ceniza.');
  await N('En las gradas, decenas de personas se quitan las capas. Debajo, túnicas grises con un sol negro en el pecho. En el palco de la Orden, el arzobispo Caius. Y en la fila de los jueces, con guantes nuevos, blancos...');
  await say('grey','Señor Drake. Examen final.');
  await N('La Orden Darkness rompe las velas consagradas. El humo sube. Y la línea negra del cielo, la que lleva diez años quieta, se abre encima del Coliseo.');
  await bg('coliseo_grieta');music('jefe5');shake();sfx('big');
  await N('La Grieta.');
  await say('crane','Sin copa no hay cura. Sin cura, el miedo dura para siempre.');
  await N('Crane arrebata el Cáliz de la bandeja del rey. La ceniza lo levanta por el aire, hacia la Grieta.');
  await N('En la primera fila, Yvel deja de sonreír.');
  await say('alice','¡Cam! ¡No tengo más que hasta el atardecer!');
  hideText();save();
}

// ---------- 16. Defensa del Coliseo
async function a5c16(){
  await bg('coliseo_grieta');music('combate5');
  await N('De la Grieta caen Centinelas de Ceniza sobre las gradas. La gente grita. Hay que repartir al equipo.');
  if(S.f.caracol)await N('Cam sopla el caracol de Nerea. Un sonido de barco grande. Y por la puerta del agua entra Nerea Brine con veinte marinos, gritando como si fuera su cumpleaños.');
  await N('Saga y los gemelos dibujan runas de escudo en los escalones. Rhys Marrow salta la barrera con la espada de su casa.'+(S.f.lysLibre?' La hermana Lys, sin venda, apaga las últimas velas de la Orden con las manos.':''));
  await N('Brannoc Thorne, que vino a ver el torneo con un helado, deja el helado en un escalón con mucho cuidado. Después levanta a un centinela entero y lo tira a la arena.'+(S.f.corwin==='libre'?' Corwin Hale aparece a su lado: «Drake. Esto sí es un torneo.»':''));
  await N('El rey se queda en la arena, sin corona, con una espada ceremonial, delante de la primera fila. No se mueve. Es lo primero valiente que hace en diez años. Natalie y Stephanie se ponen a su lado. La Llama Real rosada y la Llama Velada negra, juntas.');
  const W=[
    {t:'Primera oleada. Los centinelas caen sobre las gradas altas, donde está el Barrio de las Goteras. Los escalones de madera arden con fuego gris.',best:'mary',ok:'alice'},
    {t:'Segunda oleada. Un centinela enorme rompe la barrera de la primera fila. Detrás está Yvel.',best:'melanie',ok:'vanessa'},
    {t:'Tercera oleada. En el sector de las delegaciones cunde el pánico: hay heridos, niños perdidos, gente que no deja de correr.',best:'alice',ok:'felix'}];
  const allies={mary:'Mary',melanie:'Melanie',alice:'Alice',vanessa:'Vanessa',felix:'Felix'};
  const L={mary:'Mary congela el fuego en el aire. Las llamas grises se quedan quietas, como flores de hielo.',melanie:'El Halcón de Plata de Melanie choca contra el centinela y lo tira de espaldas.',alice:'Alice abre las manos y la luz cae como lluvia tibia. La gente deja de correr.',vanessa:'Vanessa se mueve tan rápido que el centinela no la ve. Lo muerde. Literalmente.',felix:'Felix tira bombas de humo de colores y organiza a los niños en fila, como si fuera una excursión.'};
  let calma=0;
  for(let w=0;w<W.length;w++){const o=W[w];await N(o.t);
    const ks=Object.keys(allies);const i=await choose(ks.map(k=>`Mandar a ${allies[k]}`));const k=ks[G.auto&&!G.pick?ks.indexOf(o.best):i];
    await N(L[k]);
    if(k===o.best){calma+=2;sfx('ok');toast('Las gradas se calman',1800)}else if(k===o.ok){calma+=1;toast('Las gradas aguantan',1800)}else{sfx('bad');await N('Funciona a medias. Otros tienen que ayudar, y se pierde tiempo.')}
    if(w===1)await fightUntilWin({foe:'centinela5',allies:a5team(2),music:'combate5',intro:'¡Un Centinela de Ceniza baja directo hacia Cam!'},'Cam rueda por la arena. Melanie lo levanta del cuello. «Arriba. Te falta el jefe.»');
  }
  S.f.calma5=calma;
  if(calma>=5){gainExp(60,'Ni una persona herida en las gradas');await N('Cuando cae el último centinela, en las gradas no hay ni un herido grave. Las cinco escuelas levantan las armas hacia Solmira.')}
  else{gainExp(30,'Defensa del Coliseo');await N('Cuando cae el último centinela, las gradas están golpeadas, pero de pie.')}
  hideText();save();
}

// ---------- 17. Jefe final: Lord Crane, el Sol Negro
async function transformacion(){
  hideText();music('apolo');
  const lv=S.f.lanzaVieja==='cam';
  await N('Entonces alguien corre por la arena. Pelo rosa, vestido manchado de ceniza, sin aliento. Stephanie. Con una lanza vieja amarrada con alambre.');
  await say('stephanie',lv?'¡Drake! ¡La traje de tu cuarto! ¡Zumba! ¡No para de zumbar! ¡Creo que te está llamando!':'¡Drake! ¡Rompí la vitrina con el codo! ¡Me duele mucho! ¡Zumba! ¡Creo que te está llamando!');
  aff('stephanie',6);
  await N('Cam la toma. La mella negra de la punta se agrieta. Debajo hay oro.');
  await say('natalie','(desde abajo) «Un portador guardará la Lanza del Sol.» Drake. Eres tú. Deja de cargar con la noche.');
  const i=await choose(['«Mi padre cargó con la noche diez años. Yo ya no.»','«No soy un Crane. Soy un Drake. Y los Drake guardamos el sol.»','«Yvel, mira para arriba.»']);
  S.f.frase5=i;
  flash();sfx('eclipse');
  const mem=escenaFondo('solar1',{parts:'gold',nParts:90,crack:1,seq:[[3,'solar2'],[5,'solar3'],[6,'solar4']],
    look:[[640,360,1.04],[640,340,1.16],[640,300,1.26],[640,330,1.02],[640,320,1.12],[640,330,1.0],[640,380,1.12],[640,330,1.0],[640,360,1.06]],rays:{p:[640,250],from:3},flash:[3,6],shake:[1,3],
    glow:[{p:[640,260],r:220,col:'255,210,110',a:.5,from:3}],tint:ph=>ph<1?'rgba(60,50,70,.3)':'rgba(255,200,110,.06)'});
  await black(['Las dos lanzas se juntan.','La ceniza se cae del rayo como la cáscara de un huevo.','Debajo nunca hubo oscuridad. Había un sol tapado. Un eclipse de diez años.']);
  await black(['Y el eclipse se rompe.'],'big');
  await black(['La luz le sube a Cam por los brazos y le llega a la cabeza. El pelo negro se vuelve blanco desde la raíz, brillante como el mediodía. Las cejas también.','Cam abre los ojos. Ya no son oscuros. Son del color del sol.']);
  S.f.solarOn=1;
  await black(['El asta se vuelve blanca y dorada. La punta se abre en una hoja de doce rayos. En el centro, la astilla vieja de la mella brilla como una brasa.','En el asta aparecen letras que nadie en el Coliseo sabe leer: ΑΠΟΛΛΩΝ.','Y veinte mil personas ven salir el sol en mitad de la tarde, encima de la arena. Igual que el día del cadalso.']);
  await mem.stop();
  S.f.lanza='apolo';S.f.apoloForm=1;
  const st=stats();S.hp=Math.min(st.hp,S.hp+Math.round(st.hp*.6));S.mp=st.mp;
  await splash('cam',FORMA_SOL+' · Pelo de luz, ojos de sol');
  await N(`Cam despertó el ${FORMA_SOL}. La Lanza del Eclipse ahora es la Lanza de Apolo. El rayo negro desaparece: su magia ahora es luz solar.`);
  for(const o of newMoves()){sfx('lvl');await N(learnText(o))}
  await N('Ojo de Apolo rompe la coraza de los jefes y ve venir sus golpes. Mediodía reemplaza al Eclipse: cuesta menos vida, no le importa la defensa y cura al equipo.');
}
async function a5c17(){
  await bg('coliseo_grieta');music('jefe5');
  await N('Lord Crane flota delante de la Grieta, con el Cáliz en la mano gris. La ceniza le da vueltas alrededor como un sol al revés.');
  await say('crane','Ven, portador. Muéstrame lo que te dejó tu padre.');
  let first=true;
  await fightUntilWin({foe:'crane1',allies:a5team(3),music:'jefe5',endAt:.6,hpMul:.75,noEc:true,noWard:true,noExp:true,
    rule:'El Sol Negro: tu magia de rayo negro lo cura. Pega con la lanza y con el equipo. La Grieta no deja usar el Eclipse.',intro:'¡Lord Crane, el Sol Negro, abre la mano de ceniza!',
    dmgMod:(m,dd)=>m.kind==='mag'&&!m.sol?-Math.round(dd*.5):dd,
    absorbTxt:n=>{const t=first?`El rayo negro le entra a Crane como agua a la tierra seca. Le gusta. Recupera ${n} PV.`:`Crane se traga el rayo negro: +${n} PV.`;first=false;return t},
    endText:'Crane retrocede en el aire. Se ríe.'},'La ceniza le aplasta el pecho a Cam. Melanie lo levanta. «Otra vez. Con la lanza, no con el rayo.»');
  await say('crane','¿Lo entiendes ahora? Tu rayo es nuestro. Siempre fue nuestro. Eres un Crane que nació en la casa equivocada.');
  await transformacion();
  await bg('coliseo_grieta','gold');music('jefe5');
  await say('crane','...No. Esa luz... esa luz la enterramos.');
  await N('Del palco de los jueces baja el profesor Grey, quitándose los guantes blancos, despacio.');
  await say('grey','Siempre quise ver este examen.');
  await fightUntilWin({foe:'grey5',allies:a5team(2),music:'jefe5',yieldAt:.35,intro:'¡El profesor Lucan Grey entra en la arena!',endText:'Grey levanta las dos manos.'},'Grey se acomoda los guantes. «Suspenso. Puede volver a presentarse.»');
  await say('grey','Aprobado. Con nota. Me retiro antes de que me suspendan.');
  await N('Grey rompe un frasco de humo gris. Cuando el humo se va, ya no está.');
  await say('crane','Cobarde. Siempre fue un cobarde con buenos modales.');
  await fightUntilWin({foe:'crane2',allies:a5team(3),music:'jefe5',endAt:.3,hpMul:.8,noExp:true,
    rule:'Ahora la luz le hace daño. Cuando se cubra con su coraza, rómpela con el Ojo de Apolo o con Mediodía.',intro:'¡Crane se lanza contra el sol con toda su ceniza!',
    dmgMod:(m,dd)=>m.sol?Math.round(dd*1.15):dd,endText:'La ceniza de Crane se rompe en pedazos.'},'La ceniza tapa el sol un momento. Alice le pone las manos en la espalda. «Brilla. Otra vez.»');
  await N('Crane grita. Se tira hacia atrás, adentro de la Grieta, a medias. La Grieta lo traga y lo devuelve enorme: un sol negro del tamaño del palco real, con la cara de un viejo.');
  shake();sfx('big');
  const ext=[];if(S.f.caracol)ext.push({k:'caracol',t:'Caracol de Nerea',d:'Una sola vez',e:'Una ola apaga la ceniza',once:true,fn:async b=>{sfx('whoosh');shake();
    b.chg=0;b.ward=0;b.wardT=0;b.wardCd=3;const d=Math.round(b.e.hp*.08);b.hp-=d;bUpd(b);
    await say2(`Cam sopla el caracol. Una ola enorme entra al Coliseo y apaga la ceniza de la arena: el Sol Negro pierde la fuerza que juntaba y la coraza. ${d} de daño.`,1700)}});
  await fightUntilWin({foe:'cranesol',allies:a5team(3),music:'jefe5',hpMul:.75,extra:ext,autoX:b=>b.chg&&S.f.caracol&&!(b.xUsed||{}).caracol?'caracol':null,
    rule:'La Grieta abierta: cada pocos turnos el Sol Negro carga «Noche Eterna». Páralo con Mediodía o con todo el equipo en «Proteger».'+(S.f.caracol?' Tienes el caracol de Nerea: úsalo una vez.':''),intro:'¡El Sol Negro abre la boca y la tarde se oscurece!',
    endText:'Por un segundo, en el Coliseo, hay dos soles. Después hay uno.'},'La Noche Eterna cae sobre la arena. Pero el sol de Cam sigue ahí, chiquito, encendido. Se levanta.');
  flash();sfx('big');
  await N('Cam salta con la Lanza de Apolo hacia el centro del sol negro. La hoja de doce rayos entra. Y el sol negro se apaga como una vela.');
  await N('Crane cae a la arena. Viejo, sin ceniza, con la mano normal. Vivo. El Cáliz se le escapa de los dedos y cae.');
  if(S.f.melAwake)await N('Un halcón de plata cruza el Coliseo y lo atrapa en el aire. Melanie aterriza con la copa en las manos. Ni una gota.');
  else await N('Melanie se tira de cabeza por la arena y lo atrapa a un palmo del suelo. Ni una gota.');
  await N('La Grieta se encoge. No se cierra. En el cielo queda una línea dorada, delgada como un pelo.');
  await N('Cam baja al suelo. Da tres pasos hacia la primera fila. Hacia el sombrero amarillo.');
  await N('Y se desmaya. Mientras cae, el pelo se le vuelve negro otra vez, de las puntas a la raíz.');
  delete S.f.solarOn;
  gainExp(120,'Lord Crane, el Sol Negro');
  hideText();save();
}

// ---------- 18. El limbo
async function a5c18(){
  hideText();music('limbo');
  const mem=escenaFondo('limbo',{parts:'petal',nParts:70,look:[[640,380,1.12],[520,420,1.35],[520,430,1.5],[900,300,1.35],[640,360,1.1],[520,420,1.45],[300,300,1.3],[640,380,1.18],[640,360,1.05]],
    glow:[{p:[640,520],r:200,col:'255,220,150',a:.35}]});
  await black(['Silencio.','Después, un olor que Cam conoce. Pan. Pan recién hecho.','Abre los ojos en un atardecer que no se termina nunca. Naranja, rosa, dorado. Islas de recuerdos flotan alrededor: el techo remendado de su casa, una fuente con escarcha, un cadalso cubierto de flores amarillas.','Y en el medio, una mesa de cocina. Sentado en el borde, comiendo pan, un hombre alto, de pelo negro con canas en las sienes.']);
  await mem.stop();
  await bg('limbo');
  await say('aldric','Llegas tarde. Tu madre siempre dijo que ibas a ser puntual como yo. Mintió por cariño.');
  await say('cam','...¿Papá?');
  await say('aldric','Siéntate. Hay pan. No es de verdad, pero sabe igual. Aquí casi nada es de verdad. Tú sí.');
  const i=await choose(['Abrazarlo sin decir nada','«¿Por qué no te defendiste?»','«Diez años, papá. Diez años te llamaron traidor.»']);
  if(i===0){await N('Aldric lo abraza fuerte. Le revuelve el pelo, como cuando tenía seis años.');await say('aldric','Creciste. Mucho. Y sigues sin peinarte.')}
  if(i===1)await say('aldric','Porque si me defendía, preguntaban por qué el hijo de Drake tenía las manos negras. Y te iban a buscar ellos. Los del sol negro. Preferí que me miraran a mí.');
  if(i===2)await say('aldric','Lo sé. Desde aquí se oye todo. Cada vez que alguien escupía en esa losa, la sentía en la espalda. Pero cada vez que tu madre te daba de comer, también la sentía. Valía la pena.');
  await say('aldric','Los Drake somos portadores de la Lanza del Sol desde el primer Kingless. La Orden Darkness nos borró de los libros. Arrancaron la página.');
  await say('aldric','Esa noche te pasé el sol por el brazo para cerrar la Grieta. Y vi a Ambrose mirándote. Así que te tapé el sol con ceniza. Te puse un eclipse encima, para que nadie te viera brillar.');
  await say('aldric','Por eso tu rayo era negro. Perdóname. Te hice crecer creyéndote un monstruo para que no te cazaran como a un héroe.');
  await say('aldric','Desde aquí adentro sostengo la herida. Hace un año llegó alguien a ayudarme. Juntos la hacemos más chica. Pero de adentro no se cierra del todo.');
  await N('Detrás de Aldric, sentada en una isla de flores, hay una mujer de pelo rosa oscuro. Las manos le arden con llama negra, tranquila, como una vela.');
  await say('rosalind','Diles a mis hijas que las vi. Desde aquí se ve el Coliseo. Las vi pararse delante de su padre.');
  const j=await choose(['«Ven conmigo. Ya está, ya saben la verdad.»','«¿Cómo la cierro del todo?»','«¿Yvel se va a curar?»']);
  if(j===0)await say('aldric','Todavía no, hijo. Si suelto, se abre. Pero ya hay una puerta. La hicimos para hablar contigo. Algún día la vamos a hacer para salir.');
  if(j===1){S.f.otraMitad=1;await say('aldric','Con la otra mitad. La copa y la lanza fueron hechas juntas. Cuando sepas para qué sirven juntas, ven a buscarme.')}
  if(j===2)await say('aldric','Corre. El sol ya se está poniendo allá afuera. Dale la copa tú. Que te vea hacerlo.');
  await say('aldric','Una cosa más. Dile a tu madre que el pan me sigue saliendo peor que el suyo.');
  await say('aldric','Y Cam. Ya no cargues con la noche. Ni por mí. Lleva el sol. Pesa menos.');
  const m2=escenaFondo('limbo',{parts:'petal',nParts:90,look:[[640,400,1.4],[640,380,1.15],[640,360,1.02]],flash:[2],glow:[{p:[640,420],r:260,col:'255,230,160',a:.5}]});
  await black(['Aldric le pone la mano en el pecho. Luz dorada.','La escalera de luz baja hasta los pies de Cam.','Lo último que ve: su padre de pie en la mesa de cocina, levantando la mano. Detrás, Rosalind. Los dos se hacen chiquitos entre las islas de recuerdos. Iluminados. Saludando.']);
  await m2.stop();
  S.f.limbo=1;hideText();save();
}

// ---------- 19. El atardecer
async function a5c19(){
  await bg('coliseo','gold');music('alba');
  const cand=['mary','stephanie','natalie','melanie','alice','vanessa'];let top=null,tv=-1,tie=false;
  for(const k of cand){const v=S.aff[k]||0;if(v>tv){tv=v;top=k;tie=false}else if(v===tv)tie=true}
  if(tie)await N('Cam abre los ojos en la arena. Le duele todo. Una voz chiquita le grita al oído: «¡HERMANO! ¡DESPIERTA! ¡SE ESTÁ PONIENDO EL SOL!»');
  else await N(`Cam abre los ojos en la arena. Le duele todo. Tiene la cabeza en las piernas de ${NOM[top]}, que no le suelta la mano.`);
  await N('El sol está bajando. Faltan minutos para el atardecer.');
  await say('melanie','No lo solté. Ni una gota.');
  await N('Melanie le pone el Cáliz en las manos. Cam camina hasta la primera fila. Veinte mil personas se callan.');
  await say('yvel','¿Ya? ¿Es ahora? ¿Me tengo que poner bonita?');
  const i=await choose(['«Un sorbo. Como dijiste.»','«Feliz cumpleaños de mentira.»','Dárselo sin hablar']);
  if(i===0)await say('yvel','Un sorbo. Y tú lo levantas. Así lo vemos todos.');
  if(i===1)await say('yvel','¡Es de verdad ahora! ¡Lo decidí!');
  if(i===2)await N('Yvel toma la copa con las dos manos. Lo mira a él, no a la copa.');
  flash();sfx('heal');
  await N('Yvel bebe. La luz del Cáliz es dorada, igual que la lanza. Le sale de la boca un humo gris, el último, que sube y se deshace con el sol.');
  await N('Yvel respira. Hondo. Sin silbido. Se queda quieta un segundo, sorprendida.');
  await say('yvel','...Hermano. No me duele respirar. ¿Así se siente? ¿Todo el mundo respira así?');
  await N('Se baja de los brazos de su madre. Se para sola. Da un paso. Dos. Y se tira encima de Cam.');
  await N('La madre de Cam llora. Por primera vez en todos estos años, delante de alguien.');
  S.f.yvelCurada=1;
  if(S.f.reyPlazas)await N('El rey, sin corona, ordena en voz alta que el nombre de Aldric Drake se escriba en la losa de la Plaza de la Catedral. «En oro. Para que nadie vuelva a escupir en ella.»');
  await N('Natalie sube al palco. Presenta otra vez la Ley del Cáliz. Esta vez no la vota el Consejo. La vota el Coliseo.');
  await N('Veinte mil manos arriba. Natalie, por primera vez, sonríe delante de todos.');
  aff('natalie',3);hideText();save();
}

// ---------- 20. El baile y el balcón: Stephanie
async function a5c20(){
  S.f.baile5=1;await bg('jardines_baile','night');music('baile');
  await N('Esa noche, el Baile de la Primavera en los jardines del palacio. Faroles en los árboles, músicos en una glorieta, las cinco escuelas mezcladas. Brannoc baila con Nerea. Nadie sabe quién lleva a quién.');
  const cand=['stephanie','natalie','melanie','mary','alice','vanessa'].filter(k=>k==='stephanie'||(S.aff[k]||0)>=15);
  if(S.f.odileDeleg&&(S.aff.odile||0)>=15)cand.push('odile');
  await N('¿Con quién baila Cam?');
  const i=await choose(cand.map(k=>'Bailar con '+(NOM[k]||CH[k].n.split(' ')[0])));const k=cand[i];S.f.baile=k;
  const r=await pulseGame({tip:'Toca al compás para no pisarle los pies',rounds:5,speed:1500,step:120,label:n=>['Un paso','Una vuelta','Otro paso','La vuelta grande','El final'][n]});
  aff(k,r.hits>=4?6:3);
  const L={stephanie:'¡Me pisaste una vez! Una sola. Lo anoto como victoria.',natalie:'Bailas como lees leyes. Mal, pero con convicción.',melanie:'Si me pisas otra vez, lo tomo como un reto.',mary:'Contaste los pasos en voz alta. Toda la canción. Me gustó.',alice:'La Orden dice que no se baila en las fiestas. La Orden no ha bailado contigo.',vanessa:'Mírate. El hijo del traidor bailando en el palacio. Mi padre no se lo va a creer.',odile:'Bailas mejor que lo que peleas con estoque. No es un cumplido. O sí. Todavía no lo sé.'};
  await say(k,L[k]);
  if(k!=='stephanie')await N('Cuando termina la música, alguien le toca el hombro. Una mano con un anillo de la Casa Real. Stephanie. «Ven. Tengo una pregunta pendiente.»');
  await bg('jardines_baile','night');music('romance');
  await N('El balcón de la torre. La misma ventana redonda desde la que una niña de siete años vio el rayo. Stephanie ya no lleva el cuaderno de preguntas.');
  await say('stephanie','Pregunta uno, hace un año: ¿es verdad que cerraste la Grieta? Sí.');
  await say('stephanie','Pregunta dos: ¿por qué tu familia vive con el techo remendado? Porque mi padre los dejó así.');
  await say('stephanie','Pregunta tres, la del pasillo, cuando casi nos besamos. No te la hice. Me dio miedo.');
  await say('stephanie',S.f.reyMano?'Hoy le pediste el Cáliz a mi padre delante de todos. Y después le tendiste la mano.':'Hoy hiciste que mi padre dijera la verdad. Nadie había podido. Ni yo.');
  await say('stephanie','Así que tengo la pregunta tres otra vez. Y esta vez te la hago. ¿Te gusto, Cam Drake?');
  const r2=await choose(['«Tú también me gustas. Solo tú.»','«Me gustas, Stephanie. Pero todavía no sé qué siento por todas. No te quiero mentir.»','«¿Esa es la pregunta tres? Porque la respuesta es sí.»','«Eres muy importante para mí, Stephanie. Como amiga.»']);
  S.f.rtSteph5=['unica','abierta','broma','amiga'][r2];
  if(r2<3){aff('stephanie',12);S.f.kissSteph=1;save();await kissScene('stephanie',S.f.rtSteph5)}
  else{aff('stephanie',4);await say('stephanie','...Anotado. «Amigo.» Con letra chiquita. Para poder borrarlo algún día.')}
  delete S.f.baile5;hideText();save();
}

// ---------- 20b. Las hermanas
async function a5n5(){
  if(!(S.f.kissSteph&&S.f.kissNat))return;
  await bg('salon','gold');music('princesa');
  await N('A la mañana siguiente. El comedor del palacio. Stephanie entra dando saltitos. Natalie está leyendo.');
  await say('stephanie','Natalie. Tengo que contarte algo. Es un asunto de Estado.');
  await say('natalie','(sin levantar la vista) ¿Que besaste a Drake en el balcón con fuegos artificiales? Lo vio media capital. Creyeron que era parte del baile.');
  await say('stephanie','...¿Cómo lo...?');
  await say('natalie','Yo lo besé antes. En la azotea. Sin fuegos. Con más estilo.');
  await N('Silencio. Las dos miran a la puerta. Cam acaba de entrar con un plato de pan.');
  await say('stephanie','(con Natalie, a la vez) Drake.');
  const i=await choose(['«Puedo explicarlo.»','«Las Kingless lo comparten todo, ¿no?»','Dar media vuelta y salir con el pan']);
  if(i===0)await say('natalie','No puedes. Siéntate.');
  if(i===1){await N('Stephanie le tira una servilleta. Natalie casi se ríe. Casi.')}
  if(i===2){await N('Natalie abre el paraguas, bajo techo, para taparse la sonrisa.')}
  await say('stephanie','Esto lo vamos a hablar.');
  await say('natalie','Después de que termine todo. Ahora hay una Grieta en el cielo y una ley que aplicar.');
  hideText();save();
}

// ---------- 21. Epílogo del reino
async function a5c21(){
  await bg('plaza_catedral','gold');music('alba');
  await N('Una semana después.');
  await N(S.f.reyPlazas?'El nombre de Aldric Drake, en oro, en la losa de la plaza. La gente deja flores amarillas. El niño que escupió deja una.':'La losa de la plaza amanece llena de flores amarillas. Nadie sabe quién empezó. El niño que escupió deja una.');
  await N('Al apellido Drake le devuelven el título y las tierras. La madre de Cam pide una sola cosa: un techo que no gotee. «Lo demás, que lo guarden. No me gusta tener cosas que se pueden quitar.»');
  await N(S.f.brazalCam?'El Edicto de Ceniza queda suspendido. Cam y Vanessa rompen sus brazales en la Plaza de los Brazales, los dos a la vez, delante de todos. El padre de Vanessa se ríe. Fuerte. Cinco segundos seguidos.':'El Edicto de Ceniza queda suspendido mientras el Consejo lo revisa. Vanessa rompe su brazal en la Plaza de los Brazales. Su padre dice cinco palabras seguidas. Es un récord.');
  await N('Lord Crane, en el calabozo del palacio. No habla. Sonríe. Dorian va a visitarlo. Llega hasta la puerta. No entra.');
  await N('El rey deja la corona en el cojín por un tiempo y el gobierno en manos de un Consejo de regencia, «hasta que aprenda a no firmar sin leer». Natalie tiene un asiento. Stephanie, otro.');
  await N('Alice elige arzobispo: la hermana Lys Aurel. Sin venda.');
  await N('Edric Ashcroft le escribe a Melanie una carta sin ninguna orden. Melanie la lee cuatro veces.');
  await N('Felix cierra la libreta de apuestas. Para siempre. Al día siguiente abre otra. «Es de otra cosa», dice. «De quién se casa con quién.»');
  await bg('patio','gold');music('academia');
  await N('Y en Solmira, en el patio de la academia, una niña con sombrero amarillo corre. Corre de verdad. Se cae. Se levanta. Sigue corriendo.');
  hideText();save();
}

// ---------- 22. Gancho final
async function a5c22(){
  await bg('','night');music('misterio');
  await black(['Esa misma noche. Lejos de la capital.']);
  await N('Un barco sin bandera en el mar del sur. En la proa, dos figuras: un hombre con hábito blanco y un hombre con guantes blancos.');
  await say('grey','Crane cayó. El chico tiene la lanza. Y la Grieta tiene una puerta.');
  await say('caius','Crane era el sol negro de la capital. No el único. Hay cuatro reinos más, Lucan.');
  await say('grey','Siempre me gustaron los exámenes con varias preguntas.');
  await black(['Y más lejos. Dentro de la Grieta.']);
  await bg('limbo_solos');music('limbo');
  await N('La mesa de cocina, en el atardecer eterno. Aldric le pasa el pan a Rosalind.');
  await say('aldric','Lo hizo bien.');
  await say('rosalind','Lo hizo mejor que nosotros.');
  await N('Aldric mira hacia arriba, hacia la línea dorada del cielo.');
  await say('aldric','Ahora falta la otra mitad.');
  await black(['FIN DEL ACTO 5','Continuará · Acto 6'],'big',1);
  const a=S.aff,ks={unica:'«Solo tú»',abierta:'con la verdad por delante',broma:'entre risas'};
  await black([`Nivel de Cam: ${S.lv}`,`Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}   ·   Melanie ♥ ${a.melanie}   ·   Mary ♥ ${a.mary}`,`Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}   ·   Odile ♥ ${a.odile||0}   ·   Felix ★ ${a.felix||0}`,
    `Cam despertó el ${FORMA_SOL} · Lanza de Apolo`,'Yvel está curada.',`El reino escuchó la verdad: ${S.f.juicio||0} de 6 pruebas.`,
    S.f.kissNat?`Natalie te besó en la azotea, ${ks[S.f.rtNat5]}.`:'Natalie te ve como un amigo, por ahora.',S.f.kissSteph?`Stephanie te besó en el balcón, ${ks[S.f.rtSteph5]}.`:'Stephanie te ve como un amigo, por ahora.',
    S.f.odileDeleg?'Odile Fenwick escribió la primera página de su vida.':''].filter(Boolean),'',1);
  hideText();save();
}

const ACT5=[a5c0,a5c1,a5n1,a5c2,a5ft1,a5c3,a5n2,a5c4,a5n3,a5c5,a5c6,a5c7,a5ft2,a5c8,a5c9,a5n4,a5c10,a5c11,a5c12,a5c13,a5c14,a5c15,a5c16,a5c17,a5c18,a5c19,a5c20,a5n5,a5c21,a5c22];

// =====================================================================
// ================= ACTO 6 · Marea alta =======================
// =====================================================================
function playa(){return !!(S.f&&S.f.playa)} // trajes de baño: solo en la isla del Acto 6
CH.coral={n:'Abuela Coral',c:'#7fe8d8',img:'coral'};
CH.silas={n:'Capitán Silas Kerr',c:'#d8a060',img:'silas'};
CH.pirata={n:'Cazatesoros',c:'#c8a078',img:'silas'};
// retratos en traje de baño mientras dure la isla
for(const k of ['cam','mary','vanessa','alice','melanie','stephanie','natalie','felix','nerea']){const d=Object.getOwnPropertyDescriptor(CH[k],'img'),g=d.get||(()=>d.value);
  Object.defineProperty(CH[k],'img',{get(){return playa()?k+'_playa':g()},configurable:true})}
ASSETS.push('playa','fogata','aldea','cueva','muelle','barco','arrecife','templo','casa_nueva',
  'llegada','recuerdo_orilla','recuerdo_traicion','casa_familia',
  'cam_playa_full','mary_playa_full','vanessa_playa_full','alice_playa_full','melanie_playa_full','stephanie_playa_full','natalie_playa_full','felix_playa_full','nerea_playa_full','coral_full','silas_full');

// sprites en traje de baño (pixel art del combate y las plataformas)
Object.assign(LOOK,{
  camP:{skin:'#e8b996',hair:'#16121c',hair2:'#f2c14e',style:'short',top:'#2ab8c8',top2:'#1a8a9a',chest:'#e8b996',sleeve:'#2ab8c8',belt:'#f2c14e',legs:'#e0503a',legs2:'#c03a2a',boot:'#e8b996',wpn:'lance',lanceT:'apolo',eye:'#c08a10'},
  maryP:{skin:'#f6d8c4',hair:'#eef2ff',hair2:'#b9c4ea',style:'long',top:'#3f92e6',top2:'#2f7fd0',sleeve:'#f6d8c4',dress:'#bfe8ff',dress2:'#9fd4ff',trim:'#ffffff',boot:'#f6d8c4',wpn:'orb',orb:'#9fe0ff',eye:'#2e6ee0'},
  vanessaP:{skin:'#f3d6d6',hair:'#16101a',hair2:'#c4263d',style:'long',top:'#c4263d',top2:'#8a1428',sleeve:'#f3d6d6',dress:'#2a1018',dress2:'#16101a',trim:'#c4263d',boot:'#f3d6d6',wpn:'orb',eye:'#e0203a'},
  aliceP:{skin:'#f6dcc8',hair:'#f2d27a',style:'long',hair2:'#fff0b0',top:'#ffffff',top2:'#f4e6c0',sleeve:'#f6dcc8',dress:'#ffe9a0',dress2:'#f2d27a',trim:'#d8a83a',boot:'#f6dcc8',wpn:'staff',eye:'#3a9a5a'},
  melanieP:{skin:'#f2cdb4',hair:'#d8401f',hair2:'#ff7a3a',style:'pony',top:'#2a4a8a',top2:'#1a3466',sleeve:'#f2cdb4',legs:'#2a4a8a',legs2:'#1a3466',belt:'#ffa066',boot:'#f2cdb4',wpn:'sword',eye:'#c48a1a',ribbon:'#ffffff'},
  stephanieP:{skin:'#f8dcd0',hair:'#ff8ac8',hair2:'#ffc0e0',style:'long',top:'#ff5ab0',top2:'#e0409a',sleeve:'#f8dcd0',dress:'#ffd0ea',dress2:'#f4a8d0',trim:'#f2c14e',boot:'#f8dcd0',wpn:'orb',orb:'#ff5ab0',eye:'#c03a8a'},
  natalieP:{skin:'#f2dcd8',hair:'#14101c',hair2:'#4a3070',style:'long',top:'#2a2030',top2:'#14101c',sleeve:'#f2dcd8',dress:'#6a4aa8',dress2:'#4a3070',trim:'#9a7ad8',boot:'#f2dcd8',wpn:'orb',orb:'#8a4dff',eye:'#8a4dff'},
  felixP:{skin:'#efc8a4',hair:'#8a5226',hair2:'#b8763a',style:'short',top:'#f2c14e',top2:'#e0a020',chest:'#efc8a4',sleeve:'#f2c14e',legs:'#3fae5a',legs2:'#2a8a44',boot:'#efc8a4',eye:'#2a6a3a'},
  nereaP:{skin:'#d8a882',hair:'#3fd8d0',hair2:'#9ff8f0',style:'pony',top:'#2a5a8a',top2:'#1a3a5a',sleeve:'#d8a882',legs:'#3fd8d0',legs2:'#2ab8b0',belt:'#f2c14e',boot:'#d8a882',wpn:'sword',eye:'#1a6a6a',ribbon:'#f2c14e'},
  silas:{skin:'#c8946a',hair:'#2a1a14',style:'short',top:'#6a2a1a',top2:'#4a1a10',chest:'#e8dcc0',sleeve:'#6a2a1a',legs:'#2a2430',belt:'#f2c14e',cape:'#1a1018',boot:'#1a1018',wpn:'sword',eye:'#ffb020'},
  pirata:{skin:'#d8a47a',hair:'#3a2a1a',style:'short',top:'#e8dcc0',top2:'#c8b89a',sleeve:'#3a5a8a',legs:'#3a3040',belt:'#8a6a3a',boot:'#1a1018',wpn:'chain',eye:'#1a1010'}
});
function serpArt(){const c=mk(80,60),p=P(c),b='#2ab8c8',b2='#7fe8f0',b3='#1a7a9a';
 for(let i=0;i<5;i++){const x0=8+i*12,y0=44-Math.sin(i*1.3)*8;p.e(x0,y0,9,7,i%2?b:b3);p.e(x0,y0-3,6,3,b2)}
 p.e(66,22,11,9,b);p.e(66,19,8,5,b2);p.p([[70,24],[80,28],[71,31]],b3);
 for(let i=0;i<4;i++)p.p([[54+i*5,14],[57+i*5,4],[60+i*5,14]],'#ff8ac8');
 p.r(68,18,3,3,'#ffd24a');p.d(69,18,'#fff');p.d(76,28,'#fff');p.d(78,27,'#fff');
 for(const [a,q] of [[10,52],[30,54],[46,50]])p.e(a,q,4,2,'rgba(255,255,255,.7)');return outline(c,'#06202a')}
function medusaArt(){const c=mk(34,42),p=P(c);
 p.e(17,13,13,11,'rgba(255,150,210,.85)');p.e(17,10,9,6,'#ffd0ea');p.e(13,8,3,2,'#ffffff');
 for(let i=0;i<5;i++){const x0=7+i*5;p.l(x0,20,x0+(i%2?2:-2),30,'#ff8ac8');p.l(x0+(i%2?2:-2),30,x0,40,'#c86ab0')}
 p.r(12,14,2,3,'#2a1030');p.r(20,14,2,3,'#2a1030');p.r(15,19,4,1,'#2a1030');return outline(c,'#2a0a20')}
function cangrejoArt(){const c=mk(44,30),p=P(c),b='#ff6a3a',b2='#ffa070';
 p.e(22,18,13,8,b);p.e(22,16,10,5,b2);p.e(6,10,6,5,b);p.e(38,10,6,5,b);p.p([[2,6],[8,8],[4,12]],b2);p.p([[42,6],[36,8],[40,12]],b2);
 for(let i=0;i<3;i++){p.l(12-i*3,22,6-i*3,29,b);p.l(32+i*3,22,38+i*3,29,b)}
 p.r(17,8,2,5,b);p.r(25,8,2,5,b);p.e(18,7,2,2,'#fff');p.e(26,7,2,2,'#fff');p.d(18,7,'#000');p.d(26,7,'#000');p.r(19,19,6,1,'#7a1a10');return outline(c,'#2a0a08')}
function coralGuardArt(){const c=golemArt(true),x=c.getContext('2d');let im;try{im=x.getImageData(0,0,c.width,c.height)}catch(e){return c}const d=im.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=(d[i]+d[i+1]+d[i+2])/3;if(d[i+2]>200&&d[i]>140&&d[i+1]<140){d[i]=120;d[i+1]=250;d[i+2]=230}else if(l<120){d[i]=180+l*.5;d[i+1]=80+l*.6;d[i+2]=120+l*.6}}
 x.putImageData(im,0,0);const p=P(c);for(const [a,q] of [[14,18],[48,16],[30,4],[8,30],[56,30]]){p.l(a,q,a-3,q-6,'#ffb0d8');p.l(a,q,a+3,q-7,'#ff8ac8');p.d(a-3,q-6,'#fff')}return c}
function ballenaArt(){const c=mk(120,60),p=P(c),b='#4a8ad8',b2='#9fd4ff';
 p.e(56,32,48,22,b);p.e(56,40,42,12,b2);p.p([[104,30],[120,16],[116,34],[120,50],[102,38]],b);p.r(30,26,4,4,'#0a1a3a');p.d(31,26,'#fff');
 for(let i=0;i<6;i++)p.l(22+i*6,44,24+i*6,52,'#6aaae8');p.p([[50,10],[56,2],[60,10]],'#bfe8ff');p.p([[46,6],[50,0],[54,8]],'#bfe8ff');return outline(c,'#0a1a3a')}
{const old=buildSprites;buildSprites=function(){old();SPR.serpiente=[serpArt()];SPR.medusa=[medusaArt()];SPR.cangrejo=[cangrejoArt()];SPR.coralg=[coralGuardArt()];SPR.ballena=[ballenaArt()];
  for(const k of ['camP','maryP','vanessaP','aliceP','melanieP','stephanieP','natalieP','felixP','nereaP','silas','pirata'])SPR[k]=[human(LOOK[k],0),human(LOOK[k],1)]}}
{const old=drawSpr;drawSpr=function(k,...a){if(playa()&&SPR[k+'P'])return old.call(this,k+'P',...a);return old.call(this,k,...a)}}

Object.assign(FOES,{
  espuma:{n:'Serpiente de Espuma',hp:420,atk:38,def:14,exp:260,spr:'serpiente',sc:2.2,weak:'fis',tier:'elite',moves:[
    {n:'Coletazo',pow:1.1,acc:92,w:5},{n:'Ola de espuma',pow:.6,acc:90,hits:2,fx:{st:'accDown',ch:40},w:3},{n:'Mordida salada',pow:1.6,acc:78,fx:{st:'bleed',ch:30},w:2}]},
  medusas:{n:'Medusas de la Cueva',hp:220,atk:36,def:12,exp:90,spr:'medusa',sc:2.4,weak:'mag',tier:'common',moves:[
    {n:'Picadura',pow:1,acc:92,fx:{st:'stun',ch:15},w:5},{n:'Brillo rosado',fx:{st:'accDown',ch:60},w:2}]},
  cangrejo:{n:'Cangrejo Ermitaño Gigante',hp:240,atk:37,def:18,exp:100,spr:'cangrejo',sc:2.4,weak:'mag',tier:'common',moves:[
    {n:'Pinza',pow:1.1,acc:92,w:5},{n:'Doble pinza',pow:.6,acc:90,hits:2,w:2},{n:'Esconderse en la concha',buff:'atk',w:1}]},
  coralg:{n:'Guardián de Coral',hp:1500,atk:40,def:17,exp:700,spr:'coralg',sc:2.2,weak:'mag',tier:'boss',bigN:'Marea de Hondamar',moves:[
    {n:'Puño de coral',pow:1.1,acc:92,w:5},{n:'Lluvia de conchas',pow:.5,acc:90,hits:3,w:2},{n:'Corriente fría',fx:{st:'atkDown',ch:70},w:2},{n:'Abrazo del arrecife',pow:1.7,acc:76,fx:{st:'stun',ch:25},w:2}]},
  piratas:{n:'Cazatesoros de Kerr',hp:260,atk:38,def:14,exp:120,spr:'pirata',sc:2.6,human:1,tier:'elite',moves:[
    {n:'Cadena de ancla',pow:1,acc:92,fx:{st:'bleed',ch:25},w:5},{n:'Red de pesca',fx:{st:'accDown',ch:60},w:2},{n:'Golpe sucio',pow:1.6,acc:76,w:2}]},
  silas:{n:'Capitán Silas Kerr',hp:1300,atk:41,def:16,exp:800,spr:'silas',sc:2.6,human:1,tier:'boss',bigN:'Sol Negro del Mar',moves:[
    {n:'Sable del sol negro',pow:1.1,acc:93,fx:{st:'bleed',ch:30},w:5},{n:'Pistola de pólvora negra',pow:1.5,acc:80,w:2},{n:'Humo de cañón',fx:{st:'accDown',ch:70},w:2},{n:'Abordaje',pow:.55,acc:90,hits:3,w:2}]}
});
Object.assign(TIER,{espuma:'elite',medusas:'common',cangrejo:'common',coralg:'boss',piratas:'elite',silas:'boss'});
ALLY.nerea={atk:'Sable de proa',heal:'Agua de la laguna',guard:'Muro de olas',col:'#5fe0d8'};

// la cueva de las mareas (plataformas): roca turquesa y coral
{const old=plBuildLayer;plBuildLayer=function(){if(PLD.theme!=='cave')return old();
  const c=document.createElement('canvas');c.width=PLD.W*T;c.height=PLD.H*T;const x=c.getContext('2d');
  const C={st:'#2a8a9a',st2:'#227888',hi:'#7fe8f0',top:'#ff8ac8',ol:'#062a30',led:'#c88a5a',led2:'#f0c08a'};
  for(let ty=0;ty<PLD.H;ty++)for(let tx=0;tx<PLD.W;tx++){const ch=PLD.g[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='#'){const up=plTile(tx,ty-1)!=='#';x.fillStyle=C.ol;x.fillRect(X0,Y0,T,T);x.fillStyle=(tx+ty)%2?C.st:C.st2;x.fillRect(X0+1,Y0+1,T-2,T-2);
      x.fillStyle=C.hi;x.fillRect(X0+2,Y0+2,5,1);x.fillRect(X0+9,Y0+9,4,1);
      if(up){x.fillStyle=C.ol;x.fillRect(X0,Y0,T,4);x.fillStyle=C.top;x.fillRect(X0,Y0+1,T,3);x.fillStyle='#ffe0f0';x.fillRect(X0+2+(tx%3)*4,Y0,2,2)}}
    if(ch==='='){x.fillStyle=C.ol;x.fillRect(X0,Y0,T,7);x.fillStyle=C.led;x.fillRect(X0,Y0+1,T,5);x.fillStyle=C.led2;x.fillRect(X0,Y0+1,T,2)}
    if(ch==='^'){for(let i=0;i<2;i++){const bx=X0+i*8;x.fillStyle=C.ol;x.beginPath();x.moveTo(bx,Y0+T);x.lineTo(bx+4,Y0+5);x.lineTo(bx+8,Y0+T);x.fill();
      x.fillStyle='#ff6ab0';x.beginPath();x.moveTo(bx+1.5,Y0+T-1);x.lineTo(bx+4,Y0+7);x.lineTo(bx+6.5,Y0+T-1);x.fill()}}}
  return c}}
const CU_MAP={map:[
'#......................................................................................................#',
'#......................................................................................................#',
'#......................................................................................................#',
'#......................................................................................................#',
'#..............................................................................................E.......#',
'#.....................................................................................3...A....E.......#',
'#..............................................V...........................==......#################...#',
'#..........................2.................=====.....................==.........#####################',
'#......................######.........==..............s..........==............#######################',
'#..P..........w........######...^^............................w.........M.......########################',
'############...###########################....######################.........##########################',
'############...###########################....######################.........##########################']};
// el punto 1 va al principio del pasillo
CU_MAP.map[9]=CU_MAP.map[9].slice(0,8)+'1'+CU_MAP.map[9].slice(9);
const PLAT_CUEVA={id:'pcueva',pre:'pc_',theme:'cave',bg:'cueva',cls:'',hud:'Mareas',vflag:'cuV',set:n=>{S.f.cuN=n},foes:{w:'cangrejo',s:'medusas',A:'cangrejo'},mr:40,map:CU_MAP.map};

// ---------- minijuego nuevo: bucear hasta el templo (subir y bajar, esquivar medusas, juntar burbujas de aire)
async function bucear(o={}){
  G.mode='dive';hideText();cv.hidden=false;
  const W=320,H=180,goal=o.dist||2400;let tries=0;
  toast('Toca arriba o abajo de la pantalla para nadar (o ▲ ▼). Esquiva las medusas y junta burbujas de aire',4200);
  for(;;){tries++;
    const r=await new Promise(res=>{
      const st={y:90,vy:0,air:100,dist:0,hits:0,inv:0,t:0,foes:[],bub:[],cur:[],end:false};let up=false,dn=false;
      const easy=Math.min(.5,(tries-1)*.18);
      const pd=e=>{const rc=cv.getBoundingClientRect();const yy=(e.clientY-rc.top)/rc.height*H;if(yy<st.y)up=true;else dn=true};
      const pu=()=>{up=dn=false};
      const kd=e=>{if(e.key==='ArrowUp'||e.key==='w'){up=true;e.preventDefault()}if(e.key==='ArrowDown'||e.key==='s'){dn=true;e.preventDefault()}};
      const ku=e=>{if(e.key==='ArrowUp'||e.key==='w')up=false;if(e.key==='ArrowDown'||e.key==='s')dn=false};
      stage.addEventListener('pointerdown',pd);addEventListener('pointerup',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
      const done=v=>{if(st.end)return;st.end=true;stage.removeEventListener('pointerdown',pd);removeEventListener('pointerup',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);res(v)};
      let last=performance.now();
      const loop=now=>{if(st.end)return;const steps=G.fast?3:Math.max(1,Math.min(4,Math.round((now-last)/16.67)));last=now;
        for(let s=0;s<steps&&!st.end;s++){st.t++;
          if(G.auto){const near=st.foes.filter(f=>f.x>60&&f.x<150).sort((a,b)=>a.x-b.x)[0],bb=st.bub.filter(b=>b.x>60&&b.x<170)[0];let ty=bb?bb.y:90;if(near&&Math.abs(near.y-st.y)<34)ty=near.y>st.y?Math.max(22,near.y-50):Math.min(158,near.y+50);up=ty<st.y-4;dn=ty>st.y+4}
          st.vy+=(dn?.22:0)-(up?.22:0);st.vy*=.9;st.y=clamp(st.y+st.vy,16,164);
          const sp=1.6+st.dist/goal*1.2;st.dist+=sp;st.air-=(.085-easy*.05);if(st.inv>0)st.inv--;
          if(st.t%Math.round(46+easy*30)===0)st.foes.push({x:W+20,y:20+Math.random()*140,ph:Math.random()*6});
          if(st.t%70===0)st.bub.push({x:W+20,y:24+Math.random()*130});
          if(st.t%160===80)st.cur.push({x:W+40,y:30+Math.random()*120,dir:Math.random()<.5?-1:1});
          for(const f of st.foes){f.x-=sp+.3;f.y+=Math.sin(st.t/20+f.ph)*.6}
          for(const b of st.bub){b.x-=sp;b.y-=.25}
          for(const c of st.cur){c.x-=sp;if(Math.abs(c.x-60)<30&&Math.abs(c.y-st.y)<26)st.vy+=c.dir*.18}
          st.foes=st.foes.filter(f=>f.x>-30);st.bub=st.bub.filter(b=>b.x>-20);st.cur=st.cur.filter(c=>c.x>-60);
          for(const b of st.bub)if(!b.got&&Math.abs(b.x-60)<14&&Math.abs(b.y-st.y)<14){b.got=1;st.air=Math.min(100,st.air+26);sfx('ok')}
          st.bub=st.bub.filter(b=>!b.got);
          if(st.inv<=0)for(const f of st.foes)if(Math.abs(f.x-60)<15&&Math.abs(f.y-st.y)<15){st.hits++;st.inv=70;st.air-=12;sfx('bad');shake();break}
          if(st.air<=0||st.hits>=4)done({ok:false,why:st.air<=0?'air':'hits'});
          if(st.dist>=goal)done({ok:true,hits:st.hits,air:Math.round(st.air)})}
        // dibujo
        X.clearRect(0,0,W,H);X.fillStyle='rgba(10,90,140,.25)';X.fillRect(0,0,W,H);
        X.save();X.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const lx=((i*80-st.dist*.3)%400+400)%400-40;X.fillStyle='rgba(200,250,255,.07)';X.beginPath();X.moveTo(lx,0);X.lineTo(lx+30,0);X.lineTo(lx+70,H);X.lineTo(lx+40,H);X.fill()}X.restore();
        for(const c of st.cur){X.strokeStyle='rgba(255,255,255,.5)';X.lineWidth=2;for(let k=0;k<3;k++){X.beginPath();X.arc(c.x+k*14,c.y,9,c.dir>0?.3:3.4,c.dir>0?2.8:5.9);X.stroke()}}
        for(const b of st.bub){X.strokeStyle='#e8fbff';X.lineWidth=2;X.beginPath();X.arc(b.x,b.y,6,0,7);X.stroke();X.fillStyle='rgba(200,245,255,.35)';X.fill();X.fillStyle='#fff';X.fillRect(b.x-3,b.y-3,2,2)}
        for(const f of st.foes)X.drawImage(SPR.medusa[0],Math.round(f.x-11),Math.round(f.y-14),22,27);
        if(!(st.inv>0&&st.t%8<4)){const sp2=SPR[playa()?'camP':'cam'][Math.floor(st.t/12)%2];X.save();X.translate(60,st.y);X.rotate(-Math.PI/2.3);X.drawImage(sp2,-13,-17,26,34);X.restore()}
        for(let k=0;k<2;k++){const by=st.y-8-((st.t*.8+k*12)%24);X.strokeStyle='rgba(255,255,255,.7)';X.beginPath();X.arc(66+k*3,by,2,0,7);X.stroke()}
        // barras
        X.fillStyle='#000a';X.fillRect(10,8,104,10);X.fillStyle=st.air>30?'#7fe8f0':'#ff6f7d';X.fillRect(12,10,Math.max(0,st.air),6);X.fillStyle='#fff';X.font='bold 9px Nunito,sans-serif';X.textAlign='left';X.fillText('AIRE',118,16);
        X.fillStyle='#000a';X.fillRect(206,8,104,10);X.fillStyle='#ffd76a';X.fillRect(208,10,100*Math.min(1,st.dist/goal),6);X.fillStyle='#fff';X.textAlign='right';X.fillText('TEMPLO',202,16);
        X.textAlign='left';X.fillText('♥'.repeat(Math.max(0,4-st.hits)),12,30);
        if(!st.end)(G.fast?setTimeout:requestAnimationFrame)(()=>loop(performance.now()),0)};
      loop(performance.now());
    });
    if(r.ok){cv.hidden=true;X.clearRect(0,0,W,H);G.mode='story';return {tries,hits:r.hits,air:r.air}}
    cv.hidden=true;
    await N(r.why==='air'?'A Cam se le acaba el aire. Nerea lo agarra del tobillo y lo sube como a un pescado. «Otra vez. Y esta vez junta burbujas, genio.»':'Demasiadas picaduras. Cam sube a la superficie con el brazo dormido. Alice se lo cura con una luz tibia. «Las medusas no muerden. Tú te les tiras encima.»');
    await choose(['Bucear otra vez']);cv.hidden=false;G.mode='dive';
  }
}

// ---------- defaults si alguien empieza en el Acto 6
function a6defaults(){
  S.f.act=6;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=1;S.f.nat=1;S.f.felixIn=true;
  if(S.f.lanza!=='apolo'||!S.f.apoloForm){if(S.lv<=1){S.lv=27;S.exp=0}S.f.lanza='apolo';S.f.apoloForm=1;S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,22);S.aff.natalie=Math.max(S.aff.natalie||0,20);S.aff.felix=Math.max(S.aff.felix||0,16)}
  S.f.yvelCurada=1;S.f.caracol=1;delete S.f.baile5;
  for(const k in S.f)if(/^(playa|ft6|a6viaje|a6noche|a6comparte|a6tabla\d|a6ballena|a6silas|a6buceo|a6canto|a6pacto|a6cofre|a6carta|nereaSirena|pc_.*|cuN|cuV)$/.test(k))delete S.f[k];
  S.pot=Math.max(S.pot,3);heal();save();
}
function a6team(n=3){const t=[S.f.a6viaje||'mary'];for(const k of['nerea','melanie','mary','vanessa','alice','stephanie','natalie'])if(!t.includes(k))t.push(k);return t.slice(0,n)}

// ---------- tiempo libre en la isla
const FT6={
  melanie:{l:'Melanie · Vóley en la arena',bg:'playa',async run(v){
    music('playa');
    if(v===1){await N('Melanie clavó dos remos en la arena y tendió una red de pesca entre los dos. Tiene una pelota de cuero en la mano y cara de torneo.');
      await say('melanie','Al mejor de tres. Si pierdo, cargo tu mochila el resto del viaje. Si pierdes tú, me dices por qué saltas siempre hacia la izquierda.');
      const r=await pulseGame({tip:'Toca justo cuando el anillo coincida para devolver la pelota',rounds:4,speed:1300,step:110,label:n=>['Saque','Remate','Bloqueo','Punto de partido'][n]});
      if(r.hits>=3){aff('melanie',8);await say('melanie','...Ganaste. Bien. Cargo la mochila. No me mires así, cumplo lo que digo.')}
      else{aff('melanie',7);await say('melanie','Ganaste dos. Gané dos. El último lo decide el mar.');await N('Una ola se lleva la pelota. Melanie se ríe. Fuerte. La primera vez que Cam la oye reírse así.')}}
    else{await N('Al atardecer, Melanie practica sola en la orilla. Sin espada. Con un palo de escoba que encontró en la aldea.');
      await say('melanie','Mi padre me escribió otra vez. Dice que el escudo Ashcroft tiene un halcón porque un antepasado nuestro vino del mar. Nunca me lo había dicho.');
      const i=await choose(['«¿Del mar? ¿De Hondamar?»','«Practiquemos juntos.»','Sentarse a mirarla practicar']);
      if(i===0){aff('melanie',8);await say('melanie','No sé. Tal vez. Tal vez todos venimos de algún barco, Drake. Y algunos se olvidaron más rápido que otros.')}
      if(i===1){aff('melanie',9);await N('Practican hasta que no se ve la arena. Melanie no gana ni pierde. Es la primera vez que no lleva la cuenta.')}
      if(i===2){aff('melanie',7);await say('melanie','...Me pones nerviosa. Sigue mirando.')}}}},
  mary:{l:'Mary · El castillo de hielo',bg:'playa',async run(v){
    music('playa');
    if(v===1){await N('Mary está agachada en la orilla, muy concentrada. Delante de ella hay un castillo de arena. Encima, torres de hielo transparente que brillan con el sol.');
      await say('mary','Mi madre hacía esto. En la orilla del lago. Decía que el hielo dura más si alguien lo mira.');
      const i=await choose(['«Entonces lo miro.»','Hacerle una bandera con una concha','«Tu madre estaría orgullosa.»']);
      if(i===0){aff('mary',8);await N('Cam se sienta a mirarlo. El castillo aguanta tres horas al sol. Mary no dice nada. Pero no deja de sonreír.')}
      if(i===1){aff('mary',7);await say('mary','Una concha rosada. En la torre más alta. ...Es el castillo más feo que he hecho. Me gusta.')}
      if(i===2){aff('mary',8);await say('mary','Mi madre estaría ocupada intentando congelar el mar. Pero sí. Creo que sí.')}}
    else{await N('Mary nada lejos de la orilla, sola, y vuelve con el pelo blanco lleno de algas.');
      await say('mary','Abajo hay hielo. En el fondo de la laguna. Muy viejo. No es mío. Es como el de mi familia, pero más antiguo.');
      const i=await choose(['«¿Los Jace también vinieron de Hondamar?»','«Vamos a verlo juntos.»','Quitarle las algas del pelo']);
      if(i===0){aff('mary',8);await say('mary','La Abuela Coral dice que en Hondamar había una isla de hielo en medio del mar caliente. Que la gente de allá hablaba con el agua. Igual que yo.')}
      if(i===1){aff('mary',8);await N('Bucean juntos. En el fondo, un bloque de hielo azul que no se derrite. Adentro, una flor blanca. Mary pone la mano encima. El hielo se ilumina, como si la reconociera.')}
      if(i===2){aff('mary',9);await say('mary','...Deja. Ya. No. Sigue. Hay una en la oreja.')}}}},
  vanessa:{l:'Vanessa · Debajo de la sombrilla',bg:'playa',async run(v){
    music('isla');
    if(v===1){await N('Vanessa tiene la sombrilla más grande de la isla, un sombrero de ala ancha y una crema que Alice le preparó con agua bendita y aloe. Huele a iglesia y a pepino.');
      await say('vanessa','El sol no me mata, Drake. Me molesta. Como a ti te molestan los lunes.');
      const i=await choose(['Sentarse a la sombra con ella','«Te traje agua de coco.»','«¿Quieres que te ponga más crema en la espalda?»']);
      if(i===0){aff('vanessa',8);await say('vanessa','La sombra es mía. Pero se comparte. Solo contigo, no te emociones.')}
      if(i===1){aff('vanessa',8);await say('vanessa','...Lo que me gusta es que no me trajiste sangre como chiste. Todos los demás lo hicieron. Felix trajo un jugo de tomate.')}
      if(i===2){aff('vanessa',7);await N('Vanessa le pasa el frasco sin decir nada. Cam le pone crema en los hombros. Ella mira el mar muy fijo, con las orejas rojas.')}}
    else{await N('Esa noche Vanessa está en la orilla, sin sombrilla, con los pies en el agua. La luna la ilumina entera.');
      await say('vanessa','Los Baltimore llegaron en el tercer barco. La Abuela me lo contó. Mi familia ya vivía aquí cuando los Kingless no tenían corona.');
      await say('vanessa','Llevé un brazal de hierro once años por una mentira, Cam. Once años.');
      const i=await choose(['Tomarle la mano','«Ya no lo llevas.»','«Esa mentira se acaba este verano.»']);
      if(i===0){aff('vanessa',9);await N('Vanessa no la suelta. Se quedan así hasta que sube la marea y les moja las rodillas.')}
      if(i===1){aff('vanessa',7);await say('vanessa','No. Pero la marca sigue. Mírala. Se va a quedar.');await N('En la muñeca, una línea pálida. Vanessa la mira como quien mira una cicatriz de guerra.')}
      if(i===2){aff('vanessa',8);await say('vanessa','Más te vale. Lo prometiste delante de la luna. La luna y yo tenemos buena memoria.')}}}},
  alice:{l:'Alice · La tortuga',bg:'playa',async run(v){
    music('isla');
    if(v===1){await N('Alice encontró una tortuga marina panza arriba en la arena, enredada en una red. La está liberando con mucho cuidado, hilo por hilo.');
      await say('alice','No me ayudes con la lanza. Le vas a dar un susto. Ayúdame con las manos.');
      const i=await choose(['Ayudarla hilo por hilo','Sostener a la tortuga para que no se mueva','«¿Le pones un nombre?»']);
      if(i===0){aff('alice',8);await N('Tardan una hora. La tortuga entra al mar, se da vuelta una vez a mirarlos y se va.')}
      if(i===1){aff('alice',7);await N('La tortuga le muerde la manga a Cam. Alice se ríe tanto que tiene que sentarse.')}
      if(i===2){aff('alice',8);await say('alice','Lanza. Porque es lenta, terca y vuelve siempre al mismo lugar. ¿Te suena?')}}
    else{await N('Alice reza en una roca frente al mar al atardecer. No con las manos juntas. Con los brazos abiertos, como si el viento fuera una persona.');
      await say('alice','En la Iglesia nos enseñaron que los semihumanos eran un castigo. Y aquí hay una capilla de conchas más vieja que nuestra catedral.');
      const i=await choose(['«¿Qué vas a hacer con eso?»','Rezar con ella','«La luz no es de la Iglesia. Es tuya.»']);
      if(i===0){aff('alice',8);await say('alice','Contarlo. Desde el púlpito. Lys me deja. Por fin tengo una arzobispa que me deja.')}
      if(i===1){aff('alice',9);await N('Cam no sabe ninguna oración. Se queda callado a su lado. Alice dice que eso también cuenta.')}
      if(i===2){aff('alice',8);await say('alice','...Me lo dijiste en la torre. Y en la arena. Y ahora aquí. Voy a empezar a creerte.')}}}},
  stephanie:{l:'Stephanie · Buceo con máscara',bg:'arrecife',async run(v){
    music('playa');
    if(v===1){await N('Stephanie tiene una máscara de vidrio que le prestó Nerea, demasiado grande, y el cuaderno de preguntas envuelto en tela encerada.');
      await say('stephanie','Pregunta veintiséis: ¿los peces duermen? Pregunta veintisiete: ¿por qué tú nadas como un perro? Empieza por la veintisiete.');
      const i=await choose(['«Porque nadie me enseñó.»','Bucear con ella a ver si los peces duermen','Echarle agua']);
      if(i===0){aff('stephanie',8);await say('stephanie','Entonces te enseño yo. Una princesa sabe nadar. Es obligatorio. Por si hay que huir de una boda.')}
      if(i===1){aff('stephanie',8);await N('Un pez loro duerme dentro de una burbuja que él mismo hizo. Stephanie se emociona tanto que se le inunda la máscara.')}
      if(i===2){aff('stephanie',7);await say('stephanie','¡Eso es un ataque a la Corona! ¡Guerra!');await N('La guerra dura veinte minutos. Gana Stephanie. Por decreto.')}}
    else{await N('Al atardecer, Stephanie dibuja en el cuaderno el arrecife de memoria. Le salió muy bien.');
      await say('stephanie','Mi bisabuelo de no sé cuántos bisabuelos juró ser guardián de todos. A esta gente. A la de los barcos. Y nosotros les pusimos brazales.');
      const i=await choose(['«Tú no los pusiste.»','«Ahora puedes cumplir el juramento.»','Darle un abrazo']);
      if(i===0){aff('stephanie',7);await say('stephanie','No. Pero llevo el apellido. Y los apellidos son deudas, Cam. Tú lo sabes mejor que nadie.')}
      if(i===1){aff('stephanie',9);await say('stephanie','...Sí. Sí puedo. Tengo un asiento en el Consejo. Y un cuaderno. Y muy mal genio.')}
      if(i===2){aff('stephanie',8);await N('Stephanie se queda quieta un segundo. Después le devuelve el abrazo tan fuerte que a Cam le cruje la espalda.')}}}},
  natalie:{l:'Natalie · Lectura bajo el paraguas',bg:'playa',async run(v){
    music('natalie');
    if(v===1){await N('Natalie lleva un traje de baño negro, el paraguas negro abierto y un libro de leyes del mar de cuatrocientas páginas. Está en la página trescientos doce.');
      await say('natalie','Ni se te ocurra decir que es raro leer leyes en la playa. Las leyes son lo más interesante que hay. Deciden quién puede estar en la playa.');
      const i=await choose(['«Léeme algo.»','«¿Te traigo algo de tomar?»','Tumbarse a la sombra del paraguas']);
      if(i===0){aff('natalie',8);await say('natalie','«Todo náufrago que toque la orilla será tratado como vecino.» Ley del año uno. Nadie la derogó. Solo la olvidaron. Qué interesante, ¿no?')}
      if(i===1){aff('natalie',7);await say('natalie','Algo que no sea dulce. Ni rosado. Ni que le guste a mi hermana.')}
      if(i===2){aff('natalie',8);await N('El paraguas no tapa a los dos. Natalie lo inclina hacia él. Ella se quema el hombro. No dice nada.')}}
    else{await N('Natalie está en el muelle de la aldea con los pies en el agua. El paraguas cerrado al lado. Por una vez.');
      await say('natalie','Me gusta este lugar porque nadie me hace reverencias. Una niña me tiró arena. Fue maravilloso.');
      const i=await choose(['Tirarle arena','«Te queda bien no ser princesa.»','«¿Te quedarías aquí?»']);
      if(i===0){aff('natalie',9);await say('natalie','...Drake. Te voy a ahogar. Ven aquí.')}
      if(i===1){aff('natalie',8);await say('natalie','No sé ser otra cosa. Pero aquí lo intento. Un poco. No se lo digas a nadie.')}
      if(i===2){aff('natalie',7);await say('natalie','No. Alguien tiene que volver a la capital y hacer leyes que no den vergüenza. Pero lo pensé. Una tarde entera.')}}}}
};
async function freeTime6(n){
  S.f.ft6=S.f.ft6||{};
  await bg('playa','gold');music('playa');
  await N(n===1?'Primera tarde en la Isla Caracola. Nadie tiene que pelear con nadie. Es rarísimo.':'El sol baja y la marea también. Queda una tarde antes de bajar al templo.');
  await N('¿Con quién pasa Cam la tarde?');
  const keys=Object.keys(FT6);
  const i=await choose(keys.map(k=>FT6[k].l+((S.f.ft6[k]||0)>=2?' (ya la conoces bien)':'')));
  const k=keys[i];S.f.ft6[k]=(S.f.ft6[k]||0)+1;
  await bg(FT6[k].bg,FT6[k].cls||'');
  const v=S.f.ft6[k];
  if(v<=2)await FT6[k].run(v);
  else{await N(`Cam pasa la tarde con ${CH[k].n}. No pasa nada especial. Y por eso mismo, se siente especial.`);aff(k,4)}
  hideText();save();
}
async function a6ft1(){await freeTime6(1)}
async function a6ft2(){await freeTime6(2)}

// ---------- 0. El cofre de Aldric
async function a6c0(){
  a6defaults();music('casa');
  await black(['ACTO 6','Marea alta'],'big',1);
  await black(['Verano.','Un mes después del juicio en la capital, una carreta del Consejo se detiene delante de la casa de los Drake. Trae una sola cosa.','Un cofre de marinero, con el sello de confiscación de hace diez años todavía pegado en la tapa.'],'',1);
  await bg('casa','gold');
  await N('La casa de siempre. La gotera de la cocina tiene ahora un balde nuevo. Yvel lo pintó de amarillo.');
  await say('yvel','¡Hermano! ¡Es el cofre de papá! ¡Lo trajo un señor con bigote! ¡Hizo una reverencia! ¡A MAMÁ!');
  await say('mama','Hizo una reverencia y se golpeó la cabeza con el marco. Ábrelo tú. Yo no puedo.');
  await N('Adentro hay tres cosas. Un cuaderno de cuero hinchado de humedad. Una carta náutica con una isla dibujada a mano. Y una llave de nácar con forma de caracola.');
  await N('El caracol de Nerea, en el bolsillo de Cam, empieza a zumbar. Bajito. Como un gato que reconoce a otro gato.');
  await say('mama','Tu padre desaparecía dos semanas cada verano. Decía que se iba a pescar. Nunca trajo un pescado. Ni uno.');
  await say('cam','La isla no tiene nombre. Solo una palabra escrita al lado, con su letra: «Caracola».');
  const i=await choose(['«Voy a ir.»','«Mamá, ¿quieres que vaya?»','Abrir el cuaderno en la primera página']);
  if(i===0)await say('mama','Claro que vas a ir. Tienes su cara cuando pones esa cara.');
  if(i===1)await say('mama','Quiero que vuelvas. Lo demás me da igual. Ve.');
  if(i===2){S.f.a6cuaderno=1;await N('La primera página dice: «Lo que el mar trajo, el mar lo guarda. Lo que el Consejo guarda, se pierde.» Y debajo, un dibujo torpe de una ballena.')}
  await say('yvel','¡Yo voy! ¡Ya puedo correr! ¡Puedo correr más que tú!');
  await say('mama','Tú vas a la escuela. Ahora que puedes ir, vas.');
  await N('Yvel hace un puchero que dura exactamente lo que tarda Cam en prometerle traerle una concha. Una grande. Rosada. Que suene.');
  await say('mama','Hijo. Lo que encuentres allá... que no sea algo que se pueda quitar.');
  hideText();save();
}

// ---------- 1. El muelle de Puerto Bruma
async function a6c1(){
  await bg('muelle','gold');music('playa');
  await N('Puerto Bruma. Huele a sal, a pescado frito y a alquitrán. Las casas suben la colina pintadas de todos los colores que había en la tienda.');
  await say('nerea','¡DRAKE! ¡Viniste! ¡Y trajiste a todo el mundo! ¡Perfecto, necesito gente que no se maree para pelar papas!');
  await N('Nerea Brine, descalza, con un sombrero de capitana que le queda grande. Detrás de ella, un velero de tres mástiles con velas blancas y azules: La Gaviota Terca.');
  await N('Llegan todos. Mary con una maleta pequeña y ordenada. Vanessa con una sombrilla negra y tres maletas. Alice con una canasta de pan. Melanie con la espada y nada más.');
  await N('Y dos capas con capucha que intentan pasar desapercibidas y fracasan por completo, porque una de las dos es rosada.');
  await say('stephanie','¡No somos princesas! ¡Somos dos señoritas comunes que van de vacaciones! ¡Saludos, plebeyo!');
  await say('natalie','Le dijimos al Consejo de regencia que íbamos a inspeccionar la costa sur. Es verdad. La vamos a inspeccionar en traje de baño.');
  await say('felix','¡Yo no me invité, me invitó mi libreta! ¡Apuestas abiertas: quién se marea primero! ¡Cam paga cuatro a uno!');
  await N('Nerea mira la carta náutica de Aldric. Deja de sonreír. Por primera vez desde que la conoce, Cam la ve seria.');
  await say('nerea','Isla Caracola. Ahí vive mi abuela. No sale en ningún mapa porque nosotros no queremos que salga. ¿De dónde sacaste esto?');
  await say('cam','De mi padre.');
  await say('nerea','...Entonces sí te llevo. Pero te advierto: a la isla no se llega derecho. Hay que pasar por el Paso de la Espuma. Y el Paso tiene dueña.');
  await N('Antes de zarpar: ¿al lado de quién va Cam en la proa?');
  const opts=['mary','vanessa','alice','melanie','stephanie','natalie'];
  const i=await choose(opts.map(k=>CH[k].n));
  const k=opts[i];S.f.a6viaje=k;aff(k,5);
  const lines={mary:'Mary congela el agua salada que salpica. Los copos le quedan en el pelo como si fuera invierno.',vanessa:'Vanessa abre la sombrilla y la inclina para taparlos a los dos. «Me mareo. No es cierto. Quédate.»',alice:'Alice reparte pan a todos y le da a Cam la punta, que es la mejor parte. Eso, para Alice, es una declaración.',
    melanie:'Melanie mira el horizonte con la mano en la espada. «Si hay algo en ese paso, lo vemos primero nosotros.»',stephanie:'Stephanie saca el cuaderno. «Pregunta veinte: ¿te gusta el mar? No contestes con la cara, contesta con palabras.»',natalie:'Natalie se apoya en la baranda, con el paraguas cerrado. «Si me mareo, nunca pasó. Si te mareas tú, lo anoto.»'};
  await N(lines[k]);
  hideText();save();
}

// ---------- 2. El Paso de la Espuma
async function a6c2(){
  await bg('barco','gold');music('playa');
  await N('Mar abierto. Delfines a babor. Felix ya perdió su propia apuesta y vomitó dos veces por la borda.');
  await N('Después, el agua cambia de color. Se vuelve blanca. Espuma por todas partes, como si el mar estuviera hirviendo.');
  await say('nerea','El Paso de la Espuma. ¡Agárrense! ¡Y no la miren a los ojos, que se ofende!');
  shake();sfx('big');
  await N('Del agua sube una serpiente enorme, turquesa, con crestas rosadas y ojos dorados. Se enrosca alrededor del barco como un gato alrededor de una pierna.');
  heal();save();
  await fightUntilWin({foe:'espuma',allies:a6team(2),music:'combate6',intro:'¡La Serpiente de Espuma levanta la cabeza sobre la cubierta!'},'Una ola tira a Cam contra los barriles. Nerea lo levanta del cuello de la camisa. «¡Arriba! ¡En mi barco nadie se acuesta en horario de trabajo!»');
  await bg('barco','gold');music('playa');
  await N('La serpiente se sumerge. Vuelve a salir, más lejos. Los mira un rato largo. Después agacha la cabeza, como un saludo, y se va.');
  await say('nerea','¡Nos dejó pasar! Eso significa que le caíste bien. O que le dolió. Con ella es lo mismo.');
  gainExp(60,'El Paso de la Espuma');hideText();save();
}

// ---------- 3. Llegada a la isla (escena animada)
async function a6c3(){
  music('playa');
  const mem=escenaFondo('llegada',{parts:'petal',nParts:60,look:[[640,360,1.05],[640,420,1.3],[420,420,1.45],[860,420,1.45],[640,380,1.15]],rays:{p:[1000,90],from:0},glow:[{p:[1000,90],r:220,col:'255,240,190',a:.35}],tint:()=> 'rgba(255,220,180,.04)'});
  await black(['La Isla Caracola aparece al mediodía, como si alguien la hubiera puesto ahí esa mañana.','Arena blanca. Agua del color de los ojos de Mary. Palmeras que se doblan hacia el mar, como si quisieran ver quién llega.','Nadie dice nada durante un minuto entero. Ni siquiera Felix.','Después Stephanie grita «¡EL ÚLTIMO EN EL AGUA ES PLEBEYO!» y se tira por la borda con la ropa puesta.','Y el viaje, por fin, se convierte en vacaciones.']);
  await mem.stop();
  S.f.playa=1;save();
  await bg('playa','gold');music('playa');
  toast('Ropa de playa en todo el grupo (solo en la isla)',2600);
  await N('Una hora después, todo el mundo se cambió. Nerea repartió trajes de baño de la Academia Naval «por si acaso». Le sobraban. Siempre le sobran.');
  await say('melanie','Este es práctico. Se puede pelear con él. Lo comprobé.');
  await say('vanessa','El mío es negro y rojo porque así son los míos. Y la sombrilla no se discute.');
  await say('mary','Hace calor. Voy a enfriar el agua de la orilla. Solo un poco. Un metro cuadrado. Mío.');
  await say('alice','Me traje un sombrero de paja. La Iglesia dice que una santa no se broncea. La Iglesia nunca vino a esta playa.');
  await say('natalie','Negro. Obviamente. ¿Esperabas otra cosa? No respondas.');
  await say('stephanie','¡El mío tiene volados! ¡Y es rosado! ¡Pregunta veintiuno, Cam: ¿te gusta? Contesta rápido y sin pensar!');
  const i=await choose(['«Les queda bien a todas.»','«Me gusta.» (a Stephanie)','Mirar al mar muy concentrado']);
  if(i===0){aff('mary',2);aff('vanessa',2);aff('alice',2);aff('melanie',2);aff('stephanie',2);aff('natalie',2);await say('natalie','Respuesta diplomática. Mi padre estaría orgulloso. Yo no.')}
  if(i===1){aff('stephanie',6);await say('stephanie','¡Lo anoto! «Le gusta.» Con letra grande. Natalie, no me mires así.')}
  if(i===2){await say('felix','Cam está estudiando el horizonte. Con mucha atención. Con muchísima atención. Apuestas abiertas sobre cuánto aguanta.')}
  await N('Nerea se ríe y se tira al agua. Tarda en salir. Mucho. Demasiado.');
  await N('Cuando por fin sale, sale riéndose, y nadie se da cuenta de que estuvo cuatro minutos abajo sin respirar. Nadie, menos Cam.');
  hideText();save();
}

// ---------- 4. La aldea de la laguna
async function a6c4(){
  await bg('aldea','gold');music('isla');
  await N('Detrás de las palmeras hay una laguna. Y en la laguna, una aldea entera sobre pilotes: casas de madera, puentes de cuerda, faroles hechos con conchas.');
  await N('La gente de la aldea los mira llegar. Hay de todo. Orejas largas. Ojos que brillan como los de un gato. Escamas en los tobillos. Una niña con pecas verdes.');
  await say('vanessa','...Nadie lleva brazal.');
  await say('nerea','Nunca llevaron. El Consejo no sabe que existimos. Y aquí la gente se queda descalza.');
  await N('Nerea se mira los pies. Después los levanta un poco, para que Cam los vea: desde los tobillos hacia arriba, escamas turquesa, finas como lentejuelas.');
  await say('nerea','Semisirena. Por eso me quito las botas en todas partes. Por eso aguanto debajo del agua. Por eso mi barco nunca se hunde: le pido permiso al mar.');
  const i=await choose(['«Eso explica los cuatro minutos.»','«Son bonitas.»','«¿Por qué me lo cuentas ahora?»']);
  S.f.nereaSirena=1;
  if(i===0)await say('nerea','¡Lo sabía! ¡Sabía que contaste! Eres de los que cuentan.');
  if(i===1)await say('nerea','...Nadie me dijo eso nunca. En Puerto Bruma me dicen «la pescadita». Con cariño. Pero igual.');
  if(i===2)await say('nerea','Porque tu padre se lo contó a mi abuela. Y ella me dijo: «Si viene el hijo, que sepa con quién está».');
  await N('En el puente más alto los espera una anciana de pelo turquesa, casi blanco, con un bastón de coral y una mirada que no se pierde nada.');
  await splash('coral','La Abuela Coral · Guardiana de la isla');
  await say('coral','Así que tú eres el hijo de Aldric. Tienes su forma de pararse. Como si el piso te debiera algo.');
  await N('Cam le muestra la llave de nácar. La Abuela no la toca. Solo la mira, mucho rato.');
  await say('coral','Esa llave la hicimos nosotros. Para un Drake. Para el último que vino, hace doce veranos. Prometió volver con el rey.');
  await say('coral','No volvió. Y diez años después nos llegó la noticia de la plaza.');
  await say('coral','Esta noche hay fogata. Vengan todos. Lo que tengo que contar se cuenta una sola vez, delante del fuego. Es la costumbre.');
  hideText();save();
}

// ---------- 4b. La fogata (escena animada: la orilla)
async function a6n1(){
  await bg('fogata','gold');music('isla');
  await N('La fogata. Faroles de papel colgados de las palmeras. Pescado asado. Los niños de la aldea se sientan en las rodillas de quien sea, incluidas las de Melanie, que no sabe qué hacer con ellos.');
  await say('coral','Hace trescientos años, en el mar del sur, había un archipiélago. Hondamar. Cien islas. Y en cada isla, un pueblo distinto.');
  const mem=escenaFondo('recuerdo_orilla',{parts:'gold',nParts:70,look:[[640,360,1.06],[300,300,1.35],[640,400,1.25],[980,330,1.45],[700,420,1.5],[640,360,1.12],[640,340,1.02]],
    rays:{p:[640,60],from:4},flash:[4],glow:[{p:[700,380],r:160,col:'255,220,150',a:.35,from:3}],tint:ph=>ph>=4?'rgba(255,210,140,.06)':'rgba(40,30,70,.18)'});
  await black(['La gente del agua, que cantaba con las ballenas. La gente de la noche, que no soportaba el sol. Los de orejas largas, que hablaban con los árboles. Los que eran mitad bestia y mitad poeta.','Una noche, el fondo del mar se abrió. Los viejos lo llamaron la Boca. Las islas se hundieron una detrás de otra, como velas que alguien sopla.','Los que pudieron, subieron a los barcos. Cuarenta barcos. Navegaron dos semanas hacia el norte, sin agua y sin mapa.','Llegaron a una orilla. La de Solmira. Los pescadores los vieron, con sus orejas y sus escamas y sus ojos raros, y encendieron antorchas para quemar los barcos.']);
  await black(['Entonces una capitana atravesó su barco entre las antorchas y los náufragos. Tenía una lanza y muy mal carácter. Se llamaba Ysolde Drake.','Y un muchacho joven, señor de unas tierras pobres, bajó a la playa sin armas y dijo: «Nunca seré rey de nadie. Solo guardián de todos.»','Ese muchacho fue el primer Kingless.','Ese día se firmó el Pacto de la Orilla. Los del mar podían quedarse, casarse, tener hijos con la gente de la costa. A cambio, cuidarían la costa como si fuera suya. Porque lo era.','Lo escribieron en tres tablas. La Tabla de la Arena, la Tabla de la Marea y la Tabla de la Sal. Una para cada orilla del juramento.']);
  await mem.stop();
  await bg('fogata','gold');music('isla');
  await N('Nadie dice nada. El fuego cruje.');
  await say('stephanie','«Guardián de todos». Está grabado en la puerta del palacio. Pensé que era un lema. Era una promesa. A ellos.');
  await say('natalie','Y los descendientes de esos barcos son los que el Edicto obligó a llevar brazal. Los semihumanos. Les pusimos un número a los que juramos proteger.');
  await say('vanessa','Los Baltimore llegaron en el tercer barco. Lo sé desde hoy. Llevo once años sabiéndolo sin saberlo.');
  const i=await choose(['«¿Dónde están las tablas, Abuela?»','Poner la mano en el hombro de Vanessa','«Mi familia estuvo en esa orilla.»']);
  if(i===0)await say('coral','Una la tengo yo. La de la Arena. Las otras dos se perdieron hace doscientos años. Tu padre encontró el camino a una. Nunca me dijo cuál.');
  if(i===1){aff('vanessa',6);await N('Vanessa no se aparta. Pone su mano encima de la de él. Fría. Firme.')}
  if(i===2){aff('melanie',2);await say('coral','Tu familia puso un barco entre el fuego y nosotros. Por eso Aldric fue bien recibido aquí. Y por eso tú también.')}
  await say('coral','Mañana, con la marea baja, se abre la Cueva de las Mareas. Tu padre entró ahí y salió sonriendo. Empieza por ahí, nieto de Ysolde.');
  S.f.a6tabla1=1;gainExp(30,'La historia de Hondamar');hideText();save();
}

// ---------- 5. La Cueva de las Mareas (plataformas)
async function cuevaPick(n){
  await bg('cueva','');music('isla');
  if(n===1){await N('En la pared, un mural pintado con tinta de calamar: cuarenta barcos navegando hacia el norte. En la proa del primero, una ballena dibujada como guía.');
    await say(S.f.a6viaje||'mary','Mira la fecha. Trescientos años. Y la pintura sigue brillando.')}
  if(n===2){await N('Una marca tallada con punta de lanza, mucho más nueva que el mural: un rayo y dos letras. «A. D.»');
    await say('cam','Mi padre estuvo aquí. Tocó esta piedra.');await N('Cam pone la mano encima. La piedra está fría. Pero la marca encaja exacta con sus dedos.')}
  if(n===3){await N('Un altar de conchas. En el centro, un hueco con la forma de una tabla. Vacío. Al lado, otra marca de Aldric, más profunda: una flecha que apunta hacia arriba.');
    await say('nerea','¿Arriba? Arriba es el techo de la cueva. Ahí no hay nada. ...Ah. Sí hay.')}
  hideText()}
async function cuevaV(){
  await N('En un charco, una estrella de mar del tamaño de un escudo. Melanie la mira con desconfianza. La estrella la mira de vuelta. Melanie retrocede primero.');
  await say('melanie','No digas nada, Drake.');aff('melanie',2);hideText()}
async function a6c5(){
  await bg('cueva','');music('isla');
  await N('Marea baja. En la punta de la isla, la roca se abre como una boca y adentro brilla todo: cristales turquesa, cristales rosados, cascadas que caen en piscinas transparentes.');
  await say('coral','Tienen hasta que suba la marea. Después la cueva se llena y no perdona. Mis nietos lo saben. Los Drake, al parecer, no.');
  await say('alice','Yo me quedo en la entrada con la luz. Si la marea sube, la verán desde adentro.');
  toast('Cruza la Cueva de las Mareas. ◀ ▶ para moverte, ⤒ para saltar. Pisa a los cangrejos pequeños',4600);
  heal();S.pot=Math.max(S.pot,3);save();
  await platformer({
    fight:async k=>{bgEl.style.backgroundImage='url(assets/cueva.jpg)';bgEl.className='';const ok=await battle({foe:k,allies:a6team(2),music:'combate6'});if(!ok){heal();await N('Una ola fría despierta a Cam. Nerea le echó un balde de agua en la cara. «Arriba. La marea no espera.»');hideText()}return ok},
    pick:cuevaPick,v:cuevaV
  },PLAT_CUEVA);
  await bg('cueva','');music('isla');
  await N('Al final de la cueva, una cascada. Nerea mete el brazo detrás del agua, como quien busca algo en un cajón conocido, y saca una tabla de piedra verde, del tamaño de un libro, llena de letras que se mueven como olas.');
  await say('nerea','La Tabla de la Marea. Estaba donde la flecha. Detrás del agua. Tu padre la encontró y la volvió a dejar.');
  await say('natalie','¿La dejó? ¿Por qué no se la llevó al rey?');
  await N('Debajo de donde estaba la tabla, tallado en la roca, un mensaje. Letra de Aldric. Esta vez no es una marca. Es para alguien.');
  await black(['«Cam: si llegaste hasta aquí, ya eres más terco que yo.','La tabla se queda con el mar hasta que haya un rey que sepa leerla.','Lo que es de tu madre está debajo de la ballena. —A.»']);
  await say('cam','...Debajo de la ballena.');
  S.f.a6tabla2=1;gainExp(70,'La Cueva de las Mareas');hideText();save();
}

// ---------- 6. El cuaderno de Aldric
async function a6c6(){
  await bg('fogata','noche');music('triste');
  await N('Esa noche, Cam lee el cuaderno de su padre junto a las brasas. Las páginas están onduladas por el agua, pero la letra se entiende.');
  await black(['«Verano. Llegué a la isla por tercera vez. Coral me odia menos. Me dio de comer pescado crudo para probarme. Me lo comí. Me odia todavía menos.»','«Encontré la Tabla de la Marea. La dejo donde está. El mar la cuida mejor que el Consejo.»','«La tercera tabla está en el templo hundido. La puerta se abre con un canto. Coral dice que solo una ballena se lo sabe entero.»','«Hay hombres en Puerto Bruma preguntando por esta isla. Tienen un sol negro tatuado en la muñeca. Les dije que no existe. Me creyeron a medias.»','«Si no vuelvo: debajo de la ballena está lo que me quedó de tres guerras. Es de ella y de los niños. No de la Corona. De ellos.»'],'',1);
  await N('La última página tiene una sola línea, con otra tinta, más apurada. Escrita después.');
  await black(['«Se abrió una grieta en el cielo de la capital. Voy.»'],'red');
  await N('Cam cierra el cuaderno. Alguien se sienta a su lado sin pedir permiso.');
  const opts=['mary','vanessa','alice','melanie','stephanie','natalie'],who=opts.includes(S.f.a6viaje)?S.f.a6viaje:'mary';
  const L={mary:'No digo nada. Solo hace frío. Te presto un poco. Es lo que sé hacer.',vanessa:'Mi padre también dejó cartas. Las leí todas en una noche. No lo hagas. Una por día. Así dura más.',alice:'Escribió «voy». No «tengo que ir». «Voy». Eso dice mucho de él, Cam.',
    melanie:'Mi padre escribe órdenes. El tuyo escribía bromas. No sé cuál es peor de extrañar.',stephanie:'Lo leí por encima de tu hombro. Perdón. No. No me arrepiento. Era muy bonito.',natalie:'«El mar la cuida mejor que el Consejo.» Tenía razón. Lo voy a citar en mi próximo discurso. Sin decir de quién es. Es lo que él habría querido.'};
  await say(who,L[who]);aff(who,4);
  hideText();save();
}

// ---------- 7. Bajada al templo hundido (minijuego de buceo)
async function a6c7(){
  await bg('playa','gold');music('playa');
  await N('Mañana clara. Nerea señala un punto en el mar donde el agua es más azul que en el resto, como si alguien la hubiera pintado encima.');
  await say('nerea','El templo está ahí abajo. Treinta metros. Yo bajo de un tirón. Ustedes, humanos, necesitan burbujas. La Abuela las va a soltar por el camino.');
  await say('coral','Respiren cuando encuentren una. No antes. Y no toquen a las medusas. Son mis vecinas y tienen mal humor.');
  await say('mary','Yo hago hielo para marcar el camino. Síganlo.');
  await bg('arrecife','');music('isla');
  const r=await bucear({dist:G.fast?300:2400});
  S.f.a6buceo=r.tries;
  await N(r.tries===1?'Cam llega al fondo al primer intento. Nerea le choca la mano debajo del agua y casi se le escapa todo el aire de la risa.':'Cam llega al fondo. Le arden los pulmones y le pica un brazo. Pero llega.');
  await N('Entre corales rosados y peces que no se asustan de nadie, columnas blancas. Y una abertura que lleva a una sala con aire adentro.');
  gainExp(50,'La bajada al templo');hideText();save();
}

// ---------- 8. El templo hundido
async function a6c8(){
  await bg('templo','');music('isla');
  await N('Una sala inmensa con una bolsa de aire bajo el techo. Columnas con conchas incrustadas. Medusas rosadas que dan luz como lámparas. Y al fondo, una puerta redonda de piedra con una ballena tallada.');
  await say('nerea','La Puerta de la Ballena. Hay que cantarle. Yo sé la letra. Me falta el ritmo. Solo la ballena lo tiene completo.');
  await say('cam','El caracol.');
  await N('Cam sopla el caracol de Nerea. Un sonido largo, grave. Desde muy lejos, a través del agua y de la piedra, algo enorme le contesta.');
  toast('Sigue el canto de la ballena: toca cuando el anillo coincida',3200);
  const r=await pulseGame({tip:'Toca al ritmo del canto de la ballena',rounds:6,speed:1500,step:100,label:n=>['Primera nota','Segunda nota','La nota larga','La que baja','La que sube','La última'][n]});
  S.f.a6canto=r.hits;
  await N(r.hits>=4?'El canto llena la sala. Nerea canta la letra en una lengua que nadie más entiende. La ballena tallada abre los ojos. Literalmente.':'El canto sale torcido. Pero Nerea canta más fuerte, y la ballena del otro lado del mar completa lo que falta. La ballena tallada abre los ojos.');
  shake();sfx('big');
  await N('La puerta no se abre. Se levanta. La puerta entera es un gigante de coral que estaba arrodillado, esperando.');
  await say('coral','(su voz llega desde el caracol, lejana) El Guardián no deja pasar a cualquiera. Demuéstrenle que no vienen a robar.');
  heal();S.pot=Math.max(S.pot,3);save();
  await fightUntilWin({foe:'coralg',allies:a6team(3),music:'jefe6',intro:'¡El Guardián de Coral se levanta y llena la sala de conchas!'},'El Guardián baja la mano, sin aplastar a nadie. Espera. Como si dijera: «Otra vez. Bien esta vez.»');
  await bg('templo','');music('isla');
  await N('El Guardián se arrodilla otra vez y se aparta. Detrás, una sala pequeña. En el centro, sobre un pedestal, una tabla de piedra blanca, como de sal endurecida.');
  await N('Pero encima de la tabla hay algo más. Un sello de cera negra, viejo, roto por la mitad. Un sol negro.');
  await say('natalie','...El mismo sol que tenía Crane en el anillo.');
  await say('stephanie','Doscientos años. Eso estaba aquí hace doscientos años.');
  await N('Cam toca la tabla. La sal se ilumina. Y el templo, por un momento, le muestra lo que vio.');
  const mem=escenaFondo('recuerdo_traicion',{parts:'ember',nParts:50,look:[[640,360,1.06],[420,320,1.4],[860,300,1.45],[640,260,1.6],[640,360,1.15]],
    glow:[{p:[640,260],r:140,col:'255,120,80',a:.3,from:2}],tint:ph=>'rgba(60,20,40,.14)'});
  await black(['Doscientos años antes. La sala del Consejo, la de las cuarenta sillas. Nobles con tierras en la costa. Y un hombre sin silla, con un anillo de sol negro.','«Si los del mar son puertas para los demonios, el Pacto no vale. Y si el Pacto no vale, la orilla es de ustedes.»','Nadie había visto nunca un demonio. Pero la idea era cómoda. Y las ideas cómodas se creen solas.','Quemaron las copias. Bajaron la Tabla de la Sal al templo y la sellaron con el sol negro. En una generación, nadie se acordaba de ningún pacto.','Solo de las orejas raras. Y de las escamas. Y de que eran «distintos».']);
  await mem.stop();
  await bg('templo','');music('triste');
  await say('vanessa','No fue miedo. Fue un negocio.');
  await say('alice','Y la Iglesia lo bendijo. Lo voy a decir. Desde el púlpito. Con estas palabras.');
  S.f.a6tabla3=1;gainExp(80,'La Tabla de la Sal');hideText();save();
}

// ---------- 8b. Noche en la playa
async function a6n2(){
  await bg('playa','noche');music('romance');
  await N('Última noche tranquila en la isla. El mar brilla azul en la orilla: plancton, dice Nerea. «Estrellas que se cayeron», dice Felix, que no escuchó.');
  await N('Cam camina por la orilla. ¿Con quién?');
  const opts=['mary','vanessa','alice','melanie','stephanie','natalie'];
  const i=await choose(opts.map(k=>CH[k].n));
  const k=opts[i];S.f.a6noche=k;
  const T={
    mary:async()=>{await N('Mary congela las olas pequeñas cuando llegan a la orilla. Quedan como encaje de vidrio, brillando azul.');
      await say('mary','Mi madre fue la Dama del Invierno. Yo quiero ser otra cosa. No sé qué todavía. Pero algo que no le dé frío a nadie.');
      const j=await choose(['«Ya lo eres.»','«Te ayudo a averiguarlo.»']);aff('mary',j?9:8);
      await say('mary',j?'...Bueno. Pero despacio. Las cosas que se hacen despacio duran más. Como el hielo bueno.':'Mentiroso. Pero me gusta que lo digas.')},
    vanessa:async()=>{await N('Vanessa camina sin sombrilla. La luna le pinta el pelo de plata.');
      await say('vanessa','Cuando era chica soñaba con que alguien rompiera mi brazal. Un príncipe. Un héroe. Lo rompí yo. Contigo al lado. Me gustó más así.');
      const j=await choose(['«Siempre voy a estar al lado.»','«Fuiste tú. Yo solo miré.»']);aff('vanessa',j?8:9);
      await say('vanessa',j?'Miraste bien. Eso también cuenta.':'Cuidado con las promesas grandes, Drake. Yo las cobro.')},
    alice:async()=>{await N('Alice encuentra en la arena una concha que brilla sola, con luz propia. Se la da a Cam sin decir nada.');
      await say('alice','Mi luz era de la Iglesia. Después fue mía. Ahora creo que siempre fue de los que la necesitan. Eso me lo enseñaste tú. Sin querer.');
      const j=await choose(['Guardar la concha en el pecho','«Tu luz se ve mejor aquí que en la catedral.»']);aff('alice',j?8:9);
      await say('alice',j?'Porque aquí nadie me dice cómo usarla.':'...La vas a perder. Los chicos pierden todo. No la pierdas.')},
    melanie:async()=>{await N('Melanie camina descalza. Lleva la espada igual, por costumbre. La clava en la arena y se sienta al lado.');
      await say('melanie','En el torneo te odiaba. Después te respetaba. Ahora no sé qué es. Es peor que las dos cosas. No me deja dormir.');
      const j=await choose(['«A mí tampoco.»','Sentarse a su lado, sin decir nada']);aff('melanie',j?8:9);
      await say('melanie',j?'...Bien. Así está bien. Callado. Así sí.':'Mentira. Duermes como una piedra. Te vi en el barco.')},
    stephanie:async()=>{await N('Stephanie escribe en la arena con un palo. Pregunta treinta y uno. La ola la borra antes de que Cam la lea.');
      await say('stephanie','¡No era importante! ¡Era sobre la comida! ...No era sobre la comida.');
      const j=await choose(['«Escríbela otra vez.»','«Dímela en voz alta.»']);aff('stephanie',j?9:8);
      await say('stephanie',j?'«¿Te acuerdas del balcón?» Ya está. Ya la dije. No contestes. Contéstame mañana. O nunca. No, mañana.':'La escribo en el cuaderno. Ahí el mar no llega. Ahí no llega nadie.')},
    natalie:async()=>{await N('Natalie camina con el paraguas cerrado, como un bastón. Se detiene donde las olas brillan más.');
      await say('natalie','Cuando lleguemos, voy a pedir que se lea el Pacto en voz alta. En la plaza. Delante de todos. Me van a odiar la mitad de los nobles.');
      const j=await choose(['«La otra mitad te va a admirar.»','«Yo voy a estar en primera fila.»']);aff('natalie',j?9:8);
      await say('natalie',j?'Con cara seria. Si te ríes, te hago arrestar. Es broma. No es broma.':'La otra mitad no existe, Drake. Pero gracias por inventarla.')}};
  await T[k]();
  await bg('playa','noche');
  await N('De vuelta a la fogata, las dos princesas están sentadas juntas, cosa que casi nunca pasa sin que una le grite a la otra.');
  await say('stephanie','Natalie. El juramento de nuestro antepasado. Hay que cumplirlo.');
  await say('natalie','Ya lo sé. Por primera vez en la vida estamos de acuerdo. Anótalo.');
  await say('stephanie','Ya lo anoté. Con fecha.');
  hideText();save();
}

// ---------- 9. Los cazatesoros de Kerr
async function a6c9(){
  await bg('aldea','gold');music('tension');
  await N('Al amanecer suenan campanas en la aldea. Un barco negro entró a la laguna sin pedir permiso. Bajan hombres con sables y cadenas.');
  await splash('silas','Capitán Silas Kerr · Cazatesoros');
  await say('silas','Buenos días, gente del agua. Venimos por tres piedras viejas. Nos dijeron que alguien las desenterró. Qué amables.');
  await N('En la muñeca de Silas Kerr, tatuado, un sol negro.');
  await say('melanie','Otro.');
  await say('silas','¿Otro? Ah. Conocieron a Crane. Pobre Ambrose. Era muy elegante para este trabajo. Yo soy de los que se ensucian.');
  heal();save();
  await fightUntilWin({foe:'piratas',allies:a6team(2),music:'combate6',intro:'¡Los cazatesoros de Kerr saltan a los puentes de la aldea!'},'Cam cae al agua de la laguna. Los niños de la aldea lo sacan a empujones. «¡Otra vez! ¡Dales otra vez!»');
  await bg('aldea','gold');music('tension');
  await say('silas','Bien. Bien. Hay que hacer las cosas yo mismo. Como siempre.');
  const ext=[{k:'caracol',t:'Caracol de Nerea',d:'Una sola vez',e:'Llama a la ballena',once:true,fn:async b=>{sfx('whoosh');shake();
    const d=Math.round(b.e.hp*.22);b.hp-=d;bUpd(b);await say2(`Cam sopla el caracol. La laguna se levanta: una ballena enorme sale del agua y cae de panza al lado del barco negro. La ola tira a Kerr al suelo. ${d} de daño.`,1700)}}];
  await fightUntilWin({foe:'silas',allies:a6team(3),music:'jefe6',extra:ext,autoX:b=>b.turn>=2&&!(b.xUsed||{}).caracol?'caracol':null,
    rule:'Tienes el caracol de Nerea: úsalo una vez para llamar a la ballena.',intro:'¡El Capitán Silas Kerr desenvaina un sable negro!'},'Kerr pone la bota encima de la lanza. «Qué decepción. Levántate, que me aburro.»');
  await bg('aldea','gold');music('isla');
  S.f.a6ballena=1;
  await N('Una ballena azul, del tamaño de la aldea entera, flota en la laguna. Mira a Cam con un ojo enorme, tranquilo. Después sopla agua por arriba y moja a todo el mundo.');
  await N('Silas Kerr nada hasta su barco, sube como puede y corta las amarras.');
  await say('silas','¡Quédense las piedras! ¡El Maestro dice que las tablas no importan! ¡Importa quién las lea! ¡Y a quién le crean!');
  await say('silas','¡La Orden Darkness tiene buena memoria, Drake! ¡Mejor que la de tu reino!');
  await N('El barco negro se va hacia el sur. Nadie lo persigue. La ballena se queda un rato más, como si esperara que alguien le diera las gracias.');
  const i=await choose(['Darle las gracias a la ballena','«¿La Orden Darkness?»','Ir a ver si los niños están bien']);
  if(i===0){await N('Cam le hace una reverencia a la ballena. Se siente un poco ridículo. La ballena sopla otra vez. Felix jura que se rió.');aff('felix',3)}
  if(i===1){aff('natalie',3);await say('natalie','Un nombre nuevo. Lo anoto. Mi hermana también lo anota. Somos dos cuadernos contra una orden. No me gustan las cuentas.')}
  if(i===2){aff('alice',4);await N('Los niños están bien. Empapados y felices. Alice les cura los raspones uno por uno y les deja una luz chiquita en la frente, «para que sanen más rápido».')}
  S.f.a6silas=1;gainExp(90,'Los cazatesoros de Kerr');hideText();save();
}

// ---------- 10. Debajo de la ballena
async function a6c10(){
  await bg('playa','gold');music('isla');
  await N('La ballena se fue. Pero dejó una pista sin saberlo: al otro lado de la laguna, en la playa del norte, hay una roca enorme con forma de ballena. Los de la aldea la llaman así. «La ballena.»');
  await say('coral','Tu padre se sentaba ahí a pescar. Nunca pescaba nada. Ahora entiendo qué hacía.');
  await N('Debajo de la cola de la roca, una puerta de piedra cubierta de algas. En el centro, un hueco con forma de caracola.');
  await N('Cam pone la llave de nácar. Encaja. Gira sola.');
  sfx('seal');flash();
  await N('Adentro, un cofre seco y limpio, como si alguien lo hubiera cerrado ayer. Cam lo abre.');
  await black(['Un saco de perlas grandes como uvas.','Una bolsa de monedas de oro, con tres etiquetas escritas a mano: «Guerra del Norte», «Guerra del Paso», «Guerra de las Colinas».','Un papel doblado con sello del registro de la capital: la escritura de una casa. «Casa de los Faroles. Barrio del Mirador.» A nombre de la madre de Cam.','Y una carta.'],'',1);
  await say('cam','La compró antes de la Noche de Ceniza. A nombre de mamá. Por eso no se la quitaron. No sabían que existía.');
  await say('felix','Cam. Cam. Eres rico. Bueno, rico no. Pero ya no eres pobre. ¿Me prestas?');
  await N('La carta dice poco. Aldric no era de muchas palabras escritas.');
  await black(['«Para los tres:','La casa tiene un limonero. Lo planté yo. Si alguien lo cuidó, ya debe dar limones.','No es un castillo. Pero el techo no gotea. Lo revisé dos veces.','—Aldric»']);
  await N('Cam se queda callado un rato. Las chicas no dicen nada. Hasta Felix cierra la libreta.');
  const i=await choose(['«Una parte de las perlas es para la aldea.»','Guardarlo todo para la familia','«Que la Abuela decida.»']);
  if(i===0){S.f.a6comparte=1;aff('vanessa',4);aff('alice',4);await say('coral','Tu padre dijo lo mismo hace doce años. Le dije que no. A ti te digo que sí. Las vamos a usar para un muelle nuevo. Con tu nombre. No, con el de él.')}
  if(i===1){await say('coral','Bien. Es de ellos. Tu padre lo ganó en tres guerras. La isla no necesita perlas. Necesita que alguien en la capital se acuerde de que existe.')}
  if(i===2){S.f.a6comparte=1;aff('mary',3);await say('coral','Decido que es tuyo. Y que el muelle nuevo de la aldea lo pagas tú con lo que sobre. Una abuela siempre decide así.')}
  S.f.a6cofre=1;gainExp(40,'Debajo de la ballena');hideText();save();
}

// ---------- 11. Despedida
async function a6c11(){
  await bg('muelle','gold');music('playa');
  await N('Atardecer. La Gaviota Terca, lista para zarpar. Toda la aldea en el muelle.');
  await say('coral','Llévense la Tabla de la Arena también. Las tres juntas. Que la lean en la capital, en voz alta. Hace doscientos años que nadie las lee juntas.');
  await say('coral','Y tú, nieto de Ysolde. Vuelve. Tu padre no pudo. Tú sí.');
  await say('nerea','Yo voy con ustedes. Alguien tiene que explicarle al Consejo qué es una sirena sin que se desmayen.');
  await N('Los niños de la aldea le regalan a Cam una concha rosada, grande, que suena como el mar cuando se la pone en la oreja. Para Yvel.');
  await N('El barco se aleja. La isla se hace chiquita. Hasta que desaparece, como si nunca hubiera estado.');
  S.f.playa=0;save();
  await bg('barco','gold');
  toast('Todo el mundo vuelve a su ropa de siempre',2200);
  await N('A la mañana siguiente todos se cambiaron. Stephanie llora un poco al guardar el traje de baño con volados. Dice que es la sal.');
  await say('felix','Apuestas cerradas. Gané cuatro. Perdí siete. Fue el mejor viaje de mi vida.');
  hideText();save();
}

// ---------- 12. La lectura del Pacto
async function a6c12(){
  await bg('capital','gold');music('capital');
  await N('La capital. La Plaza de los Brazales, llena hasta los techos. El Consejo de regencia en un estrado de madera. Natalie en el centro, con el vestido negro de las ocasiones importantes.');
  await N('Sobre una mesa, las tres tablas. Arena, Marea y Sal. Juntas por primera vez en doscientos años.');
  await say('natalie','«Todo el que llegue por el mar, desde hoy y para siempre, será vecino de esta orilla. Y el que lo reciba, será su guardián.»');
  await say('natalie','Pacto de la Orilla. Primer año del reino. Firmado por Ysolde Drake, por los cuarenta capitanes de Hondamar y por el primer Kingless.');
  await say('stephanie','¡El Consejo de regencia vota! ¿Quién quiere derogar el Edicto de Ceniza para siempre? ¡Levanten la mano! ¡Y que se vea!');
  await N('Se levantan manos. Muchas. Algunas tarde. El duque de Marrow levanta la suya y la cuchara de plata que lleva colgada.');
  await N('El rey, desde un balcón, sin corona, levanta la mano también. Nadie le pidió que votara. Vota igual.');
  await say('natalie','El Edicto de Ceniza queda derogado. No suspendido. Derogado. Para siempre.');
  await N('La plaza explota. Brin, la de la lavandería de la torre, sube a una fuente con las orejas largas al aire y grita más fuerte que nadie.');
  if(S.f.nereaSirena)await N('Nerea se quita las botas en medio de la plaza. Las escamas brillan al sol. Una niña la señala. Su madre le dice: «Qué bonitas». Y ya.');
  const i=await choose(['Buscar a Vanessa entre la gente','Mirar a Natalie en el estrado','Mirar el cielo, hacia el sur']);
  if(i===0){aff('vanessa',6);await N('Vanessa está llorando. No lo esconde. Su padre, al lado, le pasa un pañuelo y dice once palabras seguidas. Nuevo récord.')}
  if(i===1){aff('natalie',6);await N('Natalie lo ve entre la gente. No sonríe. Pero abre el paraguas negro, aunque no llueve, y lo cierra dos veces. La señal de siempre.')}
  if(i===2)await N('Hacia el sur, en el horizonte, no hay nada. Ni un barco. Cam se queda mirando igual. Un rato largo.');
  S.f.a6pacto=1;hideText();save();
}

// ---------- 13. La casa nueva (escena animada)
async function a6c13(){
  S.f.casaNueva=1;music('hogar');
  const mem=escenaFondo('casa_familia',{parts:'petal',nParts:70,look:[[640,380,1.05],[640,420,1.3],[420,440,1.45],[860,430,1.45],[640,360,1.12]],rays:{p:[1100,120],from:0},glow:[{p:[640,300],r:220,col:'255,230,170',a:.3}]});
  await black(['Una semana después. Barrio del Mirador, la parte alta de Solmira, donde las calles no tienen charcos.','Una casa blanca y celeste con faroles de colores en el porche. Dos pisos. Un balcón. Y en el jardín, un limonero lleno de limones.','La madre de Cam se queda en la vereda con la llave en la mano. No entra. Toca la pared. Toca la puerta. Mira el techo.','Yvel no espera. Corre por el pasillo, sube la escalera, baja la escalera, abre todas las ventanas y grita desde el balcón:','«¡MAMÁ! ¡TENGO UN CUARTO! ¡CON PUERTA!»']);
  await mem.stop();
  await bg('casa_nueva','gold');music('hogar');
  await say('mama','El techo no gotea. Lo revisó dos veces. ...Lo revisó dos veces, el muy terco.');
  await N('La madre de Cam se sienta en el escalón del porche y llora un rato. Cam se sienta al lado. No dice nada. A veces es lo mejor que sabe hacer.');
  await say('yvel','¡Hermano! ¡La concha! ¡Suena! ¡Suena a mar! ¡La voy a poner al lado de la cama!');
  await N('Esa tarde hay fiesta. Una de verdad, con mesas en el jardín.');
  await N('Alice trae pan bendecido «solo un poco». Mary enfría la limonada con los limones del árbol. Vanessa llega con su padre, que regala una planta y dice «felicidades». Una palabra. Pero la dice sonriendo.');
  await N('Melanie trae una espada de madera para Yvel, «para que aprenda a defenderse». Yvel le pega a Felix en la rodilla en los primeros cinco minutos. Melanie aprueba.');
  await N('Las princesas llegan sin capucha esta vez. Stephanie trae un ramo enorme de flores rosadas. Natalie, un libro de leyes envuelto en papel negro: «Para cuando Yvel quiera entender por qué el mundo es como es».');
  if(S.f.a6comparte)await N('Llega una carta de la Isla Caracola, sin remitente. Adentro, un dibujo hecho por los niños de la aldea: un muelle nuevo con un letrero. «Muelle Aldric».');
  await say('mama','Hijo. Esto no me lo pueden quitar. Lo compró tu padre con lo que era suyo. Y lo trajiste tú.');
  const i=await choose(['Abrazar a mamá','«Es de los tres, mamá.»','Mirar el limonero']);
  if(i===0)await N('La madre de Cam huele a jabón y a limón. Lo abraza como cuando era chico, como si fuera a escaparse.');
  if(i===1)await say('mama','De los cuatro. Él también vive aquí. En el limonero. No te rías. Yo sé lo que digo.');
  if(i===2)await N('El limonero tiene una rama un poco más baja que las otras. La altura exacta para que un niño de siete años alcance un limón. Aldric pensó en todo.');
  gainExp(30,'La Casa de los Faroles');hideText();save();
}

// ---------- 14. Gancho final
async function a6c14(){
  await bg('barco','noche');music('misterio');
  await N('Lejos de Solmira. Un barco sin bandera en el mar del sur. Un barco negro lo alcanza y se pone al lado.');
  await say('silas','Las tres tablas, en la plaza. Leídas en voz alta. El Edicto, muerto. Lo siento, Maestro.');
  await N('En la proa del barco sin bandera, dos figuras. Un hombre de hábito blanco con un guante gris. Y un hombre con guantes blancos.');
  await say('caius','No lo sientas. Que las lean. Una ley que se lee en voz alta también se puede romper en voz alta.');
  await say('grey','El chico juntó lo que su padre no pudo. Ahora tiene algo que perder. Una casa. Una familia. Un limonero.');
  await say('grey','Por fin está listo para el examen de verdad.');
  await black(['FIN DEL ACTO 6','Continuará · Acto 7'],'big',1);
  const a=S.aff;
  await black([`Nivel de Cam: ${S.lv}`,`Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}   ·   Melanie ♥ ${a.melanie}   ·   Mary ♥ ${a.mary}`,`Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}   ·   Odile ♥ ${a.odile||0}   ·   Felix ★ ${a.felix||0}`,
    'Las tres tablas del Pacto de la Orilla volvieron a leerse juntas.','El Edicto de Ceniza quedó derogado para siempre.','La familia Drake vive en la Casa de los Faroles, en el Barrio del Mirador.',
    S.f.a6noche?`La última noche en la isla, Cam caminó con ${CH[S.f.a6noche].n}.`:'',S.f.a6comparte?'La Isla Caracola tiene un muelle nuevo: el Muelle Aldric.':''].filter(Boolean),'',1);
  hideText();save();
}

const ACT6=[a6c0,a6c1,a6c2,a6c3,a6ft1,a6c4,a6n1,a6c5,a6c6,a6ft2,a6c7,a6c8,a6n2,a6c9,a6c10,a6c11,a6c12,a6c13,a6c14];

// ================= ACTO 7 =================

// =====================================================================
// ================= ACTO 7 · El examen final =======================
// =====================================================================
const A7TITULO='El examen final'; // título provisional (Camilo puede cambiarlo)
const FORMA_TOTAL='Black Sun'; // nombre elegido por Camilo (2026-12-16)
function a7(){return !!(S.f&&S.f.a7)}
Object.assign(CH,{
  isa:{n:'Isa Vael',c:'#9fe8b0',img:'gemelos'},
  ivo:{n:'Ivo Vael',c:'#7ad0a0',img:'gemelos'},
  voss:{n:'Inquisidor Halden Voss',c:'#e0c890',img:'examinador'},
  vesper:{n:'Vesper Lark',c:'#b48cff',img:'encapuchado1'},
  encap:{n:'???',c:'#b48cff',img:'encapuchado1'},
  thane:{n:'Thane Holloway',c:'#ff9a5a',img:'encapuchado2'},
  nyx:{n:'Nyx Sorrel',c:'#ff8ad8',img:'encapuchado2'},
  erebo:{n:'El Maestro',c:'#d8c8ff',img:'encapuchado1'},
  odileO:{n:'Odile Fenwick',c:'#bfe0ff',img:'odile'}
});
// retratos del Acto 7: uniforme original con poses nuevas (los que ya tienen ilustración)
const A7P=new Set(/*A7P*/["cam", "mary", "vanessa", "alice", "melanie", "stephanie", "natalie", "felix", "odile", "cam_total", "isa_a7", "ivo_a7", "voss", "vesper", "thane", "nyx", "erebo", "odile_orden"]);
for(const k of ['cam','mary','vanessa','alice','melanie','stephanie','natalie','felix','odile']){const d=Object.getOwnPropertyDescriptor(CH[k],'img'),g=d.get||(()=>d.value);
  Object.defineProperty(CH[k],'img',{get(){if(a7()){if(k==='cam'&&S.f.solarOn)return g();if(A7P.has(k))return k+'_a7'}return g()},configurable:true})}
for(const [k,img] of [['isa','isa_a7'],['ivo','ivo_a7'],['voss','voss'],['vesper','vesper'],['thane','thane'],['nyx','nyx'],['erebo','erebo'],['odileO','odile_orden']])
  if(A7P.has(img)){Object.defineProperty(CH[k],'img',k==='ivo'?{get(){return (typeof A7START!=='undefined'&&S&&S.ch>=A7START+5)?img:'gemelos'},configurable:true}:{value:img,configurable:true,writable:true})}
ASSETS.push(.../*A7ASSETS*/["mazmorra", "tribunal", "celda", "memorial", "muerte_isa", "total1", "total2", "eclipse_total", "orden_reunida", "celda_dibujo", "cam_a7_full", "mary_a7_full", "vanessa_a7_full", "alice_a7_full", "melanie_a7_full", "stephanie_a7_full", "natalie_a7_full", "felix_a7_full", "odile_a7_full", "cam_total_full", "isa_a7_full", "ivo_a7_full", "voss_full", "vesper_full", "thane_full", "nyx_full", "erebo_full", "odile_orden_full"]);
function a7bg(name,fb){return ASSETS.includes(name)?name:fb}
function A7SEQ(a){return a.filter(([f,n])=>ASSETS.includes(n))}

Object.assign(LOOK,{
  odile:{skin:'#f6e0d2',hair:'#bfe0ff',hair2:'#eef6ff',style:'long',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',chest:'#eef0f6',badge:'#f2c14e',dress:'#1c2550',dress2:'#141b3d',trim:'#c8d0e0',boot:'#121018',wpn:'sword',eye:'#3a7ad0'},
  ivo:{skin:'#f0d4bc',hair:'#2a6a4a',hair2:'#7ad0a0',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#9fe8b0',chest:'#eef0f6',badge:'#9fe8b0',legs:'#141b3d',boot:'#121018',wpn:'chain',eye:'#2a8a5a'},
  nyx:{skin:'#f2dcd8',hair:'#c86aff',hair2:'#ff8ad8',style:'long',top:'#1a1020',top2:'#0e0814',sleeve:'#1a1020',dress:'#2a1438',dress2:'#1a0c24',trim:'#ff8ad8',boot:'#0e0814',wpn:'orb',orb:'#ff7ad8',eye:'#ff7ad8'},
  vesper:{skin:'#e8d0c4',hair:'#14101c',hair2:'#8a4dff',style:'short',top:'#120c1a',top2:'#08050e',chest:'#2a1a3a',sleeve:'#120c1a',legs:'#08050e',belt:'#8a4dff',cape:'#05030a',boot:'#05030a',wpn:'orb',orb:'#8a4dff',eye:'#b48cff'},
  thane:{skin:'#d8a07a',hair:'#c8502a',style:'short',top:'#1a1410',top2:'#0e0a08',chest:'#3a2a20',sleeve:'#d8a07a',legs:'#1a1410',belt:'#ff9a5a',cape:'#0a0608',boot:'#0a0608',wpn:'staff',eye:'#ff9a5a'}
});
Object.assign(FOES,{
  golemp:{n:'Gólem de práctica',hp:200,atk:40,def:18,exp:110,spr:'golem',sc:1.7,weak:'mag',tier:'common',moves:[
    {n:'Puño de examen',pow:1.1,acc:92,w:5},{n:'Pisotón',pow:1.3,acc:84,fx:{st:'stun',ch:25},w:2},{n:'Runa de defensa',buff:'atk',w:1}]},
  odile7:{n:'Odile Fenwick',hp:420,atk:40,def:17,exp:300,spr:'odile',sc:2.6,human:1,fem:1,tier:'duel',bigN:'Corona de Escarcha',moves:[
    {n:'Estoque de hielo',pow:1.1,acc:95,w:5},{n:'Tres agujas',pow:.55,acc:92,hits:3,fx:{st:'bleed',ch:25},w:2},{n:'Suelo helado',fx:{st:'accDown',ch:70},w:2},{n:'Estocada de honor',pow:1.8,acc:76,w:2},{n:'Saludo de esgrima',buff:'atk',w:1}]},
  ivo7:{n:'Ivo Vael',hp:380,atk:40,def:16,exp:240,spr:'ivo',sc:2.6,human:1,tier:'duel',bigN:'Cadena del Hermano',moves:[
    {n:'Cadena',pow:1.1,acc:92,fx:{st:'bleed',ch:25},w:5},{n:'Golpe ciego',pow:1.7,acc:70,w:3},{n:'Grito',fx:{st:'defDown',ch:70},w:2}]},
  nyx7:{n:'Nyx Sorrel',hp:420,atk:41,def:15,exp:320,spr:'nyx',sc:2.6,human:1,fem:1,weak:'fis',tier:'elite',moves:[
    {n:'Espejo roto',pow:1,acc:94,w:5},{n:'Cara conocida',fx:{st:'accDown',ch:80},w:3},{n:'Tres Nyx',pow:.5,acc:90,hits:3,w:2},{n:'Susurro',pow:.8,acc:92,drainPm:6,w:2}]},
  vesper1:{n:'???',hp:900,atk:42,def:17,exp:0,spr:'vesper',sc:2.6,human:1,tier:'boss',moves:[
    {n:'Rayo negro',pow:1.1,acc:93,fx:{st:'stun',ch:15},w:5},{n:'Ceniza en los ojos',fx:{st:'accDown',ch:80},w:2},{n:'Trueno sin sol',pow:1.6,acc:80,w:2}]},
  vesper2:{n:'Vesper Lark',hp:1600,atk:44,def:18,exp:900,spr:'vesper',sc:2.6,human:1,tier:'boss',bigN:'Noche Sin Sol',moves:[
    {n:'Rayo negro',pow:1.1,acc:93,fx:{st:'stun',ch:15},w:5},{n:'Lluvia de rayos',pow:.5,acc:90,hits:3,w:2},{n:'Ceniza en los ojos',fx:{st:'accDown',ch:80},w:2},{n:'Beber la luz',pow:.9,acc:90,drainPm:8,w:2},{n:'Trueno sin sol',pow:1.7,acc:80,w:2}]},
  thane7:{n:'Thane Holloway',hp:1700,atk:45,def:20,exp:900,spr:'thane',sc:3,human:1,tier:'boss',bigN:'Martillo de Hollín',moves:[
    {n:'Martillazo',pow:1.2,acc:90,w:5},{n:'Temblor',pow:.7,acc:95,fx:{st:'stun',ch:35},w:2},{n:'Humo de forja',fx:{st:'accDown',ch:70},w:2},{n:'Embestida',pow:1.8,acc:72,w:2},{n:'Rugido',buff:'atk',w:1}]}
});
Object.assign(TIER,{golemp:'common',odile7:'duel',ivo7:'duel',nyx7:'elite',vesper1:'boss',vesper2:'boss',thane7:'boss'});

// ---------- la evolución del Eclipse: Black Sun (la luna tapa al sol y aparece la corona)
Object.assign(MOVES,{
  estocada4:{n:'Corona Negra',kind:'fis',pow:.92,hits:3,acc:96,pm:0,fx:{st:'bleed',ch:25},d:'Tres golpes · puede sangrar'},
  ojoEclipse:{n:'Mirada del Ocaso',kind:'mag',pow:1.9,acc:100,pm:4,sol:1,breakWard:1,see:1,fx:{st:'defDown',ch:100},d:'Rompe corazas · ve venir el golpe'},
  rayoCorona:{n:'Sol Eterno',kind:'mag',pow:3.5,acc:93,pm:8,sol:1,fx:{st:'stun',ch:45},d:'Rayo de sol negro y dorado · 45% de aturdir'},
  carroNoche:{n:'Atardecer Eterno',kind:'fis',pow:3.9,acc:86,pm:6,sol:1,fx:{st:'atkDown',ch:70},d:'Carga · baja su ataque'},
  eclTotal:{n:FORMA_TOTAL,kind:'mag',pow:6.6,acc:96,pm:0,hpCost:.06,ec:1,d:'Ignora defensa · rompe corazas · cuesta poca vida'}
});
{const _cm=camMoves;camMoves=function(){if(S.f&&S.f.eclTotal)return['estocada4','ojoEclipse','rayoCorona','carroNoche'];return _cm()}}
{const _st=stats;stats=function(L){const s=_st(L);if(S&&S.f&&S.f.eclTotal){s.hp+=14;s.mp+=6;s.atk+=3;s.mag+=3;s.def+=1}return s}}

function a7defaults(){
  S.f.act=7;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=0;S.f.nat=1;S.f.felixIn=true;S.f.a7=1;
  if(S.f.lanza!=='apolo'||!S.f.apoloForm){if(S.lv<=1){S.lv=31;S.exp=0}S.f.lanza='apolo';S.f.apoloForm=1;S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,24);S.aff.natalie=Math.max(S.aff.natalie||0,22);S.aff.felix=Math.max(S.aff.felix||0,18)}
  S.f.yvelCurada=1;S.f.casaNueva=1;
  for(const k in S.f)if(/^(playa|eclTotal|solarOn|a7\w+|pa_.*|paN|paV)$/.test(k)&&k!=='a7')delete S.f[k];
  S.pot=Math.max(S.pot,3);heal();save();
}
// Cam pelea solo todo el acto: los textos de levantarse no traen a nadie
const SOLO=['Nadie viene a levantarlo. Cam apoya la lanza en el piso y se levanta solo.','Cam escupe ceniza. Nadie le tiende la mano. Se la tiende él mismo, a la lanza. Arriba.','Cae. Cuenta hasta tres, como le enseñó Melanie. Ella no está. Igual cuenta. Arriba.'];
function solo(){return SOLO[Math.floor(Math.random()*SOLO.length)]}

// ---------- el sigilo de la torre: sin ayuda de nadie (Cam aprende las rondas solo)
const SNEAK7=(()=>{const W=SNEAK4.map[0].length;return{id:'torre7',hud:'Torre de los Examinadores',
  map:SNEAK4.map.map(r=>r.split('').reverse().join('')),
  guards:SNEAK4.guards.map(g=>({path:g.path.map(([x,y])=>[W-1-x,y]),v:g.v})),goalHud:'Busca el cuarto de Isa',firstTxt:'Primero el cuarto de Isa, al fondo.'}})();

// ---------- la Mazmorra de Prueba (plataformas): piedra de examen con cristales de colores
const PA_MAP={map:CU_MAP.map.slice()};
const PLAT_PRUEBA={id:'pprueba',pre:'pa_',theme:'tower',bg:'mazmorra',cls:'',hud:'Marcas',vflag:'paV',set:n=>{S.f.paN=n},foes:{w:'golemp',s:'golemp',A:'golemp'},mr:40,map:PA_MAP.map};

// ---------- examen escrito
async function examenEscrito(){
  const Q=[
    ['¿Cómo se llama la transformación solar que despertó Cam en el Coliseo?',[FORMA_SOL,'Corona Blanca','Sol de Plata'],0],
    ['La Noche de Ceniza, ¿quiénes firmaron el Rito de Cierre de la Grieta?',['Aldric Drake, Iria Jace y Morwen Vale','Lord Crane y el arzobispo Caius','El rey y la reina Rosalind'],0],
    ['¿Qué aparece en la tinta de la Orden Darkness bajo el sol del mediodía?',['Un sol negro','Una luna roja','Nada: es tinta común'],0],
    ['¿Cuántas tablas tenía el Pacto de la Orilla?',['Tres','Cinco','Una sola, partida en dos'],0],
    ['Pregunta extra del examinador: «¿Qué es lo más peligroso en una mazmorra?»',['Separarse del equipo','Los gólems','El examinador'],0]];
  let ok=0;
  for(const [q,opts,c] of Q){await N(q);const ord=opts.map((t,i)=>i).sort(()=>Math.random()-.5);
    const i=await choose(ord.map(j=>opts[j]));if(ord[i]===c){ok++;sfx('ok')}else sfx('bad')}
  return ok}

// ---------- las ilusiones de Nyx: ¿cuál es la de verdad?
async function ilusiones(){
  const R=[
    {k:'mary',t:'Tres Marys en el pasillo. Las tres con el mismo copo de hielo en la mano.',o:['«Cam. Contaste los pasos en voz alta. Toda la canción.»','«Nunca te quise ver. Me dabas lástima.»','«Vete. Solo das problemas.»']},
    {k:'vanessa',t:'Tres Vanessas apoyadas en tres columnas. Tres colmillos.',o:['«Si alguien se va a desangrar en esta pelea, que sea el otro.»','«Ya me aburrí de ti, Drake.»','«Te dejé solo porque me convenía.»']},
    {k:'melanie',t:'Tres Melanies con la espada en alto.',o:['«Cuenta hasta tres. Y arriba.»','«Un Drake nunca va a ser un Ashcroft.»','«Pelea solo. Te lo mereces.»']},
    {k:'stephanie',t:'Tres Stephanies con el pelo rosa revuelto.',o:['«¡Rompí la vitrina con el codo! ¡Me duele mucho!»','«Una princesa no se junta con pobres.»','«Papá tenía razón contigo.»']}];
  let ok=0;
  for(const r of R){await N(r.t);await N('Dos son de humo. Una dice algo que solo ella diría.');
    const ord=[0,1,2].sort(()=>Math.random()-.5);
    const i=await choose(ord.map(j=>r.o[j]));const right=G.auto&&!G.pick?true:ord[i]===0;if(G.auto&&!G.pick&&typeof chEl!=='undefined')chEl.hidden=true;
    if(right){ok++;sfx('ok');flash();await N(`La lanza atraviesa a las otras dos. El humo se deshace en chispas rosadas. La que queda le sonríe a Cam un segundo... y también se deshace. Pero esa sonrisa era de ${CH[r.k].n.split(' ')[0]}.`)}
    else{sfx('bad');shake();const d=Math.round(stats().hp*.1);S.hp=Math.max(1,S.hp-d);await N(`La lanza atraviesa humo. La de verdad nunca estuvo. Una risa le corta la mejilla a Cam: pierde ${d} PV.`)}
  }
  return ok}

// ---------- el Tribunal: presentar pruebas
const PRUEBAS7={diario:'El diario de Isa',cristal:'El registro de cristal de la puerta',quemadura:'Las muestras de quemadura',mascara:'La máscara de Vesper',altar:'El libro del altar',ivo:'El testimonio de Ivo'};
async function juicio7(){
  const has=k=>({diario:S.f.a7diario,cristal:S.f.a7cristal,quemadura:S.f.a7quema,mascara:1,altar:1,ivo:S.f.a7ivo})[k];
  const steps=[
    {t:'Isa Vael murió de un rayo negro. Señor Drake: hasta hace un año, el único alumno de esta academia con rayo negro era usted.',ok:'quemadura',
     good:async()=>{await N('Cam pone dos frascos de vidrio sobre la mesa. En uno, polvo de oro: lo que deja su Rayo Solar en la piedra. En el otro, ceniza gris, fría, que se mueve sola.');await say('cam','Mi rayo ya no es negro. Este es de Isa. Este no es mío.')}},
    {t:'Usted estaba solo con ella. Nadie más entró a ese pasillo.',ok:'cristal',
     good:async()=>{await N('Cam proyecta el registro de cristal de la puerta. Cuatro firmas entran a la mazmorra a las tres. Cam, Isa, Ivo... y una cuarta. Donde debería ir el nombre, hay un sol negro.');await say('voss','...Una cuarta firma.')}},
    {t:'¿Y qué hacía una alumna de segundo año en un pasillo que no está en el mapa?',ok:'diario',
     good:async()=>{await N('Cam abre el diario de Isa en la última página. Un mapa dibujado a mano, con una puerta que no existe en ningún plano. Al lado, un sol negro y una frase subrayada dos veces: «Mañana se lo cuento a Ivo.»')}},
    {t:'Un diario se puede escribir. Una firma se puede borrar. Necesito un culpable que respire.',ok:'mascara',
     good:async()=>{await N('Cam saca la máscara rota de Vesper y la pone bajo la ventana alta. Es mediodía. El sol le cae encima.');flash();sfx('seal');
       await N('En la frente de la máscara, donde no había nada, aparece un sol negro. La tinta de la Orden Darkness. La misma de los papeles del Coliseo.')}},
    {t:'La Orden Darkness cayó con Lord Crane. Está en un calabozo del palacio. Eso que trae es un recuerdo de feria.',ok:'altar',
     good:async()=>{await N('Cam abre el libro del altar. Nombres de alumnos, de profesores, de nobles. Fechas de exámenes. Y en la última página, en tinta fresca: «Vael, I. — Vio la puerta.»');await N('Un murmullo recorre el Tribunal. Varios examinadores se miran las manos.')}},
    {t:'Todo esto lo pudo traer usted mismo, señor Drake.',ok:'ivo',
     good:async()=>{await N('Ivo Vael se pone de pie en el fondo de la sala.');await say('ivo','Yo lo acusé. Y me equivoqué. Mi hermana iba a contarme algo esa mañana y no la dejé hablar. Cam fue el único que siguió buscando lo que ella vio. Solo. Mientras yo le gritaba.')}}];
  let ok=0;const all=Object.keys(PRUEBAS7);
  for(const s of steps){
    await say('voss',s.t);
    const pool=all.filter(k=>k!==s.ok).sort(()=>Math.random()-.5).slice(0,2);const opts=[s.ok,...pool].sort(()=>Math.random()-.5);
    await N('¿Qué presenta Cam?');
    const i=G.auto&&!G.pick?opts.indexOf(s.ok):await choose(opts.map(k=>'Presentar: '+PRUEBAS7[k]+(has(k)?'':' (incompleto)')));
    if(G.auto&&!G.pick&&typeof chEl!=='undefined')chEl.hidden=true;
    if(opts[i]===s.ok&&has(s.ok)){ok++;sfx('ok');await s.good();toast(['El Tribunal duda','El Tribunal escucha','El Tribunal murmura','El Tribunal se inclina hacia adelante','El Tribunal empieza a creer','El Tribunal entero en silencio'][Math.min(5,ok-1)],2200)}
    else if(opts[i]===s.ok){sfx('ok');await s.good();await N('La prueba está incompleta, pero alcanza para que Voss se calle un momento.')}
    else{sfx('bad');await N(`Cam presenta ${PRUEBAS7[opts[i]].toLowerCase()}. Voss ni lo mira. No es lo que hacía falta.`);await N('Cam respira. Nadie le sopla la respuesta. Busca otra vez en la carpeta.');await s.good()}
  }
  return ok}


// ---------- 0. Otoño en la Casa de los Faroles
async function a7c0(){
  a7defaults();music('hogar');
  await black(['ACTO 7',A7TITULO],'big',1);
  await black(['Otoño.','Tres meses después de la Isla Caracola, en Solmira caen las hojas.','En la Academia empiezan los exámenes finales del año.'],'',1);
  await bg(a7bg('casa_familia','casa_nueva'),'gold');
  await N('La Casa de los Faroles. Cocina con ventana grande, olor a pan. En la pared, enmarcada, la orden del rey que dice que Aldric Drake era inocente. Mamá la limpia todos los días aunque no tenga polvo.');
  await say('yvel','¡Hermano! ¡Hoy es el examen! ¡Te hice un amuleto! Es un sol. Bueno, parece un huevo frito. Pero es un sol.');
  await say('mama','Cam. El uniforme de siempre te queda chico de hombros. Te lo agrandé anoche. Creciste. Ya ni me había dado cuenta.');
  await N('Cam se mira en el espejo del pasillo. El chico flaco de las Goteras ya no está. El que lo mira de vuelta tiene la espalda de su padre.');
  const i=await choose(['«Gracias, mamá. Vuelvo con nota.»','Guardar el huevo frito de Yvel en el bolsillo del pecho','«Si no vuelvo a la cena, es que Melanie me sigue entrenando.»']);
  if(i===1){S.f.a7amuleto=1;await say('yvel','¡En el del pecho! ¡Ahí no se pierde! ¡Es el bolsillo del corazón!')}
  if(i===2)await say('mama','Dile a esa muchacha que te devuelva entero.');
  hideText();save();
}

// ---------- 1. Los exámenes finales
async function a7c1(){
  await bg('patio','gold');music('academia');
  await N('El patio de la Academia de Solmira, alfombrado de hojas naranjas. Desde el Coliseo, la gente se para a mirar a Cam cuando pasa. Algunos lo saludan. Un niño de primer año le pide que le firme el cuaderno.');
  await say('stephanie','Drake. Firmaste un cuaderno. Te vi. Ya eres insoportable oficialmente.');
  await say('natalie','Déjalo. Mañana le piden la firma para una petición y aprende lo que es la política.');
  await say('melanie','Exámenes finales. Escrito, duelo y la Mazmorra de Prueba. Si sacas menos que yo en el duelo, entrenas conmigo todo el invierno.');
  await say('vanessa','Eso es un castigo para ti o para él, Ashcroft. No queda claro.');
  await say('mary','Yo estudié las cinco escuelas de runas. Si quieren, les presto mis apuntes. Tienen dibujitos.');
  await say('alice','Yo recé por todos. Hasta por Felix.');
  await say('felix','¿Por qué «hasta»? ¿Qué tiene de malo rezar por mí primero?');
  await bg('salon','gold');
  await say('vale','Alumnos. El examen final de este año tiene tres partes. Escrito. Duelo de esgrima mágica. Y la Mazmorra de Prueba, en equipos de tres sorteados. Nadie elige con quién baja.');
  await N('La directora mete la mano en una urna de cristal. Saca tres papeles.');
  await say('vale','Equipo siete. Cam Drake. Isa Vael. Ivo Vael.');
  await say('isa','¡Los gemelos con el campeón! ¡Ivo, nos tocó el campeón! Ya podemos aprobar durmiendo.');
  await say('ivo','Tú no duermes en las mazmorras. Tú dibujas mapas. Y te pierdes en los mapas que dibujas.');
  await say('isa','Me pierdo a propósito. Así encuentro cosas que no están en el mapa. Es un método, Ivo.');
  await N('Isa Vael tiene el pelo verde, una cadena con runas en la muñeca y un cuaderno de cartografía lleno de pasillos dibujados con tinta de colores. Se sienta al lado de Cam como si lo conociera de toda la vida.');
  await say('isa','Drake. Cuando salgamos, me firmas el mapa. El de la mazmorra. Quiero ser la primera cartógrafa del reino con mapa firmado por el campeón.');
  const i=await choose(['«Trato hecho. Pero el mapa lo firmamos los tres.»','«Si me pierdo por tu culpa, lo firmo con barro.»','«¿Por qué te gustan tanto los mapas?»']);
  if(i===0){S.f.a7firma=1;await say('ivo','...Bueno. Los tres.');await N('Ivo lo dice serio. Pero se le escapa media sonrisa.')}
  if(i===1)await say('isa','¡Con barro vale igual! ¡Es una firma de mazmorra!');
  if(i===2){await say('isa','Porque un mapa es una promesa. Dice: «Aquí hay algo y yo lo vi primero.» Mi papá dibujaba mapas de minas. Nunca le pusieron el nombre a ninguno.');S.f.a7mapa=1}
  await N('El resto de la mañana, Cam tiene un rato libre antes del escrito.');
  await N('¿Con quién pasa ese rato?');
  const ks=['mary','vanessa','alice','melanie','stephanie','natalie'];
  const j=await choose(ks.map(k=>CH[k].n));const k=ks[j];S.f.a7rato=k;
  const L={mary:['Mary le enseña sus apuntes. Tienen dibujitos de verdad: una runa de fuego con cara de enojada, una de agua llorando.','«Si te pones nervioso en el escrito, piensa en la runa llorona. A mí me funciona.»'],
    vanessa:['Vanessa le roba la manzana del almuerzo, le da un mordisco y se la devuelve.','«Ahora está bendecida. Una mordida de Baltimore da suerte. O mala suerte. Nunca me acuerdo.»'],
    alice:['Alice le cose un botón que tenía flojo en la manga. No le pidió permiso. Ya lo estaba cosiendo cuando Cam se dio cuenta.','«Un campeón con un botón suelto es una vergüenza para el reino. Y para mí.»'],
    melanie:['Melanie lo hace practicar la guardia baja veinte veces en el pasillo. La gente pasa y los mira.','«Si en el duelo bajas el codo, te lo levanto yo. Con la espada.»'],
    stephanie:['Stephanie le pregunta cuarenta cosas seguidas sobre el examen escrito. Cam no sabe ninguna.','«¿Cómo que no sabes? ¿Qué hacías en clase? ¡No me mires así! ¡Yo tampoco sé!»'],
    natalie:['Natalie le presta un libro de leyes con las esquinas dobladas en los artículos que habla de exámenes.','«Artículo doce: si el examinador se equivoca, el alumno puede apelar. Úsalo. Los examinadores se equivocan mucho.»']};
  await bg('patio','gold');await N(L[k][0]);await say(k,L[k][1]);aff(k,4);
  hideText();save();
}

// ---------- 2. El examen escrito
async function a7c2(){
  await bg('aula','gold');music('aula');
  await N('Aula Mayor. Doscientos pupitres, doscientas plumas, un reloj de arena del tamaño de una persona. El examinador da la vuelta al reloj.');
  await say('ex','Cinco preguntas. Sin hablar. Sin magia. Sin copiar a la señorita Jace, señor Drake. La estoy viendo.');
  const ok=await examenEscrito();S.f.a7escrito=ok;
  gainExp(ok*25,`Examen escrito: ${ok} de 5`);
  await say('ex',ok>=5?'Cinco de cinco. Señor Drake, ¿quién es usted y qué hizo con el alumno que dormía en mi clase?':ok>=3?`${ok} de 5. Aprobado.`:`${ok} de 5. Aprobado por un pelo. Agradézcalo al pelo.`);
  await N('En la fila de al lado, Isa le muestra su hoja: en el margen dibujó un mapa del aula, con una flecha que apunta a Cam y dice «campeón dormido».');
  hideText();save();
}

// ---------- 3. El duelo de examen
async function a7c3(){
  await bg('arena','gold');music('duelo');
  await N('El duelo es en la arena de la Academia, con las gradas llenas. A cada alumno le toca un rival de la Clase de Honor.');
  await say('vale','Cam Drake contra Odile Fenwick.');
  await N('Murmullo en las gradas. Odile Fenwick: diecinueve años, pelo azul hielo trenzado hasta la cintura, tres veces campeona de esgrima de la Academia. Baja a la arena con el estoque al hombro.');
  await say('odile','Por fin. Te vi en el Coliseo, Drake. Todo el mundo te vio. Pero en el Coliseo tenías un ejército detrás.');
  await say('odile','Aquí es un estoque contra una lanza. Sin nadie que te tire una cuerda. Así se mide la gente.');
  await say('cam','Entonces mídeme.');
  await say('odile','Me gusta. Sin trucos. Si me vas a ganar, gáname de frente.');
  const won=await battle({foe:'odile7',music:'duelo',rule:'Duelo de examen: sin pociones. Cam pelea solo.',noPot:true,intro:'¡Odile Fenwick saluda con el estoque!',endText:'Odile baja el estoque y se ríe, sin aire.'});
  S.f.a7duelo=won?1:0;
  if(won){gainExp(120,'Duelo de examen ganado');aff('odile',5);await say('odile','Bien. Muy bien. Nadie me ganaba desde los dieciséis. Te va a costar caro, Drake: ahora quiero la revancha.')}
  else{heal();gainExp(60,'Duelo de examen');aff('odile',3);await say('odile','No te preocupes. Aprobaste. A mí no me gana nadie desde los dieciséis. Pero casi, Drake. Casi.')}
  await N('Odile le tiende la mano. Tiene los dedos fríos de verdad, como si vinieran de la nieve.');
  await say('melanie','(desde las gradas) ¡El codo, Drake! ¡Te dije el codo!');
  heal();hideText();save();
}

// ---------- 4. La Mazmorra de Prueba
async function pruebaPick(n){
  await bg('mazmorra','');music('prueba');
  if(n===1){await N('Una pared de piedra con flechas de tiza de colores: las marcas de los examinadores. Isa las copia en su cuaderno, una por una.');
    await say('isa','Verde: por aquí se sale. Rojo: trampa. Azul: gólem. ¿Y esta? Esta no es de ningún color de los examinadores.')}
  if(n===2){await N('En una esquina, rayada con algo filoso, una marca chiquita. Un círculo negro relleno, con rayos.');
    await say('isa','Ivo, mira. Esto no lo hizo un examinador.');await say('ivo','Lo hizo algún alumno aburrido. Sigue caminando, Isa.');await N('Isa no sigue caminando. Dibuja la marca en su cuaderno y la encierra en un círculo dos veces.')}
  if(n===3){await N('El pasillo se abre en una sala alta con cristales azules y rosados en el techo. Es bonita. Demasiado bonita para un examen.');
    await say('isa','Según mi mapa, aquí debería haber una pared. Y no hay pared. Hay una puerta. ¿Ustedes ven una puerta?')}
  hideText()}
async function pruebaV(){
  await N('Un gólem de práctica dormido en un nicho, con un cartel colgado del cuello: «NO DESPERTAR. ES DEL EXAMEN DEL AÑO QUE VIENE.»');
  await say('ivo','Isa. No.');await say('isa','No iba a hacer nada.');await N('Isa le pega un sticker de estrella en la frente al gólem. El gólem no se despierta. Isa está feliz el resto del pasillo.');hideText()}
async function a7c4(){
  await bg('mazmorra','');music('prueba');
  await N('La Mazmorra de Prueba, debajo de la Academia. Piedra blanca, cristales de colores que dan luz, flechas de tiza de los examinadores. Una campana marca el tiempo.');
  await say('ex','Equipo siete. Una hora. Salida por la puerta verde. Si se separan, toquen la runa de rescate de la muñeca. Buena suerte, campeón.');
  await say('isa','¡Vamos! Ivo adelante, yo en el medio dibujando, Drake atrás por si algo nos persigue.');
  await say('ivo','¿Por qué el campeón va atrás?');await say('isa','Porque si algo nos persigue, prefiero que lo encuentre a él.');
  toast('Cruza la Mazmorra de Prueba. ◀ ▶ para moverte, ⤒ para saltar. Pisa a los gólems pequeños',4600);
  heal();S.pot=Math.max(S.pot,3);save();
  await platformer({
    fight:async k=>{bgEl.style.backgroundImage='url(assets/mazmorra.jpg)';bgEl.className='';const ok=await battle({foe:k,music:'combate7'});if(!ok){heal();await N('El gólem se detiene: es de práctica, tiene un seguro. Isa le pega una estrella en la frente a Cam. «Para que te acuerdes de no perder.»');hideText()}return ok},
    pick:pruebaPick,v:pruebaV
  },PLAT_PRUEBA);
  await bg('mazmorra','');music('tension');
  await N('Al final del pasillo, la puerta verde. Y, a la izquierda, en la sala de los cristales, la otra puerta. La que según el mapa de Isa no existe.');
  await say('isa','Dos minutos. Le echo un vistazo y la dibujo. Dos minutos, Ivo.');
  await say('ivo','Isa...');
  await N('El piso hace clic debajo de las botas de Cam.');
  flash();shake();sfx('big');
  await N('Una losa entera se hunde. Cam cae por un tobogán de piedra, a oscuras, gritando. Arriba se oye a Isa gritar su nombre. Después, la losa se cierra.');
  await bg('mazmorra','noche');music('combate7');
  await N('Una sala redonda, más abajo. Sin cristales. En las paredes, cuatro gólems de práctica se despiertan a la vez. Ninguno tiene el cartel de «del año que viene».');
  await say('cam','(tocando la runa de rescate de la muñeca) ...No funciona. Claro que no funciona.');
  await N('Cam respira. En la oscuridad, la lanza de Apolo le vibra en la mano, impaciente.');
  await N('Se acuerda de su padre, en el limbo de la Grieta: «El sol no sale de golpe, hijo. Aguanta. Deja que suba. Cuando esté arriba, suéltalo entero.»');
  S.f.trf=1;sfx('lvl');toast('Nuevo: Solar Eclipse · después de 5 turnos de combate, Cam puede transformarse',4200);
  await N('Esta vez no va a soltar la luz a lo loco. Mediodía para empezar. Cinco respiraciones. Y después, el sol entero.');
  await fightUntilWin({foe:'golemp',mercy:1,music:'combate7',hpMul:1.6,atkMul:1.1,intro:'¡Los gólems de práctica rodean a Cam!',rule:'Cam está solo: no hay compañeros ni nadie que lo cure.',endText:'El último gólem se desarma en piedritas.'},solo());
  gainExp(90,'Solo contra los gólems');
  hideText();save();
}

// ---------- 5. Rayos negros
async function a7c5(){
  await bg('mazmorra','noche');music('tension');
  await N('Cam sube por una escalera de servicio, corriendo. Arriba se oye algo que no es un gólem.');
  await N('Un trueno. Seco. Sin lluvia.');
  await N('Cam conoce ese sonido. Lo hizo él, durante años, antes de tener el sol.');
  await bg('mazmorra','');
  shake();sfx('zap');
  await N('La sala de los cristales. La puerta que no existía está abierta, y del otro lado solo hay oscuridad. Una figura con capucha negra, de espaldas, con la mano levantada. De la mano le salen rayos negros.');
  await say('encap','...');
  await N('La figura se da vuelta apenas. Una máscara blanca, lisa, sin cara. Después da un paso hacia atrás, a la oscuridad, y la puerta se cierra sola. Ya no hay puerta. Hay pared.');
  await N('Y en el piso, entre los cristales, Isa.');
  music('triste');
  const mem=escenaFondo(a7bg('muerte_isa','mazmorra'),{parts:'petal',nParts:50,look:[[640,380,1.25],[640,360,1.12],[640,340,1.3],[640,360,1.05]],glow:[{p:[640,360],r:240,col:'255,214,140',a:.35,from:1}],tint:ph=>ph<2?'rgba(40,30,70,.18)':'rgba(255,210,150,.08)'});
  await black(['Cam se tira al piso y la levanta en brazos. Isa está tibia. Tiene marcas oscuras en el uniforme, como raíces de ceniza, donde la tocó el rayo.','Cam le pone la mano en el pecho y llama al sol. La luz sale, dorada, y la envuelve entera.','Isa abre los ojos. Lo reconoce. Sonríe un poco.']);
  await black(['«...Drake. La puerta... está en el mapa. Mi mapa.»','«Había un sol... negro...»','«Dile a Ivo... que no me perdí.»']);
  await black(['La luz de Cam sigue encendida un rato largo.','Isa ya no la ve.'],'big');
  await mem.stop();
  await bg('mazmorra','noche');music('soledad');
  await N('Pasos. Muchos. La puerta verde se abre de golpe. Ivo, los examinadores, la directora Vale.');
  await say('ivo','¿Isa? ...¿Isa?');
  await N('Ivo ve lo mismo que ven todos. A Cam de rodillas, con Isa en los brazos. Las marcas negras. Y las manos de Cam manchadas de ceniza.');
  await say('ex','Rayo negro. Eso es rayo negro. Todos lo vimos en el torneo de su primer año.');
  await say('ivo','¡¿QUÉ LE HICISTE?! ¡¡ERA MI HERMANA!! ¡¡TÚ ESTABAS ATRÁS!! ¡¡TÚ IBAS ATRÁS!!');
  const i=await choose(['«No fui yo. Había alguien más. Con máscara.»','No decir nada. No soltar a Isa.','«Ivo. Me dijo que te dijera que no se perdió.»']);
  S.f.a7frase=i;
  if(i===0)await say('ex','Aquí no hay nadie más, señor Drake. Hay una pared.');
  if(i===1)await N('Cam no puede hablar. No suelta a Isa hasta que la directora Vale se arrodilla a su lado y le abre los dedos uno por uno, con mucho cuidado.');
  if(i===2){await N('Ivo se queda quieto. Por un segundo, parece que va a creerle. Después se tapa la cara con las dos manos.');await say('ivo','No uses su voz. No te atrevas a usar su voz.')}
  await say('vale','Que nadie toque nada. Cam Drake, venga conmigo. Ahora.');
  hideText();save();
}

// ---------- 6. El Tribunal Académico
async function a7c6(){
  await bg(a7bg('tribunal','consejo'),'');music('juicio');
  await N('Esa misma noche. La Sala del Tribunal Académico, alta, con vitrales de colores que de noche se ven negros. Doce examinadores con toga. En el centro, un hombre que no es de la Academia.');
  await say('voss','Inquisidor Halden Voss, de la Corona. Me mandaron porque hay una alumna muerta y un campeón con las manos sucias.');
  await say('voss','No me importa el Coliseo, señor Drake. No me importa su padre. Me importa esto.');
  await N('Voss deja sobre la mesa un frasco con la ceniza que le rasparon a Cam de las manos.');
  await say('voss','Rayo negro. Hasta hace un año, usted lo tenía. Todo el reino lo vio. Y ahora que hay un muerto por rayo negro, usted dice que ya no lo tiene. Qué conveniente.');
  await say('cam','Había alguien más. Con capucha y máscara. Salió por una puerta que ahora es pared.');
  await say('voss','Una puerta que es pared. Un hombre sin cara. Muy poético. Los poetas también van a la horca.');
  await say('vale','Inquisidor. Este chico salvó el reino.');
  await say('voss','Por eso tiene siete días y no uno, directora. Siete días en la Torre de los Examinadores. Al octavo, lo llevo a la capital. Y allá no hay Coliseo que lo aplauda.');
  await N('Cam piensa en su padre. Diez años atrás, también hubo una orden firmada en una noche. También hubo una capital.');
  await say('voss','Una cosa más. Los compañeros del acusado quedan apartados como testigos. Nadie le habla. Nadie lo visita. Nadie le pasa nada. La que lo haga, queda acusada con él.');
  await N('En el fondo de la sala, las chicas. Mary con los puños cerrados. Vanessa con los ojos rojos de rabia. Melanie con la mano en la espada. Alice rezando con los labios.');
  await say('stephanie','¡Esto es ridículo! ¡Soy una princesa! ¡Puedo...!');
  await say('voss','Usted, Alteza, y su hermana se van esta noche al palacio. Lo ordenó el Consejo. El rey firmó.');
  await say('natalie','(muy bajo) Esta vez, por lo menos, lo leyó.');
  await N('Dos guardias se llevan a Cam por el pasillo. Cuando pasa al lado de Ivo, Ivo no lo mira.');
  hideText();save();
}

// ---------- 7. La primera noche en la torre
async function a7c7(){
  await bg(a7bg('celda','torre'),'noche');music('soledad');
  await N('La Torre de los Examinadores. Un cuarto redondo, una cama, una mesa, una ventana con barrotes por donde entra la luna. La lanza de Apolo está en un rincón, envuelta en cadenas con runas de silencio.');
  await N('Es la primera noche en dos años que Cam duerme sin nadie cerca. Sin Felix roncando al otro lado de la pared. Sin Yvel. Sin nadie.');
  await N('Pasada la medianoche, algo se desliza por debajo de la puerta. Un papel doblado. Después otro. Y otro.');
  const notas={mary:['Mary','«No te puedo hablar. Pero puedo escribir. Te dejé un copo de hielo en la ventana para que no te dé calor la fiebre. No tienes fiebre. Igual. —M.»'],
    vanessa:['Vanessa','«Si te cuelgan, muerdo al inquisidor. No es amenaza. Es agenda. —V.»'],
    alice:['Alice','«Recé siete veces. Una por cada día. Ahora te toca a ti hacer el resto. —A.»'],
    melanie:['Melanie','«Codo arriba. Aunque sea en la cárcel. —M. A.»'],
    stephanie:['Stephanie','«Me mandaron al palacio. Le grité a papá dos horas. Mañana le grito otras dos. ¡Aguanta! —S.» (Hay una mancha de lágrima. Al lado dice: «es agua».)'],
    natalie:['Natalie','«Artículo doce del Reglamento de la Academia. El acusado puede presentar pruebas propias ante el Tribunal. Nadie dijo que tenías que quedarte quieto. —N.»'],
    odile:['Odile','«Yo no creo que hayas sido tú. Una persona que pelea de frente no mata a escondidas. Resiste. —O. F.»'],
    felix:['Felix','«Soborné al guardia con pastel. Mañana a la noche el de la puerta de abajo cambia de turno a las doce. No te digo nada más porque no te estoy diciendo nada. —F.»']};
  await N('Ocho papeles en el piso. La vela da para leer tres antes de apagarse.');
  const left=Object.keys(notas);
  for(let r=0;r<3;r++){
    const i=await choose(left.map(k=>'La nota de '+notas[k][0]));const k=left.splice(i,1)[0];
    await N(notas[k][1]);if(k==='felix')S.f.a7felix=1;
    if(k==='natalie')S.f.a7articulo=1;
    aff(k,k==='felix'?3:4);
  }
  await N('La vela se apaga. Cam se queda mirando la luna por los barrotes.');
  await N('En el rincón, envuelta en cadenas, la Lanza de Apolo parpadea. No es luz dorada. Por un segundo, en la punta, aparece un círculo negro con un borde de fuego.');
  await say('cam','...¿Tú también estás sola ahí?');
  hideText();save();
}

// ---------- 8. Escapar de la torre: el cuarto de Isa
async function a7c8(){
  await bg(a7bg('celda','torre'),'noche');music('sigilo');
  await N('Segunda noche. Cam rompe las cadenas de la lanza con las manos: las runas de silencio callan la magia, pero no callan la fuerza.');
  if(S.f.a7felix)await N('Las doce. Cambio de turno en la puerta de abajo, como dijo el papel de Felix.');
  else await N('Cam cuenta los pasos de los guardias durante horas. Cada doce vueltas, hay un hueco.');
  await N('El objetivo: el ala de los dormitorios de segundo año. El cuarto de Isa Vael. Si la puerta estaba en su mapa, el mapa está en su cuarto.');
  toast('Llega al cuarto de Isa sin que te vean. ◀ ▲ ▼ ▶ para moverte; escóndete en los tapices',4200);
  let caught=0;
  try{caught=await sneak(SNEAK7,{
    goal:async()=>{sfx('seal');await bg('dormitorio','noche');await N('El cuarto de Isa. Mapas por todas las paredes, pinchados con alfileres de colores. Una planta medio muerta. Una foto de los gemelos de chicos, con las caras sucias de carbón.');
      await N('Debajo del colchón, un cuaderno de tapas verdes. El diario de Isa.');S.f.a7diario=1;
      await N('Última página: el mapa de la Mazmorra de Prueba, dibujado con siete colores. Una puerta en la sala de los cristales. Al lado, un sol negro. Y una frase subrayada dos veces: «Mañana se lo cuento a Ivo.»')},
    caughtLine:n=>n===1?'«¿Quién anda ahí?» Una linterna barre el pasillo. Cam vuelve a las sombras del principio.':'«¡Otra vez ese ruido!» Cam se pega a la pared hasta que la linterna se va. Empieza de nuevo.',
    selfHelp:[[3,1,async()=>{await N('Cam deja de correr. Se sienta en las sombras y mira. Las rondas se repiten. Siempre igual. Siempre.');toast('Cam aprendió las rondas: los guardias ven menos',2400)}],
      [5,9,async()=>{await N('Ya no necesita mirar. Cuenta los pasos de memoria. Sabe dónde va a estar cada linterna antes que la linterna.');toast('Cam se sabe las rondas de memoria: ya no lo ven',2600)}]]})}catch(e){noteErr(e)}
  gainExp(caught===0?110:70,caught===0?'Sigilo perfecto en la torre':'Escapar de la torre');
  hideText();save();
}

// ---------- 9. Ivo
async function a7c9(){
  await bg('corredor','noche');music('tension');
  await N('De vuelta por el pasillo de segundo año, con el diario bajo la chaqueta. Una puerta se abre. Ivo Vael, con la cadena de su hermana enrollada en el brazo.');
  await say('ivo','Sabía que ibas a venir. Los culpables siempre vuelven a buscar lo que dejaron.');
  await say('cam','Ivo. Tengo que mostrarte algo.');
  await say('ivo','¡No me vas a mostrar nada!');
  await fightUntilWin({foe:'ivo7',mercy:1,music:'combate7',yieldAt:.3,rule:'Ivo no es tu enemigo. Pelea para detenerlo, no para lastimarlo.',intro:'¡Ivo Vael ataca con la cadena de su hermana!',endText:'Ivo cae de rodillas. No por los golpes.'},'Ivo grita algo que no tiene palabras. Cam se levanta. No contesta. Se pone en guardia otra vez.');
  await N('Cam no lo remata. Se agacha a su lado y le abre el diario de Isa en la última página.');
  await say('ivo','...«Mañana se lo cuento a Ivo.»');
  await say('ivo','Esa mañana me quiso decir algo. En el desayuno. Le dije que se callara, que estaba nervioso por el examen. Que me lo contara después.');
  await N('Ivo se queda mirando el sol negro dibujado por su hermana un rato larguísimo.');
  await say('ivo','La puerta de la mazmorra tiene un registro de cristal. Anota a todos los que entran con su runa de examen. Lo guardan en el Archivo. Si había alguien más... está ahí.');
  await say('ivo','No digo que te crea. Digo que quiero saber.');
  S.f.a7ivo=1;gainExp(90,'Ivo escuchó');
  hideText();save();
}

// ---------- 10. El registro de cristal y las quemaduras
async function a7c10(){
  await bg('archivo','noche');music('misterio');
  await N('Cuarta noche. El Archivo de la Academia: estanterías hasta el techo, olor a polvo y a cera. En una vitrina, cristales del tamaño de un huevo, uno por cada puerta de examen.');
  await N('El cristal de la Mazmorra de Prueba está nublado. Alguien intentó borrarlo. Pero un cristal borrado todavía vibra, si sabes escucharlo.');
  toast('Toca cuando el anillo coincida para leer cada firma del cristal',3000);
  const r=await pulseGame({tip:'Toca justo cuando el anillo coincida para leer cada firma',rounds:5,speed:1400,step:110,label:n=>['Primera firma','Segunda firma','Tercera firma','Cuarta firma','La hora'][n]});
  S.f.a7cristal=1;
  await bg('archivo','noche');
  await N(r>=4?'El cristal se aclara del todo. Cuatro firmas, nítidas como si las acabaran de escribir.':'El cristal se aclara a medias. Alcanza.');
  await black(['Cam Drake. Isa Vael. Ivo Vael.','Y una cuarta firma, a la misma hora.','Donde debería ir el nombre, hay un sol negro.']);
  await N('Después, Cam baja a la enfermería, donde guardan las cosas del caso. Raspa la ceniza de las marcas del uniforme de Isa en un frasco. En otro frasco, raspa la piedra donde él mismo tiró un Rayo Solar en el duelo con Odile.');
  await N('Un frasco tiene polvo de oro, tibio. El otro, ceniza gris y fría, que se mueve sola dentro del vidrio, como si buscara salir.');
  S.f.a7quema=1;gainExp(100,'Las pruebas del cristal y la ceniza');
  await say('cam','No es mío. Lo sé. Ahora lo puedo probar.');
  hideText();save();
}

// ---------- 11. La visita
async function a7c11(){
  await bg(a7bg('celda','torre'),'');music('hogar');
  await N('Quinto día. El inquisidor permite una sola visita de familia. Una hora.');
  await say('mama','Te traje pan. Lo revisaron tres guardias. Uno se comió una punta. Le dije que era para mi hijo. Se la devolvió.');
  await say('yvel','¡Hermano! ¡Te hice un dibujo! ¡Eres tú! ¡Ese es el sol! ¡Y esa es la cárcel! ¡Y ese es el sol rompiendo la cárcel!');
  await N('Yvel le da una hoja doblada en cuatro. Un chico con una lanza amarilla, más grande que la torre. Encima dice, con letras torcidas: «MI ERMANO EL SOL».');
  await say('mama','Tu padre también estuvo solo antes de... Antes. No dejes que te pase lo mismo, Cam. Pide ayuda.');
  await say('cam','No me dejan, mamá. Nadie me puede ayudar. Es la regla.');
  await say('mama','Entonces ayúdate tú. Como él no supo.');
  const i=await choose(['Abrazarlas a las dos','«Mamá. Te prometo que vuelvo a la cena.»','Pegar el dibujo de Yvel en la pared']);
  if(i===0)await N('Mamá huele a pan. Yvel se le cuelga del cuello y no se suelta hasta que el guardia carraspea tres veces.');
  if(i===1){S.f.a7promesa=1;await say('mama','La cena es a las siete. No llegues tarde. Es pastel de carne.')}
  if(i===2){S.f.a7dibujo=1;await N('Cam pega el dibujo con un poco de cera de la vela, justo al lado de la ventana.');if(ASSETS.includes('celda_dibujo'))await bg('celda_dibujo','');await N('Desde ahí, el sol de Yvel mira a la luna.')}
  await N('Cuando se van, el cuarto queda más vacío que antes de que llegaran.');
  await N('Esa noche, Cam no lee ninguna nota. No llegó ninguna. El inquisidor puso un guardia en cada escalón.');
  await N('En el rincón, la lanza vuelve a parpadear. Más fuerte. El círculo negro con el borde de fuego dura dos segundos enteros.');
  heal();hideText();save();
}

// ---------- 12. La mazmorra de noche: Nyx
async function a7c12(){
  await bg('mazmorra','noche');music('sigilo');
  await N('Sexta noche. Cam baja solo a la Mazmorra de Prueba, por el tobogán de servicio que conoce demasiado bien. Si la puerta se cerró desde adentro, desde adentro se abre.');
  await N('La sala de los cristales. La pared lisa. Cam pone la palma encima y llama al sol. La piedra se calienta. Y con el calor aparece el dibujo de una puerta, con un sol negro en el centro.');
  await N('Se abre sola, sin ruido. Del otro lado, un pasillo largo lleno de humo rosado.');
  music('misterio');
  await say('nyx','Ay, qué lindo. Vino solito. Como un gatito a la lluvia.');
  await N('Una chica sentada en el aire, con capucha negra y el pelo violeta y rosa asomando por debajo. Una máscara blanca le tapa media cara. La otra media sonríe.');
  await say('nyx','Nyx. Encantada. No me vas a ver de verdad en toda la noche, así que no te encariñes.');
  await say('nyx','¿Sabes qué es lo más triste de estar solo, Drake? Que empiezas a ver a los que no están.');
  await N('El humo se arma en figuras. Caras conocidas. Voces conocidas. Todas le dan la espalda.');
  const ok=await ilusiones();S.f.a7ilus=ok;
  await say('nyx',ok>=3?'...Uh. Las conoces bien. Eso me molesta.':'¿Viste? Ya ni te acuerdas de cómo hablan. Así empieza.');
  await fightUntilWin({foe:'nyx7',mercy:1,music:'combate7',atkMul:ok>=3?.95:1.05,intro:'¡Nyx Sorrel se multiplica en el humo rosado!',rule:ok>=3?'Reconociste a las de verdad: las ilusiones de Nyx dudan.':'Las ilusiones te confundieron: Nyx pega un poco más fuerte.',endText:'Las tres Nyx se rompen como espejos. La de verdad ya no está.'},solo());
  await say('nyx','(una voz desde ninguna parte) Me voy, me voy. Te dejo con el otro. Él no juega.');
  gainExp(140,'Las ilusiones de Nyx');
  hideText();save();
}

// ---------- 13. Vesper Lark y el Black Sun
async function transformacionTotal(){
  hideText();music('total');
  await N('Cam está en el piso. La lanza a medio metro. No llega.');
  await say('vesper','Nadie va a venir, Drake. Tus princesas están en el palacio. Tu santa reza en una capilla con la puerta cerrada. Tu vampira está encerrada por el inquisidor. Estás solo. Igual que tu padre en el cadalso.');
  await N('Solo.');
  await N('Cam lo piensa de verdad, por primera vez en siete días. Sin pelearse con la palabra.');
  const i=await choose(['«Sí. Estoy solo.»','«Solo no es lo mismo que vacío.»','«Mi padre estaba solo. Y aun así cerró la Grieta.»']);
  S.f.frase7=i;
  await N('Y entiende lo que la lanza le estuvo mostrando todas las noches.');
  await black(['Un eclipse no es la luz apagada.','Es la luna y el sol solos, uno delante del otro, en medio del cielo.','Y solo en ese momento, cuando la luna tapa todo, aparece la corona: el fuego que el sol siempre tuvo y nadie veía.']);
  flash();sfx('eclipse');
  const mem=escenaFondo(a7bg('total1','mazmorra'),{parts:'ember',nParts:100,crack:1,seq:A7SEQ([[3,'total2'],[6,'eclipse_total']]),
    look:[[640,380,1.12],[640,360,1.2],[640,330,1.04],[640,330,1.14],[640,300,1.24],[640,330,1.04],[640,360,1.0],[640,330,1.12],[640,360,1.04]],rays:{p:[640,250],from:3},flash:[3,6],shake:[1,3],
    glow:[{p:[640,260],r:230,col:'255,190,90',a:.5,from:3},{p:[640,260],r:120,col:'20,10,40',a:.45,from:6}],tint:ph=>ph<1?'rgba(40,20,70,.3)':'rgba(255,180,90,.06)'});
  await black(['El rayo negro que Cam tuvo de chico vuelve. No viene de afuera. Nunca se fue.','Se pone delante de su sol, como la luna.','Y el sol, en vez de apagarse, se enciende por los bordes.']);
  await black(['Black Sun.'],'big');
  await black(['El pelo de Cam se vuelve blanco desde la raíz, más brillante que en el Coliseo. Las cejas también.','Abre los ojos. Son del color del sol, con un anillo negro alrededor, como un eclipse.']);
  S.f.solarOn=1;
  await black(['La Lanza de Apolo cambia otra vez. El asta se vuelve negra como la noche, con vetas de oro vivo.','A la espalda de Cam se abre una corona: un círculo negro con llamas doradas alrededor.','Ya no es la luz que le dieron. Es la que encontró solo.']);
  await mem.stop();
  S.f.eclTotal=1;
  const st=stats();S.hp=st.hp;S.mp=st.mp;
  await splash('cam',FORMA_TOTAL+' · La corona del eclipse');
  await N(`Cam despertó el ${FORMA_TOTAL}. Su rayo negro y su sol ahora son uno solo.`);
  for(const o of newMoves()){sfx('lvl');await N(learnText(o))}
  await N(`${FORMA_TOTAL} reemplaza a Mediodía: pega más fuerte, rompe corazas y cuesta poca vida. Cam también es más fuerte y aguanta más.`);
}
async function a7c13(){
  await bg('mazmorra','noche');music('tension');
  await N('Al final del pasillo de humo, una sala redonda con un altar de piedra negra. Encima, un libro abierto y una vela gris. Alrededor, ceniza. Mucha.');
  await N('Delante del altar, la figura de la capucha y la máscara blanca. La misma de la sala de los cristales.');
  await say('encap','La puerta solo se abre con fuego de sol. Sabía que eras tú el que la iba a abrir. Gracias por la llave, Drake.');
  await say('cam','¿Por qué Isa?');
  await say('encap','Porque vio la puerta. Y la iba a dibujar. Y tú ibas a firmarle el mapa.');
  await N('La figura se baja la capucha. Un chico de pelo negro y mechas violetas, un poco mayor que Cam. Se quita la máscara. Tiene una cara amable. Eso es lo peor.');
  await say('vesper','Vesper Lark. Nadie se acuerda de mí. Estaba en la Clase de Honor cuando tú todavía dormías en las Goteras.');
  await say('vesper','El rayo negro que tuviste de chico era ceniza de tu padre tapando el sol. El mío es mío. Me lo gané.');
  await fightUntilWin({foe:'vesper1',mercy:1,music:'jefe7',endAt:.55,hpMul:.6,atkMul:.8,noWard:true,noExp:true,noEc:true,
    rule:'La sala del altar está llena de ceniza: tapa el sol. Tus ataques de luz pegan la mitad y no puedes usar Mediodía.',intro:'¡Vesper Lark levanta la mano y el aire se pone negro!',
    dmgMod:(m,dd)=>m.sol?Math.round(dd*.5):dd,endText:'Vesper se sacude la ceniza del hombro. Sonríe.'},solo());
  await say('vesper','Bien. Ahora en serio.');
  shake();flash();sfx('big');
  await N('Vesper cierra el puño. La ceniza de la sala se levanta toda a la vez y cae sobre Cam como una ola. La luz de la lanza se apaga. Cam sale volando contra la pared.');
  const st=stats();S.hp=Math.max(1,Math.round(st.hp*.12));
  await transformacionTotal();
  await bg('mazmorra','noche');music('jefe7');
  await say('vesper','...Eso. Eso no estaba en el libro.');
  await fightUntilWin({foe:'vesper2',mercy:1,music:'jefe7',atkMul:.95,hpMul:.9,
    rule:`Vesper Lark a todo poder. Cam pelea solo. ${FORMA_TOTAL} rompe su coraza y su concentración.`,intro:'¡Vesper Lark llama a la Noche Sin Sol!',
    endText:'La corona de Cam brilla una vez más. La noche de Vesper se parte por la mitad.'},solo());
  flash();sfx('big');
  await N('Vesper cae de espaldas contra el altar. La máscara blanca se le parte en dos al golpear el piso.');
  await say('vesper','(riéndose, con sangre en el labio) No importa. El examen ya empezó. Y tú no tienes equipo.');
  await N('Vesper rompe la vela gris. El humo lo envuelve. Cuando se va, ya no está. Quedan la máscara rota y el libro del altar.');
  await N('Cam los levanta. Le tiemblan las manos. No de miedo.');
  gainExp(260,'Vesper Lark');
  hideText();save();
}

// ---------- 14. Thane Holloway
async function a7c14(){
  await bg('patio','');music('tension');
  await N('Amanecer del séptimo día. Cam sale de la mazmorra por la puerta verde, con la máscara rota y el libro del altar envueltos en la chaqueta. El patio está vacío y lleno de niebla.');
  await N('Algo grande espera en el medio. Un muchacho enorme, con capucha negra y una máscara blanca que le queda chica. Apoya en el hombro un martillo de forja todavía caliente.');
  await say('thane','Thane. Holloway. Me mandaron por el libro. Y por la máscara. Y por ti, si te pones pesado.');
  await say('thane','Nada personal. Yo hago lo que me dicen. Es más fácil.');
  await say('cam','Para mí también era más fácil. Antes.');
  await fightUntilWin({foe:'thane7',mercy:1,music:'jefe7',atkMul:.88,hpMul:.85,
    rule:`Si Thane quema el libro, no hay prueba. Cam pelea solo, cansado de la noche.`,intro:'¡Thane Holloway levanta el martillo de forja!',
    endText:'El martillo de Thane se clava en el piso del patio y no sale.'},'El martillo le pasa a un dedo de la cabeza. Cam se levanta. Nadie lo ayuda. Ya no lo espera.');
  await say('thane','(soltando el martillo) Qué fastidio. Le dije al Maestro que mandara a otro.');
  await N('Thane se va caminando, sin correr, por encima del muro, como si el muro fuera un escalón. Ni siquiera se lleva el martillo.');
  gainExp(240,'Thane Holloway');
  await N('Las campanas de la Academia dan las nueve. A mediodía, el Tribunal.');
  heal();hideText();save();
}

// ---------- 15. El Tribunal final
async function a7c15(){
  delete S.f.solarOn;
  await bg(a7bg('tribunal','consejo'),'gold');music('juicio');
  await N('Mediodía. El Tribunal Académico, con los vitrales de colores encendidos por el sol. Esta vez la sala está llena: alumnos, profesores, familias. En la primera fila, mamá y Yvel.');
  await N('Cam entra solo. Lleva la chaqueta del uniforme rota, la lanza nueva a la espalda, negra con vetas de oro, y una carpeta de cuero bajo el brazo. El pelo ya es negro otra vez, pero en la punta de un mechón le quedó una raya blanca.');
  await say('voss','Séptimo día, señor Drake. Esta tarde salimos a la capital. Hable si tiene algo que decir.');
  await say('cam',S.f.a7articulo?'Artículo doce del Reglamento. El acusado puede presentar sus propias pruebas. Tengo seis.':'Tengo pruebas. Las junté solo.');
  const ok=await juicio7();S.f.a7juicio=ok;
  await N(ok>=5?'Nadie habla en la Sala del Tribunal. Ni un papel se mueve.':ok>=3?'El Tribunal murmura. A favor.':'El Tribunal duda. Pero escucha.');
  await say('voss','...');
  await N('El inquisidor Voss toma la máscara rota con dos dedos. La pone otra vez bajo el sol. El sol negro sigue ahí.');
  await say('voss','Hace diez años firmé como testigo en la ejecución de un hombre llamado Aldric Drake. Firmé porque todos firmaban.');
  await say('voss','No voy a firmar dos veces la misma mentira.');
  await say('voss','Este Tribunal declara a Cam Drake inocente de la muerte de Isa Vael. Y deja constancia, con mi nombre y el de la Corona: la Orden Darkness existe. Está activa. Y está dentro de esta Academia.');
  await N('Un ruido enorme. Aplausos, gritos. Yvel se sube a la silla.');
  await say('yvel','¡¡ESE ES MI HERMANO!!');
  await N('Las puertas del fondo se abren de golpe. Una tormenta de uniformes azules corre por el pasillo central sin pedir permiso.');
  hideText();save();
}

// ---------- 16. Faroles para Isa
async function a7c16(){
  await bg(a7bg('memorial','jardines_baile'),'gold');music('alba');
  await N('Esa noche, en el jardín de la Academia, cientos de faroles de papel de colores. Uno por cada alumno. En el centro, un mapa enorme pintado en el piso con tiza de siete colores: la Mazmorra de Prueba, como la dibujó Isa.');
  await N('Ivo pone el último farol en la sala de los cristales del mapa.');
  if(S.f.a7firma)await say('ivo','Le prometiste firmarle el mapa. Los tres.');
  else await say('ivo','Ella quería que el campeón le firmara un mapa. Es una tontería. Era muy tonta. Era la persona más inteligente que conocí.');
  await N('Cam se arrodilla y firma con tiza en una esquina del mapa. Después Ivo firma al lado. Y en el medio deja un hueco, para el nombre que falta.');
  await say('ivo','Isa Vael. Cartógrafa del reino. Primera con mapa firmado por el campeón.');
  await N('Las chicas están todas. Ninguna se separó de Cam desde el Tribunal. Stephanie llegó del palacio a caballo, sin permiso, con el vestido de corte embarrado hasta las rodillas.');
  await say('stephanie','Le grité a papá dos horas más. Me dio permiso para que me callara.');
  await say('natalie','Usaste el artículo doce. Te dije que lo usaras.');
  await say('melanie','Peleaste tres combates solo. Codo arriba. Te vi el codo en el patio. Estaba arriba.');
  await say('vanessa','No hizo falta morder al inquisidor. Qué desperdicio de agenda.');
  await say('alice','Siete días. Recé siete veces. Ya no necesitas que rece por ti. Pero voy a seguir.');
  await say('mary','Te dejé un copo de hielo cada noche en la ventana. ¿Los viste?');
  await say('felix','Y yo gasté todo mi pastel en sobornos. Me debes pastel, Drake. Muchísimo pastel.');
  await say('odile','Te dije que resistieras. Resististe. Me debes una revancha, campeón.');
  await N('Cam los mira a todos. Siete días sin nadie. Y ahora, todos.');
  await N('¿Con quién se queda Cam cuando el jardín se vacía?');
  const ks=['mary','vanessa','alice','melanie','stephanie','natalie'];
  const j=await choose(ks.map(k=>CH[k].n));const k=ks[j];S.f.a7noche=k;
  const L={mary:'Mary hace un farol de hielo que brilla azul y lo suelta. Sube derecho, sin viento. «Para que Isa tenga uno que no se apague.»',
    vanessa:'Vanessa se sienta a su lado en el pasto, hombro con hombro, sin decir nada por una hora entera. Es lo más amable que alguien le hizo nunca.',
    alice:'Alice le venda las manos, que todavía tienen ceniza de la mazmorra. «Esto sí lo puedo curar. Lo demás, despacito.»',
    melanie:'Melanie le enseña a soltar un farol sin que se le queme la mano. Se le queman los dos. Se ríen como tontos.',
    stephanie:'Stephanie le apoya la cabeza en el hombro y se queda dormida en dos minutos, después de dos días gritándole a un rey.',
    natalie:'Natalie le lee en voz baja el artículo del Reglamento que habla de los alumnos que mueren en un examen. Después le dice que lo va a cambiar. Que a partir de ahora va a tener el nombre de Isa.'};
  await N(L[k]);aff(k,6);
  await N('El último farol sube. Encima del jardín, el cielo de otoño está limpio. Sin Grieta. Por ahora.');
  hideText();save();
}

// ---------- 17. La Orden
async function a7c17(){
  await bg(a7bg('orden_reunida','catedral'),'noche');music('orden');
  await N('Lejos. Un salón de piedra negra debajo de un lugar que nadie conoce. Un círculo de velas grises.');
  const mem=escenaFondo(a7bg('orden_reunida','catedral'),{parts:'ash',nParts:70,look:[[640,330,1.05],[640,360,1.25],[400,360,1.4],[880,360,1.4],[640,300,1.45],[640,360,1.1]],glow:[{p:[640,220],r:200,col:'160,110,255',a:.35,from:1}],flash:[4],
    tint:ph=>ph<1?'rgba(20,10,40,.25)':'rgba(120,80,200,.06)'});
  await black(['En el fondo del salón, un trono de piedra. Sentado, un hombre de túnica blanca y negra, con una máscara de porcelana blanca rajada de oro. Nadie le ve la cara. Lo llaman el Maestro.','Detrás de él, en las sombras, el arzobispo Caius. Y el profesor Lucan Grey, poniéndose los guantes blancos.']);
  await black(['Adelante del trono, cuatro figuras con capas negras y un sol negro bordado en el pecho.','Vesper Lark, con un vendaje en la frente.','Thane Holloway, sin martillo.','Nyx Sorrel, sentada en el aire.','Y una cuarta. Más delgada. Callada. Con una trenza larga escondida bajo la capucha.']);
  await mem.stop();
  await bg(a7bg('orden_reunida','catedral'),'noche');
  await say('vesper','Lo siento, Maestro. Despertó algo. Un eclipse con corona. No estaba en el libro.');
  await say('erebo','Ningún libro dice todo, Vesper. Por eso escribimos los nuestros.');
  await say('erebo','El chico ya no necesita a nadie. Bien. Así no tiene a quién proteger. Así no tiene por quién caer.');
  await say('grey','Aprobó el examen, Maestro. Con nota.');
  await say('erebo','Entonces empieza la clase.');
  await say('nyx','¿Y quién se la da? Thane perdió el martillo. Vesper perdió la cara. Yo perdí la paciencia.');
  await say('erebo','La única de ustedes que ya le tocó la mano.');
  await N('La cuarta figura da un paso adelante. Se baja la capucha. Una trenza larga, azul hielo, le cae por la espalda hasta la cintura. Se quita la máscara.');
  flash();sfx('big');
  await splash('odileO','La cuarta');
  await say('odileO','Me debe una revancha.');
  await say('odileO','Y yo siempre cobro de frente.');
  await black(['FIN DEL ACTO 7','Continuará · Acto 8'],'big',1);
  const a=S.aff;
  await black([`Nivel de Cam: ${S.lv}`,`Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}   ·   Melanie ♥ ${a.melanie}   ·   Mary ♥ ${a.mary}`,`Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}   ·   Odile ♥ ${a.odile||0}   ·   Felix ★ ${a.felix||0}`,
    `Cam despertó el ${FORMA_TOTAL}.`,'El Tribunal Académico declaró que la Orden Darkness existe.','Isa Vael tiene su nombre en el mapa de la Mazmorra de Prueba.',
    S.f.a7noche?`La noche de los faroles, Cam se quedó con ${CH[S.f.a7noche].n}.`:''].filter(Boolean),'',1);
  hideText();save();
}

const ACT7=[a7c0,a7c1,a7c2,a7c3,a7c4,a7c5,a7c6,a7c7,a7c8,a7c9,a7c10,a7c11,a7c12,a7c13,a7c14,a7c15,a7c16,a7c17];

// =====================================================================
// ================= ACTO 8 · La prometida de plata ====================
// =====================================================================
const A8TITULO='La prometida de plata'; // título provisional (Camilo puede cambiarlo)
const REINO_V='Astravel'; // provisional: el reino lejano de Valentine
function a8(){return !!(S.f&&S.f.a8)}
Object.assign(CH,{
  valentine:{n:'Valentine Carman',c:'#a8f0d0',img:'valentine'},
  orsin:{n:'Lord Orsin Carman',c:'#cfe0f0',img:'orsin'},
  nino:{n:'Niño del orfanato',c:'#ffe0a0'},
  boticario:{n:'Señor Baltimore',c:'#ff9aa4'}
});
// retratos del Acto 8: los del uniforme original (Acto 7) y Valentine con su ilustración propia
const A8P=new Set(/*A8P*/["valentine", "orsin"]);
if(!A8P.has('valentine'))CH.valentine.img='odile';
if(!A8P.has('orsin'))CH.orsin.img='rey';
ASSETS.push(.../*A8ASSETS*/["propuesta", "pelea_chicas", "recuerdo_promesa", "final_todas", "botica", "kiss_valentine", "valentine_full", "orsin_full"]);
function a8bg(name,fb){return ASSETS.includes(name)?name:fb}

Object.assign(LOOK,{
  valentine:{skin:'#f8e4d8',hair:'#e8eef6',hair2:'#ffffff',style:'pony',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',chest:'#eef0f6',badge:'#5fe0a8',dress:'#1c2550',dress2:'#141b3d',trim:'#5fe0a8',boot:'#121018',wpn:'orb',orb:'#c8fff0',eye:'#2fbf7a'},
  orsin:{skin:'#e8d0c0',hair:'#c8d4e0',style:'short',top:'#2a3a5a',top2:'#1a2440',chest:'#d8e4f0',sleeve:'#2a3a5a',legs:'#1a2440',belt:'#c8d4e0',cape:'#0e1830',boot:'#0e1018',wpn:'lance',eye:'#5a8ab0'},
  caballero:{skin:'#e0c8b8',hair:'#8aa4c0',style:'short',top:'#9ab4d0',top2:'#6a84a0',chest:'#dfeaf6',sleeve:'#9ab4d0',legs:'#4a6480',belt:'#dfeaf6',cape:'#2a4060',boot:'#1a2438',wpn:'sword',eye:'#3a5a80'}
});
Object.assign(FOES,{
  valentine8:{n:'Valentine Carman',hp:420,atk:40,def:16,exp:300,spr:'valentine',sc:2.6,human:1,fem:1,tier:'duel',bigN:'Ventisca de Plata',moves:[
    {n:'Abanico cortante',pow:1.1,acc:95,w:5},{n:'Danza de plata',pow:.5,acc:92,hits:3,w:2},{n:'Viento del norte',fx:{st:'accDown',ch:70},w:2},{n:'Guiño',fx:{st:'atkDown',ch:60},w:1},{n:'Beso de escarcha',pow:1.7,acc:78,fx:{st:'stun',ch:25},w:2}]},
  melanie8:{n:'Melanie Ashcroft',hp:420,atk:40,def:18,exp:260,spr:'melanie',sc:2.6,human:1,fem:1,tier:'duel',bigN:'Halcón Ashcroft',moves:[
    {n:'Tajo alto',pow:1.1,acc:94,w:5},{n:'Finta',fx:{st:'defDown',ch:70},w:2},{n:'Tres cortes',pow:.55,acc:92,hits:3,w:2},{n:'Estocada de cita',pow:1.7,acc:78,w:2}]},
  ladron8:{n:'Ratero de los tejados',hp:120,atk:30,def:10,exp:50,spr:'maton',sc:2.6,human:1,tier:'common',moves:[
    {n:'Navaja',pow:1.1,acc:92,w:5},{n:'Teja voladora',pow:1.3,acc:84,w:2},{n:'Arena en los ojos',fx:{st:'accDown',ch:70},w:2}]},
  caballero8:{n:'Caballero de Escarcha',hp:220,atk:40,def:18,exp:120,spr:'caballero',sc:2.6,human:1,tier:'elite',moves:[
    {n:'Espada helada',pow:1.1,acc:93,w:5},{n:'Escudo de hielo',buff:'atk',w:1},{n:'Golpe de escudo',pow:1,acc:90,fx:{st:'stun',ch:25},w:2},{n:'Escarcha',fx:{st:'defDown',ch:60},w:2}]},
  orsin8:{n:'Lord Orsin Carman',hp:1600,atk:44,def:19,exp:1000,spr:'orsin',sc:2.8,human:1,tier:'boss',bigN:'Invierno del Regente',moves:[
    {n:'Lanza de escarcha',pow:1.15,acc:93,w:5},{n:'Ventisca',pow:.5,acc:90,hits:3,fx:{st:'bleed',ch:20},w:2},{n:'Orden del regente',fx:{st:'atkDown',ch:70},w:2},{n:'Corona de hielo',pow:.9,acc:90,drainPm:8,w:2},{n:'Sentencia blanca',pow:1.8,acc:76,w:2}]}
});
Object.assign(TIER,{valentine8:'duel',melanie8:'duel',ladron8:'common',caballero8:'elite',orsin8:'boss'});
ALLY.valentine={atk:'Abanicos de plata',heal:'Brisa del norte',guard:'Muro de nieve',col:'#a8f0d0'};

// ---------- besos: Valentine, y la elección final (usa la ilustración de cada una)
KISS.valentine={t:'Valentine · La propuesta',bg:'salon',cls:'gold',flag:'rtValentine',lines:{beso:[
  ['*','Valentine no espera respuesta. Le toma la cara con las dos manos y lo besa. En los labios. Delante de doscientos alumnos, la directora y un examinador que deja caer la pluma.'],
  ['*','Huele a nieve y a menta. Dura tres segundos. Dura un año.'],
  ['valentine','Listo. Eso era un «sí». En mi reino, cuando el novio no contesta, cuenta como «sí».'],
  ['cam','...¿Qué?']]}};
KISS_ORDER.push('valentine');
const FIN8={
  mary:[['*','Mary no dice nada. Le toma la mano y la aprieta tan fuerte que la escarcha le sube por los dedos a los dos. Después lo besa, despacio, como quien guarda algo para siempre.'],['mary','Solo yo. Lo voy a anotar. Con dibujitos.']],
  vanessa:[['*','Vanessa se ríe, una risa corta y rarísima en ella. Después lo agarra del cuello de la chaqueta y lo besa como si se lo estuviera cobrando.'],['vanessa','Te elegí yo primero, Drake. Hace dos años. Llegaste tarde a tu propia decisión.']],
  alice:[['*','A Alice se le llenan los ojos de lágrimas antes de que él termine la frase. Lo besa entre lágrimas, riéndose, con todas las velas del jardín encendiéndose solas.'],['alice','Esto sí lo puedo prometer delante de la Luz. Y delante de todas.']],
  melanie:[['*','Melanie se pone roja hasta las orejas. Clava la espada en el pasto, como en un duelo. Después lo besa, rápido, torpe, de frente.'],['melanie','Un Ashcroft no pierde. ...Y hoy gané.']],
  stephanie:[['*','Stephanie grita. Un grito de verdad, de princesa. Se le tira encima, lo tumba en el pasto y lo besa muchas veces seguidas.'],['stephanie','¡Esto va al cuaderno! ¡En la tapa! ¡Con corona!']],
  natalie:[['*','Natalie cierra el libro de leyes. Lo mira un rato largo. Después lo besa, sin prisa, como quien firma un decreto.'],['natalie','Una sola. Qué poco liberal de tu parte, Drake. Me encanta.']],
  valentine:[['*','Valentine abre mucho los ojos. Por primera vez desde que llegó, no sabe qué decir. Así que hace lo único que sabe hacer: lo besa. Otra vez. Más despacio.'],['valentine','Esta vez contestaste tú. Cuenta doble.']],
  todas:[['*','Cam abre los brazos. Siete chicas se le tiran encima al mismo tiempo. Caen todos al pasto en un montón de vestidos, risas, un estoque y un libro de leyes.'],['stephanie','¡Primero yo! ¡Soy la princesa!'],['natalie','Hermana. Somos dos princesas.'],['valentine','Yo pedí primero.'],['vanessa','Yo mordí primero.'],['*','Cam no gana ninguna discusión. Las pierde todas a la vez. Es la mejor noche de su vida.']]
};
KISS.a8fin={t:'Segundo año · La elección',bg:'jardines_baile',cls:'night',flag:'a8eleccion',img:r=>r==='todas'?(ASSETS.includes('final_todas')?'final_todas':'kiss_stephanie'):r==='valentine'?(ASSETS.includes('kiss_valentine')?'kiss_valentine':'kiss_stephanie'):'kiss_'+r,lines:FIN8};
KISS_ORDER.push('a8fin');
if(!ASSETS.includes('kiss_valentine'))delete KISS.valentine;

function a8defaults(){
  S.f.act=8;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=0;S.f.nat=1;S.f.felixIn=true;S.f.a7=1;S.f.a8=1;
  if(S.f.lanza!=='apolo'||!S.f.apoloForm||!S.f.eclTotalVisto){if(S.lv<=1){S.lv=35;S.exp=0}S.f.lanza='apolo';S.f.apoloForm=1;S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,26);S.aff.natalie=Math.max(S.aff.natalie||0,24);S.aff.felix=Math.max(S.aff.felix||0,20)}
  S.f.yvelCurada=1;S.f.casaNueva=1;S.f.eclTotalVisto=1;S.aff.valentine=S.aff.valentine||0;
  for(const k in S.f)if(/^(playa|eclTotal|solarOn|a8\w+|tj_.*|tjN|tjV)$/.test(k)&&k!=='a8')delete S.f[k];
  S.pot=Math.max(S.pot,3);heal();save();
}
// La forma Black Sun ya es de Cam desde el Acto 7: en el Acto 8 se puede usar desde el principio
{const _cm=camMoves;camMoves=function(){if(a8()&&S.f.eclTotalVisto)return['estocada4','ojoEclipse','rayoCorona','carroNoche'];return _cm()}}
{const _st=stats;stats=function(L){const s=_st(L);if(S&&a8()&&S.f.eclTotalVisto&&!S.f.eclTotal){s.hp+=14;s.mp+=6;s.atk+=3;s.mag+=3;s.def+=1}return s}}

// ---------- la fuga del palacio con Stephanie (sigilo): la armería al revés, de noche
const SNEAK8=(()=>{const H=SNEAK4.map.length;return{id:'palacio8',hud:'Jardines del Palacio',
  map:SNEAK4.map.slice().reverse(),
  guards:SNEAK4.guards.map(g=>({path:g.path.map(([x,y])=>[x,H-1-y]),v:g.v})),goalHud:'Llega al establo del palacio',firstTxt:'Primero el establo, al centro.'}})();

// ---------- los tejados de la ciudad (plataformas): perseguir al ratero del anillo
const TJ_MAP={map:[
'#......................................................................................................#',
'#......................................................................................................#',
'#......................................................................................................#',
'#......................................................................................................#',
'#..............................................................................................E.......#',
'#...........................................V...................s.....................3...A....E.......#',
'#..........................................===.....................................#################...#',
'#..........................w.....===...............2..............................######################',
'#.....................#########.................##########......................########################',
'#..P....1...w.........#########.................##########..^^^.......M.......w.########################',
'################....###################....#######################.........#############################',
'################....###################....#######################.........#############################']};
const PLAT_TEJADO={id:'ptejado',pre:'tj_',theme:'tower',bg:'tejados',cls:'night',hud:'Pistas',vflag:'tjV',set:n=>{S.f.tjN=n},foes:{w:'ladron8',s:'ladron8',A:'ladron8'},mr:40,map:TJ_MAP.map};

// ---------- hornear con Alice: recordar el orden de la receta
async function receta(){
  const ING=['Harina','Miel','Leche','Huevo','Canela','Mantequilla'];let ok=0;
  for(const n of [3,4,5]){
    const seq=[];while(seq.length<n){const k=ING[Math.floor(Math.random()*ING.length)];if(seq[seq.length-1]!==k)seq.push(k)}
    await say('alice',`Receta de ${n} pasos. Escucha bien: ${seq.join(', ')}.`);
    await N('Los niños gritan los ingredientes en desorden. Cam tiene que acordarse solo.');
    let good=true;
    for(let i=0;i<n;i++){const opts=[...new Set([seq[i],...ING.filter(x=>x!==seq[i]).sort(()=>Math.random()-.5).slice(0,2)])].sort(()=>Math.random()-.5);
      const j=await choose(opts.map(x=>`Paso ${i+1}: ${x}`));
      if(opts[j]!==seq[i]){good=false;sfx('bad');break}sfx('tap')}
    if(good){ok++;sfx('ok');await N(['La masa sale perfecta. Un niño la aplaude.','El horno huele a canela. Tres niños se pelean por la primera tanda.','Alice le pone un poco de harina en la nariz. «Maestro panadero.»'][ok-1])}
    else await N(['La masa queda como una piedra. Un niño la usa de pelota.','Algo explota en el horno. Sin daños. Muchas risas.','Sale un pan con forma de nada. Alice dice que tiene forma de sol. Miente con mucho cariño.'][n-3])}
  return ok}

// ---------- debate con Natalie: la réplica correcta
async function debate(){
  const R=[
    {t:'«Los alumnos pobres no deberían votar en el Consejo: no pagan matrícula completa.»',o:['«Pagan con trabajo. Mi hermana cosía los uniformes que ustedes usan.»','«Tiene razón, mejor que no voten.»','«Yo tampoco pago. ¿Me echan?»'],good:'Natalie anota algo con una sonrisa torcida. Tres alumnos de las Goteras aplauden desde el fondo.'},
    {t:'«Un semihumano en el Consejo es un peligro. Muerden.»',o:['«Vanessa me salvó la vida cuatro veces. Ninguna mordiendo.»','«Algunos muerden, es verdad.»','«Yo muerdo más fuerte.»'],good:'Desde la puerta, Vanessa levanta una ceja y finge que no oyó. Oyó.'},
    {t:'«Las princesas no deberían meterse en política estudiantil.»',o:['«Una princesa que escucha a los alumnos es mejor que un rey que no escucha a nadie.»','«Tienen razón, que se vayan al palacio.»','«Natalie da miedo, eso sí.»'],good:'Natalie no dice nada. Pero le pisa el pie a Cam por debajo de la mesa, despacito. Es un gracias.'},
    {t:'«¿Y qué sabe un alumno de segundo año de cambiar un reino?»',o:['«Que se empieza por un reglamento. El artículo doce ya salvó a uno.»','«Nada. Por eso pregunto.»','«Sé pelear. ¿Sirve?»'],good:'El presidente del Consejo se queda sin respuesta. Natalie cierra el libro de leyes con un golpe seco. Ganaron.'}];
  let ok=0;
  for(const r of R){await N('Un consejero de cuarto año se pone de pie: '+r.t);
    const ord=[0,1,2].sort(()=>Math.random()-.5);
    const i=await choose(ord.map(j=>r.o[j]));
    if(ord[i]===0){ok++;sfx('ok');await N(r.good)}else{sfx('bad');await N('Risas en la sala. Natalie se tapa la cara con el libro. Por dentro, se está riendo también.')}}
  return ok}

// =====================================================================
// ============================ ACTO 8 · historia =======================
// =====================================================================
const A8CHICAS=['mary','vanessa','alice','melanie','stephanie','natalie','valentine'];
function a8team(n=3){const t=['valentine'];const r=A8CHICAS.filter(k=>k!=='valentine').sort((a,b)=>(S.aff[b]||0)-(S.aff[a]||0));for(const k of r)if(t.length<n)t.push(k);return t}
function a8hechas(){return (S.f.a8hechas||'').split(',').filter(Boolean)}

// ---------- 0. Primavera en casa
async function a8c0(){
  a8defaults();music('hogar');
  await black(['ACTO 8',A8TITULO],'big',1);
  await black(['Primavera.','El invierno se llevó los exámenes, el tribunal y el nombre de Isa Vael grabado en la piedra del memorial.','Ahora florecen los cerezos de Solmira. Empieza el segundo año.'],'',1);
  await bg(a8bg('casa_familia','casa_nueva'),'gold');
  await N('La Casa de los Faroles, temprano. Yvel corre por la escalera con un pan en la boca. Ya no tose. Hace tres meses que no tose. Mamá todavía se queda mirándola cuando corre, como si fuera un milagro que se repite cada mañana.');
  await say('yvel','¡Hermano! ¡Segundo año! ¿Te van a dar un cuarto más grande? ¿Te van a dar una espada? ¿Te van a dar novia?');
  await say('cam','Me van a dar más tareas, Yvel.');
  await say('yvel','Qué aburrido. Yo quería novia.');
  await say('mama','Cam, antes de que te vayas. Estaba limpiando el desván y encontré esto entre las cosas de tu padre.');
  await N('Una caja de madera oscura, del tamaño de un libro grande. En la tapa, un sello de cera PLATEADA, no roja como los sellos de Solmira. Tiene grabado un copo de nieve.');
  await say('mama','No es de aquí. Aldric nunca me habló de ella. Y el sello no se rompe. Lo intenté con un cuchillo.');
  await say('yvel','Yo lo intenté con los dientes.');
  const i=await choose(['«Ábrela tú, mamá. Era tuyo también.»','Tocar el sello con la mano encendida','«Esta noche la miramos juntos.»']);
  if(i===1){sfx('zap');await N('Cam deja salir un poco de luz por los dedos. El sello se entibia, brilla... y no se abre. Solo se oye, muy bajito, algo parecido a una campanita de hielo.');S.f.a8sello=1}
  if(i===0)await say('mama','Era nuestro. Pero tengo la sensación de que esto lo guardó para ti.');
  if(i===2)await say('mama','Esta noche. Y llegas temprano, que la primera semana siempre te dan los peores horarios.');
  hideText();save();
}

// ---------- 1. La ceremonia de segundo año
async function a8c1(){
  await bg('salon','gold');music('academia');
  await N('El Gran Salón de la Academia de Solmira, lleno. Doscientos alumnos de uniforme azul marino. Los de primero tiemblan. Los de segundo se sientan como si fueran dueños del lugar.');
  await say('stephanie','Drake. Te guardé el asiento. No es porque me importe. Es que el pasillo da corriente.');
  await say('natalie','Hermana. Llegaste dos horas antes para guardarle el asiento.');
  await say('melanie','Silencio, que habla la directora.');
  await N('En la fila de la Clase de Honor hay un asiento vacío. El de Odile Fenwick. Encima, una tarjeta: «Ausente por asuntos de familia».');
  await say('mary','Odile no vino. Qué raro. Ella nunca falta.');
  await say('vanessa','Se habrá cansado de perder contra Drake.');
  await say('vale','Alumnos de segundo año. Bienvenidos de vuelta. Antes de empezar, la Academia recibe este año a una alumna de transferencia. Viene de muy lejos. Del Reino de '+REINO_V+', más allá del Paso Helado.');
  await N('La puerta del fondo se abre. Entra una chica caminando como si el salón fuera suyo desde hace años.');
  music('valentine');await splash('valentine','La prometida de plata');
  await N('Pelo plateado, larguísimo, recogido en una coleta alta con un lazo verde esmeralda. Ojos verdes, intensos. Un broche con forma de copo de nieve. En una mano, dos abanicos de acero plateado cerrados.');
  await say('vale','Valentine Carman. Bienvenida. Puede tomar asiento en...');
  await say('valentine','Gracias, directora. Antes de sentarme, tengo un asunto.');
  await N('Valentine no busca asiento. Recorre el salón con la mirada, fila por fila, hasta que encuentra lo que busca. Sonríe. Baja los tres escalones y camina directo hacia Cam.');
  music('romance');
  const mem=escenaFondo(a8bg('propuesta','salon'),{parts:'petal',nParts:70,look:[[640,360,1.05],[820,430,1.3],[900,280,1.65],[420,200,1.5],[640,360,1.1]],glow:[{p:[560,260],r:160,col:'200,255,230',a:.3,from:1}],flash:[2],tint:()=> 'rgba(255,230,240,.04)'});
  await black(['Se detiene delante de él. Lo mira de arriba abajo, como quien revisa una espada antes de comprarla.','Se arrodilla. Una rodilla en el piso del Gran Salón. Saca del bolsillo un anillo de plata con una piedra verde.','«Cam Drake. Hijo de Aldric Drake. Soy Valentine Carman, de '+REINO_V+'.»','«¿Te casas conmigo?»']);
  await mem.stop();
  await bg('salon','gold');
  await N('Silencio. Doscientos alumnos. Ni uno respira. A Stephanie se le cae el pañuelo. A Natalie se le cae la mandíbula. Melanie tiene la mano en la espada sin darse cuenta.');
  await say('cam','...Eh.');
  await say('cam','...Yo...');
  await N('Cam abre la boca. No sale nada. Lo intenta otra vez. Tampoco.');
  S.f.rtValentine='beso';aff('valentine',10);save();
  if(KISS.valentine)await kissScene('valentine','beso');
  else{await N('Valentine no espera respuesta. Le toma la cara con las dos manos y lo besa. Delante de todo el salón.');await say('valentine','Listo. Eso era un «sí». En mi reino, cuando el novio no contesta, cuenta como «sí».')}
  await bg('salon','gold');music('tension');
  await N('El Gran Salón explota. Gritos, aplausos, alguien se desmaya en la tercera fila. Un examinador recoge la pluma del piso con las manos temblando.');
  await say('vale','¡SILENCIO!');
  await say('vale','Señorita Carman. A mi despacho. Señor Drake. También. Y ustedes seis, quietas. Sí, ustedes. No me miren así.');
  hideText();save();
}

// ---------- 2. Pelea de chicas
async function a8c2(){
  await bg('despacho','');music('tension');
  await N('El despacho de la directora Vale. Cam y Valentine adentro. Afuera, pegadas a la puerta, seis chicas que juran que no están escuchando.');
  await say('vale','Explíquese, señorita Carman. Y rápido.');
  await say('valentine','Fácil. El día que nació Cam Drake, su padre y mi padre firmaron una Promesa de Plata. Su hijo y la primera hija de '+REINO_V+' se casarán. Esa hija soy yo. Vine a cobrar.');
  await say('cam','¿Mi padre hizo QUÉ?');
  await say('valentine','Tenías que haber leído tu correspondencia, prometido.');
  await N('La puerta se abre de golpe. Las seis entran al mismo tiempo, cayéndose unas encima de otras.');
  music('combate');
  const mem=escenaFondo(a8bg('pelea_chicas','patio'),{parts:'petal',nParts:60,look:[[1010,320,1.5],[1150,330,1.45],[650,320,1.4],[640,360,1.05]],shake:[0,3],flash:[3],tint:()=> 'rgba(255,200,220,.04)'});
  await black(['«¡Una promesa de hace dieciocho años no vale nada!», grita Stephanie, roja como un tomate. «¡Yo lo conozco desde hace dos!»','«En Solmira, el reino no pone límite a las esposas», dice Natalie, cruzada de brazos. «Así que, técnicamente, nadie se queda con él. Se quedan todas o ninguna.»','Valentine sonríe de oreja a oreja. «Perfecto. Entonces yo primero.»','Melanie desenvaina. Vanessa enseña los colmillos. Mary congela el tintero de la directora sin querer. Alice reza, pero muy rápido y muy enojada.']);
  await mem.stop();
  await bg('despacho','');
  await say('vale','¡BASTA! Siete alumnas peleándose por un muchacho en mi despacho. En veinte años de directora no había visto esto. Bueno. Una vez. Pero fue culpa de otro Drake.');
  await say('cam','¿De mi padre?');
  await say('vale','No pregunte. Las siete van a ordenar la biblioteca juntas hasta la noche. Y usted, señor Drake, decida algo antes de que me incendien la Academia.');
  const i=await choose(['«No voy a decidir nada por un papel que no firmé yo.»','«Dame tiempo. Primero quiero conocer a Valentine.»','«...¿Puedo ir yo a la biblioteca también? Ahí es más seguro.»']);
  if(i===0){S.f.a8papel=1;await say('valentine','Me gusta. Testarudo. Igual que tu padre, según el mío.')}
  if(i===1){aff('valentine',4);await say('valentine','Conóceme todo lo que quieras, prometido. No me voy a ninguna parte.')}
  if(i===2){await say('vale','Usted se va a su casa. Ahora.')}
  await bg('biblioteca','');music('aula');
  await N('Más tarde. En la biblioteca, siete chicas ordenan libros en un silencio tan tenso que se podría cortar con una espada.');
  await say('stephanie','(pasándole a Valentine un libro de tres kilos) Ten. De Historia. Pesa como tu promesa.');
  await say('valentine','(atrapándolo con una mano) Gracias, princesa. Pesa menos que tu corona.');
  await say('mary','Yo... creo que deberíamos hacer las paces. Las siete.');
  await say('vanessa','Mary. Ella lo besó delante de todo el colegio.');
  await say('mary','Ah. Cierto. ...Retiro lo de las paces.');
  hideText();save();
}

// ---------- 3. El duelo del prometido · la Semana de las Citas
async function a8c3(){
  await bg('arena','gold');music('valentine');
  await N('Al día siguiente, en la arena de práctica. Media Academia en las gradas. Valentine abre sus dos abanicos de acero, que suenan como campanas.');
  await say('valentine','En '+REINO_V+', una prometida prueba la lanza de su prometido antes de la boda. Si gano, me llevas a cenar. Si ganas, te llevo yo.');
  await say('cam','Eso no tiene sentido. En los dos casos hay cena.');
  await say('valentine','Exacto. Por eso es un buen trato.');
  heal();save();
  await fightUntilWin({foe:'valentine8',music:'duelo',yieldAt:.3,hpMul:1.4,atkMul:1.2,intro:'¡Valentine Carman abre los abanicos de plata!',rule:'Duelo de prometidos: la que se rinde primero, pierde.',endText:'Valentine cierra los abanicos de golpe y se ríe.'},'Valentine se agacha a su lado y le da un golpecito con el abanico en la nariz. «Arriba, prometido. Tengo hambre.»');
  gainExp(160,'Duelo de prometidos');
  await say('valentine','Ganaste. Bien. Odio a los hombres que pierden a propósito para quedar bien.');
  await N('Desde las gradas, Stephanie se levanta. Se sube a la baranda. Tiene un cuaderno en la mano y fuego en los ojos.');
  music('princesa');
  await say('stephanie','¡ATENCIÓN! Como princesa de Solmira, declaro inaugurada la Semana de las Citas.');
  await say('stephanie','Siete días. Siete citas. Una con cada una. Nadie hace trampa, nadie besa a nadie sin permiso ESTA VEZ, y al final, en el Baile de Primavera, Drake decide.');
  await say('natalie','Decide qué, hermana.');
  await say('stephanie','¡Lo que tenga que decidir! ¡Una, dos, siete! ¡Que lo decida él y que no nos lo decida un papel!');
  await say('valentine','Acepto. Me gustan las competencias que ya gané.');
  await say('melanie','Nadie ganó nada. Todavía.');
  await say('cam','¿Y a mí nadie me pregunta?');
  await say('stephanie','No. Tú elige el orden. Empiezas mañana.');
  hideText();save();
}

// ---------- 4. La caja de Aldric
async function a8c4(){
  await bg(a8bg('casa_familia','casa_nueva'),'noche');music('triste');
  await N('Esa noche, en la cocina de la Casa de los Faroles. La caja de madera sobre la mesa. Mamá, Yvel y Cam alrededor, con una vela.');
  await say('cam','Mamá. Una chica dice que papá me comprometió con ella el día que nací.');
  await say('mama','...Ay, Aldric.');
  await N('Mamá pone la mano sobre el sello de plata. Esta vez, con Cam al lado, el sello se derrite solo, como nieve en la mano. La caja se abre.');
  await N('Adentro hay un pergamino largo, escrito con la letra de Aldric. Y un dibujo de carbón: un paso de montaña nevado, una ciudad de torres blancas, un hombre con lanza en la puerta.');
  music('limbo');
  const mem=escenaFondo(a8bg('recuerdo_promesa','recuerdo'),{parts:'gold',nParts:70,look:[[1040,420,1.5],[540,250,1.45],[920,260,1.35],[640,360,1.06]],flash:[1],glow:[{p:[540,240],r:220,col:'210,235,255',a:.35,from:1}],tint:ph=>ph<1?'rgba(30,50,90,.18)':'rgba(200,230,255,.05)'});
  await black(['Dieciocho años atrás. La Guerra del Paso Helado. La capital de '+REINO_V+' rodeada por un ejército que no era de este mundo: sombras de hielo con los ojos negros.','Un caballero de Solmira, solo, con una lanza que crujía de rayos, sostuvo la puerta de la ciudad toda una noche.','Al amanecer, el rey Carman le ofreció oro, tierras, un título. Aldric Drake no quiso nada. Dijo que tenía que volver a casa: su mujer estaba por dar a luz.','Entonces el rey firmó una Promesa de Plata. «Tu hijo y mi primera hija. Para que nuestras casas no se olviden.» Aldric se rió. Firmó. Y escribió algo más, en la última página.']);
  await mem.stop();
  await bg(a8bg('casa_familia','casa_nueva'),'noche');music('hogar');
  await N('La última página del pergamino está doblada y sellada aparte, con otro sello de plata. Este no se derrite. Encima, con la letra de Aldric: «Se abre cuando mi hijo tenga que elegir de verdad.»');
  await say('yvel','¿Y todavía no tiene que elegir de verdad? ¡Hay siete chicas!');
  await say('mama','Tu padre salvó una ciudad entera y volvió a casa a tiempo para verte nacer. Lo único que me dijo esa noche fue «el rey de allá me regaló una tontería».');
  await say('mama','Cam. Esa chica cruzó un reino para venir a buscarte. No sé por qué. Pero nadie cruza un reino por una tontería.');
  const i=await choose(['«Voy a averiguar por qué vino.»','«Papá me dejó un problema de siete chicas.»','Guardar la última página en la chaqueta, junto al pecho']);
  if(i===0){aff('valentine',4);S.f.a8porque=1}
  if(i===1)await say('mama','Seis de esas siete te las conseguiste tú solo. No le eches la culpa a tu padre.');
  if(i===2){S.f.a8pagina=1;await N('La página está tibia. Como si alguien la sostuviera del otro lado.')}
  hideText();save();
}

// ---------- 5 a 11. La Semana de las Citas (el jugador elige el orden)
const CITA_N=['Primer día','Segundo día','Tercer día','Cuarto día','Quinto día','Sexto día','Séptimo día'];
async function citaSlot(n){
  const hechas=a8hechas();const quedan=A8CHICAS.filter(k=>!hechas.includes(k));
  await bg('patio','gold');music('feria');
  await black([`La Semana de las Citas · ${CITA_N[n]}`],'big',1);
  let k=quedan[0];
  if(quedan.length>1){
    if(n===0)await N('Stephanie le pasa a Cam su cuaderno: siete nombres, y al lado de cada uno, un corazón dibujado con distinta fuerza. El de Valentine está tachado y vuelto a dibujar.');
    else await N(['Quedan seis.','Quedan cinco.','Quedan cuatro.','Quedan tres.','Quedan dos.'][n-1]+' En el pasillo, las que ya tuvieron su cita fingen que no les importa. Les importa muchísimo.');
    await N('¿Con quién sale Cam hoy?');
    const i=await choose(quedan.map(q=>CH[q].n));k=quedan[i]}
  else await N('Queda una sola. La que lleva toda la semana esperando, que es la que menos sabe esperar.');
  await CITAS[k]();
  S.f.a8hechas=[...hechas,k].join(',');S.f['a8cita_'+k]=1;
  gainExp(80,'Cita con '+CH[k].n.split(' ')[0]);
  hideText();save();
}
const a8c5=()=>citaSlot(0),a8c6=()=>citaSlot(1),a8c7=()=>citaSlot(2),a8c8=()=>citaSlot(3),a8c9=()=>citaSlot(4),a8c10=()=>citaSlot(5),a8c11=()=>citaSlot(6);

async function momento(k,opts,res){
  const i=await choose(opts);const [a,line]=res[i];aff(k,a);if(line)await say(k,line);return i}

const CITAS={
  // Mary: patinar en el lago que ella congela
  async mary(){
    await bg('lago','gold');music('hielo');
    await N('El lago de los jardines, en primavera. Patos, cerezos, agua tibia. Mary llega con dos pares de patines de hierro colgados del hombro y cara de haber planeado esto durante una semana. La planeó durante una semana.');
    await say('mary','Siempre quise patinar en primavera. Nadie patina en primavera. Porque no hay hielo. ...Salvo que una lo haga.');
    flash();sfx('seal');
    await N('Mary pone la mano en el agua. Un círculo perfecto de hielo azul se abre desde sus dedos hasta el centro del lago. Los patos, sorprendidos, se quedan patinando también.');
    await say('mary','Tú sígueme. Si te caes, te levanto. Si me caigo yo... hazte el que no viste.');
    const r=await pulseGame({tip:'Toca al compás para no caerte del hielo',rounds:5,speed:1400,step:110,label:n=>['El primer deslizón','La vuelta del pato','Tomados de la mano','El giro de Mary','El final en el centro'][n]});
    if(r.hits>=4){aff('mary',6);await N('Cam y Mary dan la vuelta al lago tomados de la mano. En el centro, Mary gira sola, despacio, y el hielo le dibuja copos alrededor de los pies.')}
    else await N('Cam se cae once veces. Mary se ríe tanto que se cae ella también, y se quedan un rato sentados en el hielo, mojados, riéndose como tontos.');
    await say('mary','Cam. Cuando éramos chicos, en la aldea, me dijiste que el hielo era triste. Desde entonces lo hago bonito. Para que no pienses eso.');
    await momento('mary',['«Ya no lo pienso. Desde hace mucho.»','Patinar con ella una vuelta más, sin decir nada','«¿Me lo hiciste bonito... por mí?»'],[[8,'...Bien. Entonces valió la pena.'],[6,null],[6,'Por ti y por los patos. Pero sobre todo por ti.']]);
  },
  // Vanessa: la botica familiar, adivinar pociones
  async vanessa(){
    await bg(a8bg('botica','barrio'),'');music('ciudad');
    await N('La Botica Baltimore. Huele a anís, a hierro y a algo que Cam no sabe nombrar. Vanessa lo espera detrás del mostrador con un delantal de cuero y una sonrisa peligrosa.');
    await say('vanessa','Bienvenido a nuestra cita, Drake. Hoy trabajas. Mi padre tiene la espalda mal y yo tengo veinte pedidos. Romántico, ¿no?');
    await say('boticario','Hola.');
    await say('vanessa','Eso es «encantado de conocerte, cuida a mi hija». Mi padre ahorra palabras.');
    await say('vanessa','Si adivinas tres de cuatro, te invito a cenar. Si no, lavas frascos hasta la noche.');
    const ok=await quiz([
      {q:'Frasco uno. Rojo oscuro, espeso, huele a hierro. ¿Para qué es?',o:['Para recuperar sangre después de una herida','Para dormir','Para el dolor de muelas'],a:0,good:'Bien. Y no, no es para mí. Bueno. A veces.',bad:'Si te tomas eso para dormir, te despiertas en tres días.'},
      {q:'Frasco dos. Verde, con burbujas, huele a menta. Para el estómago o para los ojos.',o:['Para los ojos','Para el estómago','Para el pelo'],a:1,good:'Sí. Mi padre lo inventó. No se lo digas, que se pone colorado.',bad:'Échatelo en los ojos y vas a ver de colores una semana.'},
      {q:'Frasco tres. Transparente, frío, no huele a nada. El más caro de la tienda.',o:['Agua bendita de la Iglesia','Lágrima de escarcha, para bajar la fiebre','Agua normal, para estafar'],a:1,good:'Exacto. Con eso bajamos la fiebre de tu hermana el invierno pasado. Mi padre no te cobró. Tampoco te lo iba a decir.',bad:'¿Agua normal? Drake. En esta tienda no se estafa a nadie.'},
      {q:'Frasco cuatro. Rosado. Huele a cerezas. Esto no lo vendemos.',o:['Un filtro de amor','Un jarabe para la tos','Un perfume que hice yo'],a:2,good:'...Sí. Lo hice yo. Para esta cita. No lo huelas tanto.',bad:'¿Un filtro de amor? Por favor. Yo no necesito filtros, Drake.'}],'vanessa');
    if(ok>=3){aff('vanessa',6);await N('Esa noche, Vanessa lo lleva a cenar a un puesto de la calle de las Goteras. Paga ella. No deja que él toque la cuenta. «Mi cita, mis reglas.»')}
    else await N('Cam lava frascos hasta la noche. Vanessa se sienta en el mostrador a mirarlo, columpiando las piernas, y no se va ni un minuto.');
    await say('boticario','Ella sonríe. Desde que vienes.');
    await N('El señor Baltimore lo dice sin levantar la cabeza del mortero. Es la frase más larga que Cam le escuchó nunca.');
    await momento('vanessa',['«Yo también, desde que ella viene.»','Pedirle a Vanessa el perfume de cerezas','«¿Puedo volver mañana a lavar más frascos?»'],[[8,'...Cállate. Me vas a hacer llorar delante de mi padre.'],[6,'No. Es mío. Pero te dejo olerlo otra vez. Cuando quieras.'],[6,'Eres el peor romántico del reino. Sí. Vuelve.']]);
  },
  // Alice: hornear con los niños del orfanato
  async alice(){
    await bg('capilla','gold');music('catedral');
    await N('El orfanato de la capilla de Solmira. Treinta niños, una cocina chica y Alice con delantal blanco, harina hasta las cejas y una sonrisa de oreja a oreja.');
    await say('alice','¡Cam! Hoy horneamos pan dulce para la fiesta de primavera. Es mi cita. Ya sé que una cita normal es un paseo. Pero yo quería que conocieras esto.');
    await say('nino','¿Ese es el novio de la hermana Alice?');
    await say('alice','¡No es mi novio! ¡Es mi... es un... amigo de la Luz!');
    await say('nino','La hermana Alice se puso roja. Es el novio.');
    const ok=await receta();
    if(ok>=2)aff('alice',6);
    await N('Al final de la tarde, los niños se duermen en el piso de la cocina, llenos de pan. Alice y Cam limpian en silencio.');
    await say('alice','Yo crecí aquí, ¿sabes? Antes de que mi familia me encontrara. Nadie lo sabe. Ni Seraphine.');
    await say('alice','A veces pienso que me buscan por santa. Tú eres el único que me trata como a alguien que hace pan feo.');
    await momento('alice',['«Tu pan no es feo. Es tuyo.»','Sacarle la harina de la cara con el pulgar','«La próxima vez horneamos con Yvel.»'],[[6,'...Ese es el piropo más bonito que me dijeron nunca.'],[8,'...No te muevas. Quédate así un segundo. Así.'],[6,'¡Sí! ¡Y que traiga ese sol que parece un huevo frito!']]);
  },
  // Melanie: una cita que empieza en duelo
  async melanie(){
    await bg('arena','gold');music('melanie');
    await N('La arena de práctica, a las seis de la mañana. Melanie lo espera con la espada desenvainada y una canasta de picnic a los pies.');
    await say('melanie','Mi cita tiene dos partes. Primero un duelo. Después... la otra parte. No preguntes por la otra parte.');
    await say('cam','¿Qué hay en la canasta?');
    await say('melanie','Te dije que no preguntes.');
    heal();save();
    await fightUntilWin({foe:'melanie8',music:'duelo',yieldAt:.3,hpMul:1.4,atkMul:1.2,intro:'¡Melanie Ashcroft levanta la espada con las dos manos!',rule:'Primera parte de la cita: el que se rinde, pierde.',endText:'Melanie baja la espada, sonriendo.'},'Melanie le pone la punta del estoque en la nariz. «Otra vez. Esta cita no termina hasta que me ganes.»');
    await N('La segunda parte de la cita: la canasta. Adentro hay sándwiches. Algunos tienen forma de sándwich. Otros parecen piedras quemadas.');
    await say('melanie','Los hice yo. Mi madre me enseñó a cocinar el año pasado. Antes solo sabía pelear. ...Todavía solo sé pelear.');
    await say('melanie','Mi padre dice que un Ashcroft no pierde nunca. Pero en esta competencia, la de las chicas, tengo miedo de perder. Y no sé contra quién desenvainar.');
    await momento('melanie',['Comerse un sándwich quemado entero, sin hacer caras','«No tienes que desenvainar contra nadie. Ya me ganaste un duelo hoy.»','«Enséñame la receta. Los quemamos juntos.»'],[[8,'...Drake. Eso fue lo más valiente que hiciste nunca.'],[6,'Me dejaste ganar el segundo asalto. No creas que no me di cuenta.'],[6,'Mañana. A las seis. Trae agua, que se queman rápido.']]);
  },
  // Stephanie: escapar del palacio
  async stephanie(){
    await bg('azotea_palacio','noche');music('sigilo');
    await N('El Palacio Real, de noche. Stephanie está castigada: su padre se enteró de la Semana de las Citas. Cam tiene que entrar por los jardines, llegar al establo y sacar a una princesa por la puerta de atrás.');
    await say('stephanie','(asomada a la ventana, susurrando a gritos) ¡Drake! ¡Por el establo! ¡Los guardias cambian de turno cada doce vueltas! ¡Y no pises las rosas de mamá!');
    toast('Llega al establo del palacio sin que te vean. ◀ ▲ ▼ ▶ para moverte',4000);
    let caught=0;
    try{caught=await sneak(SNEAK8,{
      goal:async()=>{sfx('seal');await N('El establo. Stephanie ya está ahí, con capa de criada, peluca marrón y la corona en el bolsillo, por las dudas.')},
      caughtLine:n=>n===1?'«¿Quién anda en los jardines?» Cam se esconde detrás de un rosal. Las espinas no ayudan.':'«¡Otra vez ese ruido!» Cam vuelve a la reja del principio.',
      selfHelp:[[3,1,async()=>{await N('Cam deja de correr y mira las rondas. Doce vueltas. Siempre doce.');toast('Cam aprendió las rondas: los guardias ven menos',2400)}]]})}catch(e){noteErr(e)}
    if(caught===0)aff('stephanie',4);
    await bg('feria','noche');music('feria');
    await N('La feria de primavera de la ciudad baja. Stephanie no había estado nunca en una feria de verdad. Prueba todo. Gana un pez de colores en un juego de aros. Pierde la peluca.');
    await say('stephanie','¡Drake! ¡Venden comida en palitos! ¡Todo en palitos! ¡¿Por qué en el palacio no comemos en palitos?!');
    await say('stephanie','...Gracias. Nadie me había sacado nunca del palacio sin pedirle permiso a mi padre. Eres un criminal. Mi criminal.');
    await momento('stephanie',['«Tu criminal. Me gusta.»','Ganarle un segundo pez para que el primero no esté solo','«Tu padre me va a matar mañana.»'],[[8,'¡Ay! No lo repitas. ...No, repítelo.'],[8,'¡Se llaman Drake y Drake Segundo! ¡No se discute!'],[4,'Seguro. Pero mañana. Esta noche es mía.']]);
  },
  // Natalie: el debate del Consejo Estudiantil
  async natalie(){
    await bg('consejo','');music('natalie');
    await N('La sala del Consejo Estudiantil. Una mesa larga, doce consejeros de cuarto año con caras de aburrimiento. Natalie entra con un libro de leyes bajo el brazo y Cam detrás, sin entender nada.');
    await say('natalie','Mi cita. Vamos a cambiar el reglamento del Consejo para que los alumnos de las Goteras y los semihumanos puedan votar. Tú hablas. Yo te paso las respuestas.');
    await say('cam','¿Esto es una cita?');
    await say('natalie','Es la mejor cita que vas a tener en tu vida, Drake. Después vamos a tomar algo. Si ganamos.');
    const ok=await debate();
    if(ok>=3){aff('natalie',6);await N('El Consejo vota. Siete a cinco. El artículo nuevo se aprueba. Natalie sale de la sala sin decir nada, dobla la esquina y da un saltito que nadie la vio dar. Cam la vio.')}
    else await N('El Consejo vota. Seis a seis. Se posterga para el mes que viene. Natalie se encoge de hombros. «Perder por uno es ganar la próxima.»');
    await bg('capital','noche');
    await N('Un café de la ciudad alta, después. Natalie pide té negro sin azúcar. Cam pide lo mismo para no parecer menos. Está horrible.');
    await say('natalie','Todos creen que la princesa gótica no siente nada. Siento mucho. Solo que lo uso para pelear por otros.');
    await momento('natalie',['«Pelea por ti también alguna vez.»','Tomarse el té horrible entero, por solidaridad','«La próxima reunión del Consejo, voy contigo.»'],[[8,'...Lo estoy haciendo ahora, Drake. ¿No te diste cuenta?'],[4,'Le pusiste cara de muerto. Pero te lo tomaste. Te ganaste un punto.'],[6,'Ya eres de mi bando. Bienvenido. No hay salida.']]);
  },
  // Valentine: el ladrón de los tejados
  async valentine(){
    await bg('plaza_catedral','gold');music('valentine');
    await N('La plaza de la catedral, mediodía. Valentine lo lleva del brazo como si lo hubiera ganado en una apuesta. Que, técnicamente, lo ganó.');
    await say('valentine','Mi cita es simple. Me muestras tu ciudad. Yo te muestro que soy la mejor opción. Y comemos tres postres.');
    await N('Un chico encapuchado pasa corriendo, le arranca a Valentine el anillo de plata de la mano y se sube por una canaleta al tejado de enfrente.');
    await say('valentine','¡Mi anillo! ¡Era de mi madre!');
    await say('cam','Quédate aquí.');
    await say('valentine','Jamás. Tú por arriba, yo por abajo. Al que lo atrape primero, el otro le debe un postre.');
    toast('Persigue al ladrón por los tejados. ◀ ▶ para moverte, ⤒ para saltar',4200);
    heal();save();
    await platformer({
      fight:async k=>{bgEl.style.backgroundImage='url(assets/tejados.jpg)';bgEl.className='night';const ok=await battle({foe:k,music:'combate4',allies:['valentine']});if(!ok){heal();await N('Cam se resbala en una teja. Valentine aparece por la ventana de abajo y lo agarra del cuello. «Arriba. Se escapa.»');hideText()}return ok},
      pick:async n=>{await bg('tejados','gold');
        if(n===1)await N('Una pluma de cuervo, y huellas de barro sobre las tejas. El ladrón va hacia el campanario.');
        if(n===2){await N('Una capucha enganchada en una veleta. Debajo, una insignia de hierro: un copo de nieve. Cam la conoce. La vio en el sello de su padre.');S.f.a8insignia=1}
        if(n===3)await N('El ladrón está acorralado en el último tejado, contra el campanario. Ya no tiene por dónde correr.');
        hideText()},
      v:async()=>{await N('En una azotea hay una señora colgando ropa. Ve pasar a Cam corriendo y saltando. «¡Cuidado con las sábanas!» Cam esquiva las sábanas. Casi.');hideText()}
    },PLAT_TEJADO);
    await bg('tejados','noche');music('tension');
    await N('El ladrón se quita la capucha. Es un chico de unos catorce años, flaco, con un uniforme de paje lleno de copos de nieve bordados.');
    await say('valentine','(llegando sin aliento por la escalera del campanario) ...Eres de la casa de mi tío.');
    await N('El chico tira el anillo al piso y salta al tejado de al lado. Esta vez lo dejan ir. Valentine recoge el anillo y se queda mirándolo.');
    music('romance');
    await N('Más tarde. Sentados en el tejado más alto de la ciudad, con los tres postres sin tocar entre los dos. Valentine habla sin mirarlo.');
    await say('valentine','Mi padre murió hace dos años. Gobierna mi tío, Orsin. Regente. Hace seis meses me prometió en matrimonio a un duque de sesenta años que tiene minas de plata y cuatro esposas muertas.');
    await say('valentine','La única ley que le gana a un regente es una promesa firmada por un rey. La Promesa de Plata. Por eso vine. Por eso te pedí matrimonio delante de doscientas personas. Para que no se pudiera deshacer.');
    await say('valentine','Ese chico era un aviso. Mi tío ya sabe dónde estoy.');
    await say('cam','...Entonces lo del beso era parte del plan.');
    await say('valentine','El beso no estaba en el plan.');
    await N('Valentine lo mira, por fin. No sonríe. Por primera vez desde que llegó, no tiene cara de ganar.');
    await say('valentine','El plan era casarme con un desconocido para escapar. Y llegué, y el desconocido se puso rojo, y se quedó mudo, y tenía los ojos de un hombre que pelea por su familia. Ahí se me rompió el plan.');
    S.f.a8confesion=1;
    await momento('valentine',['«No voy a dejar que te lleve.»','«Gracias por decirme la verdad.»','Partir el primer postre y darle la mitad'],[[8,'...No me lo digas así. Me lo voy a creer.'],[6,'Es lo único que traje de '+REINO_V+' que vale algo. La verdad. Y el anillo.'],[8,'Me debías uno. Lo atrapaste tú. ...Nos debemos postres para toda la vida.']]);
  }
};

// ---------- 12. El regente
async function a8c12(){
  await bg('patio','gold');music('tension');
  await N('La mañana del Baile de Primavera. El patio de la Academia está lleno de farolitos y guirnaldas. Y de golpe, en pleno día, empieza a nevar.');
  flash();sfx('big');shake();
  await N('El suelo se congela en una línea recta desde el portón hasta el centro del patio. Por esa línea entran doce caballeros con armadura azul hielo. Y detrás, un hombre con corona de cristal.');
  await splash('orsin','El regente de '+REINO_V);
  await say('orsin','Valentine. Sobrina. Tu carruaje espera. Tu prometido verdadero también. Tiene sesenta y dos años y muchísima paciencia.');
  await say('valentine','No voy a ir, tío.');
  await say('orsin','La Promesa de Plata no te sirve, niña. Dice «hijo de Aldric Drake y primera hija de '+REINO_V+'». Un plebeyo de las Goteras no puede casarse con una hija de rey sin permiso del regente. Y el regente soy yo.');
  await say('cam','La que decide con quién se casa es ella. No usted. Y tampoco yo.');
  await say('orsin','Qué conmovedor. Caballeros. Traigan a mi sobrina.');
  await N('Los caballeros avanzan. Y las otras seis chicas, que una semana atrás se tiraban de los pelos en el despacho de Vale, se paran al lado de Valentine. Sin hablarlo. Sin mirarse.');
  await say('stephanie','Esta es MI Semana de las Citas. Nadie se lleva a ninguna concursante.');
  await say('vanessa','No me cae bien. Pero me cae peor usted.');
  await say('melanie','Doce caballeros. Somos ocho. Me parece justo.');
  await say('natalie','Además, tío regente, está en Solmira. Aquí sus leyes valen lo que valen sus copos de nieve.');
  heal();save();
  await fightUntilWin({foe:'caballero8',allies:a8team(2),hpMul:1.8,atkMul:1.25,music:'combate4',intro:'¡Los Caballeros de Escarcha desenvainan!',endText:'Los caballeros retroceden, cubiertos de escarcha y de vergüenza.'},'Un caballero tira a Cam sobre el hielo. Seis manos distintas lo levantan del cuello del uniforme. «¡Arriba, Drake!»');
  gainExp(120,'Los Caballeros de Escarcha');
  await say('orsin','Inútiles. Siempre tengo que hacer todo yo.');
  await N('Orsin clava la lanza de hielo en el patio. Los cerezos se congelan uno por uno. Los pétalos caen como vidrio.');
  heal();save();
  const team=a8team(3);
  await fightUntilWin({foe:'orsin8',allies:team,music:'jefe4',hpMul:2.2,atkMul:1.35,intro:'¡Lord Orsin Carman levanta la lanza de escarcha!',rule:'Pelean juntas: '+team.map(k=>CH[k].n.split(' ')[0]).join(', ')+' y Cam.',endText:'La lanza de hielo de Orsin se parte en dos.'},'Orsin le pisa la mano a Cam con la bota helada. «El sol también se apaga en invierno, muchacho.» Cam se levanta. Otra vez.');
  gainExp(260,'Lord Orsin Carman');
  hideText();save();
}

// ---------- 13. La última página
async function a8c13(){
  await bg('patio','gold');music('tension');
  await N('Orsin, de rodillas en el hielo, se ríe igual. Una risa fría, de alguien que perdió la pelea pero cree que no perdió nada.');
  await say('orsin','Ganaste una pelea. La ley no se gana a golpes. Mañana vengo con veinte jueces de '+REINO_V+' y un decreto. Mi sobrina sale de este reino, con o sin tu lanza.');
  await say('mama','No va a hacer falta, señor.');
  await N('Mamá cruza el patio con la caja de madera bajo el brazo. Detrás de ella viene Yvel, corriendo, con el pan del desayuno todavía en la mano.');
  await say('mama','Cam. La última página. Esta mañana empezó a brillar sola.');
  await N('Cam toma la página doblada. El sello de plata se derrite en sus dedos. Adentro, la letra de su padre, apurada, como escrita a último momento, la noche de la firma.');
  music('limbo');
  const mem=escenaFondo(a8bg('recuerdo_promesa','recuerdo'),{parts:'gold',nParts:90,look:[[540,250,1.5],[640,330,1.2],[900,280,1.3],[640,360,1.05]],rays:{p:[540,200],from:1},glow:[{p:[540,240],r:260,col:'255,236,180',a:.45,from:1}],flash:[2],tint:()=> 'rgba(255,230,180,.05)'});
  await black(['«Cláusula de Aldric Drake, aceptada por el rey Carman de '+REINO_V+' y por el rey de Solmira, ante testigos.»','«Mi hijo elige. A quien quiera, a cuantas quiera. Que nadie elija por él.»','«Y si alguna vez una hija de '+REINO_V+' pide amparo a la casa Drake, lo tendrá. Se case o no se case con él. Que ningún regente, ningún rey y ningún papel la obligue a nada.»','«Firmado: Aldric Drake. Que se rió mucho firmando esto.»'],'big');
  await mem.stop();
  await bg('patio','gold');music('hogar');
  await say('natalie','(leyendo por encima del hombro de Cam) Firmada por los dos reyes. Ratificada por mi abuelo. Es ley en Solmira y es ley en '+REINO_V+'. Tío regente, usted no puede tocarla.');
  await say('orsin','...Ese maldito caballero. Hasta muerto me sigue cerrando la puerta.');
  await N('Orsin se levanta. Mira a Valentine un rato largo. Después se da vuelta y se va por la línea de hielo, que se derrite detrás de él a cada paso.');
  await say('orsin','Esto no termina aquí, sobrina. '+REINO_V+' tiene inviernos muy largos.');
  await N('El último caballero cruza el portón. Deja de nevar. Los cerezos se descongelan de golpe y llueven pétalos de verdad sobre el patio.');
  music('romance');
  await say('valentine','...Entonces ya no necesito casarme contigo para estar a salvo.');
  await say('cam','No. Ya no.');
  await say('valentine','Bien.');
  await N('Valentine se acerca. Le arregla el cuello del uniforme, despacio. Sonríe con toda la cara.');
  await say('valentine','Porque ahora no es una promesa. Ahora es una competencia. Y yo no pierdo competencias, prometido.');
  await say('stephanie','¡NO ES TU PROMETIDO! ¡Esta noche decide! ¡Está en el reglamento!');
  await say('yvel','Hermano. ¿Siete novias? ¿Cuál va a ser mi cuñada favorita?');
  await say('mama','Yvel. Cómete el pan.');
  S.f.a8clausula=1;gainExp(120,'La última página de Aldric');
  hideText();save();
}

// ---------- 14. El Baile de Primavera · la elección
async function a8c14(){
  await bg('jardines_baile','night');music('baile');
  await N('El Baile de Primavera. Los jardines de la Academia, llenos de farolitos de papel, una orquesta de alumnos de tercero y una fuente que Mary hizo brillar de azul.');
  await N('Siete chicas lo esperan en el borde de la pista. Ninguna habla. Por una vez, ni Stephanie.');
  await N('Mary, de azul, con un copo de nieve en el pelo. Vanessa, de rojo oscuro, con los brazos cruzados para que no se le note que tiembla. Alice, de blanco, rezando bajito. Melanie, de verde, con la espada en la cintura por costumbre. Stephanie, de rosa, con el cuaderno escondido detrás de la espalda. Natalie, de negro, mirando las estrellas para no mirarlo a él. Y Valentine, de plata, mirándolo de frente.');
  await say('stephanie','Drake. Ya lo sabes. Una. Dos. Siete. Lo que quieras. Pero dilo tú.');
  await say('natalie','Y piénsalo bien. Es lo único de este año que no te van a poder corregir.');
  const a=S.aff;
  await N(`Cam piensa en la semana. En el hielo de Mary, en los frascos de Vanessa, en el pan de Alice, en los sándwiches de Melanie, en los peces de Stephanie, en el té de Natalie, en los postres de Valentine.`);
  let r;
  const i=await choose(['Elegir a una sola','Elegirlas a todas']);
  if(i===1)r='todas';
  else{
    let j=await choose(['Mary','Vanessa','Alice','Melanie','Ver a las demás…']);
    if(j<4)r=['mary','vanessa','alice','melanie'][j];
    else{const k=await choose(['Stephanie','Natalie','Valentine','Volver a las primeras…']);
      if(k<3)r=['stephanie','natalie','valentine'][k];
      else r=['mary','vanessa','alice','melanie'][await choose(['Mary','Vanessa','Alice','Melanie'])]}}
  S.f.a8eleccion=r;save();
  if(r==='todas'){
    await say('cam','No voy a elegir a una. Las elijo a todas. Si ustedes quieren. Y si alguna no quiere, también está bien.');
    await N('Silencio. Siete chicas se miran entre ellas. Una semana atrás se peleaban en un despacho. Esta mañana pelearon juntas contra un regente.');
    await say('vanessa','...Yo sí quiero.');await say('mary','Yo también.');await say('alice','Que la Luz me perdone. Yo también.');
    await say('melanie','Si ellas dicen que sí, no voy a ser la única que se rinde.');await say('stephanie','¡Era mi idea desde el principio!');await say('natalie','No era tu idea, hermana. Pero sí.');
    await say('valentine','Yo dije que sí el primer día. Cuenta.');
    for(const k of A8CHICAS)aff(k,6);
  }else{
    await say('cam',`${CH[r].n.split(' ')[0]}. Eres tú.`);
    await N('Seis chicas respiran hondo al mismo tiempo. Ninguna llora. Bueno. Una llora un poco. Pero sonríe igual.');
    await say(r==='stephanie'?'natalie':'stephanie',r==='stephanie'?'Bien hecho, hermana. Bien hecho, Drake. Lo de las otras seis lo vamos a hablar el año que viene.':'...Bien. Está bien. Pero el cuaderno no lo tiro. Por las dudas.');
    aff(r,16);
  }
  await kissScene('a8fin',r);
  await bg('jardines_baile','night');music('baile');
  await N('La orquesta empieza el último vals. Cam baila con '+(r==='todas'?'las siete, una por una, hasta que la orquesta se queda dormida en las sillas':CH[r].n.split(' ')[0]+' hasta que se apagan los farolitos')+'.');
  gainExp(150,'El Baile de Primavera');
  hideText();save();
}

// ---------- 15. En el tejado
async function a8c15(){
  await bg('azotea','noche');music('orden');
  await N('Lejos de los farolitos. En el tejado más alto de la Academia, donde nadie sube, alguien mira el baile desde arriba.');
  await N('Una capa negra con un sol negro bordado en el pecho. Una trenza larga, azul hielo, que el viento mueve.');
  await say('odileO','Siete. Eligió... Bah. No me importa lo que eligió.');
  await say('odileO','No es que me importe. Es que me debe una revancha. Y no pienso pelear contra un hombre que está bailando. Sería injusto.');
  await say('odileO','...Por eso me molesta. Solo por eso.');
  await N('Una voz tranquila sale de la sombra de la chimenea. Una máscara de porcelana blanca, rajada de oro.');
  await say('erebo','Mañana, Odile.');
  await say('odileO','Ya lo sé.');
  await N('Odile se pone la máscara. Se queda un segundo más mirando la pista de baile.');
  await N('Después ya no hay nadie en el tejado.');
  await black(['FIN DEL ACTO 8','Continuará · Acto 9'],'big',1);
  const a=S.aff,el=S.f.a8eleccion;
  await black([`Nivel de Cam: ${S.lv}`,`Valentine ♥ ${a.valentine||0}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}   ·   Melanie ♥ ${a.melanie}`,`Mary ♥ ${a.mary}   ·   Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}   ·   Odile ♥ ${a.odile||0}`,
    'Cam empezó el segundo año en la Academia de Solmira.','La última página de Aldric Drake protege a Valentine Carman.',
    el==='todas'?'En el Baile de Primavera, Cam las eligió a todas.':el?`En el Baile de Primavera, Cam eligió a ${CH[el].n}.`:''].filter(Boolean),'',1);
  hideText();save();
}

const ACT8=[a8c0,a8c1,a8c2,a8c3,a8c4,a8c5,a8c6,a8c7,a8c8,a8c9,a8c10,a8c11,a8c12,a8c13,a8c14,a8c15];

// =====================================================================
// ===== Transformación en combate «Solar Eclipse» (se aprende en el Acto 7)
// Mediodía sigue en la forma normal. Después de 5 turnos de combate Cam puede transformarse:
// cambia su muñequito (pelo blanco brillante, ojos de sol) y aparece «Luz del Sol», que solo se usa transformado.
// =====================================================================
const TRF_TURNOS=5;
MOVES.luzSol={n:'Luz del Sol',kind:'mag',pow:6.4,acc:97,pm:0,hpCost:.04,ec:1,sol:1,healSelf:.1,d:'Solo transformado · ignora defensa · rompe corazas · cura'};
function trfCh(){try{return A7START+ACT7.indexOf(a7c4)+1}catch(e){return 1e9}}
function trfOn(){return !!(S&&S.f&&S.f.lanza==='apolo'&&(S.f.trf||S.f.a8||S.f.a9||(S.f.a7&&S.ch>=trfCh())))}
{const _st=stats;stats=function(L){const s=_st(L);if(S&&S.f&&S.f.trfB){s.atk+=4;s.mag+=5;s.def+=2}return s}}
// al terminar cualquier combate, Cam vuelve a su forma (salvo que la historia lo haya dejado transformado)
{const _bt=battle;battle=async function(cfg){const pre=!!(S.f&&S.f.solarOn);try{return await _bt(cfg)}finally{if(!pre)delete S.f.solarOn;delete S.f.trfB}}}

// ---------- animación de corte (estilo «ataque especial»)
function trfCut(img,title,sub,col){
  if(G.fast)return Promise.resolve();
  return new Promise(res=>{
    const d=document.createElement('div');d.className='trfcut';d.style.setProperty('--c',col||'#ffd24a');
    d.innerHTML=`<div class="tci" style="background-image:url(assets/${img}.jpg)"></div><div class="tcs"></div><div class="tcr"></div><div class="tct"><b>${title}</b><small>${sub||''}</small></div><div class="tcf"></div>`;
    $('#stage').append(d);sfx('big');
    setTimeout(()=>{sfx('eclipse')},550);
    setTimeout(()=>{d.classList.add('out')},1550);
    setTimeout(()=>{d.remove();res()},1900);
  })}

// ---------- Luz del Sol: un sol gigante sobre el enemigo, rayos que giran y una columna de luz que lo aplasta
async function luzSolFx(b){
  await trfCut(ASSETS.includes('luz_sol')?'luz_sol':'solar4','LUZ DEL SOL','Solar Eclipse · ataque definitivo','#ffd24a');
  const EXx=232,EYy=96,N=64,sp=[];for(let i=0;i<46;i++)sp.push({x:EXx+rnd(-60,60),y:rnd(-30,40),v:rnd(1.2,3.4),r:rnd(1,2.6),c:['#fff6c0','#ffd24a','#ff9a2a','#ffffff'][i%4]});
  b.fx.push({t:N,draw:f=>{const k=(N-f.t)/N,T=N-f.t;
    // cielo dorado
    X.fillStyle=`rgba(255,190,60,${Math.min(.35,k*1.2)*(k>.85?(1-k)/.15:1)})`;X.fillRect(0,0,320,200);
    // el sol que baja y crece
    const sy=10+Math.min(1,k*2.2)*26,sr=6+Math.min(1,k*2)*24;
    X.save();X.translate(EXx,sy);X.rotate(T*.06);
    for(let r=0;r<12;r++){X.rotate(Math.PI/6);X.fillStyle=r%2?'rgba(255,236,150,.55)':'rgba(255,170,40,.5)';X.beginPath();X.moveTo(-3,sr*.6);X.lineTo(0,sr*2.3+Math.sin(T*.3+r)*5);X.lineTo(3,sr*.6);X.fill()}
    X.restore();
    const g=X.createRadialGradient(EXx,sy,0,EXx,sy,sr*1.6);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.45,'rgba(255,214,90,.95)');g.addColorStop(1,'rgba(255,140,30,0)');X.fillStyle=g;X.beginPath();X.arc(EXx,sy,sr*1.6,0,7);X.fill();
    // la columna de luz
    if(k>.38){const q=Math.min(1,(k-.38)/.12),w=(18+10*Math.sin(T*.8))*q*(k>.85?(1-k)/.15:1);
      const cg=X.createLinearGradient(EXx-w,0,EXx+w,0);cg.addColorStop(0,'rgba(255,170,40,0)');cg.addColorStop(.3,'rgba(255,214,90,.85)');cg.addColorStop(.5,'rgba(255,255,245,1)');cg.addColorStop(.7,'rgba(255,214,90,.85)');cg.addColorStop(1,'rgba(255,170,40,0)');
      X.fillStyle=cg;X.fillRect(EXx-w,sy,w*2,EYy+60-sy);
      for(let r=0;r<3;r++){const rr=((T*2.2+r*16)%48);X.strokeStyle=`rgba(255,240,170,${1-rr/48})`;X.lineWidth=2;X.beginPath();X.ellipse(EXx,EYy+46,rr*1.6,rr*.45,0,0,7);X.stroke()}}
    // chispas
    for(const p of sp){if(k<.4)continue;p.y+=p.v;if(p.y>150){p.y=rnd(-10,20);p.x=EXx+rnd(-60,60)}X.fillStyle=p.c;X.fillRect(p.x,p.y,p.r,p.r*2)}
    // destello final
    if(k>.5&&k<.6){X.fillStyle=`rgba(255,255,240,${.7-(k-.5)*7})`;X.fillRect(0,0,320,200)}
  }});
  b.ehit=24;
  await wait(G.fast?0:560);flash();shake();sfx('big');b.shake=14;await wait(G.fast?0:520);
}

// ---------- transformarse en pleno combate
async function trfDo(b){
  b.trf=1;S.f.solarOn=1;S.f.trfB=1;
  await trfCut('solar4','SOLAR ECLIPSE','El pelo blanco, los ojos de sol','#ffb020');
  flash();shake();sfx('eclipse');ringFx(b,80,100,'#ffd24a');ringFx(b,80,100,'#fff2a0');b.shake=10;
  const st=stats(),h=Math.round(st.hp*.15);S.hp=Math.min(st.hp,S.hp+h);S.mp=Math.min(st.mp,S.mp+8);pop('+'+h,240,300,'#ffe27a');bUpd(b);
  await say2('¡Solar Eclipse! El pelo de Cam se vuelve blanco y brillante, y sus ojos, color sol.',1300);
  await say2(`Cam recupera ${h} PV. Más fuerza, más magia y más defensa mientras dure el combate.`,1100);
  if(!S.f.tutTrf2){S.f.tutTrf2=1;await say2('Transformarse no gasta el turno. Mediodía se vuelve «Luz del Sol»: solo se puede usar transformado.',1500)}
}

// ---- Mamá con ropa nueva desde que la familia se muda a la casa nueva (Acto 6, escena 13)
function mamaNueva(){
  const f=S.f||{};
  if(f.casaNueva||f.a7||f.a8||f.a9||(f.act||0)>=7)return true;
  try{if(f.act===6&&S.ch>=A6START+ACT6.indexOf(a6c13))return true}catch(e){}
  return false}
for(const k of ['mama','madre']){if(!CH[k])continue;const d=Object.getOwnPropertyDescriptor(CH[k],'img'),g=d.get||(()=>d.value);
  Object.defineProperty(CH[k],'img',{get(){return ASSETS.includes('mama_casa_full')&&mamaNueva()?'mama_casa':g()},configurable:true})}

// =====================================================================
// =============== ACTO 9 · Escarcha bajo la ceniza ====================
// =====================================================================
const A9TITULO='Escarcha bajo la ceniza'; // título provisional (Camilo puede cambiarlo)
const A9LUGAR='el Observatorio Ciego';  // provisional: la guarida de la Orden
function a9(){return !!(S.f&&S.f.a9)}
Object.assign(CH,{
  corinne:{n:'Lady Corinne Fenwick',c:'#d8e4f4',img:'corinne'},
  acolito:{n:'Acólito de ceniza',c:'#b8a8c8',img:'encapuchado2'}
});
// ilustraciones del Acto 9 (las que existan)
const A9P=new Set(/*A9P*/["corinne", "mama_casa"]);
if(!A9P.has('corinne'))CH.corinne.img='reina';
ASSETS.push(.../*A9ASSETS*/["luz_sol", "mansion_fenwick", "observatorio", "puente_ceniza", "laboratorio", "santuario", "marca_rota", "sol_negro", "kiss_odile", "corinne_full", "mama_casa_full"]);
function a9bg(name,fb){return ASSETS.includes(name)?name:fb}
// en el Acto 9, Odile vuelve al uniforme cuando deja la Orden
{const d=Object.getOwnPropertyDescriptor(CH.odileO,'img'),g0=d.get||(()=>d.value);
  Object.defineProperty(CH.odileO,'img',{get(){return a9()&&S.f.a9libre?'odile_a7':g0()},configurable:true})}

Object.assign(LOOK,{
  acolito:{skin:'#cfc4d8',hair:'#1a1020',style:'short',top:'#1a1020',top2:'#0e0814',chest:'#2a1a3a',sleeve:'#1a1020',legs:'#0e0814',belt:'#8a4dff',cape:'#05030a',boot:'#05030a',wpn:'staff',eye:'#b48cff'},
  odileO:{skin:'#f6e0d2',hair:'#bfe0ff',hair2:'#eef6ff',style:'long',top:'#120c1a',top2:'#08050e',sleeve:'#120c1a',chest:'#2a1a3a',badge:'#8a4dff',dress:'#120c1a',dress2:'#08050e',trim:'#8a4dff',boot:'#05030a',wpn:'sword',eye:'#3a7ad0'}
});
Object.assign(FOES,{
  acolito9:{n:'Acólito de ceniza',hp:140,atk:32,def:12,exp:60,spr:'acolito',sc:2.6,human:1,tier:'common',moves:[
    {n:'Vara de hollín',pow:1.1,acc:92,w:5},{n:'Polvo gris',fx:{st:'accDown',ch:70},w:2},{n:'Rezo negro',pow:.8,acc:92,drainPm:5,w:2}]},
  thane9:{n:'Thane Holloway',hp:1700,atk:45,def:20,exp:700,spr:'thane',sc:3,human:1,tier:'boss',bigN:'Forja Negra',moves:[
    {n:'Martillo nuevo',pow:1.2,acc:90,w:5},{n:'Temblor',pow:.7,acc:95,fx:{st:'stun',ch:30},w:2},{n:'Chispas de forja',pow:.45,acc:92,hits:3,fx:{st:'bleed',ch:20},w:2},{n:'Rugido',buff:'atk',w:1},{n:'Embestida',pow:1.8,acc:72,w:2}]},
  nyx9:{n:'Nyx Sorrel',hp:1300,atk:43,def:15,exp:600,spr:'nyx',sc:2.6,human:1,fem:1,weak:'fis',tier:'boss',bigN:'Mil Nyx',moves:[
    {n:'Espejo roto',pow:1,acc:94,w:5},{n:'Cara conocida',fx:{st:'accDown',ch:80},w:2},{n:'Tres Nyx',pow:.5,acc:90,hits:3,w:2},{n:'Susurro',pow:.8,acc:92,drainPm:7,w:2},{n:'Beso de humo',pow:1.6,acc:78,fx:{st:'stun',ch:20},w:2}]},
  vesper9:{n:'Vesper Lark',hp:1600,atk:44,def:18,exp:800,spr:'vesper',sc:2.6,human:1,tier:'boss',bigN:'Noche Sin Sol',moves:[
    {n:'Rayo negro',pow:1.1,acc:93,fx:{st:'stun',ch:15},w:5},{n:'Lluvia de rayos',pow:.5,acc:90,hits:3,w:2},{n:'Ceniza en los ojos',fx:{st:'accDown',ch:80},w:2},{n:'Beber la luz',pow:.9,acc:90,drainPm:8,w:2},{n:'Trueno sin sol',pow:1.7,acc:80,w:2}]},
  odile9:{n:'Odile Fenwick',hp:1500,atk:45,def:18,exp:900,spr:'odileO',sc:2.6,human:1,fem:1,tier:'boss',bigN:'Corona de Escarcha Negra',moves:[
    {n:'Estoque de hielo',pow:1.15,acc:95,w:5},{n:'Tres agujas negras',pow:.55,acc:92,hits:3,fx:{st:'bleed',ch:30},w:2},{n:'Suelo helado',fx:{st:'accDown',ch:70},w:2},{n:'Orden del Maestro',fx:{st:'atkDown',ch:60},w:1},{n:'Estocada de honor',pow:1.85,acc:76,w:2},{n:'Escarcha que quema',pow:.9,acc:90,drainPm:7,w:2}]}
});
Object.assign(TIER,{acolito9:'common',thane9:'boss',nyx9:'boss',vesper9:'boss',odile9:'boss'});
ALLY.odile={atk:'Estoque de escarcha',heal:'Hielo que cierra',guard:'Guardia de Honor',col:'#bfe0ff'};

// ---------- beso de Odile
KISS.odile={t:'Odile · Una revancha pendiente',bg:'azotea',cls:'gold',flag:'rtOdile',lines:{beso:[
  ['*','Odile lo agarra de la corbata del uniforme y tira hacia abajo, fuerte, como en un duelo. Lo besa. Rápido, torpe, con los ojos cerrados muy apretados.'],
  ['*','Después no lo suelta. Lo besa otra vez. Despacio. Ahí sí, con los ojos cerrados de verdad.'],
  ['odileO','...Eso no fue nada. Fue para que te callaras. Hablas demasiado.'],
  ['odileO','...Y la segunda vez fue para comprobar que la primera no había sido nada. Y no lo fue. Bueno. Un poco. Cállate.']]}};
KISS_ORDER.push('odile');

function a9defaults(){
  S.f.act=9;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=0;S.f.nat=1;S.f.felixIn=true;S.f.a7=1;S.f.a8=1;S.f.a9=1;
  if(S.f.lanza!=='apolo'||!S.f.apoloForm||!S.f.eclTotalVisto){if(S.lv<=1){S.lv=40;S.exp=0}S.f.lanza='apolo';S.f.apoloForm=1;S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,30);S.aff.natalie=Math.max(S.aff.natalie||0,28);S.aff.valentine=Math.max(S.aff.valentine||0,20);S.aff.felix=Math.max(S.aff.felix||0,22)}
  S.f.yvelCurada=1;S.f.casaNueva=1;S.f.eclTotalVisto=1;S.aff.odile=S.aff.odile||0;
  for(const k in S.f)if(/^(playa|eclTotal|solarOn|a9\w+|pu_.*|puN|puV)$/.test(k)&&k!=='a9')delete S.f[k];
  S.pot=Math.max(S.pot,3);heal();save();
}

// ---------- el consejo de guerra: a cada chica, la misión que mejor le sale
async function asignar(){
  const M=[
    {t:'Entrar a la casa de los Fenwick y seguir un rastro de ceniza que nadie ve',ok:'vanessa',why:'Vanessa huele la ceniza a tres calles. Lo hace desde que tiene seis años.'},
    {t:'Revisar un frasco de medicina que Odile dejó caer en el tejado',ok:'alice',why:'Alice cura desde chica. Si hay algo raro en ese frasco, lo va a ver.'},
    {t:'Leer los libros de cuentas del palacio, donde la Orden compra sus cosas',ok:'natalie',why:'Natalie se sabe de memoria cada ley del reino. Los libros de cuentas son leyes con números.'},
    {t:'Abrir una puerta de hielo que solo se abre con más hielo',ok:'mary',why:'Mary no abre el hielo. Le pide permiso.'}];
  const pool=['vanessa','alice','natalie','mary','melanie','stephanie','valentine'];let ok=0;
  for(const m of M){
    await N('Misión: '+m.t+'.');
    const opts=pool.slice().sort(()=>Math.random()-.5).slice(0,3);if(!opts.includes(m.ok))opts[Math.floor(Math.random()*3)]=m.ok;
    const i=await choose(opts.map(k=>'Enviar a '+CH[k].n.split(' ')[0]));
    if(opts[i]===m.ok){ok++;sfx('ok');await N(m.why)}
    else{sfx('bad');await say(opts[i],['...¿Yo? Bueno. Si tú lo dices.','No es lo mío, Drake. Pero lo intento.','Lo hago. Mal, pero lo hago.'][Math.floor(Math.random()*3)]);
      await say('natalie','Drake. Piensa un segundo. '+m.why)}}
  return ok}

// ---------- el rastro de ceniza (Vanessa huele, Cam elige)
async function rastro(){
  const R=[
    {t:'El vestíbulo. Tres puertas. Vanessa olfatea el aire con los ojos cerrados.',o:['La escalera: huele a cera de vela nueva','El comedor: huele a polvo de meses','El pasillo del servicio: huele a hierro y a algo dulce, quemado'],a:2,
      good:'«Ceniza dulce. Como pan quemado con azúcar.» Vanessa arruga la nariz. «Eso no es de esta casa.»'},
    {t:'El pasillo del servicio termina en una cocina fría. Dos salidas.',o:['El patio de atrás, donde se oye un perro','La escalera de las criadas, que sube al segundo piso'],a:1,
      good:'En el pasamanos de la escalera hay huellas grises. Dedos finos. De alguien que subió muchas veces apurada.'},
    {t:'El segundo piso. Un cuarto con la puerta abierta y uno cerrado con llave.',o:['El cuarto abierto: una cama de chica, ordenada como en un cuartel','El cuarto cerrado con llave, que huele a ceniza y a lavanda'],a:1,
      good:'Mary congela la cerradura. Vanessa la rompe con dos dedos. «Perdón. Mucha fuerza.»'},
    {t:'Adentro del cuarto, antes de acercarse a la cama, Vanessa le agarra el brazo.',o:['Abrir la ventana','Mirar el frasco en la mesa de luz','Despertar a la señora de la cama'],a:1,
      good:'Un frasquito vacío con un sello de cera negra. Un sol negro. La ceniza dulce sale de ahí.'}];
  let ok=0;
  for(const r of R){await N(r.t);const i=await choose(r.o);
    if(i===r.a){ok++;sfx('ok');await N(r.good)}
    else{sfx('bad');await say('vanessa',['Por ahí no, Drake. Ahí no hay nada. Sígueme a mí.','No. ¿No lo hueles? Claro que no lo hueles. Ven.','Tienes el olfato de una piedra. Por aquí.','No toques nada todavía.'][R.indexOf(r)]);await N(r.good)}}
  return ok}

// ---------- la cifra de la Orden (Natalie descifra, Cam elige)
async function cifra(){
  const C=[
    {t:'La primera línea del libro de cuentas dice «PCTFSWBUPSJP». Natalie: «Cada letra está corrida un lugar. La B es la A. La C es la B.»',o:['OBSERVATORIO','PRESENTACION','MONASTERIO'],a:0},
    {t:'La segunda línea: «DJFHP». Misma regla.',o:['CIEGO','DIGNO','FUEGO'],a:0},
    {t:'La tercera línea cambia de regla. «Dos lugares», dice Natalie. Dice: «NWPC PWGXC».',o:['LUNA LLENA','LUNA NUEVA','PURA LUNA'],a:1},
    {t:'La última línea, dos lugares otra vez: «XGPGPQ».',o:['VENENO','REMEDIO','VELERO'],a:0}];
  let ok=0;
  for(const c of C){await N(c.t);const ord=c.o.map((_,j)=>j).sort(()=>Math.random()-.5);
    const i=await choose(ord.map(j=>c.o[j]));
    if(ord[i]===c.a){ok++;sfx('ok')}else{sfx('bad');await say('natalie','No. Mira bien. Es «'+c.o[c.a]+'». Anota, Drake.')}}
  return ok}

// ---------- los espejos de Nyx: el reflejo verdadero
async function reflejos(){
  const R=[
    {t:'Cinco espejos. Cinco Cam. Uno solo es el reflejo verdadero; los otros son de Nyx.',o:['El de la lanza dorada y brillante, como nueva','El de la lanza negra con vetas de oro','El de la lanza rota, la de su padre'],a:1,good:'La lanza de Apolo. Negra con vetas de oro desde el examen final. El espejo se rompe en mil pedazos rosados.'},
    {t:'Otros tres espejos. Ahora cambian el pelo.',o:['Todo negro, sin marcas','Negro, con una raya blanca en un mechón','Blanco brillante, con ojos color sol'],a:1,good:'La raya blanca que le quedó del Black Sun. Mary la nota y sonríe sin querer. El espejo falso grita y se rompe.'},
    {t:'Los últimos tres. Ahora los Cam hablan.',o:['«Vine solo. Siempre vengo solo.»','«Vine con todas. No pienso irme sin Odile.»','«Vine por la revancha. Nada más.»'],a:1,good:'Stephanie se ríe en voz alta. «¡Ese! ¡Ese es el idiota de verdad!» El último espejo falso se apaga.'}];
  let ok=0;
  for(const r of R){await N(r.t);const ord=r.o.map((_,j)=>j).sort(()=>Math.random()-.5);
    const i=await choose(ord.map(j=>r.o[j]));
    if(ord[i]===r.a){ok++;sfx('ok');await N(r.good)}else{sfx('bad');shake();await say('nyx','(desde todos los espejos a la vez) Ay, Drake. Ni te conoces a ti mismo. Qué tierno.')}}
  return ok}

// ---------- palabras durante el duelo con Odile
async function palabrasOdile(){
  const R=[
    {t:'Odile retrocede un paso. Le tiembla la punta del estoque. La marca negra del cuello le late como un segundo corazón.',o:['«Sé lo de tu madre. Vinimos a ayudarla.»','«Pelea en serio, Fenwick.»','«Te voy a ganar, como en el examen.»'],a:0,good:'Odile abre mucho los ojos. «...¿Cómo sabes...?» La marca se apaga un segundo.'},
    {t:'«¡No necesito ayuda de nadie! ¡Y menos de ti!»',o:['«Ya sé. Por eso vine con siete más.»','«Entonces me voy.»','«Tienes razón. Perdón.»'],a:0,good:'Se le escapa una risa. Corta, rota, contra su voluntad. «...Idiota.»'},
    {t:'La voz del Maestro llena la sala: «Odile. Termina.» La marca se enciende de nuevo.',o:['Bajar la lanza','«Odile. Mírame a mí, no a él.»','Atacar antes de que ella ataque'],a:1,good:'Odile lo mira. Solo a él. Por un segundo, la marca negra pierde un borde.'}];
  let ok=0;
  for(const r of R){await N(r.t);const i=await choose(r.o);
    if(i===r.a){ok++;sfx('ok');await N(r.good)}else{sfx('bad');await say('odileO',['¡Cállate! ¡No sabes nada de mí!','¡Vete! ¡Vete antes de que...!','Lo siento. No puedo... parar.'][R.indexOf(r)])}}
  return ok}

// ---------- el puente de ceniza (plataformas)
const PUENTE_MAP=[
'#......................................................................................................#',
'#......................................................................................................#',
'#......................................................................................................#',
'#......................................................................................................#',
'#................................................................................................E.....#',
'#.....................................................................................3......A...E.....#',
'#................................................................................#######################',
'#.............................V..................................................#######################',
'#.........................########...........................................###########################',
'#..P....1...............w.########............2....^^...w.......M.........s..###########################',
'################...####################...###################........###################################',
'################...####################...###################........###################################',
];
const PLAT_PUENTE={id:'ppuente',pre:'pu_',theme:'tower',bg:'puente_ceniza',cls:'night',hud:'Velas apagadas',vflag:'puV',set:n=>{S.f.puN=n},foes:{w:'acolito9',s:'acolito9',A:'acolito9'},mr:40,map:PUENTE_MAP};

// =====================================================================
// ============================ ACTO 9 · historia =======================
// =====================================================================
function a9elegida(){const e=S.f.a8eleccion;return e&&e!=='todas'&&CH[e]?e:null}

// ---------- 0. La capa en el baúl
async function a9c0(){
  a9defaults();music('tension');
  await black(['ACTO 9',A9TITULO],'big',1);
  await black(['La mañana después del Baile de Primavera.','Los farolitos de papel siguen colgados en los jardines, mojados de rocío.','En la fila de la Clase de Honor, el asiento de Odile Fenwick lleva tres semanas vacío.'],'',1);
  await bg('despacho','');
  await N('El despacho de la directora Vale, a primera hora. Cam todavía tiene confeti del baile en el pelo. Lo llamaron sin decirle para qué.');
  await N('Junto a la ventana, de pie, con el abrigo negro abotonado hasta el cuello, está el inquisidor Voss.');
  await say('voss','Señor Drake. Siéntese.');
  await say('vale','Anoche, durante el baile, la guardia revisó los cuartos de los alumnos ausentes. Es la regla desde lo de Isa Vael.');
  await N('Voss deja algo sobre el escritorio. Una capa negra, doblada con un cuidado casi militar. En el pecho, bordado en hilo oscuro, un sol negro.');
  await say('voss','Estaba en el baúl de la señorita Fenwick. Debajo de su uniforme de gala. Planchada.');
  await say('cam','No.');
  await say('voss','Firmé una vez una mentira, señor Drake. No voy a firmar otra. Pero tampoco voy a cerrar los ojos. La casa de los Fenwick está cerrada desde hace un mes. Los criados se fueron. Nadie abre.');
  await say('vale','Usted la conoce. Compitió con ella. Ella le dejó una nota por debajo de la puerta de la torre cuando nadie más podía. ¿Le dijo algo? ¿Lo que sea?');
  await N('Cam piensa en la nota. «Yo no creo que hayas sido tú.» Letra prolija, apretada. Una sola línea.');
  const i=await choose(['«Odile no es de la Orden. No sé qué es esto, pero ella no.»','«Si está con ellos, alguien la obligó.»','No decir nada. Mirar la capa.']);
  if(i===0){S.f.a9fe=1;await say('voss','Ojalá tenga razón. Por los dos.')}
  if(i===1){S.f.a9obligada=1;await say('voss','Esa es una teoría. Las teorías necesitan pruebas. Usted lo sabe mejor que nadie.')}
  if(i===2){await N('Hay algo raro en la capa. En el cuello, por dentro, alguien cosió un parche de tela azul hielo. Torcido. A mano. Como quien quiere llevar puesto algo suyo debajo de algo ajeno.');S.f.a9parche=1}
  await say('vale','La Corona quiere declararla fugitiva mañana. Si aparece, la llevan a la capital. Y usted ya sabe lo que hace la capital con los que llevan un sol negro.');
  const el=a9elegida();
  await bg('corredor','');music('aula');
  if(el)await say(el,el==='stephanie'?'Drake. Estás pálido. ¿Qué te dijeron? ...No me mires así. Me preocupo porque soy tu... porque soy princesa. Eso.':'Cam. Saliste pálido. ¿Qué pasó?');
  else await say('stephanie','¡Drake! Saliste del despacho con cara de funeral. ¿Qué pasó? ¿Te expulsaron? ¿Nos expulsaron? ¡Habla!');
  await say('cam','Nada. Asuntos de familia.');
  await N('Es la misma frase que estaba escrita en la tarjeta del asiento vacío de Odile. Cam no se da cuenta de que la repite.');
  hideText();save();
}

// ---------- 1. En el tejado
async function a9c1(){
  await bg('azotea','noche');music('orden');
  await N('Esa noche. Cam no puede dormir. Sube al tejado más alto de la Academia, el que da a los jardines, donde nadie sube.');
  await N('Ya hay alguien ahí.');
  await splash('odileO','La cuarta de la Orden');
  await N('Capa negra. Máscara blanca de porcelana en la mano, no en la cara. Una trenza larga, azul hielo, que el viento mueve como una bandera.');
  await say('odileO','...Llegas tarde. Digo. Llegas. No te estaba esperando. Estoy mirando la luna.');
  await say('cam','Odile.');
  await say('odileO','No digas mi nombre así. Como si te importara.');
  await say('cam','Encontraron tu capa en el baúl.');
  await say('odileO','Ya sé. La dejé ahí a propósito. Para que dejaran de buscarme en la Academia y me buscaran en la capital. Soy más lista que el inquisidor. Y que tú.');
  const i=await choose(['«¿Por qué estás con ellos?»','«Me debes una revancha. Vine a cobrarla.»','Acercarse despacio, sin decir nada']);
  if(i===0){await say('odileO','Porque quiero. Porque me pagan bien. Porque me aburría la Clase de Honor. Elige la que te guste.');await N('Ninguna de las tres suena a verdad. Las dice demasiado rápido.')}
  if(i===1){aff('odile',3);await say('odileO','...Esa me la debes tú a mí. No te confundas.');await N('Por un segundo, casi sonríe. Después se acuerda de que no tiene que sonreír.')}
  if(i===2){aff('odile',2);await say('odileO','No te acerques. Lo digo en serio, Drake. Si das un paso más, te...');await N('No termina la frase. Cam da el paso. Ella no hace nada. Solo se tapa el cuello con la mano.')}
  await N('Debajo de la mano, en el cuello, asoma una marca. Un círculo negro con rayos, como un sol quemado sobre la piel. Late. Como si tuviera pulso propio.');
  await say('cam','¿Qué tienes en el cuello?');
  await say('odileO','Nada. Un tatuaje. Es de moda en la Orden. No es de tu incumbencia.');
  await say('odileO','Vine a decirte una sola cosa, y me voy. No me busques. Ni tú, ni tus siete novias, ni el inquisidor. Si me buscas, lo vas a empeorar todo.');
  await say('odileO','...No es que me importe lo que te pase. Es que quiero ganarte yo. Nadie más. ¿Entendido?');
  await N('Se pone la máscara. Salta del tejado a la oscuridad del jardín y desaparece. Algo pequeño cae rodando por las tejas y se detiene a los pies de Cam.');
  sfx('tap');
  await N('Un frasquito de vidrio, vacío. Con un sello de cera negra y una etiqueta escrita con la letra prolija de Odile: «Mamá. Dosis de la luna llena.»');
  S.f.a9frasco=1;
  music('tension');
  await N('Detrás de Cam, la puerta del tejado chirría. No una vez. Siete.');
  await say('stephanie','...No es lo que parece. No te seguimos. Estábamos tomando aire. Las siete. En fila. Detrás de la puerta.');
  await say('vanessa','Te seguimos. Desde el despacho de Vale. Tienes cara de que te van a hacer algo y no tienes cara de pedir ayuda. Conozco esa cara. Es la de la semana del tribunal.');
  await say('melanie','La última vez fuiste solo a una mazmorra y volviste con el pelo blanco. No otra vez.');
  await say('valentine','Además, prometido, una de nosotras acaba de saltar de un tejado con capa de villana. Eso es asunto de todas.');
  await say('cam','Ella dijo que no la busque.');
  await say('natalie','Ella dejó caer un frasco con una etiqueta escrita a mano justo a tus pies, Drake. Desde un tejado. Odile Fenwick no deja caer nada por accidente.');
  await say('mary','Eso no es un «no me busques». Eso es un «por favor».');
  await N('Cam mira el frasco. Mira a las siete. En los días del tribunal, la soledad le dio una corona. Esta vez no la quiere.');
  const j=await choose(['«Está bien. Esta vez vamos juntos.»','«Es peligroso. Pero no las voy a poder parar, ¿no?»','«Gracias.»']);
  if(j===0)for(const k of ['mary','vanessa','alice','melanie','stephanie','natalie','valentine'])S.aff[k]=(S.aff[k]||0)+2;
  if(j===1)await say('alice','No. No vas a poder. Que la Luz te dé paciencia.');
  if(j===2)await say('alice','...Así de simple. Una palabra. ¿Ves que no era tan difícil?');
  hideText();save();
}

// ---------- 2. El consejo de guerra
async function a9c2(){
  await bg('biblioteca','');music('natalie');
  await N('A la mañana siguiente, la biblioteca de la Academia, cerrada por «inventario». Natalie consiguió la llave. Nadie pregunta cómo.');
  await N('Sobre la mesa larga: la capa de la Orden, el frasquito de Odile, un mapa del reino, el cuaderno de Stephanie y tres tazas de té negro que nadie quiere.');
  await say('natalie','Orden del día. Uno: dónde está la guarida de la Orden. Dos: por qué Odile está ahí. Tres: cómo la sacamos sin que nos maten. Drake, tú repartes.');
  await say('cam','¿Yo?');
  await say('natalie','Tú nos conoces a todas. Mejor que nosotras entre nosotras. Eso es útil, por fin.');
  const ok=await asignar();S.f.a9plan=ok;
  if(ok>=4)await say('natalie','Cuatro de cuatro. Drake. Me estás empezando a preocupar. Eso fue casi inteligente.');
  else if(ok>=2)await say('natalie','Sirve. Corregimos lo demás sobre la marcha.');
  else await say('natalie','...Está bien. Yo reparto. Tú sostén el té.');
  await say('stephanie','¿Y Melanie, Valentine y yo qué hacemos?');
  await say('melanie','Lo que mejor sabemos. Cuando lo encontremos, pelear.');
  await say('valentine','Me gusta este equipo.');
  await say('stephanie','¡Eso no es un trabajo! ¡Yo también quiero misión!');
  await say('natalie','Tú vienes conmigo, hermana. Al archivo del palacio. Tú entras sin permiso a todas partes. Es tu gran talento.');
  await say('stephanie','...Eso es verdad. Me ofende. Pero es verdad.');
  if(ok>=3)toast('El plan quedó bien armado: las chicas pelean mejor en este acto',3000);
  hideText();save();
}

// ---------- 3. La casa de los Fenwick
async function a9c3(){
  await bg(a9bg('mansion_fenwick','salon'),'');music('misterio');
  await N('La ciudad alta. La casa de los Fenwick es grande, de piedra clara y ventanas altas, con un jardín de rosales blancos que hace semanas nadie poda.');
  await N('La puerta principal está cerrada. La de servicio, no. Vanessa entra primero, sin pedir permiso. Mary detrás. Cam al final.');
  await say('vanessa','Huele a cerrado. A polvo, a flores secas. Y a otra cosa. Déjame pensar.');
  await say('mary','(bajito) Tengo miedo de encontrarla aquí. Y tengo miedo de no encontrarla.');
  const ok=await rastro();S.f.a9rastro=ok;if(ok>=3)aff('vanessa',3);
  music('triste');
  await N('En la cama, una mujer muy delgada, de unos cuarenta años, con el pelo del mismo azul hielo que Odile, pero opaco, como escarcha vieja. Tiene la piel gris. No gris de pálida. Gris de ceniza.');
  await splash('corinne','La madre de Odile');
  await say('corinne','...¿Odile? ¿Volviste, hija?');
  await say('mary','No, señora. Somos compañeros de Odile. De la Academia.');
  await say('corinne','Ah. Compañeros. Ella nunca trae compañeros. Dice que la Clase de Honor no tiene tiempo para amigos. Miente. Le da vergüenza la casa. Que me vean así.');
  await say('corinne','Hace un año me dio la fiebre gris. Los médicos de la ciudad alta no sabían qué era. Mi hija dejó de dormir buscando una cura. Y un día llegó con unos señores amables, de máscara blanca. Me trajeron esto.');
  await N('Señala la mesa de luz. Una fila de frasquitos vacíos, todos con el sol negro en el sello.');
  await say('corinne','Una dosis cada luna llena. Y mi Odile trabaja para ellos, para pagarla. No me dice en qué. Vuelve con las manos frías. Más frías que de costumbre.');
  await say('corinne','La última luna llena no vino. Y no me queda ninguna.');
  await N('Vanessa toma un frasco vacío. Lo huele. Arruga la cara.');
  await say('vanessa','Drake. Esto no huele a medicina.');
  const i=await choose(['«Señora, la vamos a ayudar. Y a Odile también.»','«¿Odile le habló alguna vez de la marca del cuello?»','Arroparla con la manta, que se le cayó al piso']);
  if(i===0)await say('corinne','...Gracias. Dígale que no se enoje. Que le preparé su dulce de higos. Está en la cocina. Hace un mes.');
  if(i===1){S.f.a9marca=1;await say('corinne','¿Marca? No. Pero desde que trabaja para ellos, a veces se queda quieta en medio de una frase. Como si alguien la llamara desde lejos.')}
  if(i===2){aff('odile',2);await say('corinne','Eres amable. Odile me habló de un chico amable. Que pelea con una lanza. Me dijo que era insoportable. Lo dijo sonriendo.')}
  hideText();save();
}

// ---------- 4. La capilla: el frasco
async function a9c4(){
  await bg('capilla','gold');music('catedral');
  await N('La capilla de la Academia, esa tarde. Alice tiene el frasco de Odile y los vacíos de la señora Fenwick alineados sobre el altar, como velas apagadas.');
  await N('Moja la punta de un dedo en el último resto gris del frasco. Reza bajito. La luz de su mano se pone de color ceniza, y después negra.');
  await say('alice','...No.');
  await say('alice','Cam. Esto no es una medicina. Es ceniza de la Grieta, mezclada con miel para que no se note. Es lo mismo que enfermó a tu hermana. Solo que en una cantidad muy precisa.');
  await say('cam','¿Precisa para qué?');
  await say('alice','Para que la señora no se muera. Y para que no se cure nunca. Una dosis por luna llena. Si la dosis falta, empeora. Si la toma, sigue igual. Para siempre.');
  await N('Nadie dice nada. Mary aprieta los puños y el agua bendita de la pila se congela sola.');
  await say('vanessa','No la están curando. La están usando de correa.');
  await say('alice','Puedo limpiarle un poco la sangre. No curarla. Para curarla, haría falta el antídoto. Y el antídoto lo tiene quien hizo el veneno.');
  await say('alice','Ayúdame. Necesito que tu luz y la mía suenen juntas. Como una campana. Si desafino, se apaga.');
  const r=await pulseGame({tip:'Toca cuando el anillo coincida: tu luz y la de Alice, al mismo tiempo',rounds:5,speed:1450,step:120,label:n=>['Primera nota','La luz de Alice','La luz de Cam','Las dos juntas','Amén'][n]});
  S.f.a9plegaria=r.hits;
  if(r.hits>=4){aff('alice',4);await N('Esa noche, en la casa de los Fenwick, Lady Corinne abre los ojos y pide té. Es la primera vez en un mes que pide algo.')}
  else await N('La luz tiembla y se apaga dos veces. Alice no se rinde. Esa noche, en la casa de los Fenwick, Lady Corinne duerme sin toser.');
  await say('alice','Tenemos una semana, quizás menos. Después hace falta el antídoto. Sí o sí.');
  hideText();save();
}

// ---------- 5. El archivo del palacio: la cifra
async function a9c5(){
  await bg('biblioteca_real','');music('palacio');
  await N('El archivo del Palacio Real, de noche. Stephanie abrió la puerta con una horquilla y una sonrisa. Natalie trae una vela y un cuaderno. Cam carga los libros. Mucho.');
  await say('stephanie','Si papá pregunta, estamos estudiando. Que es verdad. Estudiamos un delito.');
  await say('natalie','La Orden necesita cosas. Ceniza, cera negra, miel, porcelana para las máscaras. Todo eso se compra. Y todo lo que se compra en Solmira paga impuestos. Hasta el mal paga impuestos.');
  await N('Tres horas después, Natalie encuentra un libro de cuentas de un comerciante de miel. Las últimas páginas están escritas en letras que no forman palabras.');
  await say('natalie','Una cifra. Vieja, de colegio. Cada letra corrida unos lugares. Drake, lee conmigo. Stephanie, vigila la puerta.');
  await say('stephanie','¡Siempre me toca vigilar!');
  const ok=await cifra();S.f.a9cifra=ok;
  if(ok>=3){aff('natalie',3);await say('natalie','«Observatorio Ciego. Luna nueva. Veneno.» Drake, lees cifras mejor que yo a tu edad. No se lo digas a nadie.')}
  else await say('natalie','«Observatorio Ciego. Luna nueva. Veneno.» Está bien, lo terminé yo. Pero sostuviste la vela muy bien.');
  await say('stephanie','¿El Observatorio Ciego? ¡Ese es el que cerraron cuando éramos chicas! El del telescopio gigante en la colina del norte. Papá dice que ahí miraban los eclipses antes de la Noche de Ceniza.');
  await say('natalie','Y la luna nueva es en dos noches. Si algo pasa en la Orden, pasa ese día.');
  await N('Un ruido en el pasillo. Pasos de guardia. Stephanie apaga la vela de un soplido.');
  await say('stephanie','(en la oscuridad, susurrando) Drake. Me estás pisando el vestido. Y me gusta. Digo. Me molesta. Sal.');
  hideText();save();
}

// ---------- 6. La noche antes
async function a9c6(){
  await bg('fogata','night');music('alba');
  await N('Dos noches después. Un bosque de pinos al pie de la colina norte. Desde ahí se ve la cúpula del Observatorio Ciego, negra contra el cielo sin luna.');
  await N('Felix trajo los caballos, una canasta de pan y la cara de alguien que no fue invitado pero vino igual.');
  await say('felix','Yo me quedo con los caballos. Si en una hora no vuelven, voy a buscar al inquisidor. Si en dos horas no vuelven, voy a buscar a la directora. Si en tres horas no vuelven, me como todo el pan.');
  await say('melanie','Felix. Gracias.');
  await say('felix','No me agradezcas, Ashcroft. Me da miedo cuando eres amable.');
  await N('Ocho alrededor de una fogata chica, para que no se vea desde arriba. Nadie tiene ganas de dormir.');
  await N('¿Con quién se sienta Cam antes de subir?');
  const ks=['mary','vanessa','alice','melanie','stephanie','natalie','valentine'];
  const j=await choose(ks.map(k=>CH[k].n));const k=ks[j];S.f.a9fogata=k;
  const L={mary:['Mary le da un copo de hielo que no se derrite. «Para que tengas algo frío en el bolsillo cuando te enojes allá adentro. Te enojas mucho.»','Te dibujé uno chiquito. Con tu raya blanca.'],
    vanessa:['Vanessa se le sienta al lado y le apoya la cabeza en el hombro, mirando el fuego. «No me mires. Estoy pensando en cómo morder a un tipo que se llama Vesper.»','Si alguien la tocó, me lo dices. Solo eso.'],
    alice:['Alice le pone en el cuello un rosario de cuentas blancas. «No es para que reces. Es para que te acuerdes de que alguien está rezando.»','Vuelve. Con ella. Es lo único que le pedí a la Luz hoy.'],
    melanie:['Melanie le revisa la lanza, la correa, las botas, el codo. Todo dos veces. «Codo arriba.»','Si te caes allá arriba, yo te levanto. Como en la arena.'],
    stephanie:['Stephanie le da una cinta rosa. «Átatela en la lanza. Es de la suerte. No la compré para ti. La tenía. De casualidad. En el bolsillo.»','Y vuelve, que no terminé el cuaderno.'],
    natalie:['Natalie le cuenta, muy bajito, que de chica le tenía miedo a la oscuridad. «Por eso me visto de negro. Para que la oscuridad crea que soy de su bando.»','Esta noche, Drake, somos su bando. Y vamos a ganar.'],
    valentine:['Valentine le acomoda el cuello de la chaqueta, como en el patio. «En mi reino, antes de una batalla, la prometida le dice al prometido algo bonito.»','Esto: si no vuelves, me caso con Felix por despecho. Así que vuelve.']};
  await N(L[k][0]);await say(k,L[k][1]);aff(k,5);
  await N('A medianoche apagan el fuego. Suben.');
  hideText();save();
}

// ---------- 7. La puerta del Observatorio: Thane
async function a9c7(){
  await bg(a9bg('observatorio','torre'),'night');music('orden');
  const mem=escenaFondo(a9bg('observatorio','torre'),{parts:'ash',nParts:70,look:[[640,420,1.05],[640,300,1.35],[640,200,1.6],[640,360,1.08]],glow:[{p:[640,180],r:180,col:'170,120,255',a:.3,from:1}],flash:[2],tint:ph=>ph<1?'rgba(20,10,50,.18)':'rgba(140,90,255,.05)'});
  await black(['El Observatorio Ciego. Una cúpula de bronce cubierta de musgo, con una rendija larga abierta hacia el cielo.','Por la rendija asoma el telescopio gigante. Le cambiaron el lente: ahora es negro, liso, como un ojo sin párpado.','Debajo, en la puerta de hierro, una docena de acólitos con capas grises. Y un muchacho enorme, con un martillo nuevo.']);
  await mem.stop();
  await bg(a9bg('observatorio','torre'),'night');
  await say('thane','Ah. Eres tú. Otra vez.');
  await say('thane','Esta vez traje martillo nuevo. El otro me lo quitaron de evidencia. Muy maleducados en tu tribunal.');
  await say('thane','Y tú esta vez trajiste... muchas chicas. Qué fastidio. Le dije al Maestro que esto iba a pasar.');
  heal();save();
  const ALLY_BONUS=(S.f.a9plan||0)>=3?.92:1;
  await fightUntilWin({foe:'acolito9',allies:['melanie','valentine'],hpMul:1.8,atkMul:1.1*ALLY_BONUS,music:'combate7',intro:'¡Los acólitos de ceniza levantan las varas!',endText:'Los acólitos retroceden hasta la puerta, cubiertos de escarcha y de golpes.'},'Un acólito lo tira al barro. Valentine le da la mano. «Arriba, prometido. No me hagas quedar mal.»');
  gainExp(100,'Acólitos de ceniza');
  heal();save();
  await fightUntilWin({foe:'thane9',allies:['melanie','valentine'],mercy:1,hpMul:1.7,atkMul:1.08*ALLY_BONUS,music:'jefe7',intro:'¡Thane Holloway levanta el martillo nuevo!',rule:'Melanie y Valentine pelean a tu lado. Esta vez, Thane está solo.',endText:'El martillo nuevo de Thane se parte en dos contra el estoque de Melanie y los abanicos de Valentine.'},'Thane lo levanta del cuello como a un gato. Melanie le clava la espada de plano en la espalda. «¡Suéltalo!» Lo suelta.');
  gainExp(240,'Thane Holloway');
  await say('thane','(sentado en el piso, mirando el martillo roto) ...Otra vez. Dos martillos en un mes. El herrero me va a cobrar.');
  await say('melanie','Ve, Drake. Nosotras lo cuidamos. Que no se levante.');
  await say('thane','No me iba a levantar. Estoy cansado. Ella... la de la trenza... siempre me guardaba el pan del desayuno. Para que lo sepan.');
  await say('valentine','Ve. Y vuelve con ella, prometido. Quiero conocer a mi competencia.');
  hideText();save();
}

// ---------- 8. La galería de espejos: Nyx
async function a9c8(){
  await bg('espejos','night');music('misterio');
  await N('Adentro, un pasillo largo y curvo, todo de espejos. Antes los usaban para llevar la luz de las estrellas hasta el telescopio. Ahora cada espejo muestra a alguien distinto.');
  await N('Mary y Stephanie van con Cam. Mary toca un espejo y se le congela la mano encima. Stephanie le pone fuego y se desempaña.');
  await say('nyx','(desde todos los espejos a la vez) ¡Ay! ¡Volvió el gatito! Y esta vez trajo dos gatitas. Una de hielo y una de fuego. Qué combinación tan peligrosa para los espejos.');
  await say('stephanie','¡Sal de ahí, cobarde!');
  await say('nyx','No. Juguemos. Si me encuentras, me rindo. Si no, te quedas aquí para siempre mirándote. Hay peores destinos. Tienes una cara linda.');
  const ok=await reflejos();S.f.a9reflejos=ok;
  heal();save();
  await fightUntilWin({foe:'nyx9',allies:['mary','stephanie'],mercy:1,hpMul:2.1,atkMul:(ok>=2?1.35:1.45)*((S.f.a9plan||0)>=3?.92:1),music:'combate7',intro:'¡Nyx Sorrel sale de todos los espejos a la vez!',rule:ok>=2?'Encontraste tus reflejos: a Nyx le cuesta esconderse.':'Los espejos te confundieron: Nyx pega más fuerte.',endText:'Los espejos se rompen todos al mismo tiempo. Nyx queda sentada en el piso, en medio de los vidrios, con el pelo lleno de escarcha y una quemadura de princesa en la capa.'},'Una Nyx falsa lo abraza por la espalda y le susurra algo feo al oído. Mary la congela. «Levántate, Cam. Esa no era yo.»');
  gainExp(220,'Nyx Sorrel');
  await say('nyx','Uf. Bueno. Me rindo. Lo prometí. Yo cumplo mis promesas. A veces.');
  await say('nyx','Te voy a decir algo gratis, gatito, porque estoy de buen humor y tengo vidrio en el pelo. La de la trenza no está con nosotros porque quiera. Nadie le pregunta a Odile si quiere. Pregúntale a su cuello.');
  await say('mary','Ve, Cam. La vigilamos nosotras. Si se mueve, la convierto en una escultura.');
  await say('stephanie','Y si la escultura se mueve, la derrito. ¡Ve!');
  hideText();save();
}

// ---------- 9. El puente de ceniza: Vesper
async function a9c9(){
  await bg(a9bg('puente_ceniza','torre'),'night');music('tension');
  await N('Al final de los espejos, un abismo. El viejo pozo de la cúpula, sin fondo. Lo cruza un puente angosto, hecho con vigas de hierro negro y ceniza endurecida. A los costados flotan velas grises.');
  await N('Vanessa y Natalie llegan corriendo por el pasillo de atrás. Dieron la vuelta por las escaleras del servicio, como dijo el plan.');
  await say('natalie','Las velas, Drake. Mantienen el puente en pie y avisan a los de arriba. Si apagas tres, el puente se cae detrás de nosotros y nadie nos sigue.');
  await say('vanessa','Tú corres. Nosotras te seguimos por las vigas de abajo. Somos más livianas. Bueno, Natalie es más liviana. Yo soy más rápida.');
  toast('Cruza el puente de ceniza. ◀ ▶ para moverte, ⤒ para saltar',4200);
  heal();save();
  await platformer({
    fight:async k=>{bgEl.style.backgroundImage=`url(assets/${a9bg('puente_ceniza','torre')}.jpg)`;bgEl.className='night';const ok=await battle({foe:k,music:'combate7',allies:['vanessa','natalie']});if(!ok){heal();await N('Un acólito lo empuja hacia el borde. Una mano pálida lo agarra del tobillo. «Te tengo», dice Vanessa desde la viga de abajo. «No mires para abajo. En serio, no mires.»');hideText()}return ok},
    pick:async n=>{await bg(a9bg('puente_ceniza','torre'),'night');
      if(n===1)await N('Cam apaga la primera vela con la mano. Quema. El puente cruje detrás, pero aguanta.');
      if(n===2)await N('La segunda vela. Junto a ella hay un pañuelo azul hielo, bordado con una F. Cam lo guarda en el bolsillo.');
      if(n===3)await N('La tercera vela se apaga. Detrás, el puente se desarma en una lluvia de ceniza. Ya nadie puede seguirlos. Ni ellos pueden volver por ahí.');
      if(n===2)S.f.a9panuelo=1;
      hideText()},
    v:async()=>{await N('En una viga hay una lonchera de lata con un pan adentro y una nota: «Para Thane. No te lo comas todo de una vez. O.» Cam la deja donde está.');hideText()}
  },PLAT_PUENTE);
  await bg(a9bg('puente_ceniza','torre'),'night');music('jefe7');
  await N('Del otro lado del puente, sentado en la escalera que sube a la cúpula, alguien lo estaba esperando. Una venda en la frente. Una sonrisa torcida.');
  await say('vesper','El campeón. Con equipo. Qué decepción, Drake. Te prefería solo. Solo eras interesante.');
  await say('vanessa','(saltando a la escalera, con los colmillos afuera) Así que tú eres Vesper. El que mató a una chica de quince años por la espalda.');
  await say('vesper','Diecisiete. Y fue por delante. Ella me vio la cara. No tuve opción.');
  await say('natalie','Siempre hay opción. Para eso existen los tribunales. Y para los que no van a los tribunales... existimos nosotras.');
  heal();save();
  await fightUntilWin({foe:'vesper9',allies:['vanessa','natalie'],mercy:1,hpMul:2.1,atkMul:1.35*((S.f.a9plan||0)>=3?.92:1),music:'jefe7',intro:'¡Vesper Lark llena la escalera de rayos negros!',rule:'Vanessa y Natalie pelean a tu lado. Vesper ya no te encuentra solo.',endText:'Vesper cae de rodillas en la escalera. La llama negra de Natalie y los colmillos de Vanessa le apagaron los rayos uno por uno.'},'Un rayo negro le pega de lleno. Natalie se pone delante con el velo de ceniza. «Arriba, Drake. No le des el gusto.»');
  gainExp(260,'Vesper Lark');
  await say('vesper','(riéndose, en el piso) Igual llegaste tarde, Drake. Ella ya está arriba. Con él. Y él no necesita que ganes. Necesita que llegues.');
  await say('vanessa','¿Qué quiere decir eso?');
  await say('vesper','Pregúntale al telescopio.');
  await say('natalie','Ve, Drake. Lo atamos y subimos. Alice está en el laboratorio, al costado de la cúpula. Pasa por ahí primero.');
  hideText();save();
}

// ---------- 10. El laboratorio: el antídoto
async function a9c10(){
  await bg(a9bg('laboratorio','archivo'),'night');music('misterio');
  await N('El laboratorio del observatorio. Mesas largas, alambiques, frascos con soles negros. Alice ya está adentro. Entró por la ventana, con la falda rota y una cara de enojo que Cam nunca le vio.');
  await say('alice','Cam. Mira esto. Mira cuántos.');
  await N('Una pared entera de estantes. Cientos de frascos con nombres y fechas. Familias de toda Solmira. Todas con «dosis de la luna llena».');
  await say('alice','No es solo la madre de Odile. Son cientos. Así consigue gente la Orden. No con oro. Con miedo.');
  await say('alice','El antídoto tiene que estar aquí. Si lo hicieron, lo guardaron. Nadie hace un veneno sin guardar la cura. Ayúdame a buscarlo.');
  const ok=await quiz([
    {q:'Tres cajones con candado. ¿Cuál abrimos? Uno dice «Ceniza», otro «Miel», otro «Luz».',o:['El de la Luz','El de la Ceniza','El de la Miel'],a:0,good:'Claro. La cura de la ceniza es la luz. Por eso lo guardaron con candado doble.',bad:'No... ese es para hacer más veneno. El otro.'},
    {q:'Adentro, frascos de tres colores. Dorado, gris, blanco. ¿Cuál?',o:['El gris','El blanco','El dorado'],a:2,good:'Dorado, como tu luz. Huele a sol. Es este.',bad:'Ese no. Mira el color. ¿Qué color tiene la luz de tu lanza?'},
    {q:'¿Cuántos nos llevamos?',o:['Uno, para la madre de Odile','Todos los que podamos cargar','Ninguno: los rompemos para que no los usen'],a:1,good:'Todos. Y mañana Natalie le entrega la lista de familias al inquisidor. Uno por uno.',bad:'Cam. Hay cientos de familias en esa pared. Todos los que podamos.'}],'alice');
  S.f.a9antidoto=1;if(ok>=2)aff('alice',3);
  await N('Alice llena una bolsa de cuero con frascos dorados. Después se queda quieta, mirando la escalera de caracol que sube a la cúpula.');
  await say('alice','Arriba está ella. Ve tú. Solo tú.');
  await say('cam','Pensé que esta vez íbamos juntos.');
  await say('alice','Vinimos juntos. Te trajimos hasta la puerta, que es lo difícil. Pero lo que haya entre tú y ella... eso no es de nosotras. Eso es de ustedes dos.');
  await say('alice','Y Cam. Si tienes que pelear con ella, no le pegues en la cara. Es muy bonita. Me cae mal por eso. Pero es muy bonita.');
  heal();S.pot=Math.max(S.pot,3);save();
  toast('Alice te curó y te dio pociones',2400);
  hideText();save();
}

// ---------- 11. La cúpula: Odile
async function a9c11(){
  await bg(a9bg('santuario','orden_reunida'),'night');music('orden');
  await N('La cúpula del Observatorio Ciego. Redonda, enorme. En el centro, el telescopio gigante apunta al cielo sin luna. Su lente negro brilla con un reflejo morado, aunque no hay ninguna luz que reflejar.');
  await N('Debajo del telescopio, en un círculo de velas grises, alguien espera de pie, con el estoque desenvainado y la máscara puesta.');
  await say('odileO','Te dije que no me buscaras.');
  await say('cam','Dejaste caer el frasco a mis pies.');
  await say('odileO','...Se me cayó. Tengo las manos frías. Se me caen las cosas.');
  await N('Una voz tranquila llena la cúpula. Viene de todas partes y de ninguna.');
  await say('erebo','Odile. Él vino. Como dijiste que vendría. Ahora termina lo que empezaste en el examen.');
  await N('La marca del cuello de Odile se enciende. Negra, con bordes morados. Odile se dobla un segundo, como si le hubieran tirado de una cadena. Después levanta el estoque.');
  await say('odileO','(con los dientes apretados) Lo siento, Drake. No es personal. ...Sí es personal. Pero no así.');
  heal();save();
  await fightUntilWin({foe:'odile9',mercy:1,endAt:.5,hpMul:1,atkMul:1,music:'jefe7',noWard:true,intro:'¡Odile Fenwick ataca con la Marca del Sol Negro encendida!',rule:'Pelea solo. Lo que sea esto, es entre ustedes dos.',endText:'Odile retrocede. Le tiembla el estoque. La marca le late en el cuello.'},'Odile le pone la punta del estoque en la garganta. No empuja. «Vete. Por favor. Vete.» Cam se levanta. No se va.');
  hideText();
  const ok=await palabrasOdile();S.f.a9palabras=ok;
  if(ok>=2)toast('Tus palabras debilitaron la marca: Odile pega menos fuerte',2800);
  heal();save();
  await fightUntilWin({foe:'odile9',mercy:1,hpMul:.85,atkMul:ok>=3?.85:ok>=2?.92:1,music:'jefe7',intro:'¡La marca obliga a Odile a seguir peleando!',rule:ok>=2?'Odile pelea contra la marca más que contra ti.':'La marca manda. Odile no puede parar.',endText:'El estoque de Odile cae al piso y se parte en dos pedazos de hielo.'},'Cam cae. Odile grita, y no es un grito de batalla. Cam se levanta.');
  gainExp(320,'Odile Fenwick');
  // romper la marca: escena especial
  music('total');
  await N('Odile cae de rodillas. Se agarra el cuello con las dos manos. La marca negra se le está extendiendo hacia la cara, como raíces.');
  await say('odileO','¡No me toques! ¡Si me tocas, te la paso! ¡Así funciona! ¡Por eso nadie...!');
  const i=await choose(['Abrazarla igual','Poner la mano sobre la marca y encender el Eclipse','«Mírame. Respira conmigo.»']);
  S.f.a9abrazo=i;
  flash();sfx('eclipse');
  const mem=escenaFondo(a9bg('marca_rota','eclipse_total'),{parts:'gold',nParts:110,crack:1,
    look:[[640,360,1.05],[640,320,1.3],[600,260,1.55],[640,330,1.15],[640,360,1.02]],rays:{p:[640,240],from:2},flash:[2,4],shake:[1,2],
    glow:[{p:[640,260],r:240,col:'255,220,140',a:.5,from:2},{p:[640,300],r:160,col:'190,225,255',a:.35,from:3}],tint:ph=>ph<2?'rgba(60,20,90,.18)':'rgba(255,230,180,.06)'});
  await black([i===0?'Cam la abraza. La marca le quema el pecho a través de la chaqueta, como un hierro al rojo. No la suelta.':i===1?'Cam pone la mano sobre la marca. Le arde hasta el codo. No la saca.':'Cam se arrodilla frente a ella. Le toma la cara. «Mírame.» Odile lo mira. Respiran juntos. Una vez. Dos.',
    'La raya blanca de su pelo se enciende. Después todo el pelo. Los ojos se le ponen color sol. El Black Sun despierta, pero esta vez no nace de la soledad.',
    'Nace de lo contrario.',
    'La luz entra por la marca como agua por una grieta. El sol negro del cuello de Odile se llena de oro, se agrieta, y se rompe en pedazos que flotan y se apagan en el aire.',
    'Odile respira. Hondo. Por primera vez en un año, nadie le tira de la cadena.']);
  await mem.stop();
  S.f.a9libre=1;aff('odile',10);save();
  await bg(a9bg('santuario','orden_reunida'),'night');music('triste');
  await say('odileO','...Se fue. No la siento. No siento a nadie tirando.');
  await say('odileO','Idiota. Idiota, idiota, idiota. Podías haberte quemado entero. ¿Sabes lo que me habría...?');
  await N('No termina. Se le quiebra la voz. Le pega un puñetazo en el pecho, débil. Después apoya la frente ahí mismo, donde le pegó, y se queda quieta.');
  await say('odileO','...No llores tú. Que si lloras tú, lloro yo. Y yo no lloro.');
  hideText();save();
}

// ---------- 12. El Maestro: la trampa
async function a9c12(){
  await bg(a9bg('santuario','orden_reunida'),'night');music('orden');
  await N('Un aplauso. Lento. Uno, dos, tres. En lo alto del telescopio, sentado sobre el tubo de bronce como sobre un trono, está el hombre de la máscara de porcelana rajada de oro.');
  await splash('erebo','El Maestro de la Orden Darkness');
  await say('erebo','Hermoso. De verdad. Hace diez años vi a otro Drake brillar así. Tu padre. En la Grieta.');
  await say('odileO','(levantándose, temblando de rabia) Me prometió que la iba a curar. Me prometió que si obedecía, mi madre...');
  await say('erebo','Tu madre estaba sana, Odile, hasta el día que yo decidí que no lo estuviera. La fiebre gris es mía. La cura también. Así se arma un buen alumno: primero el problema. Después la solución. Después la obediencia.');
  await N('Odile se queda blanca. Cam siente que la mano de ella le aprieta el brazo hasta hacerle daño.');
  await say('cam','Ya no la tienes. Ni a ella ni a su madre. Tenemos el antídoto.');
  await say('erebo','Llévatelo. Llévate a la chica. Llévate los frascos. Nunca me importaron.');
  await say('erebo','Odile era una carnada, Drake. Un anzuelo con trenza. Lo que yo necesitaba era la luz de un Drake, encendida de verdad, dentro de esta cúpula, debajo de este lente. Y no se enciende con la soledad. La soledad la viste en el examen: oscura, fría. Se enciende con esto. Con el cariño. Con un chico rompiendo una cadena por una chica.');
  flash();sfx('big');shake();
  await N('Arriba, el lente negro del telescopio brilla. Ya no morado. DORADO. Toda la luz que salió del Eclipse de Cam está ahí adentro, atrapada, dando vueltas como un pez en una pecera.');
  await say('erebo','Gracias. Ahora el sol negro tiene con qué encenderse.');
  await N('La cúpula tiembla. Las paredes se rajan. El Maestro se levanta, saluda con una reverencia de profesor y se deja caer hacia atrás, a la oscuridad. Desaparece antes de tocar el piso.');
  music('combate7');
  await say('odileO','¡Se viene abajo! ¡Por la escalera! ¡Corre, Drake! ¡Y no me sueltes la mano! ...No es por nada. Es que no veo bien.');
  const r=await pulseGame({tip:'¡Toca al compás para no tropezar mientras todo se cae!',rounds:6,speed:1300,step:90,label:n=>['La escalera de caracol','Los escalones rotos','El laboratorio en llamas','Con Alice y los frascos','La galería sin espejos','¡La puerta!'][n]});
  if(r.hits<4){const st=stats();S.hp=Math.max(1,Math.round(S.hp-st.hp*.25));toast('Cam se golpea al salir, pero sale',2400)}
  await bg(a9bg('observatorio','torre'),'night');music('alba');
  await N('Afuera, al pie de la colina, Felix grita sus nombres uno por uno. Están todos. Ocho, y una más. Thane, Nyx y Vesper ya no están: aprovecharon el derrumbe para escapar.');
  await N('Detrás de ellos, el Observatorio Ciego se hunde en la colina con un ruido de campana enorme. Lo último que se ve es el telescopio, apuntando al cielo, con el lente brillando dorado. Después la tierra lo traga.');
  await say('felix','¿Dónde está el pan? Me lo comí. Pasaron dos horas y cincuenta minutos. Casi.');
  await say('melanie','Felix. Cállate.');
  await N('Odile está sentada en el pasto, con la capa negra en la mano. La mira un rato. Después la tira al fuego que encendió Stephanie.');
  gainExp(160,'El Observatorio Ciego');
  hideText();save();
}

// ---------- 13. Dulce de higos
async function a9c13(){
  await bg(a9bg('mansion_fenwick','salon'),'gold');music('hogar');
  await N('Una semana después. La casa de los Fenwick tiene las ventanas abiertas por primera vez en un año. Alguien podó los rosales. Mal. Fue Melanie, con la espada.');
  await N('Lady Corinne está sentada en el jardín, con un chal y las mejillas rosadas. Ya no es gris. Toma té y regaña a su hija.');
  await say('corinne','Odile. Ese es el chico de la lanza. El insoportable. Invítalo a pasar.');
  await say('odileO','¡Mamá! ¡No dije insoportable! Dije... insistente.');
  await say('corinne','Dijiste insoportable. Y te reías.');
  await N('Voss pasó por la casa dos días antes. Con la declaración de Odile, la lista de familias del laboratorio y los frascos dorados, la Corona retiró la orden de captura. Odile vuelve a la Academia el lunes. Con vigilancia. «Por su protección», dijo Voss. Odile dijo que se protege sola.');
  await say('vale','(en la carta que llegó esa mañana) Señorita Fenwick: su lugar en la Clase de Honor la espera. Su revancha contra el señor Drake también. Le ruego que la haga en la arena y no en mi despacho.');
  await bg('azotea','gold');music('romance');
  await N('Al atardecer, en el tejado de la Academia. El mismo tejado. Ella lo citó con una nota por debajo de la puerta. Letra prolija. Una sola línea: «Tejado. A las seis. No llegues tarde. No es una cita.»');
  await say('odileO','Llegaste temprano. Qué patético. ...Yo también llegué temprano. Para ver el atardecer. No por ti.');
  await say('odileO','Te tengo que decir algo y lo voy a decir una sola vez, así que escucha bien, Drake.');
  await say('odileO','Gracias. Por mi madre. Por la marca. Por... venir aunque te dije que no vinieras.');
  await say('odileO','Eso es todo. Ya está. No me mires así.');
  const el=a9elegida();
  if(el)await say('odileO',`Y sé que elegiste a ${CH[el].n.split(' ')[0]} en el baile. Me lo contó Stephanie. Con dibujos. No te estoy pidiendo nada. Solo... no me gusta deberle cosas a nadie.`);
  else if(S.f.a8eleccion==='todas')await say('odileO','Y sé que en el baile las elegiste a todas. Siete. Me lo contó Stephanie. Con dibujos. Eres un desastre, Drake. Un desastre muy... no. Nada.');
  const i=await choose(['«No me debes nada. Vine porque quería.»','«¿Y la revancha?»','Sentarse a su lado a mirar el atardecer']);
  if(i===0){aff('odile',6);await say('odileO','...No digas cosas así de golpe. Hay que avisar antes.')}
  if(i===1){aff('odile',4);await say('odileO','Mañana. En la arena. Te voy a destrozar. Y después... después nada.')}
  if(i===2){aff('odile',5);await N('Se quedan callados un rato largo. Ella le apoya el hombro en el hombro. Muy poquito. Como por accidente.')}
  await N('El sol baja. Odile lo mira de reojo. Se pone roja. Respira hondo, como antes de un duelo.');
  await say('odileO','Drake. Ven. Agáchate. Tienes... algo en la corbata.');
  S.f.rtOdile='beso';save();
  if(ASSETS.includes('kiss_odile'))await kissScene('odile','beso');
  else{await N('Odile lo agarra de la corbata y lo besa. Rápido, torpe, de frente. Después otra vez, despacio.');await say('odileO','...Eso no fue nada. Cállate.')}
  await bg('azotea','gold');music('hogar');
  await N('Abajo, en el jardín, algo se rompe. Una maceta. Siete chicas se esconden detrás de un rosal que no alcanza para esconder a siete chicas.');
  await say('stephanie','(desde el rosal) ¡NO VIMOS NADA!');
  await say('valentine','(desde el rosal) Yo sí vi. Buena técnica. Le falta práctica.');
  await say('odileO','...Las voy a matar. A todas. Empezando por la princesa.');
  gainExp(160,'Una revancha pendiente');
  hideText();save();
}

// ---------- 14. El sol negro
async function a9c14(){
  await bg('capital','gold');music('tension');
  await N('Tres días después. Mediodía en la capital. La plaza de la catedral está llena de gente: es día de mercado.');
  await N('Una niña tira de la falda de su madre y señala para arriba.');
  const mem=escenaFondo(a9bg('sol_negro','capital'),{parts:'ash',nParts:90,look:[[640,420,1.04],[640,300,1.25],[790,150,1.6],[640,360,1.06]],glow:[{p:[790,115],r:200,col:'190,130,255',a:.35,from:1}],flash:[2],shake:[2],
    tint:ph=>ph<1?'rgba(255,240,200,.04)':'rgba(40,10,70,.22)'});
  await black(['Al lado del sol, en el cielo limpio de primavera, hay otro sol.','Negro. Perfectamente redondo. Con una corona de rayos dorados que da vueltas despacio, como un pez en una pecera.','No da calor. No da sombra. Solo está ahí, mirando la ciudad.','En todas las iglesias del reino las campanas suenan solas. Al mismo tiempo. Una sola vez.']);
  await mem.stop();
  await bg(a9bg('orden_reunida','catedral'),'noche');music('orden');
  await N('Lejos. Un salón nuevo, de piedra negra, debajo de otro lugar que nadie conoce.');
  await say('vesper','Funcionó.');
  await say('nyx','Funcionó, y nos quedamos sin observatorio, sin laboratorio y sin la de la trenza. Y Thane sin martillo. Otra vez.');
  await say('thane','Tengo hambre. Ella me guardaba el pan.');
  await say('erebo','Se perdió una alumna. Se ganó un sol.');
  await say('erebo','La luz de un Drake enamorado tarda cuarenta días en consumirse ahí arriba. Cuando se apague, el sol negro va a tapar al otro.');
  await say('erebo','Y esta vez no va a haber un caballero solo para cerrar la Grieta.');
  await say('erebo','Va a haber un muchacho con ocho chicas que lo quieren. Y eso, Vesper, es muchísimo más fácil de romper.');
  await black(['FIN DEL ACTO 9','Continuará · Acto 10'],'big',1);
  const a=S.aff;
  await black([`Nivel de Cam: ${S.lv}`,`Odile ♥ ${a.odile||0}   ·   Valentine ♥ ${a.valentine||0}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}`,`Melanie ♥ ${a.melanie}   ·   Mary ♥ ${a.mary}   ·   Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}`,
    'Cam y las chicas rescataron a Odile Fenwick de la Orden Darkness.','Lady Corinne Fenwick y cientos de familias recibieron el antídoto.',
    'Sobre la capital brilla un sol negro.',
    S.f.a9fogata?`La noche antes del Observatorio, Cam se sentó junto a ${CH[S.f.a9fogata].n}.`:''].filter(Boolean),'',1);
  hideText();save();
}

const ACT9=[a9c0,a9c1,a9c2,a9c3,a9c4,a9c5,a9c6,a9c7,a9c8,a9c9,a9c10,a9c11,a9c12,a9c13,a9c14];

// =====================================================================
// ===================== ACTO 10 · Cuarenta días =======================
// =====================================================================
const A10TITULO='Cuarenta días'; // título provisional (Camilo puede cambiarlo)
function a10(){return !!(S.f&&S.f.a10)}
Object.assign(CH,{
  aldricS:{n:'La copia de sello',c:'#9fc8ff',img:'aldric'},
  sombra:{n:'¿Aldric?',c:'#9fc8ff',img:'aldric'}
});
// retratos con la ropa de expedición (desde que la reciben en el Acto 10)
const A10P=new Set(/*A10P*/["cam", "mary", "vanessa", "alice", "melanie", "stephanie", "natalie", "valentine", "odile"]);
ASSETS.push(.../*A10ASSETS*/["titulo_reino", "equipo_grieta", "puerta_grieta", "mesa_vacia", "reencuentro", "campo_entreno", "cam_a10_full", "mary_a10_full", "vanessa_a10_full", "alice_a10_full", "melanie_a10_full", "stephanie_a10_full", "natalie_a10_full", "valentine_a10_full", "odile_a10_full"]);
function a10bg(name,fb){return ASSETS.includes(name)?name:fb}
for(const k of ['cam','mary','vanessa','alice','melanie','stephanie','natalie','valentine','odile','odileO']){
  if(!CH[k])continue;const d=Object.getOwnPropertyDescriptor(CH[k],'img'),g=d.get||(()=>d.value),key=k==='odileO'?'odile':k;
  Object.defineProperty(CH[k],'img',{get(){if(a10()&&S.f.a10gear&&A10P.has(key)&&!(k==='cam'&&S.f.solarOn))return key+'_a10';return g()},configurable:true})}

Object.assign(LOOK,{
  aldricS:{skin:'#c8dcf4',hair:'#16121c',hair2:'#9fc8ff',style:'short',top:'#1c2550',top2:'#141b3d',sleeve:'#1c2550',belt:'#9fc8ff',chest:'#dfeaf6',badge:'#9fc8ff',legs:'#141b3d',boot:'#121018',cape:'#3a6ab0',wpn:'lance',eye:'#9fe8ff'},
  edricL:{skin:'#e0c0a0',hair:'#8a6a4a',style:'short',top:'#6a4a2a',top2:'#4a3018',chest:'#d8b07a',sleeve:'#6a4a2a',legs:'#3a2614',belt:'#d8b07a',cape:'#8a2a1a',boot:'#1a1008',wpn:'sword',eye:'#5a3a1a'}
});
Object.assign(FOES,{
  edric10:{n:'Lord Edric Ashcroft',hp:1500,atk:42,def:18,exp:500,spr:'edricL',sc:2.6,human:1,tier:'duel',bigN:'Tajo del Viejo Halcón',moves:[
    {n:'Tajo de maestro',pow:1.1,acc:94,w:5},{n:'Finta',fx:{st:'accDown',ch:70},w:2},{n:'Doble corte',pow:.6,acc:92,hits:2,w:2},{n:'Lección dura',pow:1.6,acc:80,w:2}]},
  aldricS10:{n:'Copia de Aldric Drake',hp:1800,atk:46,def:19,exp:900,spr:'aldricS',sc:2.8,human:1,tier:'boss',bigN:'Lanza Tormenta',moves:[
    {n:'Estocada Tormenta',pow:.6,acc:95,hits:3,w:5},{n:'Trueno de guardia',pow:1.2,acc:90,fx:{st:'stun',ch:20},w:3},{n:'Asta que barre',pow:.9,acc:96,fx:{st:'atkDown',ch:60},w:2},{n:'Mirada de padre',fx:{st:'accDown',ch:60},w:1},{n:'Caída del rayo',pow:1.8,acc:78,w:2}]},
  thane10:{n:'Thane Holloway',hp:1900,atk:48,def:21,exp:800,spr:'thane',sc:3,human:1,tier:'boss',bigN:'Forja Negra',moves:[
    {n:'Martillo de ceniza',pow:1.2,acc:90,w:5},{n:'Temblor',pow:.7,acc:95,fx:{st:'stun',ch:30},w:2},{n:'Chispas',pow:.45,acc:92,hits:3,fx:{st:'bleed',ch:20},w:2},{n:'Embestida',pow:1.8,acc:72,w:2}]},
  nyx10:{n:'Nyx Sorrel',hp:1500,atk:46,def:16,exp:700,spr:'nyx',sc:2.6,human:1,fem:1,weak:'fis',tier:'boss',bigN:'Mil Nyx',moves:[
    {n:'Espejo roto',pow:1,acc:94,w:5},{n:'Cara conocida',fx:{st:'accDown',ch:80},w:2},{n:'Tres Nyx',pow:.5,acc:90,hits:3,w:2},{n:'Susurro',pow:.8,acc:92,drainPm:7,w:2},{n:'Beso de humo',pow:1.6,acc:78,fx:{st:'stun',ch:20},w:2}]}
});
Object.assign(TIER,{edric10:'duel',aldricS10:'boss',thane10:'boss',nyx10:'boss'});
if(!ALLY.natalie)ALLY.natalie={atk:'Llama Negra',heal:'Velo de Ceniza',guard:'Velo de Ceniza',col:'#b48cff'};
if(!ALLY.valentine)ALLY.valentine={atk:'Abanico de Plata',heal:'Rocío de Plata',guard:'Promesa de Plata',col:'#cfe0f0'};

// ---------- técnicas nuevas: lo básico de cada una, mejorado en el entrenamiento
const ALLY10={
  mary:{atk:'Glaciar Eterno',heal:'Nieve que cura',guard:'Fortaleza de Hielo',col:'#bfe8ff'},
  odile:{atk:'Corona Blanca',heal:'Hielo que cierra',guard:'Guardia de Honor',col:'#dff2ff'},
  melanie:{atk:'Halcón de Mil Tajos',heal:'Vendaje firme',guard:'Ala del Halcón',col:'#ffb070'},
  valentine:{atk:'Tormenta de Plata',heal:'Rocío de Plata',guard:'Promesa de Plata',col:'#e4f0ff'},
  vanessa:{atk:'Luna Carmesí',heal:'Transfusión',guard:'Niebla Roja',col:'#ff5a72'},
  alice:{atk:'Sol de los Santos',heal:'Plegaria Mayor',guard:'Muro de Luz',col:'#ffe08a'},
  stephanie:{atk:'Corona de Fuego',heal:'Bendición de la Corona',guard:'Escudo Kingless',col:'#ff7ab8'},
  natalie:{atk:'Llama de Medianoche',heal:'Velo de Ceniza',guard:'Velo de Ceniza',col:'#a070ff'}
};
function tecOn(k){return !!(S.f&&S.f['tec_'+k]&&ALLY10[k])}
function allyDef(k){return tecOn(k)?ALLY10[k]:ALLY[k]}
Object.assign(MOVES,{
  estocada5:{n:'Tormenta de Apolo',kind:'fis',pow:.95,hits:3,acc:96,pm:0,sol:1,fx:{st:'stun',ch:18},d:'Tres golpes de luz · puede aturdir'},
  ojoApolo2:{n:'Ojo del Mediodía',kind:'mag',pow:1.8,acc:100,pm:4,sol:1,breakWard:1,see:1,fx:{st:'defDown',ch:100},d:'Rompe corazas · ve venir el golpe'},
  rayoSol2:{n:'Rayo del Cénit',kind:'mag',pow:3.4,acc:94,pm:8,sol:1,fx:{st:'stun',ch:45},d:'Luz de sol · 45% de aturdir'},
  carroSol2:{n:'Carro de Fuego Solar',kind:'fis',pow:3.9,acc:88,pm:6,sol:1,fx:{st:'atkDown',ch:70},d:'Carga de fuego · baja su ataque'}
});
{const cm0=camMoves;camMoves=function(){if(S.f&&S.f.lanza==='apolo'&&S.f.tec_cam)return['estocada5','ojoApolo2','rayoSol2','carroSol2'];return cm0()}}

function a10defaults(){
  S.f.act=10;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=0;S.f.nat=1;S.f.felixIn=true;S.f.a7=1;S.f.a8=1;S.f.a9=1;S.f.a10=1;S.f.a9libre=1;
  if(S.f.lanza!=='apolo'||!S.f.apoloForm||!S.f.eclTotalVisto){if(S.lv<=1){S.lv=44;S.exp=0}S.f.lanza='apolo';S.f.apoloForm=1;S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,32);S.aff.natalie=Math.max(S.aff.natalie||0,30);S.aff.valentine=Math.max(S.aff.valentine||0,24);S.aff.felix=Math.max(S.aff.felix||0,24);S.aff.odile=Math.max(S.aff.odile||0,20)}
  S.f.yvelCurada=1;S.f.casaNueva=1;S.f.eclTotalVisto=1;S.aff.odile=S.aff.odile||0;
  for(const k in S.f)if(/^(playa|eclTotal|solarOn|a10\w+|tec_\w+)$/.test(k)&&k!=='a10')delete S.f[k];
  S.pot=Math.max(S.pot,4);heal();save();
}
const A10CHICAS=['mary','vanessa','alice','melanie','stephanie','natalie','valentine','odile'];
function a10n(k){return CH[k].n.split(' ')[0]}

// ---------- Hielo: Iria dibuja runas en el aire; Mary y Odile las repiten
async function runas(){
  const R=['❄ copo','✦ estrella','◆ cristal','☾ luna','✧ chispa'];let ok=0;
  for(const n of [3,4,5]){
    const seq=[];for(let i=0;i<n;i++)seq.push(R[Math.floor(Math.random()*R.length)]);
    await N(`Iria dibuja ${n} runas en el aire, una detrás de otra, y las borra con la mano: ${seq.map(s=>s.split(' ')[0]).join('   ')}`);
    await N(n===3?'«Ahora ustedes. En el mismo orden. Sin mirar la nieve.»':n===4?'«Más larga. El hielo tiene buena memoria. Ustedes también.»':'«La última. Si fallan una, la escarcha se rompe. Como en una batalla de verdad.»');
    let good=true;
    for(let i=0;i<n;i++){const ord=R.map((_,j)=>j).sort(()=>Math.random()-.5);
      const c=await choose(ord.map(j=>`Runa ${i+1}: ${R[j]}`));
      if(R[ord[c]]!==seq[i]){good=false;sfx('bad');shake();await say(i%2?'odile':'mary',i%2?'¡No era esa! ...Era '+seq[i].split(' ')[1]+'. Otra vez.':'Ay. Era '+seq[i].split(' ')[1]+'. Perdón, se me cruzó.');break}
      sfx('frost')}
    if(good){ok++;flash('#bfe8ff');await N('Las runas se encienden juntas en el aire. La escarcha sube por el suelo del patio en una espiral perfecta.')}}
  return ok}

// ---------- Llama: el rey enseña a sus hijas a elegir qué fuego usar
async function velas(){
  const R=[
    {t:'Un muñeco de práctica, atado a una muñeca de paja con un lazo de Yvel. Hay que quemar el muñeco. La muñeca no se toca.',a:1,good:'La llama negra de Natalie envuelve al muñeco y se detiene a un dedo del lazo. Como si le hubieran dicho «hasta aquí».'},
    {t:'Una puerta de roble con bandas de hierro, de las que usa la Orden en sus guaridas.',a:0,good:'Stephanie aprieta los dientes. La puerta no se quema: revienta. Las bisagras caen al patio, al rojo.'},
    {t:'Un muro de ceniza de la Orden. Se come el fuego normal como si fuera agua.',a:2,good:'El fuego rosa por dentro, la llama negra por fuera, como una vela con su sombra. El muro se abre en dos.'},
    {t:'El rey prende el pasto seco del patio con una antorcha. El fuego corre hacia los establos.',a:1,good:'La llama negra se come al fuego del pasto. Lo traga entero y se apaga sola, satisfecha.'}];
  const O=['El fuego rosa de Stephanie','La llama negra de Natalie','Las dos juntas'];let ok=0;
  for(const r of R){await N(r.t);const i=await choose(O);
    if(i===r.a){ok++;sfx('ok');await N(r.good)}
    else{sfx('bad');await say('rey',['No, hija. Así se quema todo. Mira.','Eso no alcanza. Mira otra vez.','Una sola no puede. Juntas, sí.','Así lo agrandas. Mira a tu hermana.'][R.indexOf(r)]);await N(r.good)}}
  return ok}

// ---------- el sello de Vale al revés: Odile recuerda la marca, Cam elige el trazo
async function sello(){
  const T=['☾ la luna','✶ la espina','◉ el ojo','♛ la corona','☼ el sol'];
  const marca=T.slice().sort(()=>Math.random()-.5).slice(0,4);
  await N(`Odile cierra los ojos y se toca el cuello, donde estaba la marca. «Me la dibujaron así. Primero ${marca[0].split(' ').slice(1).join(' ')}. Después ${marca[1].split(' ').slice(1).join(' ')}. Después ${marca[2].split(' ').slice(1).join(' ')}. Y al final ${marca[3].split(' ').slice(1).join(' ')}.»`);
  await say('vale','La marca era mi sello dibujado al revés. Para abrir la puerta, hay que trazarlo al derecho: del último trazo al primero.');
  const want=marca.slice().reverse();let ok=0;
  for(let i=0;i<4;i++){const ord=T.map((_,j)=>j).sort(()=>Math.random()-.5);
    const c=await choose(ord.map(j=>`Trazo ${i+1}: ${T[j]}`));
    if(T[ord[c]]===want[i]){ok++;sfx('ok');flash('#ffd76a')}else{sfx('bad');shake();await say('odile','No. Era '+want[i].split(' ').slice(1).join(' ')+'. ...Lo sé porque me dolió en ese orden. Sigue.')}}
  return ok}

// ---------- Sangre y Luz: Alice lanza luz, Vanessa la atrapa sin quemarse
async function atraparLuz(o={}){
  const gm0=G.mode;G.mode='luz';hideText();cv.hidden=false;
  const W=320,H=180,dur=o.dur||26000;let px=160,tx=160,got=0,burn=0,tot=0;const orbs=[];let t0=performance.now(),last=t0,spawn=0,end=false;
  toast(o.tip||'Mueve a Vanessa: atrapa la luz dorada, esquiva las chispas blancas',3200);
  const setT=e=>{const r=cv.getBoundingClientRect();tx=Math.max(14,Math.min(W-14,(e.clientX-r.left)/r.width*W))};
  const pd=e=>{setT(e)},pm=e=>{if(e.buttons||e.pointerType==='touch')setT(e)};
  const kd=e=>{if(e.key==='ArrowLeft'||e.key==='a')tx=Math.max(14,px-40);if(e.key==='ArrowRight'||e.key==='d')tx=Math.min(W-14,px+40)};
  stage.addEventListener('pointerdown',pd);stage.addEventListener('pointermove',pm);addEventListener('keydown',kd);
  tapHandler=()=>{};
  await new Promise(res=>{
    const loop=now=>{const dt=Math.min(50,now-last);last=now;const el=now-t0;
      if(G.fast&&el<dur)t0-=dur/20;
      spawn-=dt;if(spawn<=0&&el<dur-1500){spawn=Math.max(260,620-el/60);const bad=Math.random()<(.22+el/dur*.18);orbs.push({x:20+Math.random()*(W-40),y:-6,v:.05+Math.random()*.04+el/dur*.05,bad});if(!bad)tot++}
      if(G.auto){const g=orbs.filter(q=>!q.bad&&q.y<150).sort((a,b)=>b.y-a.y)[0];if(g)tx=g.x}
      px+=(tx-px)*Math.min(1,dt/90);
      for(const q of orbs){q.y+=q.v*dt;if(!q.done&&q.y>=148&&q.y<=166&&Math.abs(q.x-px)<16){q.done=1;if(q.bad){burn++;sfx('bad');shake()}else{got++;sfx('ok')}}}
      for(let i=orbs.length-1;i>=0;i--)if(orbs[i].done||orbs[i].y>190)orbs.splice(i,1);
      X.clearRect(0,0,W,H);
      X.fillStyle='#0008';X.fillRect(0,166,W,14);
      for(const q of orbs){X.save();X.globalCompositeOperation='lighter';const gr=X.createRadialGradient(q.x,q.y,0,q.x,q.y,q.bad?9:10);
        gr.addColorStop(0,q.bad?'rgba(255,255,255,1)':'rgba(255,240,170,1)');gr.addColorStop(.5,q.bad?'rgba(200,230,255,.8)':'rgba(255,200,80,.7)');gr.addColorStop(1,'rgba(255,200,80,0)');X.fillStyle=gr;X.beginPath();X.arc(q.x,q.y,q.bad?9:10,0,7);X.fill();X.restore();
        if(q.bad){X.strokeStyle='#fff';X.lineWidth=1;X.beginPath();X.moveTo(q.x-5,q.y);X.lineTo(q.x+5,q.y);X.moveTo(q.x,q.y-5);X.lineTo(q.x,q.y+5);X.stroke()}}
      // Vanessa: una copa de sombra roja
      X.fillStyle='#ff5a72';X.beginPath();X.moveTo(px-14,150);X.lineTo(px+14,150);X.lineTo(px+8,162);X.lineTo(px-8,162);X.closePath();X.fill();
      X.strokeStyle='#2a0010';X.lineWidth=2;X.stroke();X.fillStyle='#ffd76a';X.fillRect(px-12,149,24,2);
      X.font='bold 11px Nunito,sans-serif';X.textAlign='left';X.fillStyle='#ffe08a';X.fillText('Luz: '+got,8,14);X.fillStyle='#bfe0ff';X.fillText('Quemaduras: '+burn,8,28);
      X.textAlign='right';X.fillStyle='#fff';X.fillText(Math.max(0,Math.ceil((dur-el)/1000))+' s',W-8,14);
      if(el>=dur&&!end){end=true;tapHandler=null;stage.removeEventListener('pointerdown',pd);stage.removeEventListener('pointermove',pm);removeEventListener('keydown',kd);X.clearRect(0,0,W,H);res();return}
      (G.fast?setTimeout:requestAnimationFrame)(()=>loop(performance.now()),0)};
    loop(performance.now())});
  cv.hidden=true;G.mode=gm0;
  const sc=tot?Math.max(0,(got-burn*1.5)/tot):0;return {got,burn,tot,sc}}

// =====================================================================
// =========================== ACTO 10 · historia =======================
// =====================================================================
function a10elegida(){const e=S.f.a8eleccion;return e&&e!=='todas'&&CH[e]?e:null}
async function tecnica(k,nom,txt){
  S.f['tec_'+k]=1;sfx('lvl');flash();
  await splash(k,'Técnica nueva · '+nom);
  if(txt)await N(txt);
  toast(`${a10n(k)} pelea ahora con «${nom}»`,2600);save()}

// ---------- 0. El consejo de guerra
async function a10c0(){
  a10defaults();music('tension');
  await black(['ACTO 10',A10TITULO],'big',1);
  await black(['El día después del sol negro.','En la capital nadie abrió las tiendas. Las campanas volvieron a sonar solas al amanecer, una sola vez.','El sol negro sigue ahí, al lado del otro. Un poco más grande que ayer.'],'',1);
  await bg('trono','gold');music('palacio');
  await N('La sala del trono, con las cortinas cerradas. Igual entra una luz rara, gris por los bordes.');
  await N('Alrededor de la mesa de guerra: el rey, la directora Vale, el inquisidor Voss, las dos princesas, Cam, y todas las chicas que bajaron al Observatorio. Odile está sentada un poco aparte, con el uniforme de la Academia otra vez. Nadie le dijo que se sentara lejos. Lo eligió ella.');
  await say('vale','Lo voy a decir una vez, sin adornos. Ese sol no es un sol. Es una lupa.');
  await say('vale','Se alimenta de la luz que le robaron a Cam en el Observatorio. Durante cuarenta días va a juntar fuerza. Y el día cuarenta, a mediodía, va a quemar la Grieta desde afuera.');
  await say('natalie','Y adentro de la Grieta está mi madre.');
  await say('vale','Y Aldric Drake. Los dos sostienen la herida desde adentro. Si la Grieta arde, se abre entera. La Noche de Ceniza fue una grieta del tamaño de una plaza. Esta va a ser del tamaño del cielo.');
  await say('voss','Y los dos de adentro no salen nunca.');
  await N('Stephanie golpea la mesa con las dos manos. Nadie le dice nada. El rey tampoco.');
  await say('rey','Entonces entramos a buscarlos antes de que pase.');
  await say('vale','Hay una puerta. Aldric y la reina la hicieron desde adentro para hablar con Cam. Para abrirla desde afuera hacen falta las dos mitades.');
  await say('cam','La copa y la lanza. Mi padre me lo dijo. «Fueron hechas juntas.»');
  await say('vale','La Lanza del Sol en manos de un Drake. El Cáliz en manos de un Kingless. Y un sello mío para que la puerta sepa dónde abrirse. A mediodía, en la plaza de la catedral, donde empezó todo.');
  await say('rey','Yo voy a entrar. Es mi esposa.');
  await say('stephanie','¡Y es nuestra madre!');
  const i=await choose(['«Majestad, alguien tiene que sostener el Cáliz afuera.»','«Entramos todos. Nadie se queda atrás.»','No decir nada. Dejar que lo decidan ellos.']);
  if(i===0){S.f.a10rey=1;await N('El rey mira el Cáliz sobre la mesa. Lo mira mucho tiempo.');await say('rey','...Tiene razón el muchacho. Si suelto la copa, la puerta se cierra con ustedes adentro.');aff('natalie',2)}
  if(i===1){await say('voss','Valiente. Y equivocado. Si todos entran, ¿quién sostiene la puerta? ¿Yo? Yo no soy un Kingless, señor Drake.');aff('stephanie',2)}
  if(i===2){await N('Cam se queda callado. Las princesas y el rey se miran como si estuvieran solos en la sala. Hace años que no se miran así.');aff('natalie',1);aff('stephanie',1)}
  await say('vale','Lo vamos a decidir con tiempo. Lo que sí está decidido es esto: ninguno de ustedes está listo.');
  await say('vale','Lo que vieron en el Observatorio fue la Orden con sus tres mejores. Adentro de la Grieta hay cosas que ni la Orden se atreve a nombrar. Treinta y cinco días de entrenamiento. Los cinco que quedan, para descansar y despedirse.');
  await say('vale','Todos. Sin excepción. Todos van a cambiar.');
  await N('Felix levanta la mano desde la puerta, donde estaba haciendo guardia sin que nadie se lo pidiera.');
  await say('felix','¿Yo también?');
  await say('vale','Usted, señor Harrow, va a cuidar la plaza con el rey. Alguien que sepa correr tiene que avisarnos si algo sale mal afuera.');
  await say('felix','...Me han dado trabajos peores. Me han dado casi todos los peores.');
  hideText();save();
}

// ---------- 1. La libreta de la Guardia de Tormenta
async function a10c1(){
  await bg('casa_nueva','');music('hogar');
  await N('Esa noche, en la casa nueva. La mesa de la cocina tiene cuatro sillas. Una nunca se usa. Su madre la limpia igual, todos los días.');
  await say('mama','Tu padre guardaba esto debajo de una tabla del piso. En la casa vieja. Lo saqué antes de que nos mudáramos y no supe nunca cuándo dártelo.');
  await N('Una libreta de cuero gastado, atada con un cordón azul. En la tapa, a cuchillo: «Guardia de Tormenta. No prestar.»');
  await N('Adentro, la letra de su padre. Dibujos de posturas con flechas. Anotaciones en los márgenes: «Rodilla más baja.» «El rayo no se tira, se suelta.» «Si Ysolde te dice que no, es que no.»');
  await say('mama','Hay una página que está doblada. No la abrí. Me pareció que no era para mí.');
  await say('yvel','Cam... soñé con papá anoche.');
  await say('yvel','Había una mesa como esta, toda dorada, con pan. Pan de verdad, que olía. Pero su silla estaba vacía. Y la puerta de atrás estaba abierta, como si alguien hubiera salido corriendo.');
  await N('Su madre deja el trapo sobre la mesa, muy despacio.');
  const i=await choose(['«Fue un sueño, Yvel. Lo vamos a traer.»','«¿Viste hacia dónde iba la puerta?»','Abrazarla sin decir nada.']);
  if(i===0){await say('yvel','Ya sé. Tú siempre traes las cosas. Trajiste la copa.');S.f.a10promesa=1}
  if(i===1){S.f.a10puerta=1;await say('yvel','...Hacia adentro. Hacia donde no había sol. ¿Eso es malo?');await say('cam','No sé. Pero lo voy a anotar.')}
  if(i===2){await N('Yvel se queda quieta. Ya no tose. Hace meses que no tose. Igual, Cam la abraza como cuando tosía.');aff('felix',0)}
  await N('Más tarde, solo en su cuarto, Cam abre la página doblada. Una sola línea, escrita con prisa:');
  await black(['«Si un día mi hijo lee esto, que no aprenda mi lanza. Que aprenda la suya.»'],'',1);
  gainExp(140,'La libreta de la Guardia de Tormenta');
  hideText();save();
}

// ---------- 2. Equipo de expedición
async function a10c2(){
  await bg('patio','gold');music('academia');
  await N('Día dos. El patio de entrenamiento de la Academia, cerrado a los demás alumnos por orden de la directora.');
  await N('En el centro hay nueve cajas largas de madera, con el sello real. Natalie está sentada encima de una, con las piernas cruzadas y cara de no haber dormido.');
  await say('natalie','La armería del palacio hace ropa para la guerra desde hace trescientos años. Y en trescientos años nadie pensó qué se pone uno para entrar a una herida en el cielo.');
  await say('natalie','Así que pasé la noche leyendo. Tela que no se quema con la ceniza. Botas que pisan en el aire si hace falta. Bolsillos. Muchos bolsillos. Ábranlas.');
  sfx('ok');S.f.a10gear=1;
  const mem=escenaFondo(a10bg('equipo_grieta','patio'),{parts:'gold',nParts:80,look:[[640,360,1.04],[420,330,1.25],[860,330,1.25],[640,360,1.08]],glow:[{p:[640,200],r:260,col:'255,220,140',a:.3,from:1}],flash:[3]});
  await black(['Las cajas se abren una por una.','Cada traje tiene el color de quien lo va a usar. Hielo, sangre, luz, acero, fuego rosa, llama negra, plata, escarcha.','Y en el último, el más simple, un sol bordado en dorado sobre azul de medianoche.']);
  await mem.stop();
  await bg('patio','gold');
  await say('stephanie','...Natalie. Esto es precioso. ¿Tú hiciste esto? ¿Tú, que no sabes ni coserte un botón?');
  await say('natalie','Yo lo dibujé. Cosieron cuarenta personas. Yo solo les dije que si quedaba feo los iba a mandar a la Grieta a ellos.');
  await say('valentine','Me queda perfecto. Obviamente. Prometido, mírame. ¿No me queda perfecto?');
  await say('odile','...Este tiene mi nombre bordado adentro del cuello. En azul.');
  await say('natalie','Vi el parche que te cosiste en la capa de la Orden. Pensé que te gustaba llevar algo tuyo debajo.');
  await N('Odile no contesta. Se pone la chaqueta despacio, como si pudiera romperse.');
  await N('Cam se mira en el vidrio de la armería. El mechón blanco que le dejó el Black Sun no se fue nunca. Y la Lanza de Apolo tampoco volvió a ser blanca: el asta se quedó negra, con vetas de oro, y en el centro del sol de la punta quedó un sol negro pequeño.');
  await say('natalie','Por eso el traje es azul de medianoche con el sol en dorado. Combina con la lanza. De nada.');
  await splash('cam','Equipo de la expedición a la Grieta');
  await say('vale','Bien. Ahora que se ven como un ejército, van a aprender a pelear como uno. Por parejas. Cada pareja con alguien que ya cruzó la línea que ustedes tienen que cruzar.');
  await say('vale','Mary y Odile, con Iria Jace: hielo. Melanie y Valentine, con Lord Edric Ashcroft: acero. Vanessa y Alice, conmigo: la sangre y la luz, que no se llevan. Las princesas, con su padre: el fuego.');
  await say('cam','¿Y yo?');
  await say('vale','Usted va a ayudar en todos. Y al final, va a pelear con alguien que lo conoce mejor que nadie.');
  await N('Lo dice sin mirarlo. Mira la libreta de cuero que Cam lleva en el bolsillo.');
  hideText();save();
}

// ---------- entrenamientos
async function a10hielo(){
  await bg(a10bg('campo_entreno','patio'),'');music('hielo');
  await N('El lago de la Academia, congelado a la fuerza en pleno día. Iria Jace camina sobre el hielo descalza, como si fuera un piso de madera.');
  await say('iria','Mi hija congela lo que toca. La señorita Fenwick congela lo que odia. Las dos van a aprender a congelar lo que eligen.');
  await say('mary','Mamá. Odile está bien. No hace falta...');
  await say('odile','Sí hace falta. Tiene razón. Yo aprendí el hielo de la Orden. Es hielo enojado. Se rompe solo.');
  await say('iria','Las runas no se aprenden con rabia. Se aprenden con memoria. Miren.');
  const ok=await runas();
  if(ok>=2){await say('iria','Bien. Muy bien. El hielo ya las reconoce.');aff('mary',2);aff('odile',2)}
  else{await say('iria','Mal. Pero mal como se empieza, no como se termina. Otra vez mañana. Y pasado.');aff('mary',1);aff('odile',1)}
  await N('Días después. Al atardecer, Odile se queda sola en el lago, practicando. Cam la ve desde la orilla.');
  const i=await choose(['Ir a practicar con ella','Llevarle algo caliente para tomar','Dejarla sola: lo necesita']);
  if(i===0){await say('odile','No necesito compañero. ...Párate ahí. No, ahí. Si te congelo, es tu culpa.');aff('odile',2)}
  if(i===1){await say('odile','¿Chocolate? ...¿Quién te dijo que me gusta el chocolate? ...Mary. Claro. Gracias. No se lo digas.');aff('odile',3)}
  if(i===2){await N('Cam se va. Desde lejos, ve que Odile deja de practicar y se queda mirando el sol negro. Después sigue.');aff('odile',1)}
  await tecnica('mary','Glaciar Eterno','Mary levanta la mano y medio lago se pone de pie: un muro de hielo azul, con forma de ola, que no se derrite al sol. Ni al negro.');
  await tecnica('odile','Corona Blanca','Odile clava el estoque en el hielo. Alrededor de ella crecen agujas blancas, como una corona. Esta vez el hielo no está enojado. Está despierto.');
  gainExp(180,'Entrenamiento de hielo');
}
async function a10acero(){
  await bg(a10bg('campo_entreno','patio'),'gold');music('melanie');
  await N('El patio de esgrima. Lord Edric Ashcroft se quita la chaqueta, la dobla en cuatro y la deja en un banco. Tiene el pelo más gris que en el torneo.');
  await say('edric','Mi hija pelea como yo. Eso estuvo bien a los quince años. A los veinte, es un problema.');
  await say('melanie','Papá.');
  await say('edric','Y la señorita Carman pelea como baila. Bonito. Muy bonito. Y muy fácil de leer.');
  await say('valentine','¿Disculpe? Nadie me lee. Yo leo a los demás. Es distinto.');
  await say('edric','Entonces léanme a mí. Las dos juntas. Y usted, Drake, con ellas: alguien tiene que recibir los golpes que ellas esquivan mal.');
  await fightUntilWin({foe:'edric10',allies:['melanie','valentine'],mercy:1,yieldAt:.3,hpMul:1.1,atkMul:1,music:'duelo',intro:'¡Lord Edric Ashcroft levanta la espada de práctica!',rule:'Es un entrenamiento: gana quien lo haga ceder.',endText:'Lord Edric baja la espada. Respira fuerte. Sonríe por primera vez en todo el día.'},'Lord Edric lo tira al suelo con un solo movimiento. «Otra vez. Y esta vez no mire la espada. Mire los hombros.»');
  await say('edric','Eso. Eso, Melanie. Dejaste de pelear como yo.');
  await say('melanie','...Peleé como yo.');
  await say('edric','Ya lo sé. Por eso lo dije.');
  await N('Melanie se da vuelta rápido, para que nadie le vea la cara. Valentine la ve igual y no dice nada. Le pasa un pañuelo plateado, sin mirarla.');
  const i=await choose(['Felicitar a Melanie','Felicitar a Valentine','Felicitarlas a las dos, juntas']);
  if(i===0){aff('melanie',3);await say('melanie','Gracias, Cam. ...No me mires así. Me entró tierra en los ojos.')}
  if(i===1){aff('valentine',3);await say('valentine','Por fin alguien con buen gusto. Te dejo invitarme a cenar, prometido.')}
  if(i===2){aff('melanie',1);aff('valentine',1);await N('Las dos lo miran. Después se miran entre ellas. Se ríen al mismo tiempo, y eso es nuevo.')}
  await tecnica('melanie','Halcón de Mil Tajos','La espada de Melanie deja de verse. Solo se ve el aire que corta: cien líneas de luz naranja, en el tiempo de un parpadeo.');
  await tecnica('valentine','Tormenta de Plata','Valentine abre los dos abanicos y gira. El aire se llena de cuchillas de escarcha plateada que bailan con ella, al mismo compás.');
  gainExp(200,'Entrenamiento de acero');
}
async function a10sangre(){
  await bg(a10bg('campo_entreno','patio'),'noche');music('misterio');
  await N('La capilla vieja de la Academia, de noche. Vale enciende una sola vela.');
  await say('vale','La luz de una santa quema a una vampira. Y la sangre de una vampira apaga a una santa. Es así desde antes de la Academia.');
  await say('alice','Entonces no podemos pelear juntas.');
  await say('vanessa','Ya peleamos juntas. En el Observatorio. Me quemaste dos veces el brazo. Sin querer. Creo.');
  await say('alice','¡Sin querer! ¡Te pedí perdón tres veces!');
  await say('vale','Y por eso van a aprender a pasarse la luz. Alice la lanza. Vanessa la atrapa sin quemarse. Si lo logran, la luz de Alice cura la sangre de Vanessa, y la sangre de Vanessa hace más fuerte la luz de Alice. Si no, tenemos una enfermería muy buena.');
  const r=await atraparLuz({tip:'Toca o arrastra para mover a Vanessa: atrapa la luz dorada de Alice y esquiva las chispas blancas'});
  if(r.sc>=.6){sfx('ok');await N(`Vanessa atrapa ${r.got} luces de las ${r.tot} que Alice le manda. Cuando termina, le brillan las manos. No le duelen.`);aff('vanessa',2);aff('alice',2)}
  else{await N(`Vanessa atrapa ${r.got} luces y se quema con ${r.burn}. Alice le venda las manos sin decir nada, muy despacio. Lo repiten durante diez noches más, hasta que sale.`);aff('vanessa',1);aff('alice',1)}
  await say('vanessa','Alice. ...Gracias por las vendas. Y por no decir «te lo dije».');
  await say('alice','Te lo dije. Pero por dentro. Eso no cuenta.');
  const i=await choose(['Quedarse a ayudar a Alice con la capilla','Acompañar a Vanessa a cuidarse las manos','Irse y dejarlas hablar solas']);
  if(i===0){aff('alice',3);await say('alice','Cam, ¿sabes qué me dijo Vanessa la primera semana? Que yo olía a pan de iglesia. Creo que era un cumplido. Creo.')}
  if(i===1){aff('vanessa',3);await say('vanessa','No me duelen, tonto. ...Bueno, un poco. Puedes soplar. Despacio. Eso.')}
  if(i===2){aff('alice',1);aff('vanessa',1);await N('Desde la puerta, Cam las oye reírse. La vela tiembla, pero no se apaga.')}
  await tecnica('vanessa','Luna Carmesí','Vanessa abre la mano. La sangre que flota a su alrededor se junta en una media luna roja que gira, corta y vuelve a ella, como un perro bien entrenado.');
  await tecnica('alice','Sol de los Santos','Alice junta las manos. Sobre su cabeza se abre un círculo de luz, como un vitral de catedral, y la luz cae sobre todos los que ella quiere. Sobre Vanessa también. Y no la quema.');
  gainExp(180,'Entrenamiento de sangre y luz');
}
async function a10llama(){
  await bg('jardines_baile','gold');music('princesa');
  await N('Los jardines del palacio. El rey sin corona, en mangas de camisa, con una antorcha en la mano. Los jardineros miran desde lejos, muy preocupados por los rosales.');
  await say('rey','Su madre tenía las dos llamas. La rosa y la negra. Cuando nacieron, cada una se llevó una mitad. Nunca se lo dije.');
  await say('stephanie','...¿Nunca? ¿Diecinueve años y nunca?');
  await say('rey','Nunca les dije casi nada. Lo sé. Hoy les voy a enseñar lo único que sé de fuego: no se trata de quemar. Se trata de elegir qué.');
  const ok=await velas();
  if(ok>=3){await say('rey','Las dos. Juntas. Como ella.');aff('stephanie',2);aff('natalie',2)}
  else{await say('rey','No está mal. Su madre tardó años. Ustedes tienen treinta días. Van a tardar treinta días.');aff('stephanie',1);aff('natalie',1)}
  await N('Cuando el sol se pone, el rey se sienta en el pasto, con la antorcha apagada. Las dos princesas se sientan a cada lado. Nadie dice nada un rato largo.');
  await say('natalie','Papá. ...Cuando la traigamos, no le digas que lloraste en el jardín.');
  await say('rey','No lloré. Fue el humo.');
  await say('stephanie','No había humo, papá.');
  const i=await choose(['Ir a sentarse con ellos','Quedarse de lejos, cuidando que nadie los moleste','Hacerle una seña a Stephanie y a Natalie y retirarse']);
  if(i===0){await say('rey','Siéntese, Drake. Ya que me vio así, que me vea entero.');aff('stephanie',2);aff('natalie',2);S.f.a10reyCam=1}
  if(i===1){await N('Los jardineros quieren acercarse por los rosales. Cam les explica, muy amable, que hoy no. Hoy los rosales pueden esperar.');aff('natalie',2)}
  if(i===2){await N('Stephanie le devuelve la seña. Natalie no. Natalie le sonríe, y eso vale el doble.');aff('stephanie',1);aff('natalie',2)}
  await tecnica('stephanie','Corona de Fuego','Stephanie levanta los brazos y el fuego rosa le sube por el cuerpo hasta hacerle una corona sobre la cabeza. Arde. Ilumina. No quema ni una rosa.');
  await tecnica('natalie','Llama de Medianoche','Natalie chasquea los dedos. Una llama negra, del tamaño de una vela, sale caminando sola hacia el muñeco de práctica. Lo devora entero. Después vuelve, y se le apaga en la palma.');
  gainExp(180,'Entrenamiento de fuego');
}
const A10T=[
  {k:'hielo',t:'Hielo · Mary y Odile, con Iria Jace',f:a10hielo},
  {k:'acero',t:'Acero · Melanie y Valentine, con Lord Edric',f:a10acero},
  {k:'sangre',t:'Sangre y luz · Vanessa y Alice, con la directora',f:a10sangre},
  {k:'llama',t:'Fuego · Las princesas, con el rey',f:a10llama}];
async function a10c3(){
  S.f.a10t=S.f.a10t||[];
  await bg('patio','gold');music('academia');
  await N(S.f.a10t.length?'Los días siguen. El sol negro, también.':'Día cinco. Cam tiene que ayudar en cuatro entrenamientos, y solo hay un Cam.');
  while(S.f.a10t.length<A10T.length){
    const left=A10T.filter(x=>!S.f.a10t.includes(x.k));
    const dia=5+S.f.a10t.length*7;
    await N(`Día ${dia}. Quedan ${40-dia} días. ¿A qué entrenamiento va Cam?`);
    const i=await choose(left.map(x=>x.t));
    await left[i].f();
    S.f.a10t.push(left[i].k);heal();save()}
  await bg('patio','noche');music('alba');
  await N('Día treinta y tres. De noche, en el patio vacío, todas las chicas practican al mismo tiempo, cada una en su rincón. El hielo, la plata, la sangre, la luz, el fuego rosa, la llama negra.');
  await N('Desde la escalera, Cam las mira. Hace un mes eran compañeras de clase. Ahora parecen un ejército. Su ejército.');
  hideText();save();
}

// ---------- 4. La copia de sello
async function a10c4(){
  await bg('patio','noche');music('misterio');
  await N('Día treinta y cuatro. Medianoche. Vale lo cita en el patio vacío. Trae una tiza en una mano y la libreta de cuero de Aldric en la otra.');
  await say('vale','Le pedí a su madre que me la prestara una noche. La leí entera. Su padre escribía como peleaba: rápido y sin borrar.');
  await say('vale','Un sello puede copiar a una persona. No su alma. Solo lo que dejó escrito. Esta copia solo sabe lo que está en estas páginas.');
  await N('Vale dibuja un círculo en las baldosas. La tiza se enciende de azul. Del círculo sale un hombre hecho de luz azul, con una lanza partida y amarrada con alambre.');
  await N('Tiene la cara de su padre. La sonrisa de su padre. No tiene los ojos de su padre. Los ojos de la copia no miran a nadie.');
  await say('aldricS','Rodilla más baja.');
  await say('cam','...Papá.');
  await say('vale','No es él, Cam. Es su letra, caminando. Pero su letra sabe pelear. Mucho mejor que usted.');
  const i=await choose(['«Entonces que me enseñe.»','«No puedo pegarle a esa cara.»','Ponerse en guardia sin decir nada']);
  if(i===0)await say('aldricS','El rayo no se tira. Se suelta.');
  if(i===1){await say('vale','Entonces va a perder. Y adentro de la Grieta, alguien con una cara que usted quiere le va a pedir que baje la lanza.');S.f.a10aviso=1}
  if(i===2)await say('aldricS','Si Ysolde te dice que no, es que no.');
  await fightUntilWin({foe:'aldricS10',mercy:1,hpMul:1,atkMul:1,music:'jefe7',noWard:true,intro:'¡La copia de Aldric Drake levanta la Lanza Tormenta!',rule:'Solo. La copia pelea con el estilo de la Guardia de Tormenta.',endText:'La copia baja la lanza. Por un segundo, los ojos vacíos parecen mirarlo.'},'La copia lo tira de espaldas sobre las baldosas. «Rodilla más baja», repite. Y espera, como esperaba su padre.');
  await say('aldricS','Si un día mi hijo lee esto, que no aprenda mi lanza. Que aprenda la suya.');
  await N('Es la última línea de la libreta. La copia la dice, sonríe la sonrisa de su padre, y se apaga como una vela.');
  await N('Cam se queda solo con la tiza azul en el suelo. Levanta la lanza de Apolo. Y por primera vez no piensa en cómo la movería su padre.');
  S.f.tec_cam=1;sfx('lvl');flash();
  await black(['Cam deja de pelear como la Lanza Tormenta.','Empieza a pelear como la Lanza del Sol.'],'big',1);
  for(const o of newMoves()){sfx('lvl');await N(learnText(o))}
  await N('«Mediodía» y «Luz del Sol» siguen siendo suyas. La transformación, también. Pero ahora todo lo que hay antes pega como un sol de verano.');
  await say('vale','Cuando lo traiga de vuelta, dígale que su letra me enseñó a pelear de nuevo. A los cincuenta años. Qué vergüenza.');
  gainExp(320,'La lanza propia');
  hideText();save();
}

// ---------- 5. Ataque en la Academia
async function a10c5(){
  await bg(a10bg('ataque_academia','patio'),'noche');music('orden');
  await N('Día treinta y cinco. La última noche de entrenamiento. Están todos en el patio, celebrando con pan, queso y el vino que Valentine trajo de Astravel "para emergencias".');
  await N('Las campanas de la capilla suenan solas. Una vez.');
  await N('La ceniza empieza a caer del cielo como nieve gris.');
  shake();sfx('big');
  await say('nyx','¡Qué fiesta tan linda! Y no me invitaron. Otra vez.');
  await say('thane','...');
  await say('vesper','Vinimos a ahorrarles el viaje. La Grieta no es lugar para niños.');
  await say('vale','¡Todos atrás de mí!');
  await N('Nyx desaparece en una nube rosada y vuelve a aparecer en tres lugares a la vez. Cam tiene que elegir rápido quién pelea con él.');
  const opts=A10CHICAS.slice();const a=[];
  for(let n=0;n<2;n++){const i=await choose(opts.map(k=>`${n?'Y':'Con'} ${a10n(k)}`));a.push(opts[i]);opts.splice(i,1)}
  S.f.a10pareja=a.join(',');
  await say(a[0],'¡Por fin algo de práctica de verdad!');
  await fightUntilWin({foe:'nyx10',allies:a,mercy:1,hpMul:2.2,atkMul:1.3,music:'combate7',intro:'¡Nyx Sorrel ataca entre la ceniza!',rule:`${a10n(a[0])} y ${a10n(a[1])} pelean con sus técnicas nuevas.`,endText:'Nyx sale despedida contra la pared del patio. Se levanta riéndose, con la capa rota.'},`Nyx le pone la cara de ${a10n(a[0])} y le sonríe. Cam duda un segundo. Es suficiente. Se levanta.`);
  await say('nyx','Uy. Aprendieron cosas. Qué aburrido.');
  await N('Atrás, un rayo negro cruza el patio. No va hacia Cam. Va hacia la directora.');
  shake();sfx('zap');flash();
  await N('Vale levanta la mano derecha para dibujar un sello. El rayo se la atraviesa. La tiza se le cae y rueda por las baldosas.');
  await say('vale','...Ah.');
  await say('vesper','La mano que dibuja los sellos. Sin sello, no hay puerta. Sin puerta, no hay rescate. Sencillo.');
  await N('Thane levanta el martillo sobre la directora caída. Odile se pone delante, con el estoque de hielo.');
  await say('odile','Thane. No.');
  await say('thane','...Odile.');
  await say('odile','Te guardaba el pan porque te dormías en las reuniones y Erebo no te dejaba comer. ¿Te acuerdas? Yo sí. Baja el martillo.');
  await N('Thane mira el martillo. Mira a Odile. Mira el sol negro, que se ve hasta de noche.');
  await say('thane','...Ya no tengo hambre.');
  await N('Baja el martillo. Se da vuelta. Camina hacia la ceniza y desaparece en ella.');
  await say('nyx','¿Thane? ¡Thane! ¡Ugh! ¡Hombres!');
  await say('vesper','No importa. Ya está hecho. Y el regalo está entregado.');
  await N('Vesper levanta la vista. El sol negro, en el cielo nocturno, late. Una vez. Y crece. Mucho.');
  await say('vesper','Se comió la luz de toda su fiestita. Gracias. Ahora le quedan doce días, no cinco. Pero tampoco cuarenta.');
  await N('Cuando la ceniza se asienta, Nyx y Vesper ya no están.');
  gainExp(260,'La última noche de entrenamiento');
  hideText();save();
}

// ---------- 6. El sello al revés
async function a10c6(){
  await bg('enfermeria','');music('triste');
  await N('La enfermería. Alice lleva toda la noche junto a la directora. La mano derecha de Vale está vendada hasta el codo. Por debajo de las vendas se ve un color gris.');
  await say('alice','La curé tres veces. La herida se cierra. Pero la mano no le responde. El rayo le quemó algo que no es carne.');
  await say('vale','Sin mi mano no hay sello. Y sin sello, la puerta no sabe dónde abrirse. Puede abrirse en la plaza. O en el fondo del mar. O adentro de una montaña.');
  await say('rey','Entonces la abriremos con su mano izquierda.');
  await say('vale','Majestad, con la mano izquierda no sé ni firmar.');
  await N('Silencio. Odile está parada en la puerta. Lleva un rato ahí.');
  await say('odile','Yo puedo dibujarlo.');
  await say('vale','Señorita Fenwick, un sello de directora lleva treinta años aprender.');
  await say('odile','La Marca del Sol Negro me la dibujaron en el cuello. Trazo por trazo. Dolía en un orden. Me acuerdo del orden.');
  await say('odile','En el Observatorio, cuando la marca se rompió, vi su sello en el cuarto de Erebo. En un libro. Es el mismo dibujo. Al revés.');
  await N('Vale cierra los ojos. Cuando los abre, parece diez años más vieja. Y un poco aliviada.');
  await say('vale','...Así que ese fue el sello que me robaron hace diez años. Pensé que lo había perdido en la Noche de Ceniza.');
  await say('vale','Muéstreme. Con la tiza. Despacio.');
  const ok=await sello();
  if(ok>=3){await say('vale','Perfecto. Mejor que yo a su edad. No se lo diga a nadie.');aff('odile',3);S.f.a10selloOk=1}
  else{await say('vale','Casi. Va a practicar este dibujo hasta el día de la puerta. Mil veces. Yo le cuento.');aff('odile',2)}
  await say('odile','...Drake. Si me tiembla la mano en la plaza, no me mires. Me pones nerviosa.');
  const i=await choose(['«Te voy a mirar igual.»','«No te va a temblar.»','«Entonces miro a otro lado. Pero estoy ahí.»']);
  if(i===0){aff('odile',2);await say('odile','...Eres insoportable. Haz lo que quieras.')}
  if(i===1){aff('odile',1);await say('odile','No lo sabes. Pero gracias por decirlo como si lo supieras.')}
  if(i===2){aff('odile',3);await say('odile','...Eso está bien. Eso sí.')}
  await tecnica('odile','Sello de la Directora','Odile dibuja el sello en el aire con la punta del estoque. Queda flotando, azul y dorado, perfecto. Vale lo mira como se mira a una hija que no se tuvo.');
  hideText();save();
}

// ---------- 7. La noche antes
async function a10c7(){
  await bg('casa_nueva','noche');music('hogar');
  await N('Día treinta y nueve. La noche antes de la puerta.');
  await N('La casa nueva de los Drake nunca tuvo tanta gente. El rey se sienta en una silla de la cocina, que cruje. La madre de Cam le sirve sopa sin preguntarle si quiere. El rey dice que sí, gracias, señora Drake. Es la primera vez en su vida que alguien no le pregunta.');
  await say('mama','Le dejé la silla vacía a usted, majestad. Es la de mi marido. Mañana me la devuelven con él adentro, ¿sí?');
  await say('rey','...Sí, señora. Se la devuelvo.');
  await N('El rey va a quedarse afuera. Con el Cáliz en la mano, en la plaza, para que la puerta no se cierre. Lo decidió él, sin que nadie se lo pidiera. Las princesas lo saben. Ninguna dijo nada en toda la cena.');
  await say('stephanie','Papá.');
  await say('rey','Dime, hija.');
  await say('stephanie','No sueltes la copa. Aunque te duelan los brazos. Aunque te digan que ya está. No la sueltes hasta vernos salir.');
  await say('rey','No la voy a soltar. Ni aunque me lo pida su madre.');
  await say('natalie','Ella te lo va a pedir. Te va a decir que descanses. No le hagas caso. Por una vez.');
  await N('Más tarde, en el patio de atrás, alrededor de una fogata chica. Las chicas se van retirando a dormir una por una. Cam se queda un rato más.');
  await bg('fogata','noche');music('romance');
  await N('Una de ellas vuelve y se sienta a su lado. ¿Quién?');
  const el=a10elegida();
  const ord=el?[el,...A10CHICAS.filter(k=>k!==el)]:A10CHICAS;
  const i=await choose(ord.map(k=>a10n(k)));const k=ord[i];S.f.a10fogata=k;aff(k,3);
  const L={
    mary:['Mi madre me dijo hoy que la Grieta es como el lago congelado: no se pelea, se camina despacio.','Cam. Si allá adentro me da miedo, ¿me das la mano? No en la batalla. Antes. Un ratito.'],
    vanessa:['Huele a ceniza desde hace doce días. A ceniza y a algo dulce. Como en el Observatorio.','Vuelve. Es lo único que te pido. No me hagas aprender a vivir sin tu olor a sol. Es ridículo. Ya sé. Cállate.'],
    alice:['Recé por todos. Por ti dos veces. No me preguntes por qué dos.','Cuando lo traigas, quiero conocer a tu papá. Quiero saber de dónde sacaste esa cara de terco.'],
    melanie:['Mi padre me dijo que estaba orgulloso. En el patio. Delante de todos. Fue horrible. Fue lo mejor del año.','Mañana peleo a tu lado. No delante, no detrás. Al lado. Para que lo sepas.'],
    stephanie:['Mañana voy a ver a mi madre. Hace diez años que no la veo. ¿Y si no me reconoce? ¿Y si soy peor de lo que se imagina?','...No me mires así. Abrázame un segundo y no se lo cuentes a Natalie. Ni a nadie. Ni a ti.'],
    natalie:['Me aprendí de memoria todas las leyes del reino. Ninguna dice qué hacer cuando tu madre está adentro del cielo.','Gracias por quedarte callado en el consejo, el primer día. Fue lo más inteligente que dijo alguien.'],
    valentine:['En Astravel, la noche antes de una batalla, los prometidos se cuentan un secreto. Es tradición. Me la acabo de inventar.','Mi secreto es que tengo miedo. Ahí está. Ahora tú me debes uno, y me lo vas a pagar cuando volvamos.'],
    odile:['Mi madre me escribió. Dice que ya se levanta sola. Que cuando vuelva me hace galletas. Yo no sabía que mi madre sabía hacer galletas.','...Si no vuelvo, dile que me gustan con chocolate. No. Mejor vuelvo y se lo digo yo.']};
  for(const l of L[k])await say(k,l);
  await N('El fuego se apaga despacio. Ninguno de los dos se levanta para echarle leña.');
  gainExp(120,'La noche antes de la puerta');
  hideText();save();
}

// ---------- 8. Mediodía en la plaza
async function a10c8(){
  await bg('plaza_catedral','gold');music('catedral');
  await N('Día cuarenta. Mediodía en la plaza de la catedral.');
  await N('La plaza está vacía. Voss la hizo cerrar al amanecer. Solo quedan las losas, la catedral, y el lugar exacto donde hace diez años levantaron un cadalso.');
  await N('Arriba, los dos soles. El negro ya tapa la mitad del otro.');
  await say('voss','Si algo sale de esa puerta que no sean ustedes, lo detengo yo. Si sale alguno de ustedes llorando, también lo detengo. Para darle un pañuelo.');
  await say('felix','Y yo corro a avisar. Correr es lo que mejor hago. Y esconderme. Pero hoy no me escondo.');
  await N('El rey se arrodilla en el centro de la plaza y levanta el Cáliz con las dos manos. Cam se para frente a él, con la lanza de Apolo. Odile se pone entre los dos, con la tiza y el estoque.');
  await say('vale','Cuando el sol de verdad esté en lo más alto, al mismo tiempo. La luz de la lanza, la luz de la copa, el sello. Si uno se adelanta, la puerta se abre en el fondo del mar.');
  const r=await pulseGame({tip:'Toca cuando el anillo coincida: la lanza, la copa y el sello, al mismo tiempo',rounds:5,speed:1400,step:120,label:n=>['La lanza de Apolo','El Cáliz de los Kingless','El sello de Odile','Las tres juntas','¡Mediodía!'][n]});
  S.f.a10rito=r.hits;
  const mem=escenaFondo(a10bg('puerta_grieta','plaza_catedral'),{parts:'gold',nParts:110,look:[[640,360,1.04],[650,120,1.25],[650,380,1.15],[650,420,1.5]],glow:[{p:[650,400],r:300,col:'255,230,150',a:.45,from:1}],rays:{p:[650,60],from:1},flash:[1,3],shake:[1,3]});
  await black([r.hits>=4?'Los tres golpes de luz caen juntos, como una sola campana.':'La luz tiembla, se corta, vuelve. Odile aprieta los dientes y repasa el sello con la mano izquierda. Aguanta.',
    'En el aire, sobre las losas, se abre una puerta.','No es de madera ni de piedra. Es un marco de luz dorada, alto como la catedral, y del otro lado hay un atardecer que no termina nunca.','Huele a pan.']);
  await mem.stop();
  await bg('plaza_catedral','gold');
  await say('rey','¡Vayan! ¡No sé cuánto aguanto! ¡Vayan!');
  await say('stephanie','¡Ni se te ocurra soltarla, papá!');
  await N('Cam mira para atrás una sola vez. Su madre y Yvel están detrás de la línea de la guardia. Yvel levanta la mano. Su madre no. Su madre solo lo mira, como se mira a alguien para acordarse bien de su cara.');
  await N('Cruzan la puerta. Uno por uno. Cam primero.');
  gainExp(220,'La puerta de mediodía');
  hideText();save();
}

// ---------- 9. Adentro
async function a10c9(){
  await bg('limbo','gold');music('limbo');
  await N('Adentro de la Grieta es siempre la misma hora: ese minuto del atardecer en que todo es dorado y nadie quiere irse a su casa.');
  await N('Islas de tierra flotan en el aire. En cada una, un recuerdo de alguien: un columpio, un barco, una ventana con una vela. El viento huele a pan y a ceniza al mismo tiempo.');
  await say('valentine','Esto es... bonito. No me gusta que sea bonito. Las cosas peligrosas no deberían ser bonitas.');
  await say('vanessa','Huele a ceniza dulce. Como en el Observatorio. Alguien de la Orden estuvo aquí.');
  await N('En la isla más cercana hay una mujer de espaldas, con un vestido rosa gastado, sosteniendo algo invisible con los dos brazos estirados. Como quien sostiene una puerta muy pesada.');
  await say('rosalind','...¿Stephanie? ¿Natalie?');
  const mem=escenaFondo(a10bg('reencuentro','limbo_rosalind'),{parts:'petal',nParts:90,look:[[640,360,1.04],[640,300,1.3],[640,340,1.08]],glow:[{p:[640,280],r:300,col:'255,180,210',a:.35,from:1}]});
  await black(['Stephanie corre primero. Natalie camina, muy rápido, como si correr fuera de mala educación. A la mitad del camino, corre también.','La reina las abraza con un solo brazo. El otro sigue estirado, sosteniendo la herida.','Diez años. Nadie dice nada durante un rato largo. Nadie tiene que decirlo.']);
  await mem.stop();
  await bg('limbo_rosalind','gold');
  await say('rosalind','Crecieron. Crecieron tanto. Stephanie, tienes mi carácter, pobrecita. Natalie, tienes la cara de tu padre cuando piensa. Qué injusticia.');
  await say('natalie','Mamá. Papá está afuera. Sostiene la copa. Dijo que no la va a soltar ni aunque se lo pidas tú.');
  await say('rosalind','...Ese hombre. Diez años y sigue sin hacerme caso.');
  await N('Después mira a Cam. Lo reconoce. Y le cambia la cara.');
  await say('rosalind','Muchacho. ¿Qué haces aquí? Si estás aquí... ¿entonces quién vino hace tres días?');
  await bg(a10bg('mesa_vacia','limbo_solos'),'gold');music('misterio');
  await N('La isla de la mesa. Cam la reconoce del sueño de Yvel. Una cocina dorada, una mesa de madera, pan todavía tibio. Y una silla caída en el suelo.');
  await N('La puerta de atrás está abierta. Del otro lado no hay atardecer. Hay oscuridad, y escalones que bajan.');
  await say('rosalind','Hace tres días, tú entraste por esa puerta. Tu cara. Tu voz. Tu lanza, aunque más opaca. Dijiste: «Papá, ya está. Vine a buscarte. Ven conmigo.»');
  await say('rosalind','Aldric soltó la herida. Por primera vez en diez años. Para abrazarte. Te siguió por esa puerta, hacia abajo. Y no volvió.');
  await say('cam','Yo no vine. Yo estaba en el patio. Estaba...');
  if(S.f.a10aviso)await N('«Adentro de la Grieta, alguien con una cara que usted quiere le va a pedir que baje la lanza.» Cam se acuerda de las palabras de Vale. Se le hiela la espalda.');
  await say('vanessa','Ceniza dulce. Y perfume de rosas. Cam. Esto lo hizo...');
  await say('odile','Nyx. La que tiene mil caras. Nos distrajo en el patio y mientras tanto... ya tenía una cara puesta. La tuya.');
  await N('Desde abajo de los escalones, desde la oscuridad, sube una voz. Tranquila. Amable. Como la de un maestro de escuela.');
  await say('erebo','Bienvenido, joven Drake. Llegaste justo a tiempo para la cena.');
  await say('erebo','Tu padre está aquí conmigo. Pregunta por ti. Bueno: pregunta por el otro tú. Todavía no sabe que hay dos.');
  await say('erebo','Baja. Trae a las ocho. Hay sillas para todos.');
  await N('Cam aprieta la lanza de Apolo. Alrededor, sin que nadie lo diga, ocho chicas se ponen en guardia al mismo tiempo. Hielo, plata, sangre, luz, acero, fuego rosa, llama negra, escarcha.');
  await say('cam','Vamos a bajar.');
  await say('cam','Pero no a cenar.');
  await black(['FIN DEL ACTO 10','Continuará · Acto 11'],'big',1);
  const a=S.aff,t=['mary','odile','melanie','valentine','vanessa','alice','stephanie','natalie'].filter(tecOn).length;
  await black([`Nivel de Cam: ${S.lv}`,`Odile ♥ ${a.odile||0}   ·   Valentine ♥ ${a.valentine||0}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}`,`Melanie ♥ ${a.melanie}   ·   Mary ♥ ${a.mary}   ·   Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}`,
    `Técnicas nuevas aprendidas: ${t} chicas, y la lanza propia de Cam.`,
    'Abrieron la puerta de la Grieta a mediodía. La reina Rosalind está a salvo.',
    'Aldric Drake bajó con alguien que tenía la cara de su hijo.',
    S.f.a10fogata?`La noche antes de la puerta, Cam se sentó junto a ${CH[S.f.a10fogata].n}.`:''].filter(Boolean),'',1);
  hideText();save();
}

const ACT10=[a10c0,a10c1,a10c2,a10c3,a10c4,a10c5,a10c6,a10c7,a10c8,a10c9];

// =====================================================================
// ===================== ACTO 11 · Dentro de la Grieta =================
// =====================================================================
const A11TITULO='Dentro de la Grieta';
function a11(){return !!(S.f&&S.f.a11)}
Object.assign(CH,{
  pip:{n:'Pip',c:'#ffd8a0',img:'yvel'},
  guardianG:{n:'El Guardián de la Grieta',c:'#c88aff',img:'portador'}
});
const A11P=new Set(/*A11P*/["guardian", "pip"]);
ASSETS.push(.../*A11ASSETS*/["grieta_escalera", "grieta_puentes", "rio_olvido", "campo_sincara", "galeria_voces", "bosque_hollin", "cena_erebo", "corazon_grieta", "jardin_colores", "reencuentro_padre", "muerte_aldric", "cam_descontrol", "grieta_explota", "guardian_full", "pip_full"]);
function a11bg(name,fb){return ASSETS.includes(name)?name:fb}
if(A11P.has('guardian'))CH.guardianG.img='guardian';
if(A11P.has('pip'))CH.pip.img='pip';
// el padre de Cam, flaco y gastado, después de diez años en la Grieta
{const d=Object.getOwnPropertyDescriptor(CH.aldric,'img'),g=d&&(d.get||(()=>d.value));
  Object.defineProperty(CH.aldric,'img',{get(){return a11()&&A11P.has('aldric_grieta')?'aldric_grieta':(g?g():'aldric')},configurable:true})}

Object.assign(LOOK,{
  ereboL:{skin:'#f4efe6',hair:'#e8e2f0',hair2:'#ffd76a',style:'long',top:'#2a1440',top2:'#160a26',sleeve:'#f0eaf6',chest:'#ffd76a',badge:'#0a0610',dress:'#f0eaf6',dress2:'#2a1440',trim:'#ffd76a',belt:'#ffd76a',legs:'#160a26',cape:'#3a1a5a',boot:'#0a0610',wpn:'staff',eye:'#0a0610'},
  sincara:{skin:'#1a1020',hair:'#0a0610',style:'short',top:'#241634',top2:'#120a1c',chest:'#3a2450',sleeve:'#241634',legs:'#120a1c',belt:'#c8304a',cape:'#05030a',boot:'#05030a',wpn:'sword',eye:'#ff3a5a'}
});
Object.assign(FOES,{
  sombra11:{n:'Lobo de la Grieta',hp:150,atk:34,def:11,exp:60,spr:'alpha',sc:2.2,weak:'mag',tier:'common',moves:[
    {n:'Mordida de hollín',pow:1.1,acc:92,w:5},{n:'Aullido sin eco',fx:{st:'accDown',ch:60},w:2},{n:'Zarpazo doble',pow:.6,acc:90,hits:2,w:2}]},
  diablo11:{n:'Diablillo de la Grieta',hp:140,atk:33,def:10,exp:55,spr:'diablillo',sc:2.4,weak:'mag',tier:'common',moves:[
    {n:'Chispa negra',pow:1,acc:94,w:5},{n:'Risita',fx:{st:'atkDown',ch:50},w:2},{n:'Bola de ceniza',pow:1.4,acc:80,w:2}]},
  centinela11:{n:'Centinela de la Grieta',hp:220,atk:36,def:15,exp:90,spr:'centinela',sc:2.4,weak:'mag',tier:'elite',moves:[
    {n:'Puño de piedra',pow:1.2,acc:90,w:5},{n:'Temblor',pow:.7,acc:95,fx:{st:'stun',ch:25},w:2},{n:'Muro de ceniza',buff:'def',w:1}]},
  sincara11:{n:'Caballeros sin cara',hp:320,atk:44,def:18,exp:260,spr:'sincara',sc:2.6,human:1,tier:'elite',moves:[
    {n:'Tajo sin nombre',pow:1.1,acc:93,w:5},{n:'Cerrar filas',buff:'def',w:1},{n:'Tres espadas',pow:.5,acc:90,hits:3,w:2},{n:'Estocada vacía',pow:1.6,acc:80,fx:{st:'bleed',ch:30},w:2}]},
  falso11:{n:'Sombra que imita voces',hp:260,atk:42,def:15,exp:160,spr:'acolito',sc:2.6,human:1,tier:'elite',moves:[
    {n:'Voz de tu madre',fx:{st:'accDown',ch:80},w:2},{n:'Abrazo de humo',pow:1.1,acc:92,drainPm:5,w:5},{n:'Grito',pow:1.5,acc:82,fx:{st:'stun',ch:20},w:2}]},
  raices11:{n:'Raíces de hollín',hp:300,atk:43,def:17,exp:200,spr:'hambre',sc:1.6,weak:'mag',tier:'elite',moves:[
    {n:'Latigazo',pow:1.1,acc:92,w:5},{n:'Enredar',fx:{st:'stun',ch:30},w:2},{n:'Savia negra',pow:.8,acc:90,fx:{st:'bleed',ch:40},w:2}]},
  nyx11:{n:'Nyx Sorrel',hp:1600,atk:48,def:17,exp:800,spr:'nyx',sc:2.6,human:1,fem:1,weak:'fis',tier:'boss',bigN:'Mil Caras',moves:[
    {n:'Tu propia cara',fx:{st:'accDown',ch:80},w:2},{n:'Espejo roto',pow:1,acc:94,w:5},{n:'Cuatro Nyx',pow:.45,acc:90,hits:4,w:2},{n:'Susurro',pow:.8,acc:92,drainPm:8,w:2},{n:'Beso de humo',pow:1.7,acc:78,fx:{st:'stun',ch:20},w:2}]},
  guardian11:{n:'El Guardián de la Grieta',hp:2400,atk:50,def:21,exp:1400,spr:'portador',spr2:'portador2',sc:3.4,tier:'boss',weak:'mag',bigN:'Cerrojo del Mundo',moves:[
    {n:'Cadenas',pow:1.1,acc:92,fx:{st:'atkDown',ch:40},w:5},{n:'Peso de diez años',pow:1.6,acc:84,w:2},{n:'Mil manos',pow:.45,acc:90,hits:4,w:2},{n:'Ojo del cerrojo',fx:{st:'accDown',ch:70},w:1},{n:'Tragar la luz',pow:.9,acc:92,drainPm:9,w:2}]},
  erebo11:{n:'Erebo, el Maestro',hp:2600,atk:40,def:20,exp:1500,spr:'ereboL',sc:2.8,human:1,tier:'boss',bigN:'Sol de Porcelana',moves:[
    {n:'Rayo negro',pow:1,acc:92,w:5},{n:'Clase magistral',fx:{st:'atkDown',ch:50},w:2},{n:'Grietas de oro',pow:.5,acc:90,hits:3,w:2},{n:'Sonrisa de porcelana',fx:{st:'accDown',ch:60},w:1}]}
});
Object.assign(TIER,{sombra11:'common',diablo11:'common',centinela11:'elite',sincara11:'elite',falso11:'elite',raices11:'elite',nyx11:'boss',guardian11:'boss',erebo11:'boss'});

function a11defaults(){
  S.f.act=11;S.eclipse=true;S.f.uni=true;S.f.stUni=1;S.f.verano=0;S.f.nat=1;S.f.felixIn=true;S.f.a7=1;S.f.a8=1;S.f.a9=1;S.f.a10=1;S.f.a11=1;S.f.a9libre=1;S.f.a10gear=1;
  if(S.f.lanza!=='apolo'||!S.f.apoloForm||!S.f.eclTotalVisto){if(S.lv<=1){S.lv=48;S.exp=0}S.f.lanza='apolo';S.f.apoloForm=1;S.f.mAwake=1;S.f.vAwake=1;S.f.aAwake=S.f.aAwake||1;S.f.melAwake=S.f.melAwake||1;
    S.f.rtVanessa=S.f.rtVanessa||'amiga';S.f.rtMary=S.f.rtMary||'amiga';S.f.rtSteph=S.f.rtSteph||'libre';S.f.rtAlice=S.f.rtAlice||'amiga';S.f.rtMelanie=S.f.rtMelanie||'amiga';
    for(const k of['mary','alice','vanessa','melanie','stephanie'])S.aff[k]=Math.max(S.aff[k]||0,34);S.aff.natalie=Math.max(S.aff.natalie||0,32);S.aff.valentine=Math.max(S.aff.valentine||0,26);S.aff.felix=Math.max(S.aff.felix||0,24);S.aff.odile=Math.max(S.aff.odile||0,24)}
  // las técnicas del Acto 10 se quedan (si alguien llega sin ellas, se las damos)
  S.f.tec_cam=1;for(const k of A10CHICAS)S.f['tec_'+k]=1;
  S.f.yvelCurada=1;S.f.casaNueva=1;S.f.eclTotalVisto=1;S.aff.odile=S.aff.odile||0;
  for(const k in S.f)if(/^(playa|eclTotal|solarOn|a11\w+|gr_.*)$/.test(k)&&k!=='a11')delete S.f[k];
  S.pot=Math.max(S.pot,4);heal();save();
}
function a11n(k){return CH[k].n.split(' ')[0]}
function a11elegida(){const e=S.f.a8eleccion;return e&&e!=='todas'&&CH[e]?e:null}
// ¿con quién tiene Cam un momento en este grupo? la elegida del Acto 8, o todas si eligió a todas (o a ninguna)
function a11romance(k){const e=S.f.a8eleccion;if(!e||e==='todas')return 'corto';return e===k?'largo':null}

// ---------- el laberinto de ceniza (bajar por la Grieta oscura)
const GRIETA_MAP=[
'########################################',
'#P,,,,#,,,,,,,,,,#,,,,,,,,,,#,,,,,,,,,,#',
'#,##,,#,,######,,#,,######,,#,,####,,,,#',
'#,##,,,,,#,,,,#,,,,,#,,,,#,,,,,#,,#,,w,#',
'#,##,####,,~~,#,#####,,~~#####,#,,#,,,,#',
'#,,,,#,,,,,~~,,,,,,,,,,~~,,,,,,#,,####,#',
'####,#,######,#######,,####,####,,#,,,,#',
'#,,,,#,,,,,,#,,,,,,,#,,#,,,,,,,,,,#,,~~#',
'#,####,####,#,####,,#,,#,,######,###,~~#',
'#,,,,,,#,,,,#,#,,#,,,,,#,,#,,,,#,,,,,,,#',
'######,#,~~,#,#,,######,,#,,s,,######,,#',
'#,,,,,,#,~~,,,#,,,,,,,,,,#,,,,,,,,,,#,,#',
'#,######,######,##########,#####,##,#,##',
'#,,,,,,#,,,,,,,,,,,#,,,,,,,,,,,#,,,,#,,#',
'#####,,#,######,##,#,######,##,#,####,,#',
'#,,,,,,#,,,,,,#,,,,#,#,,,,#,,,,#,,,,,,,#',
'#,######,~~~~,#,####,#,,V,#,####,#####,#',
'#,,,,,,,,~~~~,#,,,,,,#,,,,#,,,,,,,,,,,,#',
'#,#####,,,,,,,########,,###,~~,#######,#',
'#,,,,,#,,w,,,,,,,,,,,,,,,,,,~~,,,,A,,,E#',
'########################################'];
const GRIETA11={id:'grieta',pre:'gr_',theme:'grieta',need:0,hud:'La Grieta',vflag:'grV',get:()=>0,set:()=>{},foes:{w:'sombra11',s:'diablo11',A:'centinela11'},map:GRIETA_MAP};
function buildGrietaLayer(c,p,r){const M=FD.map,x=p.x;
  x.fillStyle='#0a0612';x.fillRect(0,0,c.width,c.height);
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const ch=M[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='#'){p.r(X0,Y0,T,T,'#1a1024');p.r(X0,Y0+T-3,T,3,'#0e0818');
      if(r()<.35)p.l(X0+r()*16,Y0+r()*16,X0+r()*16,Y0+r()*16,r()<.5?'#7a2ac8':'#b0204a');
      if(r()<.08){p.r(X0+6,Y0+5,3,3,'#ff4a7a');p.r(X0+7,Y0+6,1,1,'#ffd0e0')}continue}
    if(ch==='~'){p.r(X0,Y0,T,T,'#04020a');for(let i=0;i<3;i++)p.r(X0+r()*12,Y0+r()*14,2,2,i%2?'#8a3aff':'#3a0e5a');continue}
    p.r(X0,Y0,T,T,'#2a1e36');p.r(X0,Y0,T,1,'#1a1226');p.r(X0,Y0,1,T,'#1a1226');
    if(r()<.12)p.r(X0+r()*12,Y0+r()*12,3,2,'#5a1a3a');
    if(r()<.06)p.r(X0+r()*13,Y0+r()*13,2,2,'#c88aff');
    if(ch==='E'){p.r(X0,Y0-10,T,26,'#3a2a10');p.r(X0+2,Y0-8,12,22,'#ffd76a');p.r(X0+4,Y0-6,8,18,'#fff2c0');p.r(X0,Y0-12,16,3,'#c89a3a')}}
  return c}

// ---------- el Río que olvida: pregunta por lo que pasó (si fallan, el río se lleva un recuerdo)
async function rioOlvida(){
  const Q=[
    {q:'«Para cruzar, denme un recuerdo verdadero. ¿Cómo se llamó la noche en que se abrió la Grieta, hace diez años?»',o:['La Noche de Ceniza','La Noche Sin Luna','El Eclipse Rojo'],a:0},
    {q:'«¿De qué dios es la lanza que lleva el muchacho?»',o:['De Helios','De Apolo','De Ares'],a:1},
    {q:'«¿Qué le dibujaron a la de la trenza en el cuello?»',o:['Una luna de escarcha','La Marca del Sol Negro','Un sello de la Academia'],a:1},
    {q:'«¿Qué sostuvo el rey en la plaza para abrir la puerta?»',o:['Una espada','El Cáliz de los Kingless','La corona'],a:1},
    {q:'«¿A qué olía la Grieta cuando se abrió la puerta?»',o:['A pan','A rosas','A sal'],a:0}];
  const qs=Q.sort(()=>Math.random()-.5).slice(0,3);let ok=0;
  for(const q of qs){await N(q.q);const i=await choose(q.o);
    if(i===q.a){ok++;sfx('frost');flash('#bfe8ff');await N('Mary pone la mano en el agua negra. Una piedra de hielo azul sube desde el fondo, firme. Un paso más.')}
    else{sfx('bad');shake();await N('El agua sube y le moja los tobillos a Odile. Se queda quieta un segundo, con la cara en blanco.');
      await say('odile',['...¿Cómo se llama mi perro? Yo tenía un perro. ¿Tenía un perro?','Se me fue el nombre de mi profesora de baile. No es importante. ...Era importante.','¿Por qué estoy enojada? Estaba enojada por algo. Ah. Contigo. Ya me acordé.'][Math.floor(Math.random()*3)]);
      await say('mary','La agarro yo. Contesta bien la próxima, Cam, por favor. Que el agua está fría y se le olvidan las cosas.')}}
  return ok}

// ---------- las voces: ¿es de verdad o es una sombra imitando?
async function voces(){
  const V=[
    {v:'«¡Cam! ¡Hijo! Estoy aquí, a la izquierda. Ven, que se te enfría la sopa.»',real:false,pista:'Vanessa arruga la nariz: «Ceniza dulce». Alice no ve ninguna luz donde suena la voz.',por:'Tu madre nunca te dice que se enfría la sopa. Te dice que te la tomes caliente o no te la tomas.'},
    {v:'«Drake. Soy yo, Voss. Me caí por la puerta detrás de ustedes. Tengo la pierna rota. Ayúdame.»',real:false,pista:'Alice ve sombra, no luz. Y Voss se quedó afuera con la guardia, en la plaza.',por:'Voss no pide ayuda. Voss da órdenes, aunque tenga la pierna rota.'},
    {v:'Un llanto bajito, de niño, detrás de una piedra. No dice nada. Solo llora.',real:true,pista:'Alice ve una lucecita cálida, del tamaño de una vela. Vanessa no huele ceniza. Huele a pan quemado.',por:''},
    {v:'«¿Alice? Hija. Soy yo. La madre superiora. Te perdono por haberte ido. Ven a rezar conmigo.»',real:false,pista:'Alice se queda muy quieta. «La madre superiora nunca me perdonó nada. Nunca.»',por:'La de verdad todavía está enojada. Y está en la capital, rezando por todos.'},
    {v:'«...Vanessa. Mi niña. Tu padre te manda decir que está orgulloso.»',real:false,pista:'Vanessa sonríe con los colmillos. «Mi padre no le manda decir nada a nadie. Me lo dice él. Gritando.»',por:'Un Baltimore no manda recados.'},
    {v:'Una voz cansada, de hombre, muy lejos, cantando algo bajito. Una canción de cuna.',real:true,pista:'Alice ve una luz azul, débil, al fondo. Vanessa huele a tormenta. A lluvia sobre hierro.',por:''}];
  const pick=[...V.filter(q=>!q.real).sort(()=>Math.random()-.5).slice(0,2),...V.filter(q=>q.real)].sort(()=>Math.random()-.5);
  let ok=0,mal=0;
  for(const q of pick){await N(q.v);await N(q.pista);
    const i=await choose(['«Es de verdad. Vamos.»','«Es una sombra. No le hagan caso.»']);
    const dijoReal=i===0;
    if(dijoReal===q.real){ok++;sfx('ok');
      if(q.real){if(/niño/.test(q.v)){S.f.a11nino=1;await N('Detrás de la piedra hay un niño de ceniza, transparente, abrazado a sus rodillas. Alice le pone la mano en la cabeza. El niño deja de llorar, sonríe, y se apaga como una vela que ya no hace falta.')}
        else{S.f.a11cancion=1;await N('La canción viene de muy abajo. Cam no la conoce. O sí. Le da sueño y ganas de llorar al mismo tiempo. Una canción que alguien le cantaba cuando tenía cuatro años.')}}
      else await N('La voz se queda esperando. Después se ríe, con la risa equivocada, y se deshace en humo. '+q.por)}
    else{sfx('bad');mal++;
      if(q.real){await N('Siguen de largo. Detrás, la luz se apaga despacio. Alice se da vuelta dos veces. A la tercera ya no hay nada que mirar.');aff('alice',-1)}
      else{await N('Dan tres pasos hacia la voz. La voz deja de ser una voz. Es una sombra con muchos brazos, y todos los brazos tienen manos.');shake();
        const won=await battle({foe:'falso11',music:'combate7',allies:['vanessa','alice'],hpMul:.8});if(!won){heal();await N('La sombra lo arrastra hacia el humo. Vanessa le muerde la mano a la sombra, que no tiene mano. Funciona igual.');hideText()}
        await bg(a11bg('galeria_voces','grieta_escalera'),'night')}}}
  return {ok,mal}}

// ---------- el descontrol de Cam: Black Sun sin freno
async function blackSunDescontrol(){
  S.f.solarOn=1;S.f.eclTotal=1;S.f.a11descontrol=1;
  const won=await battle({foe:'erebo11',music:'total',noPot:true,endAt:.45,hpMul:1.1,atkMul:.75,intro:'¡Cam ya no escucha a nadie!',rule:'Black Sun sin control. Nada de pociones. Solo la rabia.',endText:'La máscara de Erebo se parte por la mitad. Debajo no hay una cara: hay otra máscara, más vieja.'});
  if(!won){heal();await N('Erebo lo tira al suelo. Cam se levanta. No le importa nada. Se levanta otra vez.');hideText();
    await battle({foe:'erebo11',music:'total',noPot:true,endAt:.7,hpMul:.9,atkMul:.5,intro:'¡Cam se levanta con los ojos en negro!',rule:'Nada lo para.',endText:'La máscara de Erebo se parte por la mitad.'})}
  return true}

// =====================================================================
// =========================== ACTO 11 · historia =======================
// =====================================================================
const A11G=[
  {k:'hielo',t:'El puente de hielo: Mary y Odile',f:()=>a11hielo()},
  {k:'acero',t:'El puente de acero: Melanie y Valentine',f:()=>a11acero()},
  {k:'sangre',t:'El puente de sangre y luz: Vanessa y Alice',f:()=>a11sangre()},
  {k:'llama',t:'El puente de fuego: Stephanie y Natalie',f:()=>a11llama()}];

// momentos de romance según lo que Cam eligió en el Acto 8
const A11ROM={
  mary:{corto:'Cam. Me diste la mano en la escalera sin que te lo pidiera. Me acuerdo de lo que te dije en la fogata. Gracias.',
    q:'Mary se sienta en una piedra de hielo, con las rodillas contra el pecho. Le tiembla la escarcha de las pestañas.',
    o:['Darle la mano, como prometió','Abrazarla para que deje de temblar','«Cuando salgamos, patinamos en el lago. En invierno, como la gente normal.»'],
    r:[[4,'...Te acordaste. Del ratito antes. No en la batalla. Antes.'],[3,'Estás tibio. Siempre estás tibio. Es injusto.'],[5,'¿En invierno? Qué aburrido. ...Sí. Sí quiero.']]},
  odile:{corto:'Si me tiembla la mano otra vez, no me mires. ...Bueno. Mírame un poco.',
    q:'Odile se queda atrás de Mary, con el estoque en la mano. No lo suelta ni para respirar.',
    o:['«Ya no estás sola, Odile.»','Pararse a su lado, sin decir nada','«¿Galletas con chocolate, entonces?»'],
    r:[[3,'Ya sé. Por eso me da tanto miedo. Antes no tenía nada que perder.'],[4,'...Eso. Así. Hablas demasiado, pero a veces no.'],[5,'¡Cállate! ...Con chocolate. Y tú vienes a comerlas. Es una orden de la Clase de Honor.']]},
  melanie:{corto:'Al lado, Drake. No delante. Te lo dije en la fogata y lo sostengo.',
    q:'Melanie se limpia la espada con la capa. Tiene un corte en la mejilla y no lo ha notado.',
    o:['Limpiarle el corte con el pañuelo','«Peleaste como tu padre.»','«Peleaste como tú.»'],
    r:[[4,'...Tienes las manos suaves para alguien que pega tan fuerte. No se lo digas a nadie.'],[1,'Mi padre pelea mejor. Pero gracias.'],[5,'Eso es lo más bonito que me han dicho en la vida. Y me lo dices en el infierno. Típico.']]},
  valentine:{corto:'Me debes un secreto, prometido. No te mueras antes de pagármelo.',
    q:'Valentine se arregla el pelo plateado con los dedos, como si estuvieran en un baile y no en la Grieta.',
    o:['Pagarle el secreto que le debe','«Estás preciosa hasta aquí.»','Quitarle una pluma de ceniza del pelo'],
    r:[[5,'...Eso no lo sabía nadie. Ahora lo sé yo. Ya no me lo puedes quitar. Es mío.'],[3,'¡Ya sé! Pero gracias por notarlo con tanta seriedad.'],[4,'Ahí está. Me tocaste el pelo. En Astravel eso es casi una boda. Ya veremos.']]},
  vanessa:{corto:'Hueles a sol. Aquí abajo es lo único que huele bien. No te alejes.',
    q:'Vanessa se queda mirando la oscuridad. Los colmillos le asoman sin querer.',
    o:['«¿Tienes hambre? Toma.» Ofrecerle la muñeca','Pararse entre ella y la oscuridad','«Me gusta cuando sonríes con colmillos.»'],
    r:[[5,'...Idiota. No. Sí. Un poquito. ...Gracias. Sabes a mediodía.'],[3,'Yo soy la que da miedo aquí, Drake. Pero está bien. Quédate ahí.'],[4,'Nadie me había dicho eso. Nunca. Voy a sonreír más. Solo contigo.']]},
  alice:{corto:'Sigo rezando dos veces por ti. Aquí abajo, tres.',
    q:'Alice tiene la luz encendida en la palma de la mano. Le cuesta. Le sudan las sienes.',
    o:['Poner la mano debajo de la suya, para que no tenga que sostenerla sola','«Descansa. Yo alumbro.» Encender la lanza','«¿Por qué tres?»'],
    r:[[5,'...Así pesa menos. Mucho menos. No la quites.'],[3,'Tu luz es bonita. Es de sol. La mía es de vela. Las dos alumbran.'],[4,'La tercera es para mí. Para que me dejes conocer a tu papá. Ya te lo dije. Soy terca.']]},
  stephanie:{corto:'Mi madre te miró raro en la isla. Como se mira a un yerno. No digas nada.',
    q:'Stephanie camina muy rápido, con las mejillas rojas. Está enojada con la oscuridad, con el puente y con el mundo.',
    o:['Tomarla de la muñeca para que camine más despacio','«Tu mamá te reconoció al instante.»','«Te ves linda enojada.»'],
    r:[[4,'¡Suéltame! ...No. No me sueltes. Es una orden real.'],[5,'...Sí, ¿verdad? Me dijo que tengo su carácter. Pobrecita. ...Gracias, Cam.'],[3,'¡CAM! ¡No es el momento! ...Dilo otra vez cuando salgamos.']]},
  natalie:{corto:'Fuiste lo más inteligente del consejo. Aquí abajo sigue siendo verdad.',
    q:'Natalie se queda mirando la llama negra en su mano, muy seria. Parece que está leyendo algo que nadie más ve.',
    o:['«¿En qué piensas?»','Sentarse a su lado y esperar','«Tu llama es la más bonita de todas.»'],
    r:[[3,'En que no hay ley para esto. Así que la voy a escribir yo. Artículo uno: Drake vuelve vivo.'],[5,'...Eres el único que sabe que a veces lo que necesito es silencio. Gracias.'],[4,'Es negra, Drake. ...Nadie me dijo nunca que lo negro podía ser bonito.']]}
};
async function a11rom(k){
  const t=a11romance(k);if(!t)return;const R=A11ROM[k];
  if(t==='corto'){await say(k,R.corto);aff(k,1);return}
  await bg(S.f.a11fondo||'limbo','night');music('romance');
  await N(R.q);await momento(k,R.o,R.r);S.f['a11rom_'+k]=1}

// ---------- 0. La escalera
async function a11c0(){
  a11defaults();music('tension');
  await black(['ACTO 11',A11TITULO],'big',1);
  await bg(a11bg('mesa_vacia','limbo_solos'),'gold');
  await N('La cocina dorada. La silla caída. La puerta de atrás, abierta hacia abajo.');
  await say('rosalind','Yo no puedo bajar. Si suelto la herida, se abre. Diez años sosteniéndola con un brazo. Aguanto un poco más.');
  await say('stephanie','Mamá, te sacamos de aquí. Primero a él, después a ti. Pero te sacamos.');
  await say('rosalind','Ya lo sé, mi amor. Por eso tengo miedo. Una madre no quiere ver a sus hijas bajar esa escalera.');
  await N('La reina mira a Cam. Habla bajito, solo para él.');
  await say('rosalind','Tu padre me hablaba de ti todos los días. «Cam tiene seis años. Cam tiene diez. Cam ya debe ser más alto que su madre.» Tráelo. Que me cuente él cuánto mides.');
  await bg(a11bg('grieta_escalera','cripta'),'night');music('misterio');
  await N('Del otro lado de la puerta, la Grieta deja de ser bonita.');
  await N('La escalera es de piedra negra y baja en espiral, sin baranda. Las paredes tienen venas moradas y rojas que laten despacio, como un corazón que no es de nadie. No hay sol. Hay luz solo donde ellos la traen.');
  await N('La lanza de Apolo alumbra el escalón siguiente. El hielo de Mary, el de al lado. El fuego de Stephanie, la pared. Así bajan: alumbrando de a un paso.');
  await say('valentine','Ahora sí. Esto sí es peligroso. Me siento mucho mejor.');
  await say('natalie','Las paredes están hechas de lo mismo que el sol negro. Ceniza apretada. Todo esto es suyo, Drake. De Erebo. Es su casa.');
  await say('vanessa','Abajo hay cosas que respiran. Muchas. Y tienen hambre.');
  await N('Al pie de la escalera, la piedra se abre en pasillos que se cruzan, se separan y vuelven a cruzarse. Un laberinto. Al fondo, muy lejos, una sola luz dorada.');
  await say('odile','Si nos separamos aquí, nos pierden. Vamos detrás de la lanza. Todas. Cam, tú adelante.');
  toast('Cruza el laberinto de ceniza hasta la luz dorada. Las sombras rondan los pasillos.',4200);
  heal();S.pot=Math.max(S.pot,4);save();music('sigilo');
  await forest({
    fight:async k=>{bgEl.style.backgroundImage=`url(assets/${a11bg('grieta_escalera','cripta')}.jpg)`;bgEl.className='night';
      const al=[['mary','stephanie'],['vanessa','melanie'],['alice','valentine'],['natalie','odile']][Math.floor(Math.random()*4)];
      const ok=await battle({foe:k,music:'combate7',allies:al});if(!ok){heal();await N(`Las sombras lo tumban contra la pared. ${a11n(al[0])} lo levanta del cuello de la capa. «Arriba. Aquí no se descansa.»`);hideText()}return ok},
    v:async()=>{await bg(a11bg('grieta_escalera','cripta'),'night');
      await N('En un rincón del laberinto hay una niña sentada en el suelo. Es de ceniza, un poco transparente, con un vestido de los de hace diez años. Abraza una muñeca de trapo sin cara.');
      await say('pip','¿Tú tienes luz? Hace mucho que no veo luz. Me llamo Pip. Me perdí en la Noche de Ceniza. Estaba buscando a mi mamá en la plaza y me caí para arriba.');
      await say('alice','(muy bajo) Es un alma, Cam. De las trescientas doce. Se quedó aquí abajo.');
      await say('pip','¿Me das un poquito? De luz. Solo un poquito. Tengo frío desde hace mucho.');
      const i=await choose(['Darle luz de la lanza (Cam pierde fuerzas)','«No podemos, Pip. Lo siento. Necesitamos toda la luz.»','«Ven con nosotros. Camina detrás de la lanza.»']);
      if(i===0){S.f.a11pip='luz';const st=stats();S.hp=Math.max(1,S.hp-Math.round(st.hp*.2));flash('#ffd76a');sfx('seal');
        await N('Cam apoya la punta de la lanza en la mano de la niña. La luz le sube por el brazo como agua tibia. Pip se ríe. Por un momento, tiene color: el pelo castaño, el vestido amarillo, los cachetes rojos.');
        await say('pip','¡Gracias! Ahora sé dónde está todo. Lo veo. Cuando necesites salir, sal por donde hay colores. Yo te espero ahí.');
        await N('Se va corriendo por un pasillo y desaparece. Cam se queda con las rodillas flojas y la lanza un poco más opaca.')}
      else if(i===1){S.f.a11pip='no';await say('pip','Está bien. Nadie tiene. Ya me acostumbré.');await N('La niña vuelve a abrazar la muñeca. No llora. Eso es peor.');aff('alice',-1)}
      else{S.f.a11pip='viene';await say('pip','¿De verdad? ¡Nadie me había invitado a nada en diez años!');
        await N('Pip camina detrás de Alice, agarrada de su capa. No pesa nada. A los veinte pasos ya no está. Alice tiene la capa tibia en ese lugar.');aff('alice',2)}
      hideText()}
  },GRIETA11);
  await bg(a11bg('grieta_escalera','cripta'),'night');music('misterio');
  await N('La luz dorada del fondo no era una salida. Era un cartel. Una placa de bronce clavada en la piedra, alumbrada por una vela que no se consume.');
  await N('«LA CENA SE SIRVE AL FONDO. CADA UNO LLEGA POR SU CAMINO. — E.»');
  gainExp(240,'El laberinto de ceniza');
  hideText();save();
}

// ---------- 1. Los cuatro puentes
async function a11c1(){
  await bg(a11bg('grieta_puentes','puente_ceniza'),'night');music('tension');
  await N('Después del laberinto, un abismo. Tan hondo que la oscuridad de abajo parece otro cielo. Lo cruzan cuatro puentes de cadena, cada uno hacia una boca distinta en la roca del otro lado.');
  await N('En cuanto ponen un pie en el borde, las cadenas se mueven solas. Se estiran, se cruzan, los empujan. Cuando la piedra deja de temblar, están separados: dos por puente.');
  await say('cam','¡Mary! ¡Melanie! ¿Están bien?');
  await say('melanie','¡Estamos! ¡Valentine y yo en el de la izquierda! ¡Las cadenas nos separaron como en el entrenamiento!');
  await say('natalie','No es casualidad. Nos separó por parejas. Las mismas de los cuarenta días. Nos estuvo mirando entrenar.');
  await N('Cam queda solo en el centro, sobre la única piedra que no se movió. La lanza le tironea la mano hacia cada puente, uno por uno, como una brújula que no se decide.');
  await say('odile','¡El plan de Vale! «Si la Grieta los separa, cada pareja aguanta en su lugar, y Drake va de una a otra.» ¡La lanza es la cuerda, Drake! ¡Tú eres el que cruza!');
  S.f.a11g=S.f.a11g||[];
  while(S.f.a11g.length<A11G.length){
    const left=A11G.filter(x=>!S.f.a11g.includes(x.k));
    await bg(a11bg('grieta_puentes','puente_ceniza'),'night');music('tension');
    await N(S.f.a11g.length?`Faltan ${left.length}. Cam vuelve a la piedra del centro. ¿A qué puente cruza ahora?`:'¿A qué puente cruza Cam primero?');
    const i=await choose(left.map(x=>x.t));
    await left[i].f();
    S.f.a11g.push(left[i].k);heal();save()}
  await bg(a11bg('grieta_puentes','puente_ceniza'),'night');music('alba');
  await N('Los cuatro puentes terminan en la misma sala: una galería de piedra con columnas, donde las cadenas los sueltan al fin. Están todos. Rasguñados, mojados, uno con olor a humo. Todos.');
  await say('valentine','Prometido, si vuelves a cruzar un abismo sobre una cadena sin avisar, te mato yo antes que el abismo.');
  gainExp(300,'Los cuatro puentes');
  hideText();save();
}

// ---------- Hielo: el río que olvida
async function a11hielo(){
  S.f.a11fondo=a11bg('rio_olvido','lago');
  await bg(S.f.a11fondo,'night');music('hielo');
  await N('El puente de Mary y Odile termina en una orilla. Delante, un río negro, quieto, sin reflejo. Lo que cae adentro no se hunde. Desaparece.');
  await say('mary','Mi madre me habló de este río. El Río que olvida. Se toma los recuerdos. Para cruzarlo hay que pagarle con uno verdadero.');
  await say('odile','Yo no le pienso dar nada. Me costó demasiado acordarme de quién soy.');
  await N('Una voz sale del agua. No es de nadie. Es como el ruido que hace el hielo cuando cruje, pero con palabras.');
  const ok=await rioOlvida();S.f.a11rio=ok;
  if(ok>=2){await N('Tres piedras de hielo, una detrás de otra, hasta la otra orilla. Cruzan sin mojarse.');aff('mary',2);aff('odile',2)}
  else await N('Cruzan como pueden, con el agua hasta las rodillas. Del otro lado, Odile se sienta y se repite su nombre completo en voz baja, tres veces, por si acaso.');
  await tecnicaUsa('mary','Glaciar Eterno','Mary congela el río entero de una sola vez, detrás de ellos. Ya nada sale del agua.');
  await a11rom('mary');await a11rom('odile');
  hideText();save();
}
async function tecnicaUsa(k,nom,txt){sfx('frost');flash();await N(txt);toast(`${a11n(k)} usa «${nom}»`,2000)}

// ---------- Acero: la guardia sin cara
async function a11acero(){
  S.f.a11fondo=a11bg('campo_sincara','arena_luna');
  await bg(S.f.a11fondo,'night');music('orden');
  await N('El puente de Melanie y Valentine termina en un patio de armas abandonado. Hay estandartes rotos con un sol negro bordado, y una fila de caballeros con armadura completa, quietos, como estatuas.');
  await N('No tienen cara. Debajo de los yelmos hay humo. Cuando Cam pisa el patio, los yelmos giran todos al mismo tiempo.');
  await say('valentine','Ah, no. Mis padres tenían un tío así. Todo armadura y nada adentro.');
  await say('melanie','Son caballeros de la Orden que bajaron en la Noche de Ceniza. Los que nunca volvieron. Mi padre me contó. Pelearon tanto tiempo que se olvidaron de quiénes eran.');
  await say('melanie','Ya no tienen cara. Solo tienen la orden.');
  await fightUntilWin({foe:'sincara11',allies:['melanie','valentine'],mercy:1,hpMul:1.3,atkMul:1,music:'duelo',intro:'¡Los caballeros sin cara desenvainan al mismo tiempo!',rule:'Melanie y Valentine pelean con sus técnicas nuevas.',endText:'Los yelmos caen al suelo, uno por uno, vacíos. El humo sube y se va.'},'Un caballero sin cara lo levanta con una mano. El estoque de Melanie le atraviesa el humo del pecho. «¡Al lado, Drake! ¡No delante!»');
  await N('Cuando cae el último, Melanie levanta uno de los yelmos. Adentro hay una placa de metal con un nombre grabado. Lo lee en voz alta. Después los lee todos, uno por uno.');
  await say('melanie','Alguien tiene que decirlos. Si no, nadie se va a acordar de que existieron.');
  await say('valentine','...Así se trata a los muertos en Astravel también. Me caes mejor de lo que me gustaría, Ashcroft.');
  aff('melanie',2);aff('valentine',2);
  await a11rom('melanie');await a11rom('valentine');
  hideText();save();
}

// ---------- Sangre y luz: las voces
async function a11sangre(){
  S.f.a11fondo=a11bg('galeria_voces','espejos');
  await bg(S.f.a11fondo,'night');music('misterio');
  await N('El puente de Vanessa y Alice termina en una galería larga, sin luz. Las paredes están cubiertas de bocas de piedra, como gárgolas sin cuerpo. Todas cerradas.');
  await N('Cuando pasan, las bocas se abren. Y hablan. Con voces que conocen.');
  await say('vanessa','Yo huelo. Lo que es de verdad huele a algo. Lo que es mentira huele a ceniza dulce.');
  await say('alice','Y yo veo. Lo que está vivo, o lo que fue alguien, tiene un poquito de luz. Lo que no, no.');
  await say('vanessa','Tú decides, Drake. Nosotras te decimos lo que sentimos. Pero el que se equivoca eres tú.');
  const r=await voces();S.f.a11voces=r.ok;
  if(r.ok>=3){await say('alice','Lo hiciste bien. Escuchaste. Mucha gente no sabe escuchar.');aff('alice',2);aff('vanessa',2)}
  else await say('vanessa','Bueno. Sobrevivimos. Eso también cuenta. Aunque yo hubiera elegido distinto.');
  if(S.f.a11cancion)await N('La canción de cuna sigue sonando muy abajo, como un hilo. Cam se la guarda.');
  await a11rom('vanessa');await a11rom('alice');
  hideText();save();
}

// ---------- Llama: el bosque de hollín (y Thane)
async function a11llama(){
  S.f.a11fondo=a11bg('bosque_hollin','bosque');
  await bg(S.f.a11fondo,'night');music('tension');
  await N('El puente de las princesas termina en un bosque. Los árboles son de hollín duro, negros, sin hojas, y se mueven cuando nadie los mira.');
  await N('En el centro del bosque, atado a un árbol con cadenas de ceniza, hay un hombre enorme. Sin martillo. Con la cabeza gacha.');
  await say('stephanie','...Thane Holloway.');
  await say('thane','Princesas. Drake.');
  await say('thane','El Maestro no perdona a los que bajan el martillo. Me trajo aquí. Para que me coman los árboles. Despacio.');
  await say('natalie','Lo merece. Estuvo en el patio de la Academia. Estuvo en el Observatorio. Estuvo en todas.');
  await say('stephanie','Bajó el martillo, Natalie. Por Odile. Le salvó la vida a la directora.');
  await say('thane','No me suelten. No les voy a pedir nada. Solo una cosa: díganle a Odile que el pan estaba bueno. Todos los días.');
  const i=await choose(['Soltar a Thane','Dejarlo atado. «No podemos confiar en ti.»','«Natalie decide. Es su reino.»']);
  let suelto=i===0;
  if(i===2){await say('natalie','...Lo odio cuando haces eso. Me haces pensar.');await N('Natalie mira mucho rato a Thane. Después mira la llama negra en su mano.');
    suelto=(S.aff.natalie||0)>=30;
    await say('natalie',suelto?'La ley dice que todos tienen derecho a un juicio. Y un juicio no se hace aquí abajo. Suéltalo. Que lo juzguen arriba.':'No. Que se quede. Le mandamos un juez cuando salgamos. Si salimos.')}
  if(suelto){S.f.a11thane=1;aff('stephanie',2);
    await N('El fuego rosa de Stephanie derrite las cadenas de ceniza. Thane cae de rodillas. Se levanta despacio. Es altísimo.');
    await say('thane','...¿Por qué?');
    await say('stephanie','Porque mi padre me enseñó a elegir qué fuego usar. Y este no era para ti.');
    await N('Los árboles de hollín se cierran sobre ellos, con las ramas como dedos. Thane agarra uno con las dos manos y lo arranca de raíz. Después otro. Después otro.');
    await say('thane','Vayan. Yo abro el camino. Es lo único que sé hacer sin martillo.')}
  else{S.f.a11thane=0;aff('natalie',1);
    await say('thane','Está bien. Yo tampoco me soltaría.');
    await N('Los árboles de hollín se cierran sobre ellos. Las ramas se estiran como dedos. Ya no se esconden.');
    await fightUntilWin({foe:'raices11',allies:['stephanie','natalie'],mercy:1,hpMul:1.3,atkMul:1,music:'combate7',intro:'¡El bosque de hollín se despierta!',rule:'Stephanie y Natalie queman el camino con sus técnicas nuevas.',endText:'El fuego rosa por dentro, la llama negra por fuera. El bosque arde y se abre en dos.'},'Las raíces lo arrastran por el suelo. Stephanie le quema las raíces de los tobillos. «¡Arriba! ¡Te necesito parado!»')}
  await tecnicaUsa('stephanie','Corona de Fuego','Stephanie y Natalie juntan las manos. El fuego rosa y la llama negra suben juntos como una corona, y el bosque entero se aparta para dejarlas pasar.');
  await a11rom('stephanie');await a11rom('natalie');
  hideText();save();
}

// ---------- 2. Mil caras
async function a11c2(){
  await bg(a11bg('grieta_puentes','puente_ceniza'),'night');music('orden');
  await N('Al fondo de la galería de columnas hay una puerta alta, de madera negra, con una cerradura de oro. Delante de la puerta, sentado en el suelo con las piernas cruzadas, hay un muchacho.');
  await N('Pelo negro, con un mechón blanco. Una lanza de asta negra con un sol negro en la punta. La cara de Cam.');
  await say('cam','...');
  await say('nyx','Hola, guapo. Te estaba esperando. Bueno, me estaba esperando a mí mismo. ¿Ves? Qué confuso.');
  await N('La sonrisa no es la de Cam. Es demasiado ancha. Y la voz cambia en mitad de la frase, de la de Cam a la de una chica, como un instrumento desafinado.');
  await say('vanessa','Ceniza dulce y perfume de rosas. Quítate esa cara, Nyx. No te queda.');
  await say('nyx','¡Me queda perfecta! Tu papá se la creyó. Bueno. Un ratito. Hasta la mitad de la escalera.');
  await say('nyx','Después me miró y me dijo: «Mi hijo nunca me dice papá antes de pegarme.» Y se me escapó. ¡Un hombre de cincuenta años, flaco como un palo, se me escapó a mí!');
  await say('cam','¿Dónde está?');
  await say('nyx','Uy. Esa cara. Esa sí te queda bien. Ven y te lo digo.');
  await N('Nyx se levanta. Detrás de ella aparecen tres Nyx más, cada una con la cara de alguien: Yvel, la madre de Cam, la directora Vale.');
  await N('¿Quiénes pelean al lado de Cam?');
  const el=a11elegida();const opts=A10CHICAS.slice();const a=[];
  if(el){a.push(el);opts.splice(opts.indexOf(el),1);await say(el,'Yo voy. No me lo preguntes.')}
  while(a.length<2){const i=await choose(opts.map(k=>`${a.length?'Y':'Con'} ${a11n(k)}`));a.push(opts[i]);opts.splice(i,1)}
  S.f.a11nyxPar=a.join(',');
  await fightUntilWin({foe:'nyx11',allies:a,mercy:1,hpMul:2.1,atkMul:1.25,music:'jefe7',intro:'¡Nyx Sorrel ataca con la cara de Cam!',rule:'Las Nyx falsas tienen caras que quieres. No te detengas.',endText:'Las Nyx falsas se deshacen en humo rosado. La de verdad cae sentada contra la puerta negra.'},'Nyx le pone la cara de su madre y le acaricia el pelo. Cam no puede levantar la lanza. '+a11n(a[0])+' la levanta por él.');
  await N('A Nyx se le cae la cara de Cam. Como una máscara mojada. Por debajo no está la cara de Nyx que todos conocen.');
  await N('No hay nada. Una superficie lisa, gris, como de arcilla antes de que alguien la toque.');
  await say('nyx','...No mires. No mires, te dije.');
  await N('Un segundo después, la cara de siempre vuelve: los ojos rosados, la sonrisa torcida. Pero todos la vieron.');
  await say('nyx','Nací sin cara. Por eso me pongo las de todos. El Maestro me prometió una propia. Mía. Si le traía al chico Drake.');
  await say('nyx','Te traje, ¿ves? Bajaste solito. No tuve que hacer nada. Igual no me la va a dar.');
  await say('odile','Nunca da lo que promete, Nyx. Lo sabes mejor que nadie.');
  await say('nyx','...Lo sé. Por eso te lo digo gratis, gatito: tu papá no está en la cena. Se escondió donde hay colores. En el único lugar de la Grieta donde el Maestro no puede entrar.');
  await say('nyx','Para llegar hay que pasar por la cena. Para pasar por la cena hay que romper el cerrojo. Suerte. La van a necesitar.');
  const i=await choose(['Dejarla ir','Atarla con hielo y dejarla ahí','«Ven con nosotros. Afuera te buscamos una cara.»']);
  if(i===0){S.f.a11nyx='libre';await say('nyx','Qué raro eres. Nadie me deja ir nunca. Ni siquiera yo.');await N('Se va caminando hacia atrás, sin dar la espalda, y se pierde entre las columnas.')}
  if(i===1){S.f.a11nyx='atada';await N('Mary la envuelve en hielo hasta los hombros. Nyx no pelea. Solo mira a Cam con la cara de siempre, muy quieta.');await say('nyx','Cuando se rompa el mundo, acuérdate de que me dejaste aquí. No te lo reprocho. Solo te lo cuento.')}
  if(i===2){S.f.a11nyx='invitada';await say('nyx','...¿Una cara? ¿Para mí? Nadie me ofreció nunca nada sin pedirme algo antes.');await N('Nyx no dice que sí. No dice que no. Pero cuando abren la puerta negra, está caminando al final de la fila, lejos de todos, con las manos en los bolsillos.')}
  gainExp(380,'Nyx Sorrel, la de mil caras');
  hideText();save();
}

// ---------- 3. La cena
async function a11c3(){
  await bg(a11bg('cena_erebo','orden_reunida'),'night');music('orden');
  await N('Detrás de la puerta negra hay un salón. Una mesa larguísima, con mantel blanco, platos de porcelana y copas de cristal. Velas negras que dan luz morada. Es lo más elegante que Cam vio en su vida, y lo más feo.');
  await N('Hay sillas para todos. Cada una tiene una tarjeta con un nombre escrito a mano, con letra bonita: «Cam». «Mary». «Odile». Todas.');
  await N('En la cabecera no hay nadie. Solo una máscara de porcelana blanca, rajada de oro, apoyada en el respaldo de la silla como si fuera una cara.');
  await say('erebo','Siéntense, por favor. La sopa está tibia. Me tomé el trabajo de averiguar qué le gusta a cada uno.');
  await say('stephanie','¡No vamos a comer nada tuyo!');
  await say('erebo','Lástima. Es la de pollo de la señora Drake. Robé la receta. Perdón. Robar es lo que mejor hago.');
  await say('erebo','Joven Drake, le propongo un trato, como se hace en las cenas. Usted se sienta, come, y me deja la lanza en la mesa. Y yo le devuelvo a su padre. Sano. Con todos los dedos.');
  const i=await choose(['«¿Dónde está mi padre?»','«Tú no tienes a mi padre. Se te escapó.»','Clavar la lanza en la mesa, en el plato de la cabecera']);
  if(i===0)await say('erebo','En el último lugar de la Grieta donde todavía hay colores. Él lo hizo. Diez años pintando con lo único que tenía: lo que se acordaba de ustedes.');
  if(i===1){S.f.a11cena='sabe';await say('erebo','...Nyx. Siempre fue mala guardando secretos. Bueno. Sí. Se me escapó. A un lugar donde yo no puedo entrar. Todavía.')}
  if(i===2){S.f.a11cena='lanza';shake();sfx('big');await N('La lanza atraviesa el plato, la mesa y el suelo. La sopa salta. La máscara de la cabecera ni se mueve.');await say('erebo','Qué mal educado. Igual que su padre en su primera cena con el rey. Lo quiero mucho, joven Drake. De verdad.')}
  await say('erebo','Está bien. Sin trato. Entonces le presento al que cuida la puerta. Diez años sin dejar pasar a nadie. Ni siquiera a mí.');
  shake();sfx('big');
  await bg(a11bg('corazon_grieta','coliseo_grieta'),'night');music('jefe7');
  await N('La mesa se parte por la mitad. El suelo se hunde. Debajo hay una sala redonda, enorme, con el techo lleno de cadenas que bajan desde la oscuridad. En el centro, las cadenas se juntan en una figura.');
  await N('Un gigante de cadenas y ceniza, con un candado de oro en el pecho. Donde debería estar la cara, una cerradura.');
  await splash('guardianG','El Guardián de la Grieta');
  await say('natalie','No es de la Orden. Es de la Grieta misma. La Grieta lo hizo para cerrarse por dentro.');
  await say('vanessa','Y detrás del candado huele a... a pasto. A pasto mojado. Y a flores. Cam. Detrás de esa cosa hay colores.');
  if(S.f.a11pip==='luz'){await N('Desde atrás de una columna, una niña de pelo castaño y vestido amarillo saluda con la mano.');await say('pip','¡El candado tiene miedo de la luz! ¡Pégale en el candado, el del pecho!');S.f.a11pista=1}
  await N('¿Quiénes pelean al lado de Cam contra el Guardián?');
  const el=a11elegida();const opts=A10CHICAS.slice();const a=[];
  if(el){a.push(el);opts.splice(opts.indexOf(el),1)}
  while(a.length<2){const j=await choose(opts.map(k=>`${a.length?'Y':'Con'} ${a11n(k)}`));a.push(opts[j]);opts.splice(j,1)}
  S.f.a11guaPar=a.join(',');
  await fightUntilWin({foe:'guardian11',allies:a,mercy:1,hpMul:S.f.a11pista?2:2.2,atkMul:S.f.a11pista?1.15:1.25,music:'jefe7',intro:'¡El Guardián de la Grieta se levanta entre las cadenas!',rule:S.f.a11pista?'Pip te dijo dónde pegar: el candado está más débil.':`${a11n(a[0])} y ${a11n(a[1])} pelean a tu lado. Las demás sostienen las cadenas.`,endText:'La lanza de Apolo entra en la cerradura del pecho. Gira sola, como una llave.'},'Las cadenas lo levantan del suelo y lo aprietan. Las ocho chicas tiran de las cadenas al mismo tiempo, hasta que lo sueltan.');
  const mem=escenaFondo(a11bg('corazon_grieta','coliseo_grieta'),{parts:'gold',nParts:90,look:[[640,360,1.04],[640,320,1.3],[640,360,1.1]],glow:[{p:[640,330],r:260,col:'255,220,140',a:.5,from:1}],rays:{p:[640,320],from:1},flash:[1],shake:[1]});
  await black(['El candado se abre con un ruido de campana.','Las cadenas se aflojan todas a la vez y suben a la oscuridad, como si alguien las recogiera desde arriba.','Donde estaba el Guardián, queda una puerta pequeña, de madera pintada de azul. De las de casa.','Por debajo de la puerta se escapa luz. De todos los colores.']);
  await mem.stop();
  gainExp(520,'El Guardián de la Grieta');
  hideText();save();
}

// ---------- 4. El jardín de colores
async function a11c4(){
  await bg(a11bg('jardin_colores','limbo'),'gold');music('hogar');
  await N('Detrás de la puerta azul hay un jardín.');
  await N('El pasto es verde de verdad. Hay flores de colores que no existen: azul con dorado, rosa con verde, naranja que brilla de noche. En el cielo, en vez de oscuridad, hay luces que se mueven como cortinas: violeta, celeste, amarillo.');
  await N('Y en el medio, una casa. Chiquita. Con techo de paja y una ventana con una vela. La casa vieja de los Drake. La de antes. La que el Consejo les quitó cuando Cam tenía siete años.');
  await say('cam','...Esa es mi casa.');
  await say('alice','Todo esto lo hizo alguien con lo que se acordaba. Cada flor es un recuerdo. Lo siento en la luz. Cam. Esto lo hizo tu padre.');
  await N('En la puerta de la casa hay un hombre. Flaco, mucho más flaco que en el sueño de Yvel. La barba gris. Una capa azul gastada hasta los hilos. En la mano, una lanza partida, amarrada con alambre.');
  await N('Los mira llegar. Mira a Cam. No se mueve. Tiene miedo de moverse. Tiene miedo de que sea otra vez la de mil caras.');
  await say('aldric','...¿Cuánto mides?');
  const i=await choose(['«Más que mamá. Desde los catorce.»','«Rodilla más baja, papá.»','No decir nada. Correr.']);
  if(i===0)await say('aldric','Más que tu madre. Siempre supe que ibas a ser más alto que tu madre.');
  if(i===1)await say('aldric','...Leíste mi libreta. Vale te dio mi libreta. Esa vieja chismosa.');
  const mem=escenaFondo(a11bg('reencuentro_padre','recuerdo'),{parts:'petal',nParts:110,look:[[640,360,1.04],[640,300,1.25],[640,330,1.08]],glow:[{p:[640,280],r:320,col:'255,220,160',a:.4,from:1},{p:[640,280],r:200,col:'180,220,255',a:.25,from:2}]});
  await black(['Cam corre. Aldric suelta la lanza partida.','El abrazo es torpe. Aldric es más bajo que su hijo ahora, y no sabe dónde poner las manos. Las pone en la espalda, en la cabeza, en la cara, como contando que esté todo.','Diez años. Cam no llora. Aldric sí. Mucho. Sin vergüenza ninguna.','Alrededor, las flores se abren todas al mismo tiempo, como si hubieran estado esperando esto.']);
  await mem.stop();
  await bg(a11bg('jardin_colores','limbo'),'gold');music('alba');
  await say('aldric','Tu madre. Yvel. ¿Están...?');
  await say('cam','Están bien. Yvel se curó. Mamá te guardó la silla. Le dijo al rey que te devolviera con la silla.');
  await say('aldric','...¿Al rey? ¿Tu madre le habló así al rey? Esa es mi mujer.');
  await N('Después Aldric mira detrás de Cam. Ocho chicas. Hielo, plata, sangre, luz, acero, fuego rosa, llama negra, escarcha. Todas con cara de estar conteniéndose para no llorar también.');
  await say('aldric','Hijo. ¿Quiénes son todas estas señoritas armadas hasta los dientes?');
  const el=a11elegida();
  if(el){await say('cam','...Ella es '+CH[el].n+'.');
    const L={mary:'Iria Jace es tu madre, ¿no? Tienes sus ojos. Y su forma de mirar a la gente como si fuera hielo fino.',vanessa:'Una Baltimore. Tu padre me debe dinero. Pero tú no tienes la culpa de eso. Bienvenida a la familia.',alice:'Una santa. Mi hijo con una santa. Tu madre se va a desmayar de felicidad.',melanie:'Ashcroft. Le gané a tu padre tres veces en el torneo. Él dice que dos. Mentira. Fueron tres.',stephanie:'¿Una Kingless? ¿Mi hijo y la princesa? Rosalind me dijo que te miraba raro. No le creí.',natalie:'La otra Kingless. La callada. La peligrosa. Buena elección, hijo.',valentine:'¿Una Carman de Astravel? ¿Prometida? ¿Ya? ¡Si yo me casé a los veinticinco!',odile:'Fenwick. Conocí a tu abuelo. Era un hombre terco. Me alegra que esté en la familia otra vez.'};
    await say('aldric',L[el]);
    await say(el,['...Mucho gusto, señor Drake. Cam habla de usted todo el tiempo.','Señor. Su hijo es un idiota. Lo quiero mucho.','Le prometo cuidarlo. Bueno. Lo intento. Se mete en todo.'][Math.floor(Math.random()*3)]);aff(el,3)}
  else{await say('cam','Son... mis amigas. Más o menos. Algunas. Es complicado, papá.');
    await say('aldric','¿Ocho? ¿Ocho complicadas? Hijo. Yo con tu madre sola casi me muero. Que Apolo te acompañe.');
    await say('valentine','Señor Drake, yo soy su prometida. Las otras siete están en lista de espera.');
    await say('stephanie','¡Ella NO es su prometida!');
    await N('Aldric se ríe. Es la primera vez que se ríe en diez años. Se nota porque se ríe mal, como alguien que se olvidó cómo era, y le da tos.')}
  await say('aldric','Ahora escuchen. Este jardín se apaga si yo me voy. Lo hice para tener dónde esconderme. Cada flor es un recuerdo de tu madre, de Yvel, de ti. Erebo no puede entrar aquí porque esto no es de él. Es mío.');
  await say('aldric','Pero ya no lo necesito. Tengo a los de verdad. Vamos a buscar a Rosalind. Diez años sosteniendo esa herida con un brazo. Le debo un pan.');
  if(S.f.a11cancion)await say('cam','Papá. ¿La canción? ¿La que se escuchaba desde arriba?');
  if(S.f.a11cancion)await say('aldric','...¿La escuchaste? Te la cantaba cuando tenías cuatro años y no te dormías. Te la canté todas las noches, aquí. Por si acaso.');
  await N('Las chicas se sientan en el pasto. Por primera vez en todo el día, nadie tiene un arma en la mano. Valentine le trenza flores en el pelo a Mary. Melanie y Aldric discuten sobre el torneo de hace veinte años. Natalie le pregunta a Aldric por las leyes de la Guardia de Tormenta y él no sabe ninguna.');
  await N('Cam se acuesta en el pasto a mirar las luces del cielo. Su padre se acuesta al lado. No dicen nada. No hace falta.');
  const j=await choose(['«Papá. Tengo una transformación nueva. Se llama Black Sun.»','«Papá. Te extrañé todos los días.»','«Papá. ¿Me enseñas la Lanza Tormenta? La de verdad.»']);
  if(j===0){S.f.a11conto='bs';await say('aldric','¿Black Sun? ...Ten cuidado con ese nombre, hijo. Los nombres pesan. Pero si es tuyo, que sea tuyo.')}
  if(j===1){S.f.a11conto='extrane';await say('aldric','Yo también. Todos los días. A las seis de la tarde, que era la hora en que llegabas de jugar con la cara sucia.')}
  if(j===2){S.f.a11conto='tormenta';await say('aldric','No. Ya tienes la tuya. Me lo dijo la libreta. «Que aprenda la suya.» ...Bueno. Te enseño un truco. Uno solo. Afuera.')}
  await N('Es el mejor momento de su vida. Cam lo sabe mientras está pasando. Eso casi nunca pasa.');
  gainExp(200,'El jardín de colores');
  hideText();save();
}

// ---------- 5. Black Sun
async function a11c5(){
  await bg(a11bg('jardin_colores','limbo'),'gold');music('alba');
  await N('Se levantan para irse. Aldric agarra la lanza partida. Le da una última mirada a la casa chiquita.');
  await N('La puerta azul, por la que entraron, se abre sola.');
  music('orden');
  await N('Alguien entra caminando. Despacio. Con las manos en la espalda, como un maestro que llega a dar clase. Túnica blanca y violeta, con bordes de oro. Una máscara de porcelana, rajada de oro.');
  await splash('erebo','Erebo · el Maestro de la Orden Darkness');
  await say('erebo','Qué jardín tan bonito, Aldric. Diez años tocando esa puerta. Diez años sin que me abrieras.');
  await say('aldric','...¿Cómo entraste?');
  await say('erebo','No entré. Me abrieron. La única luz que este jardín reconoce es la luz de los Drake. Cuando tu hijo abrió el candado con su lanza, la puerta pensó que era tu familia la que llegaba. Y lo era. Yo solo vine detrás.');
  await say('erebo','Gracias, joven Drake. No podía hacerlo sin usted. Nunca pude hacer nada sin usted.');
  await N('Las ocho chicas se ponen delante de Cam y de Aldric al mismo tiempo. Hielo, plata, sangre, luz, acero, fuego rosa, llama negra, escarcha.');
  await say('erebo','No vine por el muchacho. Su luz la necesito entera. Viva. Furiosa.');
  await say('erebo','Vine por usted, Aldric.');
  shake();sfx('zap');
  const mem=escenaFondo(a11bg('muerte_aldric','sol_negro'),{parts:'ash',nParts:120,look:[[640,360,1.05],[640,330,1.25],[640,360,1.12]],glow:[{p:[640,300],r:260,col:'120,60,200',a:.4,from:0},{p:[640,330],r:180,col:'255,200,120',a:.25,from:2}],tint:ph=>ph<1?'rgba(30,10,50,.3)':'rgba(10,4,20,.35)',flash:[0],shake:[0]});
  await black(['El rayo no hace ruido. Es negro y fino como un hilo, y pasa entre las chicas sin tocar a ninguna.','Aldric no alcanza a levantar la lanza partida.','Se queda quieto un momento. Mira a su hijo. Y se cae hacia adelante, despacio, como alguien muy cansado que por fin se puede sentar.','Cam lo agarra antes de que toque el pasto.']);
  await mem.stop();
  await bg(a11bg('muerte_aldric','jardin_colores'),'night');music('triste');
  await say('cam','Papá. Papá. Alice. ¡ALICE!');
  await N('Alice ya está de rodillas, con las dos manos encendidas, con toda la luz que tiene. La luz entra en Aldric y no vuelve. Como agua en arena.');
  await say('alice','...No es una herida, Cam. No hay nada que cerrar. El rayo le apagó la luz. No... no la puedo prender de nuevo. No puedo. No puedo.');
  await say('aldric','Cam. Escúchame. Rápido, que tengo poco.');
  await say('aldric','Dile a tu madre que la silla es suya. Que no la guarde. Que se siente.');
  await say('aldric','Dile a Yvel que la vi crecer. En los sueños. Que es más bonita que su madre. No se lo digas a su madre.');
  await say('aldric','Y tú...');
  await N('Aldric le pone la mano en la cara. Le toca el mechón blanco. Sonríe con la sonrisa que la copia de sello no tenía.');
  await say('aldric','Rodilla más baja.');
  await N('Las flores del jardín se cierran. Todas al mismo tiempo. Las luces del cielo se apagan de a una, violeta, celeste, amarillo, como velas al final de una fiesta.');
  await N('El jardín vuelve a ser oscuridad.');
  await say('erebo','Lo siento, muchacho. De verdad. Era un buen hombre. Los buenos hombres son los que más luz dan cuando se apagan.');
  await say('erebo','Ahora usted. Enójese. Enójese de verdad. Para eso vine.');
  music('total');
  await N('Cam no escucha nada.');
  await N('Ni a Mary, que le grita su nombre. Ni a Valentine, que lo agarra del brazo. Ni a Odile, que le pone el estoque entre él y Erebo y le dice «Drake, no, eso es lo que quiere, Drake, no».');
  flash();sfx('eclipse');shake();
  const m2=escenaFondo(a11bg('cam_descontrol','eclipse_total'),{parts:'ember',nParts:140,crack:1,look:[[640,380,1.12],[640,330,1.22],[640,300,1.3],[640,340,1.05]],rays:{p:[640,250],from:1},glow:[{p:[640,260],r:240,col:'255,180,60',a:.55,from:1},{p:[640,260],r:150,col:'10,0,20',a:.6,from:2}],tint:ph=>ph<1?'rgba(40,10,60,.3)':'rgba(255,120,40,.08)',flash:[1,3],shake:[1,2,3]});
  await black(['El pelo se le vuelve blanco de una vez, de la raíz a las puntas.','Los ojos se le vuelven color sol. Y después, el anillo negro se los come.','Black Sun.','Pero no como en el entrenamiento. No como en el Observatorio. Sin corona. Sin borde. Sin nadie adentro que lo maneje.'],'',1);
  await mem2stop(m2);
  await blackSunDescontrol();
  await bg(a11bg('cam_descontrol','eclipse_total'),'night');music('total');
  await N('Erebo está en el suelo, con la máscara partida por la mitad. Debajo de la máscara hay otra máscara, más vieja, de madera. Se ríe. Se ríe como un niño en una feria.');
  await say('erebo','¡Eso! ¡Eso, eso! ¡Más! ¡Toda!');
  await N('Cam no para. La luz negra le sale de los ojos, de la boca, de la lanza, de las manos. Toca el suelo y el suelo se raja. Toca el cielo de la Grieta y el cielo se raja.');
  await say('natalie','¡Drake! ¡La Grieta! ¡La estás rompiendo desde adentro! ¡Para!');
  await say('vanessa','¡Cam! ¡Mírame! ¡Hueles a sol, idiota, mírame!');
  const k=a11elegida()||S.f.a10fogata||'mary';
  await say(k,'Cam. Soy yo. ...Rodilla más baja. Dijo rodilla más baja.');
  await N('Algo, muy al fondo, escucha. Cam cae de rodillas. La luz negra se le corta como una cuerda.');
  await N('Pero ya es tarde. La luz que soltó sigue subiendo sola, por las rajaduras, hacia arriba. Hacia la cocina dorada. Hacia la herida que la reina sostiene con un brazo.');
  shake();sfx('big');
  const m3=escenaFondo(a11bg('grieta_explota','crisis'),{parts:'ember',nParts:160,look:[[640,360,1.05],[640,240,1.3],[640,360,1.12],[640,300,1.0]],glow:[{p:[640,240],r:300,col:'160,60,255',a:.45,from:1},{p:[640,240],r:200,col:'255,120,60',a:.3,from:2}],tint:ph=>'rgba(40,0,30,.25)',flash:[1,2],shake:[1,2,3]});
  await black(['La Grieta explota.','No hacia adentro. Hacia afuera.','En la plaza de la catedral, el Cáliz se le cae de las manos al rey. Voss alcanza a gritar una orden que nadie escucha.','El cielo de Solmira se parte en dos. Otra vez. Como hace diez años. Pero más grande.','Y por la herida abierta, con el ruido de una manada, salen los monstruos.']);
  await mem2stop(m3);
  await bg('plaza_catedral','night');music('tension');
  await N('Cam abre los ojos en las losas de la plaza. Tiene el pelo blanco. No se le pasa.');
  await N('A su lado, las ocho chicas, tiradas como hojas después de una tormenta. Todas respiran. Stephanie y Natalie tienen a su madre abrazada entre las dos. La reina tiene los dos brazos libres por primera vez en diez años. Los usa para no soltarlas.');
  if(S.f.a11thane)await N('En la puerta de la catedral, Thane Holloway sostiene la reja con la espalda mientras la gente entra corriendo. No tiene martillo. No lo necesita.');
  if(S.f.a11pip==='luz')await N('Por un segundo, Cam ve a una niña de vestido amarillo en el borde de la plaza, señalando el camino a la gente que corre. Después no la ve más.');
  if(S.f.a11nyx==='invitada')await N('Entre la gente que corre hay una chica con capucha, sin cara clara, llevando a dos niños de la mano. Cuando Cam la mira, ya no está.');
  await N('Su padre no está.');
  await N('Arriba, donde estaba el sol negro, hay ahora una herida abierta en el cielo, del tamaño de la capital. Por los bordes se asoman cosas. Muchas. Más grandes que casas. Con más ojos que caras.');
  await N('Y en lo más alto, sentado en el borde de la herida como en una silla de la cocina, un hombre con media máscara saluda con la mano.');
  await black(['FIN DEL ACTO 11','Continuará · Acto 12'],'big',1);
  const a=S.aff;
  await black([`Nivel de Cam: ${S.lv}`,`Odile ♥ ${a.odile||0}   ·   Valentine ♥ ${a.valentine||0}   ·   Stephanie ♥ ${a.stephanie||0}   ·   Natalie ♥ ${a.natalie||0}`,`Melanie ♥ ${a.melanie}   ·   Mary ♥ ${a.mary}   ·   Alice ♥ ${a.alice}   ·   Vanessa ♥ ${a.vanessa}`,
    'Encontraron a Aldric Drake en un jardín de colores. Erebo lo mató delante de su hijo.',
    'Black Sun se desató sin control. La Grieta explotó y los monstruos salieron sobre Solmira.',
    'La reina Rosalind volvió a la plaza con sus hijas.',
    S.f.a11pip==='luz'?'Pip, la niña de ceniza, tiene luz.':S.f.a11pip==='viene'?'Pip caminó un rato detrás de Alice.':'Pip se quedó en el laberinto.',
    S.f.a11thane?'Thane Holloway está libre.':'Thane Holloway se quedó atado en el bosque de hollín.',
    {libre:'Nyx se fue sola.',atada:'Nyx quedó atada en el hielo, adentro de la Grieta.',invitada:'Nyx salió detrás de ellos.'}[S.f.a11nyx]||''].filter(Boolean),'',1);
  delete S.f.solarOn;delete S.f.eclTotal;S.f.a11pelo=1;
  hideText();save();
}
async function mem2stop(m){try{await m.stop()}catch(e){}}

const ACT11=[a11c0,a11c1,a11c2,a11c3,a11c4,a11c5];








const A2START=A1START+ACT1.length;
const A3START=A2START+ACT2.length;
const A4START=A3START+ACT3.length;
const A5START=A4START+ACT4.length;
const A6START=A5START+ACT5.length;
const A7START=A6START+ACT6.length;
const A8START=A7START+ACT7.length;
const A9START=A8START+ACT8.length;
const A10START=A9START+ACT9.length;
const A11START=A10START+ACT10.length;
const CHAPTERS=[c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,...ACT1,...ACT2,...ACT3,...ACT4,...ACT5,...ACT6,...ACT7,...ACT8,...ACT9,...ACT10,...ACT11];

function noteErr(err){try{const m=String(err&&(err.stack||err.message)||err).slice(0,400);localStorage.setItem('lde-err',new Date().toISOString()+' '+VERSION+' ch'+(S&&S.ch)+' '+m);console.error(err)}catch(e){}}
addEventListener('error',ev=>noteErr(ev.error||ev.message));addEventListener('unhandledrejection',ev=>noteErr(ev.reason));
async function run(from){
  $('#title').hidden=true;$('#brec').hidden=true;
  for(let i=from;i<CHAPTERS.length;i++){S.ch=i;save();
    try{await CHAPTERS[i]()}catch(err){noteErr(err);try{$('#kiss').hidden=true;G.mode='story';cv.hidden=true;hud.hidden=true}catch(e){}
      await N('(Algo falló en esta escena. Tu partida está guardada. Toca para seguir con la siguiente.)')}
    hideText()}
  S.ch=CHAPTERS.length;S.done=1;save();G.mode='end';G.done=true;
  showTitle();
}
function showTitle(){
  music('academia');
  G.mode='title';hideText();cv.hidden=true;hud.hidden=true;bgEl.style.backgroundImage='none';
  const t=$('#title');t.hidden=false;$('#opts').hidden=true;
  {const em=t.querySelector('.emb');if(em&&!em.childElementCount)for(let k=0;k<16;k++){const i=document.createElement('i');i.style.left=(5+Math.random()*90)+'%';i.style.animationDuration=(6+Math.random()*7)+'s';i.style.animationDelay=(-Math.random()*12)+'s';i.style.setProperty('--dx',(Math.random()*80-40)+'px');em.append(i)}}
  const sv=loadSave();$('#bcont').hidden=!(sv&&sv.ch>0&&sv.ch<CHAPTERS.length);
  if(sv&&!$('#bcont').hidden)$('#bcont').innerHTML=`Continuar<small>Cam · nivel ${sv.lv}</small>`;
  $('#brec').hidden=!kissUnlocked(sv).length;
  {const v=$('#ver');if(v)v.textContent='versión '+VERSION}
  try{G.swReady&&G.swReady()}catch(e){}
  $('#bnew').classList.remove('warn');$('#bnew').textContent='Nuevo juego';G.newArmed=false;
}
$('#bnew').onclick=e=>{e.stopPropagation();const sv=loadSave();
  // si ya hay avance, pedir un segundo toque para no borrarlo sin querer
  if(sv&&(sv.ch>0||sv.done)&&!G.newArmed){G.newArmed=true;const b=$('#bnew');b.classList.add('warn');b.textContent=`¿Seguro? Se borra tu partida (Cam nivel ${sv.lv}). Toca otra vez`;sfx('bad');return}
  S=NEW();heal();run(0)};
$('#bcont').onclick=e=>{e.stopPropagation();S=loadSave()||NEW();if(!S.hp)heal();run(S.ch)};
{const pS=()=>{const m=window.AUDIO&&AUDIO.isMuted();$('#osnd').textContent='Sonido: '+(m?'no':'sí');const p=$('#bmus');if(p){p.textContent=m?'🔇':'🔊';p.title=m?'Activar sonido':'Silenciar'}};
 $('#bopt').onclick=e=>{e.stopPropagation();sfx('ok');pS();$('#orec').hidden=!kissUnlocked(loadSave()).length;{const f=(loadSave()||{}).f||{};$('#obsun').hidden=!(f.eclTotal||f.eclTotalVisto)};$('#opts').hidden=false};
 $('#oback').onclick=e=>{e.stopPropagation();$('#opts').hidden=true};
 $('#osnd').onclick=e=>{e.stopPropagation();if(!window.AUDIO)return;AUDIO.unlock();AUDIO.setMuted(!AUDIO.isMuted());pS();if(!AUDIO.isMuted())sfx('ok')};
 $('#orec').onclick=e=>{e.stopPropagation();$('#opts').hidden=true;kissGallery()};
 $('#obsun').onclick=e=>{e.stopPropagation();$('#opts').hidden=true;verBlackSun()};
 $('#opts').addEventListener('pointerdown',e=>e.stopPropagation())}

// Repetición corta de la transformación Black Sun (desde Opciones, sin repetir el Acto 7)
async function verBlackSun(){
  const sv=loadSave();if(!sv||G.mode!=='title')return;const f=sv.f||{};if(!(f.eclTotal||f.eclTotalVisto))return;
  const keep=S;S=JSON.parse(JSON.stringify(sv));S.f.solarOn=0;S.f.eclTotal=0;S.f.lanza='apolo';G.mode='replay';$('#title').hidden=true;const br=$('#brec');if(br)br.hidden=true;
  try{
    music('total');await bg(a7bg('total1','mazmorra'),'night');
    await black(['Un eclipse no es la luz apagada.','Es el momento en que aparece la corona: el fuego que el sol siempre tuvo y nadie veía.']);
    flash();sfx('eclipse');
    const mem=escenaFondo(a7bg('total1','mazmorra'),{parts:'ember',nParts:100,crack:1,seq:A7SEQ([[1,'total2'],[3,'eclipse_total']]),
      look:[[640,380,1.12],[640,330,1.2],[640,300,1.24],[640,330,1.04],[640,330,1.12]],rays:{p:[640,250],from:1},flash:[1,3],shake:[1,3],
      glow:[{p:[640,260],r:230,col:'255,190,90',a:.5,from:1},{p:[640,260],r:120,col:'20,10,40',a:.45,from:3}],tint:ph=>ph<1?'rgba(40,20,70,.3)':'rgba(255,180,90,.06)'});
    await black(['El rayo negro se pone delante de su sol, como la luna.','Y el sol, en vez de apagarse, se enciende por los bordes.']);
    await black([FORMA_TOTAL+'.'],'big');
    S.f.solarOn=1;S.f.eclTotal=1;
    await black(['El pelo blanco y brillante, los ojos color sol con un anillo negro.','A su espalda se abre la corona: un círculo negro con llamas doradas alrededor.']);
    await mem.stop();
    await splash('cam',FORMA_TOTAL+' · La corona del eclipse');
  }catch(err){console.error(err)}
  S=keep;showTitle();
}
$('#brec').onclick=e=>{e.stopPropagation();kissGallery()};
$('#bmenu').onclick=e=>{e.stopPropagation();if(G.mode==='title')return;if(G.menuOpen)return;G.menuOpen=true;
  const box=document.createElement('div');box.id='mn';box.style.cssText='position:absolute;inset:0;background:#000c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;z-index:9';
  const mkb=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='width:340px;padding:14px;border-radius:12px;border:3px solid #150b28;background:linear-gradient(180deg,#3a2470,#24164a);font-weight:800;font-size:20px';b.onclick=ev=>{ev.stopPropagation();box.remove();G.menuOpen=false;f()};return b};
  const note=document.createElement('p');note.textContent='Tu avance se guarda al empezar cada escena.';note.style.cssText='color:#cdbfe6;margin:0 0 6px';
  box.append(note,mkb('Seguir jugando',()=>{}),mkb('Volver al título (se guarda)',()=>{location.reload()}));
  box.addEventListener('pointerdown',ev=>ev.stopPropagation());stage.append(box)};

// ================= sonido: botón de silencio =================
{const bt=document.createElement('button');bt.id='bmus';bt.setAttribute('aria-label','Música y sonido');
 const paint=()=>{const m=window.AUDIO&&AUDIO.isMuted();bt.textContent=m?'🔇':'🔊';bt.title=m?'Activar sonido':'Silenciar'};paint();
 bt.onclick=e=>{e.stopPropagation();if(!window.AUDIO)return;AUDIO.unlock();AUDIO.setMuted(!AUDIO.isMuted());paint();if(!AUDIO.isMuted())sfx('ok')};
 $('#top').prepend(bt);}
// ================= app instalable =================
const VERSION='0.11.2';
if('serviceWorker' in navigator&&window.top===window&&location.protocol==='https:'){
  addEventListener('load',()=>{navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    // al volver a la app desde segundo plano, buscar versión nueva
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
    setInterval(check,5*60*1000);
    // la versión nueva se activa solo en el título, nunca en plena partida, y sin recargar
    G.swReady=()=>{if(reg.waiting&&G.mode==='title')reg.waiting.postMessage('activar')};G.swReady();
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed')G.swReady()})});
  }).catch(()=>{})});
}

// ================= carga =================
async function boot(){
  padSetup();buildSprites();
  let n=0;const lb=$('#lb');
  await Promise.all(ASSETS.map(a=>new Promise(r=>{const im=new Image();im.onload=im.onerror=()=>{n++;lb.style.width=(100*n/ASSETS.length)+'%';r()};im.src=`assets/${a}.jpg`;IMG[a]=im})));
  $('#load').hidden=true;showTitle();
}
G.start=from=>{S=NEW();heal();return run(from||0)};
G.state=()=>S;
boot();
}
