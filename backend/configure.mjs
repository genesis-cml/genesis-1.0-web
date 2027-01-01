// Public identifiers only. This file never reads credentials.
import {readFile,writeFile} from 'node:fs/promises';
const worker=new URL('./wrangler.jsonc',import.meta.url);
const site=new URL('../frontend/vercel.json',import.meta.url);
const [origin,api,database,bucket='genesis-v1-private']=process.argv.slice(2);
if(!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(origin)||!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(api)||api===origin||/\.invalid$/.test(api)||
 !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(database)||/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(database)||
 !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)){
 console.error('Usage: npm run configure -- https://your-site.vercel.app https://genesis-v1-api.your-subdomain.workers.dev D1-UUID [bucket-name]\nUse exact HTTPS origins without trailing slashes.');process.exit(1);
}
const w=JSON.parse(await readFile(worker,'utf8')),v=JSON.parse(await readFile(site,'utf8'));
w.vars.GENESIS_ORIGIN=origin;w.d1_databases[0].database_id=database;w.r2_buckets[0].bucket_name=bucket;
for(const r of v.rewrites)r.destination=api+r.source;
await writeFile(worker,JSON.stringify(w,null,2)+'\n');await writeFile(site,JSON.stringify(v,null,2)+'\n');
await writeFile(new URL('../frontend/site.json',import.meta.url),JSON.stringify({origin},null,2)+'\n');
console.log('Configured Worker and Vercel. Google callback URL is '+origin+'/auth/callback');
