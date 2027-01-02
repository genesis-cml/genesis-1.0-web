import {validateProof} from './proofImage.js';
import {keyFor} from './shields.js';
import {type GuardedStorage} from './storageQuota.js';
// The event's later pass and presentation operations stay offline.
import {applicationVault, valid, fail, teamFields, token, hash, cap, json} from './eventService.js';
import type {EventEnv, AuthUser, Row} from '../models/types.js';

const demoBank={
 demo:true, holder:'GENESIS Demo Account', bank:'Demo Bank',
 account:'DEMO ONLY · 0000 0000 0000',ifsc:'DEMO0000000',branch:'Demo branch · no real account'
};
type Person={name:string;email:string;phone:string;college:string};
export async function registration(env:EventEnv & {BUCKET:GuardedStorage},user:AuthUser,b:Row) {
 const {op}=b;
 const db=env.DB!;
 const isOpen=async()=> (await db.prepare('SELECT is_open FROM v1_registration_control WHERE id=1').first())?.is_open===1;
 if(!user){
  if(op==='registration')return json({authenticated:false,registrationOpen:await isOpen()});
  fail('Sign in with the team lead’s Google account to continue.',401);
 }
 const store=env.BUCKET!,email=user.email.toLowerCase();
 const applicant=await hash(user.userId);
 const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 const row=await db.prepare('SELECT * FROM applications WHERE applicant=?').bind(applicant).first();
 if(row&&(!row.demo||!['payment','submitted','confirmed'].includes(row.stage))){
  fail('A prior registration already exists. Please contact the registration head.',409);
 }
 const a=row?await vault.open(row):null;
 const now=Date.now();
 const used="(SELECT count(*) FROM teams)+(SELECT count(*) FROM applications WHERE stage IN ('payment','submitted','confirmed'))";
 if(op==='registration'){
  if(!row){
   const count=await db.prepare('SELECT '+used+' AS n,is_open FROM v1_registration_control WHERE id=1').first();
   return json({authenticated:true,email,leadName:user.displayName||'',registrationOpen:count?.is_open===1,available:count?.is_open===1&&Number(count.n)<cap});
  }
  return json({authenticated:true,email,id:row.id,name:a.name,domain:a.domain,count:a.people.length,
   stage:row.stage,correction:row.stage==='payment'?a.correction:undefined,code:row.stage==='confirmed'?a.code:undefined,fee:1000,demo:true,bank:row.stage==='payment'?demoBank:undefined});
 }
 if(op==='apply'){
    if(row)fail('This account already has a registration. Reload to continue.',409);
    if(b.consent!=='yes')fail('Confirm consent before completing registration.');
    let list;
    try{list=JSON.parse(valid(b.people,6000))}catch{fail('Enter each participant’s details.')}
    if(!Array.isArray(list)||list.length<2||list.length>4)fail('A team needs 2 to 4 members, including the lead.');
    const teamCollege=valid(b.college||'',120,true);
    const people:Person[]=[],id=token();

    for(const [i,p] of list.entries()){
     const name=valid(p?.name),college=valid(p?.college||teamCollege,120),addr=valid(p?.email,254).toLowerCase();
     const phone=valid(p?.phone,25).replace(/[\s()-]/g,'').replace(/^(\+91|91)(?=\d{10}$)/,'');
     if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)||!/^[6-9]\d{9}$/.test(phone)||/[\r\n]/.test(name))fail('Check the name, phone and email for member '+(i+1)+'.');
     if(!i&&addr!==email)fail('Use the sign-in email for the team lead.');
     if(people.some(q=>q.email===addr||q.phone===phone))fail('Use a different email and mobile number for each participant.');
     people.push({name,college,email:addr,phone});
    }
    const names=people.map(p=>p.name).join('\n'),college=teamCollege||people[0].college;
    const {name,domain,slug}=teamFields({...b,names,college});
    const nameKey=await hash(slug);
    const payload=await vault.seal(id,{name,domain,college,names,email,people,bank:demoBank,consent:now});
    // A single SQL write checks capacity and both unique keys under the same lock.
    const result=await db.prepare(`INSERT OR IGNORE INTO applications
      (id,applicant,payload,created,stage,demo,nameKey,updated)
      SELECT ?,?,?,?,'payment',1,?,? WHERE (${used})<?
      AND EXISTS(SELECT 1 FROM v1_registration_control WHERE id=1 AND is_open=1)
      AND NOT EXISTS(SELECT 1 FROM teams WHERE slug=?)`)
      .bind(id,applicant,payload,now,nameKey,now,cap,slug).run();
    if(!result.meta.changes&&!await isOpen())fail('Registration opens soon',403);
    if(!result.meta.changes)fail('That team name or account is taken, or capacity has been reached. Check your details and refresh.',409);
    return json({saved:true,id,stage:'payment',fee:1000,bank:demoBank});
 }
 if(op!=='pay'||!row||row.id!==b.id||row.stage!=='payment'||!a.bank?.demo)
  fail('Refresh to check the status of this application.',409);
 const utr=typeof b.utr==='string'?b.utr.trim():'';
 if(!/^[A-Za-z0-9]{8,35}$/.test(utr)||!/[0-9]/.test(utr))
  fail('Enter a sample UTR/RRN Number with 8–35 letters or digits, including at least one digit.');
 const file=b.file;
 if(!(file instanceof File))fail('Attach a sample JPG or PNG screenshot.');
 const type=await validateProof(file);
 const key='private/'+row.id+'/'+token(),ref=utr.toUpperCase();
 const utrKey='v2:'+keyFor(env.GENESIS_APPLICATION_KEY!,'utr',ref);
 // Existing registrations had per-application digests. Compare those in place
 // without exposing or rewriting historical receipts. The unique index settles races.
 const {results}=await db.prepare("SELECT id,utrKey FROM applications WHERE utrKey IS NOT NULL AND (utrKey=? OR utrKey NOT LIKE 'v2:%')")
   .bind(utrKey).all();
 for(const prior of results){
  if(prior.utrKey===utrKey||prior.utrKey===await hash(prior.id+':'+ref)||prior.utrKey===await hash(ref))
   fail('That reference is already in use. Check the number or contact the organisers.',409);
 }
 delete a.correction;
 a.receipt={key,type,utr:utr.toUpperCase(),submitted:now};
 const payload=await vault.seal(row.id,a);
 await store.put(key,await vault.lock(key,file),{httpMetadata:{contentType:'application/octet-stream'}});
 try{
  const saved=await db.prepare("UPDATE OR IGNORE applications SET stage='submitted',payload=?,utrKey=?,updated=? WHERE id=? AND applicant=? AND stage='payment' AND demo=1 AND payload=? AND EXISTS(SELECT 1 FROM r2_objects WHERE application=applications.id AND object_key=? AND state='staged')")
   .bind(payload,utrKey,now,row.id,applicant,row.payload,key).run();
  if(saved.success===false)throw Error('Registration update failed');
  if(saved.meta.changes!==1)fail('The application changed. Refresh to see the saved status.',409);
 }catch(error){
  await store.reconcile(key).catch(()=>console.error('Screenshot reconciliation deferred'));
  throw error;
 }
 // The submission is durable. Cron can finish bookkeeping after a lost reply.
 await store.settle(key).catch(()=>console.error('Screenshot reconciliation deferred'));
 return json({saved:true,id:row.id,stage:'submitted',demo:true});
}
