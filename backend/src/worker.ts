import {deliver} from './services/confirmationService.js';
import {createApp} from './routes/index.js';
import type {Bucket,Database} from './models/types.js';

interface WorkerEnv {
 DB:Database;
 BUCKET:Bucket & {list(opts:{limit:number}):Promise<unknown>};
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
  await deliver({...e,BUCKET:undefined});
 },
 async fetch(request:Request,e:WorkerEnv):Promise<Response>{
  const url=new URL(request.url);
  if((e.GENESIS_MAIL_MODE==='live'&&(!e.GENESIS_FROM||!e.RESEND_API_KEY))||!e.DB||!e.BUCKET||!/^https:\/\/[a-z0-9.-]+$/.test(e.GENESIS_ORIGIN||'')||
    !e.GENESIS_OWNER||!e.AUTH_GOOGLE_ID||!e.AUTH_GOOGLE_SECRET||!e.AUTH_SECRET||e.AUTH_SECRET.length<32||
    !/^[0-9a-f]{64}$/.test(e.GENESIS_APPLICATION_KEY||'')||e.GENESIS_APPLICATION_KEY===e.AUTH_SECRET)
   return Response.json({error:'Setup incomplete.'},{status:503,headers:{'Cache-Control':'no-store'}});
  if(e.INTAKE_LIMIT&&url.pathname==='/api/partner'&&request.method==='POST'){
   const key=request.headers.get('CF-Connecting-IP')||'unknown';
   if(!(await e.INTAKE_LIMIT.limit({key})).success)return Response.json({error:'Please try again in a minute.'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}});
  }
  const bucket:Bucket={
   async put(k,data,opts){await e.BUCKET.put(k,data,opts)},
   get:k=>e.BUCKET.get(k),
   delete:k=>e.BUCKET.delete(k),
   async ping(){try{await e.BUCKET.list({limit:1});return true}catch{return false}}
  };
  const app=createApp({db:e.DB,bucket,storageMode:'r2',
    env:{DB:e.DB,BUCKET:bucket,GENESIS_OWNER:e.GENESIS_OWNER,GENESIS_MAIL_MODE:e.GENESIS_MAIL_MODE,
     GENESIS_FROM:e.GENESIS_FROM,RESEND_API_KEY:e.RESEND_API_KEY,
     GENESIS_APPLICATION_KEY:e.GENESIS_APPLICATION_KEY,GENESIS_ORIGIN:e.GENESIS_ORIGIN},
    authConfig:{origin:e.GENESIS_ORIGIN,secret:e.AUTH_SECRET,clientId:e.AUTH_GOOGLE_ID,clientSecret:e.AUTH_GOOGLE_SECRET}});
  return app.fetch(request);
 }
};
