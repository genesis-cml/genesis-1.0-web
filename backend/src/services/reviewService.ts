import type {EventEnv,Row} from '../models/types.js';
import type {GuardedStorage} from './storageQuota.js';
import {applicationVault,fail,hash,token,valid} from './eventService.js';

export async function review(env:EventEnv & {BUCKET:GuardedStorage},actor:string,data:Row){
 const db=env.DB!,remove=data.op==='removeRegistration';
 if(remove&&data.confirmed!==true)fail('Confirm removal of this registration.');
 const reason=remove?'':valid(data.reason,300);
 const row=await db.prepare("SELECT id,stage,payload FROM applications WHERE id=? AND demo=1 AND stage IN ('payment','submitted')")
  .bind(data.id).first();
 const conflict='Registration changed or upload in progress. Refresh and review the latest details.';
 if(!row||(!remove&&row.stage!=='submitted')||data.revision!==await hash(row.payload))fail(conflict,409);

 const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
 const a=await vault.open(row);
 const key=row.stage==='submitted'?a.receipt?.key:null;
 if(row.stage==='submitted'&&(typeof key!=='string'||!key.startsWith('private/'+row.id+'/')))fail(conflict,409);
 delete a.receipt;
 a.correction=reason;

 // Only the winner gets this audit ID. The remaining statements in the same
 // transaction depend on it, including the durable handoff to storage recovery.
 const decision=token(),now=Date.now();
 const ready=key
  ?"EXISTS(SELECT 1 FROM r2_objects WHERE application=applications.id AND object_key=? AND state IN ('staged','stored'))"
  :"NOT EXISTS(SELECT 1 FROM r2_objects WHERE application=applications.id AND state IN ('writing','staged','stored'))";
 const log=db.prepare(`INSERT INTO v1_audit(id,actor,action,subject,created)
  SELECT ?,?,?,id,? FROM applications WHERE id=? AND demo=1 AND stage=? AND payload=? AND ${ready}`)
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
   stage:row.stage,removedBy:actor,removedAt:now
  });
  statements.push(db.prepare('INSERT INTO v1_removed_registrations(id,payload) SELECT ?,? WHERE '+won)
   .bind(decision,record,decision));
 }
 statements.push(change);
 if(key)statements.push(db.prepare("UPDATE r2_objects SET state='cleanup',changed=unixepoch() WHERE object_key=? AND "+won)
  .bind(key,decision));
 const [audit]=await db.batch(statements);
 if(!audit.meta.changes)fail(conflict,409);

 // A lost reply cannot undo the decision. Never delete a replacement by team ID.
 if(key){
  try{await env.BUCKET.cleanup(key)}
  catch{return {saved:true,cleanupPending:true}}
 }
 return {saved:true};
}
