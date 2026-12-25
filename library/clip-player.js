/* The one player for explainer clips, used by the lessons and by the QR page (v/index.html).
   A clip is {k:code, t:title, s:seconds, y:where it plays}: y is "g:<volume>/<clip id>" (our own video sites,
   .../mjp-videos-1 to -5, next to this one), "d:<Google Drive id>" or "y:<YouTube id>".
   Until the reader taps, only the small picture is loaded.
   Our own videos have calm music. The reader can turn it off, here or with the browser's own mute control; the choice stays on this
   device only (KEY is in no progress record, so it is never synced). A video always plays: silently if the browser refuses sound. */
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const at=y=>y[0]==='g'?(u=>({name:'',src:u,page:u}))(new URL(`../mjp-videos-${y.slice(2)}.mp4`,document.baseURI).href):y[0]==='y'?{name:'YouTube',src:`https://www.youtube-nocookie.com/embed/${y.slice(2)}?autoplay=1&rel=0&playsinline=1`,page:`https://www.youtube.com/watch?v=${y.slice(2)}`}:{name:'Google Drive',src:`https://drive.google.com/file/d/${y.slice(2)}/preview`,page:`https://drive.google.com/file/d/${y.slice(2)}/view`};
const face=c=>`<button class="face" data-act="play" data-k="${esc(c.k)}" aria-label="ভিডিও চালান: ${esc(c.t)}"><img src="content/media/p/${esc(c.k)}.webp" alt="" width="640" height="360" loading="lazy" decoding="async"><i aria-hidden="true"></i></button>`;
const KEY='mjp-clip-music';let off=false,cur=null,quiet=false,tell;try{off=localStorage.getItem(KEY)==='off'}catch(_){}   // cur: the open video; quiet: whether it is silent as far as we know
const silent=v=>v.muted||v.volume===0,live=()=>cur&&cur.isConnected;
const label=q=>q?'মিউজিক চালু করুন':'মিউজিক বন্ধ করুন';
const button=c=>c.y[0]==='g'?`<button class="music" type="button" data-music>${label(off)}</button>`:'';
const paint=()=>{for(const b of document.querySelectorAll('[data-music]')){const t=label(live()&&b.closest('.clip')?.contains(cur)?quiet:off);if(b.textContent!==t)b.textContent=t}};
function keep(o){off=o;try{localStorage.setItem(KEY,o?'off':'on')}catch(_){}paint();
 if(!tell){tell=document.createElement('p');tell.className='heard';tell.setAttribute('role','status');document.body.append(tell)}
 setTimeout(()=>{tell.textContent=o?'মিউজিক বন্ধ হয়েছে':'মিউজিক চালু হয়েছে'},50)}
const sounds=()=>{if(!quiet)window.ClipPlayer.onsound?.()};
const start=v=>{sounds();return v.play().catch(e=>{if(e.name==='NotAllowedError'&&!v.muted&&v.isConnected){quiet=v.muted=true;paint();return v.play().catch(()=>{})}})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-music]');if(!b)return;const here=live()&&b.closest('.clip')?.contains(cur),o=!(here?quiet:off);
 if(live()){const on=!cur.paused;quiet=o;cur.muted=o;if(!o&&cur.volume===0)cur.volume=1;if(!o&&on)start(cur)}keep(o)});
const outside=c=>{const p=at(c.y);return button(c)+`<a href="${esc(p.page)}" target="_blank" rel="noopener noreferrer">${p.name?`না চললে ${p.name}-এ খুলুন`:'না চললে আলাদা পাতায় খুলুন'}</a>`};
function play(c,button,find){
 for(const f of document.querySelectorAll('.clip iframe,.clip video')){const o=f.closest('.clip');o.querySelector('.screen').innerHTML=face(find(o.dataset.clip))}   // one at a time
 const s=button.closest('.screen');
 if(c.y[0]==='g'){const v=document.createElement('video');v.controls=v.playsInline=true;v.muted=quiet=off;cur=v;v.preload='auto';v.poster=`content/media/p/${c.k}.webp`;v.setAttribute('aria-label',c.t);
  v.onvolumechange=()=>{if(v===cur&&silent(v)!==quiet){quiet=silent(v);if(!v.paused)sounds();keep(quiet)}};     // the browser's own control
  v.onerror=()=>{if(v.isConnected)s.innerHTML=face(c)+'<p class="cliperr" role="alert">ভিডিওটি আনা গেল না। সংযোগ দেখে আবার চাপুন।</p>'};
  v.src=at(c.y).src;s.replaceChildren(v);v.focus({preventScroll:true});paint();start(v);return}
 const f=document.createElement('iframe');f.title=c.t;f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.src=at(c.y).src;
 s.replaceChildren(f);f.focus({preventScroll:true})}
window.ClipPlayer={at,face,outside,play,esc};
})();
