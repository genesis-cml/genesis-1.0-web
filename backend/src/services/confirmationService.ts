import {applicationVault,fail,hash,token} from './eventService.js';
import type {EventEnv,Row,Database} from '../models/types.js';
export const live=(env:EventEnv)=>env.GENESIS_MAIL_MODE==='live'&&!!env.RESEND_API_KEY&&!!env.GENESIS_FROM;
export function audit(db:Database,email:string,action:string,subject:string){
 return db.prepare('INSERT INTO v1_audit(id,actor,action,subject,created) VALUES(?,?,?,?,?)')
  .bind(token(),email,action,subject,Date.now());
}
export function letter(a:Row,i:number){
 const participant=a.people[i];
 return [
  'Hello '+participant.name+',','',
  'Your registration for GENESIS 1.0 at Global Academy of Technology, Bengaluru is confirmed.',
  'Team: '+a.name,'Domain: '+a.domain,'Role: '+(i===0?'Team lead':'Member'),
  'Team code: '+a.code,'Team dashboard: '+a.dashboard,
  'The dashboard is coming soon. Keep this code within your team.','',
  'The payment step was a demonstration. This email is not proof of payment. No transfer is requested.',
  'GENESIS organising team'
 ].join('\n');
}

// Store a single encrypted code and all delivery jobs in the same D1 transaction.
// If two organisers click together only the winning payload creates jobs.
export async function confirm(env:EventEnv,id:string,actor:string,revision:string){
 const db=env.DB!,vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 const row=await db.prepare("SELECT * FROM applications WHERE id=? AND demo=1 AND stage='submitted'").bind(id).first();
 if(!row)fail('Only a submitted registration can be confirmed. Please refresh.',409);
 if(revision!==await hash(row.payload))fail('Registration changed. Refresh and review the latest screenshot.',409);
 const a=await vault.open(row);
 if(!a.receipt?.key||!a.bank?.demo)fail('Missing demonstration receipt.',409);
 const now=Date.now();
 a.code='GEN-'+token().slice(0,16).toUpperCase();a.confirmed=now;
 a.dashboard=env.GENESIS_ORIGIN+'/desk';
 const payload=await vault.seal(id,a);
 const [changed]=await db.batch([
  db.prepare("UPDATE applications SET payload=?,stage='confirmed',updated=? WHERE id=? AND stage='submitted' AND payload=?")
    .bind(payload,now,id,row.payload),
  ...a.people.map((_:unknown,i:number)=>db.prepare(`INSERT INTO v1_mail(application,member,state,due)
   SELECT id,?,?,? FROM applications WHERE id=? AND payload=?`).bind(i,live(env)?'pending':'preview',now,id,payload)),
  db.prepare("INSERT INTO v1_audit(id,actor,action,subject,created) SELECT ?,?,'confirm',id,? FROM applications WHERE id=? AND payload=?")
   .bind(token(),actor,now,id,payload)
 ]);
 if(!changed.meta.changes)fail('Already confirmed. Refresh for the latest delivery status.',409);
}

// A lease protects cron and inline delivery from racing. A stable provider key
// handles a lost response. Never log addresses, codes, messages or raw errors.
export async function deliver(env:EventEnv,application?:string){
 if(!live(env))return;
 const db=env.DB!,vault=await applicationVault(env.GENESIS_APPLICATION_KEY),now=Date.now();
 const {results}=await db.prepare(`SELECT application,member FROM v1_mail WHERE state IN ('pending','sending')
  AND due<=? AND (? IS NULL OR application=?) ORDER BY due,application,member LIMIT 8`)
  .bind(now,application??null,application??null).all();
 const cache=new Map<string,Row>();
 for(const job of results){
  const id=job.application,i=job.member;
  const claim=await db.prepare(`UPDATE v1_mail SET state='sending',attempts=attempts+1,due=?
   WHERE application=? AND member=? AND state IN ('pending','sending') AND due<=?
   RETURNING attempts`).bind(now+120000,id,i,now).first();
  if(!claim)continue;
  let providerId='',error='Network or provider error';
  try{
   if(!cache.has(id)){
    const row=await db.prepare("SELECT id,payload FROM applications WHERE id=? AND stage='confirmed'").bind(id).first();
    if(!row)throw Error('No confirmed registration');
    cache.set(id,await vault.open(row));
   }
   const a=cache.get(id)!;
   const res=await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(4500),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'genesis-v1-'+id+'-'+i},
    body:JSON.stringify({from:env.GENESIS_FROM,to:[a.people[i].email],subject:'GENESIS 1.0 · Registration confirmed',text:letter(a,i)})
   });
   if(res.ok)providerId=(await res.json() as {id:string}).id;
   else error='Provider HTTP '+res.status;
  }catch{}
  await db.prepare(`UPDATE v1_mail SET state=?,provider_id=?,last_error=?,due=?
   WHERE application=? AND member=? AND state='sending' AND attempts=?`)
   .bind(providerId?'accepted':claim.attempts>=5?'failed':'pending',providerId||null,
    providerId?null:error,Date.now()+60000*2**Math.min(5,claim.attempts-1),id,i,claim.attempts).run();
 }
}
