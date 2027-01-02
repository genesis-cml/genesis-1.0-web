import {createHmac,timingSafeEqual} from 'node:crypto';
import {maintain} from './services/maintenance.js';
import {deliver} from './services/confirmationService.js';
import {createApp} from './routes/index.js';
import {workerStorage,type StorageBinding} from './services/storageQuota.js';
import type {UploadLimit} from './models/types.js';

interface WorkerEnv extends StorageBinding {
 UPLOAD_LIMIT:UploadLimit;
 TURNSTILE_SITE_KEY:string;
 TURNSTILE_SECRET_KEY:string;
 GENESIS_PROXY_SECRET:string;
 PUBLIC_LIMIT:UploadLimit;
 INTAKE_LIMIT:{limit(x:{key:string}):Promise<{success:boolean}>};
 GENESIS_ORIGIN:string;
 GENESIS_OWNER:string;
 GENESIS_MAIL_MODE?:string;
 GENESIS_FROM?:string;
 RESEND_API_KEY?:string;
 GENESIS_APPLICATION_KEY:string;
 AUTH_SECRET:string;
 AUTH_GOOGLE_ID:string;
 AUTH_GOOGLE_SECRET:string;
}

export default {
 async scheduled(_event:unknown,e:WorkerEnv){
  const {DB,GENESIS_MAIL_MODE,GENESIS_APPLICATION_KEY,GENESIS_FROM,RESEND_API_KEY}=e;
  const results=await Promise.allSettled([
   deliver({DB,GENESIS_MAIL_MODE,GENESIS_APPLICATION_KEY,GENESIS_FROM,RESEND_API_KEY}),
   maintain(DB,GENESIS_APPLICATION_KEY).finally(()=>workerStorage(e).recover())
  ]);
  if(results.some(r=>r.status==='rejected'))throw Error('Scheduled work incomplete. Check storage and database readiness.');
 },
 async fetch(request:Request,e:WorkerEnv):Promise<Response>{
  const url=new URL(request.url);
  if((e.GENESIS_MAIL_MODE==='live'&&(!e.GENESIS_FROM||!e.RESEND_API_KEY))||!e.DB||!/^https:\/\/[a-z0-9.-]+$/.test(e.GENESIS_ORIGIN||'')||
    !e.TURNSTILE_SITE_KEY||!e.TURNSTILE_SECRET_KEY||[e.TURNSTILE_SECRET_KEY,e.GENESIS_PROXY_SECRET,e.GENESIS_APPLICATION_KEY,e.AUTH_SECRET,e.AUTH_GOOGLE_SECRET,e.RESEND_API_KEY].includes(e.TURNSTILE_SITE_KEY)||!e.PUBLIC_LIMIT||!e.INTAKE_LIMIT||
    !/^[a-f0-9]{64}$/.test(e.GENESIS_PROXY_SECRET||'')||[e.AUTH_SECRET,e.GENESIS_APPLICATION_KEY].includes(e.GENESIS_PROXY_SECRET)||
    !e.GENESIS_OWNER||!e.AUTH_GOOGLE_ID||!e.AUTH_GOOGLE_SECRET||!e.AUTH_SECRET||e.AUTH_SECRET.length<32||
    !/^[0-9a-f]{64}$/.test(e.GENESIS_APPLICATION_KEY||'')||e.GENESIS_APPLICATION_KEY===e.AUTH_SECRET)
   return Response.json({error:'Setup incomplete.'},{status:503,headers:{'Cache-Control':'no-store'}});
  const key=request.headers.get('x-genesis-client')||'',stamp=request.headers.get('x-genesis-time')||'';
  const sig=request.headers.get('x-genesis-proxy')||'';
  const expected=createHmac('sha256',e.GENESIS_PROXY_SECRET).update([stamp,request.method,url.pathname,key].join('\n')).digest();
  if(!/^[a-f0-9]{64}$/.test(key)||!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>60000||
     !/^[a-f0-9]{64}$/.test(sig)||!timingSafeEqual(expected,Buffer.from(sig,'hex')))
   return Response.json({error:'Use the official event site.'},{status:403,headers:{'Cache-Control':'no-store'}});
  try{
   const limiter=url.pathname==='/api/partner'?e.INTAKE_LIMIT:e.PUBLIC_LIMIT;
   if(!(await limiter.limit({key})).success)return Response.json({error:'Please try again in a minute.'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}});
  }catch{
   return Response.json({error:'Protection unavailable.'},{status:503,headers:{'Cache-Control':'no-store','Retry-After':'60'}});
  }
  let storage;
  try{storage=workerStorage(e)}catch{
   return Response.json({error:'Storage configuration unavailable. Retry later.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
  const app=createApp({db:e.DB,storage,uploadLimit:e.UPLOAD_LIMIT ?? null,storageMode:'r2',
    env:{DB:e.DB,TURNSTILE_SITE_KEY:e.TURNSTILE_SITE_KEY,TURNSTILE_SECRET_KEY:e.TURNSTILE_SECRET_KEY,GENESIS_OWNER:e.GENESIS_OWNER,GENESIS_MAIL_MODE:e.GENESIS_MAIL_MODE,
     GENESIS_FROM:e.GENESIS_FROM,RESEND_API_KEY:e.RESEND_API_KEY,
     GENESIS_APPLICATION_KEY:e.GENESIS_APPLICATION_KEY,GENESIS_ORIGIN:e.GENESIS_ORIGIN},
    authConfig:{origin:e.GENESIS_ORIGIN,secret:e.AUTH_SECRET,clientId:e.AUTH_GOOGLE_ID,clientSecret:e.AUTH_GOOGLE_SECRET}});
  return app.fetch(request);
 }
};
