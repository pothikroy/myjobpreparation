/* Pure logic of the book library: marking, spaced revision, old-record overlay, search, speech text. No DOM; tested in tests/library.test.cjs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LibraryCore=api;})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const DAY=86400000,STEPS=[0,1,3,7,16,35,70];
const today=(now=Date.now())=>Math.floor((now+6*3600000)/DAY);           // Dhaka day number
/* A question or card record is [attempts, correct, box, dueDay, lastDay, lastRight, bookmarked]. Extra trailing fields are kept. */
const A=0,C=1,BOX=2,DUE=3,LAST=4,RIGHT=5,MARK=6;
const blank=()=>[0,0,0,0,0,0,0];
function answer(row,right,now=Date.now()){
 const r=row?[...row]:blank(),d=today(now);r[A]++;if(right)r[C]++;
 // a second right answer on the same day does not push the item further away
 if(right){if(r[LAST]!==d||!r[RIGHT]||r[BOX]===0)r[BOX]=Math.min(STEPS.length-1,r[BOX]+1)}else r[BOX]=1;
 r[DUE]=d+STEPS[r[BOX]];if(!right)r[DUE]=d+1;r[LAST]=d;r[RIGHT]=right?1:0;return r}
const isDue=(r,now=Date.now())=>!!(r&&r[A]&&r[DUE]&&r[DUE]<=today(now));
const isWrong=r=>!!(r&&r[A]&&!r[RIGHT]);
const mastered=r=>!!(r&&r[BOX]>=4&&r[RIGHT]);

/* ---- marking ---- */
const right=(q,pick)=>Array.isArray(q.a)?q.a.includes(pick):q.a===pick;
/* questions without a correct option (a=-1) or without a key are left out of the score, as a real board cancels them */
const scorable=q=>q.a!=null&&q.a!==-1&&q.o&&q.o.length>1;
function mark(questions,picks,neg=0,each=1){
 const out={total:0,right:0,wrong:0,blank:0,cancelled:0,score:0,max:0,parts:{}};
 questions.forEach((q,i)=>{const p=picks[q.id]??picks[i],k=q.sub||'';const s=out.parts[k]??={total:0,right:0,wrong:0,blank:0,score:0};
  if(!scorable(q)){out.cancelled++;return}
  out.total++;s.total++;
  if(p==null){out.blank++;s.blank++}else if(right(q,p)){out.right++;s.right++}else{out.wrong++;s.wrong++}});
 const net=x=>Math.round((x.right*each-x.wrong*neg)*100)/100;out.score=net(out);out.max=out.total*each;
 for(const k in out.parts)out.parts[k].score=net(out.parts[k]);
 out.accuracy=out.right+out.wrong?Math.round(out.right/(out.right+out.wrong)*100):0;return out}

/* ---- records of the older study tools, read only ---- */
const num=x=>typeof x==='number'&&isFinite(x)?Math.max(0,x):0;
const time=x=>{if(x==null||x==='')return 0;const t=typeof x==='number'?x:new Date(x).getTime();return isFinite(t)?t:0};
function decodeRow(v){
 if(typeof v==='string')v={status:v};if(!v||typeof v!=='object')return null;
 let a=0,c=0,last=null,when=time(v.lastAt||v.lastReviewed||v.lastStudied||v.lastSeen||v.lastAttempt||v.ts||v.last);
 if(Array.isArray(v.attempts)){const s=v.attempts.map(x=>x.correct===true||x.isCorrect===true?1:x.correct===false||x.isCorrect===false?0:null).filter(x=>x!==null);a=s.length;c=s.reduce((x,y)=>x+y,0);if(a)last=s[a-1];
  if(typeof v.attempts.at(-1)?.isCorrect==='boolean')last=v.attempts.at(-1).isCorrect?1:0;when=when||time(v.attempts.at(-1)?.ts||v.attempts.at(-1)?.date)}
 else{const cc=num(v.correctAttempts??v.correctCount??(typeof v.correct==='number'?v.correct:0)),w=num(v.wrongAttempts??v.wrongCount??(typeof v.incorrect==='number'?v.incorrect:undefined)??(typeof v.wrong==='number'?v.wrong:0));
  a=Math.max(num(v.attempts),cc+w);c=Math.min(cc,a);
  const b=[v.selfCorrect,v.correct,v.lastCorrect,v.lastResult,v.lastAnswer].find(x=>typeof x==='boolean');
  if(b!==undefined){last=b?1:0;if(!a)a=1;if(!cc&&b)c=1}
  else if(typeof v.lastResult==='string')last=/^(correct|right)/.test(v.lastResult)?1:/wrong|incorrect/.test(v.lastResult)?0:null}
 const st=String(v.status||v.studyStatus||'').toLowerCase(),known=['mastered','examready','completed','understood','knew','known','correct'].includes(st),bad=['wrong','forgot','weak','unknown','difficult','incorrect','again'].includes(st);
 if(!a&&(known||bad)){a=1;c=known?1:0}if(last===null&&a)last=known?1:bad?0:c===a?1:c===0?0:1;
 const due=time(v.overrideNext||v.nextRevision||v.nextReview||v.dueAt||v.revisionDue||v.due||v.srs?.due);
 const mk=!!(v.bookmarked||v.favorite),note=typeof(v.note||v.notes)==='string'?(v.note||v.notes):'';
 if(!a&&!mk&&!note)return null;
 return{a,c,last,when,due,mk,note,known}}
