/* Reading pages and the Bangla/English read-aloud. */
window.Reader=(function(){
'use strict';
const $=s=>document.querySelector(s);let L,C,cur=null,io=null;
const synth=window.speechSynthesis;
/* ---------- page ---------- */
async function open(id,sec,h,alive){
 L=window.Lib;C=L.C;const c=L.CH[id];
 if(cur?.id===id&&$('#reader')){return jump(sec,h)}
 // only a chapter that is really on its way shows the opening book
 const wait=setTimeout(()=>{if(alive())L.main.innerHTML=`<div class="reader" style="--tone:${L.TONE[c.v]};--deep:${L.DEEP[c.v]}"><i></i><article class="page"><header class="chead"><span class="no">${L.esc(c.n)}</span><h1>${L.esc(c.t)}</h1></header>${L.opening('বইটি খোলা হচ্ছে…')}<div class="ghostlines" aria-hidden="true"><i></i><i></i><i></i><i></i></div></article></div>`},120);
 let d;try{[d,syl]=await Promise.all([L.chapter(id),c.v>4?L.linemap():null])}finally{clearTimeout(wait)}if(!alive())return;
 cur={id,c,d,q:new Map(d.q.map(q=>[q.id,{...q,ch:id}]))};document.title=c.t+' · MathMinistration পাঠাগার';
 const i=L.order.indexOf(c),prev=L.order[i-1],next=L.order[i+1],e=L.exam();
 const toc=`<ol>${c.sec.map(s=>`<li><a href="#/${id}/${s.id}" data-toc="${s.id}">${s.n?`<small>${L.esc(s.n)}</small>`:''}<span>${L.esc(s.t)}</span>${L.stars(L.weight(s,e))}</a></li>`).join('')}</ol>`;
 L.main.innerHTML=`<div id="reader" class="reader" style="--tone:${L.TONE[c.v]};--deep:${L.DEEP[c.v]}">
 <aside class="toc" id="toc" aria-label="সূচি"><div class="toc-h"><b>এই অধ্যায়ে</b><button class="ib only-s" data-act="toc" aria-label="সূচি বন্ধ">${L.ic('close')}</button></div>${toc}</aside>
 <article class="page">
 ${L.crumbs([[L.SHORT[c.v],'#/'+c.v],[c.t]])}
 <header class="chead"><span class="no">${L.esc(c.n)}</span><h1>${L.esc(c.t)}</h1></header>
 <div class="rbar"><button class="btn ghost only-s" data-act="toc">${L.ic('list')}সূচি</button><button class="btn" data-act="listen">${L.ic('sound')}শুনুন</button><a class="btn ghost" href="#/quiz" data-act="start" data-ch="${id}" data-src="all">${L.ic('quiz')}চর্চা</a><button class="btn ghost" data-act="look">${L.ic('type')}অক্ষর ও রং</button></div>
 ${d.intro?`<div class="body intro">${d.intro}</div>`:''}
 ${d.sec.map(s=>section(s,c,e)).join('')}
 ${chapterLinks(id)}
 <nav class="pn">${prev?`<a href="#/${prev.id}">${L.ic('back')}<span><small>আগের অধ্যায়</small>${L.esc(prev.t)}</span></a>`:'<i></i>'}${next?`<a href="#/${next.id}"><span><small>পরের অধ্যায়</small>${L.esc(next.t)}</span>${L.ic('next')}</a>`:''}</nav>
 </article></div>`;
 pin=null;prepare($('#reader .page'),sec);L.main.focus({preventScroll:true});
 if(sec)jump(sec,h);else scrollTo(0,0);
 watch()}
const testOf=(c,s,d)=>c.tests?.find(t=>d.q.some(q=>q.test===t.id&&q.sec===s.id));
function section(s,c,e){
 const d=cur.d,m=c.sec.find(x=>x.id===s.id)||s,key=L.secKey(c.id,s.id),t=testOf(c,s,d),paper=c.v>4&&!t&&d.q.filter(q=>q.sec===s.id).length>=30;
 const extra=(L.IX.bank[c.id]?.n)?`<button class="btn ghost" data-act="start" data-ch="${c.id}" data-sec="${s.id}" data-src="all">${L.ic('quiz')}এই পাঠের প্রশ্ন</button>`:'';
 const mk=!!L.S.get('marks')[key],nt=L.S.get('notes')['s:'+key];
 const cl=L.media.clips.filter(x=>x.ch===c.id&&x.sec===s.id);
 let html=t?s.html.slice(0,s.html.search(/<h4 class="mtsec"/)>0?s.html.search(/<h4 class="mtsec"/):undefined):s.html;
 return`<section class="sec" id="${s.id}" data-sec="${s.id}"><header class="sh"><h2>${s.n?`<small>${L.esc(s.n)}</small> `:''}${L.esc(s.t)}</h2>${L.stars(L.weight(m,e))}<div class="stools">
 <button class="ib" data-act="listen" data-sec="${s.id}" title="এখান থেকে শুনুন" aria-label="এখান থেকে শুনুন">${L.ic('sound')}</button><button class="ib" data-act="mark" data-k="${key}" aria-pressed="${mk}" title="বুকমার্ক" aria-label="পাঠ বুকমার্ক">${L.ic('star')}</button><button class="ib" data-act="note" data-k="s:${key}" aria-pressed="${!!nt}" title="নোট" aria-label="নোট লিখুন">${L.ic('note')}</button></div></header>
 <div class="notebox" data-note="s:${key}">${nt?noteView('s:'+key):''}</div>
 ${t?`<a class="btn" href="#/tests/${t.id}">${L.ic('clock')}সময় ধরে পরীক্ষা দিন</a>`:paper?`<a class="btn" href="#/tests/paper/${c.id.replace('/','~')}~${s.id}">${L.ic('clock')}এই প্রশ্নপত্রে সময় ধরে পরীক্ষা দিন</a>`:''}
 <div class="body">${html}</div>
 ${cl.map(L.clip).join('')}
 <footer class="sf"><button class="btn ghost" data-act="read" data-k="${key}" aria-pressed="${L.isRead(c.id,s.id)}">${L.ic('check')}<span>${L.isRead(c.id,s.id)?'পড়া হয়েছে':'পড়া শেষ'}</span></button>${s.n&&!paper&&!t?extra:''}</footer></section>`}
function chapterLinks(id){const l=L.RES.links.filter(x=>x.at?.includes(id));return l.length?`<section class="block"><h2>আরও দেখুন</h2><ul class="lines two">${l.map(L.linkItem).join('')}</ul></section>`:''}
function noteView(k){const n=L.S.get('notes')[k];return n?`<p class="pre">${L.esc(n.t)}</p>`:''}
/* A long chapter has hundreds of questions and formulas. The part on screen is finished first; the rest follows in idle moments, one lesson at a time. */
let todo=[],pin=null,syl=null;
const unpin=()=>{pin=null};for(const t of['wheel','touchmove','keydown','pointerdown'])addEventListener(t,unpin,{passive:true});
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:600}):setTimeout(f,30);
function finish(e){if(!e||e.dataset.done)return;e.dataset.done=1;enhance(e)}
function finishAll(){for(const e of todo)finish(e);todo=[]}
function prepare(root,first){
 todo=[...root.querySelectorAll('.intro,.sec')];finish(todo[0]);finish(todo[1]);if(first)finish(document.getElementById(first));
 const mine=cur,step=()=>{if(cur!==mine)return;todo=todo.filter(e=>!e.dataset.done);if(!todo.length)return;
  finish(todo[0]);pin?.scrollIntoView({block:pin.dataset.pin||'start'});idle(step)};
 const near=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){finish(e.target);near.unobserve(e.target);L.fitSoon()}}),{rootMargin:'900px 0px'});todo.forEach(e=>near.observe(e));idle(step)}
