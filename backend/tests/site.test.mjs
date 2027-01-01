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
  if(f==='index.html'||f==='register.html'){
   assert.equal((text.match(/rel="canonical"/g)||[]).length,1);
   assert.equal((text.match(/name="description"/g)||[]).length,1);
   assert.ok(text.includes('content="index,follow'));
   assert.ok(text.includes('property="og:image" content="'+origin+'/lakeside.webp"'));
  }else assert.ok(text.includes('content="noindex'));
 }
 const home=await get('index.html');
 const event=JSON.parse(home.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
 assert.equal(event.startDate,'2027-03-13');assert.equal(event.endDate,'2027-03-14');
 assert.match(home,/LIMITED/);
 assert.match(home,/action="\/api\/partner"/);assert.match(await get('motion.js'),/fetch\('\/api\/partner'/);
 assert.match(await get('registration.js'),/\['Team','Members','Payment'\]/);
 assert.doesNotMatch(await get('registration.js'),/college id|sampleDesk|id proof/i);
 for(const hidden of ['passes.js','desk.js','qr.js','worker-secrets.json','.env','wrangler.jsonc'])assert.ok(!files.has(hidden));
 for(const config of [{origin,environment:'preview'},{origin:'https://your-event.vercel.app',environment:'production'}]){
  await buildLive(out,config);
  assert.match(await get('robots.txt'),/Disallow: \/\n/);
  assert.doesNotMatch(await get('sitemap.xml'),/<loc>/);
  for(const page of ['index.html','register.html'])assert.match(await get(page),/content="noindex/);
 }
});
