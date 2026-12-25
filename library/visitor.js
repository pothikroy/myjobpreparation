/* Reading before sign-in: the public page, the free chapters of free.json and the sign-in card inside the library.
   auth-gate.js opens this when nobody is signed in, or when someone is still waiting for approval; members and the owner never reach it.
   Nothing a visitor does goes to an account: answers and settings are kept on this device under KEY, which no progress record holds.
   This hides the other lessons, it does not protect them: the files of the site are public. */
(()=>{
const KEY='mjp-visitor-',HOME='mjp-visitor-from',WAIT='mjp-visitor-waiting';let free=[],ctx={},links='';
const ABOUT={1:'ব্যাকরণ, শব্দভান্ডার, প্রাচীন থেকে আধুনিক সাহিত্য, আর লিখিত অংশ।',2:'Grammar, error correction, vocabulary, literature and written English.',3:'পাটিগণিত, বীজগণিত, জ্যামিতি, মানসিক দক্ষতা ও অ্যানালিটিক্যাল।',4:'বাংলাদেশ, আন্তর্জাতিক, বিজ্ঞান, আইসিটি, নৈতিকতা, অর্থনীতি ও ব্যাংকিং।',5:'কোন পরীক্ষায় কী কৌশল, সমাধান করা আসল প্রশ্নপত্র, মডেল টেস্ট ও ভাইভা।'};
const L=()=>window.Lib,part=v=>window.Lib.bn(v);
const session=(k,v)=>{try{if(v===undefined){const x=sessionStorage.getItem(k);sessionStorage.removeItem(k);return x}sessionStorage.setItem(k,v)}catch(_){return null}};
const V=window.Visitor={on:false,KEY,
 may:id=>!V.on||free.includes(id),
 /* gate: {signIn, google, waiting, home, open, fail} from auth-gate.js */
 async open(gate){
  ctx=gate;
  if(gate.home){session(HOME,'1');if(gate.waiting)session(WAIT,'1');location.replace('learn.html'+location.search);return}   // the public page lives in the library
  try{const r=await fetch('library/free.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status);free=(await r.json()).chapters}catch(e){console.warn('No free chapters:',e.message);return gate.fail()}
  /* the channel addresses stand once, in the bookcase frame of index.html */
  try{links=new DOMParser().parseFromString(await(await fetch('index.html')).text(),'text/html').querySelector('.frame nav')?.innerHTML||''}catch(_){}
  V.on=true;document.body.classList.add('visitor');
  const a=document.createElement('a');a.className='vin';a.href='#/signin';a.textContent=gate.waiting?'অনুরোধের অবস্থা':'সাইন ইন';document.querySelector('.acts').append(a);document.querySelector('.brand').href='#/';
  window.dispatchEvent(new Event('visitor-ready'));gate.open()},
 wantsIn:()=>session(WAIT)==='1',
 /* somebody signed in while a visitor page was open: start afresh, on the page where they came in */
 leave(){if(session(HOME)==='1')location.replace('index.html'+location.search);else location.reload()},
 card(top){return`<section class="vcard" aria-labelledby="vcard-h"><h2 id="vcard-h">${ctx.waiting?'আপনার অনুরোধ অনুমোদনের অপেক্ষায়':'সাইন ইন করে অ্যাক্সেসের অনুরোধ করুন'}</h2>${top?`<p>${top}</p>`:''}${ctx.waiting?'<p>সাইট মালিক অনুমোদন দিলে এই পাতা আবার খুললেই পুরো পাঠাগারে ঢুকতে পারবেন। ততক্ষণ ফ্রি অধ্যায়গুলো পড়া যাবে।</p>':`<p>সাইন ইন করে নাম লিখে কার্ড জমা দিন। অনুমোদনের পর বাকি অধ্যায়, মডেল টেস্ট, রিভিশন ও নোট খুলবে। আগে থেকেই সদস্য হলে সাইন ইন করলেই ঢুকবেন।</p><button class="btn big" data-visitor="in" type="button">${ctx.google}<span>${ctx.google?'Google দিয়ে ':''}সাইন ইন</span></button>`}</section>`},
 back:'<p><a class="more" href="#/">ফ্রি অধ্যায়গুলো দেখুন</a></p>',
 /* the page for an address a visitor may not open in full; null lets the library draw it as usual */
 page(a,b,c){
  const{CH,esc,crumbs,SHORT}=L();
  if(!a)return{html:front()};
  if(/^[1-5]$/.test(a)){const ch=CH[a+'/'+b];if(!ch)return{html:volume(+a),title:SHORT[a]};return free.includes(ch.id)?null:{html:shut(ch),title:ch.t}}
  if(a==='quiz'||a==='cards'||a==='run'||(a==='tests'&&b==='result'))return null;
  if(a==='tests'&&b==='paper'&&free.includes(String(c).split('~').slice(0,2).join('/')))return null;
  if(a==='clip'){const x=L().media.clips.find(x=>x.k===String(b||'').toUpperCase());if(x&&free.includes(x.ch))return null;if(x)return{html:`${crumbs([[x.t]])}<header class="lead"><h1>${esc(x.t)}</h1></header>${V.card('এই ভিডিওটি যে অধ্যায়ের, সেটি সদস্যদের জন্য।')}${V.back}`,title:x.t}}
  return{html:`${crumbs([['সাইন ইন']])}${V.card(a==='signin'?'':'এই পাতাটি সদস্যদের জন্য।')}${V.back}`,title:'সাইন ইন'}},
 after(){const p=document.querySelector('#reader .page');if(p&&!p.querySelector('.vcard'))p.insertAdjacentHTML('beforeend',V.card('ফ্রি অধ্যায়টি এখানেই শেষ। আপনার উত্তর শুধু এই ডিভাইসে আছে।'))}};
const line=ch=>{const{esc,num,SHORT,real,IX,media}=L(),n=media.clips.filter(x=>x.ch===ch.id).length;return`<li><a href="#/${ch.id}"><b>${esc(ch.t)}</b><small>${esc(SHORT[ch.v])} · ${num(real(ch).length)} পাঠ · ${num(ch.nq+(IX.bank[ch.id]?.n||0))} প্রশ্ন${n?` · ${num(n)} ভিডিও`:''}</small></a><span class="tag">ফ্রি</span></li>`};
function front(){
 const{IX,CH,esc,num,DEEP,TONE,media,chapters,order}=L(),q=order.reduce((n,c)=>n+c.nq+(IX.bank[c.id]?.n||0),0),open=free.map(i=>CH[i]).filter(Boolean);
 return`<header class="lead vlead"><div><h1>চাকরির পরীক্ষার প্রস্তুতি, পাঁচ বইয়ে</h1><p>বিসিএস, ব্যাংক ও অন্যান্য সরকারি চাকরির জন্য ${num(order.length)}টি অধ্যায়, ${num(q)}টি প্রশ্ন আর ছোট ছোট ভিডিও সমাধান।</p></div><a class="btn big" href="#/${open[0]?.id||''}">ফ্রি অধ্যায় পড়ুন</a></header>
 <section class="shelfbox"><div class="tomes">${IX.vols.map(v=>`<a class="tome" style="--tone:${TONE[v.v]};--deep:${DEEP[v.v]}" href="#/${v.v}"><img src="${esc(media.covers?.[v.v]||`content/media/cover-${v.v}.jpg`)}" alt="খণ্ড ${part(v.v)}: ${esc(v.t)}"><span class="tome-foot">${num(chapters(v.v).length)}টি অধ্যায়</span></a>`).join('')}</div></section>
 <section class="block" id="free"><h2>ফ্রি পড়ে দেখুন</h2><p class="sub">প্রতি খণ্ড থেকে একটি পুরো অধ্যায়, প্রশ্ন ও ভিডিওসহ। সাইন ইন লাগবে না; উত্তরগুলো শুধু এই ডিভাইসে থাকবে।</p><ul class="lines">${open.map(line).join('')}</ul></section>
 <section class="block"><h2>কোন খণ্ডে কী আছে</h2><ul class="lines">${IX.vols.map(v=>`<li><a href="#/${v.v}"><b>${part(v.v)}. ${esc(v.t)}</b><small>${ABOUT[v.v]}</small></a></li>`).join('')}</ul></section>${links?`<section class="vlinks"><img src="assets/brand.svg" alt="" width="64" height="64"><div><h2>MathMinistration</h2><p>ছোট ভিডিওতে সহজ ব্যাখ্যা</p></div><nav aria-label="MathMinistration চ্যানেল">${links}</nav></section>`:''}${V.card()}`}
function volume(v){
 const{esc,num,crumbs,SHORT,vol,chapters,real}=L(),all=chapters(v),row=c=>free.includes(c.id)?line(c):`<li><a href="#/${c.id}"><b>${esc(c.t)}</b><small>${num(real(c).length)} পাঠ · শিরোনামগুলো দেখুন</small></a></li>`;
 return`${crumbs([[SHORT[v]]])}<header class="lead"><div><h1>${esc(vol(v).t)}</h1><p>${ABOUT[v]}</p></div></header><section class="block"><h2>অধ্যায়</h2><ul class="lines">${[...all.filter(c=>free.includes(c.id)),...all.filter(c=>!free.includes(c.id))].map(row).join('')}</ul></section>${V.card()}`}
function shut(c){
 const{esc,crumbs,SHORT}=L(),mine=free.find(i=>i[0]===c.id[0]);
 return`${crumbs([[SHORT[c.v],'#/'+c.v],[c.t]])}<header class="lead"><h1>${esc(c.t)}</h1></header><section class="block"><h2>এই অধ্যায়ে যা আছে</h2><ol class="vtoc">${c.sec.map(s=>`<li>${esc(s.t)}</li>`).join('')}</ol></section>${V.card('এই অধ্যায়ের লেখা, প্রশ্ন ও ভিডিও সদস্যদের জন্য।')}${mine?`<p><a class="more" href="#/${mine}">এই খণ্ডের ফ্রি অধ্যায়: ${esc(L().CH[mine]?.t||'')}</a></p>`:V.back}`}
document.addEventListener('click',e=>{if(e.target.closest('[data-visitor=in]'))ctx.signIn()});
})();
