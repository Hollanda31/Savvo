// rede primeiro; usa a copia so quando nao ha internet
const C="savvo-38",CDN=["https://cdn.jsdelivr.net","https://fonts.googleapis.com","https://fonts.gstatic.com"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["/","/icone.png","/manifest.json","/silk.js","/silk.css","/tema.css"])));self.skipWaiting()});
self.addEventListener("activate",e=>e.waitUntil(clients.claim()));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  const meu=u.origin===location.origin&&["/","/index.html","/icone.png","/manifest.json","/silk.js","/silk.css","/tema.css"].includes(u.pathname);
  if(e.request.method!=="GET"||!(meu||CDN.includes(u.origin)))return;
  const chave=e.request.mode==="navigate"?"/":e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(chave,k))}return r}).catch(()=>caches.match(chave)));
});
