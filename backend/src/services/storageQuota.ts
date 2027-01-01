import type {Bucket,Database,StoredObject,WriteResult} from '../models/types.js';

export const limits = Object.freeze({
  bytes:2_000_000_000, writes:10_000, reads:100_000, recoveryReads:500,
  image:1_900_000, attempts:5, seconds:60, staleSeconds:900
});
export class StorageUnavailable extends Error {}

interface ObjectStore {
  put(key:string,data:ArrayBuffer|Uint8Array,options?:Parameters<Bucket['put']>[2]):Promise<{size:number}|null>;
  get(key:string):Promise<StoredObject|null>;
  delete(key:string):Promise<void>;
  head(key:string):Promise<{size:number}|null>;
  list(options:{limit:number}):Promise<unknown>;
}
export interface StorageBinding {DB:Database; PRIVATE_FILES:ObjectStore}
export function workerStorage(env:StorageBinding){
  if(!env.PRIVATE_FILES)throw new StorageUnavailable('Private storage is not configured.');
  return guardStorage(env.DB,env.PRIVATE_FILES);
}

const month="strftime('%Y-%m','now')";
const active="('writing','staged','stored')";
const busy='Storage capacity or write limit reached, or a screenshot is already pending. Refresh and retry later.';
const unavailable='Could not verify storage accounting. Please retry later.';
function changed(result:WriteResult){
  if(result?.success===false||![0,1].includes(result?.meta?.changes))throw new StorageUnavailable(unavailable);
  return result.meta.changes===1;
}
function requireOne(result:WriteResult,message=unavailable){
  if(!changed(result))throw new StorageUnavailable(message);
}

