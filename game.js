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
function fit(){const W=innerWidth,H=innerHeight,port=H>W;
  // En vertical el juego se dibuja girado 90°, así se ve en horizontal aunque el teléfono tenga el giro bloqueado
  const s=port?Math.min(H/960,W/540):Math.min(W/960,H/540);
  stage.style.setProperty('--s',s);stage.style.setProperty('--r',port?'90deg':'0deg');$('#rot').hidden=true}
addEventListener('orientationchange',()=>setTimeout(fit,250));
addEventListener('resize',fit);fit();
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
const NEW=()=>({v:1,ch:0,lv:1,exp:0,hp:0,mp:0,pot:3,seals:0,aff:{mary:0,alice:0,vanessa:0,melanie:0},f:{},eclipse:false,pulse:0});
let S=NEW();
function stats(L=S.lv){return{hp:56+12*(L-1),mp:20+5*(L-1),atk:10+3*(L-1),mag:11+3*(L-1),def:4+2*(L-1)}}
function heal(){const st=stats();S.hp=st.hp;S.mp=st.mp}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function loadSave(){try{const t=JSON.parse(localStorage.getItem(KEY));if(t&&t.v===1)return Object.assign(NEW(),t,{aff:Object.assign(NEW().aff,t.aff),f:Object.assign({},t.f)})}catch(e){}return null}
function aff(k,n){S.aff[k]+=n;if(n>0)toast(`${CH[k].n} recordará eso`);G.log.push('aff '+k+' '+n)}