function enhance(root){
 /* members: every line that names another volume gets a link to each lesson it covers. Rows are found by their place, so this comes before anything else changes the page. */
 const at=root.id&&syl?.sec[cur.id+'/'+root.id];if(at){const l=[...root.querySelector('.body').querySelectorAll('tr,li,p')];for(const i in at){const e=l[i];if(e?.matches('tr'))e.insertAdjacentHTML('afterend',`<tr class="sxr"><td colspan="${[...e.cells].reduce((a,c)=>a+c.colSpan,0)}">${L.jumps(at[i])}</td></tr>`);else e?.insertAdjacentHTML('beforeend',L.jumps(at[i]))}}
 for(const e of root.querySelectorAll('.banknote'))e.textContent=(cur.c.v===2?'Codes: ':'সংক্ষেপ: ')+(L.LEGEND[e.dataset.bn]||'');
 for(const e of root.querySelectorAll('.q[data-q]')){const q=cur.q.get(e.dataset.q);if(q)Quiz.card(e,q,{inline:true})}
 for(const e of root.querySelectorAll('.fig img'))e.style.width=Math.round(e.getAttribute('width')*1.45)+'px';
 for(const e of root.querySelectorAll('.xv,.xr'))if(e.getAttribute('href')?.startsWith('#/'))e.title='এই পাঠে যান';
 for(const e of root.querySelectorAll('.tw')){e.tabIndex=0;e.setAttribute('role','region');e.setAttribute('aria-label','সারণি')}
 for(const h of root.querySelectorAll('h3.wr')){const s=h.closest('.sec').id,k=`w:${cur.id}/${s}/${h.id}`;const b=document.createElement('button');b.className='btn ghost draft-b';b.dataset.act='draft';b.dataset.k=k;b.innerHTML=L.ic('pen')+(L.S.get('notes')[k]?'আমার খসড়া':'আগে নিজে লিখুন');h.after(b)}
 L.tex(root);terms(root)}
