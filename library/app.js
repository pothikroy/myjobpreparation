/* The book library: routing, shelves, hubs, saved records, search. Reading is in reader.js, questions and tests in quiz.js. */
(function(){
'use strict';
const C=window.LibraryCore,$=s=>document.querySelector(s),main=$('#view');
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]),num=n=>bn(Math.round(n).toLocaleString('en-US'));
const P={book:'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4z M13 7a3 3 0 0 1 3-3h5v14h-4a4 4 0 0 0-4 3',home:'m3 10 9-7 9 7 M5 9v12h14V9 M9 21v-7h6v7',quiz:'M9 4h11v16H4V9z M9 4v5H4 M8 13l2.5 2.5L16 11',repeat:'M20 7a8 8 0 0 0-14-2L3 8 M3 3v5h5 M4 17a8 8 0 0 0 14 2l3-3 M16 16h5v5',list:'M9 6h11 M9 12h11 M9 18h11 M4 6h.01 M4 12h.01 M4 18h.01',link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1 M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',play:'M7 4l13 8-13 8z',pause:'M8 5v14 M16 5v14',stop:'M6 6h12v12H6z',star:'m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1z',note:'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5',check:'m5 12 4 4 10-10',close:'M6 6l12 12 M18 6 6 18',back:'M20 12H4 M10 6l-6 6 6 6',next:'M4 12h16 M14 6l6 6-6 6',type:'M4 19 9 5l5 14 M6 14h6 M15 19l3-8 3 8 M16 16h4',user:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 3',out:'M14 3h7v7 M21 3l-9 9 M10 3H4v17h17v-6',pen:'M4 20l4-1L20 7l-3-3L5 16z',film:'M3 5h18v14H3z M10 9l5 3-5 3z',down:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',sound:'M4 9v6h4l5 4V5L8 9z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12',flag:'M5 21V4h13l-3 4 3 4H5'};
const ic=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]||P.book}"/></svg>`;
const EXAMS={BCS:'বিসিএস',BB:'বাংলাদেশ ব্যাংক এডি',BANK:'ব্যাংক এসও',NSI:'এনএসআই',PETRO:'পেট্রোবাংলা',BCIC:'বিসিআইসি',SR:'সাব-রেজিস্ট্রার',IBA:'আইবিএ এমবিএ'};
const DEEP={1:'#094944',2:'#102D7D',3:'#472189',4:'#763605',5:'#750B25',6:'#2A3139'}; // the covers' dark shades (books/covers/README.md)
const TONE={1:172,2:222,3:265,4:27,5:345,6:213},SHORT={1:'বাংলা',2:'English',3:'গণিত ও মানসিক দক্ষতা',4:'সাধারণ জ্ঞান, বিজ্ঞান ও আইসিটি',5:'পরীক্ষাভিত্তিক'};
const LEGEND={1:'৪৪বি = ৪৪তম বিসিএস · বাব্যাং = বাংলাদেশ ব্যাংক · ব্যাংক = অন্য ব্যাংক · সাবরে = সাব-রেজিস্ট্রার · পিএসসি = অন্য পিএসসি পরীক্ষা · শিক্ষক = শিক্ষক নিবন্ধন · বিশ্ববি = বিশ্ববিদ্যালয় ভর্তি · ★ = তিন বা তার বেশি পরীক্ষায় এসেছে · — = আগে আসেনি, তবে আসার মতো',2:'BCS 44 = 44th BCS · BB = Bangladesh Bank · Bank = other bank · Petro = Petrobangla and gas companies · SR = Sub-Registrar · Govt = PSC and ministry tests · Teach = teacher registration · Univ = university admission · Bank 3 = three bank papers · ★ = asked in 3+ exams · – = standard item, not found in a tagged paper'};
LEGEND[3]=LEGEND[4]='বিসিএস ৪৪ = ৪৪তম বিসিএস · বাব্যাং = বাংলাদেশ ব্যাংক · ব্যাংক = অন্য ব্যাংক · পেট্রো = পেট্রোবাংলা ও গ্যাস কোম্পানি · সাবরে = সাব-রেজিস্ট্রার · সরকারি = পিএসসি ও মন্ত্রণালয়ের পরীক্ষা · শিক্ষক = শিক্ষক নিবন্ধন ও প্রাথমিক · বিশ্ববি = বিশ্ববিদ্যালয় ভর্তি · ব্যাংক ২ = দুটি ব্যাংকের প্রশ্নে · ★ = তিন বা তার বেশি পরীক্ষায় এসেছে · — = আগে আসেনি, তবে আসার মতো';

/* ---------- saved records (keys belong to module "books-hub") ---------- */
const INIT={rows:{},cards:{},read:{},notes:{},marks:{},tests:[],run:null,prefs:{}},mem={};
const own=k=>(window.Visitor?.on?Visitor.KEY:'jp_lib_')+k;    // a visitor's answers stay out of every account
const S={
 get(k){const s=localStorage.getItem(own(k));if(!mem[k]||mem[k].s!==s){let v;try{v=s?JSON.parse(s):null}catch(_){v=null}mem[k]={s,v:v??structuredClone(INIT[k])}}return mem[k].v},
 put(k,v){const s=JSON.stringify(v);try{localStorage.setItem(own(k),s)}catch(e){toast('এই ডিভাইসে জায়গা শেষ; অগ্রগতি সংরক্ষণ করা গেল না।');throw e}mem[k]={s,v}},
 edit(k,f){const v=structuredClone(S.get(k));const r=f(v);S.put(k,r===undefined?v:r)},
 pref(k,v){if(v===undefined)return S.get('prefs')[k];S.edit('prefs',p=>{p[k]=v})}};
let legacy={},alias={},ov={s:0};
const rows=()=>{const own=S.get('rows');if(ov.s!==mem.rows.s||!ov.v){ov={s:mem.rows.s,v:C.overlay(C.follow(own,IX?.moved),alias,legacy)}}return ov.v.rows};
const legacyNote=id=>{rows();return ov.v.notes[id]||''};
async function loadLegacy(){
 const mods=(window.STUDY_CATALOG||[]).filter(m=>m.feeds);const got={};
 for(const m of mods)try{const r=C.legacyRows(m.id,await StudyStore.records(m.id),StudyProgress.configs);if(Object.keys(r).length)got[m.id]=r}catch(e){console.warn('Older record not readable:',m.id,e.message)}
 if(Object.keys(got).length){alias=await data('content/bank/alias.json');legacy=got;ov={s:0}}}
