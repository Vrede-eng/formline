const PREFIX='formline:'+self.registration.scope+':';
const CACHE=PREFIX+'v10';
const FILES=['./','index.html','style.css?v=10','training.js?v=10','movement.js?v=10','app.js?v=10','inter.woff2','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
const scoped=FILES.map(file=>new URL(file,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(scoped)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope)) return;
 if(event.request.mode==='navigate') event.respondWith(fetch(event.request).catch(()=>caches.match(scoped[1],{cacheName:CACHE})));
 else if(scoped.includes(event.request.url)) event.respondWith(caches.match(event.request,{cacheName:CACHE}).then(hit=>hit||fetch(event.request)));
});