/* first mention of a checked term in a section becomes a link to its encyclopedia page */
function terms(root){const T=L.RES.terms||{},keys=Object.keys(T).filter(k=>cur.d.sec.some(s=>s.html.includes(k))).sort((a,b)=>b.length-a.length);if(!keys.length)return;const re=new RegExp('(^|[^\\u0980-\\u09ffA-Za-z])('+keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\u0980-\\u09ffA-Za-z])');
 for(const s of root.matches('.sec')?[root]:[]){const seen=new Set;const w=document.createTreeWalker(s.querySelector('.body'),NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('a,h2,h3,h4,h5,button,.q,.m,.M,.mm,.tbox,.kobita,summary')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  for(let n of nodes){let m;while(n&&(m=re.exec(n.data))){const k=m[2],i=m.index+m[1].length;if(seen.has(k)){n=n.splitText(i+k.length);continue}seen.add(k);const mid=n.splitText(i),rest=mid.splitText(k.length),a=document.createElement('a');a.className='term';a.href=T[k];a.target='_blank';a.rel='noopener noreferrer';a.title='বিস্তারিত পড়ুন (নতুন ট্যাব)';mid.replaceWith(a);a.append(mid);n=rest}}}}
function jump(sec,h){
 const e=(h&&document.getElementById(sec)?.querySelector('#'+CSS.escape(h)))||document.getElementById(sec);if(!e)return;$('#toc')?.classList.remove('open');
 finish(e.closest('.sec'));e.scrollIntoView({block:'start'});pin=e;const f=sessionStorage.getItem('jp_find');if(f){sessionStorage.removeItem('jp_find');const s=document.getElementById(sec);const w=C.fold(f);for(const x of s.querySelectorAll('td,li,p,h3,h5'))if(C.fold(x.textContent).includes(w)){x.classList.add('found');x.dataset.pin='center';x.scrollIntoView({block:'center'});pin=x;break}}}
function watch(){io?.disconnect();let t;io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const s=e.target.dataset.sec;document.querySelectorAll('[data-toc]').forEach(a=>a.toggleAttribute('data-on',a.dataset.toc===s));clearTimeout(t);t=setTimeout(()=>{if(cur)L.S.pref('last',{c:cur.id,s,t:cur.c.sec.find(x=>x.id===s)?.t})},1500)}},{rootMargin:'-20% 0px -70% 0px'});document.querySelectorAll('.sec').forEach(s=>io.observe(s))}
function leave(id){if(cur&&cur.id!==id){io?.disconnect();stop();cur=null}}