const answer=(id,ok)=>{const m=rows()[id];S.edit('rows',r=>{r[id]=C.next(r[id],m,ok)})};
const markQ=id=>{const on=rows()[id]?.[C.MARK]===1;S.edit('rows',r=>{const x=r[id]??=C.blank();x[C.MARK]=on?-1:1});return!on};
const isMark=id=>rows()[id]?.[C.MARK]===1;

/* ---------- content, kept in the browser cache so a weak connection does not stop reading ---------- */
let MOREQ={},REV='',IX=null,CH={},order=[],QI=null,media={covers:{},clips:[]},RES={links:[],terms:{}},SYL=[];const got=new Map();
const BASE=new URL('.',document.baseURI).href;let CACHE='jp-books-0';
function data(url,opt={}){
 if(!opt.fresh&&got.has(url))return got.get(url);
 const p=(async()=>{const full=BASE+url;let store=null;try{store=await caches.open(CACHE)}catch(_){}
  if(!opt.fresh&&store){const hit=await store.match(full);if(hit)return Vault.json(hit,url)}
  try{const r=await fetch(full+(opt.fresh||!REV?'':'?v='+REV),{cache:opt.fresh?'no-cache':'default'});if(!r.ok)throw new Error(r.status+' '+url);const copy=r.clone();const j=await Vault.json(r,url);if(store)store.put(full,copy).catch(()=>{});return j}
  catch(e){const old=await caches.match?.(full).catch(()=>null);if(old)return Vault.json(old,url);throw e}})();
 got.set(url,p);busy++;p.catch(()=>got.delete(url)).finally(()=>{busy--});return p}
/* The five small files that describe the shelf come from the kept copy when there is one; a newer set is fetched quietly for the next opening. */
const META=['content/index.json','content/bank/index.json','content/media/index.json','library/resources.json','library/syllabus.json'],KEEP='jp-lib-meta';
const net=async u=>{const r=await fetch(BASE+u,{cache:'no-cache'});if(!r.ok)throw new Error(r.status+' '+u);return r.text()};
async function newer(old){
 const t=await Promise.all(META.map(net));if(old&&t.every((x,i)=>x===old[i]))return;
 const c=await caches.open(KEEP);await c.put(BASE+'meta',new Response(JSON.stringify(t)));
 if(old&&t[0]!==old[0])toast('বইয়ের নতুন সংস্করণ এসেছে; পরের বার খুললেই দেখা যাবে।')}
async function meta(){
 let old=null;try{old=await(await(await caches.open(KEEP)).match(BASE+'meta'))?.json()}catch(_){}
 if(old?.length===META.length){setTimeout(()=>newer(old).catch(()=>{}),4000);return old.map(x=>JSON.parse(x))}
 const none=[null,'{}','{"covers":{},"clips":[]}','{"links":[],"terms":{}}','[]'];
 const t=await Promise.all(META.map((u,i)=>net(u).catch(e=>{if(none[i]===null)throw e;return none[i]})));
 try{(await caches.open(KEEP)).put(BASE+'meta',new Response(JSON.stringify(t))).catch(()=>{})}catch(_){}
 return t.map(x=>JSON.parse(x))}
/* Chapters are small (about 20 KB each), so they are fetched before they are asked for: first the likely ones, then the rest one by one. */
const thrifty=()=>{const n=navigator.connection;return!!n&&(n.saveData||/2g/.test(n.effectiveType||''))};
async function ahead(){
 const last=S.get('prefs').last?.c,i=order.indexOf(CH[last]),first=[last,order[i+1]?.id].filter(x=>CH[x]);
 for(const id of first)await chapter(id).catch(()=>{});
 if(thrifty())return;
 for(const c of [...order.slice(Math.max(0,i)),...order.slice(0,Math.max(0,i))]){while(document.hidden||busy)await new Promise(r=>setTimeout(r,1500));if(!await kept(`content/v${c.id}.json`)){await store(`content/v${c.id}.json`).catch(()=>{});await new Promise(r=>setTimeout(r,250))}}}