export function guardStorage(db:Database,raw:ObjectStore){
  // Never initialise a missing counter at runtime. Refuse to roll time backwards.
  function reserve(kind:'reads'|'writes',recovery=false,claim?:{key:string;app:string|null;size:number;token:string}){
    const condition=claim?`
      AND NOT EXISTS(SELECT 1 FROM r2_objects WHERE object_key=? AND (state<>'stored' OR application IS NOT NULL))
      AND (SELECT COALESCE(SUM(bytes),0) FROM r2_objects WHERE object_key<>?)+?<=?
      AND (? IS NULL OR (
        EXISTS(SELECT 1 FROM applications WHERE id=? AND demo=1 AND stage='payment')
        AND NOT EXISTS(SELECT 1 FROM r2_objects WHERE application=? AND state IN ${active})
      ))`:'';
    return db.prepare(`UPDATE r2_quota SET
      writes=CASE WHEN month=${month} THEN writes ELSE 0 END+?,
      reads=CASE WHEN month=${month} THEN reads ELSE 0 END+?,
      recovery_reads=CASE WHEN month=${month} THEN recovery_reads ELSE 0 END+?,
      month=${month}, claim=?
      WHERE id=1 AND (month<${month} OR (month=${month} AND ${kind}<?
        AND (?=0 OR recovery_reads<?))) ${condition}`)
      .bind(Number(kind==='writes'),Number(kind==='reads'),Number(recovery),claim?.token??null,
        limits[kind],Number(recovery),limits.recoveryReads,
        ...(claim?[claim.key,claim.key,claim.size,limits.bytes,claim.app,claim.app,claim.app]:[]));
  }
  async function count(kind:'reads'|'writes',recovery=false){
    requireOne(await reserve(kind,recovery).run(),'Monthly storage '+kind+' limit reached or unavailable. Retry later.');
  }
  async function head(key:string,recovery=false){
    await count('reads',recovery);
    return raw.head(key);
  }

  async function put(key:string,data:ArrayBuffer|Uint8Array,options?:Parameters<Bucket['put']>[2]){
    const app=/^private\/([a-f0-9]{32})\/[a-f0-9]{32}$/.exec(key)?.[1]??null;
    const size=data.byteLength,token=crypto.randomUUID();
    if(key.startsWith('private/')&&(!app||size<=28||size>limits.image+28))throw Error('Invalid encrypted screenshot');
    // D1 and libsql write batches are transactional. The second statement can
    // only claim this key if the first accepted this exact random reservation.
    const [op,lock]=await db.batch([
      reserve('writes',false,{key,app,size,token}),
      db.prepare(`INSERT INTO r2_objects(object_key,application,bytes,state,token,changed)
        SELECT ?,?,?,'writing',?,unixepoch() FROM r2_quota WHERE id=1 AND claim=?
        ON CONFLICT(object_key) DO UPDATE SET bytes=max(bytes,excluded.bytes),
          state='writing',token=excluded.token,changed=excluded.changed
        WHERE state='stored' AND application IS NULL`).bind(key,app,size,token,token)
    ]);
    requireOne(op,busy);
    requireOne(lock);
    try{
      const stored=await raw.put(key,data,options);
      if(stored?.size!==size)throw new StorageUnavailable('Upload was not confirmed. Refresh and retry.');
      requireOne(await db.prepare(`UPDATE r2_objects SET state=?,bytes=?,changed=unixepoch()
        WHERE object_key=? AND token=? AND state='writing'`).bind(app?'staged':'stored',size,key,token).run());
    }catch(error){
      // Never release the larger byte reservation after an ambiguous reply.
      // A fresh random receipt key can be used even while this key is frozen.
      await quarantine(key,token).catch(()=>console.error('Storage reconciliation deferred'));
      throw error;
    }
  }
  async function quarantine(key:string,token:string){
    await db.prepare(`UPDATE r2_objects SET state='uncertain',changed=unixepoch()
      WHERE object_key=? AND token=? AND state IN ('writing','deleting')`).bind(key,token).run();
  }
  async function remove(key:string,cleanup=false){
    const token=crypto.randomUUID();
    // DeleteObject consumes neither operation allowance. Still require D1
    // ownership and an exclusive lock before dispatch, even at full capacity.
    const allowed=cleanup?"state='cleanup'":"state='stored' AND application IS NULL";
    const lock=await db.prepare(`UPDATE r2_objects SET state='deleting',token=?,changed=unixepoch()
      WHERE object_key=? AND ${allowed} AND EXISTS(SELECT 1 FROM r2_quota WHERE id=1)`).bind(token,key).run();
    requireOne(lock,'File is protected, busy or unavailable. Retry later.');
    try{
      await raw.delete(key);
      requireOne(await db.prepare("DELETE FROM r2_objects WHERE object_key=? AND token=? AND state='deleting'").bind(key,token).run());
    }catch(error){
      // Retired screenshots have unique, immutable keys. Retrying their
      // deletion is safe even after a lost reply. Keep bytes until success.
      const retry=cleanup&&key.startsWith('private/')
        ?db.prepare("UPDATE r2_objects SET state='cleanup',changed=unixepoch() WHERE object_key=? AND token=? AND state='deleting' AND application IS NOT NULL").bind(key,token).run()
        :quarantine(key,token);
      await retry.catch(()=>console.error('Storage reconciliation deferred'));
      throw error;
    }
  }

  // The submission CAS requires state=staged. This conditional transition
  // serializes orphan cleanup with submission, including a lost commit reply.
  async function reconcile(key:string){
    const result=await db.prepare(`UPDATE r2_objects SET changed=unixepoch(),
      state=CASE WHEN EXISTS(SELECT 1 FROM applications WHERE id=r2_objects.application AND stage='payment')
        THEN 'cleanup' ELSE 'stored' END
      WHERE object_key=? AND state='staged' AND EXISTS(SELECT 1 FROM applications
        WHERE id=r2_objects.application AND demo=1 AND stage IN ('payment','submitted','confirmed'))`).bind(key).run();
    if(changed(result)){
      const row=await db.prepare('SELECT state FROM r2_objects WHERE object_key=?').bind(key).first();
      if(row?.state==='cleanup')await remove(key,true);
    }
  }
  async function settle(key:string){
    requireOne(await db.prepare(`UPDATE r2_objects SET state='stored',changed=unixepoch()
      WHERE object_key=? AND state='staged' AND EXISTS(SELECT 1 FROM applications
       WHERE id=r2_objects.application AND demo=1 AND stage IN ('submitted','confirmed'))`).bind(key).run());
  }

  // An operator requests inspection ONLY after draining all prior mutations.
  // A timer alone cannot prove that a timed-out put will never complete.
  async function inspect(key:string,token:string){
    const meta=await head(key,true);
    if(meta===null){
      await db.prepare("DELETE FROM r2_objects WHERE object_key=? AND token=? AND state='inspect'").bind(key,token).run();
    }else{
      if(!Number.isSafeInteger(meta.size)||meta.size<0)throw new StorageUnavailable(unavailable);
      // A quarantined proof never reached staged, or was fenced as an orphan.
      // Generic interrupted overwrites retain the object actually found.
      await db.prepare(`UPDATE r2_objects SET bytes=?,changed=unixepoch(),
        state=CASE WHEN application IS NULL THEN 'stored' ELSE 'cleanup' END
        WHERE object_key=? AND token=? AND state='inspect'`).bind(meta.size,key,token).run();
    }
  }
  async function recover(){
    const {results}=await db.prepare(`SELECT object_key,state,token FROM r2_objects
      WHERE state='cleanup' OR (state IN ('writing','staged','deleting') AND changed<=unixepoch()-?)
      ORDER BY changed LIMIT 4`).bind(limits.staleSeconds).all();
    for(const row of results){
      if(row.state==='staged')await reconcile(row.object_key);
      else if(row.state==='cleanup')await remove(row.object_key,true);
      else await quarantine(row.object_key,row.token);
    }
    const request=await db.prepare("SELECT object_key,token FROM r2_objects WHERE state='inspect' ORDER BY changed LIMIT 1").first();
    if(request)await inspect(request.object_key,request.token);
  }
  return {put,settle,reconcile,recover,
    cleanup:(key:string)=>remove(key,true),
    delete:(key:string)=>remove(key),
    head:(key:string)=>head(key),
    async get(key:string){await count('reads');return raw.get(key)},
    async list(options:{limit:number}){await count('writes');return raw.list(options)}
  };
}
export type GuardedStorage=ReturnType<typeof guardStorage>;