/* ---------- read aloud ---------- */
let V={bn:null,en:null},st=null;
const voices=()=>new Promise(r=>{if(!synth)return r([]);const v=synth.getVoices();if(v.length)return r(v);let done=false;const f=()=>{if(!done){done=true;r(synth.getVoices())}};synth.addEventListener('voiceschanged',f,{once:true});setTimeout(f,1500)});
const rank=(v,l)=>(v.lang.replace('_','-').toLowerCase()===(l==='bn'?'bn-bd':'en-gb')?4:0)+(/natural|online|google|premium|enhanced/i.test(v.name)?2:0)+(v.default?1:0);
async function pick(){const all=await voices();for(const l of['bn','en']){const c=all.filter(v=>v.lang.toLowerCase().startsWith(l)).sort((a,b)=>rank(b,l)-rank(a,l));V[l]=c.find(v=>v.voiceURI===L.S.pref('voice_'+l))||c[0]||null;V[l+'s']=c}}
const HOW=`<h3>এই ডিভাইসে বাংলা কণ্ঠ নেই</h3><p>তাই বাংলা অংশ পড়ে শোনানো যাচ্ছে না। একবার যোগ করলেই চলবে:</p><ul><li><b>সবচেয়ে সহজ (কম্পিউটার):</b> সাইটটি Microsoft Edge ব্রাউজারে খুলুন; এতে বাংলা কণ্ঠ (Nabanita, Pradeep) আগে থেকেই থাকে, ইন্টারনেট লাগে।</li><li><b>Android:</b> Settings → System → Languages → Text-to-speech output → Speech Services by Google → Install voice data → Bangla (Bangladesh) বা Bengali (India)।</li><li><b>iPhone/iPad:</b> Settings → Accessibility → Spoken Content → Voices-এ বাংলা থাকলে সেটি নামান।</li></ul><p>যোগ করার পর ব্রাউজার বন্ধ করে আবার খুলুন।</p>`;
/* block element -> spoken text with a map back to DOM positions */
const BLOCK='p,li,h2,h3,h4,h5,tr,blockquote,figcaption,summary,.mm-c,.q-s,.M,.vq>div';
function collect(root){const all=[...root.querySelectorAll(BLOCK)].filter(e=>!e.closest('.notebox,.stools,.sf,.toc,.rbar,.q-x,.banknote,.crumbs,.pn,.draft,[hidden]')&&!(e.matches('p,.M')&&e.parentElement.closest('li,tr,.q-s,blockquote,.vq>div'))&&!(e.matches('li')&&e.closest('tr'))&&!e.matches('.sxr,.sx p')&&!(e.matches('.M')&&e.parentElement.closest('p'))&&e.getClientRects().length);
 return all.map(el=>{let text='';const map=[];const w=document.createTreeWalker(el,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>{if(n.nodeType===3)return NodeFilter.FILTER_ACCEPT;if(n.dataset?.tex!==undefined)return NodeFilter.FILTER_ACCEPT;if(n!==el&&(n.matches('ul,ol,button,.hot,img,svg,.sx')||(n.matches(BLOCK)&&!n.matches('p,.M'))))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_SKIP}});
  const lang=/[\u0980-\u09ff]/.test(el.textContent)||cur.c.v!==2?'bn':'en';
  const add=(t,n)=>{map.push({at:text.length,len:t.length,n});text+=t};
  if(el.dataset.tex!==undefined)add(C.sayMath(el.dataset.tex,lang),el);else{let n=w.nextNode();while(n){if(n.nodeType===1){const m=n;add(' '+C.sayMath(m.dataset.tex,lang)+' ',m);do n=w.nextNode();while(n&&m.contains(n));continue}
   if(n.data.trim()||n.data===' '){const cell=n.parentElement.closest('td,th');if(cell&&map.length&&map.cell!==cell)add('; ',null);else if(map.length&&(n.previousSibling?.nodeName==='BR'||n.parentElement.matches('.mm span')&&!n.previousSibling))add('; ',null);map.cell=cell;add(n.data.replace(/[★✍]/g,' '),n)}n=w.nextNode()}}
  return{el,text,map,lang}}).filter(b=>/[\p{L}\p{N}]/u.test(b.text))}
