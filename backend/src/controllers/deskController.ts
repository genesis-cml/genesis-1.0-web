import {charge,verifyChallenge} from '../services/shields.js';
import type {Context,Next} from 'hono';
import {resolveUser, type GoogleAuthConfig} from '../services/authService.js';
import {limits,type GuardedStorage} from '../services/storageQuota.js';
import {registration} from '../services/registrationService.js';
import {hash} from '../services/eventService.js';
import type {EventEnv,Row,UploadLimit} from '../models/types.js';

export function createDeskController(env:EventEnv & {BUCKET:GuardedStorage},authConfig:GoogleAuthConfig,limit?:UploadLimit|null){
 async function checkUpload(c:Context,next:Next){
  if(c.req.method==='POST'&&c.req.header('content-type')?.startsWith('multipart/form-data')){
   const user=await resolveUser(c,authConfig,env.DB!);
   if(!user)return c.json({error:'Sign in to upload a sample screenshot.'},401);
   if(limit===null)return c.json({error:'Upload protection unavailable.'},503);
   const key=await hash(user.userId);
   const retry=()=>c.json({error:'Too many uploads. Try again in a minute.'},429,{'Retry-After':String(limits.seconds)});
   if(limit){
    const result=await limit.limit({key});
    if(result.success===false)return retry();
    if(result.success!==true)return c.json({error:'Upload protection unavailable.'},503);
   }
   // The edge binding is approximate and regional. Atomically shift the last
   // five timestamps in the shared database for a global rolling window.
   const result=await env.DB!.prepare(`INSERT INTO payment_attempts
     (applicant,oldest,second,third,fourth,newest) VALUES(?,0,0,0,0,unixepoch('subsec'))
     ON CONFLICT(applicant) DO UPDATE SET oldest=second,second=third,third=fourth,
     fourth=newest,newest=excluded.newest WHERE oldest<=excluded.newest-?`).bind(key,limits.seconds).run();
   if(result.success===false)return c.json({error:'Upload protection unavailable.'},503);
   if(result.meta.changes===0)return retry();
   if(result.meta.changes!==1)return c.json({error:'Upload protection unavailable.'},503);
  }
  await next();
 }
 return {checkUpload,async handle(c:Context){
  const ct=c.req.header('content-type')||'';
  const user=await resolveUser(c,authConfig,env.DB!);
  let b:Row;
  try{
   if(ct.startsWith('application/json')){
    b=await c.req.json();
    if(!b||!['registration','apply'].includes(b.op))return c.json({error:'Action unavailable.'},403);
    if(Object.keys(b).some(k=>!['op','name','domain','college','people','consent','turnstileToken'].includes(k)))
     return c.json({error:'Unexpected registration field.'},400);
   }else if(ct.startsWith('multipart/form-data')){
    const form=await c.req.formData();
    if(form.get('op')!=='pay'||[...form.keys()].length!==(form.has('utr')?4:3)||!['op','id','file'].every(k=>form.has(k)))
      return c.json({error:'Only the demo payment screenshot is accepted.'},400);
    b=Object.fromEntries(form);
   }else return c.json({error:'Unsupported request format.'},415);
  }catch{return c.json({error:'Invalid request.'},400)}
  if(user&&b.op==='registration')await charge(env.DB!,authConfig.secret!,'status',user.userId);
  if(user&&b.op==='apply'){
   await charge(env.DB!,authConfig.secret!,'apply',user.userId);
   await verifyChallenge(env,'registration',b.turnstileToken);
  }
  return registration(env,user,b);
 }};
}