const kept=async u=>{try{return!!await(await caches.open(CACHE)).match(BASE+u)}catch(_){return true}};
const store=async u=>{const r=await fetch(BASE+u+'?v='+REV);if(r.ok)await(await caches.open(CACHE)).put(BASE+u,r)};
let busy=0;
/* a finger or mouse on a chapter link is reason enough to start fetching it */
const near=e=>{const m=e.target.closest?.('a[href^="#/"]')?.getAttribute('href').match(/^#\/([1-6]\/[\w-]+)/);if(m&&CH[m[1]])chapter(m[1]).catch(()=>{})};
document.addEventListener('pointerdown',near,{passive:true});document.addEventListener('pointerover',near,{passive:true});
const opening=t=>`<div class="opening" role="status"><span class="obook" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><p>${esc(t)}</p></div>`;
const may=id=>window.Visitor?.on?Visitor.may(id):true,chapter=id=>may(id)?data(`content/v${id}.json`):Promise.reject(new Error('members only'));
const bank=id=>IX.bank[id]&&may(id)?data(`content/bank/${id}.json`).catch(()=>[]):Promise.resolve([]);
const cards=async id=>{const c=CH[id];if(!may(id))return[];const[a,b]=await Promise.all([c.nc?data(`content/v${id}.cards.json`).catch(()=>[]):[],IX.bank[id]?.c?data(`content/bank/${id}.cards.json`).catch(()=>[]):[]]);return[...a,...b]};
async function qindex(){if(QI)return QI;const j={...await data('content/qindex.json'),...MOREQ};QI={q:new Map,c:new Map,by:{}};for(const id in j){const[a,b,k]=j[id].map(s=>s?s.split(' '):[]);QI.by[id]={book:a,bank:b,cards:k};for(const x of a)QI.q.set(x,id);for(const x of b)QI.q.set(x,id);for(const x of k)QI.c.set(x,id)}return QI}
async function questions(ids){const qi=await qindex(),want=new Set(ids),chs=new Set(ids.map(i=>qi.q.get(i)).filter(Boolean)),out=new Map;await Promise.all([...chs].map(async c=>{const need=ids.some(i=>i[0]==='L'&&qi.q.get(i)===c);for(const q of[...(await chapter(c)).q,...(need?await bank(c):[])])if(want.has(q.id))out.set(q.id,{...q,ch:c})}));return ids.map(i=>out.get(i)).filter(Boolean)}

/* ---------- small interface parts ---------- */
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),4200)}
function tex(root){figs(root);if(!window.katex)return fitSoon();for(const e of root.querySelectorAll('.m:not([data-tex]),.M:not([data-tex])')){const x=e.textContent;e.dataset.tex=x;try{katex.render(x,e,{throwOnError:false,strict:false,displayMode:e.classList.contains('M')})}catch(_){e.textContent=x}}fitSoon()}
// A long inline formula cannot wrap: on a narrow screen it scrolls by itself, so the page never does.
/* A picture too wide for a phone keeps a readable size and moves sideways in its own box; the box can be reached from the keyboard while there is something to move. */
function figs(root){for(const i of root.querySelectorAll('.fig img')){const w=+i.getAttribute('width');if(w>247){i.style.setProperty('--fw',Math.round(w*1.45)+'px');i.closest('.fig').classList.add('big')}}swipes(root)}
function swipes(root=document){for(const f of root.querySelectorAll('.fig.big')){const on=f.scrollWidth>f.clientWidth+4;let h=f.nextElementSibling;h=h?.classList.contains('swipe')?h:null;
 if(on){f.tabIndex=0;f.setAttribute('role','region');f.setAttribute('aria-label','চওড়া চিত্র, ডানে-বাঁয়ে সরিয়ে দেখুন');if(!h){h=document.createElement('p');h.className='swipe';h.setAttribute('aria-hidden','true');h.textContent='⟷ ডানে-বাঁয়ে সরিয়ে পুরো চিত্র দেখুন';f.after(h)}}
 else{for(const a of['tabindex','role','aria-label'])f.removeAttribute(a);h?.remove()}}}
let fitT=0;function fitSoon(){cancelAnimationFrame(fitT);fitT=requestAnimationFrame(()=>{const w=document.documentElement.clientWidth,H=innerHeight,near=[...document.querySelectorAll('#reader .sec')].filter(x=>{const r=x.getBoundingClientRect();return r.bottom>-H&&r.top<2*H}),a=(document.querySelector('#reader')?near:[document]).flatMap(x=>[...x.querySelectorAll('.m')]);a.forEach(e=>e.classList.remove('wide'));const b=a.filter(e=>[...e.querySelectorAll('.base')].some(x=>{const r=x.getBoundingClientRect();return r.width&&r.width>(e.closest('p,li,div,td,th,button,label')?.clientWidth||w)+1}));b.forEach(e=>e.classList.add('wide'));swipes()})}
document.fonts?.addEventListener('loadingdone',fitSoon);addEventListener('resize',fitSoon);document.addEventListener('toggle',fitSoon,true);
const bar=(v,t,l)=>`<span class="bar" role="img" aria-label="${esc(l||'')} ${bn(Math.round(t?v/t*100:0))}%"><i style="width:${t?Math.min(100,v/t*100):0}%"></i></span>`;
const secKey=(c,s)=>c+'#'+s;
const isRead=(c,s)=>!!S.get('read')[secKey(c,s)];
const real=c=>c.sec.filter(s=>s.n||c.id[0]>4);
const readOf=c=>{const s=real(c);return[s.filter(x=>isRead(c.id,x.id)).length,s.length]};
const sum=(cs,f)=>cs.reduce((a,c)=>{const[x,y]=f(c);return[a[0]+x,a[1]+y]},[0,0]);
const vol=v=>IX.vols.find(x=>x.v==v),chapters=v=>vol(v).parts.flatMap(p=>p.ch);
const exam=()=>S.pref('exam')||'';
const weight=(s,e)=>e&&s.x?(s.x[e]||0):0;
const stars=n=>n?`<span class="hot h${n}" title="এই পরীক্ষায় গুরুত্ব ${bn(n)}/৩">${'★'.repeat(n)}</span>`:'';
const dueIds=()=>{const r=rows(),k=S.get('cards');return{q:Object.keys(r).filter(i=>C.isDue(r[i])),c:Object.keys(k).filter(i=>C.isDue(k[i]))}};
const wrongIds=()=>{const r=rows();return Object.keys(r).filter(i=>C.isWrong(r[i]))};
const volname=v=>+v>5?'সঙ্গী বই':'খণ্ড '+bn(v);   // the 52nd BCS book goes with the five volumes, it is not a sixth one
function bookCover(v,big){const b=vol(v),img=v>5?`content/media/cover-${v}.jpg`:media.covers?.[v],[r,t]=sum(chapters(v),readOf);
 return`<a class="tome ${big?'big':''}" style="--tone:${TONE[v]};--deep:${DEEP[v]}" href="#/${v}">${img?`<img ${v>5?`data-vsrc="${esc(img)}"`:`src="${esc(img)}"`} alt="" loading="lazy">`:`<span class="tome-no">${volname(v)}</span><span class="tome-t">${esc(b.t)}</span><span class="tome-e">${esc(b.en)}</span>`}<span class="tome-foot">${r?`পড়া ${num(r)}/${num(t)}`:num(t)+'টি পাঠ'}</span></a>`}
const crumbs=l=>`<nav class="crumbs" aria-label="অবস্থান"><a href="#/">পাঠাগার</a>${l.map(([t,h])=>`<span>›</span>${h?`<a href="${h}">${esc(t)}</a>`:`<b>${esc(t)}</b>`}`).join('')}</nav>`;
const examPick=()=>`<label class="pick">${ic('flag')}<span class="sr">পরীক্ষা বাছাই</span><select id="exam-pick"><option value="">সব পরীক্ষা</option>${Object.entries(EXAMS).map(([k,t])=>`<option value="${k}" ${exam()===k?'selected':''}>${t}</option>`).join('')}</select></label>`;

