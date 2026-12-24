// Run against the compiled worker after npm run build. All identities, bindings
// and database records live inside this process. No external requests.
import { registerHooks } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const db = new DatabaseSync(':memory:');
for (const file of readdirSync('drizzle').filter(s=>s.endsWith('.sql')).sort())
  db.exec(readFileSync('drizzle/'+file,'utf8'));
for (const role of ['scanner','organiser'])
  db.prepare('INSERT INTO staff(email,permission) VALUES(?,?)').run(role+'@example.test', role);
const env = {
  GENESIS_OWNER:'owner@example.test',
  DB:{prepare(sql) {
    const stmt=db.prepare(sql);
    return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}}};
  }}
};
globalThis.testWorkerBindings=env;
const bindingsModule='data:text/javascript,export const env=globalThis.testWorkerBindings';
registerHooks({resolve(name,context,next){
  if (name==='cloudflare:workers') return {url:bindingsModule,shortCircuit:true};
  return next(name,context);
}});
const {default:worker}=await import('../dist/server/index.js');
function send(path,role,operation) {
  const headers=role?{'oai-authenticated-user-id':'test-'+role,'oai-authenticated-user-email':role+'@example.test'}:{};
  const init=operation?{method:'POST',headers:{...headers,'Content-Type':'application/json','X-Genesis':'desk'},body:JSON.stringify({op:operation})}:{headers};
  return worker.fetch(new Request('https://example.test'+path,init),env,{props:{},waitUntil(){}});
}
const registration=await send('/register');
assert.equal(registration.status,200);
const booking=await registration.text();
assert.match(booking,/function drawTheme/);
assert.match(booking,/registration.js/);
assert.ok(!booking.includes('GENESIS_APPLICATION_KEY'));
assert.equal((await (await send('/api/desk',null,'registration')).json()).authenticated,false);
const publicHome=await (await send('/')).text();
const staffLink=publicHome.match(/<footer[\s\S]*?href="(\/access\/organiser\?mode=demo)"/)?.[1];
assert.equal(staffLink,'/access/organiser?mode=demo');
assert.equal((await send(staffLink)).status,200);
assert.match(await (await send(staffLink)).text(),/const sampleDesk=/);
const liveStaffLink='/access/organiser';
assert.equal((await send(liveStaffLink+'?mode=live')).status,302);
for(const role of [null,'visitor','scanner','organiser','owner']){
 const signIn=await send(liveStaffLink,role);
 const access=role==='owner'||role==='organiser';
 assert.equal(signIn.status,200);
 const content=await signIn.text();
 assert.match(content,/href="\/access\/night-shift\?mode=demo">Open sample demo/);
 assert.doesNotMatch(content,/organiser@genesis.test|function camera|Registration requests/);
 assert.equal(content.includes('id="registered-email"'),access);
 if(role){
  const response=await send(liveStaffLink+'?mode=live',role);
  assert.equal(response.status,access?200:404);
  assert.equal((await response.text()).includes('async function overview('),access);
 }
}
console.log('OK compiled home footer, protected live access and isolated sample demo link');
const entry='/access/night-shift',path=entry+'?mode=live';
const signIn=await send(entry);
assert.equal(signIn.status,200);
assert.match(await signIn.text(),/id="staff-entry"/);
const preview=await send(entry+'?mode=demo');
assert.equal(preview.status,200);
assert.match(preview.headers.get('Content-Security-Policy'),/connect-src 'none'/);
assert.match(await preview.text(),/const sampleDesk=/);
const api=(role,op)=>send('/api/desk',role,op);
const guest=await send(path);
assert.equal(guest.status,302);
assert.match(guest.headers.get('location'),/signin-with-chatgpt/);
assert.equal((await send('/access/other','owner')).status,404);
assert.equal((await send(path,'visitor')).status,404);
assert.equal((await api('visitor','overview')).status,403);
console.log('OK built staff route redirects guests and blocks unauthorised accounts');
for(const role of ['owner','organiser','scanner']){
  const page=await send(path,role);
  assert.equal(page.status,200);
  assert.match(page.headers.get('Content-Type'),/^text\/html/);
  assert.match(page.headers.get('Cache-Control'),/no-store/);
  const html=await page.text();
  const admin=role!=='scanner';
  assert.equal(html.includes('body.station{'),admin);
  assert.ok(html.includes('#8561dc3d') && html.includes('#15141bd6'), 'Graphite background and phone viewfinder');
  assert.equal(html.includes('#25252bda'),admin);
  assert.doesNotMatch(html,/url\(['"]?\/(?:mid|dawn|hood)\.webp/);
  assert.equal(html.includes('Registration requests'),admin);
  assert.match(html,/function camera\(/);
  const sources=Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g),m=>{
    const src=m[1].match(/src="(\/[\w.-]+)"/);
    if(src)return readFileSync('dist/client'+src[1],'utf8');
    const nonce=m[1].match(/nonce="(\w+)"/)[1];
    assert.ok(page.headers.get('Content-Security-Policy').includes("'nonce-"+nonce+"'"));
    return m[2];
  });
  new Script(sources.join('\n;\n'));
  const session=await (await api(role,'session')).json();
  assert.equal(session.admin,admin);
  assert.equal(session.isOwner,role==='owner');
  assert.equal(session.scanner,true);
  const overview=await api(role,'overview');
  assert.equal(overview.status,admin?200:403);
  if(admin) {
    const data=await overview.json();
    assert.equal(data.cap,80);
    assert.equal(data.staff.length,role==='owner'?2:0);
    assert.ok(Array.isArray(data.teams) && Array.isArray(data.applications));
  }
  console.log('OK compiled page and dashboard API for '+role);
}
db.exec('DELETE FROM staff');
assert.equal((await send(staffLink+'?mode=live','organiser')).status,404);
assert.equal((await send(path,'organiser')).status,404);
assert.equal((await send(path,'scanner')).status,404);
assert.equal((await api('organiser','overview')).status,403);
assert.equal((await send(path,'owner')).status,200);
for(const endpoint of ['/','/desk']){
  const res=await send(endpoint,'visitor');
  assert.equal(res.status,200);
  assert.doesNotMatch(await res.text(),/night-shift|Registration requests|function camera\(/);
}
console.log('OK role revocation and public/team route separation');
const home=await (await send('/')).text(),deskPage=await (await send('/desk')).text();
assert.ok(home.includes('<title>GENESIS 1.0 · GAT Bengaluru</title>'));
for(const html of [home,deskPage]){
 assert.match(html,/domains\.js/);
 assert.match(html,/reload/);
 assert.doesNotMatch(html,/The (Harbour|Observatory|Fortress)/);
 for(const [,asset] of html.matchAll(/(?:src|href)="\/?([\w.-]+\.(?:js|css|webp|svg|woff))(?:\?[^"]*)?"/g)){
   assert.ok(readFileSync('dist/client/'+asset).length,asset);
 }
}
const data=await api(null,'programme');
assert.equal(data.status,200);
assert.equal((await data.json()).notices.length,3);
console.log('OK built homepage, dashboard assets, refresh entry points and event programme');
db.close();
