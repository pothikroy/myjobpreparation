/* Keeps the library's own files in the browser, so it opens at once and on a weak connection.
   Only the dashboard, the book library and the files they name are handled; every older app, sign-in and saved progress go straight to the network.
   Raise SHELL only when this file's rules change: pages refresh themselves in the background after each visit. */
const SHELL='jp-shell-1',PAGES=['learn.html','index.html'],ROOT=new URL('./',self.location).href;
const good=r=>r&&r.ok&&r.type!=='opaque';
const outside=u=>u.hostname==='fonts.gstatic.com'||u.hostname==='fonts.googleapis.com'||(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'));
const pageOf=u=>{if(!u.href.startsWith(ROOT))return'';const p=u.pathname.slice(new URL(ROOT).pathname.length);return p===''?'index.html':PAGES.includes(p)?p:''};
async function files(html){return[...html.matchAll(/<(?:script|link|img)\b[^>]*?(?:src|href)="([^"]+)"/g)].map(m=>m[1].replace(/&amp;/g,'&')).map(x=>new URL(x,ROOT)).filter(u=>u.pathname.length>1&&(outside(u)||(u.href.startsWith(ROOT)&&/\.(js|css|jpg|png|svg)$/.test(u.pathname)))).map(u=>u.href)}
async function keepPage(name,res){
 const c=await caches.open(SHELL),html=await res.clone().text();
 // the page is kept only after everything it names is here, so an old page never meets a missing file
 await Promise.all((await files(html)).map(async u=>{if(await c.match(u))return;const r=await fetch(u,{mode:'cors',credentials:'omit'});if(!good(r))throw new Error(u);await c.put(u,r)}));
 await c.put(ROOT+name,res)}
const refresh=async name=>{const r=await fetch(ROOT+name,{cache:'no-cache'});if(good(r)&&!r.redirected)await keepPage(name,r)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.allSettled(PAGES.map(refresh)))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jp-shell-')&&k!==SHELL)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const q=e.request;if(q.method!=='GET'||q.headers.has('range'))return;const u=new URL(q.url);
 if(q.mode==='navigate'){
  const name=pageOf(u);if(!name)return;
  const fresh=refresh(name).catch(()=>{});e.waitUntil(fresh);
  return e.respondWith(caches.open(SHELL).then(c=>c.match(ROOT+name)).then(r=>r||fetch(q)))}
 if(outside(u))return e.respondWith(kept(q));
 if(!u.href.startsWith(ROOT))return;
 const p=u.href.slice(ROOT.length).split('?')[0];
 if(/^content\/fig\/[^/]+\.svg$/.test(p)||(u.search&&/^content\/media\/cover-\d\.jpg$/.test(p))||/^assets\//.test(p))return e.respondWith(kept(q,true));
 if(u.searchParams.has('v')&&/\.(js|css)$/.test(p))return e.respondWith(kept(q,false,true))});
async function kept(q,anywhere,only){
 const hit=anywhere?await caches.match(q.url):await(await caches.open(SHELL)).match(q.url);if(hit)return hit;
 if(only)return fetch(q);                                    // files of the older apps are not collected here
 const cross=new URL(q.url).origin!==self.location.origin;
 const r=await fetch(cross?new Request(q.url,{mode:'cors',credentials:'omit'}):q);
 if(good(r)&&r.status===200){const c=await caches.open(SHELL);c.put(q.url,r.clone()).catch(()=>{})}
 return r}
