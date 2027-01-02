import type {EventEnv,Row} from '../models/types.js';
import type {GuardedStorage} from './storageQuota.js';
import {applicationVault,cap,fail,hash,token,valid} from './eventService.js';

export async function review(env:EventEnv & {BUCKET:GuardedStorage},actor:string,data:Row){
 const db=env.DB!,remove=data.op==='removeRegistration';
 if(remove&&data.confirmed!==true)fail('Confirm removal of this registration.');
 const reason=remove?'':valid(data.reason,300);
 const row=await db.prepare("SELECT id,stage,payload,created,applicant,utrKey FROM applications WHERE id=? AND demo=1 AND stage IN ('payment','submitted','confirmed')")
  .bind(data.id).first();
 const conflict='The registration changed. Reload the latest details before making a decision.';
 if(!row)fail('Registration unavailable. Refresh the directory.',409);
 const approved=row.stage==='confirmed';
 if(approved&&(!remove||data.removeConfirmed!==true))fail('Review the confirmed team before removal.',409);
 if(!remove&&row.stage==='payment')fail('This team is already at Payment. Reload to check its status.',409);
 if(data.revision!==await hash(row.payload))fail(conflict,409);

 const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 const a=await vault.open(row);
 const key=row.stage==='payment'?null:a.receipt?.key;
 if((row.stage==='submitted'||(approved&&a.receipt))&&(typeof key!=='string'||!key.startsWith('private/'+row.id+'/')||!/^private\/[a-f0-9]{32}\/[a-f0-9]{32}$/.test(key)))fail('The submitted proof has an invalid file reference. Ask technical staff to check this record.',409);
 delete a.receipt;
 if(!remove)a.correction=reason;

 // Only the winner gets this audit ID. The remaining statements in the same
 // transaction depend on it, including the durable handoff to storage recovery.
 const decision=token(),now=Date.now();
 const ready=key
  ?"EXISTS(SELECT 1 FROM r2_objects WHERE application=applications.id AND object_key=? AND state IN ('staged','stored'))"
  :"NOT EXISTS(SELECT 1 FROM r2_objects WHERE application=applications.id AND state IN ('writing','staged','stored'))";
 // A delivery already claimed by the mail worker must finish first.
 const mailIdle=approved?" AND NOT EXISTS(SELECT 1 FROM v1_mail WHERE application=applications.id AND state='sending')":"";
 const log=db.prepare(`INSERT INTO v1_audit(id,actor,action,subject,created)
  SELECT ?,?,?,id,? FROM applications WHERE id=? AND demo=1 AND stage=? AND payload=? AND ${ready}${mailIdle}`)
  .bind(decision,actor,data.op,now,row.id,row.stage,row.payload,...(key?[key]:[]));
 const won='EXISTS(SELECT 1 FROM v1_audit WHERE id=?)';
 const change=remove
  ?db.prepare('DELETE FROM applications WHERE id=? AND '+won).bind(row.id,decision)
  :db.prepare("UPDATE applications SET stage='payment',utrKey=NULL,payload=?,updated=? WHERE id=? AND "+won)
    .bind(await vault.seal(row.id,a),now,row.id,decision);
 const statements=[log];
 if(remove){
  const lead=a.people[0];
  const record=await vault.seal(decision,{
   team:a.name,lead:lead.name,email:lead.email,phone:lead.phone,
   stage:row.stage,removedBy:actor,removedAt:now,
   // Never archive the receipt, storage path or readable payment reference.
   restore:{id:row.id,applicant:row.applicant,created:row.created,
    utrKey:approved?row.utrKey:null,application:a}
  });
  statements.push(db.prepare('INSERT INTO v1_removed_registrations(id,payload) SELECT ?,? WHERE '+won)
   .bind(decision,record,decision));
 }
 if(approved){
  // Also clear child rows on local adapters with foreign keys disabled.
  statements.push(db.prepare('DELETE FROM v1_mail WHERE application=? AND '+won).bind(row.id,decision),
   db.prepare('DELETE FROM v1_proof_retention WHERE application=? AND '+won).bind(row.id,decision));
 }
 statements.push(change);
 if(key)statements.push(db.prepare("UPDATE r2_objects SET state='cleanup',changed=unixepoch() WHERE object_key=? AND "+won)
  .bind(key,decision));
 const [audit]=await db.batch(statements);
 if(!audit.meta.changes){
  // Diagnose only after a failed conditional write. Never retry against a newer proof.
  const latest=await db.prepare('SELECT stage,payload FROM applications WHERE id=? AND demo=1').bind(row.id).first();
  if(!latest||latest.payload!==row.payload||latest.stage!==row.stage)fail(conflict,409);
  if(approved&&await db.prepare("SELECT 1 FROM v1_mail WHERE application=? AND state='sending'").bind(row.id).first())
   fail('Confirmation email delivery is in progress. Wait and refresh before removing the team.',409);
  if(!key)fail('A payment upload is in progress. Wait for it to finish and reload.',409);
  // Older submissions can predate the quota ledger. Only recover the exact
  // immutable key from the authenticated payload, never a client-supplied path.
  const proof=await db.prepare('SELECT state,application FROM r2_objects WHERE object_key=?').bind(key).first();
  if(proof?.state==='writing')fail('The screenshot is still uploading. Wait for it to finish and reload.',409);
  if(proof&&(proof.application!==null||proof.state!=='stored'))
   fail('The screenshot is busy or assigned to another record. No changes were made.',409);
  const object=await env.BUCKET.head(key);
  if(object!==null&&(!Number.isSafeInteger(object.size)||object.size<=0))fail('Could not verify screenshot storage.',503);
  // Restore accounting and repeat the original conditional transaction together.
  // A missing object is a zero-byte reservation until cleanup is acknowledged.
  const repair=db.prepare(`INSERT INTO r2_objects(object_key,application,bytes,state,token,changed)
   SELECT ?,?,?,'stored',?,unixepoch()
   WHERE EXISTS(SELECT 1 FROM applications WHERE id=? AND stage=? AND demo=1 AND payload=?)
    AND EXISTS(SELECT 1 FROM r2_quota WHERE id=1)
    AND NOT EXISTS(SELECT 1 FROM r2_objects WHERE application=? AND state IN ('writing','staged','stored'))
   ON CONFLICT(object_key) DO UPDATE SET application=excluded.application,bytes=max(bytes,excluded.bytes),
    token=excluded.token,changed=excluded.changed
   WHERE application IS NULL AND state='stored'`)
   .bind(key,row.id,object?.size??0,token(),row.id,row.stage,row.payload,row.id);
  const [,recovered]=await db.batch([repair,...statements]);
  if(!recovered.meta.changes)fail(conflict,409);
 }

 // A lost reply cannot undo the decision. Never delete a replacement by team ID.
 if(key){
  try{await env.BUCKET.cleanup(key)}
  catch{return {saved:true,cleanupPending:true}}
 }
 return {saved:true};
}

