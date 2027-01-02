import type {Database} from '../models/types.js';
import {applicationVault} from './eventService.js';

// Bounded work on the existing five-minute schedule. Queue deletion atomically
// with detaching the receipt. The storage reconciler retries interrupted deletes.
export async function maintain(db:Database,secret:string,now=Date.now()){
 await db.batch([
  db.prepare('DELETE FROM v1_sessions WHERE handle IN (SELECT handle FROM v1_sessions WHERE expires<=? LIMIT 200)').bind(now),
  db.prepare('DELETE FROM v1_budgets WHERE scope IN (SELECT scope FROM v1_budgets WHERE expires<=? LIMIT 200)').bind(Math.floor(now/1000)),
  db.prepare('DELETE FROM payment_attempts WHERE applicant IN (SELECT applicant FROM payment_attempts WHERE newest<? LIMIT 200)').bind(Math.floor(now/1000)-86400),
  db.prepare('DELETE FROM v1_removed_registrations WHERE sequence IN (SELECT sequence FROM v1_removed_registrations WHERE ?>=1 LIMIT 40)')
   .bind(Number(now>=Date.parse('2027-04-29T18:30:00Z')))
 ]);
 const {results}=await db.prepare(`SELECT a.id,a.payload FROM v1_proof_retention p
   JOIN applications a ON a.id=p.application WHERE p.expires<=? AND a.stage='confirmed' AND a.demo=1
   ORDER BY p.expires LIMIT 3`).bind(now).all();
 if(!results.length)return;
 const vault=await applicationVault(secret);
 for(const row of results){
  const a=await vault.open(row),key=a.receipt?.key;
  if(!key){
   await db.prepare('DELETE FROM v1_proof_retention WHERE application=? AND EXISTS (SELECT 1 FROM applications WHERE id=? AND payload=?)')
    .bind(row.id,row.id,row.payload).run();
   continue;
  }
  if(!/^private\/[a-f0-9]{32}\/[a-f0-9]{32}$/.test(key)||!key.startsWith('private/'+row.id+'/'))continue;
  delete a.receipt;
  const payload=await vault.seal(row.id,a);
  await db.batch([
   db.prepare(`UPDATE r2_objects SET state='cleanup',changed=unixepoch()
    WHERE object_key=? AND application=? AND state IN ('stored','staged')
     AND EXISTS(SELECT 1 FROM applications WHERE id=? AND stage='confirmed' AND demo=1 AND payload=?)`)
    .bind(key,row.id,row.id,row.payload),
   db.prepare(`UPDATE applications SET payload=? WHERE id=? AND stage='confirmed' AND demo=1 AND payload=?
     AND EXISTS(SELECT 1 FROM r2_objects WHERE object_key=? AND application=? AND state='cleanup')`)
    .bind(payload,row.id,row.payload,key,row.id),
   db.prepare('DELETE FROM v1_proof_retention WHERE application=? AND EXISTS (SELECT 1 FROM applications WHERE id=? AND payload=?)')
    .bind(row.id,row.id,payload)
  ]);
 }
}
