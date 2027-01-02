// Node development only. The deployed Worker has a separate entry point.
import path from 'node:path';
import {readFile,readdir} from 'node:fs/promises';
import type {Database,UploadLimit} from '../models/types.js';
import {workerStorage,type StorageBinding} from './storageQuota.js';
import {demoTurnstile,loopback} from './shields.js';

export function localSettings(env:NodeJS.ProcessEnv){
 const origin=env.GENESIS_ORIGIN||'http://127.0.0.1:8787';
 if(!loopback(origin))throw Error('Use GENESIS_ORIGIN=http://127.0.0.1:8787 in backend/.env for local Cloudflare testing.');
 const port=Number(new URL(origin).port);
 if(!port||port>65535||String(port)!==origin.split(':').at(-1))throw Error('Use a valid explicit loopback port such as 8787.');
 const site=env.TURNSTILE_SITE_KEY,secret=env.TURNSTILE_SECRET_KEY;
 if(!!site!==!!secret||((site===demoTurnstile.site)!==(secret===demoTurnstile.secret)))
  throw Error('Clear both local Turnstile fields for the built-in test pair, or set both to a dedicated development pair.');
 return {origin,port,site:site||demoTurnstile.site,secret:secret||demoTurnstile.secret};
}

async function migrate(db:Database,folder:string){
 await db.prepare('CREATE TABLE IF NOT EXISTS _local_migrations(name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)').run();
 const applied=new Set((await db.prepare('SELECT name FROM _local_migrations').all()).results.map(x=>x.name));
 for(const file of (await readdir(folder)).filter(f=>f.endsWith('.sql')).sort()){
  if(applied.has(file))continue;
  const sql=await readFile(path.join(folder,file),'utf8');
  const statements=sql.split('--> statement-breakpoint').map(x=>x.trim()).filter(Boolean);
  await db.batch([...statements.map(x=>db.prepare(x)),
   db.prepare('INSERT INTO _local_migrations(name,applied_at) VALUES(?,?)').bind(file,Date.now())]);
 }
}

export async function openLocalCloudflare(root:string,state=path.join(root,'.wrangler','genesis-local','v3')){
 const {getPlatformProxy}=await import('wrangler');
 const proxy=await getPlatformProxy<StorageBinding & {UPLOAD_LIMIT:UploadLimit}>({
  configPath:path.join(root,'wrangler.local.jsonc'),
  remoteBindings:false,envFiles:[],persist:{path:state}
 });
 try{
  const db=proxy.env.DB,storage=workerStorage(proxy.env);
  if(!proxy.env.UPLOAD_LIMIT)throw Error('Missing local upload limiter.');
  await migrate(db,path.join(root,'drizzle'));
  return {db,storage,uploadLimit:proxy.env.UPLOAD_LIMIT,dispose:()=>proxy.dispose()};
 }catch(e){
  await proxy.dispose();
  throw e;
 }
}
