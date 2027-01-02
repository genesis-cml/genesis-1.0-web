// Export is read-only. Restore is always to a new local SQLite file.
// Use a separate key supplied by a secret manager, never a command-line argument.
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,realpath,rm,writeFile} from 'node:fs/promises';
import {resolve,join,dirname,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {target,json,checkBindings} from './target.mjs';

const backend=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(backend,'..');
const header=Buffer.from('GENESIS-D1-V1\n');
function key(){
 const value=process.env.GENESIS_BACKUP_KEY;
 if(!/^[a-f0-9]{64}$/.test(value||'')||[process.env.AUTH_SECRET,process.env.GENESIS_PROXY_SECRET,process.env.GENESIS_APPLICATION_KEY].includes(value))
  throw Error('Set an independent GENESIS_BACKUP_KEY of 64 lowercase hex digits.');
 return Buffer.from(value,'hex');
}
export function encrypt(sql){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);
 cipher.setAAD(header);
 const body=Buffer.concat([cipher.update(sql),cipher.final()]);
 return Buffer.concat([header,iv,cipher.getAuthTag(),body]);
}
function decrypt(data){
 const n=header.length;
 if(!data.subarray(0,n).equals(header)||data.length<=n+28)throw Error('Invalid backup format.');
 const cipher=createDecipheriv('aes-256-gcm',key(),data.subarray(n,n+12));
 cipher.setAAD(header);
 cipher.setAuthTag(data.subarray(n+12,n+28));
 return Buffer.concat([cipher.update(data.subarray(n+28)),cipher.final()]);
}
async function outsideRepo(dir){
 const path=resolve(dir);
 const check=s=>{if(s===root||s.startsWith(root+sep))throw Error('Choose a private directory outside the checkout.')};
 check(path);
 await mkdir(path,{recursive:true,mode:0o700});
 const actual=await realpath(path);
 check(actual);
 return actual;
}
export async function recover(file,destination){
 const sql=decrypt(await readFile(file));
 const {DatabaseSync}=await import('node:sqlite');
 let db,path;
 if(destination){
  const folder=await outsideRepo(dirname(destination));
  path=join(folder,basename(destination));
  await writeFile(path,'',{flag:'wx',mode:0o600});
 }
 let complete=false;
 try{
  db=new DatabaseSync(path||':memory:',{allowExtension:false});
  db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=OFF;');
  db.exec(sql.toString('utf8'));
  db.exec('PRAGMA foreign_keys=ON;');
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())
   throw Error('Integrity check failed.');
  for(const name of ['applications','v1_staff','r2_quota','partner_enquiries'])
   db.prepare('SELECT 1 FROM '+name+' LIMIT 0').all();
  // A restored copy must never reactivate old sessions.
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='v1_sessions'").get())db.exec('DELETE FROM v1_sessions');
  complete=true;
 }finally{
  db?.close();
  if(path&&!complete)await rm(path,{force:true});
 }
}
async function backup(name,folder){
 const t=target([name]);
 checkBindings(t,await json(t.config));key();
 const dir=await outsideRepo(folder);
 const tmp=await mkdtemp(join(dir,'.genesis-'));
 const sql=join(tmp,'backup.sql');
 const stamp=new Date().toISOString().replace(/[:.]/g,'-');
 const nameOnDisk=t.db+'-'+stamp+'.gdbk';
 try{
  const env={...process.env,WRANGLER_SEND_METRICS:'false'};
  delete env.GENESIS_BACKUP_KEY;
  const cmd=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','export',t.db,'--remote','--skip-confirmation','--config',t.config,'--output',sql],
   {cwd:backend,env,stdio:'ignore',timeout:300000});
  if(cmd.status!==0)throw Error('D1 export failed.');
  const sealed=encrypt(await readFile(sql));
  const staged=join(tmp,nameOnDisk);
  await writeFile(staged,sealed,{flag:'wx',mode:0o600});
  await recover(staged);
  await writeFile(join(dir,nameOnDisk),sealed,{flag:'wx',mode:0o600});
  console.log('Created and verified',nameOnDisk);
 }finally{await rm(tmp,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 const [op,...args]=process.argv.slice(2);
 try{
  if(op==='export'&&args.length===2)await backup(...args);
  else if((op==='verify'&&args.length===1)||(op==='restore'&&args.length===2)){
   await recover(...args);
   console.log(op==='restore'?'Local recovery verified. Sessions cleared.':'Backup authentication and recovery verified.');
  }else throw Error('Unexpected command');
 }catch{
  console.error('Backup operation failed. Check the target, key, permissions and fresh output path. No remote restore was attempted.');
  process.exitCode=1;
 }
}