/* ---------- pages ---------- */
function home(){
 const d=dueIds(),w=wrongIds().length,last=S.get('prefs').last,run=S.get('run'),lc=last&&CH[last.c],q=rows(),done=Object.values(q).filter(r=>r[0]).length;
 const cont=lc?`<a class="cta" href="#/${last.c}${last.s?'/'+last.s:''}">${ic('play')}<span><small>যেখানে থেমেছিলেন</small>${esc(lc.t)}${last.t?' · '+esc(last.t):''}</span></a>`:`<a class="cta" href="#/1/01-dhoni-borno-banan">${ic('play')}<span><small>শুরু করুন</small>প্রথম অধ্যায় থেকে</span></a>`;
 return`<header class="lead"><div><h1>${['','','','','','পাঁচ','ছয়'][IX.vols.length]||''} বইয়ের পাঠাগার</h1><p>পড়ুন, শুনুন, প্রশ্ন করুন, ভুলগুলো আবার দেখুন।</p></div>${examPick()}</header>
 ${run?`<a class="notice" href="#/run">${ic('clock')}<span>একটি পরীক্ষা চলছে: <b>${esc(run.title)}</b></span><span class="go">ফিরে যান ${ic('next')}</span></a>`:''}
 <section class="shelfbox"><div class="tomes">${IX.vols.map(v=>bookCover(v.v)).join('')}</div></section>
 <div class="row3">${cont}
 <a class="tile" href="#/revise"><b>${num(d.q.length+d.c.length)}</b><span>আজকের রিভিশন</span></a>
 <a class="tile" href="#/mistakes"><b>${num(w)}</b><span>ভুলের খাতা</span></a>
 <a class="tile" href="#/syllabus"><b>${num(done)}</b><span>প্রশ্নের চর্চা হয়েছে</span></a></div>
 ${exam()?hot(exam()):''}
 <section class="block"><h2>পরীক্ষার মতো পরীক্ষা</h2><p class="sub">সময় ধরে, আসল নেগেটিভ নম্বরে।</p><div class="chips"><a href="#/tests">${ic('quiz')}সব মডেল টেস্ট</a><a href="#/tests/new">${ic('pen')}নিজের মতো টেস্ট</a><a href="index.html#study/exam-simulator">${ic('clock')}৪৪–৫০তম বিসিএস সিমুলেটর</a><a href="index.html#study/gre-big-book">${ic('book')}GRE Big Book</a><a href="#/links">${ic('link')}দরকারি লিংক ও ভিডিও</a>${media.clips.length?`<a href="#/clips">${ic('film')}চলমান সমাধান (${num(media.clips.length)})</a>`:''}</div></section>`}
function hot(e){
 const l=order.filter(c=>c.v<5).flatMap(c=>real(c).filter(s=>weight(s,e)===3).map(s=>({c,s}))),left=l.filter(x=>!isRead(x.c.id,x.s.id));
 return`<section class="block"><h2>${EXAMS[e]}: সবচেয়ে গুরুত্বপূর্ণ পাঠ</h2><p class="sub">${num(l.length-left.length)}/${num(l.length)} পড়া হয়েছে। নিচে পরের কয়েকটি।</p><ul class="lines">${left.slice(0,8).map(({c,s})=>`<li><a href="#/${c.id}/${s.id}"><b>${esc(s.t)}</b><small>${esc(SHORT[c.v])} · ${esc(c.t)}</small></a>${stars(3)}</li>`).join('')||'<li>সব পড়া শেষ।</li>'}</ul><a class="more" href="#/syllabus/${e}">পুরো তালিকা ${ic('next')}</a></section>`}
const TABS=[['','পড়ুন','book'],['practise','চর্চা','quiz'],['revise','রিভিশন','repeat'],['written','লিখিত','pen']];
function hub(v,tab=''){
 const b=vol(v),e=exam();
 const head=`${crumbs([[SHORT[v]]])}<header class="hubhead" style="--tone:${TONE[v]};--deep:${DEEP[v]}">${bookCover(v,1)}<div><h1>${esc(b.t)}</h1><p>${esc(b.en)}</p>${(([r,t])=>`<div class="prog">${bar(r,t,'পড়া')}<span>${num(r)}/${num(t)} পাঠ পড়া</span></div>`)(sum(chapters(v),readOf))}<div class="hubtools">${examPick()}<button class="btn ghost" data-act="save-vol" data-v="${v}">${ic('down')}অফলাইনের জন্য রাখুন</button></div></div></header>
 <nav class="tabs" aria-label="পড়ার ধরন">${TABS.map(([k,t,i])=>`<a href="#/${v}${k?'/'+k:''}" ${tab===k?'aria-current="page"':''}>${ic(i)}${t}</a>`).join('')}</nav>`;
 if(tab==='practise')return head+Quiz.setup(v);
 if(tab==='revise')return head+Quiz.reviseHub(v);
 if(tab==='written')return head+written(v);
 return head+b.parts.map(p=>`<section class="block"><h2>${esc(p.t||'অধ্যায়')}</h2><ol class="chs">${p.ch.map(c=>{const[r,t]=readOf(c),ex=e?real(c).filter(s=>weight(s,e)).length:0,top=e?Math.max(0,...real(c).map(s=>weight(s,e))):0;
  return`<li style="--deep:${DEEP[v]}" class="${e&&v<5&&!ex?'dim':''}"><a class="ch" href="#/${c.id}"><span class="no">${esc(c.n)}</span><span class="cht"><b>${esc(c.t)}</b><small>${num(real(c).length)} পাঠ · ${num(c.nq+(IX.bank[c.id]?.n||0))} প্রশ্ন${e&&ex?` · ${EXAMS[e]}-এর ${num(ex)} পাঠ`:''}</small>${bar(r,t,'পড়া')}</span>${stars(top)}</a>
  <details><summary>পাঠগুলো</summary><ul>${c.sec.map(s=>`<li class="${e&&s.x&&v<5&&!weight(s,e)?'dim':''}"><a href="#/${c.id}/${s.id}">${isRead(c.id,s.id)?ic('check'):''}<span>${s.n?esc(s.n)+' ':''}${esc(s.t)}</span></a>${stars(weight(s,e))}</li>`).join('')}</ul></details></li>`}).join('')}</ol></section>`).join('')}
