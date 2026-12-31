// Augmenter ce numéro à chaque nouvelle version publiée.
const C='ou-regarder-11',FILES=['./','app.js','gupy.js','style.css','manifest.webmanifest','icon.png','fonts/baloo-2-latin-800-normal.woff2','fonts/nunito-latin-600-normal.woff2','fonts/nunito-latin-800-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ou-regarder-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Affichage immédiat depuis l'appareil, mise à jour en arrière-plan pour la prochaine ouverture.
// TMDB, YouTube et la clé ne passent jamais par ce cache.
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const id=e.request.mode==='navigate'?'./':u.origin+u.pathname;
 const net=fetch(u.href,{cache:'no-cache'}).then(async r=>{if(r.ok&&!r.redirected)await (await caches.open(C)).put(id,r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith(caches.open(C).then(c=>c.match(id)).then(r=>r||net));
});