// ================= personajes =================
const CH={
  cam:{n:'Cam Drake',c:'#c4a8ff',get img(){return S.f&&S.f.uni?'cam':'campobre'}},
  mary:{n:'Mary Jace',c:'#9fd4ff',img:'mary'},
  vanessa:{n:'Vanessa Baltimore',c:'#ff7b88',img:'vanessa'},
  alice:{n:'Alice Goddess',c:'#ffd76a',img:'alice'},
  melanie:{n:'Melanie Ashcroft',c:'#ffa066',img:'melanie'},
  lia:{n:'Lía',c:'#e8d9c4',img:'lia'},mama:{n:'Mamá',c:'#e8d9c4',img:'mama'},
  vale:{n:'Directora Vale',c:'#d6b4ff',img:'vale'},ex:{n:'Examinador',c:'#cfd6e0',img:'examinador'},
  noble:{n:'Aspirante del broche',c:'#e6c27a',img:'noble'},noble2:{n:'Otro aspirante',c:'#e6c27a',img:'noble2'},
  crowd:{n:'Gradas',c:'#e6c27a',img:'gradas'},x1:{n:'???',c:'#9a9a9a',img:'encapuchado1'},x2:{n:'???',c:'#9a9a9a',img:'encapuchado2'}
};
const IMG={};
const ASSETS=['casa','porton','salon','bosque','aula','pasillo','crisis','cam_full','campobre_full','mama_full','lia_full','vale_full','examinador_full','noble_full','noble2_full','gradas_full','encapuchado1_full','encapuchado2_full','mary_full','vanessa_full','alice_full','melanie_full'];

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
async function splash(k,sub){
  const c=CH[k];const sp=$('#splash');sp.style.setProperty('--c',c.c);$('#sn').textContent=c.n;$('#ss').textContent=sub;$('#si').src=`assets/${c.img}_full.jpg`;
  hideText();sp.hidden=false;sfx('ok');
  await new Promise(r=>{adv=()=>{adv=null;r()};if(G.auto)setTimeout(()=>adv&&adv(),0)});
  sp.hidden=true;
}
async function black(lines,cls=''){
  const b=$('#blk');hideText();b.replaceChildren();b.hidden=false;
  for(const l of lines){const p=document.createElement('p');p.textContent=l;if(cls)p.className=cls;b.append(p);
    await new Promise(r=>{adv=()=>{adv=null;r()};if(G.auto)setTimeout(()=>adv&&adv(),0)})}
  b.hidden=true;
}
async function fade(on){veil.style.opacity=on?1:0;await wait(380)}
async function bg(name,cls=''){
  await fade(true);hideText();bgEl.style.backgroundImage=name?`url(assets/${name}.jpg)`:'none';bgEl.className=cls;await fade(false);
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
  if(o.wpn==='lance'){p.l(13,31,23,2,'#6b4a2c',1);p.l(14,31,24,2,'#4a3020',1);p.r(17,17+y0,1,2,'#c07a3a');if(o.broken){p.r(18,13+y0,1,1,'#d0803a');p.r(20,9,1,1,'#d0803a');p.p([[22,0],[25,4],[23,6],[21,3]],'#8d8a94');p.d(23,3,'#1a1020')}else{p.p([[22,0],[25,4],[23,6],[21,3]],'#d8d0ff');p.d(23,2,'#ffffff')}if(o.spark){p.d(21,0,'#c48cff');p.d(25,1,'#c48cff');p.d(20,5,'#e8d0ff')}}
  if(o.wpn==='sword'){p.l(17,20+y0,24,9,'#dfe8f4',1);p.l(18,20+y0,25,9,'#9fb0c8',1);p.r(16,19+y0,3,2,'#f2c14e')}
  if(o.wpn==='staff'){p.r(18,4,1,27,'#c9a04a');p.e(18,3,2,2,'#ffe27a');p.d(18,3,'#fff')}
  if(o.wpn==='orb'){p.e(19,18+y0,2,2,'#ff3550');p.d(19,17+y0,'#ffd0d8')}
  return outline(c);
}
const LOOK={
  // Cam pobre: camisa de lino remendada, sin capa, lanza rota amarrada con alambre
  cam:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#9a8460',top2:'#7a6646',sleeve:'#9a8460',legs:'#5a3e2a',belt:'#8a6a3a',wpn:'lance',broken:1,eye:'#2a1a40'},
  camacad:{skin:'#e8b996',hair:'#16121c',style:'short',top:'#2c4a52',top2:'#22393f',sleeve:'#2c4a52',legs:'#4a3a2e',belt:'#6b4a2c',cape:'#3a2a20',wpn:'lance',spark:1,eye:'#2a1a40'},
  mary:{skin:'#f6d8c4',hair:'#eef2ff',hair2:'#b9c4ea',style:'long',top:'#2f7fd0',top2:'#2364ad',sleeve:'#3f92e6',dress:'#2f7fd0',dress2:'#2364ad',trim:'#f2c14e',belt:'#f2c14e',wpn:'orb',eye:'#2e6ee0'},
  vanessa:{skin:'#f3d6d6',hair:'#16101a',hair2:'#c4263d',style:'long',top:'#2a1018',top2:'#1a0a10',sleeve:'#16101a',dress:'#6e1424',dress2:'#4a0c18',trim:'#c4263d',wpn:'orb',eye:'#e0203a'},
  alice:{skin:'#f6dcc8',hair:'#f2d27a',style:'veil',veil:'#f4f0e6',top:'#f4f0e6',top2:'#dcd4c0',dress:'#f4f0e6',dress2:'#d8cfb8',trim:'#d8a83a',wpn:'staff',eye:'#3a9a5a'},
  melanie:{skin:'#f2cdb4',hair:'#d8401f',hair2:'#ff7a3a',style:'pony',top:'#aab6c8',top2:'#7d8aa0',chest:'#c8d2e0',sleeve:'#26385e',legs:'#26385e',belt:'#5a3a20',cape:'#2a4a8a',wpn:'sword',eye:'#c48a1a',ribbon:'#2a4a8a'}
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
function buildSprites(){for(const k in LOOK){SPR[k]=[human(LOOK[k],0),human(LOOK[k],1)]}
 SPR.wolf=[wolfArt(false)];SPR.alpha=[wolfArt(true)];SPR.slime=[slimeArt()];SPR.golem=[golemArt(false)];SPR.golem2=[golemArt(true)]}
function drawSpr(k,x,y,sc=1,flip=false,frame=0){const a=SPR[k];const c=a[frame%a.length];X.save();X.imageSmoothingEnabled=false;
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
const MW=40,MH=MAP.length,T=16;
let FM,FS;
function tileAt(x,y){return(FM[y]||'')[x]||'#'}
const solid=ch=>'#~r'.includes(ch);
function buildForestLayer(){
  const c=mk(MW*T,MH*T),p=P(c),x=p.x;
  let sd=5;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  x.fillStyle='#132424';x.fillRect(0,0,c.width,c.height);
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const ch=MAP[ty][tx],X0=tx*T,Y0=ty*T;
    if(ch==='.'||ch==='P'||ch==='S'||ch==='E'){p.r(X0,Y0,T,T,'#2a3a3a');for(let i=0;i<3;i++)p.r(X0+r()*12,Y0+r()*12,4,3,'#3c4e50')}
    else if(ch==='~'){p.r(X0,Y0,T,T,'#04040c');for(let i=0;i<3;i++)p.r(X0+r()*10,Y0+r()*14,6,1,'#22284a')}
    else{p.r(X0,Y0,T,T,'#1a3a30');for(let i=0;i<4;i++)p.r(X0+r()*14,Y0+r()*14,1,2,'#2c5a44')}
    if(ch==='f'){for(let i=0;i<4;i++){const a=X0+2+r()*11,b=Y0+2+r()*11;p.r(a,b,2,2,r()<.5?'#5ff0e0':'#c48cff');p.d(a,b,'#fff')}}
    if(ch==='r'){p.e(X0+8,Y0+9,7,6,'#3a3a48');p.e(X0+7,Y0+8,5,4,'#55556a');p.l(X0+5,Y0+6,X0+9,Y0+11,'#ff4a3a');p.l(X0+9,Y0+6,X0+6,Y0+11,'#ff4a3a')}
    if(ch==='E'){p.r(X0,Y0,T,T,'#2a3a3a');p.r(X0+1,Y0-8,3,24,'#6a6a7a');p.r(X0+12,Y0-8,3,24,'#6a6a7a');p.r(X0,Y0-10,16,4,'#8a8aa0')}
  }
  // árboles: tronco + copa
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(MAP[ty][tx]!=='#')continue;const X0=tx*T,Y0=ty*T;
    p.r(X0+6,Y0+8,4,8,'#3a2418');}
  for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(MAP[ty][tx]!=='#')continue;const X0=tx*T+8,Y0=ty*T+4;
    p.e(X0,Y0,10,9,'#0b2a22');p.e(X0-1,Y0-1,8,7,'#14402f');p.e(X0-3,Y0-3,4,3,'#1f5a40');}
  return c;
}
let FL=null;
function forestInit(){
  FM=MAP.map(r=>r.padEnd(MW,'#').slice(0,MW).split(''));
  FS={x:0,y:0,dir:1,foes:[],seals:S.seals,vDone:!!S.f.vanessa,t:0,moving:null,cool:0,busy:false,frame:0,flowT:0};
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const ch=FM[y][x];
    if(ch==='P'){FS.x=x;FS.y=y;FM[y][x]='.'}
    if(ch==='w'||ch==='s'||ch==='A'){FS.foes.push({k:ch==='w'?'wolf':ch==='s'?'slime':'alpha',x,y,hx:x,hy:y});FM[y][x]=','}
    if(ch==='S'&&S.f['seal'+x+'_'+y])FM[y][x]=',';
  }
  if(S.f.fpos){FS.x=S.f.fpos[0];FS.y=S.f.fpos[1]}
  FS.foes=FS.foes.filter(f=>!S.f['foe'+f.hx+'_'+f.hy]);
  if(!FL)FL=buildForestLayer();
}
function drawForest(){
  const vw=320,vh=180;const camX=clamp(FS.x*T+8-vw/2,0,MW*T-vw),camY=clamp(FS.y*T+8-vh/2,0,MH*T-vh);
  X.imageSmoothingEnabled=false;X.clearRect(0,0,vw,vh);X.drawImage(FL,-Math.round(camX),-Math.round(camY));
  const t=FS.t;
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const ch=FM[y][x];
    if(ch==='S'){const px=x*T-camX,py=y*T-camY;X.fillStyle=`rgba(255,215,106,${.35+.25*Math.sin(t/6)})`;X.beginPath();X.arc(px+8,py+8,9,0,7);X.fill();X.fillStyle='#ffd76a';X.fillRect(px+5,py+4,6,8);X.fillStyle='#7a4a10';X.fillRect(px+7,py+6,2,4)}
    if(ch==='V'){const px=x*T-camX,py=y*T-camY;X.fillStyle=`rgba(255,60,80,${.25+.2*Math.sin(t/8)})`;X.fillRect(px,py,T,T)}}
  const ents=[...FS.foes.map(f=>({k:f.k,x:f.x,y:f.y,foe:1,dir:f.dir})),{k:'cam',x:FS.x,y:FS.y}].sort((a,b)=>a.y-b.y);
  for(const e of ents){const px=e.x*T-camX,py=e.y*T-camY;
    if(e.foe){const c=SPR[e.k][0],sc=e.k==='alpha'?.7:.5;drawSpr(e.k,px+8-c.width*sc/2,py+16-c.height*sc,sc,e.dir>0,0)}
    else drawSpr('cam',px-5,py-18,1,FS.dir<0,FS.moving?(FS.frame>>2)&1:0)}
  // oscuridad con luz alrededor de Cam
  const lx=FS.x*T+8-camX,ly=FS.y*T+4-camY;
  const g=X.createRadialGradient(lx,ly,18,lx,ly,95);g.addColorStop(0,'rgba(4,4,20,0)');g.addColorStop(1,'rgba(4,4,20,.88)');X.fillStyle=g;X.fillRect(0,0,vw,vh);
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
    for(const [dx,dy] of Object.values(DIRS)){const nx=x+dx,ny=y+dy,kk=k(nx,ny);if(kk in prev||solid(tileAt(nx,ny)))continue;if(tileAt(nx,ny)==='E'&&FS.seals<3&&!goal(nx,ny))continue;prev[kk]=k(x,y);q.push([nx,ny])}}return null}
