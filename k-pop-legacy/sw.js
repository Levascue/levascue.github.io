// Dřív se hrálo přímo na webu a prohlížeč si hru uložil. Tenhle soubor ji uklidí, aby se ukázala stránka ke stažení. Uložené hry nechá být.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('kpl-'))await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})()));
