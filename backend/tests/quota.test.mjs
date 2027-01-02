import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createDatabase,ensureMigrations} from '../dist/services/dbService.js';
import {guardStorage,workerStorage,StorageUnavailable,limits} from '../dist/services/storageQuota.js';
import worker from '../dist/worker.js';

const proofPng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64');
const root=fileURLToPath(new URL('../',import.meta.url));
const id=n=>String(n).padStart(32,'0');
const key=(n,k=1)=>'private/'+id(n)+'/'+id(k);
const bytes=Buffer.alloc(100,255);
async function fixture(t,open=false){
 const dir=await mkdtemp(join(tmpdir(),'genesis-guard-'));
 const {db,client}=createDatabase('file:'+join(dir,'test.db'));
 t.after(async()=>{client.close();await rm(dir,{recursive:true,force:true})});
 await ensureMigrations(client,join(root,'drizzle'));
 if(open)await db.prepare('UPDATE v1_registration_control SET is_open=1 WHERE id=1').run();
 const calls=[],objects=new Map();
 const raw={
  async put(k,data){calls.push('put');objects.set(k,Buffer.from(data));return {size:data.byteLength}},
  async head(k){calls.push('head');return objects.has(k)?{size:objects.get(k).length}:null},
  async get(k){calls.push('get');return objects.get(k)??null},
  async list(){calls.push('list');return [...objects.keys()]},
  async delete(k){calls.push('delete');objects.delete(k)}
 };
 const env={DB:db,PRIVATE_FILES:raw};
 const run=(sql,...params)=>db.prepare(sql).bind(...params).run();
 const entry=k=>db.prepare('SELECT * FROM r2_objects WHERE object_key=?').bind(k).first();
 const usage=async()=>({...await db.prepare('SELECT reads,writes,recovery_reads,(SELECT COALESCE(SUM(bytes),0) FROM r2_objects) AS bytes FROM r2_quota').first()});
 const application=n=>run("INSERT INTO applications(id,applicant,payload,created,stage,demo,updated) VALUES(?,?,'test',1,'payment',1,1)",id(n),id(n));
 return {db,raw,env,calls,objects,run,entry,usage,application,store:workerStorage(env)};
}

test('registration rolls back failed submission, retains committed file on lost reply',async t=>{
 const {registration}=await import('../dist/services/registrationService.js');
 const {db,store}=await fixture(t,true);
 const user={userId:'lead',email:'lead@example.test'};
 const people=[{email:user.email,name:'Team Lead',phone:'9876543210',college:'Test campus'},
  {email:'member@example.test',name:'Other Member',phone:'9876543211',college:'Test campus'}];
 const env={BUCKET:store,DB:db,GENESIS_APPLICATION_KEY:'a'.repeat(64)};
 const {id}=await (await registration(env,user,{op:'apply',name:'Example Team',domain:'AI & ML',people:JSON.stringify(people),consent:'yes'})).json();
 const proof={op:'pay',id,utr:'DEMO123456',file:new File([proofPng],'demo.png',{type:'image/png'})};
 for(const utr of [undefined,'','123','ABCDEFGH','1234567!','0'.repeat(36)]){
  await assert.rejects(registration(env,user,{...proof,utr}),err=>err.status===400);
 }
 const failCommit=after=>({prepare(sql){
  if(!sql.startsWith("UPDATE OR IGNORE applications SET stage='submitted'"))return db.prepare(sql);
  return {bind(...args){return {async run(){
   if(after)await db.prepare(sql).bind(...args).run();
   throw Error('database unavailable');
  }}}};
 }});
 await assert.rejects(registration({...env,DB:failCommit(false)},user,proof),/database unavailable/);
 assert.equal((await db.prepare('SELECT stage FROM applications').first()).stage,'payment');
 assert.equal((await db.prepare('SELECT count(*) n FROM r2_objects').first()).n,0);
 await assert.rejects(registration({...env,DB:failCommit(true)},user,proof),/database unavailable/);
 assert.equal((await db.prepare('SELECT stage FROM applications').first()).stage,'submitted');
 const saved=await db.prepare('SELECT object_key,state FROM r2_objects').first();
 assert.equal(saved.state,'stored');assert.ok(await store.get(saved.object_key));
});

async function oneWinner(...requests){
 const results=await Promise.allSettled(requests);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 for(const result of results)if(result.status==='rejected')assert.ok(result.reason instanceof StorageUnavailable);
}