function autoDir(){
  const want=(x,y)=>{const ch=tileAt(x,y);if(ch==='S')return true;if(ch==='V'&&!FS.vDone)return true;if(ch==='E'&&FS.seals>=3)return true;return false};
  const path=bfs(FS.x,FS.y,want);if(!path||!path.length)return null;const [nx,ny]=path[0];
  return Object.keys(DIRS).find(d=>DIRS[d][0]===nx-FS.x&&DIRS[d][1]===ny-FS.y);
}
function fhud(){$('#fh').textContent=`Sellos ${FS.seals}/3 · Nv ${S.lv} · PV ${S.hp}/${stats().hp}`}
async function forest(events){
  G.mode='forest';forestInit();cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;bgEl.style.backgroundImage='none';fhud();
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
            if(ch==='E'&&FS.seals<3){toast(`El arco no se abre: tienes ${FS.seals} de 3 sellos`);}
            else{FS.x=nx;FS.y=ny;FS.frame++;FS.moving=true;if(FS.frame%2)sfx('step');
              if(ch==='S'){FM[ny][nx]=',';FS.seals++;S.seals=FS.seals;S.f['seal'+nx+'_'+ny]=1;sfx('seal');toast(`Sello de runa ${FS.seals}/3`);save()}
              if(ch==='E'){ended=true;cleanup();resolve();return}
              if(ch==='V'&&!FS.vDone){FS.busy=true;FS.vDone=true;FM[ny][nx]=',';await events.vanessa();FS.seals=S.seals;fhud();FS.busy=false}
            }}
        }else if(!dir)FS.moving=false;
        if(foeAcc>=420&&!FS.busy){foeAcc=0;
          for(const f of FS.foes){if(f.k==='alpha')continue;const d=Math.abs(f.x-FS.x)+Math.abs(f.y-FS.y);let mv;
            if(d<6&&Math.random()<.7){const opts=Object.values(DIRS).filter(([dx,dy])=>Math.abs(f.x+dx-FS.x)+Math.abs(f.y+dy-FS.y)<d);mv=opts[Math.random()*opts.length|0]}
            else mv=Object.values(DIRS)[Math.random()*4|0];
            if(mv&&!solid(tileAt(f.x+mv[0],f.y+mv[1]))&&!'SEV'.includes(tileAt(f.x+mv[0],f.y+mv[1]))&&Math.abs(f.x+mv[0]-f.hx)+Math.abs(f.y+mv[1]-f.hy)<7){f.x+=mv[0];f.y+=mv[1];f.dir=mv[0]||f.dir}}}
        const hit=FS.foes.find(f=>Math.abs(f.x-FS.x)+Math.abs(f.y-FS.y)<=(f.k==='alpha'?1:0));
        if(hit){FS.busy=true;held=null;S.f.fpos=[FS.x,FS.y];
          const won=await events.fight(hit.k);
          if(won){FS.foes=FS.foes.filter(f=>f!==hit);S.f['foe'+hit.hx+'_'+hit.hy]=1;save()}else{FS.x=hit.hx;FS.y=hit.hy+0;const p=bfs(hit.hx,hit.hy,(x,y)=>Math.abs(x-hit.hx)+Math.abs(y-hit.hy)>=3);if(p&&p.length){[FS.x,FS.y]=p[p.length-1]}hit.x=hit.hx;hit.y=hit.hy}
          G.mode='forest';cv.hidden=false;$('#pad').hidden=false;$('#fh').hidden=false;bgEl.style.backgroundImage='none';bgEl.className='';fhud();FS.busy=false}
      }
      if(!ended){drawForest();(G.fast?setTimeout:requestAnimationFrame)(()=>tick(performance.now()),0)}
    };
    const cleanup=()=>{cv.hidden=true;$('#pad').hidden=true;$('#fh').hidden=true;held=null;delete S.f.fpos};
    tick(performance.now());
  });
}

