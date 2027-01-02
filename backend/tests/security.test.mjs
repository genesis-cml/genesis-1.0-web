import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {createDatabase,ensureMigrations} from '../dist/services/dbService.js';
import {localStorage} from '../dist/services/storageService.js';
import {createApp} from '../dist/routes/index.js';
import {charge,verifyChallenge} from '../dist/services/shields.js';
import {validateProof} from '../dist/services/proofImage.js';
import {applicationVault,hash} from '../dist/services/eventService.js';
import {registration} from '../dist/services/registrationService.js';
import {confirm} from '../dist/services/confirmationService.js';
import {maintain} from '../dist/services/maintenance.js';
import {encrypt,recover} from '../backup.mjs';
import middleware from '../../frontend/middleware.js';
import worker from '../dist/worker.js';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64');
const file=()=>new File([png],'demo.png',{type:'image/png'});
const origin='https://local.example.test';
const hex=()=>randomBytes(32).toString('hex');
const reject=status=>e=>e instanceof Response&&e.status===status;
async function fixture(t){
 const tmp=await mkdtemp(join(tmpdir(),'genesis-safety-'));
 const {db,client}=createDatabase('file:'+join(tmp,'local.db'));
 t.after(async()=>{client.close();await rm(tmp,{recursive:true,force:true})});
 await ensureMigrations(client,fileURLToPath(new URL('../drizzle/',import.meta.url)));
 await db.prepare('UPDATE v1_registration_control SET is_open=1').run();
 const store=localStorage(db,join(tmp,'private'));
 const authConfig={origin,secret:hex(),clientId:'fixture',clientSecret:'local'};
 const env={DB:db,BUCKET:store,GENESIS_ORIGIN:origin,GENESIS_OWNER:'owner@example.test',
  GENESIS_APPLICATION_KEY:hex(),TURNSTILE_SITE_KEY:'public-fixture',TURNSTILE_SECRET_KEY:'secret-fixture'};
 const app=createApp({db,storage:store,env,authConfig,storageMode:'local'});
 return {tmp,db,store,env,app,secret:authConfig.secret};
}
async function enroll(env,num,count=2,domain='AI & ML'){
 const user={userId:'user'+num,email:'person'+num+'@example.test'};
 const people=Array.from({length:count},(_,i)=>({name:'Student '+i,college:'College & Institute',
  email:i?'mate'+i+'@example.test':user.email,phone:'998888666'+i}));
 const entry={op:'apply',name:"O'Brien team "+num,people:JSON.stringify(people),domain,consent:'yes'};
 const {id}=await (await registration(env,user,entry)).json();
 return {id,user,entry,pay:utr=>registration(env,user,{op:'pay',file:file(),utr,id})};
}

test('account, partner, export and admin budgets are atomic, scoped and expire',async t=>{
 const {db,secret}=await fixture(t);
 for(const [scope,max,seconds] of [['partner',3,600],['apply',5,600],['status',30,60],['email',10,60],
  ['export',5,60],['change',30,60],['proof',15,60],['code',12,60],['read',90,60]]){
  const attempts=await Promise.allSettled(Array.from({length:max+2},()=>charge(db,secret,scope,'user@example.test')));
  const denied=attempts.filter(x=>x.status==='rejected');
  assert.equal(denied.length,2,scope);
  for(const r of denied){
   assert.equal(r.reason.status,429);
   assert.equal(r.reason.headers.get('Retry-After'),String(seconds));
  }
  await charge(db,secret,scope,'other@example.test');
 }
 const {results}=await db.prepare('SELECT scope,times FROM v1_budgets').all();
 assert.equal(results.length,18);assert.ok(!JSON.stringify(results).includes('@'));
 await db.prepare("UPDATE v1_budgets SET times='[1,2,3]'").run();
 await charge(db,secret,'partner','user@example.test');
 await maintain(db,hex(),Date.now()+700000);
 assert.equal((await db.prepare('SELECT count(*) n FROM v1_budgets').first()).n,0);
});