function written(v){
 const out=vol(v).parts.map((p,i)=>p.ch.map(c=>{const all=(p.p==2||v>4)?null:c.sec.flatMap(s=>(s.w||[]).map(w=>[...[].concat(w),s.id]));if(all&&!all.length)return'';
  const items=all?all.map(([t,h,s])=>[t,`#/${c.id}/${s}/${h}`]):c.sec.filter(s=>v<5||/লিখিত|written|মক|ভাইভা/i.test(s.t+c.t)).map(s=>[s.t,`#/${c.id}/${s.id}`]);
  return items.length?`<section class="block"><h2><a href="#/${c.id}">${esc(c.t)}</a></h2><ul class="lines">${items.map(([t,h])=>`<li><a href="${h}"><b>${esc(t)}</b></a>${S.get('notes')['w:'+h.slice(2)]?`<small class="tag">খসড়া আছে</small>`:''}</li>`).join('')}</ul></section>`:''}).join('')).join('');
 return`<p class="sub">প্রতিটি লিখিত অংশে আগে নিজে লিখুন (খসড়া সংরক্ষিত থাকে), তারপর আদর্শ উত্তর মেলান।</p>${out||'<p class="empty">এই খণ্ডে আলাদা লিখিত অংশ নেই।</p>'}`}
/* where each syllabus line is taught, from tools/books/syllabus.cjs; members only. Without it the lists still work, only the pages and the exam tables are missing. */
let MAP=null;const linemap=()=>may('5/02-bb-ad')?data('content/syllabus.json').then(m=>MAP=m,()=>null):Promise.resolve(null);
const pageOf=(c,s)=>{const p=MAP?.pages[s?c+'/'+s:c];return p?bn(p[0])+(p[1]>p[0]?'–'+bn(p[1]):''):''},vtag=(c,s)=>{const p=pageOf(c,s);return`<small class="where">${volname(c[0])}${p?` · পৃ. ${p}`:''}</small>`};
/* the same links as small numbered buttons, under the line in the chapter itself */
function jumps(refs){
 const by=[];for(const[c,s]of refs){const k=c.length>1?c:'v'+c,o=by.find(x=>x.k===k)||(by.push({k,c,l:[]}),by.at(-1));if(s)o.l.push(s)}
 return`<div class="sx" aria-label="সরাসরি পাঠে যান">${by.map(({k,c,l})=>{if(k[0]==='v')return`<p><a class="xc" href="#/${c}">${volname(c)}: ${esc(SHORT[c])}</a></p>`;const ch=CH[c];
  return ch?`<p><a class="xc" href="#/${c}">খণ্ড ${bn(c[0])}: ${esc(ch.t)}</a>${l.map(s=>{const x=ch.sec.find(z=>z.id===s),p=pageOf(c,s);return x?`<a class="xs" href="#/${c}/${s}" title="${esc(x.t)}${p?` (পৃ. ${p})`:''}" aria-label="${esc(x.n+' '+x.t)}">${esc(x.n)}</a>`:''}).join('')}</p>`:''}).join('')}</div>`}
function syllabus(e='BCS'){
 const pick=`<div class="chips pickx">${Object.entries(MAP?.exams.S52?{...EXAMS,S52:SHORT[6]}:EXAMS).map(([k,t])=>`<a href="#/syllabus/${k}" ${k===e?'aria-current="page"':''}>${t}</a>`).join('')}</div>`;let body='';
 const line=(t,all,m)=>{const whole=all.filter(([c])=>c.length<2).map(([c])=>c),refs=all.filter(([c])=>CH[c]).flatMap(([c,s])=>s?[[c,s]]:real(CH[c]).map(x=>[c,x.id])),prog=[...refs,...whole.flatMap(v=>chapters(v).flatMap(c=>real(c).map(x=>[c.id,x.id])))],[r,n]=[prog.filter(([c,s])=>isRead(c,s)).length,prog.length];return`<li class="syl"><details><summary><span>${esc(t)}<small class="where">খণ্ড ${[...new Set(all.map(([c])=>c[0]))].sort().map(bn).join(', ')}</small></span>${m?`<em>${bn(m)}</em>`:''}${bar(r,n,'পড়া')}<small>${num(r)}/${num(n)}</small></summary><ul>${whole.map(v=>`<li><a href="#/${v}"><span>${volname(v)}: ${esc(vol(v).t)} (সব অধ্যায়)</span></a></li>`).join('')}${refs.map(([c,s])=>{const x=CH[c]?.sec.find(z=>z.id===s);return x?`<li><a href="#/${c}/${s}">${isRead(c,s)?ic('check'):''}<span>${x.n?esc(x.n)+' ':''}${esc(x.t)}</span>${vtag(c,s)}</a></li>`:''}).join('')}</ul></details></li>`};
 const tables=(MAP?.exams[e]||[]).filter(t=>e!=='BCS'||/লিখিত/.test(t.t)).map(t=>`<section class="block"><h2>${esc(t.t)}</h2><p class="sub">${e==='S52'?'এই বইয়ের':'৫ম খণ্ডের'} ছক, লাইন ধরে। লাইনে চাপলে প্রতিটি পাঠের লিংক আর বইয়ের পৃষ্ঠা দেখাবে। <a href="#/${t.s}">পুরো ছক</a></p><ul class="lines">${t.l.map(l=>line(l.t,l.r)).join('')}</ul></section>`).join('');
 if(e==='BCS'&&SYL.length)body=`<p class="sub">বিপিএসসির প্রিলিমিনারি সিলেবাস (২০০ নম্বর), লাইন ধরে। ডানের সংখ্যা নম্বর।</p>`+SYL.map(g=>`<section class="block"><h2>${esc(g.g)} <small>${bn(g.m)} নম্বর</small></h2><ul class="lines">${g.l.map(l=>line(l.t,l.r,l.m)).join('')}</ul></section>`).join('')+`<section class="block"><h2>লিখিত পরীক্ষা <small>৯০০ নম্বর</small></h2><p class="sub">আলাদা লিখিত অধ্যায়; বাকি লিখিত অংশ প্রতিটি অধ্যায়ের ভেতরেই আছে (বইয়ের “লিখিত” পাতা দেখুন)।</p><ul class="lines">${order.filter(c=>c.v<5&&c.part==2&&real(c).some(s=>weight(s,'BCS'))).map(c=>line(SHORT[c.v]+' · '+c.t,real(c).filter(s=>weight(s,'BCS')).map(s=>[c.id,s.id]))).join('')}</ul></section>`;
 else if(EXAMS[e])body=`<p class="sub">${EXAMS[e]} পরীক্ষার জন্য প্রতিটি অধ্যায়ের পাঠ, গুরুত্ব অনুযায়ী।</p>`+[3,2,1].map(w=>{const cs=order.filter(c=>c.v<5).map(c=>[c,real(c).filter(s=>weight(s,e)===w)]).filter(x=>x[1].length);return cs.length?`<section class="block"><h2>${['','মাঝে মাঝে আসে','নিয়মিত আসে','সবচেয়ে বেশি আসে'][w]} ${stars(w)}</h2><ul class="lines">${cs.map(([c,l])=>line(SHORT[c.v]+' · '+c.t,l.map(s=>[c.id,s.id]))).join('')}</ul></section>`:''}).join('');
 return`${crumbs([['সিলেবাস']])}<header class="lead"><h1>সিলেবাসে কোথায় আছি</h1></header>${pick}${e==='BCS'?body+tables:tables+body}`}