/* raw = the module's stored record (key -> JSON string, or the exam simulator's stores); returns ref -> decoded row */
function legacyRows(id,raw,configs){
 const out={},parse=x=>{try{return typeof x==='string'?JSON.parse(x):x||{}}catch(_){return{}}};if(!raw)return out;
 const put=(k,v)=>{const r=decodeRow(v);if(r)out[k]=r};
 if(id==='exam-simulator'){for(const r of raw.qhistory||[])put(r.key,r);for(const b of raw.bookmarks||[])out[b.key]={...(out[b.key]||{a:0,c:0,last:null,when:0,due:0,note:'',known:false}),mk:true};return out}
 const cfg=(configs||{})[id]||{},key=cfg.key||Object.keys(raw)[0],data=parse(raw[key]);const at=p=>p?p.split('.').reduce((v,k)=>v&&v[k],data):data;
 if(id==='english-lang-lit-study-app'){const s=data.mcqStats||{};for(const k in s.attempted||{})out[k]={a:1,c:s.correct?.[k]?1:0,last:s.correct?.[k]?1:0,when:0,due:0,mk:false,note:'',known:false}}
 else if(id==='english-literature-master'){for(const[k,v]of Object.entries(data.qStatus||{}))put(k,v)}
 else if(id==='geography-study-app'){for(const k in data.mistakes||{})if(data.mistakes[k]?.type==='mcq')out[k]={a:1,c:0,last:0,when:time(data.mistakes[k].ts),due:0,mk:false,note:'',known:false}}
 else if(id==='general-science-46th-bcs'){for(const src of[data.mcqHistory,data.pyqHistory])for(const[k,v]of Object.entries(src||{}))put(k,v)}
 else if('rows'in cfg)for(const[k,v]of Object.entries(at(cfg.rows)||{}))put(k,v);
 const bm=data.bookmarks||data.favorites;const mark=k=>{if(out[k])out[k].mk=true;else out[k]={a:0,c:0,last:null,when:0,due:0,mk:true,note:'',known:false}};
 if(Array.isArray(bm))bm.forEach(b=>mark(typeof b==='object'&&b?b.id||b.qid||'':b));else if(bm&&typeof bm==='object')for(const k in bm)if(bm[k])mark(k);
 delete out[''];return out}
/* overlay: the library's own record wins; otherwise the old tools' records for that question are combined */
function overlay(rows,alias,legacy,now=Date.now()){
 const out={},notes={};
 for(const mod in legacy)for(const ref in legacy[mod]){const id=alias[mod]?.[ref];if(!id)continue;const v=legacy[mod][ref];const r=out[id]??=Object.assign(blank(),{when:-1});
  r[A]+=v.a;r[C]+=v.c;if(v.mk)r[MARK]=1;if(v.note)notes[id]=notes[id]?notes[id]+'\n'+v.note:v.note;
  if(v.a&&v.when>=r.when){r.when=v.when;r[RIGHT]=v.last?1:0;r[LAST]=v.when?today(v.when):0;r[BOX]=v.known?4:v.last?2:1;r[DUE]=v.due?today(v.due):v.last?0:today(now)}}
 for(const id in out)delete out[id].when;
 // own rows count only the library's own answers; the older tools' counts are added for display, never copied
 const merged={...out};for(const id in rows){const o=out[id],r=[...rows[id]];if(o){if(!r[A])for(let i=BOX;i<MARK;i++)r[i]=o[i];r[A]+=o[A];r[C]+=o[C];if(o[MARK]&&r[MARK]!==-1)r[MARK]=1}merged[id]=r}
 return{rows:merged,notes,count:Object.keys(out).length}}