test('Turnstile enforces exact hostname, action, response, failure and localhost boundaries',async t=>{
 const {env}=await fixture(t);
 const original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original});
 let calls=0,reply={success:true,action:'partner',hostname:new URL(origin).hostname};
 globalThis.fetch=async(url,opts)=>{
  calls++;assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(opts.body.get('secret'),env.TURNSTILE_SECRET_KEY);
  assert.equal(opts.body.get('response'),'fixture');return Response.json(reply);
 };
 for(const token of ['',null,'a'.repeat(2049)])await assert.rejects(verifyChallenge(env,'partner',token),reject(403));
 assert.equal(calls,0);
 await verifyChallenge(env,'partner','fixture');
 await assert.rejects(verifyChallenge(env,'registration','fixture'),reject(403));
 reply.hostname='other.example.test';
 await assert.rejects(verifyChallenge(env,'partner','fixture'),reject(403));
 reply={success:false,action:'partner',hostname:new URL(origin).hostname};
 await assert.rejects(verifyChallenge(env,'partner','fixture'),reject(403));
 globalThis.fetch=async()=>{throw Error('mock offline')};
 await assert.rejects(verifyChallenge(env,'partner','fixture'),reject(503));
 await assert.rejects(verifyChallenge({GENESIS_ORIGIN:origin},'registration',''),reject(503));
 await verifyChallenge({GENESIS_ORIGIN:'http://127.0.0.1:4173'},'partner','');
});

test('only same-origin JSON mutations are accepted and private responses stay uncached',async t=>{
 const {app}=await fixture(t);
 for(const route of ['partner','desk','organisers']){
  const post=(headers,body='{}')=>app.fetch(new Request(origin+'/api/'+route,{method:'POST',headers:{
   origin,'X-Genesis':route==='partner'?'partner':'desk','Content-Type':'application/json',...headers},body}));
  for(const h of [{origin:''},{origin:'https://other.example.test'},{'Sec-Fetch-Site':'cross-site'},{'X-Genesis':'wrong'}]){
   const res=await post(h);assert.equal(res.status,403);assert.match(res.headers.get('Cache-Control'),/no-store/);
  }
  assert.equal((await post({'Content-Type':'text/plain'})).status,415);
  assert.equal((await post({'Content-Type':'application/json-extra'})).status,415);
  assert.equal((await post({},JSON.stringify({message:'x'.repeat(30000)}))).status,413);
 }
 for(const path of ['/api/health','/api/challenge','/api/updates?fresh=1','/auth/google','/auth/callback','/api/absent']){
  const res=await app.fetch(new Request(origin+path));
  assert.match(res.headers.get('Cache-Control'),/no-store/);
  assert.equal(res.headers.get('X-Content-Type-Options'),'nosniff');
  assert.equal(res.headers.get('Cross-Origin-Resource-Policy'),'same-origin');
 }
 const cached=await app.fetch(new Request(origin+'/api/updates'));
 assert.match(cached.headers.get('Cache-Control'),/max-age=60/);
 assert.match(cached.headers.get('Vercel-CDN-Cache-Control'),/s-maxage=300/);
 assert.deepEqual(Object.keys(await cached.json()),['notices']);
});

