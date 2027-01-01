import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {HTTPException} from 'hono/http-exception';
import type {GoogleAuthConfig} from '../services/authService.js';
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
}

export function createApp({db,storage,env:settings,authConfig,storageMode,uploadLimit}:AppRuntime){
 const env={...settings,DB:db,BUCKET:storage};
 const app=new Hono();
 const auth=createAuthController(db,authConfig);
 const desk=createDeskController(env,authConfig,uploadLimit);
 const pub=createPublicController(db,env,authConfig,storageMode);
 app.use('*',securityHeaders);
 app.use('*',async(c,next)=>{
  await next();
  c.header('Cache-Control','private, no-store, max-age=0');
  c.header('CDN-Cache-Control','no-store');
 });
 app.use('/api/*',async(c,next)=>{
  if(c.req.method==='POST'){
   const type=c.req.header('content-type')||'';
   const channel=c.req.path==='/api/partner'?'partner':'desk';
   if(!checkAuthOrigin(c.req.raw,authConfig.origin)||c.req.header('origin')!==authConfig.origin||c.req.header('x-genesis')!==channel)
    return c.json({error:'Use the official event site and retry.'},403);
   if(type.startsWith('multipart/form-data')&&c.req.path==='/api/desk')return next();
   if(!type.startsWith('application/json'))return c.json({error:'JSON required.'},415);
   return bodyLimit({maxSize:24576})(c,next);
  }
  return next();
 });
 app.use('/api/desk',desk.checkUpload);
 app.use('/api/desk',bodyLimit({maxSize:limits.image+16384}));
 app.onError((error,c)=>{
  if(error instanceof StorageUnavailable)return c.json({error:error.message},503);
  if(error instanceof HTTPException&&error.status===413)return c.json({error:'Request too large. Images must be 1.9 MB or smaller.'},413);
  console.error('Request failed',c.req.path,error.name);
  return c.json({error:'Unable to save or load this request. Retry shortly.'},503);
 });
 // The original service throws a Response for user-facing validation errors.
 app.use('/api/*',async(c,next)=>{
  try{await next()}catch(err){if(err instanceof Response)return err;throw err}
 });
 app.get('/auth/google',auth.signIn);
 app.get('/auth/callback',auth.callback);
 app.get('/auth/logout',auth.logout);
 app.get('/api/health',pub.health);
 app.get('/api/updates',pub.updates);
 app.post('/api/desk',desk.handle);
 app.post('/api/partner',pub.partner);
 app.post('/api/organisers',createOrganiserController(env,authConfig));
 return app;
}