function saved(){
 const m=S.get('marks'),n=S.get('notes'),r=rows();const name=k=>{const z=k.replace(/^[wsq]:/,''),[c,s]=z.includes('#')?z.split('#'):[z.split('/').slice(0,2).join('/'),z.split('/')[2]];const x=CH[c];return x?[`#/${c}/${s||''}`,x.sec.find(z=>z.id===s)?.t||x.t,x.t]:null};
 const mk=Object.keys(m).map(name).filter(Boolean),q=Object.keys(r).filter(i=>r[i][C.MARK]===1),nt=Object.entries(n);
 return`${crumbs([['বুকমার্ক ও নোট']])}<header class="lead"><h1>বুকমার্ক ও নোট</h1></header><section class="block"><h2>পাঠ</h2><ul class="lines">${mk.map(([h,t,c])=>`<li><a href="${h}"><b>${esc(t)}</b><small>${esc(c)}</small></a></li>`).join('')||'<li class="empty">পাঠের শিরোনামের পাশের তারা চাপলে এখানে জমা হবে।</li>'}</ul></section>
 <section class="block"><h2>প্রশ্ন</h2>${q.length?`<button class="btn" data-act="start" data-set="marked">${num(q.length)}টি বুকমার্ক করা প্রশ্ন চর্চা করুন</button>`:'<p class="empty">এখনো কোনো প্রশ্ন বুকমার্ক করা হয়নি।</p>'}</section>
 <section class="block"><h2>নোট</h2><ul class="lines">${nt.map(([k,v])=>{const x=k[0]==='q'?['#/note-q/'+k.slice(2),'প্রশ্নের নোট','']:name(k);return x?`<li><a href="${x[0]}"><b>${esc(x[1])}</b><small class="pre">${esc(v.t.slice(0,240))}</small></a></li>`:''}).join('')||'<li class="empty">কোনো নোট নেই।</li>'}</ul></section>`}
const KIND={official:'সরকারি ও দাপ্তরিক',reference:'তথ্যকোষ ও অভিধান',tool:'গণিত ও অনুশীলনের টুল',video:'ভিডিও',news:'সংবাদ'};
const linkItem=l=>`<li><a href="${esc(l.u)}" target="_blank" rel="noopener noreferrer"><b>${esc(l.t)}</b><small>${esc(l.d)}</small></a>${ic(l.k==='video'?'film':'out')}</li>`;
function links(){return`${crumbs([['দরকারি লিংক']])}<header class="lead"><div><h1>দরকারি লিংক</h1><p>প্রতিটি লিংক ${RES.checked?bn(RES.checked)+' তারিখে ':''}খুলে দেখা হয়েছে। সব বাইরের সাইট নতুন ট্যাবে খোলে।</p></div></header>${Object.entries(KIND).map(([k,t])=>{const l=RES.links.filter(x=>x.k===k);return l.length?`<section class="block"><h2>${t}</h2><ul class="lines two">${l.map(linkItem).join('')}</ul></section>`:''}).join('')}`}
function clips(){return`${crumbs([['অ্যানিমেশন']])}<header class="lead"><h1>চলমান সমাধান</h1></header>${media.clips.length?IX.vols.map(v=>[v,media.clips.filter(c=>String(c.ch).split('/')[0]==v.v)]).filter(([,l])=>l.length).map(([v,l])=>`<details class="clipvol"${l.length===media.clips.length?' open':''}><summary><b>${esc(v.t)}</b> <small>${num(l.length)}টি</small></summary><div class="clips">${l.map(clip).join('')}</div></details>`).join(''):'<p class="empty">অ্যানিমেশনগুলো তৈরি হচ্ছে; তৈরি হলেই এখানে ও সংশ্লিষ্ট পাঠে দেখা যাবে।</p>'}`}
const clip=c=>`<figure class="clip" data-clip="${esc(c.k)}"><div class="screen">${ClipPlayer.face(c)}</div><figcaption><b>${esc(c.t)}</b><small>${esc(c.x||'')}${c.s?`${c.x?' · ':''}${bn(c.s)} সেকেন্ড`:''}</small>${ClipPlayer.outside(c)}<details data-cap="${esc(c.k)}"><summary>লেখায় পড়ুন</summary><p></p></details>${c.ch?`<a class="tolesson" href="#/${c.ch}/${c.sec||''}">পাঠে যান</a>`:''}</figcaption></figure>`;
const clipOf=k=>media.clips.find(c=>c.k===k);
document.addEventListener('toggle',e=>{const d=e.target;if(!d.open||!d.dataset?.cap||d.dataset.got)return;d.dataset.got=1;const p=d.querySelector('p'),c=clipOf(d.dataset.cap);p.textContent='আনা হচ্ছে…';
 data(`content/media/cap/${c.ch.replace('/','-')}.json`,{fresh:true}).then(j=>{p.textContent=j[c.k]||'লেখা নেই।'},()=>{p.textContent='আনা গেল না; সংযোগ দেখে আবার খুলুন।';delete d.dataset.got})},true);
