const version='airgolf-__VERSION__'
const shell=/*SHELL*/
const assets=/*FILES*/
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell)))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) {
      if (key.startsWith('airgolf-') && key!==version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const req=event.request
  const base=self.registration.scope
  if (req.method!=='GET'||!req.url.startsWith(base)) return
  const name=req.url.slice(base.length).split('?')[0]||'index.html'
  if (!assets.includes(name)) return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    const hit=await cache.match(name)
    if (hit) return hit
    const response=await fetch(req)
    if (response.ok && response.status===200) {
      try {await cache.put(name,response.clone())} catch { /* device cache full */ }
    }
    return response
  })())
})