// Restore only the immutable server-side archive selected by the organiser.
// Re-sealing changes the revision so older review dialogs cannot act on it.
export async function restoreRegistration(env:EventEnv,actor:string,data:Row){
 if(data.confirmed!==true)fail('Confirm restoration of this registration.');
 const db=env.DB!,vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 const row=await db.prepare('SELECT id,payload FROM v1_removed_registrations WHERE id=?').bind(data.id).first();
 if(!row)fail('This record was already restored or deleted.',409);
 const archive=await vault.open(row),snapshot=archive.restore;
 if(!snapshot?.application||!snapshot.applicant||!['payment','submitted','confirmed'].includes(archive.stage))
  fail('This older record does not contain enough data for restoration.',409);
 const {id,applicant,created,application:a}=snapshot;
 const stage=archive.stage==='confirmed'?'confirmed':'payment';
 if(stage==='confirmed'&&!a.code)fail('This record has no confirmed team code.',409);
 delete a.receipt;
 if(archive.stage==='submitted')a.correction='Your team was restored. Please upload a new payment proof for review.';
 const slug=a.name.toLowerCase().normalize('NFKC').replace(/\s+/g,' ');
 const payload=await vault.seal(id,a),now=Date.now(),decision=token();
 // The unique indexes protect the account, team name and reference. Gate
 // archive consumption and audit on this exact, freshly encrypted payload.
 const inserted='EXISTS(SELECT 1 FROM applications WHERE id=? AND payload=?)';
 const [result]=await db.batch([
  db.prepare(`INSERT OR IGNORE INTO applications(id,applicant,payload,created,stage,demo,nameKey,utrKey,updated)
   SELECT ?,?,?,?,?,1,?,?,? FROM v1_removed_registrations WHERE id=? AND payload=?
   AND NOT EXISTS(SELECT 1 FROM teams WHERE slug=?)
   AND (SELECT COUNT(*) FROM teams)+(SELECT COUNT(*) FROM applications WHERE stage IN ('payment','submitted','confirmed'))<?`)
   .bind(id,applicant,payload,created,stage,await hash(slug),snapshot.utrKey??null,now,row.id,row.payload,slug,cap),
  db.prepare("INSERT INTO v1_audit(id,actor,action,subject,created) SELECT ?,?,'restoreRegistration',?,? WHERE "+inserted)
   .bind(decision,actor,id,now,id,payload),
  db.prepare('DELETE FROM v1_removed_registrations WHERE id=? AND '+inserted).bind(row.id,id,payload)
 ]);
 if(!result.meta.changes)fail('Cannot restore. Check available places, duplicate team names, lead accounts and payment references, then refresh.',409);
 return {saved:true,stage};
}
