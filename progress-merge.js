/* Joins two copies of one saved record, so a page can open from this device first and meet the cloud copy afterwards.
   base is the last copy both sides shared; without it nothing is treated as deleted. Tested in tests/merge.test.cjs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StudyMerge=api;})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const same=(a,b)=>a===b||(!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&(()=>{const x=Object.keys(a),y=Object.keys(b);return x.length===y.length&&x.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))})());
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
// [attempts, correct, box, dueDay, lastDay, lastRight, bookmarked]
const row=(a,b)=>{const [x,y]=(a[4]||0)!==(b[4]||0)?((a[4]||0)>(b[4]||0)?[a,b]:[b,a]):(a[0]||0)>=(b[0]||0)?[a,b]:[b,a];const out=[...x];out[0]=Math.max(x[0]||0,y[0]||0);out[1]=Math.min(out[0],Math.max(x[1]||0,y[1]||0));if(!out[6])out[6]=y[6]||0;return out};
const RULES={
 jp_lib_rows:row,jp_lib_cards:row,
 jp_lib_notes:(a,b)=>(b?.d||0)>(a?.d||0)?b:a,
 studyHub_v1:(m,t,b,k)=>hub(m,t,b,k),
 jp_lib_read:(a,b)=>typeof a==='number'&&typeof b==='number'?Math.min(a,b):a};
function byKey(mine,base,theirs,clash){
 const out={};
 for(const k of new Set([...Object.keys(theirs),...Object.keys(mine)])){
  const m=mine[k],b=base[k],t=theirs[k];
  const v=same(m,t)?m:same(m,b)?t:same(t,b)?m:m===undefined?t:t===undefined?m:clash(m,t,b,k);
  if(v!==undefined)out[k]=v}
 return out}
// study minutes and visits add up; a setting this device never had comes from the cloud
const hub=(m,t,b,k)=>k==='days'||k==='recent'?deep(m,t,b):b===undefined?t:m;
const deep=(m,t,b)=>plain(m)&&plain(t)?byKey(m,plain(b)?b:{},t,deep):typeof m==='number'&&typeof t==='number'?Math.max(m,t):m;
function list(mine,base,theirs){ // finished tests: one entry per test and time
 const id=x=>JSON.stringify([x?.id,x?.at]),had=new Set((base||[]).map(id)),M=new Map(mine.map(x=>[id(x),x])),T=new Map(theirs.map(x=>[id(x),x])),out=[];
 for(const[k,x]of new Map([...T,...M])){if(had.has(k)&&(!M.has(k)||!T.has(k)))continue;out.push(M.get(k)||x)}
 return out.sort((a,b)=>(a?.at||0)-(b?.at||0))}
function value(key,mine,base,theirs){
 let m,t,b;try{m=JSON.parse(mine);t=JSON.parse(theirs)}catch(_){return mine}try{b=base===undefined?undefined:JSON.parse(base)}catch(_){}
 if(Array.isArray(m)&&Array.isArray(t))return JSON.stringify(key==='jp_lib_tests'?list(m,b,t):m);
 if(!plain(m)||!plain(t))return mine;
 if(key==='jp_lib_run')return mine;                        // an exam in progress is one piece
 return JSON.stringify(byKey(m,plain(b)?b:{},t,RULES[key]||deep))}
/* records are {storageKey: JSON text}, as the store keeps them */
const merge=(mine,base,theirs)=>byKey(mine||{},base||{},theirs||{},(m,t,b,k)=>value(k,m,b,t));
return{merge,same,modules:new Set(['books-hub','_hub'])}});