test('single raw binding reference, no direct SDK or HTTP paths, limits agree with Wrangler',async()=>{
 const cfg=JSON.parse(await readFile(join(root,'wrangler.jsonc'),'utf8'));
 assert.deepEqual(cfg.r2_buckets.map(b=>b.binding),['PRIVATE_FILES']);
 assert.deepEqual(cfg.ratelimits.find(x=>x.name==='UPLOAD_LIMIT').simple,{limit:limits.attempts,period:limits.seconds});
 const src=join(root,'src');
 const files=await readdir(src,{recursive:true});
 const hits=[];
 for(const name of files.filter(x=>/\.[cm]?[jt]sx?$/.test(x))){
  const text=await readFile(join(src,name),'utf8');
  if(text.includes(cfg.r2_buckets[0].binding))hits.push(name);
  assert.doesNotMatch(text,/@aws-sdk|r2\.cloudflarestorage\.com|\.r2\.dev\b|getSignedUrl|R2Bucket/,name);
 }
 assert.deepEqual(hits,['services/storageQuota.ts']);
});

test('last monthly slots, delete at both caps, UTC rollover without resetting storage',async t=>{
 const {store,run,usage,calls}=await fixture(t);
 await store.put('old',bytes);
 await store.put('stay',bytes);
 await run('UPDATE r2_quota SET reads=99999,writes=9999');
 await oneWinner(store.put('other',Buffer.alloc(0)),store.list({limit:1}));
 await oneWinner(store.get('old'),store.head('old'));
 for(const op of [()=>store.put('old',bytes),()=>store.list({limit:1}),()=>store.head('old'),()=>store.get('old')])
  await assert.rejects(op,StorageUnavailable);
 assert.equal(calls.length,4);
 assert.deepEqual(await usage(),{writes:10000,reads:100000,recovery_reads:0,bytes:200});
 await store.delete('old');
 assert.equal(calls.at(-1),'delete');
 await run("UPDATE r2_quota SET month='2001-01'");
 await store.head('stay');
 assert.deepEqual(await usage(),{writes:0,reads:1,recovery_reads:0,bytes:100});
});

test('last byte is atomic, delete works at capacity and overwrite accounts for exact deltas',async t=>{
 const {store,run,usage,entry}=await fixture(t);
 await run("INSERT INTO r2_objects VALUES('bulk',NULL,1999999999,'stored','test',0)");
 await oneWinner(store.put('a',Buffer.alloc(1)),store.put('b',Buffer.alloc(1)));
 assert.equal((await usage()).bytes,2000000000);
 const k=await entry('a')?'a':'b';
 await assert.rejects(store.put(k,Buffer.alloc(2)),StorageUnavailable);
 await store.put(k,Buffer.alloc(1));
 await store.delete('bulk');
 await store.put(k,bytes);
 assert.equal((await usage()).bytes,100);
 await store.put(k,Buffer.alloc(10));
 assert.equal((await usage()).bytes,10);
});

test('D1 failure, invalid metadata and missing counter all prevent dispatch',async t=>{
 const {db,raw,run,calls}=await fixture(t);
 const blocked=async s=>{
  for(const op of [()=>s.put('k',bytes),()=>s.delete('k'),()=>s.head('k'),()=>s.get('k'),()=>s.list({limit:1})])
   await assert.rejects(op);
  assert.deepEqual(calls,[]);
 };
 await blocked(guardStorage({prepare(){throw Error('offline')}},raw));
 await blocked(guardStorage({prepare:()=>({bind(){return this},run:async()=>({})}),batch:async()=>[]},raw));
 await run("INSERT INTO r2_objects VALUES('k',NULL,1,'stored','test',0)");
 await run('DELETE FROM r2_quota WHERE id=1');
 await blocked(guardStorage(db,raw));
});

test('lost R2 replies count, quarantine permits a fresh team attempt, manual inspection safely clears only the orphan',async t=>{
 const {raw,store,env,run,entry,usage,objects,application,calls}=await fixture(t);
 await application(1);
 const good=raw.put;
 raw.put=async(k,data)=>{await good(k,data);throw Error('lost reply')};
 await assert.rejects(store.put(key(1),bytes),/lost reply/);
 const orphan=await entry(key(1));
 assert.equal(orphan.state,'uncertain');
 assert.equal(orphan.bytes,100);
 raw.put=good;
 await oneWinner(store.put(key(1,2),bytes),store.put(key(1,3),bytes));
 const winner=await entry(key(1,2))?key(1,2):key(1,3);
 await run("UPDATE applications SET stage='submitted' WHERE id=?",id(1));
 await store.settle(winner);
 await assert.rejects(store.delete(winner),StorageUnavailable);
 await assert.rejects(store.put(winner,bytes),StorageUnavailable);
 await worker.scheduled({},env);
 assert.deepEqual(calls,['put','put']);
 await run("UPDATE r2_objects SET state='inspect' WHERE object_key=? AND token=? AND state='uncertain'",orphan.object_key,orphan.token);
 await worker.scheduled({},env);
 assert.equal((await entry(key(1))).state,'cleanup');
 await worker.scheduled({},env);
 assert.deepEqual(calls,['put','put','head','delete']);
 assert.deepEqual(await usage(),{bytes:100,writes:2,reads:1,recovery_reads:1});
 assert.ok(objects.has(winner));
 assert.equal(await entry(key(1)),null);
});

