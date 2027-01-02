import {readFile} from 'node:fs/promises';

const official='https://genesis-10-pi.vercel.app';
const productionId='332ca3d6-0c7a-4f32-b17e-e6b96c073c18';
export const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
export function target(args=process.argv.slice(2)){
 const [name,...extra]=args;
 if(!['test','production'].includes(name)||extra.length){
  console.error('Choose exactly one target: test or production. Example: npm run preflight -- test');
  process.exit(1);
 }
 const test=name==='test';
 return {name,test,official,worker:test?'genesis-v1-api-test':'genesis-v1-api',
  db:test?'genesis-v1-test':'genesis-v1',bucket:test?'genesis-v1-test-private':'genesis-v1-private',
  config:test?'wrangler.test.jsonc':'wrangler.jsonc',
  secrets:test?'worker-secrets.test.json':'worker-secrets.json',
  frontend:test?'../outputs/test-frontend/':'../frontend/'};
}
export function checkBindings(t,w){
 const db=w.d1_databases?.[0],bucket=w.r2_buckets?.[0],id=db?.database_id;
 if(w.name!==t.worker||w.d1_databases?.length!==1||db.binding!=='DB'||db.database_name!==t.db||
    db.migrations_dir!=='drizzle'||db.remote||w.r2_buckets?.length!==1||bucket.binding!=='PRIVATE_FILES'||
    bucket.bucket_name!==t.bucket||bucket.remote)throw Error('Unexpected '+t.name+' Worker, database or bucket. Check '+t.config);
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)||!id.replace(/[-0]/g,'')||
    (t.test?id===productionId:id!==productionId))throw Error('Configure the correct D1 ID for '+t.db);
 const origin=w.vars?.GENESIS_ORIGIN;
 if(t.test?(!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)||origin===official):origin!==official)
  throw Error('Use the official site for production and a separate Vercel site for test.');
 if(w.vars.GENESIS_MAIL_MODE!=='preview'&&(t.test||w.vars.GENESIS_MAIL_MODE!=='live'))throw Error('Use preview mail for testing. Only production supports live mail.');
}
export function workerUrl(t,subdomain){
 if(!subdomain||!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain)||subdomain==='your-subdomain')
  throw Error('Enter your Workers subdomain only, without https:// or .workers.dev');
 return 'https://'+t.worker+'.'+subdomain+'.workers.dev';
}
