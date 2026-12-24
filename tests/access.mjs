// Exercise the actual server-rendered page, with fake identities and no production data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';
import ts from 'typescript';
import {accessFor} from '../lib/event.ts';
const text=path=>readFileSync(path,'utf8');
const route='app/access/[entry]/route.ts';
const src=ts.transpileModule(text(route),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const endpoint={};
let visitor=null;
const helpers={
 'cloudflare:workers':{env:{DB:{prepare:()=>({bind:mail=>({first:()=>({permission:{'scanner@example.test':'scanner','organiser@example.test':'organiser'}[mail]})})})},GENESIS_OWNER:'owner@example.test'}},
 '../../chatgpt-auth':{getChatGPTUser:()=>visitor,chatGPTSignInPath:back=>'/signin-with-chatgpt?return_to='+encodeURIComponent(back)},
 '../../../lib/event':{accessFor}
};
runInNewContext(src,{exports:endpoint,crypto,URL,Response,require:key=>{
 if(key in helpers)return helpers[key];
 if(key.match(/^\.\.\/\.\.\/\.\.\/backstage\/[\w-]+\.(js|html)\?raw$/))return {default:text(key.slice(9,-4))};
 throw Error('Unexpected module: '+key);
}});
const visit=(path='night-shift?mode=live')=>endpoint.GET(new Request('https://example.test/access/'+path));
assert.equal((await visit('other')).status,404);
for(const mode of ['','?mode=demo']){
 const res=await visit('night-shift'+mode);
 const html=await res.text();
 assert.equal(res.status,200);
 assert.match(res.headers.get('Content-Security-Policy'),/connect-src 'none'/);
 assert.equal(html.includes('const sampleDesk='),!!mode);
 assert.ok(html.includes('--accent:#2d2d2d')&&html.includes('--bronze:#8e735d'));
 if(mode){
  assert.match(html,/\.empty>\.link\{justify-self:center/);
  assert.match(html,/\.side button\[data-exit\]\{\s*grid-column:1\/-1/);
 }
 assert.equal(html.includes('id="staff-entry"'),!mode);
 assert.equal(html.includes('id="desk-loading"'),!!mode);
 assert.doesNotMatch(html,/owner@example.test|organiser@example.test|scanner@example.test/);
 const sources=Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g),m=>{
  const file=m[1].match(/src="([^"]+)"/);
  return file?text('public'+file[1]):m[2];
 });
 new Script(sources.join('\n;\n'));
}
// The footer exposes sample workspace access while live staff routes stay protected.
const front=text('homepage.html');
const venue=front.match(/<div class="destination">[\s\S]*?<\/div>/)[0];
assert.doesNotMatch(venue,/organiser-link/);
const support=front.slice(front.indexOf('<div class="support">'),front.indexOf('<div class="foot-end">'));
assert.match(support,/Help &amp; support[\s\S]*?<div class="help-groups">[\s\S]*?<a class="organiser-link" href="\/access\/organiser\?mode=demo" rel="nofollow">/);
assert.match(front,/href="\/desk" class="under full">Already registered\? Open team dashboard<\/a>/);
assert.match(front,/<div class="foot-end"><span>© 2027 GENESIS<\/span>/);
assert.equal(front.match(/href="\/access\//g)?.length,1);
assert.match(front.match(/<footer[\s\S]*?<\/footer>/)[0],/href="\/access\/organiser\?mode=demo" rel="nofollow"[\s\S]*Organiser demo/);
const gate=await visit('organiser');
assert.equal(gate.status,200);
assert.match(gate.headers.get('X-Robots-Tag'),/noindex/);
const gateHTML=await gate.text();
assert.match(gateHTML,/signin-with-chatgpt\?return_to=%2Faccess%2Forganiser/);
assert.match(gateHTML,/href="\/access\/night-shift\?mode=demo">Open sample demo/);
assert.doesNotMatch(gateHTML,/organiser@genesis.test|Registration requests|function camera/);
const sample=await visit('organiser?mode=demo');
assert.equal(sample.status,200);
assert.match(await sample.text(),/const sampleDesk=/);
assert.equal((await visit('organiser?mode=live')).status,302);
for(const name of ['visitor','scanner','organiser','owner']){
 visitor={userId:name,email:name+'@example.test'};
 const allowed=name==='owner'||name==='organiser';
 const login=await (await visit('organiser')).text();
 assert.equal(login.includes('id="staff-entry"'),allowed);
 assert.equal(login.includes(visitor.email),allowed);
 assert.match(login,/href="\/access\/night-shift\?mode=demo">Open sample demo/);
 assert.doesNotMatch(login,/organiser@genesis.test|Registration requests|function camera/);
 const page=await visit('organiser?mode=live');
 assert.equal(page.status,allowed?200:404);
 const body=await page.text();
 assert.equal(body.includes('async function overview('),allowed);
 assert.equal(body.includes('function camera('),allowed);
 assert.doesNotMatch(body,/Try demo|const sampleDesk=/);
}
visitor=null;
console.log('OK footer entry, verified organiser and owner roles, scanner isolation and sample demo link');
const anon=await visit();
assert.equal(anon.headers.get('location'),'/signin-with-chatgpt?return_to=%2Faccess%2Fnight-shift%3Fmode%3Dlive');
assert.equal(anon.status,302);assert.match(anon.headers.get('location'),/^\/signin-with-chatgpt/);
visitor={userId:'visitor',email:'other@example.test'};
const denied=await visit();
assert.equal(denied.status,404);assert.doesNotMatch(await denied.text(),/function camera|async function overview|const sampleDesk/);
for(const role of ['owner','organiser','scanner']){
 visitor={userId:role,email:role+'@example.test'};
 const login=await (await visit('night-shift')).text();
 assert.ok(login.includes('const registeredEmail="'+visitor.email+'"'));
 const res=await visit();
 assert.equal(res.status,200);assert.match(res.headers.get('Cache-Control'),/no-store/);
 const markup=await res.text();
 assert.match(markup,/id="desk-loading"/);
 assert.doesNotMatch(markup,/const sampleDesk=/);
 assert.match(markup,/function camera\(/);
 assert.ok(markup.includes('Scan participant ID'));
 assert.ok(markup.includes('Already recorded'));
 assert.equal(markup.includes('function directory('),role!=='scanner');
 assert.equal(markup.includes('round-grid'),role!=='scanner');
 assert.equal(markup.includes('async function overview('),role!=='scanner');
 assert.equal(markup.includes('Registration requests'),role!=='scanner');
 const scripts=Array.from(markup.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g),m=>{
  const url=m[1].match(/src="([^"]+)"/);
  if(url)return text('public'+url[1]);
  assert.ok(res.headers.get('Content-Security-Policy').includes('nonce-'+m[1].match(/nonce="([^"]+)"/)[1]));
  return m[2];
 });
 new Script(scripts.join('\n;\n'));
}
const audience=text('homepage.html')+text('desk.html')+['desk.js','crew.js','motion.js','desk-common.js','passes.js'].map(p=>text('public/'+p)).join('');
assert.doesNotMatch(audience,/night-shift|#staff|#scan|reader\.js|function camera\(|data-person=|getUserMedia\(/);
console.log('OK sign-in gate, denied visitor, separate role bundles, CSP and team-only navigation');

// Demo requests must stay in memory even when the live adapter is present.
const sandbox={structuredClone,URL,FormData,document:{documentElement:{dataset:{workspace:'demo'}},querySelector:()=>null},
 fetch(){throw Error('Unexpected network request')}};
const demo=runInNewContext(text('public/desk-common.js')+'\n'+text('backstage/demo.js')+'\nrequest',sandbox);
assert.equal((await demo('session')).isOwner,false);
const seed=await demo('overview');
assert.equal(seed.teams.length,2);
assert.equal(seed.applications.length,1);
const previewTeam=await demo('approve',{id:seed.applications[0].id});
assert.match(previewTeam.code,/^DEMO-/);
assert.equal((await demo('review')).requests.length,0);
assert.equal((await demo('release',{target:'all',brief:'Demo brief'})).count,3);
const team=await demo('team',previewTeam);
assert.equal(team.brief,'Demo brief');
const pass=team.members[0].pass;
assert.equal((await demo('stamp',{pass,kind:'lunch'})).duplicate,false);
assert.equal((await demo('stamp',{pass,kind:'lunch'})).duplicate,true);
assert.equal((await demo('scan',{pass})).logs.length,1);
await demo('cancel',previewTeam);
await assert.rejects(demo('scan',{pass}),/sample ID/);
await assert.rejects(demo('staff',{email:'test@example.test'}),/unavailable/);
assert.equal((await demo('overview')).teams.length,2);
console.log('OK demo approval, challenge, sample pass, duplicate prevention, cancellation and network isolation');
