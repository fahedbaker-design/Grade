const V='sketch-4.31.0';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
/* PDF reader (pdf.js): cached too so PDFs open offline; a missing file never blocks the app */
/* Studio Core (shared UI): cached too, so Sketch opens offline; a missing file never blocks the app */
const SC=['../Studio-core/1/studio.css?v=1.20.2','../Studio-core/1/icons.js?v=1.20.2','../Studio-core/1/studio.js?v=1.20.2'];
const PDF=['./pdf.min.mjs','./pdf.worker.min.mjs','./jbig2.wasm','./openjpeg.wasm','./qcms_bg.wasm'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);await c.addAll(CORE);await Promise.all(SC.concat(PDF).map(u=>c.add(u).catch(()=>{})));await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&/^(sketch-|draw-|grade-|plates-pwa-)/.test(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    /* always ask the server (revalidate), never the browser's HTTP cache, so a new version shows on the first launch */
    e.respondWith(fetch(new Request(r,{cache:'no-cache'})).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
  }else if(/(^|\.)(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})));
  }
});
