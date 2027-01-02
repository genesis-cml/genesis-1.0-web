import type { Context } from 'hono';
import {charge} from '../services/shields.js';
import {limits} from '../services/storageQuota.js';
import {accountKey,resolveUser, type GoogleAuthConfig } from '../services/authService.js';
import {review,restoreRegistration} from '../services/reviewService.js';
import type {GuardedStorage} from '../services/storageQuota.js';
import { applicationVault, hash, cap, eventUpdates, token, valid } from '../services/eventService.js';
import type { EventEnv, Row, Database } from '../models/types.js';

import {confirm,deliver,audit,live} from '../services/confirmationService.js';
import {workbook} from '../services/exportService.js';

const scopes:Record<string,string[]>={technical:['registrations','partners','access'],registration:['registrations'],partners:['partners']};
const visible="demo=1 AND stage IN ('payment','submitted','confirmed')";

// Build the overview from the same permission scopes as the directories.
// Keep contact details, uploads and messages out of the initial page response.
async function deskOverview(db:Database,env:EventEnv,sections:string[]){
 const summary:Row={};
 if(sections.includes('registrations')){
  const counts=await db.prepare(`SELECT
   COUNT(*) registrations,
   COUNT(CASE WHEN stage='submitted' THEN 1 END) submitted,
   COUNT(CASE WHEN stage='payment' THEN 1 END) payment,
   MIN(CASE WHEN stage='submitted' THEN updated END) oldest
   FROM applications WHERE ${visible}`).first();
  const used=await db.prepare(`SELECT (SELECT COUNT(*) FROM teams)+
   (SELECT COUNT(*) FROM applications WHERE stage IN ('payment','submitted','confirmed')) AS n`).first();
  const {results}=await db.prepare("SELECT id,payload FROM applications WHERE demo=1 AND stage='confirmed'").all();
  // The team size and domain are inside the encrypted payload. Only send counts.
  const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
  const domains:Record<string,number>=Object.create(null);
  let participants=0;
  await Promise.all(results.map(async row=>{
   const team=await vault.open(row);
   participants+=team.people.length;
   domains[team.domain]=(domains[team.domain]||0)+1;
  }));
  const control=await db.prepare('SELECT is_open,revision FROM v1_registration_control WHERE id=1').first();
  summary.registrations={...counts,open:control?.is_open===1,revision:control?.revision,confirmed:results.length,domains,participants,cap,available:Math.max(0,cap-Number(used?.n))};
 }
 if(sections.includes('partners')){
  const {results:interests}=await db.prepare('SELECT interest,COUNT(*) AS n FROM partner_enquiries GROUP BY interest ORDER BY n DESC,interest').all();
  const {results:recent}=await db.prepare('SELECT id,org,interest,created FROM partner_enquiries ORDER BY created DESC,id LIMIT 3').all();
  summary.partners={total:interests.reduce((sum,row)=>sum+row.n,0),interests,recent};
 }
 if(sections.includes('access'))summary.updates=await eventUpdates(db,true);
 return summary;
}

async function sendDeskMail(env:EventEnv,actor:string,id:string,to:string,subject:string,text:string){
 if(!live(env))return 'preview';
 if(!/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(to))return 'failed';
 try{
  const key=await hash(JSON.stringify([id,to,subject,text]));
  const response=await fetch('https://api.resend.com/emails',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'desk-'+key},
   body:JSON.stringify({from:env.GENESIS_FROM,to:[to],subject,text})
  });
  if(!response.ok)return 'failed';
  await audit(env.DB!,actor,'deskEmail',id).run();
  return 'accepted';
 }catch{return 'failed'}
}