test('failed overwrites and deletes retain capacity until drained and reconciled',async t=>{
 const {raw,store,run,usage,entry}=await fixture(t);
 await store.put('x',bytes);
 raw.put=raw.list=raw.get=async()=>{throw Error('offline')};
 await assert.rejects(store.put('x',Buffer.alloc(200)),/offline/);
 await assert.rejects(store.get('x'),/offline/);
 await assert.rejects(store.list({limit:1}),/offline/);
 assert.deepEqual(await usage(),{bytes:200,writes:3,reads:1,recovery_reads:0});
 await assert.rejects(store.delete('x'),StorageUnavailable);
 await run("UPDATE r2_objects SET state='inspect' WHERE state='uncertain' AND object_key='x'");
 await store.recover();
 assert.equal((await entry('x')).bytes,100);
 const del=raw.delete;
 raw.delete=async k=>{await del(k);throw Error('lost reply')};
 await assert.rejects(store.delete('x'),/lost reply/);
 assert.equal((await usage()).bytes,100);
 await run("UPDATE r2_objects SET state='inspect' WHERE state='uncertain' AND object_key='x'");
 await store.recover();
 assert.equal((await usage()).bytes,0);
});

test('recovery cannot exhaust the shared allowance and failed heads consume both budgets',async t=>{
 const {store,run,raw,usage,entry,calls}=await fixture(t);
 await run("INSERT INTO r2_objects VALUES('x',NULL,100,'inspect','test',0)");
 await run('UPDATE r2_quota SET reads=499,recovery_reads=499');
 raw.head=async()=>{calls.push('head');throw Error('offline')};
 await assert.rejects(store.recover(),/offline/);
 await assert.rejects(store.recover(),StorageUnavailable);
 assert.deepEqual(await usage(),{bytes:100,writes:0,reads:500,recovery_reads:500});
 await run('UPDATE r2_quota SET reads=100000,recovery_reads=0');
 await assert.rejects(store.recover(),StorageUnavailable);
 assert.deepEqual(calls,['head']);
 assert.equal((await entry('x')).state,'inspect');
});

test('stale locks keep reserved bytes and stale staged payments cannot submit after cleanup',async t=>{
 const {db,store,application,run,entry,usage}=await fixture(t);
 await application(1);
 await run("INSERT INTO r2_objects VALUES(?,?,100,'writing','stuck',0)",key(1),id(1));
 await store.recover();
 assert.equal((await entry(key(1))).state,'uncertain');
 await store.put(key(1,2),bytes);
 await run("UPDATE r2_objects SET changed=0 WHERE state='staged'");
 await store.recover();
 assert.equal(await entry(key(1,2)),null);
 const late=await db.prepare("UPDATE applications SET stage='submitted' WHERE stage='payment' AND EXISTS(SELECT 1 FROM r2_objects WHERE application=applications.id AND object_key=? AND state='staged')").bind(key(1,2)).run();
 assert.equal(late.meta.changes,0);
 assert.equal((await usage()).bytes,100);
 await store.put(key(1,3),bytes);
 await run("UPDATE applications SET stage='submitted' WHERE id=?",id(1));
 await run("UPDATE r2_objects SET changed=0 WHERE state='staged'");
 await store.recover();
 assert.equal((await entry(key(1,3))).state,'stored');
});

test('a concurrent overwrite or delete cannot pass an active lock, failed finalisation retains the maximum',async t=>{
 const {store,run,raw,entry}=await fixture(t);
 await store.put('x',bytes);
 const started=Promise.withResolvers(),finish=Promise.withResolvers();
 raw.put=async()=>{started.resolve();await finish.promise;return {size:50}};
 const first=store.put('x',Buffer.alloc(50));
 await started.promise;
 await assert.rejects(store.delete('x'),StorageUnavailable);
 await assert.rejects(store.put('x',bytes),StorageUnavailable);
 await run("CREATE TRIGGER stop_finalize BEFORE UPDATE ON r2_objects WHEN NEW.state='stored' BEGIN SELECT RAISE(ABORT,'offline'); END");
 finish.resolve();
 await assert.rejects(first,/offline/);
 assert.equal((await entry('x')).bytes,100);
});

