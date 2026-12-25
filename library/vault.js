/* The lock of the site. Files of the public repository that only members may read are stored encrypted (AES-256-GCM, made by lock.mjs);
   the key is one Firestore record that the rules show only to the owner and to approved members. A file that is not locked passes through unchanged.
   On the device the key is kept in a form that scripts can use but not read out, and it goes when the person signs out or is refused. */
(function(){
'use strict';
const ROOT=window.Vault?.ROOT||new URL('../',document.currentScript.src).href,HEAD=16,BLOCK=262144,STEP=BLOCK+28,LEASE=14*864e5;
let rec=null,base=null,who=null,coming=null;
/* ---- the key on this device ---- */
const store=(mode,f)=>new Promise((ok,no)=>{const o=indexedDB.open('mjp-vault',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>no(o.error);
 o.onsuccess=()=>{const t=o.result.transaction('k',mode),q=f(t.objectStore('k'));t.oncomplete=()=>{o.result.close();ok(q.result)};t.onerror=t.onabort=()=>{o.result.close();no(t.error)}}});
const kept=async()=>{const r=await store('readonly',s=>s.get('key')).catch(()=>null);return r&&r.key&&(r.role==='owner'||Date.now()-r.at<LEASE)?r:null};
const forget=()=>{rec=null;return store('readwrite',s=>s.delete('key')).catch(()=>{})};
const un64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
async function take(){
 let s;try{s=await base.collection('vault').doc('key').get()}catch(e){if(e.code==='permission-denied')await forget();throw e}
 if(!s.exists||!s.data().k)return null;
 const raw=un64(s.data().k),id=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)).slice(0,4));
 rec={id,key:await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']),at:Date.now(),...who};raw.fill(0);
 await store('readwrite',t=>t.put(rec,'key')).catch(()=>{});return rec}
/* auth-gate.js calls this once the person has been let in; "confirmed" is the owner's sign-in check still under way */
async function open(db,uid,role,confirmed){
 base=db;who={uid,role};const had=await kept();
 if(had&&had.uid===uid){rec=had;Promise.resolve(confirmed).then(take).catch(()=>{});return}
 if(had)await forget();
 coming=Promise.resolve(confirmed).then(take).catch(e=>console.warn('The key could not be fetched:',e.message))}   // the page opens meanwhile; locked files wait for the key
/* ---- opening a file ---- */
const pathOf=u=>decodeURIComponent(new URL(u,document.baseURI).href.slice(ROOT.length).split(/[?#]/)[0]);
const locked=b=>b.length>=HEAD&&b[0]===77&&b[1]===74&&b[2]===86&&b[3]===49;                        // MJV1
const head=b=>{const size=new DataView(b.buffer,b.byteOffset).getUint32(12);return{id:hex(b.subarray(4,8)),zip:b[8]===1,size,n:Math.max(1,Math.ceil(size/BLOCK))}};
async function keyFor(id){
 if(!rec){await coming;rec=rec||await kept()}if(rec?.id!==id&&base)await take().catch(()=>{});
 if(rec?.id!==id)throw Object.assign(new Error('This file is for members.'),{code:'locked'});return rec.key}
const block=async(key,b,path,i,n)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:new TextEncoder().encode(path+'|'+i+'|'+n)},key,b.subarray(12)));
async function unlock(b,path){
 if(!locked(b))return b;const h=head(b),key=await keyFor(h.id),out=new Uint8Array(h.size);
 for(let i=0;i<h.n;i+=8)await Promise.all([...Array(Math.min(8,h.n-i)).keys()].map(async j=>{const k=i+j,s=HEAD+k*STEP;out.set(await block(key,b.subarray(s,s+STEP),path,k,h.n),k*BLOCK)}));
 return h.zip?new Uint8Array(await new Response(new Blob([out]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):out}
const bytes=async(r,path)=>unlock(new Uint8Array(await r.arrayBuffer()),path);
const got=async u=>{const full=new URL(u,document.baseURI).href,r=await(window.caches?caches.match(full).catch(()=>null):null)||await fetch(full);if(!r.ok)throw new Error(r.status+' '+u);return r};
const blobs=new Map,KIND={svg:'image/svg+xml',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
const url=u=>{const p=pathOf(u);if(!blobs.has(p)){const w=got(u).then(r=>bytes(r,p)).then(b=>URL.createObjectURL(new Blob([b],{type:KIND[p.split('.').pop()]||''})));blobs.set(p,w);w.catch(()=>blobs.delete(p))}return blobs.get(p)};
/* Pictures inside lessons: a blank of the right size stands in until the picture is near the screen. */
const FIG=/src=\\"(content\/fig\/[\w.-]+)\\"(?: width=\\"([\d.]+)\\" height=\\"([\d.]+)\\")?/g;
const json=async(r,path)=>JSON.parse(new TextDecoder().decode(await bytes(r,path)).replace(FIG,(m,f,w,h)=>`src=\\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w||300}' height='${h||150}'/%3E\\" data-vsrc=\\"${f}\\"${w?` width=\\"${w}\\" height=\\"${h}\\"`:''}`));
const show=i=>{const u=i.dataset.vsrc;if(i.dataset.vgo)return;i.dataset.vgo=1;url(u).then(x=>{i.src=x},()=>{delete i.dataset.vgo;i.classList.add('vfail')})};
if(document.documentElement&&window.IntersectionObserver){
 const near=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){near.unobserve(e.target);show(e.target)}}),{rootMargin:'900px'});
 const look=n=>{if(n.nodeType!==1)return;if(n.matches('img[data-vsrc]'))near.observe(n);n.querySelectorAll('img[data-vsrc]').forEach(i=>near.observe(i))};
 new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(look))).observe(document,{childList:true,subtree:true});
 addEventListener('beforeprint',()=>document.querySelectorAll('img[data-vsrc]').forEach(show))}