export function createOrganiserController(env:EventEnv & {BUCKET:GuardedStorage},auth:GoogleAuthConfig){
 const db=env.DB!;
 const owner=env.GENESIS_OWNER?.trim().toLowerCase();
 return async (c:Context)=>{
  const actor=await resolveUser(c,auth,db);
  if(!actor)return c.json({error:'Sign in with your organiser account.'},401);
  const email=actor.email;
  const role=email===owner?'technical':(await db.prepare('SELECT role FROM v1_staff WHERE email=?').bind(email).first())?.role;
  const sections=Object.hasOwn(scopes,role)?scopes[role]:null;
  if(!sections)return c.json({error:'This Google account does not have organiser access.'},403);
  const input:Row=await c.req.json().catch(()=>null);
  if(!input||typeof input.op!=='string'||(input.id!==undefined&&typeof input.id!=='string'))return c.json({error:'Invalid operation.'},400);
  const data:Row={...input,section:input.section??sections[0]};
  const account={actor:email,role,sections,live:live(env)};
  const denied=()=>c.json({error:'You do not have permission for this section.'},403);
  if(!sections.includes(data.section))return denied();
  const budget=(scope:Parameters<typeof charge>[2])=>charge(db,auth.secret!,scope,actor.userId);
  if(['overview','session','activity','list','removed'].includes(data.op))await budget('read');
  else if(data.op==='receipt')await budget('proof');
  else if(data.op==='teamCode')await budget('code');
  else if(data.op==='export')await budget('export');
  else {
   await budget('change');
   if(data.op==='reply'||data.op==='retry'||(data.op==='rejectReceipt'&&data.notify))await budget('email');
  }
  if(data.op==='activity'){
   if(email!==owner||data.section!=='access')return denied();
   // Keep the payloads server-side. Only the owner receives the activity summaries.
   const {results}=await db.prepare(`SELECT l.id,l.actor,l.action,l.created,l.subject,
     a.payload AS team,r.payload AS archive,b.message,p.org
     FROM v1_audit l
     LEFT JOIN applications a ON a.id=l.subject AND a.demo=1
     LEFT JOIN v1_removed_registrations r ON r.id=l.id
     LEFT JOIN bulletins b ON b.id=l.subject
     LEFT JOIN partner_enquiries p ON p.id=l.subject
     ORDER BY l.rowid DESC LIMIT 30`).all();
   const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
   const items=await Promise.all(results.map(async row=>{
    let subject=row.message||row.org||row.subject;
    try{
     if(row.archive)subject=(await vault.open({id:row.id,payload:row.archive})).team;
     else if(row.team)subject=(await vault.open({id:row.subject,payload:row.team})).name;
    }catch{subject=row.subject}
    // An unavailable team name must never turn an internal key into a public label.
    if(subject===row.subject&&/^[a-f0-9]{32}$/.test(subject))subject='Record unavailable';
    return {actor:row.actor,action:row.action,subject,created:row.created};
   }));
   return c.json({actor:email,items});
  }
  if(data.op==='reply'){
   const message=valid(data.message,3000);
   if(!/^[a-f0-9]{32,64}$/.test(data.id)||typeof data.id!=='string')return c.json({error:'Invalid record.'},400);
   let to:string,subject:string,text:string;
   if(data.section==='partners'){
    const row=await db.prepare('SELECT email FROM partner_enquiries WHERE id=?').bind(data.id).first();
    if(!row)return c.json({error:'Enquiry unavailable.'},404);
    to=row.email;subject='GENESIS 1.0 · Partnership enquiry';text=message;
   }else if(data.section==='registrations'){
    const row=await db.prepare("SELECT id,payload FROM applications WHERE id=? AND demo=1 AND stage='payment'").bind(data.id).first();
    if(!row||await hash(row.payload)!==data.revision)return c.json({error:'Refresh to check the latest payment status.'},409);
    const a=await (await applicationVault(env.GENESIS_APPLICATION_KEY)).open(row);
    if(!a.correction)return c.json({error:'No correction requested.'},409);
    to=a.people[0].email;subject='GENESIS 1.0 · Please update your payment proof';
    text=message+'\n\nSign in with your team lead account and resubmit payment proof at '+env.GENESIS_ORIGIN+'/register';
   }else return denied();
   return c.json({delivery:await sendDeskMail(env,email,data.id,to,subject,text)});
  }
  if(data.op==='session')return c.json({actor:email,role});
  if(data.op==='overview'){
   const summary=await deskOverview(db,env,sections);
   if(sections.includes('access')){
    const q=await db.prepare(`SELECT CASE WHEN month=strftime('%Y-%m','now') THEN writes ELSE 0 END w,
     CASE WHEN month=strftime('%Y-%m','now') THEN reads ELSE 0 END r,
     (SELECT COALESCE(SUM(bytes),0) FROM r2_objects) b FROM r2_quota WHERE id=1`).first();
    if(!q||Math.max(q.w/limits.writes,q.r/limits.reads,q.b/limits.bytes)>=.8)
     summary.storageWarning='Private storage is unavailable or at least 80% of a storage limit has been used. Check capacity before accepting more screenshots.';
   }
   const profile=await db.prepare('SELECT name FROM v1_member_names WHERE email=?').bind(email).first();
   return c.json({...account,summary,name:profile?.name,isOwner:email===owner,serverTime:Date.now()});
  }
  if(data.section==='access'){
   if(data.op==='setRegistrationOpen'){
    if(typeof data.open!=='boolean'||!Number.isSafeInteger(data.revision)||data.revision<0)
     return c.json({error:'Choose a valid registration setting.'},400);
    // Only the first decision on this revision can commit and create an audit entry.
    const decision=token();
    const [,saved]=await db.batch([
     db.prepare(`INSERT INTO v1_audit(id,actor,action,subject,created)
      SELECT ?,?,?,'registrations',? FROM v1_registration_control
      WHERE id=1 AND revision=? AND is_open<>?`)
      .bind(decision,email,data.open?'open registration':'close registration',Date.now(),data.revision,Number(data.open)),
     db.prepare(`UPDATE v1_registration_control SET is_open=?,revision=revision+1
      WHERE id=1 AND EXISTS(SELECT 1 FROM v1_audit WHERE id=?)`).bind(Number(data.open),decision)
    ]);
    if(!saved.meta.changes)return c.json({error:'Registration settings changed. Refresh the overview.'},409);
    return c.json({saved:true,open:data.open});
   }
   if(data.op==='deleteUpdate'){
    const current=(await eventUpdates(db,true)).find(x=>x.id===data.id);
    if(!current||current.updated!==data.updated)return c.json({error:'Update changed. Refresh and try again.'},409);
    // Empty rows suppress built-in announcements that would otherwise reappear.
    const decision=token(),now=Date.now();
    const [saved]=await db.batch([
     db.prepare(`INSERT INTO v1_audit(id,actor,action,subject,created)
      SELECT ?,?,'delete update',?,? WHERE COALESCE((SELECT updated FROM bulletins WHERE id=?),0)=?`)
      .bind(decision,email,current.message,now,current.id,current.updated),
     db.prepare(`INSERT INTO bulletins(id,message,active,updated)
      SELECT ?,'',0,? WHERE EXISTS(SELECT 1 FROM v1_audit WHERE id=?)
      ON CONFLICT(id) DO UPDATE SET message='',active=0,updated=excluded.updated`).bind(current.id,now,decision)
    ]);
    if(!saved.meta.changes)return c.json({error:'Update changed. Refresh and try again.'},409);
    return c.json({saved:true});
   }
   if(data.op==='saveUpdate'){
    const message=valid(data.message,180).replace(/\s+/g,' ');
    if(typeof data.publish!=='boolean')return c.json({error:'Choose a visibility setting.'},400);
    if(data.id!==undefined){
     const existing=(await eventUpdates(db,true)).find(n=>n.id===data.id);
     if(!existing||existing.updated!==data.updated)return c.json({error:'This update changed. Refresh the overview before editing.'},409);
    }
    const id=data.id??token(),decision=token(),now=Date.now();
    const [saved]=await db.batch([
     db.prepare(`INSERT INTO v1_audit(id,actor,action,subject,created)
      SELECT ?,?,?,?,? WHERE COALESCE((SELECT updated FROM bulletins WHERE id=?),0)=?`)
      .bind(decision,email,data.publish?'publish update':'hide update',message,now,id,data.id===undefined?0:data.updated),
     db.prepare(`INSERT INTO bulletins(id,message,active,updated)
      SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM v1_audit WHERE id=?)
      ON CONFLICT(id) DO UPDATE SET message=excluded.message,active=excluded.active,updated=excluded.updated`)
      .bind(id,message,Number(data.publish),now,decision)
    ]);
    if(!saved.meta.changes)return c.json({error:'Update changed. Refresh and try again.'},409);
    return c.json({saved:true});
   }
   const saveName=(target:string)=>db.prepare(`INSERT INTO v1_member_names(email,name)
    SELECT ?,? WHERE ?=1 OR EXISTS(SELECT 1 FROM v1_staff WHERE email=?)
    ON CONFLICT(email) DO UPDATE SET name=excluded.name`)
    .bind(target,valid(data.name,80).replace(/\s+/g,' '),Number(target===owner),target);
   if(data.op==='renameSelf'){
    await db.batch([saveName(email),audit(db,email,'rename',email)]);
    return c.json({saved:true});
   }
   if(data.op==='grant'||data.op==='editMember'||data.op==='revoke'){
    const target=String(data.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)||target.length>254||target===owner||target===email)
     return c.json({error:'Use a valid address other than your own or the owner’s.'},400);
    if(data.op==='revoke'){
     await db.batch([
      db.prepare('DELETE FROM v1_staff WHERE email=?').bind(target),
      db.prepare('DELETE FROM v1_member_names WHERE email=?').bind(target),
      db.prepare('DELETE FROM v1_sessions WHERE account=?').bind(accountKey(auth.secret!,target)),
      audit(db,email,'revoke',target)
     ]);
     return c.json({saved:true});
    }
    if(typeof data.role!=='string'||!Object.hasOwn(scopes,data.role))return c.json({error:'Select a valid role.'},400);
    const editing=data.op==='editMember';
    const existing=await db.prepare('SELECT email FROM v1_staff WHERE email=?').bind(target).first();
    if(editing!==!!existing)return c.json({error:editing?'Member no longer exists. Refresh the page.':'This member already has access. Use Edit to make changes.'},409);
    const change=editing?db.prepare('UPDATE v1_staff SET role=?,changed=? WHERE email=?').bind(data.role,Date.now(),target)
     :db.prepare('INSERT INTO v1_staff(email,role,changed) VALUES(?,?,?)').bind(target,data.role,Date.now());
    const changes=[change];
    changes.push(db.prepare('DELETE FROM v1_sessions WHERE account=?').bind(accountKey(auth.secret!,target)));
    if(editing||data.name!==undefined)changes.push(saveName(target));
    changes.push(audit(db,email,(editing?'edit ':'grant ')+data.role,target));
    const [result]=await db.batch(changes);
    if(!result.meta.changes)return c.json({error:'Member changed. Refresh the page.'},409);
    return c.json({saved:true});
   }
   if(data.op!=='list')return denied();
   const {results}=await db.prepare(`SELECT s.email,s.role,n.name FROM v1_staff s
    LEFT JOIN v1_member_names n ON n.email=s.email WHERE s.email<>? ORDER BY s.email`).bind(owner).all();
   const profile=await db.prepare('SELECT name FROM v1_member_names WHERE email=?').bind(owner).first();
   return c.json({...account,owner,ownerName:profile?.name,section:'access',items:results});
  }
  const partners=data.section==='partners';
  if(!['list','export'].includes(data.op)){
   if(partners||!sections.includes('registrations'))return denied();
   if(data.op==='teamCode'){
    if(!/^[a-f0-9]{32}$/.test(data.id))return c.json({error:'Invalid team.'},400);
    const row=await db.prepare("SELECT id,payload FROM applications WHERE id=? AND demo=1 AND stage='confirmed'").bind(data.id).first();
    if(!row)return c.json({error:'Confirmed team unavailable.'},404);
    const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
    const {code}=await vault.open(row);
    if(!code)return c.json({error:'Code unavailable.'},404);
    await audit(db,email,'viewTeamCode',data.id).run();
    return c.json({actor:email,code});
   }
   if(data.op==='removed'){
    const before=data.before??Number.MAX_SAFE_INTEGER;
    if(!Number.isSafeInteger(before)||before<1)return c.json({error:'Invalid cursor.'},400);
    const {results}=await db.prepare(`SELECT sequence,id,payload FROM v1_removed_registrations
     WHERE sequence<? ORDER BY sequence DESC LIMIT 13`).bind(before).all();
    const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
    const items=await Promise.all(results.slice(0,12).map(async row=>{
     // Never expose the recovery payload, participant roster or full team code.
     const {team,lead,email,phone,stage,removedBy,removedAt,restore}=await vault.open(row);
     return {id:row.id,team,lead,email,phone,stage,removedBy,removedAt,restorable:!!restore};
    }));
    return c.json({...account,items,next:results.length>12?results[11].sequence:null});
   }
   if(!/^[a-f0-9]{32}$/.test(data.id))return c.json({error:'Invalid application.'},400);
   if(data.op==='restoreRegistration')return c.json(await restoreRegistration(env,email,data));
   if(data.op==='deleteRemoved'){
    if(data.confirmed!==true)return c.json({error:'Confirm deletion of this removed registration record.'},400);
    // Only the opaque archive ID goes into the audit subject. A stale request logs nothing.
    const [,deleted]=await db.batch([
     db.prepare(`INSERT INTO v1_audit(id,actor,action,subject,created)
      SELECT ?,?,'deleteRemoved',id,? FROM v1_removed_registrations WHERE id=?`)
      .bind(token(),email,Date.now(),data.id),
     db.prepare('DELETE FROM v1_removed_registrations WHERE id=?').bind(data.id)
    ]);
    if(!deleted.meta.changes)return c.json({error:'This record has already been deleted. Refresh the list.'},409);
    return c.json({saved:true});
   }
   if(data.op==='rejectReceipt'||data.op==='removeRegistration'){
    const result=await review(env,email,data);
    if(data.op==='rejectReceipt'&&data.notify===true){
     // The handback is already committed. A mail failure must never repeat it.
     try{
      const row=await db.prepare("SELECT id,payload FROM applications WHERE id=? AND demo=1 AND stage='payment'").bind(data.id).first();
      if(row){
       const a=await (await applicationVault(env.GENESIS_APPLICATION_KEY)).open(row);
       if(a.correction===data.reason.trim()){
        const text=a.correction+'\n\nSign in with your team lead account and resubmit payment proof at '+env.GENESIS_ORIGIN+'/register';
        const delivery=await sendDeskMail(env,email,data.id,a.people[0].email,'GENESIS 1.0 · Please update your payment proof',text);
        return c.json({...result,delivery});
       }
      }
     }catch{}
     return c.json({...result,delivery:'failed'});
    }
    return c.json(result);
   }
   if(data.op==='confirm' ||data.op==='retry'){
    if(data.op==='confirm')await confirm(env,data.id,email,data.revision);
    else{
     if(!live(env))return c.json({error:'Live email is disabled.'},409);
     await db.batch([
      db.prepare("UPDATE v1_mail SET state='pending',attempts=0,due=? WHERE application=? AND state IN ('failed','preview')").bind(Date.now(),data.id),
      audit(db,email,'retry',data.id)
     ]);
    }
    // Durable jobs are already committed. The Worker cron recovers an interrupted request.
    try{await deliver(env,data.id)}catch{console.error('Confirmation mail queued for retry')}
    return c.json({saved:true,live:live(env)});
   }
  if(data.op==='receipt'){
   const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
   if(!/^[a-f0-9]{32}$/.test(data.id))return c.json({error:'Invalid registration.'},400);
   const row=await db.prepare("SELECT id,payload FROM applications WHERE id=? AND stage IN ('submitted','confirmed') AND demo=1").bind(data.id).first();
   if(!row)return c.json({error:'Screenshot unavailable.'},404);
   const proof=(await vault.open(row)).receipt;
   if(!proof?.key?.startsWith('private/'+row.id+'/')||!/^private\/[a-f0-9]{32}\/[a-f0-9]{32}$/.test(proof.key)||!['image/png','image/jpeg'].includes(proof.type))
     return c.json({error:'Screenshot unavailable.'},404);
   const obj=await env.BUCKET!.get(proof.key);
   if(!obj)return c.json({error:'File missing from private storage.'},404);
   const bytes=await vault.unlock(proof.key,await obj.arrayBuffer());
   const ext=proof.type==='image/png'?'png':'jpg';
   await audit(db,email,'downloadProof',data.id).run();
   return new Response(bytes,{headers:{
    'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="GENESIS-payment-proof.'+ext+'"',
    'Content-Security-Policy':"default-src 'none'; sandbox"
   }});
  }

   return denied();
  }
  const page=data.page??1;
  if(!Number.isSafeInteger(page)||page<1||page>100000)return c.json({error:'Invalid page.'},400);
  // Registration intake is capped at 80. Search that directory in the browser
  // only after an authorised organiser opens it. Partner intake is unbounded.
  const exporting=data.op==='export',limit=exporting?1001:!partners&&data.directory===true?cap:12;
  const where:string[]=[],args:string[]=[];
  if(partners&&!exporting){
   const text=valid(data.q??'',160,true),interest=valid(data.interest??'',60,true);
   if(text){
    where.push("instr(lower(org||' '||name||' '||email||' '||phone||' '||interest||' '||offer||' '||message),lower(?))>0");
    args.push(text);
   }
   if(interest){where.push('interest=?');args.push(interest)}
   if(data.id!==undefined){
    if(typeof data.id!=='string'||!/^[a-f0-9]{32}$/.test(data.id))return c.json({error:'Invalid enquiry.'},400);
    where.push('id=?');args.push(data.id);
   }
  }
  const filter=where.length?' WHERE '+where.join(' AND '):'';
  const query=partners?
   'SELECT id,name,org,email,phone,interest,offer,message,created FROM partner_enquiries'+filter+' ORDER BY created DESC,id LIMIT ? OFFSET ?':
   'SELECT id,stage,payload,created,updated FROM applications WHERE '+visible+' ORDER BY updated DESC,id LIMIT ? OFFSET ?';
  const {results}=await db.prepare(query).bind(...args,limit,exporting?0:(page-1)*limit).all();
  if(exporting&&results.length>=limit)return c.json({error:'More than 1,000 entries. Use the database export procedure in the hosting guide.'},413);
  const delivery=partners?[]:(await db.prepare('SELECT application,member,state,last_error FROM v1_mail').all()).results;
  const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
  const items=partners?results:await Promise.all(results.map(async row=>{
   const a=await vault.open(row);
   const code=row.stage==='confirmed'?a.code:undefined;
   // The directory keeps its masked display and separate audited reveal action.
   const fields=exporting?{code}:{
    codeTail:code?.startsWith('GEN-')?code.slice(-4):undefined,
    codePrefix:code&&!code.startsWith('GEN-')?code.split('-')[0]:undefined,codeHash:code?await hash(code):undefined,
    id:row.id,revision:await hash(row.payload)
   };
   return {...fields,correction:a.correction,created:row.created,stage:row.stage,name:a.name,domain:a.domain,confirmed:a.confirmed,
    people:a.people.map(({name,email,phone,college}:Row,i:number)=>{
     const sent=delivery.find(d=>d.application===row.id&&d.member===i);
     return {name,email,phone,college,delivery:sent?.state,error:sent?.last_error};
    }),
    reference:a.receipt?.utr,submitted:a.receipt?.submitted,hasReceipt:!!a.receipt?.key};
  }));
  if(exporting){
   await audit(db,email,'export',data.section).run();
   return workbook(partners,items);
  }
  const totals=partners?await db.prepare('SELECT COUNT(*) partners FROM partner_enquiries'+filter).bind(...args).first():
   await db.prepare("SELECT COUNT(*) registrations,COUNT(CASE WHEN stage='submitted' THEN 1 END) submitted,COUNT(CASE WHEN stage='confirmed' THEN 1 END) confirmed FROM applications WHERE "+visible).first();
  return c.json({...account,items,page,limit,totals,section:data.section});
 };
}
