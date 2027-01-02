import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {HTTPException} from 'hono/http-exception';
import {signedAccountKey,type GoogleAuthConfig} from '../services/authService.js';
import {limits,StorageUnavailable,type GuardedStorage} from '../services/storageQuota.js';
import type {Database,EventEnv,UploadLimit} from '../models/types.js';
import {securityHeaders,checkAuthOrigin} from '../middleware/security.js';
import {createPublicController} from '../controllers/publicController.js';
import {createDeskController} from '../controllers/deskController.js';
import {createAuthController} from '../controllers/authController.js';
import {createOrganiserController} from '../controllers/organiserController.js';

export interface AppRuntime {
 db:Database;
 storage:GuardedStorage;
 env:Omit<EventEnv,'BUCKET'>;
 uploadLimit?:UploadLimit|null;
 authConfig:GoogleAuthConfig;
 storageMode:string;
 edge?:{
  networkKey:string;
  network:UploadLimit;
  account:UploadLimit;
  public:UploadLimit;
  partner:UploadLimit;
 };
}

export function createApp({db,storage,env:settings,authConfig,storageMode,uploadLimit,edge}:AppRuntime){
 const env={...settings,DB:db,BUCKET:storage};
 const app=new Hono();
 const auth=createAuthController(db,authConfig);
 const desk=createDeskController(env,authConfig,uploadLimit);
 const pub=createPublicController(db,env,authConfig,storageMode);
 app.use('*',securityHeaders);
 app.use('*',async(c,next)=>{
  await next();
  if(c.req.method==='GET'&&c.req.path==='/api/updates'&&!new URL(c.req.url).search&&c.res.status===200){
   c.header('Cache-Control','public, max-age=60, must-revalidate');
   c.header('CDN-Cache-Control','public, s-maxage=300');
   c.header('Vercel-CDN-Cache-Control','public, s-maxage=300');
   return;
  }
  c.header('Cache-Control','private, no-store, max-age=0');
  c.header('CDN-Cache-Control','no-store');
 });
 // Only the Worker supplies edge bindings, after verifying the Vercel signature.
 if(edge)app.use('*',async(c,next)=>{
  const path=c.req.path;
  const networkKey=edge.networkKey;
  function denied(scope:string){
   // Only log a fixed category, never a cookie, IP address or account key.
   console.warn('Rate limit reached',scope);
   return c.json({error:'Please try again in a minute.'},429,{'Retry-After':'60'});
  }
  try{
   if(path==='/api/partner'){
    if(!(await edge.partner.limit({key:networkKey})).success)return denied('partner');
   }else{
    const privateRequest=c.req.method==='POST' && (path==='/api/desk'||path==='/api/organisers');
    const account=privateRequest ? signedAccountKey(c,authConfig) : undefined;
    if(account){
     if(!(await edge.account.limit({key:account})).success)return denied('account');
    }else{
     // Fixed groups keep sign-in bursts and cached public reads independent.
     const group=path==='/api/updates'?'updates':
      path==='/auth/google'||path==='/auth/callback'?'oauth':'public';
     if(!(await edge.public.limit({key:group+':'+networkKey})).success)return denied(group);
    }
    if(!(await edge.network.limit({key:networkKey})).success)return denied('network');
   }
  }catch{
   return c.json({error:'Protection unavailable.'},503,{'Retry-After':'60'});
  }
  return next();
 });
 app.use('/api/*',async(c,next)=>{
  if(c.req.method==='POST'){
   const type=(c.req.header('content-type')||'').split(';')[0].trim();
   const channel=c.req.path==='/api/partner'?'partner':'desk';
   if(!checkAuthOrigin(c.req.raw,authConfig.origin)||c.req.header('origin')!==authConfig.origin||c.req.header('x-genesis')!==channel)
    return c.json({error:'Use the official event site and retry.'},403);
   if(type==='multipart/form-data'&&c.req.path==='/api/desk')return next();
   if(type!=='application/json')return c.json({error:'JSON required.'},415);
   return bodyLimit({maxSize:24576})(c,next);
  }
  return next();
 });
 app.use('/api/desk',desk.checkUpload);
 app.use('/api/desk',bodyLimit({maxSize:limits.image+16384}));
 app.onError((error,c)=>{
  if(error instanceof StorageUnavailable)return c.json({error:error.message},503,{'Retry-After':'60'});
  if(error instanceof HTTPException&&error.status===413)return c.json({error:'Request too large. Images must be 1.9 MB or smaller.'},413);
  c.header('Retry-After','60');
  return c.json({error:'Unable to save or load this request. Retry shortly.'},503);
 });
 // The original service throws a Response for user-facing validation errors.
 app.use('/api/*',async(c,next)=>{
  try{await next()}catch(err){if(err instanceof Response)return err;throw err}
 });
 app.get('/auth/google',auth.signIn);
 app.get('/auth/callback',auth.callback);
 app.post('/auth/logout',auth.logout);
 app.get('/api/challenge',c=>{
  const siteKey=env.TURNSTILE_SITE_KEY||'';
  if(siteKey&&[env.TURNSTILE_SECRET_KEY,authConfig.secret,authConfig.clientSecret,env.GENESIS_APPLICATION_KEY,env.RESEND_API_KEY].includes(siteKey))
   return c.json({error:'Verification unavailable.'},503);
  return c.json({siteKey});
 });
 app.get('/api/health',pub.health);
 app.get('/api/updates',pub.updates);
 app.post('/api/desk',desk.handle);
 app.post('/api/partner',pub.partner);
 app.post('/api/organisers',createOrganiserController(env,authConfig));
 return app;
}