/* ---- the older study tools: a small page stands at the old address and puts the real one in its place ---- */
const write=html=>{document.open();document.write(html);document.close()};
async function page(file,title){
 const key=await kept();
 if(key){rec=key;try{const p=pathOf(file);return write(new TextDecoder().decode(await bytes(await got(file),p)))}catch(e){if(e.code!=='locked')return write(`<!DOCTYPE html><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><p style="font:18px/1.7 system-ui;padding:2rem">পাতাটি আনা গেল না। ইন্টারনেট সংযোগ দেখে <a href="">আবার খুলুন</a>।</p>`);await forget()}}
 const s=u=>`<script src="${u}"><\/script>`,F='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
 write(`<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title></title>${['app','auth','firestore'].map(x=>s(F+x+'-compat.js')).join('')}${s(ROOT+'firebase-config.js')}<script>window.AG_PAGE={id:'index',title:''};window.AG_ON_GRANT=function(){Vault.entered()}<\/script>${['study-catalog.js','shared-progress.js','cloud-records.js','progress-store.js','auth-gate.js'].map(x=>s(ROOT+x)).join('')}</head><body></body></html>`);document.title=title}
const entered=async()=>{await coming;if(rec)location.reload();else document.body.innerHTML='<p style="font:18px/1.7 system-ui;padding:2rem">পাতাটি খোলার চাবি পাওয়া গেল না। সংযোগ দেখে আবার চেষ্টা করুন।</p>'};
/* a big PDF is read piece by piece, only the pages that are looked at */
async function pdf(lib,u){
 const full=new URL(u,document.baseURI).href,p=pathOf(u),range=async(a,z)=>{const r=await fetch(full,{headers:{Range:`bytes=${a}-${z}`}});if(!r.ok)throw new Error(r.status+' '+u);return{part:r.status===206,b:new Uint8Array(await r.arrayBuffer())}};
 const first=await range(0,HEAD+STEP-1);if(!locked(first.b))return{url:full};if(!first.part)return{data:await unlock(first.b,p)};
 const h=head(first.b),key=await keyFor(h.id),have=new Map,piece=i=>{if(!have.has(i)){const w=(i?range(HEAD+i*STEP,HEAD+(i+1)*STEP-1).then(r=>r.b):Promise.resolve(first.b.subarray(HEAD))).then(b=>block(key,b,p,i,h.n));have.set(i,w);w.catch(()=>have.delete(i))}return have.get(i)};
 const t=new lib.PDFDataRangeTransport(h.size,null);
 t.requestDataRange=async(a,z)=>{const i=Math.floor(a/BLOCK),j=Math.floor((z-1)/BLOCK),l=await Promise.all([...Array(j-i+1).keys()].map(k=>piece(i+k))),out=new Uint8Array(z-a);
  l.forEach((b,k)=>{const s=(i+k)*BLOCK,f=Math.max(a,s),e=Math.min(z,s+b.length);out.set(b.subarray(f-s,e-s),f-a)});t.onDataRange(a,out)};
 return{range:t,rangeChunkSize:BLOCK,disableAutoFetch:true,disableStream:true}}
/* links to a locked document */
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||!a.href.startsWith(ROOT)||!/\.(pdf|docx)$/.test(a.pathname))return;
 e.preventDefault();const down=a.hasAttribute('download'),tab=down?null:window.open('','_blank'),name=decodeURIComponent(a.pathname.split('/').pop());
 url(a.href.split('#')[0]).then(b=>{if(tab)tab.location=b+a.hash;else{const d=document.createElement('a');d.href=b;d.download=name;d.click()}},()=>{tab?.close();alert('ফাইলটি আনা গেল না।')})});
window.Vault={ROOT,open,forget,json,url,page,pdf,entered,get on(){return!!rec}};
})();
