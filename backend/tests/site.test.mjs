import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildLive} from '../../frontend/build.mjs';

const origin='https://event.example.test';
test('Search metadata, public links, privacy and static files',async t=>{
 const out=await mkdtemp(join(tmpdir(),'genesis-assets-'));
 t.after(()=>rm(out,{recursive:true,force:true}));
 const get=f=>readFile(join(out,f),'utf8');
 await buildLive(out,{origin,environment:'production'});
 const sitemap=await get('sitemap.xml'),robots=await get('robots.txt');
 assert.deepEqual(Array.from(sitemap.matchAll(/<loc>(.+?)<\/loc>/g),m=>m[1]),[origin+'/',origin+'/register']);
 assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
 assert.doesNotMatch(robots+sitemap,/organisers|desk/);
 const names=await readdir(out,{recursive:true});
 const files=new Set(names.map(s=>s.replaceAll('\\','/')));
 for(const f of names.filter(f=>/\.(?:css|html)$/.test(f))){
  const text=await get(f);
  const refs=f.endsWith('html')?text.matchAll(/(?:href|src)="([^"]+)"/g):text.matchAll(/url\(["']?([^"'()]+?)["']?\)/g);
  for(const [,src] of refs){
   const file=src.split(/[?#]/)[0].replace(/^\//,'');
   if(!file||file.includes(':')||file.startsWith('var(')||file.startsWith('auth/'))continue;
   assert.ok(files.has(file)||files.has(file+'.html'),f+' references missing asset '+file);
  }
  if(!f.endsWith('html'))continue;
  if(f!=='organisers.html')assert.doesNotMatch(text,/\/organisers\b/);
  assert.ok(text.includes('Content-Security-Policy'));
  for(const size of [16,32,48,64,192])assert.ok(text.includes('/genesis-tab-'+size+'.png'));
  if(f==='index.html'||f==='register.html'){
   assert.equal((text.match(/rel="canonical"/g)||[]).length,1);
   assert.equal((text.match(/name="description"/g)||[]).length,1);
   assert.ok(text.includes('content="index,follow'));
   assert.ok(text.includes('property="og:image" content="'+origin+'/lakeside.webp"'));
  }else assert.ok(text.includes('content="noindex'));
 }
 const manifest=JSON.parse(await get('organisers.webmanifest'));
 assert.equal(manifest.name,'GENESIS 1.0');
 assert.equal(manifest.short_name,'GENESIS 1.0');
 assert.equal(manifest.start_url,'/organisers');
 assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'&&icon.sizes==='512x512'));
 for(const icon of manifest.icons){
  const png=await readFile(join(out,new URL(icon.src,origin).pathname));
  assert.equal(png.readUInt32BE(1),0x504e470d);
  assert.equal(icon.sizes,png.readUInt32BE(16)+'x'+png.readUInt32BE(20));
 }
 const home=await get('index.html');
 const themeScript=Array.from(home.matchAll(/<script>([^]*?)<\/script>/g),m=>m[1]).find(code=>code.includes('syncIcons'));
 const root={dataset:{theme:'light'}};
 let change;
 const icons=[16,32,48,64,192].map(n=>({sizes:n+'x'+n,getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v}}));
 runInNewContext(themeScript,{document:{documentElement:root,querySelectorAll:()=>icons},
  MutationObserver:class{constructor(fn){change=fn}observe(){}}});
 for(const n of [16,32,48,64,192])assert.ok(files.has('genesis-day-'+n+'.png'));
 assert.deepEqual(icons.map(i=>i.href),[16,32,48,64,192].map(n=>"/genesis-day-"+n+".png?v=4"));
 root.dataset.theme='dark';change();
 assert.deepEqual(icons.map(i=>i.href),[16,32,48,64,192].map(n=>"/genesis-tab-"+n+".png?v=4"));
 const event=JSON.parse(home.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
 assert.equal(event.startDate,'2027-03-13');assert.equal(event.endDate,'2027-03-14');
 assert.match(home,/LIMITED/);
 assert.match(home,/action="\/api\/partner"/);assert.match(await get('motion.js'),/fetch\('\/api\/partner'/);
 assert.match(await get('registration.js'),/\['Team','Members','Payment'\]/);
 assert.match(await get('privacy.html'),/delete these records by 30 April 2027, or earlier on request/);
 assert.match(await get('privacy.html'),/removes a pending or confirmed registration, we keep an encrypted record/);
 assert.doesNotMatch(await get('registration.js'),/Sign in again at/);
 assert.doesNotMatch(await get('registration.js'),/college id|sampleDesk|id proof/i);
 for(const hidden of ['passes.js','desk.js','qr.js','worker-secrets.json','.env','wrangler.jsonc'])assert.ok(!files.has(hidden));
 for(const config of [{origin,environment:'preview'},{origin:'https://your-event.vercel.app',environment:'production'}]){
  await buildLive(out,config);
  assert.match(await get('robots.txt'),/Disallow: \/\n/);
  assert.doesNotMatch(await get('sitemap.xml'),/<loc>/);
  for(const page of ['index.html','register.html'])assert.match(await get(page),/content="noindex/);
 }
});

test('desk replies use the signed-in API and a preview without launching a mail client',async()=>{
 const js=await readFile(new URL('../../frontend/src/scripts/organisers.js',import.meta.url),'utf8');
 assert.doesNotMatch(js,/mailto:/);
 const helper=js.match(/function sendReply\([^]*?\n}/)[0];
 const data={live:false},preview={scrollIntoView(){}},requests=[];
 const send=runInNewContext('('+helper+')',{data,location:{origin},request:async body=>{requests.push(body);return {delivery:'accepted'}}});
 const action=send({section:'registrations',id:'test'},'lead@example.test');
 const form={elements:{message:{value:'Fix #42 & retry'}},querySelector:()=>({querySelector:()=>preview})};
 assert.equal(await action(form),false);
 assert.equal(requests.length,0);
 assert.ok(preview.textContent.includes('Fix #42 & retry'));
 assert.ok(preview.textContent.endsWith(origin+'/register'));
 data.live=true;
 await action(form);
 assert.equal(requests[0].op,'reply');
 assert.equal(requests[0].message,'Fix #42 & retry');
});

test('closed register page shows the closure notice and keeps returning lead sign-in',async()=>{
 const script=await readFile(new URL('../../frontend/src/scripts/registration.js',import.meta.url),'utf8');
 for(const authenticated of [false,true]){
  const desk={focus(){}},steps={replaceChildren(){}},logout={};
  await runInNewContext(script,{
   window:{addEventListener(){}},desk,scrollTo(){},E:String,glyph:()=>'',domains:[],
   $:selector=>selector==='#steps'?steps:logout,
   request:async()=>({authenticated,registrationOpen:false,available:true})
  });
  assert.match(desk.innerHTML,/<h2>Registration is currently closed<\/h2>/);
  assert.doesNotMatch(desk.innerHTML,/<form/);
  if(!authenticated)assert.match(desk.innerHTML,/auth\/google\?callbackUrl=\/register/);
  assert.equal(logout.hidden,!authenticated);
 }
});

test('submitted teams can refresh their status without signing in again',async()=>{
 const script=await readFile(new URL('../../frontend/src/scripts/registration.js',import.meta.url),'utf8');
 const desk={focus(){}},button={};
 let stage='submitted';
 await runInNewContext(script,{
  window:{addEventListener(){}},desk,scrollTo(){},E:String,glyph:()=>'',domains:[],
  $:selector=>selector==='#check-status'?button:{},
  request:async op=>{
   assert.equal(op,'registration');
   return {authenticated:true,stage,name:'QA',domain:'AI & ML',code:'TEST123'};
  }
 });
 assert.match(desk.innerHTML,/Registration submitted/);
 assert.match(desk.innerHTML,/Pending verification/);
 assert.match(desk.innerHTML,/Check registration status/);
 assert.doesNotMatch(desk.innerHTML,/Sign in again|TEST123/);
 await button.onclick();
 assert.match(desk.innerHTML,/still awaiting review/);
 stage='confirmed';
 await button.onclick();
 assert.match(desk.innerHTML,/Registration confirmed/);
 assert.match(desk.innerHTML,/TEST123/);
 assert.doesNotMatch(desk.innerHTML,/Pending verification/);
});
