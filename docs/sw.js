'use strict';
const CACHE='ai-news-curated-v05';
const base=self.registration.scope;
const url=path=>new URL(path,base).href;
const shell=['./','./index.html','./style.css?v=5','./app.js?v=5','./manifest.webmanifest','./icon-192.svg','./icon-512.svg','./feed.json','./archive/index.json'];
const assets=new Set(shell.map(url));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(shell.map(path=>new Request(url(path),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('ai-news-curated-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
async function networkFirst(request,key,kind){
 const cache=await caches.open(CACHE);
 try{
  const response=await fetch(request);
  if(!response.ok)throw new Error('HTTP '+response.status);
  if(kind){const data=await response.clone().json();if(data.schemaVersion!==1||!Array.isArray(kind==='index'?data.months:data.articles))throw new Error('Invalid feed data')}
  await cache.put(key,response.clone());
  return response;
 }catch(error){
  const cached=await cache.match(key);
  if(!cached)return new Response('Offline',{status:503});
  if(!kind)return cached;
  const headers=new Headers(cached.headers);headers.set('X-ANC-Offline','1');
  return new Response(await cached.blob(),{status:200,headers});
 }
}
self.addEventListener('fetch',event=>{
 const request=event.request,u=new URL(request.url);
 if(request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(base))return;
 if(request.mode==='navigate'&&(u.pathname===new URL(base).pathname||u.pathname===new URL('index.html',base).pathname)){
  event.respondWith(networkFirst(request,url('./'),false));return;
 }
 if(u.href===url('./feed.json')){event.respondWith(networkFirst(request,u.href,'articles'));return}
 if(u.href===url('./archive/index.json')){event.respondWith(networkFirst(request,u.href,'index'));return}
 if(/^archive\/\d{4}-(0[1-9]|1[0-2])\.json$/.test(u.href.slice(base.length))){event.respondWith(networkFirst(request,u.href,'articles'));return}
 if(assets.has(u.href)){event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(request);return cached||fetch(request)})())}
});
