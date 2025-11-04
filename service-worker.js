const CACHE='pd-pretty-v1';
const ASSETS=['./','./index.html','./styles.css','./app.js','./state-taxes.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k)})());self.clients.claim();});
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET' && new URL(e.request.url).origin===self.location.origin){
    e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(cc=>cc.put(e.request,copy));return r}).catch(()=>caches.match('./index.html'))));
  }
});