test('Vercel middleware overwrites client headers and only current signed routes reach Worker',async t=>{
 const prev=process.env.GENESIS_PROXY_SECRET;
 t.after(()=>{if(prev)process.env.GENESIS_PROXY_SECRET=prev;else delete process.env.GENESIS_PROXY_SECRET});
 delete process.env.GENESIS_PROXY_SECRET;
 const req=new Request(origin+'/api/challenge',{headers:{'x-genesis-proxy':'fake','x-genesis-client':'fake'}});
 assert.equal((await middleware(req)).status,503);
 const secret=process.env.GENESIS_PROXY_SECRET=hex();
 const env={GENESIS_PROXY_SECRET:secret,GENESIS_ORIGIN:origin,GENESIS_OWNER:'owner@example.test',
  DB:{},PRIVATE_FILES:{},GENESIS_APPLICATION_KEY:hex(),AUTH_SECRET:hex(),AUTH_GOOGLE_ID:'test',AUTH_GOOGLE_SECRET:'test',
  TURNSTILE_SITE_KEY:'public',TURNSTILE_SECRET_KEY:'private',INTAKE_LIMIT:{},ACCOUNT_LIMIT:{},NETWORK_LIMIT:{limit:async()=>({success:true})},PUBLIC_LIMIT:{limit:async()=>({success:true})}};
 const res=await middleware(req);
 assert.ok(!JSON.stringify([...res.headers]).includes(secret));
 for(const k of ['time','proxy','client'])req.headers.set('x-genesis-'+k,res.headers.get('x-middleware-request-x-genesis-'+k));
 assert.equal((await worker.fetch(req,env)).status,200);
 assert.equal((await worker.fetch(new Request(origin+'/api/health',{headers:req.headers}),env)).status,403);
 assert.equal((await worker.fetch(req,{...env,GENESIS_PROXY_SECRET:undefined})).status,503);
 assert.equal((await worker.fetch(req,{...env,PUBLIC_LIMIT:{limit:async()=>({success:false})}})).status,429);
 req.headers.set('x-genesis-time',String(Date.now()-90000));
 assert.equal((await worker.fetch(req,env)).status,403);
});

test('proofs enforce image structure, correct extensions, size, CRC and end of file',async()=>{
 assert.equal(await validateProof(file()),'image/png');
 const jpeg=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/wAALCAADAAMBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==','base64');
 assert.equal(await validateProof(new File([jpeg],'example.jpg',{type:'image/jpeg'})),'image/jpeg');
 const corrupt=Buffer.from(png);corrupt[43]^=1;
 for(const [data,name,type] of [[corrupt],[png.slice(0,-12)],[Buffer.concat([png,Buffer.from('extra')])],
  [png,'demo.jpg'],[png,'demo.png','image/jpeg'],[png,'demo.svg'],[Buffer.from([255,216,255,255,217]),'a.jpg','image/jpeg'],
  [jpeg.subarray(0,-3),'x.jpeg','image/jpeg'],[Buffer.alloc(16)]]){
  await assert.rejects(validateProof(new File([data],name||'a.png',{type:type||'image/png'})),reject(400));
 }
 await assert.rejects(validateProof(new File([Buffer.alloc(1900001)],'x.png',{type:'image/png'})),reject(413));
});

test('2, 3 and 4 person teams register, duplicate names and accounts never reserve another slot',async t=>{
 const {env,db}=await fixture(t);
 for(const n of [2,3,4]){
  const {entry,user}=await enroll(env,n,n);
  await assert.rejects(registration(env,user,entry),reject(409));
  await assert.rejects(registration(env,{...user,userId:'different'},entry),reject(409));
 }
 assert.equal((await db.prepare('SELECT count(*) n FROM applications').first()).n,3);
});

test('simultaneous cross-team UTRs have one winner, with no orphan file or plaintext reference',async t=>{
 const {env,db}=await fixture(t);
 const a=await enroll(env,1),b=await enroll(env,2);
 const attempts=await Promise.allSettled([a.pay(' Demo00012345 '),b.pay('DEMO00012345')]);
 assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(attempts.find(r=>r.status==='rejected').reason.status,409);
 const winner=await db.prepare("SELECT id,utrKey FROM applications WHERE stage='submitted'").first();
 assert.match(winner.utrKey,/^v2:[a-f0-9]{64}$/);
 assert.equal((await db.prepare('SELECT count(*) n FROM r2_objects').first()).n,1);
 const loser=winner.id===a.id?b:a;
 await db.prepare('UPDATE applications SET utrKey=? WHERE id=?').bind(await hash(winner.id+':DEMO00012345'),winner.id).run();
 await assert.rejects(loser.pay('Demo00012345'),reject(409));
 await assert.rejects(loser.pay(''),reject(400));
 await loser.pay('DEMO00012346');
});

