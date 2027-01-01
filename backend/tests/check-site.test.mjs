import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stripVTControlCharacters} from 'node:util';
import {spawnSync} from 'node:child_process';
import {copyFile,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildLive} from '../../frontend/build.mjs';

const production='https://genesis-10-pi.vercel.app';
const sandbox='https://genesis-sandbox.vercel.app';

async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'genesis-site-check-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const cwd=join(root,'backend');
 await mkdir(cwd);
 for(const name of ['check-site.mjs','target.mjs'])await copyFile(new URL('../'+name,import.meta.url),join(cwd,name));
 const site=async(name,origin)=>{
  const folder=join(root,name==='test'?'outputs/test-frontend':'frontend');
  await mkdir(folder,{recursive:true});
  await writeFile(join(folder,'site.json'),JSON.stringify({origin}));
 };
 await site('test',sandbox);
 await site('production',production);
 // Install before the CLI runs so even a failed check cannot send a real request.
 await writeFile(join(cwd,'mock.mjs'),`
  import {readFile} from 'node:fs/promises';
  globalThis.fetch=async(url,options)=>{
   console.log('FETCH',url,options?.redirect);
   const {origin,pathname}=new URL(url);
   const headers={'cache-control':'no-store'};
   if(pathname==='/api/health')return Response.json({ok:true},{headers});
   if(pathname==='/auth/google')return new Response(null,{status:302,headers:{
    location:'https://accounts.google.com/?redirect_uri='+encodeURIComponent(origin+'/auth/callback'),
    'set-cookie':'state=mock'}});
   const files={'/':'index.html','/register':'register.html','/organisers':'organisers.html','/desk':'desk.html',
    '/genesis-missing-page-check':'404.html'};
   if(pathname.endsWith('.svg'))headers['content-type']='image/svg+xml';
   const file=files[pathname]||pathname.slice(1);
   return new Response(await readFile('../dist/'+file),{headers,status:file==='404.html'?404:200});
  };
 `);
 function run(...args){
  const result=spawnSync(process.execPath,['--import','./mock.mjs','check-site.mjs',...args],{cwd,encoding:'utf8'});
  assert.ifError(result.error);
  // npm can force terminal colors even when stderr is captured by the test.
  result.stderr=stripVTControlCharacters(result.stderr);
  return result;
 }
 return {run,site,out:join(root,'dist')};
}

test('site check rejects missing, invalid, extra and mismatched targets before fetch',async t=>{
 const {run,site}=await fixture(t);
 for(const args of [[],['staging'],['test','production']]){
  const result=run(...args);
  assert.equal(result.status,1);
  assert.match(result.stderr,/Choose exactly one target/);
  assert.doesNotMatch(result.stdout,/FETCH/);
 }
 await site('test',production);
 await site('production',sandbox);
 for(const name of ['test','production']){
  const result=run(name);
  assert.equal(result.status,1);
  assert.match(result.stderr,/Site address does not match/);
  assert.doesNotMatch(result.stdout,/FETCH/);
 }
});

for(const [name,origin,environment] of [['test',sandbox,'preview'],['production',production,'production']]){
 test(name+' checks only its configured origin and expects the correct indexing policy',async t=>{
  const {run,out}=await fixture(t);
  for(const correct of [true,false]){
   await buildLive(out,{origin,environment:correct?environment:environment==='production'?'preview':'production'});
   const result=run(name);
   assert.ok(result.stdout.startsWith('Checking '+name+' '+origin));
   const calls=result.stdout.split('\n').filter(line=>line.startsWith('FETCH '));
   assert.equal(calls.length,10);
   for(const line of calls){
    const [,url,redirect]=line.split(' ');
    assert.equal(new URL(url).origin,origin);
    assert.equal(redirect,'manual');
   }
   assert.equal(result.status,correct?0:1,result.stderr);
   if(!correct)for(const path of ['/','/register','/robots.txt','/sitemap.xml'])
    assert.ok(result.stderr.includes('Check failed '+path+' 200'),result.stderr);
  }
 });
}
