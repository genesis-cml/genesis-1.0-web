import {readdir} from 'node:fs/promises';
import {target,json,checkBindings,workerUrl} from './target.mjs';
const t=target();
const worker=await json(t.config);
checkBindings(t,worker);
const frontend=await json(t.frontend+(t.test?'vercel.json':'vercel.base.json')),site=await json(t.frontend+'site.json');
const issues=[];
const check=(ok,msg)=>{if(!ok)issues.push(msg)};
const configFiles=await readdir(new URL('../frontend/',import.meta.url));
check(configFiles.includes('vercel.mjs') && !configFiles.includes('vercel.json'),
 'Use frontend/vercel.mjs and rename frontend/vercel.json to frontend/vercel.base.json.');
const origin=worker.vars?.GENESIS_ORIGIN;
const usableHost=x=>typeof x==='string'&&/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(x)&&
 !/\.invalid$|\.example$|\.test$|\/\/(?:your-event|your-site)\.|\.your-subdomain\./.test(x);
check(usableHost(origin)&&site.origin===origin,'Configure the same real public HTTPS origin for metadata and OAuth.');
const apis=new Set();
for(const path of ['/api/:path*','/auth/:path*']){
 const dest=frontend.rewrites?.find(r=>r.source===path)?.destination||'';
 const api=dest.slice(0,-path.length);
 apis.add(api);
 let expected;
 try{expected=workerUrl(t,api.split('.')[1])}catch{}
 check(api===expected,'Configure the '+t.worker+' rewrite for '+path);
 check(dest.endsWith(path)&&usableHost(api)&&api!==origin,'Set the external HTTPS rewrite for '+path);
}
check(apis.size===1,'Point both rewrites to the same API.');
check(frontend.cleanUrls&&frontend.outputDirectory==='dist','Restore the frontend clean URLs and build directory.');
check(worker.triggers?.crons?.length>0,'Configure the mail retry schedule.');
const upload=worker.ratelimits?.find(x=>x.name==='UPLOAD_LIMIT');
check(upload?.simple?.limit===5&&upload.simple.period===60&&upload.namespace_id!==worker.ratelimits.find(x=>x.name==='INTAKE_LIMIT')?.namespace_id,'Restore the dedicated payment upload limiter.');
const migrations=await readdir(new URL('./drizzle/',import.meta.url));
check(['0011_v1_access_mail.sql','0012_member_names.sql','0013_payment_attempts.sql','0014_storage_quota.sql','0015_removed_registrations.sql','0016_registration_control.sql'].every(file=>migrations.includes(file)),'Restore the D1 migrations.');
const mode=worker.vars?.GENESIS_MAIL_MODE;

let secrets;
try{secrets=await json(t.secrets)}catch{}
if(!secrets)issues.push('Create backend/'+t.secrets+' using npm run init:secrets -- '+t.name+' and fill in the missing fields. Check JSON syntax.');
else{
 const validEmail=x=>typeof x==='string'&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x);
 if(mode==='live'){
  check((worker.vars.GENESIS_FROM??secrets.GENESIS_FROM)==='genesis.cml@gat.ac.in','Set GENESIS_FROM to genesis.cml@gat.ac.in after domain verification.');
  check(/^re_\S+$/.test(secrets.RESEND_API_KEY||''),'Add a Resend sending key to production secrets.');
 }
 check(validEmail(secrets.GENESIS_OWNER),'Set GENESIS_OWNER to your Google email address.');
 check(/^[\w.-]+\.apps\.googleusercontent\.com$/.test(secrets.AUTH_GOOGLE_ID),'Set the Google web client ID.');
 check(typeof secrets.AUTH_GOOGLE_SECRET==='string'&&secrets.AUTH_GOOGLE_SECRET.trim().length>=12,'Set the Google web client secret.');
 check(typeof secrets.AUTH_SECRET==='string'&&secrets.AUTH_SECRET.length>=32,'Set a strong session secret.');
 check(/^[a-f0-9]{64}$/.test(secrets.GENESIS_APPLICATION_KEY)&&secrets.GENESIS_APPLICATION_KEY!==secrets.AUTH_SECRET,'Use a separate 32-byte application key encoded as 64 lowercase hex digits.');
 check(!Object.keys(secrets).some(key=>Object.hasOwn(worker.vars,key)),'Keep Worker settings out of the secrets file.');

}
if(issues.length){console.error('Deployment check failed.\n- '+issues.join('\n- '));process.exitCode=1}
else console.log('Local '+t.name+' configuration passed. Mail mode is '+mode+'. Check cloud resources and OAuth separately.');
