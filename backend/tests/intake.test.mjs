import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
import {createApp} from '../dist/routes/index.js';
import {createDatabase,ensureMigrations} from '../dist/services/dbService.js';
import {createR2Storage} from '../dist/services/storageService.js';
import worker from '../dist/worker.js';
import {deliver} from '../dist/services/confirmationService.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR7sAAAAASUVORK5CYII=','base64');
const origin='https://event.example.test';
const sendLog=[];
async function exercise(handler,env){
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
 const entry={name:'Team One',domain:'AI & ML',people:JSON.stringify(members),consent:'yes'};
 assert.ok((await ok(await call('/api/health'))).ok);
 assert.equal((await staff('')).status,401);
 const owner=await login(env.GENESIS_OWNER),user=await login(lead),reg=await login('registration@example.test'),sponsor=await login('partner@example.test');
 const signIn=await ok(await desk(user,'registration'));
 assert.equal(signIn.email,lead);
 assert.equal(signIn.leadName,'Aya K');
 assert.equal((await ok(await desk(reg,'registration'))).leadName,'');
 assert.equal((await staff(user)).status,403);
 assert.equal((await desk(user,'overview')).status,403);
 assert.equal((await desk('', 'apply',entry)).status,401);
 assert.equal((await desk(user,'apply',{...entry,id0:'unwanted'})).status,400);
 assert.equal((await desk(user,'apply',{...entry,people:'[]'})).status,400);
 for(const [email,role] of [['registration@example.test','registration'],['partner@example.test','partners']]){
  await ok(await staff(owner,'grant',{section:'access',role,email}));
 }
 assert.equal((await staff(reg,'list',{section:'partners'})).status,403);
 assert.equal((await staff(sponsor,'export',{section:'registrations'})).status,403);
 assert.equal((await staff(reg,'grant',{section:'access',email:lead,role:'technical'})).status,403);
 assert.equal((await staff(owner,'revoke',{section:'access',email:env.GENESIS_OWNER})).status,400);
 const app=await ok(await desk(user,'apply',entry));
 const id=app.id;
 assert.equal(app.stage,'payment');assert.equal(app.bank.demo,true);
 assert.equal((await desk(user,'apply',entry)).status,409);
 assert.equal((await ok(await desk(user,'registration'))).stage,'payment');
 assert.equal((await staff(reg,'confirm',{id})).status,409);
 const upload=async(data,cookie=user)=>{
  const f=new FormData();f.set('op','pay');f.set('id',id);
  f.set('file',new Blob([data],{type:'image/png'}),'sample.png');
  return call('/api/desk',f,cookie);
 };
 assert.equal((await upload('not an image')).status,400);
 assert.equal((await upload(png,sponsor)).status,409);
 assert.equal((await ok(await upload(png))).stage,'submitted');
 assert.equal((await upload(png)).status,409);
 assert.equal((await staff(sponsor,'receipt',{id})).status,403);
 const saved=await ok(await staff(reg));assert.equal(saved.items[0].people.length,2);assert.equal(saved.items[0].reference,undefined);
 assert.ok(!('partners' in saved.totals));
 assert.deepEqual(Buffer.from(await (await staff(reg,'receipt',{id})).arrayBuffer()),png);
 const row=await env.DB.prepare('SELECT payload FROM applications WHERE id=?').bind(id).first();
 assert.ok(!row.payload.includes(lead));
 const b={name:'Sponsor One',phone:'',email:'s@example.test',org:'=1+1',message:'<script>hello</script> & more',interest:'Title sponsor',requestId:crypto.randomUUID()};
 assert.equal((await call('/api/partner',b,'',{origin:'https://elsewhere.test'})).status,403);
 assert.equal((await call('/api/partner',{...b,email:'no'})).status,400);
 const inquiry=await ok(await call('/api/partner',b));assert.equal((await ok(await call('/api/partner',b))).id,inquiry.id);
 const p=await ok(await staff(sponsor));assert.equal(p.items.length,1);assert.equal(p.items[0].org,b.org);assert.ok(!('registrations' in p.totals));
 const results=await Promise.all([staff(reg,'confirm',{id}),staff(owner,'confirm',{id})]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const confirmed=await ok(await desk(user,'registration'));assert.match(confirmed.code,/^GEN-[A-F0-9]{16}$/);
 assert.equal(sendLog.length,0);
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
 const entry2={...entry,name:'Team Two',people:JSON.stringify([{...members[0],email:'partner@example.test'},members[1]])};
 const second=await ok(await desk(sponsor,'apply',entry2));
 const f=new FormData();for(const [k,v] of Object.entries({op:'pay',id:second.id,utr:'DEMO111111'}))f.set(k,v);
 f.set('file',new Blob([png],{type:'image/png'}),'test.png');await ok(await call('/api/desk',f,sponsor));
 await ok(await staff(owner,'confirm',{id:second.id}));
 assert.equal(sendLog.length,5);
 for(const [cookie,section] of [[sponsor,'partners'],[reg,'registrations'],[reg,'transactions'],[owner,'transactions']]){
  const response=await staff(cookie,'export',{section});
  assert.equal(response.status,200);const bytes=new Uint8Array(await response.arrayBuffer());
  const sheet=strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']);
  assert.ok(sheet.includes(section==='partners'?'=1+1':'DEMO111111'));assert.ok(!sheet.includes('<f>'));
  if(section==='transactions')assert.ok(sheet.includes('Payment status'));
  if(process.env.SAVE_TEST_XLSX)await writeFile(join(process.env.SAVE_TEST_XLSX,section+'.xlsx'),bytes);
 }
 // Verify dedicated transactions role + overview RBAC isolation
 const finance=await login('finance@example.test');
 await ok(await staff(owner,'grant',{section:'access',role:'transactions',email:'finance@example.test'}));
 const txList=await ok(await staff(finance,'list',{section:'transactions'}));
 assert.equal(txList.items.length,2);
 assert.equal((await staff(finance,'list',{section:'registrations'})).status,403);
 assert.equal((await staff(finance,'list',{section:'partners'})).status,403);
 assert.equal((await staff(sponsor,'list',{section:'transactions'})).status,403);
 const sponsorOv=await ok(await staff(sponsor,'list',{section:'overview'}));
 assert.equal(sponsorOv.totals.partners,1);
 assert.ok(!('registrations' in sponsorOv.totals));
 const ownerOv=await ok(await staff(owner,'list',{section:'overview'}));
 assert.equal(ownerOv.totals.registrations,2);
 assert.equal(ownerOv.totals.partners,1);
 assert.ok(ownerOv.totals.staff>=4);
 await ok(await staff(owner,'revoke',{section:'access',email:'finance@example.test'}));
 assert.equal((await staff(finance,'list',{section:'transactions'})).status,403);
 await ok(await staff(owner,'revoke',{section:'access',email:'registration@example.test'}));
 assert.equal((await staff(reg)).status,403);
}
for(const kind of ['node','worker']){
 test(kind+' v1 registration, RBAC, private upload, partner, XLSX, confirmation, retry',async t=>{
  sendLog.length=0;
  const orig=globalThis.fetch;
  const env={GENESIS_OWNER:'admin@example.test',GENESIS_APPLICATION_KEY:randomBytes(32).toString('hex'),GENESIS_ORIGIN:origin,
    AUTH_SECRET:randomBytes(32).toString('hex'),AUTH_GOOGLE_ID:'test',AUTH_GOOGLE_SECRET:'test',GENESIS_MAIL_MODE:'preview'};
  let handler;
  if(kind==='node'){
   const tmp=await mkdtemp(join(tmpdir(),'genesis-v1-'));
   const {db,client}=createDatabase('file:'+join(tmp,'fixture.db'));t.after(async()=>{client.close();await rm(tmp,{recursive:true,force:true})});
   await ensureMigrations(client,join(root,'drizzle'));await ensureMigrations(client,join(root,'drizzle'));
   const {bucket}=createR2Storage({localDir:join(tmp,'objects')});
   env.DB=db;env.BUCKET=bucket;
   const api=createApp({db,bucket,env,storageMode:'local',authConfig:{origin,secret:env.AUTH_SECRET,clientId:'test',clientSecret:'test'}});
   handler=req=>api.fetch(req);
  }else{
   const {getPlatformProxy}=await import('wrangler');
   const proxy=await getPlatformProxy({configPath:join(root,'wrangler.jsonc'),persist:false});
   t.after(()=>proxy.dispose());env.DB=proxy.env.DB;env.BUCKET=proxy.env.BUCKET;
   for(const f of (await readdir(join(root,'drizzle'))).filter(f=>f.endsWith('.sql')).sort()){
    const sql=await readFile(join(root,'drizzle',f),'utf8');
    await env.DB.batch(sql.split('--> statement-breakpoint').map(x=>env.DB.prepare(x.trim())));
   }
   handler=req=>worker.fetch(req,env);
  }
  t.after(()=>{globalThis.fetch=orig});
  globalThis.fetch=async(url,opts)=>{
   if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:opts.body.get('code')});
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
 });
}
