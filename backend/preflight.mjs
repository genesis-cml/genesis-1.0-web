import {readFile,readdir} from 'node:fs/promises';
const json=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),'utf8'));
const worker=await json('./wrangler.jsonc'),frontend=await json('../frontend/vercel.json'),site=await json('../frontend/site.json');
const issues=[];
const check=(ok,msg)=>{if(!ok)issues.push(msg)};
const origin=worker.vars?.GENESIS_ORIGIN;
const usableHost=x=>typeof x==='string'&&/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(x)&&
 !/\.invalid$|\.example$|\.test$|\/\/(?:your-event|your-site)\.|\.your-subdomain\./.test(x);
check(usableHost(origin)&&site.origin===origin,'Configure the same real public HTTPS origin for metadata and OAuth.');
const database=worker.d1_databases?.find(x=>x.binding==='DB');
check(database?.database_name==='genesis-v1'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(database?.database_id)&&
 database.database_id.replace(/[-0]/g,'').length>0,'Configure the D1 database UUID for genesis-v1.');
check(worker.r2_buckets?.length===1&&worker.r2_buckets[0].binding==='PRIVATE_FILES'&&
 /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(worker.r2_buckets[0].bucket_name)&&
 !worker.r2_buckets[0].remote,'Check the private R2 binding and disable remote development.');
const apis=new Set();
for(const path of ['/api/:path*','/auth/:path*']){
 const dest=frontend.rewrites?.find(r=>r.source===path)?.destination||'';
 const api=dest.slice(0,-path.length);
 apis.add(api);
 check(dest.endsWith(path)&&usableHost(api)&&api!==origin,'Set the external HTTPS rewrite for '+path);
}
check(apis.size===1,'Point both rewrites to the same API.');
check(frontend.cleanUrls&&frontend.outputDirectory==='dist','Restore the frontend clean URLs and build directory.');
check(worker.triggers?.crons?.length>0,'Configure the mail retry schedule.');
const upload=worker.ratelimits?.find(x=>x.name==='UPLOAD_LIMIT');
check(upload?.simple?.limit===5&&upload.simple.period===60&&upload.namespace_id!==worker.ratelimits.find(x=>x.name==='INTAKE_LIMIT')?.namespace_id,'Restore the dedicated payment upload limiter.');
const migrations=await readdir(new URL('./drizzle/',import.meta.url));
check(['0011_v1_access_mail.sql','0012_member_names.sql','0013_payment_attempts.sql','0014_storage_quota.sql'].every(file=>migrations.includes(file)),'Restore the D1 migrations.');
const mode=worker.vars?.GENESIS_MAIL_MODE;
check(['preview','live'].includes(mode),'Set GENESIS_MAIL_MODE to preview or live.');
let secrets;
try{secrets=await json('./worker-secrets.json')}catch{}
if(!secrets)issues.push('Create backend/worker-secrets.json using npm run init:secrets and fill in the missing fields. Check JSON syntax.');
else{
 const validEmail=x=>typeof x==='string'&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x);
 check(validEmail(secrets.GENESIS_OWNER),'Set GENESIS_OWNER to your Google email address.');
 check(/^[\w.-]+\.apps\.googleusercontent\.com$/.test(secrets.AUTH_GOOGLE_ID),'Set the Google web client ID.');
 check(typeof secrets.AUTH_GOOGLE_SECRET==='string'&&secrets.AUTH_GOOGLE_SECRET.trim().length>=12,'Set the Google web client secret.');
 check(typeof secrets.AUTH_SECRET==='string'&&secrets.AUTH_SECRET.length>=32,'Set a strong session secret.');
 check(/^[a-f0-9]{64}$/.test(secrets.GENESIS_APPLICATION_KEY)&&secrets.GENESIS_APPLICATION_KEY!==secrets.AUTH_SECRET,'Use a separate 32-byte application key encoded as 64 lowercase hex digits.');
 if(mode==='live'){
  check(validEmail(secrets.GENESIS_FROM)&&!/@(?:gmail\.com|resend\.dev|example\.com)$/i.test(secrets.GENESIS_FROM),'Set GENESIS_FROM to a mailbox address on your verified sending domain.');
  check(/^re_\S{10,}$/.test(secrets.RESEND_API_KEY),'Set RESEND_API_KEY for live delivery.');
 }
}
if(issues.length){console.error('Deployment check failed.\n- '+issues.join('\n- '));process.exitCode=1}
else console.log('Local configuration passed. Mail mode is '+mode+'. Check cloud resources and OAuth separately.');