function rangeOf(b,s,e){const r=document.createRange();let ok=false;for(const m of b.map){if(!m.n||m.at+m.len<=s||m.at>=e)continue;if(m.n.nodeType===3){const a=Math.max(0,s-m.at),z=Math.min(m.n.length,e-m.at);if(!ok)r.setStart(m.n,Math.min(a,m.n.length));r.setEnd(m.n,z)}else{if(!ok)r.setStartBefore(m.n);r.setEndAfter(m.n)}ok=true}return ok?r:null}
function shine(b,s,e){clear();b.el.classList.add('saying');const r=rangeOf(b,s,e);if(r&&window.Highlight&&CSS.highlights)CSS.highlights.set('say',new Highlight(r));else b.el.classList.add('saying-all');const q=(r||b.el).getBoundingClientRect();if(q.top<90||q.bottom>innerHeight-120)scrollBy({top:q.top-innerHeight*.32,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
function clear(){document.querySelectorAll('.saying').forEach(e=>e.classList.remove('saying','saying-all'));CSS.highlights?.delete('say')}
async function listen(from){
 if(!synth||!window.SpeechSynthesisUtterance){L.toast('এই ব্রাউজারে পড়ে শোনানোর সুবিধা নেই। Chrome বা Edge ব্যবহার করুন।');return}
 stop();await pick();const root=$('#reader .page');if(!root||!cur)return;finishAll();const blocks=collect(root);let i=0;
 if(from){const s=typeof from==='string'?document.getElementById(from):from;i=blocks.findIndex(b=>b.el===s||s.contains(b.el)||s.compareDocumentPosition(b.el)&4)}
 st={blocks,i:Math.max(0,i),j:0,on:true,tok:0,miss:!V.bn};panel();
 if(!V.bn){if(!V.en||cur.c.v!==2){how();st=null;panel();return}L.toast('বাংলা কণ্ঠ নেই; শুধু ইংরেজি অংশ পড়া হচ্ছে।')}
 say()}
function how(){$('#info-body').innerHTML=HOW;$('#info').showModal()}
function say(){
 if(!st||!st.on)return;const tok=++st.tok;
 const b=st.blocks[st.i];if(!b){stop();L.toast('অধ্যায় পড়া শেষ।');return}
 b.s??=C.sentences(b.text);const se=b.s[st.j];if(!se){st.i++;st.j=0;return say()}
 const text=b.text.slice(se[0],se[1]);const parts=C.runs(text).map(r=>({...r,lang:r.lang||b.lang})).filter(r=>V[r.lang]);
 const nextOne=()=>{if(st&&st.tok===tok&&st.on){st.j++;say()}};if(!parts.length)return st.miss?setTimeout(nextOne,0):nextOne();
 shine(b,se[0],se[1]);let k=0;
 const run=()=>{if(!st||st.tok!==tok||!st.on)return;const r=parts[k++];if(!r)return nextOne();const u=new SpeechSynthesisUtterance(r.text.replace(/[*_~|•·]/g,' ').replace(/[–—]/g,', '));u.voice=V[r.lang];u.lang=V[r.lang].lang;u.rate=L.S.pref('rate')||1;
  let fin=false;const end=()=>{if(!fin){fin=true;clearTimeout(dog);run()}};const dog=setTimeout(()=>{if(st?.tok===tok&&st.on){synth.cancel();end()}},9000+r.text.length*220/u.rate);
  u.onend=end;u.onerror=e=>{if(e.error==='not-allowed'){st.on=false;panel();L.toast('ব্রাউজার শব্দ আটকে দিয়েছে; চালু বোতামটি আবার চাপুন।')}else if(st?.tok===tok&&!/cancel|interrupt/.test(e.error||''))end()};st.u=u;synth.speak(u)};run()}
function halt(){if(st)st.tok++;synth?.cancel()}
function toggle(){if(!st)return listen();st.on=!st.on;if(st.on)say();else halt();panel()}
function step(n){if(!st)return;halt();if(n>0){const b=st.blocks[st.i];b.s??=C.sentences(b.text);if(st.j<b.s.length-1)st.j++;else{st.i++;st.j=0}}else if(st.j>0)st.j--;else{st.i=Math.max(0,st.i-1);const b=st.blocks[st.i];b.s??=C.sentences(b.text);st.j=Math.max(0,b.s.length-1)}st.on=true;panel();say()}
function stop(){if(st){halt();st=null}clear();panel()}
function panel(){const p=$('#player');if(!p)return;p.hidden=!st;document.body.classList.toggle('playing',!!st);if(!st)return;const r=L.S.pref('rate')||1,opt=l=>(V[l+'s']||[]).map(v=>`<option value="${L.esc(v.voiceURI)}" ${v===V[l]?'selected':''}>${L.esc(v.name.replace(/Microsoft |Online \(Natural\) - /g,''))}</option>`).join('');
 p.innerHTML=`<button class="ib" data-act="say-prev" aria-label="আগের বাক্য">${L.ic('back')}</button><button class="ib big" data-act="say-toggle" aria-label="${st.on?'থামান':'চালান'}">${L.ic(st.on?'pause':'play')}</button><button class="ib" data-act="say-next" aria-label="পরের বাক্য">${L.ic('next')}</button><label>গতি <select id="say-rate">${[.6,.75,.9,1,1.15,1.3,1.5,1.75,2].map(x=>`<option value="${x}" ${x===r?'selected':''}>${L.bn(x)}×</option>`).join('')}</select></label>${V.bn?`<label class="wide">বাংলা <select id="say-bn">${opt('bn')}</select></label>`:`<button class="btn ghost" data-act="say-how">বাংলা কণ্ঠ নেই</button>`}${V.en?`<label class="wide">English <select id="say-en">${opt('en')}</select></label>`:''}<button class="ib" data-act="say-stop" aria-label="বন্ধ">${L.ic('close')}</button>`}
document.addEventListener('change',e=>{const i=e.target.id;if(i==='say-rate')L.S.pref('rate',+e.target.value);else if(i==='say-bn'||i==='say-en'){const l=i.slice(4);L.S.pref('voice_'+l,e.target.value);V[l]=V[l+'s'].find(v=>v.voiceURI===e.target.value)}else return;if(st?.on){halt();say()}});
/* while listening, a tap on any paragraph continues from there */
document.addEventListener('click',e=>{if(!st||e.target.closest('a,button,select,input,textarea,summary,#player,dialog'))return;const i=st.blocks.findIndex(b=>b.el.contains(e.target));if(i>=0){halt();st.i=i;st.j=0;st.on=true;panel();say()}});
addEventListener('pagehide',()=>synth?.cancel());
document.addEventListener('keydown',e=>{if(st&&e.key==='Escape'&&!document.querySelector('dialog[open]'))stop()});

function editor(box,k,draft){
 const n=L.S.get('notes')[k];box.innerHTML=`<textarea aria-label="${draft?'খসড়া উত্তর':'নোট'}" placeholder="${draft?'নিজের উত্তর এখানে লিখুন…':'এই পাঠ নিয়ে নোট…'}">${L.esc(n?.t||'')}</textarea><p class="nstat" role="status"></p>`;
 const ta=box.querySelector('textarea'),stt=box.querySelector('.nstat'),t0=Date.now();let t;const show=()=>{const w=ta.value.trim()?ta.value.trim().split(/\s+/).length:0;stt.textContent=draft?`${L.num(w)} শব্দ · ${L.bn(Math.floor((Date.now()-t0)/60000))} মিনিট`:'নিজে থেকেই সংরক্ষিত হয়'};
 const save=()=>{L.S.edit('notes',o=>{if(ta.value.trim())o[k]={t:ta.value.slice(0,20000),d:Date.now()};else delete o[k]})};ta.oninput=()=>{clearTimeout(t);t=setTimeout(save,600);show()};ta.onblur=save;show();ta.focus()}
function act(a,t){
 if(a==='listen'){listen(t.dataset.sec);return true}
 if(a==='toc'){$('#toc').classList.toggle('open');return true}
 if(a==='say-toggle')toggle();else if(a==='say-prev')step(-1);else if(a==='say-next')step(1);else if(a==='say-stop')stop();else if(a==='say-how')how();
 else if(a==='mark'){const k=t.dataset.k;let on;L.S.edit('marks',m=>{on=!m[k];if(on)m[k]=Date.now();else delete m[k]});t.setAttribute('aria-pressed',on)}
 else if(a==='read'){const k=t.dataset.k;let on;L.S.edit('read',m=>{on=!m[k];if(on)m[k]=C.today();else delete m[k]});t.setAttribute('aria-pressed',on);t.querySelector('span').textContent=on?'পড়া হয়েছে':'পড়া শেষ'}
 else if(a==='note'){const b=document.querySelector(`[data-note="${CSS.escape(t.dataset.k)}"]`);if(b.querySelector('textarea')){b.innerHTML=noteView(t.dataset.k);t.setAttribute('aria-pressed',!!L.S.get('notes')[t.dataset.k])}else editor(b,t.dataset.k)}
 else if(a==='draft'){let b=t.nextElementSibling;if(b?.classList.contains('draft'))b.remove();else{b=document.createElement('div');b.className='draft';t.after(b);editor(b,t.dataset.k,true)}}
 else return false;return true}
return{open,leave,act,stop,pause(){if(st?.on)toggle()},listen,editor,noteView,collect,get state(){return st}}})();
