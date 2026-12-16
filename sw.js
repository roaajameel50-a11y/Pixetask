const CACHE='pixetask-cache-v6';
const FILES=['./','./index.html','./style.css?v=6','./app.js?v=6','./manifest.webmanifest','./assets/pixetask-logo.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('pixetask-cache-')&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{const response=await fetch(event.request,{cache:'no-cache'});if(response&&response.ok)cache.put(event.request,response.clone());return response}
  catch(error){const cached=await cache.match(event.request);if(cached)return cached;return cache.match('./index.html')}
 })());
});
