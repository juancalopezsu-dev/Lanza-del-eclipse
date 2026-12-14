// Lanza del Eclipse · funciona sin conexión una vez instalado
const CACHE='lde-prologo-v9';
const FILES=["./", "index.html", "game.js", "audio.js", "manifest.json", "assets/alice_full.jpg", "assets/alice_uni_full.jpg", "assets/archivo.jpg", "assets/aula.jpg", "assets/azotea.jpg", "assets/barrio.jpg", "assets/biblioteca.jpg", "assets/bosque.jpg", "assets/brin_full.jpg", "assets/caius_full.jpg", "assets/cam_eclipse_full.jpg", "assets/cam_full.jpg", "assets/cam_uni_full.jpg", "assets/campobre_full.jpg", "assets/capilla.jpg", "assets/casa.jpg", "assets/catedral.jpg", "assets/cazador_full.jpg", "assets/corredor.jpg", "assets/corwin_full.jpg", "assets/cripta.jpg", "assets/crisis.jpg", "assets/despacho.jpg", "assets/dormitorio.jpg", "assets/encapuchado1_full.jpg", "assets/encapuchado2_full.jpg", "assets/enfermeria.jpg", "assets/examinador_full.jpg", "assets/felix_full.jpg", "assets/gradas_full.jpg", "assets/grey_full.jpg", "assets/guardia_full.jpg", "assets/iria_full.jpg", "assets/kiss_alice.jpg", "assets/kiss_mary.jpg", "assets/kiss_stcasi.jpg", "assets/kiss_vanessa.jpg", "assets/yvel_full.jpg", "assets/mama_full.jpg", "assets/mary_full.jpg", "assets/mary_uni_full.jpg", "assets/melanie_full.jpg", "assets/melanie_uni_full.jpg", "assets/natalie_uni_full.jpg", "assets/noble2_full.jpg", "assets/noble_full.jpg", "assets/patio.jpg", "assets/porton.jpg", "assets/pozo.jpg", "assets/reina_full.jpg", "assets/ruinas.jpg", "assets/salon.jpg", "assets/seraphine_full.jpg", "assets/stephanie_full.jpg", "assets/stephanie_uni_full.jpg", "assets/torre.jpg", "assets/vale_full.jpg", "assets/vanessa_full.jpg", "assets/vanessa_uni_full.jpg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))))});
// la app pide activar la versión nueva solo cuando está en el título (nunca en plena partida)
self.addEventListener('message',e=>{if(e.data==='activar')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const put=(req,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res};
  if(u.origin!==location.origin){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>put(e.request,res)).catch(()=>r)));return}
  // páginas y código: primero la red (así siempre llega la versión nueva) y, sin conexión, lo guardado
  const code=e.request.mode==='navigate'||/\.(html|js|json)$/.test(u.pathname)||u.pathname.endsWith('/');
  if(code){e.respondWith(fetch(e.request,{cache:'no-store'}).then(res=>put(e.request,res)).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));return}
  // imágenes y demás: lo guardado primero
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>put(e.request,res))));
});
