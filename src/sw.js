const CORE='__CORE__',AUD='__AUD__',PRE=__PRE__;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('core-')&&k!==CORE)||(k.startsWith('audio-')&&k!==AUD)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function ranged(req,res){const r=req.headers.get('range');if(!r)return res;const buf=await res.arrayBuffer(),L=buf.byteLength,m=/bytes=(\d*)-(\d*)/.exec(r)||[];let s=m[1]?+m[1]:0,e=m[2]?Math.min(+m[2],L-1):L-1;if(!m[1]&&m[2]){s=Math.max(0,L-+m[2]);e=L-1}
 return new Response(buf.slice(s,e+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+s+'-'+e+'/'+L,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}})}
async function audio(req){const c=await caches.open(AUD),key=req.url.split('?')[0];let res=await c.match(key);
 if(!res){const net=await fetch(key);if(!net.ok)return net;await c.put(key,net.clone());res=net}
 return ranged(req,res.clone())}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.includes('/audio/')){e.respondWith(audio(q).catch(()=>new Response('',{status:504})));return}
 if(q.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname)){e.respondWith(fetch(q).then(r=>{if(r.ok){const cl=r.clone();caches.open(CORE).then(c=>c.put('index.html',cl))}return r}).catch(()=>caches.open(CORE).then(c=>c.match('index.html'))));return}
 e.respondWith(caches.match(q).then(r=>r||fetch(q).then(n=>{if(n.ok){const cl=n.clone();caches.open(CORE).then(c=>c.put(q,cl))}return n})))});
