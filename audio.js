// Lanza del Eclipse · música y efectos originales generados con Web Audio
(function(){
const A={ctx:null,master:null,mus:null,fx:null,muted:false,want:null,cur:null,curName:null,timer:null,noise:null};
try{A.muted=localStorage.getItem('lde-mute')==='1'}catch(e){}
const mtof=m=>440*Math.pow(2,(m-69)/12);

function init(){
  if(A.ctx)return A.ctx;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  try{A.ctx=new AC()}catch(e){return null}
  const c=A.ctx;
  A.master=c.createGain();A.master.gain.value=A.muted?0:1;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  A.master.connect(comp);comp.connect(c.destination);
  A.mus=c.createGain();A.mus.gain.value=.42;A.mus.connect(A.master);
  A.fx=c.createGain();A.fx.gain.value=.7;A.fx.connect(A.master);
  // eco suave para la música
  const d=c.createDelay(1);d.delayTime.value=.32;const fb=c.createGain();fb.gain.value=.28;const wet=c.createGain();wet.gain.value=.22;
  A.mus.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(A.master);
  const len=c.sampleRate;const b=c.createBuffer(1,len,c.sampleRate);const ch=b.getChannelData(0);for(let i=0;i<len;i++)ch[i]=Math.random()*2-1;A.noise=b;
  c.onstatechange=()=>{if(c!==A.ctx)return;if(c.state==='running'&&A.want&&A.curName!==A.want)play(A.want)};
  document.addEventListener('visibilitychange',()=>{if(!A.ctx)return;if(document.hidden){A.ctx.suspend().catch(()=>{});try{keep&&keep.pause()}catch(e){}}else{A.ctx.resume().catch(()=>{});chk={w:Date.now(),t:-1}}});
  addEventListener('pageshow',()=>{if(A.ctx&&A.ctx.state!=='running')A.ctx.resume().catch(()=>{})});
  return c;
}
// En el iPhone: que el juego suene aunque el interruptor de silencio esté puesto
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
let keep=null;
function silentWav(){const sr=8000,n=sr/2,b=new ArrayBuffer(44+n*2),v=new DataView(b);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
function keepAlive(){try{if(!keep){keep=document.createElement('audio');keep.setAttribute('playsinline','');keep.setAttribute('x-webkit-airplay','deny');keep.loop=true;keep.preload='auto';keep.src=silentWav();keep.volume=.01}
  if(keep.paused){const pr=keep.play();if(pr&&pr.catch)pr.catch(()=>{})}}catch(e){}}
let chk={w:0,t:-1};
function rebuild(){try{A.ctx&&A.ctx.close&&A.ctx.close()}catch(e){}A.ctx=null;A.cur=null;A.curName=null;init()}
function unlock(){let c=init();if(!c)return;
  // iPhone: a veces el audio queda "vivo" pero congelado; si el reloj no avanza, se rehace
  const now=Date.now();
  if(c.state==='running'){if(chk.t===c.currentTime&&now-chk.w>1500){rebuild();c=A.ctx;if(!c)return}chk={w:now,t:c.currentTime}}
  else chk={w:now,t:-1};
  keepAlive();
  try{const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0)}catch(e){}
  if(c.state!=='running'){const pr=c.resume();if(pr&&pr.then)pr.then(()=>{if(A.want&&A.curName!==A.want)play(A.want)}).catch(()=>{})}
  else if(A.want&&A.curName!==A.want)play(A.want)}
['touchstart','touchend','click','pointerdown','keydown'].forEach(ev=>addEventListener(ev,unlock,{capture:true,passive:true}));

// ---------- instrumentos ----------
function env(g,t,a,peak,dur,rel){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,t+Math.max(a,dur-rel));g.gain.exponentialRampToValueAtTime(0.0001,t+dur)}
function tone(out,{f,t,dur,type='sine',vol=.2,a=.01,rel=.1,cut=0,q=1,det=0,slide=0}){
  const c=A.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);o.detune.value=det;
  let n=o;if(cut){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=cut;fl.Q.value=q;o.connect(fl);n=fl}
  n.connect(g);g.connect(out);env(g,t,a,vol,dur,rel);o.start(t);o.stop(t+dur+.05);
}
function noise(out,{t,dur,vol=.2,type='highpass',freq=6000,q=.7,a=.002}){
  const c=A.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;f.type=type;f.frequency.value=freq;f.Q.value=q;
  s.connect(f);f.connect(g);g.connect(out);env(g,t,a,vol,dur,dur*.8);s.start(t,Math.random()*.5);s.stop(t+dur+.05);
}
const INS={
  pad:(o,m,t,d,v=.06)=>{for(const det of[-9,9])tone(o,{f:mtof(m),t,dur:d,type:'sawtooth',vol:v,a:Math.min(.6,d*.3),rel:d*.4,cut:1300,det})},
  softpad:(o,m,t,d,v=.07)=>{tone(o,{f:mtof(m),t,dur:d,type:'triangle',vol:v,a:Math.min(.8,d*.35),rel:d*.45});tone(o,{f:mtof(m),t,dur:d,type:'sine',vol:v*.6,a:.4,rel:d*.4,det:7})},
  bell:(o,m,t,d,v=.12)=>{tone(o,{f:mtof(m),t,dur:Math.max(.9,d),type:'sine',vol:v,a:.004,rel:.8});tone(o,{f:mtof(m)*2.76,t,dur:.5,type:'sine',vol:v*.25,a:.002,rel:.4})},
  pluck:(o,m,t,d,v=.1)=>tone(o,{f:mtof(m),t,dur:Math.min(.45,d+.15),type:'triangle',vol:v,a:.003,rel:.3,cut:2600}),
  lead:(o,m,t,d,v=.09)=>{tone(o,{f:mtof(m),t,dur:d,type:'square',vol:v*.6,a:.02,rel:.12,cut:2200});tone(o,{f:mtof(m),t,dur:d,type:'sawtooth',vol:v*.4,a:.02,rel:.12,cut:1800,det:6})},
  flute:(o,m,t,d,v=.1)=>tone(o,{f:mtof(m),t,dur:d,type:'sine',vol:v,a:.06,rel:.2}),
  bass:(o,m,t,d,v=.16)=>tone(o,{f:mtof(m),t,dur:d,type:'triangle',vol:v,a:.005,rel:.08}),
  gbass:(o,m,t,d,v=.13)=>{tone(o,{f:mtof(m),t,dur:d,type:'sawtooth',vol:v,a:.004,rel:.06,cut:700,q:4});tone(o,{f:mtof(m-12),t,dur:d,type:'sine',vol:v*.8,a:.004,rel:.06})},
  kick:(o,t,v=.5)=>tone(o,{f:150,slide:40,t,dur:.22,type:'sine',vol:v,a:.002,rel:.18}),
  snare:(o,t,v=.18)=>{noise(o,{t,dur:.16,vol:v,type:'bandpass',freq:1800,q:.8});tone(o,{f:220,slide:150,t,dur:.08,type:'triangle',vol:v*.6})},
  hat:(o,t,v=.05)=>noise(o,{t,dur:.04,vol:v,freq:8000}),
  tom:(o,t,v=.3)=>tone(o,{f:110,slide:60,t,dur:.3,type:'sine',vol:v,a:.002,rel:.25}),
};

