const CACHE='bee-bio-data-v1-7-4-smart-fallback';
const CORE=['./','./index.html','./styles.css','./app.js','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png'];
const SPECIES=['honeybee','native-bee','stingless-bee','butterfly','hoverfly','forage-plant'].flatMap(n=>[`./assets/species/${n}-photo.webp`,`./assets/species/${n}-illustration.webp`]);
const FOOD=['natural-floral-food','pollen','nectar','sugar-syrup','pollen-substitute','forage-plants'].map(n=>`./assets/bee-food/${n}.webp`);
const ASSETS=[...CORE,...SPECIES,...FOOD];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await Promise.all(ASSETS.map(async url=>{try{const r=await fetch(url,{cache:'reload'});if(r.ok)await cache.put(url,r)}catch(e){}}));await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('bee-bio-data-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;event.respondWith((async()=>{const cached=await caches.match(event.request);if(cached)return cached;try{const response=await fetch(event.request);if(response.ok){const cache=await caches.open(CACHE);cache.put(event.request,response.clone())}return response}catch{if(event.request.mode==='navigate')return caches.match('./index.html');return new Response('Offline',{status:503,statusText:'Offline'})}})())});