function clipPage(k){const c=clipOf(String(k||'').toUpperCase());return`${crumbs([['অ্যানিমেশন','#/clips'],[c?c.t:'ভিডিও']])}<header class="lead"><h1>${c?esc(c.t):'ভিডিও'}</h1></header>${c?`<div class="one">${clip(c)}</div>`:'<p class="empty">এই ভিডিওটি এখনো সাইটে যোগ হয়নি। <a href="#/clips">সব ভিডিও দেখুন</a></p>'}`}

/* ---------- search ---------- */
let entries=null;
async function searchPage(q=''){
 main.innerHTML=`${crumbs([['খোঁজ']])}<form class="searchbox" id="search-form" role="search">${ic('search')}<input id="search-in" type="search" placeholder="সব বইয়ের ভেতরে খুঁজুন: ধারা ৩৯, compound interest, চর্যাপদ…" value="${esc(q)}" aria-label="খোঁজ" autocomplete="off"></form><div id="search-out" aria-live="polite"><p class="sub">সূচি লোড হচ্ছে…</p></div>`;
 const inp=$('#search-in'),out=$('#search-out');if(matchMedia('(hover:hover)').matches)inp.focus();
 if(!entries){const l=await Promise.all(IX.vols.map(v=>data(`content/search/v${v.v}.json`)));entries=l.flat().map(([c,s,title,text])=>({c,s,title,text}))}
 const go=()=>{const v=inp.value.trim();history.replaceState(null,'','#/search/'+encodeURIComponent(v));if(!v){out.innerHTML='<p class="sub">যা জানতে চান লিখুন; বাংলা বা ইংরেজি অঙ্ক, দুটোই চলবে।</p>';return}
  const r=C.search(entries,v,60);out.innerHTML=`<p class="sub">${num(r.length)}${r.length===60?'+':''}টি জায়গায় পাওয়া গেছে</p><ul class="lines">${r.map(e=>`<li><a href="#/${e.c}/${e.s}" data-find="${esc(v)}"><b>${esc(e.title)}</b><small>${esc(SHORT[CH[e.c].v])} · ${esc(CH[e.c].t)}</small><span class="snip">${esc(C.snippet(e.text,v))}</span></a></li>`).join('')}</ul>`};
 let t;inp.oninput=()=>{clearTimeout(t);t=setTimeout(go,160)};$('#search-form').onsubmit=e=>{e.preventDefault();go()};go()}

/* ---------- appearance ---------- */
const prefs=()=>({theme:'light',fontSize:18,lineHeight:1.85,...((window.Visitor?.on?S.pref('reader'):StudyStore.hubData().reader)||{})});
function look(){const p=prefs(),d=document.documentElement;d.dataset.theme=p.theme==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):p.theme;d.style.setProperty('--fs',Math.max(15,Math.min(26,p.fontSize))+'px');d.style.setProperty('--lh',p.lineHeight)}
function setLook(k,v){if(window.Visitor?.on)S.pref('reader',{...prefs(),[k]:v});else{const h=StudyStore.hubData();h.reader={...prefs(),[k]:v};StudyStore.saveHub(h)}look();lookPanel()}
function lookPanel(){const p=prefs();$('#look-body').innerHTML=`<fieldset><legend>রং</legend>${[['light','দিন'],['sepia','কাগজ'],['dark','রাত'],['system','ডিভাইস অনুযায়ী']].map(([k,t])=>`<button class="btn ghost" data-look="theme:${k}" aria-pressed="${p.theme===k}">${t}</button>`).join('')}</fieldset><fieldset><legend>অক্ষরের আকার: ${bn(p.fontSize)}</legend><button class="btn ghost" data-look="fontSize:${p.fontSize-1}">ছোট</button><button class="btn ghost" data-look="fontSize:${p.fontSize+1}">বড়</button></fieldset><fieldset><legend>লাইনের ফাঁক</legend>${[[1.6,'কম'],[1.85,'মাঝারি'],[2.1,'বেশি']].map(([k,t])=>`<button class="btn ghost" data-look="lineHeight:${k}" aria-pressed="${p.lineHeight==k}">${t}</button>`).join('')}</fieldset>`}