test('two concurrent registrations compete for team 80 and only one is admitted',async t=>{
 const {registration}=await import('../dist/services/registrationService.js');
 const {db,store,application}=await fixture(t,true);
 for(let n=1;n<80;n++)await application(n);
 const env={DB:db,BUCKET:store,GENESIS_APPLICATION_KEY:'a'.repeat(64)};
 const apply=async n=>{
  const email='lead'+n+'@example.test';
  const people=[{email,name:'Team Lead',phone:'9876543210',college:'Test campus'},
   {email:'member@example.test',name:'Other Member',phone:'9876543211',college:'Test campus'}];
  try{return await registration(env,{userId:'user'+n,email},{op:'apply',name:'Example Team '+n,domain:'AI & ML',people:JSON.stringify(people),consent:'yes'})}
  catch(error){if(error instanceof Response)return error;throw error}
 };
 const responses=await Promise.all([apply(80),apply(81)]);
 assert.deepEqual(responses.map(x=>x.status).sort(),[200,409]);
 assert.equal((await db.prepare('SELECT count(*) AS n FROM applications').first()).n,80);
});

test('no registration is submitted if R2 does not acknowledge the screenshot',async t=>{
 const {registration}=await import('../dist/services/registrationService.js');
 const {db,store,raw,usage}=await fixture(t,true);
 const user={userId:'lead',email:'lead@example.test'};
 const env={DB:db,BUCKET:store,GENESIS_APPLICATION_KEY:'b'.repeat(64)};
 const people=[{email:user.email,name:'Team Lead',phone:'9876543210',college:'Test campus'},
  {email:'member@example.test',name:'Other Member',phone:'9876543211',college:'Test campus'}];
 const {id}=await (await registration(env,user,{op:'apply',name:'Example Team',domain:'AI & ML',people:JSON.stringify(people),consent:'yes'})).json();
 const proof={op:'pay',id,utr:'DEMO123456',file:new File([proofPng],'demo.png',{type:'image/png'})};
 const good=raw.put;
 raw.put=async()=>null;
 await assert.rejects(registration(env,user,proof),StorageUnavailable);
 assert.equal((await db.prepare('SELECT stage FROM applications').first()).stage,'payment');
 assert.equal((await usage()).bytes,proofPng.length+28);
 raw.put=good;
 assert.equal((await (await registration(env,user,proof)).json()).stage,'submitted');
});