/* questions that left the site: their answers are shown on the question that replaced them, or not at all; the stored record is not touched */
function follow(rows,moved){
 if(!moved||!Object.keys(moved).some(i=>rows[i]))return rows;const out={...rows};
 for(const i in moved){const o=rows[i];if(!o)continue;delete out[i];const t=moved[i];if(!t)continue;const n=out[t]?[...out[t]]:null;
  if(!n){out[t]=[...o];continue}const late=!n[A]||(o[A]&&o[LAST]>n[LAST])?o:n;for(let k=BOX;k<MARK;k++)n[k]=late[k];n[A]+=o[A];n[C]+=o[C];if(o[MARK]===1&&n[MARK]!==-1)n[MARK]=1;out[t]=n}
 return out}

/* ---- search ---- */
const BN='০১২৩৪৫৬৭৮৯';
const fold=s=>String(s).normalize('NFC').toLowerCase().replace(/[০-৯]/g,c=>BN.indexOf(c)).replace(/[\u200c\u200d]/g,'').replace(/[‘’“”'"`]/g,'').replace(/[‐-—]/g,'-');
function search(entries,query,limit=60){
 const words=fold(query).split(/\s+/).filter(Boolean);if(!words.length)return[];const phrase=words.join(' ');const hits=[];
 for(const e of entries){const t=e.ft??=fold(e.title),b=e.fb??=fold(e.text);let s=0,ok=true;
  for(const w of words){const i=t.includes(w),j=b.indexOf(w);if(!i&&j<0){ok=false;break}s+=i?12:0;if(j>=0){s+=2;let n=0,p=j;while(p>=0&&n<8){n++;p=b.indexOf(w,p+w.length)}s+=n*.5}}
  if(!ok)continue;if(words.length>1){if(t.includes(phrase))s+=20;else if(b.includes(phrase))s+=10}s+=(e.boost||0);hits.push({e,s})}
 return hits.sort((a,b)=>b.s-a.s).slice(0,limit).map(h=>h.e)}
/* a shorter paper keeps the real proportions and adds up exactly */
function shares(ns,k){const w=ns.map(n=>n*k),r=w.map(Math.floor);let left=Math.round(w.reduce((a,b)=>a+b,0))-r.reduce((a,b)=>a+b,0);for(const[,i]of w.map((x,i)=>[x-r[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1])){if(left--<=0)break;r[i]++}return r}
function snippet(text,query,span=150){
 const f=fold(text);const w=fold(query).split(/\s+/).filter(Boolean);let i=f.indexOf(w.join(' '));if(i<0)i=Math.max(0,f.indexOf(w[0]||''));const a=Math.max(0,i-span/3|0);
 const s=text.slice(a,a+span);return(a?'…':'')+s+(a+span<text.length?'…':'')}

/* ---- read aloud ---- */
const isBn=c=>c>='\u0980'&&c<='\u09ff';
/* text -> [{lang:'bn'|'en', text, at}] ; digits and punctuation stay with the run before them */
function runs(text){
 const out=[];let cur=null,i=0;
 for(const ch of text){const l=isBn(ch)?'bn':/[A-Za-z\u00c0-\u024f]/.test(ch)?'en':null;
  if(!cur)cur={lang:l,text:'',at:i};
  if(l&&cur.lang&&l!==cur.lang){out.push(cur);cur={lang:l,text:'',at:i}}else if(l&&!cur.lang)cur.lang=l;
  cur.text+=ch;i+=ch.length}
 if(cur)out.push(cur);
 return out.map(r=>({...r,lang:r.lang||(/[০-৯]/.test(r.text)?'bn':'')})).filter(r=>/[\p{L}\p{N}]/u.test(r.text))}
/* [start,end] of each sentence; keeps decimals, initials and abbreviations together; very long ones are cut at commas */
function sentences(t){
 const out=[];let s=0;const push=e=>{if(/[\p{L}\p{N}]/u.test(t.slice(s,e)))out.push([s,e]);s=e};
 for(let i=0;i<t.length;i++){const c=t[i];
  if('।?!;\n'.includes(c)||(c==='.'&&/\s|$/.test(t[i+1]??' ')&&!/(?:^|\s)(?:[A-Za-z\u0980-\u09ff]|ড|মো|ডা|প্র|Dr|Mr|Mrs|St|vs|etc|e\.g|i\.e|No)$/.test(t.slice(Math.max(0,i-6),i)))){let e=i+1;while(e<t.length&&/[’”"')\]।?!\s]/.test(t[e]))e++;push(e);i=e-1}
  else if(i-s>220&&/[,،:—–)]/.test(c))push(i+1)}
 push(t.length);return out}
/* a TeX formula in words, good enough to follow by ear */
function sayMath(x,lang='bn'){
 const W=lang==='bn'?{over:' ভাগ ',times:' গুণ ',eq:' সমান ',plus:' যোগ ',minus:' বিয়োগ ',sq:' স্কয়ার ',cu:' কিউব ',pow:' টু দ্য পাওয়ার ',root:' বর্গমূল ',pm:' যোগ বিয়োগ ',lt:' ছোট ',gt:' বড় ',deg:' ডিগ্রি ',so:' অতএব ',pct:' শতাংশ ',ne:' সমান নয় '}
  :{over:' over ',times:' times ',eq:' equals ',plus:' plus ',minus:' minus ',sq:' squared ',cu:' cubed ',pow:' to the power ',root:' square root of ',pm:' plus or minus ',lt:' less than ',gt:' greater than ',deg:' degrees ',so:' therefore ',pct:' percent ',ne:' not equal to '};
 let t=String(x).replace(/\\begin\{[^}]*\}|\\end\{[^}]*\}|\\tag\{[^}]*\}|&/g,' ').replace(/\\\\(\[[^\]]*\])?/g,', ');
 const G='\\{((?:[^{}]|\\{(?:[^{}]|\\{[^{}]*\\})*\\})*)\\}';
 for(let k=0;k<5;k++)t=t.replace(new RegExp('\\\\[dt]?frac\\s*'+G+'\\s*'+G,'g'),(m,a,b)=>' '+a+W.over+b+' ').replace(/\\[dt]?frac\s*(\w)\s*(\w)/g,(m,a,b)=>' '+a+W.over+b+' ').replace(new RegExp('\\\\sqrt(?:\\[[^\\]]*\\])?\\s*'+G,'g'),(m,a)=>W.root+a+' ').replace(new RegExp('\\\\(?:text|mathrm|mathbf|operatorname|textbf|mathbb)\\s*'+G,'g'),(m,a)=>' '+a+' ');
 return t.replace(/\\sqrt/g,W.root).replace(/\^\s*\{?\\circ\}?/g,W.deg).replace(/\^\s*\{?2\}?(?!\d)/g,W.sq).replace(/\^\s*\{?3\}?(?!\d)/g,W.cu).replace(/\^/g,W.pow).replace(/\\(?:times|cdot)(?![a-z])/g,W.times).replace(/\\div(?![a-z])/g,W.over).replace(/\\pm(?![a-z])/g,W.pm).replace(/\\%/g,W.pct).replace(/\\(?:Rightarrow|therefore|implies|to|iff)(?![a-z])/g,W.so).replace(/\\neq?(?![a-z])/g,W.ne).replace(/\\(?:le|leq|lt)(?![a-z])|</g,W.lt).replace(/\\(?:ge|geq|gt)(?![a-z])|>/g,W.gt).replace(/=/g,W.eq).replace(/\+/g,W.plus).replace(/−|(?<=[\w)}\s])-/g,W.minus)
  .replace(/\\(?:left|right|quad|qquad|,|;|!|:| )/g,' ').replace(/\\([A-Za-z]+)/g,' $1 ').replace(/[{}_\\$]/g,' ').replace(/\s+/g,' ').trim()}
/* the row to store after an answer: continues the schedule of an older record without copying its counts */
function next(own,merged,ok,now=Date.now()){const r=own?[...own]:blank();if(!r[A]&&merged)for(const i of[BOX,DUE,LAST,RIGHT])r[i]=merged[i];return answer(r,ok,now)}
return{next,DAY,STEPS,today,blank,answer,isDue,isWrong,mastered,right,scorable,mark,decodeRow,legacyRows,overlay,follow,fold,search,snippet,shares,runs,sentences,sayMath,A,C,BOX,DUE,LAST,RIGHT,MARK}});
