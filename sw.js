/* Celá appka se uloží do telefonu a běží i bez internetu. Nová verze se načte při dalším spuštění. */
const V='meditace-69cc9b87c4',FILES=['./','index.html','data.js','quotes.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','hanken-grotesk-latin-wght-normal.woff2','hanken-grotesk-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('meditace-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('./'))||fetch(e.request)))});