test('review rolls back on D1 failure and retries a failed delete without losing the replacement',async t=>{
 const {review}=await import('../dist/services/reviewService.js');
 const {hash}=await import('../dist/services/eventService.js');
 const {registration}=await import('../dist/services/registrationService.js');
 const {db,raw,store,objects,usage,entry,run}=await fixture(t,true);
 const env={BUCKET:store,DB:db,GENESIS_APPLICATION_KEY:'a'.repeat(64)};
 const user={userId:'lead',email:'lead@example.test'};
 const people=[user.email,'member@example.test'].map((email,i)=>({email,name:'Member '+i,phone:'987654321'+i,college:'Test campus'}));
 const {id}=await (await registration(env,user,{op:'apply',name:'Test Team',domain:'AI & ML',people:JSON.stringify(people),consent:'yes'})).json();
 const proof={op:'pay',id,utr:'DEMO123456',file:new File([proofPng],'demo.png',{type:'image/png'})};
 const current=()=>db.prepare('SELECT payload,stage FROM applications').first();
 const actor='reviewer@example.test';
 const removal={op:'removeRegistration',id,confirmed:true,revision:await hash((await current()).payload)};
 const put=raw.put;
 raw.put=async(...args)=>{
  await assert.rejects(review(env,actor,removal),e=>e.status===409);
  return put(...args);
 };
 await registration(env,user,proof);
 raw.put=put;
 const [key]=objects.keys(),before=await usage();
 const decision={op:'rejectReceipt',id,reason:'Unreadable',revision:await hash((await current()).payload)};
 const conflictMessage=async input=>{
  try{await review(env,actor,input)}catch(error){
   assert.equal(error.status,409);return (await error.json()).error;
  }
  assert.fail('Expected a review conflict');
 };
 assert.match(await conflictMessage({...decision,revision:'stale'}),/registration changed/);
 await run("UPDATE r2_objects SET application='another-team' WHERE object_key=?",key);
 assert.match(await conflictMessage(decision),/assigned to another record/);
 await run("UPDATE r2_objects SET application=?,state='writing' WHERE object_key=?",id,key);
 assert.match(await conflictMessage(decision),/still uploading/);
 await run("UPDATE r2_objects SET state='stored' WHERE object_key=?",key);
 assert.equal((await current()).stage,'submitted');
 await run("CREATE TRIGGER fail_archive BEFORE INSERT ON v1_removed_registrations BEGIN SELECT RAISE(ABORT,'archive unavailable'); END");
 await assert.rejects(review(env,actor,{...removal,revision:decision.revision}),/archive unavailable/);
 assert.equal((await current()).stage,'submitted');
 assert.ok(objects.has(key));assert.equal((await entry(key)).state,'stored');
 assert.equal((await db.prepare('SELECT count(*) n FROM v1_audit').first()).n,0);
 await run('DROP TRIGGER fail_archive');
 await run("CREATE TRIGGER fail_queue BEFORE UPDATE ON r2_objects WHEN NEW.state='cleanup' BEGIN SELECT RAISE(ABORT,'queue unavailable'); END");
 await assert.rejects(review(env,actor,{...removal,revision:decision.revision}),/queue unavailable/);
 assert.equal((await db.prepare('SELECT count(*) n FROM v1_removed_registrations').first()).n,0);
 await assert.rejects(review(env,actor,decision),/queue unavailable/);
 assert.equal((await current()).stage,'submitted');
 assert.equal((await db.prepare('SELECT count(*) n FROM v1_audit').first()).n,0);
 assert.equal((await entry(key)).state,'stored');assert.ok(objects.has(key));
 await run('DROP TRIGGER fail_queue');
 const del=raw.delete;
 raw.delete=async()=>{throw Error('offline')};
 assert.equal((await review(env,actor,decision)).cleanupPending,true);
 assert.equal((await entry(key)).state,'cleanup');
 assert.deepEqual(await usage(),before);
 await registration(env,user,proof);
 assert.equal((await usage()).bytes,before.bytes*2);
 raw.delete=del;
 await store.recover();
 assert.equal((await usage()).bytes,before.bytes);
 assert.equal(objects.size,1);assert.ok(!objects.has(key));
 assert.equal((await current()).stage,'submitted');
});

test('legacy proof repair supports removal and correction, protects stale submissions and counts storage',async t=>{
 const {review}=await import('../dist/services/reviewService.js');
 const {hash}=await import('../dist/services/eventService.js');
 const {registration}=await import('../dist/services/registrationService.js');
 for(const kind of ['missing','unlinked','absent']){
  const {db,store,objects,run,entry,usage,raw}=await fixture(t,true);
  const env={BUCKET:store,DB:db,GENESIS_APPLICATION_KEY:'a'.repeat(64)};
  const user={userId:'lead',email:'lead@example.test'};
  const people=[user.email,'member@example.test'].map((email,i)=>({email,name:'Member '+i,phone:'987654321'+i,college:'Test campus'}));
  const {id}=await (await registration(env,user,{op:'apply',name:'Old Team',domain:'AI & ML',people:JSON.stringify(people),consent:'yes'})).json();
  const proof={op:'pay',id,utr:'DEMO123456',file:new File([proofPng],'demo.png',{type:'image/png'})};
  await registration(env,user,proof);
  const [key]=objects.keys();
  const current=()=>db.prepare('SELECT stage,payload FROM applications WHERE id=?').bind(id).first();
  const decision={id,op:kind==='missing'?'rejectReceipt':'removeRegistration',confirmed:true,reason:'New proof',revision:await hash((await current()).payload)};
  if(kind==='unlinked')await run('UPDATE r2_objects SET application=NULL WHERE object_key=?',key);
  else await run('DELETE FROM r2_objects WHERE object_key=?',key);
  if(kind==='absent')objects.delete(key);
  const head=raw.head;
  raw.head=async()=>{throw Error('offline')};
  await assert.rejects(review(env,'owner',decision),/offline/);
  assert.equal((await current()).stage,'submitted');
  raw.head=head;
  assert.ok((await review(env,'owner',decision)).saved);
  assert.equal(await entry(key),null);
  assert.equal(objects.size,0);
  assert.equal((await usage()).bytes,0);
  if(kind==='missing'){
   assert.equal((await current()).stage,'payment');
   await registration(env,user,proof);
   await assert.rejects(review(env,'owner',decision),err=>err.status===409);
   assert.equal(objects.size,1);
  }else assert.equal(await current(),null);
 }
});