test('retention removes only expired confirmed proof, preserves team code, queues safe storage deletion',async t=>{
 const {env,db,store}=await fixture(t);
 const a=await enroll(env,1),b=await enroll(env,2);
 await a.pay('SAMPLE12345');await b.pay('SAMPLE12346');
 const first=()=>db.prepare('SELECT id,payload FROM applications WHERE id=?').bind(a.id).first();
 const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 await confirm(env,a.id,'owner@example.test',await hash((await first()).payload));
 const team=await vault.open(await first()),key=team.receipt.key;
 const expires=(await db.prepare('SELECT expires FROM v1_proof_retention WHERE application=?').bind(a.id).first()).expires;
 assert.equal(expires-team.confirmed,30*86400000);
 await maintain(db,env.GENESIS_APPLICATION_KEY,expires-1);
 assert.ok((await vault.open(await first())).receipt);
 await maintain(db,env.GENESIS_APPLICATION_KEY,expires);
 const after=await vault.open(await first());
 assert.equal(after.code,team.code);assert.equal(after.receipt,undefined);
 assert.equal((await db.prepare('SELECT state FROM r2_objects WHERE object_key=?').bind(key).first()).state,'cleanup');
 await store.recover();await store.recover();
 assert.equal(await store.get(key),null);
 assert.equal((await db.prepare('SELECT state FROM r2_objects WHERE application=?').bind(b.id).first()).state,'stored');
 assert.equal((await db.prepare('SELECT count(*) n FROM v1_proof_retention').first()).n,0);
});

test('encrypted backup restores locally, drops sessions and refuses corrupt, incorrect-key or existing destinations',async t=>{
 const {tmp}=await fixture(t);
 const before=process.env.GENESIS_BACKUP_KEY;
 t.after(()=>{if(before)process.env.GENESIS_BACKUP_KEY=before;else delete process.env.GENESIS_BACKUP_KEY});
 const key=process.env.GENESIS_BACKUP_KEY=hex();
 const sample=Buffer.from("CREATE TABLE applications(name);INSERT INTO applications VALUES('example only');CREATE TABLE v1_staff(id);CREATE TABLE r2_quota(id);CREATE TABLE partner_enquiries(id);CREATE TABLE v1_sessions(id);INSERT INTO v1_sessions VALUES('old');");
 const backup=join(tmp,'copy.gdbk'),dest=join(tmp,'restore.db');
 await writeFile(backup,encrypt(sample));
 assert.equal((await readFile(backup)).includes('example only'),false);
 await recover(backup);await recover(backup,dest);
 const {DatabaseSync}=await import('node:sqlite');
 const restored=new DatabaseSync(dest,{readOnly:true});
 assert.equal(restored.prepare('SELECT name FROM applications').get().name,'example only');
 assert.equal(restored.prepare('SELECT count(*) n FROM v1_sessions').get().n,0);
 restored.close();
 await assert.rejects(recover(backup,dest),{code:'EEXIST'});
 process.env.GENESIS_BACKUP_KEY=hex();await assert.rejects(recover(backup));
 process.env.GENESIS_BACKUP_KEY=key;
 const tampered=await readFile(backup);tampered[tampered.length-1]^=1;
 await writeFile(backup,tampered);await assert.rejects(recover(backup));
});