// ================= minijuego: Prueba del Pulso =================
async function pulseGame(){
  G.mode='pulse';hideText();cv.hidden=false;
  const cx=160,cy=78,R=22;let hits=0,perf=0,res=[];
  toast('Toca cuando el anillo coincida con el círculo dorado',3000);
  await wait(900);
  for(let round=0;round<5;round++){
    const dur=(1500-round*150);let start=performance.now(),done=false,result=null,ft=0;
    await new Promise(resolve=>{
      const judge=()=>{if(done)return;done=true;const k=1-Math.min(1,(performance.now()-start)/dur);const r=R+70*k;const d=Math.abs(r-R);
        result=d<=4?'perfect':d<=10?'good':'miss';if(result!=='miss'){hits++;sfx('ok')}else sfx('bad');if(result==='perfect')perf++;res.push(result)};
      tapHandler=()=>judge();
      const loop=now=>{const el=now-start;let k=1-el/dur;
        if(G.auto&&!done&&k<.03){start=performance.now()-dur;judge()}
        if(k<-.25&&!done){done=true;result='miss';res.push('miss');sfx('bad')}
        X.clearRect(0,0,320,180);
        // medidor
        X.fillStyle='#000a';X.fillRect(286,20,18,140);X.fillStyle='#5fd0ff';const lv=(hits*16+perf*4)/100;X.fillRect(288,158-136*lv,14,136*lv);X.strokeStyle='#fff';X.strokeRect(286.5,20.5,18,140);
        X.lineWidth=3;X.strokeStyle='#ffd76a';X.beginPath();X.arc(cx,cy,R,0,7);X.stroke();
        if(!done){X.strokeStyle='#9fe8ff';X.lineWidth=2;X.beginPath();X.arc(cx,cy,Math.max(1,R+70*k),0,7);X.stroke()}
        X.font='bold 12px Nunito,sans-serif';X.textAlign='center';X.fillStyle='#fff';X.fillText(`Pulso ${round+1}/5`,cx,168);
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
  eclipse:{n:'Eclipse',kind:'mag',pow:3.3,acc:90,pm:0,hpCost:.18,d:'Cuesta vida'}
};
const FOES={
  wolf:{n:'Sombra-lobo',hp:34,atk:9,def:2,exp:14,spr:'wolf',sc:2.2,weak:'mag',moves:[
    {n:'Mordida',pow:1,acc:95,fx:{st:'bleed',ch:20},w:5},{n:'Embestida',pow:1.3,acc:80,w:3},{n:'Aullido',buff:'atk',w:2}]},
  slime:{n:'Limo de runa',hp:26,atk:7,def:1,exp:10,spr:'slime',sc:2.2,moves:[
    {n:'Golpe viscoso',pow:.9,acc:95,fx:{st:'accDown',ch:35},w:5},{n:'Absorber maná',pow:.7,acc:90,drainPm:4,w:3}]},
  alpha:{n:'Lobo de Ceniza',hp:78,atk:12,def:4,exp:40,spr:'alpha',sc:2.6,weak:'mag',moves:[
    {n:'Zarpazo',pow:1.1,acc:90,fx:{st:'bleed',ch:30},w:5},{n:'Fauces de Ceniza',pow:2.1,acc:70,w:2},{n:'Gruñido',fx:{st:'defDown',ch:100},w:2},{n:'Aullido',buff:'atk',w:1}]},
  melanie:{n:'Melanie Ashcroft',hp:110,atk:13,def:6,exp:30,spr:'melanie',sc:2.6,human:1,fem:1,moves:[
    {n:'Estocada Ashcroft',pow:1,acc:95,w:5},{n:'Finta',pow:.6,acc:100,fx:{st:'accDown',ch:60},w:2},{n:'Tajo del Halcón',pow:2,acc:75,w:2},{n:'Danza de Acero',pow:.6,acc:85,hits:2,w:2},{n:'Postura del Halcón',buff:'atk',w:1}]},
  golem:{n:'Centinela de Ceniza',hp:240,atk:15,def:7,exp:60,spr:'golem',sc:2,moves:[
    {n:'Puño de Ceniza',pow:1.1,acc:90,w:5},{n:'Lluvia de Ceniza',pow:1.9,acc:80,fx:{st:'bleed',ch:30},w:2},{n:'Pisotón',pow:1.3,acc:85,fx:{st:'stun',ch:30},w:2},{n:'Grito de la Grieta',fx:{st:'atkDown',ch:100},w:2}]}
};
const STN={stun:'Aturdido',bleed:'Sangrado',atkDown:'Ataque ↓',defDown:'Defensa ↓',accDown:'Precisión ↓',atkUp:'Ataque ↑'};
function needExp(){return 18+(S.lv-1)*20}
function blog(t){$('#log').textContent=t;G.log.push('[b] '+t)}
const say2=async(t,ms=900)=>{blog(t);await wait(ms)};
function stBadges(s){return Object.keys(s).filter(k=>s[k]>0).map(k=>`<i class="s-${k}">${STN[k]}</i>`).join('')}
function bUpd(b){const st=stats();$('#hlv').textContent='Nv '+S.lv;$('#hhp').textContent=`${S.hp}/${st.hp}`;$('#bhp').style.width=(100*S.hp/st.hp)+'%';$('#hmp').textContent=`${S.mp}/${st.mp}`;$('#bmp').style.width=(100*S.mp/st.mp)+'%';
  $('#bxp').style.width=(100*S.exp/needExp())+'%';$('#fn').textContent=b.e.n;$('#fhp').textContent=`${Math.max(0,Math.ceil(b.hp))}/${b.e.hp}`;$('#bfh').style.width=(100*Math.max(0,b.hp)/b.e.hp)+'%';
  $('#mst').innerHTML=stBadges(b.ps);$('#fint').innerHTML=stBadges(b.es)}
function bDraw(b){
  X.clearRect(0,0,320,180);X.imageSmoothingEnabled=false;
  if(b.where==='forest'){const g=X.createLinearGradient(0,0,0,180);g.addColorStop(0,'#0a0c26');g.addColorStop(1,'#12302a');X.fillStyle=g;X.fillRect(0,0,320,180);
    X.fillStyle='#e8f0ff';X.beginPath();X.arc(250,34,16,0,7);X.fill();X.fillStyle='#0a1a16';for(let i=0;i<9;i++){X.beginPath();X.arc(i*40,70+(i%2)*10,34,0,7);X.fill()}X.fillStyle='#1a3a30';X.fillRect(0,128,320,52)}
  else{X.fillStyle='rgba(0,0,0,.25)';X.fillRect(0,0,320,180)}
  X.save();X.translate(0,-18);X.fillStyle='rgba(0,0,0,.45)';X.beginPath();X.ellipse(80,146,26,6,0,0,7);X.fill();X.beginPath();X.ellipse(232,146,38,8,0,0,7);X.fill();
  const bob=(b.t>>4)&1;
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
async function battle(cfg){
  const e=Object.assign({key:cfg.foe},FOES[cfg.foe]);
  const b={e,hp:e.hp,turn:0,where:cfg.where||'hall',fx:[],t:0,shake:0,hurt:0,ehit:0,lunge:0,elunge:0,who:'',frozen:false,allies:!!cfg.allies,ally:0,half:false,dark:0,
    ps:{stun:0,bleed:0,atkDown:0,defDown:0,accDown:0},es:{stun:0,bleed:0,atkDown:0,defDown:0,accDown:0,atkUp:0}};
  if(!cfg.keepMusic)music(cfg.music||'combate');
  G.mode='battle';hideText();cv.hidden=false;hud.hidden=false;$('#log').textContent='';
  if(b.where==='forest'){bgEl.style.backgroundImage='none'}
  let running=true;const loop=()=>{if(!running)return;bDraw(b);(G.fast?setTimeout:requestAnimationFrame)(loop,0)};loop();
  const EX=696,EY=270,PX=240,PY=300;
  bUpd(b);await say2(cfg.intro||`¡${e.n} aparece!`,800);
  if(!S.f.tutB){S.f.tutB=1;await say2('Elige un ataque. Cada uno tiene su precisión: puede fallar.',1500)}
  // aplica un efecto secundario sobre quien lo recibe
  const applyFx=async(fx,tgt,isFoe)=>{if(!fx||Math.random()*100>=fx.ch)return;const who=isFoe?e.n:'Cam',o=isFoe&&e.fem?'a':'o';
    if(fx.st==='stun'){if(tgt.stun>0)return;tgt.stun=2;sfx('zap');await say2(`¡${who} queda aturdid${o}!`,800)}
    else if(fx.st==='bleed'){if(tgt.bleed>0)return;tgt.bleed=3;sfx('hit');await say2(`¡${who} empieza a sangrar!`,800)}
    else{if(tgt[fx.st]>=2){await say2(`${STN[fx.st]} de ${who} no puede bajar más.`,700);return}tgt[fx.st]=Math.min(2,(tgt[fx.st]||0)+1);sfx('bad');await say2(`¡${STN[fx.st].replace(' ↓','')} de ${who} baja!`,800)}
    bUpd(b)};
  // ¿puede actuar? (aturdido = 50% de perder el turno)
  const canAct=async(s,who,o='o')=>{if(s.stun>0){s.stun--;if(Math.random()<.5){await say2(`${who} está aturdid${o} y no puede moverse.`,850);return false}}return true};
  // daño por sangrado al final del turno
  const bleedTick=async(s,isFoe)=>{if(s.bleed<=0)return;s.bleed--;const max=isFoe?e.hp:stats().hp;const d=Math.max(2,Math.round(max*.06));
    if(isFoe){b.hp-=d;b.ehit=6;pop(d,EX,EY,'#ff6f7d')}else{S.hp=Math.max(0,S.hp-d);b.hurt=6;pop('-'+d,PX,PY,'#ff6f7d')}
    bUpd(b);await say2(`${isFoe?e.n:'Cam'} pierde ${d} PV por el sangrado.`,700)};
  let outcome=null;
  while(!outcome){
    const st=stats();
    // ---- turno de Cam
    const a=await pickAction(b);b.who='p';
    if(a==='pot'){S.pot--;const h=Math.round(st.hp*.45);S.hp=Math.min(st.hp,S.hp+h);b.ps.bleed=0;sfx('heal');ringFx(b,80,100,'#7bff9a');pop('+'+h,PX,PY,'#7bff9a');bUpd(b);await say2(`Cam bebe una poción: +${h} PV. El sangrado se detiene.`)}
    else if(await canAct(b.ps,'Cam')){
      const m=MOVES[a];if(m.pm)S.mp-=m.pm;
      if(m.hpCost){const cost=Math.max(1,Math.round(st.hp*m.hpCost));S.hp=Math.max(1,S.hp-cost);bUpd(b)}
      await say2(`Cam usa ${m.n}.`,500);
      const acc=m.acc*(b.ps.accDown?1-.15*b.ps.accDown:1);
      if(!b.frozen&&Math.random()*100>=acc){missFx(b,232,70);sfx('bad');await say2('¡Pero falló!',800)}
      else{
        if(a==='eclipse'){sfx('eclipse');b.dark=.6;flash();shake();boltFx(b,'#000',4);boltFx(b,'#8a4dff',2);setTimeout(()=>b.dark=0,600)}
        else if(m.kind==='mag'){sfx('zap');boltFx(b,'#c48cff')}else{b.lunge=a==='carga'?40:26;sfx('slash');slashFx(b,232,100)}
        const pAtk=(m.kind==='mag'?st.mag:st.atk)*Math.max(.5,stage$(-b.ps.atkDown));
        const eDef=e.def*(m.kind==='mag'?.5:1)*Math.max(.4,stage$(-b.es.defDown));
        let d=dmgCalc(pAtk,m.pow,eDef);const weak=e.weak&&e.weak===m.kind;if(weak)d=Math.round(d*1.4);
        const crit=Math.random()<.08;if(crit)d=Math.round(d*1.5);
        b.hp-=d;b.ehit=12;pop(d,EX,EY,m.kind==='mag'?'#e0c4ff':'#fff');bUpd(b);
        await say2(`${d} de daño.${crit?' ¡Golpe crítico!':''}${weak?' ¡Le afecta mucho!':''}`,800);
        if(m.recoil){const r=Math.max(1,Math.round(d*m.recoil));S.hp=Math.max(1,S.hp-r);b.hurt=8;pop('-'+r,PX,PY,'#ff6f7d');bUpd(b);await say2(`El retroceso le cuesta ${r} PV a Cam.`,800)}
        if(b.hp>0&&m.fx){if(m.fx.st==='atkDown'&&b.es.atkUp){b.es.atkUp=0;await say2(`El ataque de ${e.n} vuelve a la normalidad.`,700)}else await applyFx(m.fx,b.es,true)}
      }
    }
    b.who='';
    if(b.hp<=0){outcome='win';break}
    // ---- evento de mitad (jefe)
    if(cfg.onHalf&&!b.half&&b.hp<=e.hp/2){b.half=true;hud.hidden=true;running=false;await cfg.onHalf(b);hud.hidden=false;cv.hidden=false;e.spr='golem2';e.atk+=3;running=true;loop();bUpd(b);hideText()}
    // ---- aliados
    if(b.allies){const k=['mary','melanie','alice','vanessa'][b.ally++%4];const bonus=S.aff[k]>=15?1.3:1;
      if(k==='mary'){b.frozen=true;sfx('frost');ringFx(b,232,100,'#bfe8ff');await say2('Mary: «Escarcha eterna.» El Centinela queda congelado.',850)}
      if(k==='melanie'){const d=Math.round((14+S.lv*2)*bonus);b.hp-=d;b.ehit=10;slashFx(b,226,96,'#ffa066');sfx('hit');pop(d,EX,EY,'#ffa066');bUpd(b);await say2(`Melanie: «¡Por la derecha!» ${d} de daño.`,850)}
      if(k==='alice'){const h=Math.round(stats().hp*.25*bonus);S.hp=Math.min(stats().hp,S.hp+h);b.ps.bleed=0;b.ps.accDown=0;sfx('heal');ringFx(b,80,100,'#ffd76a');pop('+'+h,PX,PY,'#ffd76a');bUpd(b);await say2(`Alice: «No te mueras todavía.» +${h} PV y te limpia los males.`,850)}
      if(k==='vanessa'){const d=Math.round(11*bonus);b.hp-=d;S.hp=Math.min(stats().hp,S.hp+8);sfx('zap');boltFx(b,'#ff3550',1);pop(d,EX,EY,'#ff7b88');bUpd(b);await say2(`Vanessa: «Qué fastidio.» Le drena ${d} y te pasa 8 PV.`,850)}
      if(b.hp<=0){outcome='win';break}}
    // ---- turno enemigo
    b.who='e';
    if(b.frozen){b.frozen=false;await say2(`${e.n} está congelado y no se mueve.`,750)}
    else if(await canAct(b.es,e.n,e.fem?'a':'o')){
      const tot=e.moves.reduce((s,m)=>s+m.w,0);let r=Math.random()*tot,em=e.moves[0];for(const m of e.moves){r-=m.w;if(r<0){em=m;break}}
      await say2(`${e.n} usa ${em.n}.`,550);
      if(em.buff){b.es.atkUp=Math.min(2,b.es.atkUp+1);b.es.atkDown=0;ringFx(b,232,100,'#ff6f7d');sfx('bad');await say2(`¡El ataque de ${e.n} sube!`,800)}
      else if(!em.pow){await applyFx(em.fx,b.ps,false)}
      else{const n=em.hits||1;let landed=0;
        for(let h=0;h<n;h++){const acc=em.acc*(b.es.accDown?1-.15*b.es.accDown:1);
          if(Math.random()*100>=acc){missFx(b,80,70);sfx('ok');await say2(n>1?'Un golpe falla.':'¡Pero falló!',700);continue}
          landed++;b.elunge=22;const eAtk=e.atk*stage$(b.es.atkUp)*Math.max(.5,stage$(-b.es.atkDown));const pDef=st.def*Math.max(.4,stage$(-b.ps.defDown));
          const d=dmgCalc(eAtk,em.pow,pDef);S.hp=Math.max(0,S.hp-d);b.shake=10;b.hurt=10;shake();sfx(em.pow>=1.8?'big':'hit');pop('-'+d,PX,PY,'#ff6f7d');bUpd(b);await say2(`Cam recibe ${d} de daño.`,700);if(S.hp<=0)break}
        if(landed&&S.hp>0){if(em.drainPm){S.mp=Math.max(0,S.mp-em.drainPm);bUpd(b);await say2(`¡Le roba ${em.drainPm} PM a Cam!`,700)}await applyFx(em.fx,b.ps,false)}}
    }
    b.who='';
    if(S.hp<=0){outcome='lose';break}
    // ---- fin de turno
    await bleedTick(b.ps,false);if(S.hp<=0){outcome='lose';break}
    await bleedTick(b.es,true);if(b.hp<=0){outcome='win';break}
    S.mp=Math.min(stats().mp,S.mp+2);b.turn++;bUpd(b);
  }
  bUpd(b);
  if(outcome==='win'){await say2(`¡${e.n} cae!`,900);sfx('ok');
    if(!cfg.noExp){S.exp+=e.exp;let up=false;while(S.exp>=needExp()){S.exp-=needExp();S.lv++;up=true}
      if(up){const st=stats();S.hp=Math.min(st.hp,S.hp+Math.round(st.hp*.5));S.mp=st.mp;blog(`¡Nivel ${S.lv}! Cam se siente más fuerte.`);sfx('lvl');bUpd(b);await wait(1100)}
      else{blog(`+${e.exp} de experiencia.`);await wait(700)}}}
  if(outcome==='win')sfx('win');if(cfg.after)music(cfg.after);
  running=false;hud.hidden=true;cv.hidden=true;acts.replaceChildren();X.clearRect(0,0,320,180);save();
  return outcome==='win';
}
function pickAction(b){
  const st=stats();
  const mv=k=>{const m=MOVES[k];return{k,t:m.n,d:`Precisión ${m.acc}%${m.pm?' · '+m.pm+' PM':''}`,e:m.d,dis:m.pm>S.mp,cls:'mv '+m.kind}};
  const list=[mv('estocada'),mv('rayo'),mv('barrido'),mv('carga'),{k:'pot',t:'Poción',d:`Quedan ${S.pot}`,e:'Cura y quita sangrado',dis:S.pot<1||S.hp>=st.hp,cls:'it'}];
  if(S.eclipse)list.push(Object.assign(mv('eclipse'),{cls:'mv ec'}));
  return new Promise(res=>{
    acts.replaceChildren(...list.map(o=>{const bt=document.createElement('button');bt.className=o.cls||'';bt.disabled=!!o.dis;bt.innerHTML=`${o.t}<small>${o.d}</small><em>${o.e}</em>`;bt.onclick=ev=>{ev.stopPropagation();acts.replaceChildren();res(o.k)};return bt}));
    if(G.auto)setTimeout(()=>{let k='estocada';
      if(S.hp<st.hp*.35&&S.pot>0)k='pot';else if(S.eclipse&&S.hp>st.hp*.4)k='eclipse';else if(!b.es.atkDown&&b.turn===0)k='barrido';else if(S.mp>=6)k='rayo';else if(S.hp>st.hp*.6)k='carga';
      const bt=[...acts.children][list.findIndex(o=>o.k===k)];bt&&!bt.disabled?bt.click():acts.children[0].click()},0);
  });
}
async function fightUntilWin(cfg,retryText='Cam cae de rodillas. Respira. Se levanta otra vez.'){
  for(;;){const ok=await battle(cfg);if(ok)return true;await N(retryText);const i=await choose(['Reintentar el combate']);heal()}
}

// ================= HISTORIA =================
async function c0(){
  music('oscuro');
  await black(['Hace diez años, el cielo de Solmira se partió en dos.','Lo llamaron la Noche de Ceniza. Una grieta negra sobre la capital, criaturas hechas de hollín y relámpagos de un color que nadie había visto nunca.','Relámpagos negros.','Trescientas doce personas murieron antes del amanecer.']);
  await black(['El tribunal necesitaba un nombre. Eligió el de Aldric Drake, la Lanza Tormenta, héroe de tres guerras.','Lo ejecutaron en la plaza de la catedral. No dijo una sola palabra en su defensa.','A su familia le quitaron el título, las tierras y el derecho a levantar la cabeza.','A su hijo le dejaron una lanza rota.']);
  await black(['LANZA DEL ECLIPSE','Prólogo · La herencia de los Drake'],'big');
}
async function c1(){
  music('casa');
  await bg('casa');
  await N('Barrio de las Goteras. Diez años después.');
  await N('Gotea. Siempre gotea. Cam lleva despierto desde antes del alba, sentado en el borde de la cama, mirando la lanza colgada en la pared.');
  await say('lia','(tose) ¿Cam? ¿Ya es hoy?');
  await say('cam','Ya es hoy. Duérmete otro rato, Lía.');
  await N('Lía tiene doce años. Desde el invierno tose un polvo gris, fino como ceniza. En el barrio lo llaman veta gris. Los sanadores de la academia lo llaman de otra forma, pero cobran por decirlo.');
  await say('mama','Te dejé pan. Y esto.');
  await N('Una bolsa con monedas. Demasiadas. Cam no pregunta qué vendió. Ya no queda casi nada en la casa que se pueda vender.');
  await say('mama','Escúchame bien. Allá arriba no digas tu apellido si no te lo preguntan. Y si te lo preguntan...');
  await say('cam','Lo digo con la frente en alto.');
  await say('mama','Lo dices rápido y miras al suelo. La frente en alto fue lo que mató a tu padre.');
  await N('Cam descuelga la lanza. El asta está partida en dos y amarrada con alambre de cobre. La punta tiene una mella negra que ningún herrero supo explicar.');
  await N('Cuando la toca, el alambre zumba. Siempre zumba. Como si algo adentro estuviera despierto.');
  await say('lia','Cam... ¿vas a volver?');
  const i=await choose(['«Voy a volver con tu cura.»','«Voy a volver con nuestro apellido limpio.»','«Voy a volver. Y nadie nos va a volver a mirar por debajo.»']);
  S.f.motive=['cura','nombre','orgullo'][i];
  if(i===0)await say('lia','Las curas de la academia cuestan más que esta casa. Pero tú siempre fuiste malo para las cuentas.');
  if(i===1)await say('lia','Papá decía que un apellido es solo una palabra. Luego lo mataron por una palabra. Así que ten cuidado.');
  if(i===2)await say('lia','Mamá va a decir que eso es justo lo que no tienes que hacer. Yo digo que lo hagas.');
  await say('lia','Entonces gana. Aunque sea feo.');
  await N('Cam sale a la calle con la lanza al hombro. A sus espaldas, Lía vuelve a toser. Él no se da la vuelta. Si se da la vuelta, no se va.');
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
  music('casa');
  await bg('pasillo');
  await N('Galería de las Velas. Fuera del salón, los aspirantes heridos esperan turno con los sanadores.');
  await N('A Cam le sangran las palmas. El alambre de cobre se le clavó en la piel cuando reventó.');
  await splash('alice','Aspirante · Sanadora de la Orden de la Luz');
  await say('alice','Te sangran las manos. Dámelas. No muerdo.');
  sfx('heal');
  await N('La luz dorada le entra en la piel, tibia. Y por un segundo, de la herida brota una chispa negra que muerde la luz como un animal.');
  await say('alice','...Eso no lo había visto nunca. Y he curado cosas muy feas.');
  await say('alice','Tú eres Cam Drake. Lo dijeron en voz alta en el salón.');
  await say('alice','La Orden de la Luz firmó la sentencia de tu padre. Yo tenía nueve años. Vi la ejecución desde el balcón de la catedral.');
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
  music('oscuro');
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
  await fightUntilWin({foe:'melanie',where:'hall',intro:'¡Melanie Ashcroft desenvaina!',after:'academia'},'Melanie baja la espada y espera. «Levántate. No hemos terminado.»');
  await N('La espada de Melanie sale volando y se clava en la madera de las gradas. Ella cae sobre una rodilla. Silencio.');
  await say('melanie','...Usaste el asta rota para cubrir el lado ciego. Eso lo hacía tu padre. Lo leí en los informes del arresto.');
  await say('melanie','¿Sabías que se dejó arrestar? Pudo haber matado a cinco Ashcroft esa noche. No mató a ninguno.');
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
  await say('lia',m==='cura'?'«Hoy tosí menos. Mamá dice que es por la noticia. Yo digo que es porque me prometiste algo. Cumple.»':m==='nombre'?'«Hoy una vecina nos saludó por el apellido. Mamá lloró. Yo no, porque soy fuerte. Bueno, un poquito.»':'«Dicen que el hijo de los Drake hizo temblar la academia. Mamá dice que no te metas en problemas. Yo digo que no pares.»');
}
async function c9(){
  music('oscuro');
  await black(['Esa misma noche. Una torre de la academia que no aparece en ningún mapa.']);
  hideText();$('#blk').hidden=false;
  await say('x1','Entró.');
  await say('x2','Con el relámpago negro, delante de cuatrocientos testigos. Mejor de lo planeado.');
  await say('x1','El cristal casi mata a la chica Jace.');
  await say('x2','Casi. Los instrumentos hay que probarlos antes de usarlos.');
  await say('x1','¿Y el chico?');
  await say('x2','El chico es la lanza. Y una lanza no pregunta quién la empuña.');
  $('#blk').hidden=true;
  await black(['FIN DEL PRÓLOGO','Continuará · Capítulo 1: La Clase Superior'],'big');
  const a=S.aff;
  await black([`Nivel de Cam: ${S.lv}   ·   Lectura del Pulso: ${S.pulse}`,`Mary Jace ♥ ${a.mary}   ·   Alice Goddess ♥ ${a.alice}`,`Vanessa Baltimore ♥ ${a.vanessa}   ·   Melanie Ashcroft ♥ ${a.melanie}`,'Tus decisiones de hoy se recuerdan en el capítulo 1.']);
}
const CHAPTERS=[c0,c1,c2,c3,c4,c5,c6,c7,c8,c9];

async function run(from){
  $('#title').hidden=true;
  for(let i=from;i<CHAPTERS.length;i++){S.ch=i;save();await CHAPTERS[i]();hideText()}
  S.ch=CHAPTERS.length;S.done=1;save();G.mode='end';G.done=true;
  showTitle();
}
function showTitle(){
  music('academia');
  G.mode='title';hideText();cv.hidden=true;hud.hidden=true;bgEl.style.backgroundImage='none';
  const t=$('#title');t.style.backgroundImage='url(assets/porton.jpg)';t.hidden=false;
  const sv=loadSave();$('#bcont').hidden=!(sv&&sv.ch>0&&sv.ch<CHAPTERS.length);
}
$('#bnew').onclick=e=>{e.stopPropagation();S=NEW();heal();run(0)};
$('#bcont').onclick=e=>{e.stopPropagation();S=loadSave()||NEW();if(!S.hp)heal();run(S.ch)};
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
const VERSION='v5';
if('serviceWorker' in navigator&&window.top===window&&location.protocol==='https:'){
  const hadSW=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadSW&&!reloaded){reloaded=true;location.reload()}});
  addEventListener('load',()=>{navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    // al volver a la app desde segundo plano, buscar versión nueva
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
    setInterval(check,5*60*1000);
    if(reg.waiting)reg.waiting.postMessage('skip');
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)w.postMessage('skip')})});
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
