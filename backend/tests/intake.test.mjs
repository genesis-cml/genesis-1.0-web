import assert from 'node:assert/strict';
import {test} from 'node:test';
import {crc32} from 'node:zlib';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
import {createApp} from '../dist/routes/index.js';
import {createDatabase,ensureMigrations} from '../dist/services/dbService.js';
import {localStorage} from '../dist/services/storageService.js';
import {workerStorage} from '../dist/services/storageQuota.js';
import middleware from '../../frontend/middleware.js';
import worker from '../dist/worker.js';
import {deliver} from '../dist/services/confirmationService.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64');
function paddedPng(size){
 const extra=Buffer.alloc(size-png.length);
 extra.writeUInt32BE(extra.length-12);
 extra.write('tEXtDemo',4);
 extra.writeUInt32BE(crc32(extra.subarray(4,-4)),extra.length-4);
 return Buffer.concat([png.subarray(0,-12),extra,png.subarray(-12)]);
}
const origin='https://event.example.test';
const sendLog=[];
// Use all() for single rows in this probe because D1 first() omits metadata.
function monitor(db,m){
 return {async batch(stmts){
  const results=await db.batch(stmts.map(s=>s.statement()));
  for(const {meta} of results){
   m.queries++;m.reads+=meta.rows_read??0;m.writes+=meta.rows_written??0;
  }
  return results;
 },prepare(sql){
  let stmt=db.prepare(sql);
  async function run(method){
   const response=await stmt[method]();
   m.queries++;m.reads+=response.meta?.rows_read??0;m.writes+=response.meta?.rows_written??0;
   return response;
  }
  return {statement:()=>stmt,bind(...args){stmt=stmt.bind(...args);return this},run:()=>run('run'),all:()=>run('all'),
   first:async()=> (await run('all')).results[0]??null};
 }};
}
async function exercise(handler,env){
 const isWorker=!!env.UPLOAD_LIMIT;
 const call=async(path,b,cookie='',headers={})=>{
  const multi=b instanceof FormData;
  const request=new Request(origin+path,{method:b?'POST':'GET',headers:{cookie,origin,'X-Genesis':path==='/api/partner'?'partner':'desk',
    ...(!multi?{'Content-Type':'application/json'}:{}),...headers},body:b?(multi?b:JSON.stringify(b)):undefined});
  const r=await handler(request);
  assert.match(r.headers.get('Cache-Control')||'',/no-store/,path+' private caching');
  return r;
 };
 const ok=async r=>{const t=await r.text();assert.equal(r.status,200,t.slice(0,200));return JSON.parse(t)};
 async function login(email){
  const start=await call('/auth/google?callbackUrl=/register');
  assert.equal(new URL(start.headers.get('location')).searchParams.get('code_challenge_method'),'S256');
  const state=new URL(start.headers.get('location')).searchParams.get('state');
  const cb=await call('/auth/callback?code='+encodeURIComponent(email)+'&state='+state,null,start.headers.get('set-cookie').split(';')[0]);
  assert.equal(cb.status,302);
  const cookie=cb.headers.getSetCookie().find(s=>s.startsWith('genesis_session='));
  assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);
  return cookie.split(';')[0];
 }
 const lead='lead@example.test',members=[{name:'Aya K',college:'Example Institute',email:lead,phone:'9876543210'},
  {name:'Jaya B',college:'Example Two',email:'jaya@example.test',phone:'9876543211'}];
 const staff=(cookie,op='list',other={})=>call('/api/organisers',{op,...other},cookie);
 const desk=(cookie,op,other={})=>call('/api/desk',{op,...other},cookie);
 const entry={turnstileToken:'fixture-registration',name:'Team One',domain:'AI & ML',people:JSON.stringify(members),consent:'yes'};
 async function track(label,fn){
  const metrics={queries:0,reads:0,writes:0};
  const original=env.DB;
  env.DB=monitor(original,metrics);
  try{
   const response=await fn();
   if(isWorker)console.log(label,'D1 usage',metrics);
   assert.ok(metrics.queries<=50);
   return response;
  }finally{env.DB=original}
 }
 const files=env.PRIVATE_FILES;
 let calls=0;
 if(files)env.PRIVATE_FILES=new Proxy(files,{get(){calls++;throw Error('unexpected storage probe')}});
 const notices=await handler(new Request(origin+'/api/updates'));
 assert.equal(notices.status,200);
 assert.match(notices.headers.get('CDN-Cache-Control'),/s-maxage=300/);
 assert.equal((await call('/api/updates?fresh=1')).status,200);
 const challenge=await call('/api/challenge');
 assert.equal(challenge.headers.get('X-Frame-Options'),'DENY');
 assert.match(challenge.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
 assert.deepEqual(await challenge.json(),{siteKey:env.TURNSTILE_SITE_KEY});
 const health=await ok(await track('Health',()=>call('/api/health')));
 assert.ok(health.ok);assert.equal(health.storageReady,null);assert.equal(calls,0);
 if(files)env.PRIVATE_FILES=files;
 assert.equal((await staff('')).status,401);
 const owner=await login(env.GENESIS_OWNER),user=await login(lead);
 let reg=await login('registration@example.test'),sponsor=await login('partner@example.test');
 assert.equal((await desk(reg,'apply',{...entry,turnstileToken:''})).status,403);
 assert.equal((await desk(reg,'apply',{...entry,turnstileToken:'fixture-partner'})).status,403);
 if(isWorker){
  const accountLimit=env.ACCOUNT_LIMIT;
  const keys=[];
  env.ACCOUNT_LIMIT={limit:async({key})=>{keys.push(key);return {success:true}}};
  await desk(user,'registration');
  await desk(user,'registration');
  await desk(reg,'registration');
  assert.equal(keys.length,3);
  assert.equal(keys[0],keys[1]);
  assert.notEqual(keys[0],keys[2]);
  env.ACCOUNT_LIMIT={limit:async()=>({success:false})};
  assert.equal((await desk(user,'registration')).status,429);
  assert.equal((await desk('','registration')).status,200);
  env.ACCOUNT_LIMIT=accountLimit;
 }
 const signIn=await ok(await desk(user,'registration'));
 assert.equal(signIn.email,lead);
 assert.equal(signIn.registrationOpen,false);
 assert.equal(signIn.available,false);
 assert.equal((await ok(await desk('','registration'))).registrationOpen,false);
 const blocked=await desk(user,'apply',entry);
 assert.equal(blocked.status,403);
 assert.equal((await blocked.json()).error,'Registration opens soon');
 const overview=async cookie=>(await ok(await staff(cookie,'overview'))).summary.registrations;
 assert.equal((await overview(owner)).open,false);
 assert.equal((await overview(owner)).available,80);
 assert.equal(signIn.leadName,'Aya K');
 assert.equal((await ok(await desk(reg,'registration'))).leadName,'');
 assert.equal((await staff(user)).status,403);
 assert.equal((await staff(user,'session')).status,403);
 assert.deepEqual(await ok(await staff(owner,'session')),{actor:env.GENESIS_OWNER,role:'technical'});
 assert.equal((await desk(user,'overview')).status,403);
 assert.equal((await desk('', 'apply',entry)).status,401);
 assert.equal((await desk(user,'apply',{...entry,id0:'unwanted'})).status,400);
 assert.equal((await desk(user,'apply',{...entry,people:'[]'})).status,400);
 for(const [email,role] of [['registration@example.test','registration'],['partner@example.test','partners']]){
  await ok(await staff(owner,'grant',{section:'access',role,email}));
 }
 assert.equal((await staff(reg)).status,401);
 reg=await login('registration@example.test');sponsor=await login('partner@example.test');
 assert.equal((await staff(reg,'list',{section:'partners'})).status,403);
 assert.equal((await staff(sponsor,'export',{section:'registrations'})).status,403);
 assert.equal((await staff(reg,'grant',{section:'access',email:lead,role:'technical'})).status,403);
 assert.equal((await staff(owner,'revoke',{section:'access',email:env.GENESIS_OWNER})).status,400);
 const toggle=(cookie,open,revision)=>staff(cookie,'setRegistrationOpen',{section:'access',open,revision});
 assert.equal((await toggle('',true,0)).status,401);
 for(const cookie of [reg,sponsor,user])assert.equal((await toggle(cookie,true,0)).status,403);
 assert.equal((await toggle(owner,'yes',0)).status,400);
 assert.equal((await overview(reg)).open,false);
 const competingOpen=await Promise.all([toggle(owner,true,0),toggle(owner,true,0)]);
 assert.deepEqual(competingOpen.map(r=>r.status).sort(),[200,409]);
 assert.equal((await ok(await desk('','registration'))).registrationOpen,true);
 assert.equal((await ok(await desk(user,'registration'))).available,true);
 const app=await ok(await track('Apply',()=>desk(user,'apply',entry)));
 const id=app.id;
 assert.equal(app.stage,'payment');assert.equal(app.bank.demo,true);
 assert.equal((await desk(user,'apply',entry)).status,409);
 assert.equal((await ok(await desk(user,'registration'))).stage,'payment');
 assert.equal((await staff(reg,'confirm',{id})).status,409);
 // A stale form must not reserve a place after another organiser closes registration.
 const staleEntry={...entry,name:'Late Team',people:JSON.stringify([{...members[0],email:'partner@example.test'},members[1]])};
 assert.equal((await ok(await desk(sponsor,'registration'))).available,true);
 await ok(await toggle(owner,false,1));
 assert.equal((await toggle(owner,true,0)).status,409);
 assert.equal((await desk(sponsor,'apply',staleEntry)).status,403);
 assert.equal((await overview(reg)).available,79);
 assert.equal((await overview(owner)).open,false);
 assert.equal((await ok(await desk(user,'registration'))).stage,'payment');
 const upload=async(data,cookie=user,target=id,utr="001234567890")=>{
  const f=new FormData();f.set('op','pay');f.set('id',target);if(utr)f.set('utr',utr);
  f.set('file',new Blob([data],{type:'image/png'}),'sample.png');
  return call('/api/desk',f,cookie);
 };
 assert.equal((await upload('not an image')).status,400);
 assert.equal((await upload(png,sponsor)).status,409);
 const sql=q=>env.DB.prepare(q).run();
 assert.equal((await upload(png,'')).status,401);
 assert.equal((await upload(Buffer.alloc(1_900_001))).status,413);
 await sql('UPDATE r2_quota SET writes=10000');
 assert.match((await ok(await staff(owner,'overview'))).summary.storageWarning,/80%/);
 assert.equal((await ok(await staff(reg,'overview'))).summary.storageWarning,undefined);
 const unavailable=await upload(png);
 assert.equal(unavailable.status,503);assert.match((await unavailable.json()).error,/retry/i);
 await sql('UPDATE r2_quota SET writes=0');
 assert.equal((await ok(await desk(user,'registration'))).stage,'payment');
 assert.equal((await ok(await track('Payment',()=>upload(png)))).stage,'submitted');
 assert.equal((await upload(png)).status,409);
 const limited=await upload(png);
 assert.equal(limited.status,429);assert.equal(limited.headers.get('Retry-After'),'60');
 assert.equal((await upload(png,sponsor)).status,409);
 const stored=await env.DB.prepare('SELECT count(*) AS n,bytes,state FROM r2_objects').first();
 assert.equal(stored.n,1);assert.equal(stored.bytes,png.length+28);assert.equal(stored.state,'stored');
 await sql('UPDATE r2_quota SET reads=100000');
 assert.equal((await staff(reg,'receipt',{id})).status,503);
 await sql('UPDATE r2_quota SET reads=0');
 // Simulate an edge that always allows. The shared database must still
 // admit only five attempts, even from multiple concurrent requests.
 const edge=env.UPLOAD_LIMIT;
 const keys=[];
 env.UPLOAD_LIMIT={limit:async({key})=>{keys.push(key);return {success:true}}};
 const burst=await Promise.all(Array.from({length:6},()=>upload(png,reg)));
 assert.deepEqual(burst.map(r=>r.status).sort(),[409,409,409,409,409,429]);
 if(edge){
  assert.equal(keys.length,6);assert.equal(new Set(keys).size,1);
  env.UPLOAD_LIMIT={limit:async({key})=>{assert.notEqual(key,keys[0]);return {success:false}}};
  const denied=await upload(png,owner);
  assert.equal(denied.status,429);assert.equal(denied.headers.get('Retry-After'),'60');
 }
 env.UPLOAD_LIMIT=edge;
 await sql('UPDATE payment_attempts SET oldest=oldest-61');
 assert.equal((await upload(png,reg)).status,409);
 assert.equal((await staff(sponsor,'receipt',{id})).status,403);
 const saved=await ok(await track('Directory',()=>staff(reg,'list',{directory:true})));assert.equal(saved.items[0].people.length,2);assert.equal(saved.items[0].reference,"001234567890");
 assert.ok(!('partners' in saved.totals));
 const receiptResponse=await track('Receipt',()=>staff(reg,'receipt',{id}));
 assert.equal(receiptResponse.headers.get('content-disposition'),'attachment; filename="GENESIS-payment-proof.png"');
 assert.deepEqual(Buffer.from(await receiptResponse.arrayBuffer()),png);
 const row=await env.DB.prepare('SELECT payload FROM applications WHERE id=?').bind(id).first();
 assert.ok(!row.payload.includes(lead));
 const b={turnstileToken:'fixture-partner',name:'Sponsor One',phone:'',email:'s@example.test',org:'=1+1',message:'<script>hello</script> & more',interest:'Title sponsor',requestId:crypto.randomUUID()};
 assert.equal((await call('/api/partner',b,'',{origin:'https://elsewhere.test'})).status,403);
 assert.equal((await call('/api/partner',{...b,email:'no'})).status,400);
 assert.equal((await call('/api/partner',{...b,turnstileToken:''})).status,403);
 assert.equal((await call('/api/partner',{...b,turnstileToken:'fixture-registration'})).status,403);
 const inquiry=await ok(await call('/api/partner',b));assert.equal((await ok(await call('/api/partner',b))).id,inquiry.id);
 const reply={section:'partners',id:inquiry.id,message:'Thank you for your enquiry.',to:'ignore@example.test'};
 assert.equal((await staff(reg,'reply',reply)).status,403);
 assert.equal((await ok(await staff(sponsor,'reply',reply))).delivery,'preview');
 const hiddenUpdate={section:'access',message:'Hidden test',publish:false};
 await ok(await staff(owner,'saveUpdate',hiddenUpdate));
 const hiddenRow=(await ok(await staff(owner,'overview'))).summary.updates.find(x=>x.message===hiddenUpdate.message);
 await ok(await staff(owner,'deleteUpdate',{section:'access',id:hiddenRow.id,updated:hiddenRow.updated}));
 assert.equal((await staff(owner,'saveUpdate',{...hiddenUpdate,id:hiddenRow.id,updated:hiddenRow.updated})).status,409);
 const update={section:'access',id:'prize',updated:0};
 assert.equal((await staff(reg,'deleteUpdate',update)).status,403);
 assert.equal((await staff(owner,'deleteUpdate',{...update,updated:1})).status,409);
 await ok(await staff(owner,'deleteUpdate',update));
 assert.equal((await staff(owner,'deleteUpdate',update)).status,409);
 assert.ok(!(await ok(await staff(owner,'overview'))).summary.updates.some(x=>x.id==='prize'));
 const p=await ok(await staff(sponsor));assert.equal(p.items.length,1);assert.equal(p.items[0].org,b.org);assert.ok(!('registrations' in p.totals));
 const target=async id=>{
  const row=(await ok(await staff(reg))).items.find(item=>item.id===id);
  return {id,revision:row.revision};
 };
 assert.equal((await staff(reg,'teamCode',{id})).status,404);
 const firstReview={id,revision:saved.items[0].revision};
 const results=await Promise.all([staff(reg,'confirm',firstReview),staff(owner,'confirm',firstReview)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const confirmed=await ok(await desk(user,'registration'));assert.equal(confirmed.code,'AIML-01');
 assert.equal(sendLog.length,0);
 const listed=(await ok(await staff(reg))).items[0];
 assert.equal(listed.codePrefix,'AIML');assert.equal(listed.codeTail,undefined);
 assert.ok(!JSON.stringify(listed).includes(confirmed.code));
 assert.equal((await staff(sponsor,'teamCode',{id,section:'registrations'})).status,403);
 assert.equal((await ok(await staff(reg,'teamCode',{id}))).code,confirmed.code);
 assert.equal((await ok(await staff(reg))).items[0].people[0].delivery,'preview');
 env.GENESIS_MAIL_MODE='live';env.RESEND_API_KEY='fake';env.GENESIS_FROM='bot@example.test';
 await ok(await staff(reg,'retry',{id}));
 assert.equal(sendLog.length,2);
 assert.equal(sendLog[0].to.length,1);
 assert.ok(sendLog.every(m=>m.text.includes(confirmed.code)&&m.text.includes(origin+'/desk')));
 assert.deepEqual(new Set(sendLog.map(m=>m.to[0])),new Set(members.map(m=>m.email)));
 await env.DB.prepare('UPDATE v1_mail SET due=0 WHERE state=?').bind('pending').run();
 await deliver(env);
 assert.equal(sendLog.length,3);
 assert.equal(sendLog[2].key,sendLog[1].key);await deliver(env);assert.equal(sendLog.length,3);
 assert.equal((await overview(owner)).open,false);
 let tech=await login('tech@example.test');
 await ok(await staff(owner,'grant',{section:'access',role:'technical',email:'tech@example.test'}));
 assert.equal((await staff(tech)).status,401);
 tech=await login('tech@example.test');
 assert.equal((await ok(await staff(tech,'teamCode',{id}))).code,confirmed.code);
 const activity=cookie=>staff(cookie,'activity',{section:'access'});
 for(const cookie of [tech,reg,sponsor,user])assert.equal((await activity(cookie)).status,403);
 const log=await ok(await activity(owner));
 assert.ok(log.items.some(i=>i.action==='confirm'&&i.subject===entry.name));
 assert.ok(!JSON.stringify(log.items).includes(confirmed.code));
 await ok(await toggle(tech,true,2));
 assert.equal((await overview(reg)).open,true);
 const decisions=await env.DB.prepare("SELECT actor,action FROM v1_audit WHERE subject='registrations' AND action IN ('open registration','close registration') ORDER BY rowid").all();
 assert.deepEqual(decisions.results.map(r=>[r.actor,r.action]),[[env.GENESIS_OWNER,'open registration'],[env.GENESIS_OWNER,'close registration'],['tech@example.test','open registration']]);
 const entry2={...entry,name:'Team Two',people:JSON.stringify([{...members[0],email:'partner@example.test'},members[1]])};
 const second=await ok(await desk(sponsor,'apply',entry2));
 const f=new FormData();for(const [k,v] of Object.entries({op:'pay',id:second.id,utr:'DEMO111111'}))f.set(k,v);
 const large=paddedPng(1900000);
 f.set('file',new Blob([large],{type:'image/png'}),'test.png');
 await ok(await track('Maximum payment',()=>call('/api/desk',f,sponsor)));
 assert.deepEqual(Buffer.from(await (await staff(owner,'receipt',{id:second.id})).arrayBuffer()),large);
 await ok(await staff(owner,'confirm',await target(second.id)));
 assert.equal(sendLog.length,5);
 assert.equal((await ok(await staff(sponsor,'reply',reply))).delivery,'accepted');
 assert.deepEqual(sendLog.at(-1).to,[b.email]);
 assert.equal(sendLog.at(-1).text,reply.message);
 for(const [cookie,section] of [[sponsor,'partners'],[reg,'registrations']]){
  const response=await staff(cookie,'export',{section});
  assert.equal(response.status,200);const bytes=new Uint8Array(await response.arrayBuffer());
  const sheet=strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']);
  assert.ok(sheet.includes(section==='partners'?'=1+1':'DEMO111111'));assert.ok(!sheet.includes('<f>'));
  if(section==='registrations'){
   assert.ok(sheet.includes(confirmed.code));
   assert.ok(sheet.includes('>001234567890<'));
   assert.ok(sheet.includes('>Demo UTR / RRN<'));
   assert.equal(sheet.match(/AIML-0[12]/g)?.length,2);
   assert.ok(!sheet.includes(id.slice(0,10).toUpperCase()));
   assert.doesNotMatch(sheet,/>Reference</);
  }else{
   assert.ok(!sheet.includes(confirmed.code));
   assert.match(sheet,/>Reference</);
  }
  if(process.env.SAVE_TEST_XLSX)await writeFile(join(process.env.SAVE_TEST_XLSX,section+'.xlsx'),bytes);
 }
 // Review permissions and stale decisions on both runtimes.
 const reason='Please include the full reference.';
 const reject=(cookie,x)=>staff(cookie,'rejectReceipt',{...x,reason,notify:true});
 const remove=(cookie,x)=>staff(cookie,'removeRegistration',{...x,confirmed:true});
 const locked=await target(id);
 assert.equal((await remove(owner,locked)).status,409);
 assert.equal((await reject(reg,locked)).status,409);
 const email='retry@example.test',lead2=await login(email);
 const fresh={...entry,name:'New Team',people:JSON.stringify([{...members[0],email},members[1]])};
 const free=async()=> (await ok(await staff(reg,'overview'))).summary.registrations.available;
 const space=await free();
 const app3=await ok(await desk(lead2,'apply',fresh));
 const pending=await target(app3.id);
 assert.equal(await free(),space-1);
 assert.equal((await reject(reg,pending)).status,409);
 await ok(await upload(png,lead2,app3.id,'DEMO12345678'));
 const original=await target(app3.id);
 assert.equal((await remove(owner,pending)).status,409);
 for(const action of [reject,remove]){
  assert.equal((await action('',original)).status,401);
  assert.equal((await action(sponsor,original)).status,403);
  assert.equal((await action(lead2,original)).status,403);
 }
 assert.equal((await staff(reg,'removeRegistration',original)).status,400);
 for(const bad of ['   ','a'.repeat(301)])assert.equal((await staff(reg,'rejectReceipt',{...original,reason:bad})).status,400);
 const proofRow=()=>env.DB.prepare('SELECT object_key FROM r2_objects WHERE application=?').bind(app3.id).first();
 const old=await proofRow();
 // Simulate a pre-ledger upload while two reviewers race.
 await env.DB.prepare('DELETE FROM r2_objects WHERE object_key=?').bind(old.object_key).run();
 const race=async(...actions)=>assert.deepEqual((await Promise.all(actions)).map(r=>r.status).sort(),[200,409]);
 await race(reject(reg,original),reject(owner,original));
 assert.ok(!await proofRow());
 if(isWorker)assert.equal(await workerStorage(env).head(old.object_key),null);
 const returned=await ok(await desk(lead2,'registration'));
 assert.ok(sendLog.at(-1).text.includes(origin+'/register'));
 assert.ok(sendLog.at(-1).text.includes(reason));
 assert.equal(returned.stage,'payment');assert.equal(returned.correction,reason);
 assert.equal(await free(),space-1);
 assert.equal((await staff(reg,'receipt',original)).status,404);
 assert.equal((await ok(await staff(reg))).items.find(x=>x.id===app3.id).reference,undefined);
 assert.deepEqual(sendLog.at(-1).to,[email]);
 await ok(await upload(png,lead2,app3.id,'DEMO87654321'));
 const reviewedTeam=(await ok(await staff(reg))).items.find(x=>x.id===app3.id);
 assert.equal(reviewedTeam.reference,'DEMO87654321');
 assert.equal(reviewedTeam.stage,'submitted');
 assert.equal((await ok(await desk(lead2,'registration'))).correction,undefined);
 assert.notEqual((await proofRow()).object_key,old.object_key);
 for(const op of ['confirm','rejectReceipt','removeRegistration'])
  assert.equal((await staff(owner,op,{...original,reason,confirmed:true})).status,409);
 const replacement=await target(app3.id);
 assert.deepEqual((await ok(await staff(reg,'removed'))).items,[]);
 await race(remove(reg,replacement),remove(owner,replacement));
 assert.ok(!await proofRow());assert.equal(await free(),space);
 const audit=await env.DB.prepare('SELECT actor,action FROM v1_audit WHERE subject=?').bind(app3.id).all();
 assert.deepEqual(audit.results.map(x=>x.action).sort(),['deskEmail','rejectReceipt','removeRegistration']);
 assert.ok(audit.results.every(x=>[env.GENESIS_OWNER,'registration@example.test'].includes(x.actor)));
 const removalLog=await env.DB.prepare("SELECT id,actor,created FROM v1_audit WHERE subject=? AND action='removeRegistration'").bind(app3.id).first();
 const archive=await env.DB.prepare('SELECT * FROM v1_removed_registrations').all();
 assert.equal(archive.results.length,1);
 for(const value of [fresh.name,members[0].name,email,members[0].phone,removalLog.actor,'submitted',String(removalLog.created)])
  assert.ok(!JSON.stringify(archive.results).includes(value));
 const archived=await ok(await staff(reg,'removed'));
 assert.deepEqual(archived.items,[{id:removalLog.id,team:fresh.name,lead:members[0].name,email,phone:members[0].phone,
  stage:'submitted',restorable:true,removedBy:removalLog.actor,removedAt:removalLog.created}]);
 assert.equal((await staff('','removed')).status,401);
 for(const cookie of [lead2,sponsor])assert.equal((await staff(cookie,'removed')).status,403);
 assert.equal((await staff(owner,'removed',{section:'partners'})).status,403);
 assert.equal((await staff(reg,'removed',{before:-1})).status,400);
 const abandoned=await ok(await desk(lead2,'apply',fresh));
 await ok(await remove(reg,await target(abandoned.id)));
 assert.equal(await free(),space);
 const history=await ok(await staff(owner,'removed'));
 assert.deepEqual(history.items.map(x=>x.stage),['payment','submitted']);
 assert.deepEqual((await ok(await staff(reg,'removed',{before:2}))).items,archived.items);
 const competing=await ok(await desk(lead2,'apply',fresh));
 assert.equal((await upload(png,lead2,competing.id)).status,409);
 await ok(await upload(png,lead2,competing.id,'DEMO90008111'));
 const erase=(cookie,extra={})=>staff(cookie,'deleteRemoved',{id:removalLog.id,confirmed:true,...extra});
 assert.equal((await erase('')).status,401);
 for(const cookie of [sponsor,lead2])assert.equal((await erase(cookie)).status,403);
 assert.equal((await erase(owner,{section:'partners'})).status,403);
 for(const confirmed of [undefined,false,'true'])assert.equal((await erase(reg,{confirmed})).status,400);
 assert.equal((await erase(reg,{id:competing.id})).status,409);
 assert.deepEqual((await ok(await staff(reg,'removed'))).items,history.items);
 await race(erase(reg),erase(owner));
 assert.deepEqual((await ok(await staff(reg,'removed'))).items,[history.items[0]]);
 const events=await env.DB.prepare("SELECT * FROM v1_audit WHERE action='deleteRemoved'").all();
 assert.equal(events.results.length,1);
 const event=events.results[0];
 assert.equal(event.subject,removalLog.id);
 assert.ok([env.GENESIS_OWNER,'registration@example.test'].includes(event.actor));
 assert.ok(event.created>=removalLog.created);
 const afterDelete=await ok(await activity(owner));
 assert.ok(afterDelete.items.some(i=>i.action==='deleteRemoved'&&i.subject==='Record unavailable'));
 for(const value of [fresh.name,members[0].name,email,members[0].phone])assert.ok(!JSON.stringify(event).includes(value));
 await ok(await erase(reg,{id:history.items[0].id}));
 assert.deepEqual((await ok(await staff(owner,'removed'))).items,[]);
 assert.equal(await free(),space-1);
 assert.equal((await ok(await desk(lead2,'registration'))).stage,'submitted');
 const current=await target(competing.id);
 env.GENESIS_MAIL_MODE='preview';
 await race(staff(owner,'confirm',current),reject(reg,current));
 const outcome=await ok(await desk(lead2,'registration'));
 const kept=await env.DB.prepare('SELECT state FROM r2_objects WHERE application=?').bind(competing.id).first();
 assert.ok(outcome.stage==='confirmed'?kept?.state==='stored':outcome.stage==='payment'&&!kept);
 await ok(await staff(owner,'revoke',{section:'access',email:'registration@example.test'}));
 assert.equal((await staff(reg)).status,401);
 assert.equal((await staff(await login('registration@example.test'))).status,403);
 await env.DB.batch(Array.from({length:33},(_,i)=>env.DB.prepare('INSERT INTO v1_audit VALUES(?,?,?,?,?)').bind('roll'+i,env.GENESIS_OWNER,'rename','actor'+i,100)));
 const latestLog=await ok(await activity(owner));
 assert.equal((await env.DB.prepare('SELECT COUNT(*) n FROM v1_audit').first()).n,30);
 assert.equal(latestLog.items.length,30);
 assert.equal(latestLog.items[0].subject,'actor32');
 assert.equal(latestLog.items[29].subject,'actor3');
 await ok(await staff(owner,'editMember',{section:'access',role:'partners',name:'Former technical member',email:'tech@example.test'}));
 assert.equal((await staff(tech)).status,401);
 const limitedMember=await login('tech@example.test');
 assert.equal((await staff(limitedMember,'receipt',{section:'registrations',id})).status,403);
 assert.equal((await staff(limitedMember)).status,200);
 await env.DB.prepare("UPDATE v1_sessions SET expires=1 WHERE account=(SELECT account FROM v1_sessions ORDER BY rowid DESC LIMIT 1)").run();
 assert.equal((await staff(limitedMember)).status,401);
 assert.equal((await call('/auth/logout',null,owner)).status,404);
 assert.equal((await call('/auth/logout',{},owner,{'X-Genesis':'logout',origin:'https://other.test'})).status,403);
 assert.equal((await staff(owner,'overview')).status,200);
 assert.equal((await call('/auth/logout',{},owner,{'X-Genesis':'logout'})).status,200);
 assert.equal((await staff(owner,'overview')).status,401);
}
for(const kind of ['node','worker']){
 test(kind+' v1 registration, RBAC, private upload, partner, XLSX, confirmation, retry',async t=>{
  sendLog.length=0;
  const orig=globalThis.fetch;
  const env={TURNSTILE_SITE_KEY:'fixture-site',TURNSTILE_SECRET_KEY:'fixture-key',GENESIS_PROXY_SECRET:randomBytes(32).toString('hex'),GENESIS_OWNER:'admin@example.test',GENESIS_APPLICATION_KEY:randomBytes(32).toString('hex'),GENESIS_ORIGIN:origin,
    AUTH_SECRET:randomBytes(32).toString('hex'),AUTH_GOOGLE_ID:'test',AUTH_GOOGLE_SECRET:'test',GENESIS_MAIL_MODE:'preview'};
  let handler;
  if(kind==='node'){
   const tmp=await mkdtemp(join(tmpdir(),'genesis-v1-'));
   const {db,client}=createDatabase('file:'+join(tmp,'fixture.db'));
   await ensureMigrations(client,join(root,'drizzle'));await ensureMigrations(client,join(root,'drizzle'));
   t.after(async()=>{client.close();await rm(tmp,{recursive:true,force:true})});
   env.DB=db;
   handler=req=>createApp({db:env.DB,storage:localStorage(env.DB,join(tmp,'objects')),env,storageMode:'local',authConfig:{origin,secret:env.AUTH_SECRET,clientId:'test',clientSecret:'test'}}).fetch(req);
  }else{
   const {getPlatformProxy}=await import('wrangler');
   const proxy=await getPlatformProxy({configPath:join(root,'wrangler.jsonc'),persist:false,envFiles:[]});
   t.after(()=>proxy.dispose());env.DB=proxy.env.DB;env.PRIVATE_FILES=proxy.env.PRIVATE_FILES;env.UPLOAD_LIMIT=proxy.env.UPLOAD_LIMIT;
   const db=env.DB,folder='drizzle';
   for(const f of (await readdir(join(root,folder))).filter(f=>f.endsWith('.sql')).sort()){
    const sql=await readFile(join(root,folder,f),'utf8');
    await db.batch(sql.split('--> statement-breakpoint').map(x=>db.prepare(x.trim())));
   }
   env.ACCOUNT_LIMIT=proxy.env.ACCOUNT_LIMIT;env.NETWORK_LIMIT=proxy.env.NETWORK_LIMIT;
   env.INTAKE_LIMIT=proxy.env.INTAKE_LIMIT;env.PUBLIC_LIMIT=proxy.env.PUBLIC_LIMIT;
   const old=process.env.GENESIS_PROXY_SECRET;
   process.env.GENESIS_PROXY_SECRET=env.GENESIS_PROXY_SECRET;
   t.after(()=>{if(old)process.env.GENESIS_PROXY_SECRET=old;else delete process.env.GENESIS_PROXY_SECRET});
   const direct=new Request(origin+'/api/health');
   assert.equal((await worker.fetch(direct,env)).status,403);
   handler=async req=>{
    const res=await middleware(req);
    for(const name of ['x-genesis-client','x-genesis-proxy','x-genesis-time'])
     req.headers.set(name,res.headers.get('x-middleware-request-'+name));
    return worker.fetch(req,env);
   };
  }
  t.after(()=>{globalThis.fetch=orig});
  globalThis.fetch=async(url,opts)=>{
   if(url==='https://challenges.cloudflare.com/turnstile/v0/siteverify'){
    assert.equal(opts.body.get('secret'),env.TURNSTILE_SECRET_KEY);
    const response=opts.body.get('response');
    return Response.json({success:response.startsWith('fixture-'),action:response.slice(8),hostname:new URL(origin).hostname});
   }
   if(url==='https://oauth2.googleapis.com/token'){
    assert.ok(opts.body.get('code_verifier'));
    return Response.json({access_token:opts.body.get('code')});
   }
   if(url==='https://openidconnect.googleapis.com/v1/userinfo'){
    const address=opts.headers.Authorization.slice(7);return Response.json({sub:address,email:address,email_verified:true,name:address==='lead@example.test'?'  Aya  K ':undefined});
   }
   if(url==='https://api.resend.com/emails'){
    sendLog.push({...JSON.parse(opts.body),key:opts.headers['Idempotency-Key']});
    return sendLog.length===2?new Response('try later',{status:429}):Response.json({id:'receipt-'+sendLog.length});
   }
   throw Error('External network access disabled in tests');
  };
  await exercise(handler,env);
  if(kind==='worker'){
   const store=workerStorage(env);
   const db=env.DB;
   await db.prepare('UPDATE r2_quota SET writes=9999').run();
   const race=await Promise.allSettled(['first','second'].map(k=>store.put(k,Buffer.alloc(100))));
   assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
   const usage=()=>db.prepare('SELECT reads,writes,recovery_reads FROM r2_quota').first();
   const before=await usage();
   await worker.scheduled({},env);
   assert.deepEqual(await usage(),before);
   assert.equal(before.writes,10000);
  }
 });
}
