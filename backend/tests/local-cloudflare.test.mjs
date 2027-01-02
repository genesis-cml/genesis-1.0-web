import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {openLocalCloudflare,localSettings} from '../dist/services/localCloudflare.js';
import {demoTurnstile,verifyChallenge} from '../dist/services/shields.js';
import {registration} from '../dist/services/registrationService.js';
import {applicationVault} from '../dist/services/eventService.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const origin='http://127.0.0.1:8787';
test('Cloudflare dev binds to loopback and requires a complete matching key pair',()=>{
 assert.deepEqual(localSettings({}),{origin,port:8787,...demoTurnstile});
 for(const bad of ['https://event.example.test','http://0.0.0.0:8787','http://127.0.0.1:8787@other.test','http://127.0.0.1:99999']){
  assert.throws(()=>localSettings({GENESIS_ORIGIN:bad}));
 }
 assert.throws(()=>localSettings({TURNSTILE_SITE_KEY:'missing-secret'}));
 assert.throws(()=>localSettings({TURNSTILE_SITE_KEY:demoTurnstile.site,TURNSTILE_SECRET_KEY:'test'}));
});

test('example.com response is scoped to local Cloudflare test mode and successful Siteverify',async t=>{
 const original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original});
 const env={GENESIS_ORIGIN:origin,localTurnstileTest:true,TURNSTILE_SITE_KEY:demoTurnstile.site,TURNSTILE_SECRET_KEY:demoTurnstile.secret};
 const token='XXXX.DUMMY.TOKEN.XXXX';
 let success=true,hostname='example.com',calls=0;
 globalThis.fetch=async(url,opts)=>{
  assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(opts.body.get('response'),token);
  calls++;
  return Response.json({success,hostname});
 };
 await verifyChallenge(env,'partner',token);
 await verifyChallenge(env,'registration',token);
 await assert.rejects(verifyChallenge({...env,localTurnstileTest:false},'partner',token),r=>r.status===503);
 await assert.rejects(verifyChallenge({...env,GENESIS_ORIGIN:'https://site.example.test'},'partner',token),r=>r.status===503);
 assert.equal(calls,2);
 await assert.rejects(verifyChallenge({...env,TURNSTILE_SITE_KEY:'ordinary',TURNSTILE_SECRET_KEY:'separate'},'partner',token),r=>r.status===403);
 success=false;await assert.rejects(verifyChallenge(env,'partner',token),r=>r.status===403);
 success=true;hostname='other.example.test';await assert.rejects(verifyChallenge(env,'partner',token),r=>r.status===403);
});

test('local D1 and encrypted R2 survive a restart and leave registrations closed by default',async t=>{
 const state=await mkdtemp(join(tmpdir(),'genesis-dev-cf-'));
 let cf;
 t.after(async()=>{await cf?.dispose();await rm(state,{recursive:true,force:true})});
 cf=await openLocalCloudflare(root,state);
 const db=cf.db;
 assert.equal((await db.prepare('SELECT is_open FROM v1_registration_control').first()).is_open,0);
 await db.prepare('UPDATE v1_registration_control SET is_open=1').run();
 const secret=randomBytes(32).toString('hex');
 const env={DB:db,BUCKET:cf.storage,GENESIS_APPLICATION_KEY:secret};
 const user={userId:'fixture',email:'lead@example.test'};
 const people=[{name:'Test A',email:user.email,phone:'9876543210',college:'Demo Campus'},
  {name:'Test B',email:'second@example.test',phone:'9876543211',college:'Demo Campus'}];
 const {id}=await (await registration(env,user,{op:'apply',name:'Example Team',domain:'AI & ML',people:JSON.stringify(people),consent:'yes'})).json();
 const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64');
 const payment=await registration(env,user,{op:'pay',id,utr:'DEMO123456',file:new File([image],'sample.png',{type:'image/png'})});
 assert.equal((await payment.json()).stage,'submitted');
 const migrations=(await db.prepare('SELECT count(*) n FROM _local_migrations').first()).n;
 assert.ok(migrations>=19);
 await cf.dispose();cf=null;
 cf=await openLocalCloudflare(root,state);
 assert.equal((await cf.db.prepare('SELECT count(*) n FROM _local_migrations').first()).n,migrations);
 const record=await cf.db.prepare('SELECT id,payload FROM applications WHERE id=?').bind(id).first();
 const vault=await applicationVault(secret);
 const {receipt}=await vault.open(record);
 const raw=await (await cf.storage.get(receipt.key)).arrayBuffer();
 assert.notDeepEqual(Buffer.from(raw),image);
 assert.deepEqual(Buffer.from(await vault.unlock(receipt.key,raw)),image);
});
