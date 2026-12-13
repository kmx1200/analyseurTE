// Service worker : coque de l'application + bibliothèques (Leaflet, pdf.js) en cache pour un lancement hors ligne.
// Les calculs (IGN, Overpass, OSRM) et les tuiles de carte passent toujours par le réseau.
const VERSION='analyseur-te-v2';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const LIBS=[
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VERSION).then(async c=>{
    await c.addAll(SHELL);
    await Promise.all(LIBS.map(u=>c.add(u).catch(()=>{})));
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  const mine=u.origin===location.origin, lib=u.hostname==='cdnjs.cloudflare.com';
  if(!mine&&!lib)return;                       // API et tuiles : réseau direct
  if(mine){                                    // fichiers de l'appli : réseau d'abord, cache en secours
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(VERSION).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
  }else{                                       // bibliothèques : cache d'abord
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(VERSION).then(x=>x.put(r,c));return res})));
  }
});
