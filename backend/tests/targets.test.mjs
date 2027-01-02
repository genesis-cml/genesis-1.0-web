import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('explicit release targets isolate Worker, migrations, frontend, preflight and credentials',async t=>{
 const root=await mkdtemp(join(tmpdir(),'genesis-targets-'));
 t.after(()=>rm(root,{force:true,recursive:true}));
 const cwd=join(root,'backend');
 await mkdir(join(cwd,'node_modules/wrangler/bin'),{recursive:true});
 for(const name of ['backend/target.mjs','backend/wrangler-command.mjs','backend/configure.mjs','backend/preflight.mjs',
  'backend/wrangler.jsonc','backend/wrangler.test.jsonc','backend/drizzle','frontend/build.mjs','frontend/seo.mjs',
  'frontend/middleware.js','frontend/package.json','frontend/package-lock.json','frontend/vercel.base.json','frontend/vercel.mjs','frontend/site.json','frontend/src']){
  await cp(new URL('../../'+name,import.meta.url),join(root,name),{recursive:true});
 }
 // Only this local stub can receive migration/deploy arguments.
 await writeFile(join(cwd,'node_modules/wrangler/bin/wrangler.js'),"console.log('STUB',...process.argv.slice(2))");
 function run(script,args,ok=true){
  const result=spawnSync(process.execPath,[script+'.mjs',...args],{cwd,encoding:'utf8'});
  assert.ifError(result.error);
  assert.equal(result.status===0,ok,result.stdout+result.stderr);
  if(!ok)assert.doesNotMatch(result.stdout,/STUB/);
  return result.stdout;
 }
 const read=file=>readFile(join(cwd,file),'utf8');
 const config=async(...args)=>Promise.all(args.map(read));
 const prod=['wrangler.jsonc','../frontend/site.json','../frontend/vercel.base.json'];
 const initial=await config(...prod);
 const db=JSON.parse(initial[0]).d1_databases[0].database_id;
 const site='https://genesis-sandbox.vercel.app',sub='demo123',uuid='11111111-1111-4111-8111-111111111111';
 for(const op of ['local','remote','deploy','dry']){
  run('wrangler-command',[op],false);
  run('wrangler-command',[op,'test','production'],false);
 }
 run('preflight',[],false);
 run('configure',[],false);
 run('configure',['staging'],false);
 run('configure',['test',site,sub,db],false);
 run('configure',['test','https://genesis-10-pi.vercel.app',sub,uuid],false);
 run('configure',['test',site,sub,uuid]);
 assert.deepEqual(await config(...prod),initial);
 const stage=['wrangler.test.jsonc','../outputs/test-frontend/vercel.json'];
 const prepared=await config(...stage);
 assert.match(prepared[1],/genesis-v1-api-test\.demo123\.workers\.dev/);
 assert.match(await read('../outputs/test-frontend/dist/index.html'),/noindex/);
 run('configure',['production',sub]);
 assert.deepEqual(await config(...stage),prepared);
 assert.equal(await read(prod[0]),initial[0]);
 assert.match(await read(prod[2]),/genesis-v1-api\.demo123\.workers\.dev/);
 for(const [name,dbName,file,keys] of [['test','genesis-v1-test',stage[0],'worker-secrets.test.json'],
  ['production','genesis-v1',prod[0],'worker-secrets.json']]){
  run('wrangler-command',['deploy',name],false);
  await writeFile(join(cwd,keys),JSON.stringify({GENESIS_OWNER:'owner@example.test',AUTH_GOOGLE_ID:'mock.apps.googleusercontent.com',
   GENESIS_PROXY_SECRET:'b'.repeat(64),TURNSTILE_SITE_KEY:'mock-public-site-key',TURNSTILE_SECRET_KEY:'mock-secret-challenge-key',AUTH_GOOGLE_SECRET:'fake-credential',AUTH_SECRET:'x'.repeat(32),GENESIS_APPLICATION_KEY:'a'.repeat(64)}));
  run('preflight',[name]);
  for(const mode of ['local','remote'])assert.ok(run('wrangler-command',[mode,name]).includes('STUB d1 migrations apply '+dbName+' --'+mode+' --config '+file));
  assert.ok(run('wrangler-command',['deploy',name]).includes('STUB deploy --secrets-file '+keys+' --config '+file));
 }
 const wrong=JSON.parse(prepared[0]);
 wrong.r2_buckets[0].bucket_name='genesis-v1-private';
 await writeFile(join(cwd,stage[0]),JSON.stringify(wrong));
 run('wrangler-command',['remote','test'],false);
 run('wrangler-command',['deploy','test'],false);
});

test('Vercel routes only the selected branch preview to the test Worker', async t=>{
 const root=await mkdtemp(join(tmpdir(),'genesis-single-project-'));
 t.after(()=>rm(root,{force:true,recursive:true}));
 for(const file of ['vercel.base.json','vercel.mjs','seo.mjs','site.json']){
  await cp(new URL('../../frontend/'+file,import.meta.url),join(root,file));
 }
 const baseFile=join(root,'vercel.base.json');
 const base=JSON.parse(await readFile(baseFile,'utf8'));
 const run=(environment,branch,prefix,ok=true)=>{
  const result=spawnSync(process.execPath,['--input-type=module','-e',
   "import {config} from './vercel.mjs';console.log(JSON.stringify(config));"],{
   cwd:root,encoding:'utf8',env:{...process.env,VERCEL_ENV:environment,
    VERCEL_GIT_COMMIT_REF:branch,GENESIS_TEST_SUBDOMAIN:prefix}});
  assert.equal(result.status===0,ok,result.stderr);
  if(ok)return JSON.parse(result.stdout);
 };
 const routes=host=>['/api/:path*','/auth/:path*'].map(source=>({source,destination:host+source}));
 base.rewrites=routes('https://unconfigured.invalid');
 await writeFile(baseFile,JSON.stringify(base));
 run('production','main','',false);
 const preview=run('preview','production','sandbox');
 assert.deepEqual(preview.rewrites,routes('https://genesis-v1-api-test.sandbox.workers.dev'));
 assert.deepEqual(preview.headers,base.headers);
 assert.equal(preview.buildCommand,'npm run build');
 assert.equal(preview.outputDirectory,'dist');
 run('preview','production','https://bad.example',false);
 base.rewrites=routes('https://genesis-v1-api.live.workers.dev');
 await writeFile(baseFile,JSON.stringify(base));
 assert.deepEqual(run('preview','production','').rewrites,[]);
 assert.deepEqual(run('preview','other','sandbox').rewrites,[]);
 assert.deepEqual(run('production','main','sandbox').rewrites,base.rewrites);
 run('production','production','sandbox',false);
 base.rewrites=preview.rewrites;
 await writeFile(baseFile,JSON.stringify(base));
 run('production','main','sandbox',false);
 const seo=spawnSync(process.execPath,['--input-type=module','-e',
  "import {searchFiles} from './seo.mjs'; const tag=await searchFiles('.'); console.log(tag('<head></head>','index'));"],{
   cwd:root,encoding:'utf8',env:{...process.env,VERCEL_ENV:'preview',
   VERCEL_BRANCH_URL:'genesis-git-production-demo.vercel.app'}});
 assert.equal(seo.status,0,seo.stderr);
 assert.ok(seo.stdout.includes('href="https://genesis-git-production-demo.vercel.app/"'));
 assert.ok(seo.stdout.includes('noindex,nofollow,noarchive'));
});
