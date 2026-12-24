import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const scanner=readFileSync('backstage/scan.js','utf8').split('let role={}')[0];
const h={},storage=new Map(),calls=[];
const ctx={navigator:{onLine:false},demoMode:false,sessionStorage:{
 getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)
},addEventListener:(k,f)=>h[k]=f,setInterval(){},$:()=>null,
 request:async(op,b)=>{calls.push(op);return {duplicate:true,logs:[{time:Date.now(),kind:b.kind}]}}};
const get=()=>runInNewContext(scanner+`
 queueInit({operator:"first"});
 rosterCache=new Map([['test',{name:'Example Student',logs:[]}]]);
 cacheTime=Date.now();
 ;({readPass,replay,queueInit,count:()=>staged.length})
`,{...ctx});
const run=get();
assert.equal((await run.readPass('test')).offline,true);
await assert.rejects(run.readPass('unknown'),/No saved record/);
await run.readPass('test','lunch');
await run.readPass('test','lunch');
assert.equal(run.count(),1);
assert.ok(![...storage.values()].join().includes('Example Student'));
const next=get();
assert.equal(next.count(),1);
next.queueInit({operator:'other'});assert.equal(next.count(),0);
next.queueInit({operator:'first'});assert.equal(next.count(),1);
ctx.navigator.onLine=true;await h.online();
assert.equal(next.count(),0);assert.deepEqual(calls,['stamp']);
console.log('OK offline scan, duplicate, unknown pass, operator isolation, reload and reconnect replay');