/* ---------- router ---------- */
let current='';
async function route(){
 const h=decodeURI(location.hash.replace(/^#\/?/,'')),[a,b,c,d]=h.split('/');const here=h;current=here;
 Reader.leave(a+'/'+b);Quiz.leave(a);document.body.dataset.page=a||'home';
 document.querySelectorAll('[data-nav]').forEach(x=>{const on=x.dataset.nav===(/^\d$/.test(a)||!a?'':a);x.toggleAttribute('aria-current',on);if(on)x.setAttribute('aria-current','page')});
 const show=(html,title)=>{if(current!==here)return;main.innerHTML=html;document.title=(title?title+' · ':'')+'MathMinistration পাঠাগার';tex(main);scrollTo(0,0);main.focus({preventScroll:true})};
 try{
  if(window.Visitor?.on){const p=Visitor.page(a,b,c);if(p)return show(p.html,p.title);if(CH[a+'/'+b]){await Reader.open(a+'/'+b,c,d,()=>current===here);if(current===here)Visitor.after();return}}
  if(!a)return show(home());
  if(/^[1-6]$/.test(a)){if(!b||TABS.some(t=>t[0]===b))return show(hub(+a,b),SHORT[a]);if(CH[a+'/'+b])return await Reader.open(a+'/'+b,c,d,()=>current===here);}
  if(a==='tests')return b==='new'?show(Quiz.builder(),'নতুন টেস্ট'):b==='result'?show(await Quiz.result(+c),'ফলাফল'):b?show(await Quiz.start(b,c,d),'টেস্ট'):show(Quiz.tests(),'মডেল টেস্ট');
  if(a==='run')return Quiz.resume();
  if(a==='quiz')return Quiz.practice(show);
  if(a==='cards')return Quiz.cards(show);
  if(a==='revise')return show(Quiz.reviseAll(),'রিভিশন');
  if(a==='mistakes')return show(await Quiz.mistakes(),'ভুলের খাতা');
  if(a==='note-q')return Quiz.go({ids:[b],title:'প্রশ্নের নোট'});
  if(a==='saved')return show(saved(),'বুকমার্ক ও নোট');
  if(a==='syllabus'){await linemap();return show(syllabus(b||exam()||'BCS'),'সিলেবাস')}
  if(a==='links')return show(links(),'দরকারি লিংক');
  if(a==='clips')return show(clips(),'অ্যানিমেশন');
  if(a==='clip')return show(clipPage(b),clipOf(String(b||'').toUpperCase())?.t||'ভিডিও');
  if(a==='search')return searchPage(b?decodeURIComponent(b):'');
  show(`<p class="empty">এই পাতাটি পাওয়া গেল না। <a href="#/">পাঠাগারে ফিরুন</a></p>`)
 }catch(e){console.error(e);show(`<div class="empty"><p>এই পাতার তথ্য আনা গেল না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p><button class="btn" onclick="location.reload()">আবার চেষ্টা</button></div>`)}}
async function saveVolume(v,btn){btn.disabled=true;let n=0;const cs=chapters(v),fig=new Set;
 try{const st=await caches.open(CACHE);for(const c of cs){const d=await chapter(c.id);await Promise.all([bank(c.id),cards(c.id)]);for(const s of d.sec)for(const m of s.html.matchAll(/src="(content\/[^"]+)"/g))fig.add(BASE+m[1]);btn.textContent=`${num(++n)}/${num(cs.length)} অধ্যায়`}
  await Promise.all([...fig].map(f=>st.add(f).catch(()=>{})));await data(`content/search/v${v}.json`);btn.textContent='রাখা হয়েছে';toast('খণ্ডটি এই ব্রাউজারে রাখা হলো। এই পাতা খোলা থাকলে ইন্টারনেট ছাড়াও পড়া যাবে; নতুন করে ঢুকতে সাইন-ইনের জন্য সংযোগ লাগবে।')}
 catch(e){btn.disabled=false;toast('রাখা গেল না: '+e.message)}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act],[data-look],[data-find]');if(!t)return;
 if(t.dataset.look){const[k,v]=t.dataset.look.split(':');return setLook(k,k==='theme'?v:Number(v))}
 if(t.dataset.find!==undefined){sessionStorage.setItem('jp_find',t.dataset.find);return}
 const a=t.dataset.act;if(a==='look'){lookPanel();$('#look').showModal()}else if(a==='close')t.closest('dialog').close();else if(a==='account')window.AG_OPEN_ACCOUNT?.();else if(a==='save-vol')saveVolume(t.dataset.v,t);else if(a==='play')ClipPlayer.play(clipOf(t.dataset.k),t,clipOf);else Quiz.act(a,t)||Reader.act(a,t)});
document.addEventListener('change',e=>{if(e.target.id==='exam-pick'){S.pref('exam',e.target.value);const y=scrollY;route().then(()=>scrollTo(0,y))}});
ClipPlayer.onsound=()=>Reader.pause();                       // reading aloud and a video's music never sound together
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)&&!e.ctrlKey){e.preventDefault();location.hash='#/search'}});
const shelf=meta();shelf.catch(()=>{});                       // starts while the sign-in is still being checked
async function start(){
 try{
  look();let b;[IX,b,media,RES,SYL]=await shelf;IX.bank=b;ov={s:0};REV=IX.rev||IX.built||'';CACHE='jp-books-'+REV;
  if(window.Visitor?.on)IX.vols=IX.vols.filter(v=>v.v<6);else if(IX.more)try{const more=await data('content/more.json');more.forEach(v=>{SHORT[v.v]=v.t;Object.assign(MOREQ,v.qi)});IX.vols.push(...more)}catch(e){console.warn('More volumes:',e.message)}   // books that only members see at all
  caches.keys?.().then(l=>l.filter(k=>/^jp-books-/.test(k)&&k!==CACHE).forEach(k=>caches.delete(k))).catch(()=>{});
  for(const v of IX.vols)for(const p of v.parts)for(const c of p.ch){c.v=v.v;c.part=p.p;CH[c.id]=c;order.push(c)}
  // older apps' records join as soon as they are read; a slow line does not hold the shelf back
  const seen=window.Visitor?.on,old=(seen?Promise.resolve():loadLegacy()).then(()=>1,e=>console.warn(e));const quick=await Promise.race([old,new Promise(r=>setTimeout(r,500))]);
  window.addEventListener('hashchange',route);await route();document.body.classList.add('ready');
  if(!quick)old.then(again);
  if(!seen)setTimeout(ahead,1500);
 }catch(e){console.error(e);main.innerHTML='<div class="empty"><p>পাঠাগার খোলা গেল না। ইন্টারনেট সংযোগ দেখে পাতাটি আবার খুলুন।</p><button class="btn" onclick="location.reload()">আবার খুলুন</button></div>'}}
window.Lib={linemap,jumps,C,S,$,esc,bn,num,ic,EXAMS,SHORT,TONE,DEEP,LEGEND,KIND,rows,answer,markQ,isMark,legacyNote,data,chapter,bank,cards,qindex,questions,toast,tex,figs,fitSoon,bar,crumbs,opening,isRead,secKey,real,vol,chapters,exam,weight,stars,dueIds,wrongIds,route,clip,linkItem,main,get CH(){return CH},get IX(){return IX},get order(){return order},get media(){return media},get RES(){return RES}};
/* Fresh records from the cloud (another phone, an older app) redraw the lists; a page being read or an exam is left alone. */
const again=()=>{if(!/^(|[1-6]|[1-6]\/(?!\d).*|revise|saved|syllabus.*|tests)$/.test(current)||CH[current.split('/').slice(0,2).join('/')]||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;const y=scrollY;route().then(()=>scrollTo(0,y))};
window.addEventListener('study-synced',async e=>{if(!IX)return;const c=e.detail.changed;if(c.some(id=>id!=='books-hub'&&id!=='_hub'))await loadLegacy().catch(()=>{});if(c.some(id=>id!=='_hub')){look();again()}});
for(const e of['study-ready','visitor-ready'])window.addEventListener(e,start,{once:true});
})();
