// Preview origins must not hold old builds behind the production offline cache.
const previewHost = /^(deploy-preview-\\d+|[^.]+)--daimaou-audio-ihaa\\.netlify\\.app$/.test(self.location.hostname)
if(previewHost){
  self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
  self.addEventListener('activate',event=>event.waitUntil((async()=>{
    const prefix='daimaou:'+self.registration.scope+':'
    for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key)
    await self.clients.claim()
    await self.registration.unregister()
  })()))
}else{
const prefix='daimaou:'+self.registration.scope+':'
const cacheName=prefix+'rc3-__BUILD__'
const assets=[/* ASSETS */]
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
  // Wait for old clients to close. Never interrupt playback or replace a live chunk set.
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    const legacy=key==='daimaou-v061' && await (await caches.open(key)).match('./index.html',{ignoreVary:true})
    if(legacy || key.startsWith(prefix) && key!==cacheName)await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return
  const key=request.mode==='navigate'?'./index.html':request
  event.respondWith(caches.open(cacheName).then(async cache=>
    await cache.match(key,{ignoreVary:true}) || fetch(request)))
})

}
