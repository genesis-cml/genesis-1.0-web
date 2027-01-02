// Public settings only. Never copy production credentials to the test project.
import {mkdir,writeFile,copyFile} from 'node:fs/promises';
import {target,json,checkBindings,workerUrl} from './target.mjs';
const [name,...args]=process.argv.slice(2);
const t=target([name]);
if(args.length!==(t.test?3:1)){
 console.error('Usage: npm run configure -- test SITE WORKERS_SUBDOMAIN D1_UUID\n       npm run configure -- production WORKERS_SUBDOMAIN');
 process.exit(1);
}
const [origin,subdomain,id]=t.test?args:[t.official,args[0]];
const api=workerUrl(t,subdomain);
const worker=await json(t.config),site=await json('../frontend/vercel.base.json');
if(t.test){
 worker.vars.GENESIS_ORIGIN=origin;
 worker.d1_databases[0].database_id=id.toLowerCase();
}
checkBindings(t,worker);
for(const r of site.rewrites)r.destination=api+r.source;
const save=(path,data)=>writeFile(new URL(path,import.meta.url),JSON.stringify(data,null,2)+'\n');
if(t.test){
 const {buildLive}=await import('../frontend/build.mjs');
 const {fileURLToPath}=await import('node:url');
 await mkdir(new URL(t.frontend,import.meta.url),{recursive:true});
 await buildLive(fileURLToPath(new URL(t.frontend+'dist',import.meta.url)),{origin,environment:'preview'});
 for(const file of ['middleware.js','package.json','package-lock.json'])
  await copyFile(new URL('../frontend/'+file,import.meta.url),new URL(t.frontend+file,import.meta.url));
 site.buildCommand='';
 await save(t.config,worker);
}
await save(t.frontend+'site.json',{origin});
await save(t.frontend+(t.test?'vercel.json':'vercel.base.json'),site);
console.log('Configured',t.name,origin,'→',api,'via',t.frontend);
console.log('Google callback URL:',origin+'/auth/callback');
