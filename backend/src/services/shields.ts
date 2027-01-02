import {createHmac} from 'node:crypto';
import type {Database,EventEnv} from '../models/types.js';
import {fail,json} from './eventService.js';

const policy={
 partner:[3,600],apply:[5,600],status:[30,60],change:[30,60],export:[5,60],
 email:[10,60],proof:[15,60],read:[90,60],code:[12,60]
} as const;
export function keyFor(secret:string,domain:string,value:string){
 return createHmac('sha256',secret).update(domain+'\0'+value).digest('hex');
}
// One atomic, bounded rolling window per principal. Use the database clock,
// not separate isolate clocks. Failed claims cannot extend the window.
export async function charge(db:Database,secret:string,scope:keyof typeof policy,principal:string){
 const [max,seconds]=policy[scope];
 const key=keyFor(secret,scope,principal);
 const result=await db.prepare(`INSERT INTO v1_budgets(scope,times,expires)
  VALUES(?,json_array(unixepoch('subsec')),unixepoch()+?+1)
  ON CONFLICT(scope) DO UPDATE SET
    times=json_insert(CASE WHEN json_array_length(times)>=? THEN json_remove(times,'$[0]') ELSE times END,
      '$[#]',unixepoch('subsec')), expires=excluded.expires
    WHERE json_array_length(times)<? OR json_extract(times,'$[0]')<=unixepoch('subsec')-?`)
  .bind(key,seconds,max,max,seconds).run();
 if(result.success===false||![0,1].includes(result.meta.changes))fail('Protection temporarily unavailable.',503);
 if(!result.meta.changes){
  const r=json({error:'Too many requests. Please wait before trying again.'},429);
  r.headers.set('Retry-After',String(seconds));throw r;
 }
}
// Public Cloudflare success fixtures. These are not credentials for any account.
export const demoTurnstile={site:'1x00000000000000000000AA',secret:'1x0000000000000000000000000000000AA'} as const;
export const loopback=(origin:string|undefined)=>/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(origin||'');
export async function verifyChallenge(env:EventEnv,action:'partner'|'registration',token:unknown){
 const secret=env.TURNSTILE_SECRET_KEY,site=env.TURNSTILE_SITE_KEY;
 // The Worker independently requires both keys. Local-only development can omit both.
 if(!secret&&!site&&loopback(env.GENESIS_ORIGIN))return;
 if(!secret||!site||secret===site||!env.GENESIS_ORIGIN)fail('Verification is unavailable.',503);
 if(typeof token!=='string'||!token.trim()||token.length>2048)fail('Please complete verification.',403);
 // The test pair returns example.com without an action. Only the dedicated
 // local runner can opt in. Never weaken hostname or action checks on HTTPS.
 const demo=env.localTurnstileTest===true&&loopback(env.GENESIS_ORIGIN)&&site===demoTurnstile.site&&secret===demoTurnstile.secret;
 if(!demo&&(site===demoTurnstile.site||secret===demoTurnstile.secret))fail('Test keys require local Cloudflare mode.',503);
 let result;
 try{
  const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
   body:new URLSearchParams({secret,response:token})
  });
  if(!res.ok)throw Error();
  result=await res.json() as {success:boolean;hostname:string;action:string};
 }catch{fail('Verification is temporarily unavailable. Please retry.',503)}
 if(demo&&result?.success===true&&result.hostname==='example.com'&&!result.action)return;
 if(result?.success!==true||result.action!==action||result.hostname!==new URL(env.GENESIS_ORIGIN).hostname)
  fail('Verification expired or failed. Please retry.',403);
}

