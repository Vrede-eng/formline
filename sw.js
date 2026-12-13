const CACHE='formline-v1';
const FILES=['./','index.html','style.css','training.js','app.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
const scoped=FILES.map(file=>new URL(file,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(scoped)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('formline-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope)) return;
 if(event.request.mode==='navigate') event.respondWith(fetch(event.request).catch(()=>caches.match(scoped[1])));
 else if(scoped.includes(event.request.url)) event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