// ---------- temas (16 pasos por compás) ----------
// acordes: notas MIDI; melodía: [paso, nota, duración en pasos]
const parse=s=>s.trim().split(/\s+/).map(x=>{const [st,n,d]=x.split(':').map(Number);return[st,n,d||2]});
const T={
  casa:{bpm:68,chords:[[57,60,64],[53,57,60],[48,52,55,60],[52,56,59]],pad:'softpad',bassOn:[0],bassLen:16,bassIns:'bass',bassV:.1,
    arp:'bell',arpSteps:[0,4,8,12],arpV:.06,arpOct:12,
    mel:'flute',melV:.08,melody:parse('0:76:6 8:74:2 10:72:6 16:72:4 20:69:4 24:67:8 32:65:4 36:67:4 40:69:8 48:68:6 56:71:8')},
  academia:{bpm:92,chords:[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],pad:'pad',padV:.045,bassOn:[0,8,10],bassLen:4,bassIns:'bass',
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.07,arpOct:12,kick:[0,8],hat:[2,6,10,14],hatV:.03,
    mel:'lead',melV:.07,melody:parse('0:74:4 4:78:4 8:81:6 14:79:2 16:78:4 20:74:4 24:71:8 32:79:4 36:78:4 40:76:4 44:74:4 48:73:6 54:76:2 56:81:8')},
  bosque:{bpm:76,chords:[[52,55,59],[48,52,55],[45,48,52],[47,51,54]],pad:'pad',padV:.04,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.12,
    arp:'pluck',arpSteps:[0,3,6,10,13],arpV:.05,arpOct:24,hat:[4,12],hatV:.018,tom:[0],
    mel:'flute',melV:.05,melody:parse('8:71:4 14:72:2 16:71:8 40:67:4 46:69:2 48:66:10')},
  prueba:{bpm:112,chords:[[60,63,67],[56,60,63],[63,67,70],[58,62,65]],pad:'pad',padV:.035,bassOn:[0,2,4,6,8,10,12,14],bassLen:2,bassIns:'gbass',bassV:.09,
    arp:'pluck',arpSteps:[0,3,6,8,11,14],arpV:.06,arpOct:12,kick:[0,4,8,12],hat:[2,6,10,14],hatV:.035},
  combate:{bpm:142,chords:[[62,65,69],[58,62,65],[60,64,67],[57,61,64]],pad:'pad',padV:.03,bassOn:[0,2,4,6,8,10,12,14],bassLen:2,bassIns:'gbass',bassOct:-24,
    arp:'pluck',arpSteps:[0,2,3,6,8,10,11,14],arpV:.06,arpOct:12,kick:[0,6,8,14],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.035,
    mel:'lead',melV:.07,melody:parse('0:74:3 3:77:3 6:81:2 8:79:4 12:77:4 16:74:3 19:77:3 22:82:2 24:81:8 32:72:3 35:76:3 38:79:2 40:77:4 44:76:4 48:73:6 54:76:2 56:74:8')},
  jefe:{bpm:150,chords:[[52,55,59],[53,57,60],[52,55,59],[50,54,57]],pad:'pad',padV:.05,bassOn:[0,1,2,4,6,8,9,10,12,14],bassLen:1,bassIns:'gbass',bassV:.14,bassOct:-24,
    arp:'lead',arpSteps:[0,3,6,9,12],arpV:.035,arpOct:12,kick:[0,3,6,8,11,14],snare:[4,12],hat:[2,6,10,14],hatV:.04,tom:[15],
    mel:'lead',melV:.08,melody:parse('0:64:6 6:65:2 8:64:8 16:67:6 22:65:2 24:64:8 32:64:4 36:65:4 40:67:4 44:70:4 48:71:12 60:70:4')},
  oscuro:{bpm:58,chords:[[48,51,55],[44,48,51],[41,44,48],[43,47,50]],pad:'pad',padV:.05,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.12,bassOct:-12,
    arp:'bell',arpSteps:[0,10],arpV:.04,arpOct:24},
  aula:{bpm:84,chords:[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],pad:'softpad',padV:.06,bassOn:[0,8],bassLen:6,bassIns:'bass',bassV:.12,
    arp:'bell',arpSteps:[0,4,6,10,12],arpV:.05,arpOct:12,hat:[4,12],hatV:.02,
    mel:'flute',melV:.08,melody:parse('0:76:4 4:79:4 8:84:6 14:83:2 16:81:6 22:79:2 24:76:8 32:77:4 36:76:4 40:74:6 46:72:2 48:74:8 56:79:8')},
  hielo:{bpm:64,chords:[[57,60,64],[53,57,60],[50,53,57],[52,56,59]],pad:'softpad',padV:.05,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.09,bassOct:-12,
    arp:'bell',arpSteps:[0,3,7,10,14],arpV:.05,arpOct:24,
    mel:'flute',melV:.07,melody:parse('0:76:6 6:74:2 8:72:8 16:71:4 20:72:4 24:69:8 32:72:6 38:71:2 40:69:4 44:67:4 48:68:12')},
  romance:{bpm:72,chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]],pad:'softpad',padV:.055,bassOn:[0,8],bassLen:8,bassIns:'bass',bassV:.08,bassOct:-12,
    arp:'bell',arpSteps:[0,4,7,11,14,11,7,4],arpV:.045,arpOct:12,
    mel:'flute',melV:.075,melody:parse('0:76:4 4:79:4 8:77:8 16:76:4 20:74:4 24:72:8 32:74:4 36:76:4 40:77:6 46:79:2 48:76:12')},
  princesa:{bpm:120,chords:[[65,69,72],[62,65,69],[58,62,65],[60,64,67]],pad:'softpad',padV:.04,bassOn:[0,6,8,14],bassLen:2,bassIns:'bass',bassV:.1,
    arp:'pluck',arpSteps:[0,2,4,7,8,10,12,15],arpV:.06,arpOct:12,kick:[0,8],hat:[4,12],hatV:.03,
    mel:'bell',melV:.07,melody:parse('0:77:2 2:79:2 4:81:4 8:84:2 10:81:2 12:79:4 16:77:2 18:76:2 20:74:4 24:72:6 32:74:2 34:76:2 36:77:4 40:81:2 42:79:2 44:77:4 48:76:4 52:79:4 56:77:8')},
  // ---- temas nuevos (versión 8)
  tension:{bpm:104,chords:[[50,53,57],[46,50,53],[43,46,50],[45,49,52]],pad:'pad',padV:.04,bassOn:[0,2,4,6,8,10,12,14],bassLen:2,bassIns:'gbass',bassV:.1,
    arp:'bell',arpSteps:[0,6,12],arpV:.03,arpOct:24,kick:[0,8],kickV:.35,hat:[0,2,4,6,8,10,12,14],hatV:.022,tom:[14],
    mel:'lead',melV:.045,melody:parse('0:74:6 8:73:6 16:74:4 20:77:4 24:76:8 32:74:6 40:73:6 48:70:4 52:69:4 56:73:8')},
  triste:{bpm:66,chords:[[50,53,57],[46,50,53],[53,57,60],[45,49,52]],pad:'softpad',padV:.055,bassOn:[0,8],bassLen:8,bassIns:'bass',bassV:.09,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.04,arpOct:12,
    mel:'flute',melV:.08,melody:parse('0:74:6 6:72:2 8:69:8 16:70:6 22:69:2 24:65:8 32:72:4 36:74:4 40:77:6 46:76:2 48:73:12')},
  cuarto:{bpm:82,chords:[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]],pad:'softpad',padV:.045,bassOn:[0,10],bassLen:6,bassIns:'bass',bassV:.1,
    arp:'pluck',arpSteps:[0,3,6,8,11,14],arpV:.05,arpOct:12,kick:[0,10],kickV:.25,hat:[4,12],hatV:.02,
    mel:'bell',melV:.06,melody:parse('4:72:4 12:76:4 20:74:4 28:71:4 36:69:4 44:72:4 52:67:8')},
  ciudad:{bpm:108,chords:[[55,59,62],[60,64,67],[62,66,69],[55,59,62]],pad:'softpad',padV:.035,bassOn:[0,4,8,12],bassLen:2,bassIns:'bass',bassV:.11,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:12,kick:[0,8],kickV:.35,hat:[2,6,10,14],hatV:.025,tom:[15],
    mel:'flute',melV:.08,melody:parse('0:79:2 2:81:2 4:83:4 8:81:2 10:79:2 12:76:4 16:76:2 18:79:2 20:84:4 24:83:4 28:81:4 32:78:2 34:79:2 36:81:4 40:83:2 42:81:2 44:79:4 48:79:8 56:74:8')},
  palacio:{bpm:92,chords:[[51,55,58],[46,50,53],[48,51,55],[44,48,51]],pad:'pad',padV:.045,bassOn:[0,8],bassLen:7,bassIns:'bass',bassV:.12,
    arp:'bell',arpSteps:[0,4,8,12],arpV:.05,arpOct:24,kick:[0],snare:[8],tom:[12,14],
    mel:'lead',melV:.07,melody:parse('0:70:4 4:75:4 8:74:2 10:72:2 12:70:4 16:70:6 22:72:2 24:67:8 32:68:4 36:72:4 40:75:4 44:77:4 48:79:8 56:75:8')},
  baile:{bpm:150,steps:12,chords:[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],pad:'softpad',padV:.03,bassOn:[0],bassLen:3,bassIns:'bass',bassV:.12,
    arp:'pluck',arpSteps:[],arp2:[4,8],arp2V:.035,
    mel:'flute',melV:.08,melody:parse('0:74:6 6:76:3 9:78:3 12:81:9 21:78:3 24:83:6 30:81:3 33:79:3 36:78:12')},
  misterio:{bpm:70,chords:[[48,52,56],[50,54,58],[47,51,55],[49,53,57]],pad:'pad',padV:.04,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.1,
    arp:'bell',arpSteps:[0,5,10],arpV:.04,arpOct:24,
    mel:'flute',melV:.05,melody:parse('8:76:4 24:80:4 40:78:4 56:74:6')},
  duelo:{bpm:136,chords:[[57,60,64],[55,59,62],[53,57,60],[52,56,59]],pad:'pad',padV:.03,bassOn:[0,2,4,6,8,10,12,14],bassLen:2,bassIns:'gbass',bassV:.11,bassOct:-24,
    arp:'pluck',arpSteps:[0,3,6,8,11,14],arpV:.055,arpOct:12,kick:[0,8,10],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.03,
    mel:'lead',melV:.07,melody:parse('0:69:2 2:72:2 4:76:4 8:74:2 10:72:2 12:71:4 16:72:4 20:71:2 22:69:2 24:67:8 32:65:2 34:69:2 36:72:4 40:71:2 42:69:2 44:68:4 48:64:8 56:68:8')},
  combate2:{bpm:146,chords:[[55,58,62],[51,55,58],[53,57,60],[50,54,57]],pad:'pad',padV:.03,bassOn:[0,2,3,6,8,10,11,14],bassLen:2,bassIns:'gbass',bassV:.12,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:24,kick:[0,6,8,14],snare:[4,12],hat:[2,6,10,14],hatV:.035,tom:[15],
    mel:'lead',melV:.07,melody:parse('0:67:2 2:70:2 4:74:4 8:72:4 12:70:4 16:67:2 18:70:2 20:75:4 24:74:8 32:65:2 34:69:2 36:72:4 40:70:4 44:69:4 48:66:6 54:69:2 56:67:8')},
  jefe2:{bpm:156,chords:[[52,55,59],[48,52,55],[45,48,52],[47,51,54]],pad:'pad',padV:.045,bassOn:[0,2,3,4,6,8,10,11,12,14],bassLen:1,bassIns:'gbass',bassV:.14,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.04,arpOct:24,kick:[0,4,8,10,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.04,tom:[14,15],
    mel:'lead',melV:.08,melody:parse('0:76:4 4:79:4 8:83:6 14:81:2 16:79:4 20:76:4 24:71:8 32:72:4 36:76:4 40:79:4 44:84:4 48:83:6 54:81:2 56:78:8')},
  catedral:{bpm:60,chords:[[62,66,69,74],[59,62,66,71],[55,59,62,67],[57,61,64,69]],pad:'softpad',padV:.06,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.08,bassOct:-24,
    arp:'bell',arpSteps:[0,4,8,12],arpV:.035,arpOct:12,
    mel:'flute',melV:.05,melody:parse('0:74:8 8:78:4 12:76:4 16:71:8 24:74:8 32:79:6 38:78:2 40:76:8 48:73:8 56:74:8')},
  torre:{bpm:66,chords:[[50,53,57,61],[46,50,53,57],[48,52,55,59],[45,49,52,56]],pad:'pad',padV:.045,bassOn:[0,8],bassLen:8,bassIns:'bass',bassV:.09,bassOct:-12,
    arp:'bell',arpSteps:[0,3,6,9,12,15],arpV:.04,arpOct:24,
    mel:'bell',melV:.04,melody:parse('0:81:2 6:80:2 12:77:4 24:76:2 30:77:2 36:73:6 48:74:2 54:77:2 60:81:4')},
  combate3:{bpm:150,chords:[[50,53,57],[46,50,53],[48,52,55],[45,49,52]],pad:'pad',padV:.035,bassOn:[0,2,3,4,6,8,10,11,12,14],bassLen:1,bassIns:'gbass',bassV:.13,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,3,6,8,10,11,14],arpV:.05,arpOct:12,kick:[0,4,8,11,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.035,tom:[15],
    mel:'lead',melV:.07,melody:parse('0:74:2 2:77:2 4:81:4 8:79:2 10:77:2 12:76:4 16:74:2 18:76:2 20:77:4 24:73:8 32:74:2 34:77:2 36:82:4 40:81:4 44:79:4 48:77:2 50:76:2 52:73:4 56:74:8')},
  jefe3:{bpm:160,chords:[[50,53,57],[53,57,60],[46,50,53],[49,52,56]],pad:'pad',padV:.05,bassOn:[0,1,2,4,6,8,9,10,12,14],bassLen:1,bassIns:'gbass',bassV:.15,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:24,kick:[0,3,4,8,11,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.045,tom:[13,14,15],
    mel:'lead',melV:.08,melody:parse('0:74:4 4:81:4 8:80:2 10:81:2 12:84:4 16:82:6 22:81:2 24:77:8 32:74:4 36:77:4 40:81:2 42:82:2 44:86:4 48:85:6 54:81:2 56:80:8')},
  natalie:{bpm:96,chords:[[57,60,64],[53,57,60],[50,53,57],[52,56,59]],pad:'softpad',padV:.045,bassOn:[0,6,8,14],bassLen:2,bassIns:'bass',bassV:.09,bassOct:-12,
    arp:'pluck',arpSteps:[0,3,6,8,11,14],arpV:.045,arpOct:12,kick:[0,10],snare:[8],hat:[4,12],hatV:.02,
    mel:'bell',melV:.05,melody:parse('0:76:3 4:72:3 8:69:6 16:77:3 20:76:3 24:72:6 32:74:3 36:77:3 40:81:4 44:80:4 48:76:8')},
  alba:{bpm:84,chords:[[60,64,67,72],[55,59,62,67],[57,60,64,69],[53,57,60,65]],pad:'softpad',padV:.06,bassOn:[0,8],bassLen:8,bassIns:'bass',bassV:.1,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:24,kick:[0,8],snare:[12],hat:[4,12],hatV:.02,
    mel:'flute',melV:.07,melody:parse('0:72:4 4:76:4 8:79:8 16:81:4 20:79:4 24:76:8 32:77:4 36:79:4 40:84:8 48:83:4 52:81:4 56:79:8')},
  epico:{bpm:124,chords:[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],pad:'pad',padV:.045,bassOn:[0,4,6,8,12,14],bassLen:2,bassIns:'gbass',bassV:.12,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:12,kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],hatV:.03,tom:[14,15],
    mel:'lead',melV:.08,melody:parse('0:72:4 4:76:4 8:79:6 14:77:2 16:76:4 20:74:4 24:71:8 32:72:4 36:76:4 40:81:6 46:79:2 48:77:4 52:79:4 56:84:8')},
  // ---- Acto 4 · El Torneo de la Luna de Hielo
  torneo:{bpm:116,chords:[[62,66,69],[67,71,74],[64,67,71],[69,73,76]],pad:'pad',padV:.04,bassOn:[0,4,8,10,12],bassLen:2,bassIns:'bass',bassV:.12,bassOct:-12,
    arp:'pluck',arpSteps:[0,4,8,12],arpV:.04,arpOct:12,kick:[0,8],snare:[4,12],hat:[2,6,10,14],hatV:.025,tom:[14,15],
    mel:'lead',melV:.07,melody:parse('0:74:2 2:74:2 4:78:4 8:81:6 14:79:2 16:78:4 20:76:4 24:74:8 32:76:2 34:76:2 36:79:4 40:83:6 46:81:2 48:79:4 52:78:4 56:81:8')},
  feria:{bpm:132,steps:12,chords:[[65,69,72],[60,64,67],[62,65,69],[58,62,65]],pad:'softpad',padV:.03,bassOn:[0,6],bassLen:3,bassIns:'bass',bassV:.11,
    arp:'bell',arpSteps:[0,3,6,9],arpV:.04,arpOct:12,kick:[0],snare:[6],hat:[3,9],hatV:.02,
    mel:'flute',melV:.06,melody:parse('0:77:3 3:76:3 6:77:3 9:81:3 12:79:6 18:77:6 24:74:3 27:76:3 30:77:3 33:79:3 36:81:12')},
  melanie:{bpm:100,chords:[[57,60,64],[60,64,67],[55,59,62],[62,65,69]],pad:'softpad',padV:.05,bassOn:[0,8,12],bassLen:4,bassIns:'bass',bassV:.1,bassOct:-12,
    arp:'pluck',arpSteps:[0,2,6,8,10,14],arpV:.04,arpOct:12,kick:[0,8],snare:[12],hat:[4,12],hatV:.02,
    mel:'flute',melV:.065,melody:parse('0:76:4 4:79:2 6:76:2 8:72:6 16:76:4 20:79:2 22:81:2 24:79:8 32:77:4 36:76:2 38:74:2 40:72:6 48:71:2 50:72:2 52:74:4 56:76:8')},
  sigilo:{bpm:92,chords:[[52,55,59],[53,57,60],[52,55,59],[51,55,58]],pad:'pad',padV:.03,bassOn:[0,3,6,8,11,14],bassLen:1,bassIns:'bass',bassV:.11,bassOct:-12,
    arp:'pluck',arpSteps:[0,3,6,10,13],arpV:.045,arpOct:12,kick:[0,8],hat:[2,6,10,14],hatV:.02,tom:[15],
    mel:'bell',melV:.04,melody:parse('0:76:1 3:75:1 6:76:1 10:79:2 16:76:1 19:75:1 22:76:1 26:72:2 32:71:1 35:72:1 38:74:1 42:76:2 48:75:1 51:74:1 54:72:1 58:71:4')},
  combate4:{bpm:148,chords:[[57,60,64],[53,57,60],[55,59,62],[52,56,59]],pad:'pad',padV:.035,bassOn:[0,2,3,4,6,8,10,11,12,14],bassLen:1,bassIns:'gbass',bassV:.13,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:12,kick:[0,4,8,10,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.035,tom:[14,15],
    mel:'lead',melV:.075,melody:parse('0:76:2 2:79:2 4:81:4 8:84:2 10:83:2 12:81:4 16:79:2 18:77:2 20:76:4 24:80:8 32:81:2 34:83:2 36:84:4 40:88:4 44:86:4 48:84:2 50:83:2 52:81:4 56:80:8')},
  jefe4:{bpm:164,chords:[[52,55,59],[48,52,55],[50,53,57],[47,50,54]],pad:'pad',padV:.05,bassOn:[0,1,2,4,6,7,8,10,12,14],bassLen:1,bassIns:'gbass',bassV:.15,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:24,kick:[0,3,4,8,11,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.045,tom:[12,13,14,15],
    mel:'lead',melV:.08,melody:parse('0:76:4 4:79:2 6:76:2 8:83:4 12:82:4 16:79:6 22:76:2 24:75:8 32:76:4 36:81:2 38:79:2 40:84:4 44:83:4 48:79:6 54:78:2 56:76:8')},
  // ---- Acto 5 · Los secretos del reino
  capital:{bpm:104,chords:[[62,66,69],[59,62,66],[67,71,74],[69,73,76]],pad:'pad',padV:.045,bassOn:[0,6,8,12],bassLen:2,bassIns:'bass',bassV:.11,bassOct:-12,
    arp:'bell',arpSteps:[0,4,6,8,12],arpV:.04,arpOct:12,kick:[0,8],snare:[4,12],hat:[2,6,10,14],hatV:.022,tom:[15],
    mel:'flute',melV:.07,melody:parse('0:74:4 4:78:2 6:81:2 8:83:6 14:81:2 16:78:4 20:76:4 24:74:8 32:79:4 36:83:2 38:86:2 40:85:6 46:83:2 48:81:4 52:78:4 56:81:8')},
  juicio:{bpm:88,chords:[[50,53,57],[46,50,53],[48,52,55],[45,49,52]],pad:'pad',padV:.05,bassOn:[0,8],bassLen:6,bassIns:'gbass',bassV:.11,bassOct:-24,
    arp:'pluck',arpSteps:[0,3,8,11],arpV:.04,arpOct:12,kick:[0,10],snare:[8],hat:[4,12],hatV:.02,tom:[14,15],
    mel:'bell',melV:.05,melody:parse('0:74:4 4:72:2 6:74:2 8:77:6 16:76:4 20:74:4 24:73:8 32:74:4 36:77:2 38:79:2 40:81:6 48:79:4 52:77:4 56:76:8')},
  combate5:{bpm:152,chords:[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],pad:'pad',padV:.035,bassOn:[0,2,3,4,6,8,10,11,12,14],bassLen:1,bassIns:'gbass',bassV:.13,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:12,kick:[0,4,8,10,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.035,tom:[14,15],
    mel:'lead',melV:.075,melody:parse('0:78:2 2:81:2 4:83:4 8:86:2 10:85:2 12:83:4 16:81:2 18:78:2 20:76:4 24:78:8 32:79:2 34:81:2 36:83:4 40:88:4 44:86:4 48:85:2 50:83:2 52:81:4 56:85:8')},
  jefe5:{bpm:168,chords:[[50,53,57],[46,50,53],[43,46,50],[45,49,52]],pad:'pad',padV:.05,bassOn:[0,1,2,4,6,7,8,10,12,14],bassLen:1,bassIns:'gbass',bassV:.15,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:24,kick:[0,3,4,8,11,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.045,tom:[12,13,14,15],
    mel:'lead',melV:.08,melody:parse('0:74:4 4:77:2 6:74:2 8:81:4 12:80:4 16:77:6 22:74:2 24:73:8 32:74:4 36:79:2 38:77:2 40:82:4 44:81:4 48:77:6 54:76:2 56:74:8')},
  apolo:{bpm:132,chords:[[60,64,67,72],[65,69,72],[67,71,74],[64,67,71,76]],pad:'pad',padV:.055,bassOn:[0,4,6,8,12,14],bassLen:2,bassIns:'gbass',bassV:.12,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:24,kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],hatV:.03,tom:[13,14,15],
    mel:'lead',melV:.085,melody:parse('0:72:4 4:76:4 8:79:4 12:84:4 16:83:6 22:81:2 24:79:8 32:77:4 36:81:4 40:84:4 44:88:4 48:86:6 54:84:2 56:88:8')},
  // Acto 6 · la isla
  playa:{bpm:108,chords:[[60,64,67],[57,60,64],[65,69,72],[67,71,74]],pad:'softpad',padV:.035,bassOn:[0,3,6,8,11,14],bassLen:2,bassIns:'bass',bassV:.11,bassOct:-12,
    arp:'pluck',arpSteps:[0,3,6,8,10,12,14],arpV:.05,arpOct:12,kick:[0,8],snare:[4,12],hat:[2,6,10,14],hatV:.022,
    mel:'flute',melV:.075,melody:parse('0:76:3 3:79:3 6:81:2 8:79:4 12:76:4 16:74:3 19:76:3 22:72:2 24:74:8 32:76:3 35:79:3 38:84:2 40:83:4 44:81:4 48:79:6 54:76:2 56:77:8')},
  isla:{bpm:76,chords:[[57,60,64,69],[62,65,69],[60,64,67,72],[64,68,71]],pad:'softpad',padV:.06,bassOn:[0,8],bassLen:8,bassIns:'bass',bassV:.08,bassOct:-12,
    arp:'bell',arpSteps:[0,4,6,10,12],arpV:.045,arpOct:24,
    mel:'flute',melV:.065,melody:parse('0:81:6 8:79:2 10:76:6 16:74:8 24:76:8 32:77:6 40:76:4 44:74:4 48:72:6 54:71:2 56:69:8')},
  combate6:{bpm:150,chords:[[57,60,64],[53,57,60],[55,59,62],[52,56,59]],pad:'pad',padV:.035,bassOn:[0,2,3,6,8,10,11,14],bassLen:1,bassIns:'gbass',bassV:.13,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:12,kick:[0,6,8,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.033,tom:[14,15],
    mel:'lead',melV:.075,melody:parse('0:76:2 2:79:2 4:81:4 8:84:2 10:83:2 12:81:4 16:79:2 18:76:2 20:74:4 24:76:8 32:77:2 34:79:2 36:81:4 40:86:4 44:84:4 48:83:2 50:81:2 52:79:4 56:80:8')},
  jefe6:{bpm:160,chords:[[52,55,59],[48,52,55],[50,53,57],[47,50,54]],pad:'pad',padV:.05,bassOn:[0,1,2,4,6,7,8,10,12,14],bassLen:1,bassIns:'gbass',bassV:.15,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:24,kick:[0,3,4,8,11,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.045,tom:[12,13,14,15],
    mel:'lead',melV:.08,melody:parse('0:76:4 4:79:2 6:76:2 8:83:4 12:82:4 16:79:6 22:76:2 24:75:8 32:76:4 36:81:2 38:79:2 40:84:4 44:83:4 48:79:6 54:78:2 56:76:8')},
  hogar:{bpm:84,chords:[[60,64,67,72],[65,69,72],[57,60,64,69],[67,71,74]],pad:'softpad',padV:.05,bassOn:[0,8,12],bassLen:4,bassIns:'bass',bassV:.09,bassOct:-12,
    arp:'bell',arpSteps:[0,4,8,12],arpV:.055,arpOct:12,
    mel:'flute',melV:.08,melody:parse('0:79:4 4:76:4 8:77:4 12:79:4 16:84:8 24:81:8 32:79:4 36:77:4 40:76:4 44:74:4 48:72:12')},
  limbo:{bpm:70,chords:[[57,60,64,69],[53,57,60,65],[55,59,62,67],[52,55,59,64]],pad:'softpad',padV:.065,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.08,bassOct:-24,
    arp:'bell',arpSteps:[0,3,6,10],arpV:.045,arpOct:24,
    mel:'flute',melV:.07,melody:parse('0:76:6 8:79:4 12:76:4 16:74:8 24:72:8 32:71:6 40:72:4 44:74:4 48:76:12')},
  // Acto 7 · El examen final
  soledad:{bpm:64,chords:[[57,60,64],[53,57,60,64],[50,53,57,60],[52,56,59,64]],pad:'softpad',padV:.05,bassOn:[0],bassLen:16,bassIns:'bass',bassV:.08,bassOct:-24,
    arp:'bell',arpSteps:[0,6,12],arpV:.04,arpOct:24,
    mel:'flute',melV:.07,melody:parse('0:76:8 8:74:4 12:72:4 16:69:12 32:72:6 38:74:2 40:76:8 48:71:12 60:68:4')},
  combate7:{bpm:154,chords:[[50,53,57],[46,50,53],[48,52,55],[45,49,52]],pad:'pad',padV:.04,bassOn:[0,2,3,6,8,10,11,13,14],bassLen:1,bassIns:'gbass',bassV:.14,bassOct:-24,
    arp:'pluck',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:12,kick:[0,6,8,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.034,tom:[14,15],
    mel:'lead',melV:.075,melody:parse('0:74:2 2:77:2 4:81:4 8:80:2 10:81:2 12:77:4 16:74:2 18:72:2 20:70:4 24:69:8 32:74:2 34:77:2 36:82:4 40:81:4 44:79:4 48:77:2 50:76:2 52:74:4 56:73:8')},
  jefe7:{bpm:164,chords:[[50,53,57],[51,55,58],[46,50,53],[49,52,56]],pad:'pad',padV:.055,bassOn:[0,1,2,4,6,7,8,10,12,13,14],bassLen:1,bassIns:'gbass',bassV:.16,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.045,arpOct:24,kick:[0,3,4,8,11,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],hatV:.045,tom:[12,13,14,15],
    mel:'lead',melV:.085,melody:parse('0:74:4 4:77:2 6:74:2 8:82:4 12:81:4 16:77:6 22:74:2 24:73:8 32:74:4 36:79:2 38:77:2 40:86:4 44:85:4 48:82:6 54:81:2 56:74:8')},
  total:{bpm:132,chords:[[50,57,62,65],[46,53,58,62],[48,55,60,64],[52,56,59,64]],pad:'pad',padV:.06,bassOn:[0,4,8,12],bassLen:2,bassIns:'gbass',bassV:.14,bassOct:-24,
    arp:'bell',arpSteps:[0,2,4,6,8,10,12,14],arpV:.05,arpOct:24,kick:[0,8],snare:[4,12],hat:[2,6,10,14],hatV:.03,
    mel:'lead',melV:.09,melody:parse('0:74:4 4:77:4 8:81:8 16:82:4 20:81:4 24:77:8 32:79:4 36:81:4 40:84:8 48:86:12 60:85:4')},
  valentine:{bpm:116,chords:[[57,61,64,69],[54,57,61,66],[50,54,57,62],[52,56,59,64]],pad:'softpad',padV:.05,bassOn:[0,6,8,14],bassLen:2,bassIns:'bass',bassV:.1,bassOct:-24,
    arp:'bell',arpSteps:[0,3,6,8,11,14],arpV:.045,arpOct:24,kick:[0,8],snare:[12],hat:[4,12],hatV:.025,
    mel:'flute',melV:.08,melody:parse('0:76:2 2:78:2 4:81:4 8:80:2 10:78:2 12:76:4 16:73:4 20:74:2 22:76:2 24:78:8 32:81:2 34:83:2 36:85:4 40:83:2 42:81:2 44:80:4 48:78:6 54:76:2 56:73:8')},
  orden:{bpm:72,chords:[[45,48,52],[46,49,53],[45,48,52],[44,47,51]],pad:'pad',padV:.07,bassOn:[0,8],bassLen:8,bassIns:'gbass',bassV:.12,bassOct:-24,
    arp:'bell',arpSteps:[0,5,10],arpV:.04,arpOct:24,kick:[0],tom:[12,14],
    mel:'flute',melV:.06,melody:parse('0:69:8 8:70:8 16:69:4 20:68:4 24:64:8 32:69:8 40:72:6 46:71:2 48:70:12')},
};

function play(name){
  A.want=name;
  if(!A.ctx||A.ctx.state!=='running'){return}
  if(A.curName===name)return;
  const c=A.ctx,now=c.currentTime;
  if(A.cur){const old=A.cur;old.g.gain.cancelScheduledValues(now);old.g.gain.setValueAtTime(old.g.gain.value,now);old.g.gain.linearRampToValueAtTime(0,now+.9);old.stop=true;setTimeout(()=>{try{old.g.disconnect()}catch(e){}},1500)}
  A.curName=name;
  if(!name||!T[name]){A.cur=null;return}
  const g=c.createGain();g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(1,now+1.2);g.connect(A.mus);
  A.cur={g,th:T[name],step:0,next:now+.1};
  if(!A.timer)A.timer=setInterval(tick,30);
}
function tick(){
  const cur=A.cur;if(!cur||!A.ctx||A.ctx.state!=='running')return;const c=A.ctx,th=cur.th,sd=60/th.bpm/4,st=th.steps||16;
  if(cur.next<c.currentTime-.05)cur.next=c.currentTime+.05;
  while(cur.next<c.currentTime+.15){
    const s=cur.step,t=cur.next,o=cur.g,inBar=s%st,bar=Math.floor(s/st)%th.chords.length,ch=th.chords[bar];
    if(inBar===0)for(const m of ch)INS[th.pad](o,m,t,sd*st*1.02,th.padV);
    if(th.bassOn.includes(inBar))INS[th.bassIns](o,ch[0]+(th.bassOct??-12),t,sd*th.bassLen*.95,th.bassV);
    if(th.arpSteps.includes(inBar)){const i=th.arpSteps.indexOf(inBar);INS[th.arp](o,ch[i%ch.length]+(th.arpOct||0),t,sd*2,th.arpV)}
    if(th.kick&&th.kick.includes(inBar))INS.kick(o,t,th.kickV||.5);
    if(th.arp2&&th.arp2.includes(inBar))for(const m of ch)INS.pluck(o,m+12,t,sd*2,th.arp2V||.04);
    if(th.snare&&th.snare.includes(inBar))INS.snare(o,t);
    if(th.hat&&th.hat.includes(inBar))INS.hat(o,t,th.hatV);
    if(th.tom&&th.tom.includes(inBar))INS.tom(o,t,.22);
    if(th.melody){const ml=Math.max(st*4,th.chords.length*st),ms=s%ml;for(const [st,n,d] of th.melody)if(st===ms)INS[th.mel](o,n,t,sd*d,th.melV)}
    cur.step++;cur.next+=sd;
  }
}

// ---------- efectos ----------
function sfx(type){
  const c=init();if(!c||c.state!=='running')return;const t=c.currentTime+.005,o=A.fx;
  switch(type){
    case 'blip':tone(o,{f:880+Math.random()*80,t,dur:.05,type:'square',vol:.03,a:.002,rel:.04,cut:3000});break;
    case 'tap':tone(o,{f:620,t,dur:.04,type:'triangle',vol:.05,a:.002,rel:.03});break;
    case 'ok':tone(o,{f:660,t,dur:.09,type:'triangle',vol:.12});tone(o,{f:990,t:t+.07,dur:.14,type:'triangle',vol:.12});break;
    case 'bad':tone(o,{f:180,slide:110,t,dur:.25,type:'square',vol:.08,cut:1200});break;
    case 'hit':noise(o,{t,dur:.12,vol:.3,type:'bandpass',freq:1400,q:1.2});tone(o,{f:200,slide:70,t,dur:.15,type:'square',vol:.12,cut:900});break;
    case 'slash':noise(o,{t,dur:.18,vol:.22,type:'highpass',freq:3000});tone(o,{f:1400,slide:500,t,dur:.12,type:'sawtooth',vol:.05,cut:4000});break;
    case 'zap':noise(o,{t,dur:.35,vol:.25,type:'bandpass',freq:3500,q:2});tone(o,{f:1200,slide:90,t,dur:.3,type:'sawtooth',vol:.1,cut:5000});tone(o,{f:1800,slide:200,t:t+.05,dur:.2,type:'square',vol:.05,cut:4000});break;
    case 'heal':[0,4,7,12].forEach((n,i)=>INS.bell(o,76+n,t+i*.07,.3,.1));break;
    case 'frost':[0,3,7,10,14].forEach((n,i)=>tone(o,{f:mtof(84+n),t:t+i*.04,dur:.3,type:'sine',vol:.07}));noise(o,{t,dur:.4,vol:.1,freq:9000});break;
    case 'big':tone(o,{f:110,slide:30,t,dur:.7,type:'sawtooth',vol:.25,cut:600});noise(o,{t,dur:.6,vol:.35,type:'lowpass',freq:500});INS.kick(o,t,.7);break;
    case 'eclipse':tone(o,{f:55,slide:30,t,dur:1.2,type:'sawtooth',vol:.25,cut:500});noise(o,{t,dur:.9,vol:.3,type:'bandpass',freq:900,q:3});[0,1,6].forEach((n,i)=>tone(o,{f:mtof(40+n),t:t+i*.03,dur:1,type:'square',vol:.06,cut:800}));break;
    case 'lvl':[0,4,7,12,16,19,24].forEach((n,i)=>tone(o,{f:mtof(72+n),t:t+i*.07,dur:.25,type:'square',vol:.06,cut:3500}));INS.bell(o,96,t+.5,1,.1);break;
    case 'win':[0,4,7,12].forEach((n,i)=>tone(o,{f:mtof(67+n),t:t+i*.1,dur:i==3?.6:.15,type:'square',vol:.07,cut:3000}));break;
    case 'step':tone(o,{f:120,t,dur:.03,type:'triangle',vol:.03});break;
    case 'seal':[0,7,12,19].forEach((n,i)=>INS.bell(o,79+n,t+i*.06,.4,.09));break;
    case 'whoosh':noise(o,{t,dur:.4,vol:.12,type:'bandpass',freq:700,q:.6,a:.15});break;
    default:tone(o,{f:440,t,dur:.1,vol:.05});
  }
}
function setMuted(m){A.muted=m;try{localStorage.setItem('lde-mute',m?'1':'0')}catch(e){}if(A.master){const c=A.ctx;A.master.gain.cancelScheduledValues(c.currentTime);A.master.gain.setTargetAtTime(m?0:1,c.currentTime,.05)}}
window.AUDIO={music:play,sfx,setMuted,isMuted:()=>A.muted,unlock,current:()=>A.want,themes:()=>Object.keys(T)};
})();