test('400 simulated homepages reuse fresh announcements across navigation and refresh on demand',async()=>{
 const {runInNewContext}=await import('node:vm');
 const code=await readFile(new URL('../../frontend/src/scripts/crew.js',import.meta.url),'utf8');
 const poll=code.slice(code.indexOf(' let homeVisible=false'),code.indexOf(' renderCrew(crew);'));
 assert.match(poll,/genesisrefresh/);
 let now=0,requests=0,forced=0;
 const clients=[];
 for(let i=0;i<400;i++){
  let observe,visible,refresh,tick;
  const document={hidden:false,addEventListener:(event,handler)=>{visible=handler}};
  runInNewContext(poll,{document,el:()=>({}),window:{addEventListener:(event,handler)=>{refresh=handler}},
   IntersectionObserver:class{constructor(f){observe=x=>f([{isIntersecting:x}])}observe(){}},
   AbortSignal,Date:{now:()=>now},clearTimeout:()=>{tick=null},setTimeout:(fn,delay)=>{tick={fn,due:now+delay}},
   story:'',bulletins(){},fetch:async path=>{
    if(path==='/api/updates?fresh=1')forced++;
    else {assert.equal(path,'/api/updates');requests++}
    return {ok:true,json:async()=>({notices:[]})};
   }});
  clients.push({get tick(){return tick},observe,visible,refresh,document});
  observe(true);
 }
 const drain=()=>new Promise(r=>setImmediate(r));
 await drain();
 for(const c of clients){c.observe(false);c.observe(true)}
 await drain();assert.equal(requests,400);
 for(let i=1;i<12;i++){
  now+=300000;
  for(const c of clients){assert.equal(c.tick.due,now);c.tick.fn()}
  await drain();
 }
 assert.equal(requests,4800);
 const one=clients[0];one.refresh();await drain();assert.equal(forced,1);
 one.document.hidden=true;one.visible();assert.equal(one.tick,null);
 one.document.hidden=false;one.visible();await drain();assert.equal(requests,4800);
});

test('test and primary frontends ship the same proxy with no secret values in the browser build',async()=>{
 const resource=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
 assert.equal(await resource('frontend/middleware.js'),await resource('vercel-test/middleware.js'));
 const config=JSON.parse(await resource('frontend/vercel.base.json'));
 const headers=Object.fromEntries(config.headers[0].headers.map(x=>[x.key,x.value]));
 assert.match(headers['Content-Security-Policy'],/frame-ancestors 'none'/);
 assert.match(headers['Strict-Transport-Security'],/max-age=31536000/);
 for(const name of ['index','register','organisers','desk','privacy','404']){
  const html=await resource('frontend/dist/'+name+'.html');
  assert.doesNotMatch(html,/GENESIS_PROXY_SECRET|TURNSTILE_SECRET_KEY|unsafe-eval/);
  const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(policy.includes('https://challenges.cloudflare.com'),['index','register'].includes(name));
  if(['index','register','organisers','desk'].includes(name))assert.match(html,/src="\/security.js"/);
 }
});

test('domain codes advance independently and concurrent approvals never duplicate a number or mail job',async t=>{
 const {db,env}=await fixture(t),vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 const teams=[];
 const read=id=>db.prepare('SELECT id,payload FROM applications WHERE id=?').bind(id).first();
 for(const domain of ['Software Development','Cybersecurity','AI & ML','Software Development','Software Development']){
  const n=teams.length+1,team=await enroll(env,n,2,domain);
  await team.pay('SAMPLE1234'+n);
  const revision=await hash((await read(team.id)).payload);
  teams.push({
   approve:()=>confirm(env,team.id,env.GENESIS_OWNER,revision),
   code:async()=>(await vault.open(await read(team.id))).code
  });
 }
 const race=await Promise.allSettled([teams[0].approve(),teams[0].approve()]);
 assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
 assert.ok(reject(409)(race.find(r=>r.status==='rejected').reason));
 await Promise.all(teams.slice(1).map(team=>team.approve()));
 const codes=await Promise.all(teams.map(team=>team.code()));
 assert.deepEqual(codes.slice(0,3),['SD-01','CS-01','AIML-01']);
 assert.deepEqual(codes.slice(3).sort(),['SD-02','SD-03']);
 assert.equal((await db.prepare('SELECT COUNT(*) n FROM v1_mail').first()).n,10);
});
