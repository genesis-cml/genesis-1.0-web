import type {Context} from 'hono';
import {resolveUser, type GoogleAuthConfig} from '../services/authService.js';
import {registration} from '../services/registrationService.js';
import type {EventEnv,Row} from '../models/types.js';

export function createDeskController(env:EventEnv,authConfig:GoogleAuthConfig){
 return {async handle(c:Context){
  const ct=c.req.header('content-type')||'';
  let b:Row;
  try{
   if(ct.startsWith('application/json')){
    b=await c.req.json();
    if(!b||!['registration','apply'].includes(b.op))return c.json({error:'Action unavailable.'},403);
    if(Object.keys(b).some(k=>!['op','name','domain','college','people','consent'].includes(k)))
     return c.json({error:'Unexpected registration field.'},400);
   }else if(ct.startsWith('multipart/form-data')){
    if(!resolveUser(c,authConfig))return c.json({error:'Sign in to upload a sample screenshot.'},401);
    const form=await c.req.formData();
    if(form.get('op')!=='pay'||[...form.keys()].length!==(form.has('utr')?4:3)||!['op','id','file'].every(k=>form.has(k)))
      return c.json({error:'Only the demo payment screenshot is accepted.'},400);
    b=Object.fromEntries(form);
   }else return c.json({error:'Unsupported request format.'},415);
  }catch{return c.json({error:'Invalid request.'},400)}
  return registration(env,resolveUser(c,authConfig),b);
 }};
}
