import {deliver} from './services/confirmationService.js';
import {createApp} from './routes/index.js';
import {workerStorage,type StorageBinding} from './services/storageQuota.js';
import type {UploadLimit} from './models/types.js';

interface WorkerEnv extends StorageBinding {
 UPLOAD_LIMIT:UploadLimit;
 INTAKE_LIMIT?:{limit(x:{key:string}):Promise<{success:boolean}>};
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
  await Promise.all([deliver({DB,GENESIS_MAIL_MODE,GENESIS_APPLICATION_KEY,GENESIS_FROM,RESEND_API_KEY}),workerStorage(e).recover()]);
 },
 async fetch(request:Request,e:WorkerEnv):Promise<Response>{
  const url=new URL(request.url);
  if((e.GENESIS_MAIL_MODE==='live'&&(!e.GENESIS_FROM||!e.RESEND_API_KEY))||!e.DB||!/^https:\/\/[a-z0-9.-]+$/.test(e.GENESIS_ORIGIN||'')||
    !e.GENESIS_OWNER||!e.AUTH_GOOGLE_ID||!e.AUTH_GOOGLE_SECRET||!e.AUTH_SECRET||e.AUTH_SECRET.length<32||
    !/^[0-9a-f]{64}$/.test(e.GENESIS_APPLICATION_KEY||'')||e.GENESIS_APPLICATION_KEY===e.AUTH_SECRET)
   return Response.json({error:'Setup incomplete.'},{status:503,headers:{'Cache-Control':'no-store'}});
  if(e.INTAKE_LIMIT&&url.pathname==='/api/partner'&&request.method==='POST'){
   const key=request.headers.get('CF-Connecting-IP')||'unknown';
   if(!(await e.INTAKE_LIMIT.limit({key})).success)return Response.json({error:'Please try again in a minute.'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}});
  }
  let storage;
  try{storage=workerStorage(e)}catch{
   return Response.json({error:'Storage configuration unavailable. Retry later.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
  const app=createApp({db:e.DB,storage,uploadLimit:e.UPLOAD_LIMIT ?? null,storageMode:'r2',
    env:{DB:e.DB,GENESIS_OWNER:e.GENESIS_OWNER,GENESIS_MAIL_MODE:e.GENESIS_MAIL_MODE,
     GENESIS_FROM:e.GENESIS_FROM,RESEND_API_KEY:e.RESEND_API_KEY,
     GENESIS_APPLICATION_KEY:e.GENESIS_APPLICATION_KEY,GENESIS_ORIGIN:e.GENESIS_ORIGIN},
    authConfig:{origin:e.GENESIS_ORIGIN,secret:e.AUTH_SECRET,clientId:e.AUTH_GOOGLE_ID,clientSecret:e.AUTH_GOOGLE_SECRET}});
  return app.fetch(request);
 }
};
