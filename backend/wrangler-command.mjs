import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {target,json,checkBindings} from './target.mjs';

const [op,...args]=process.argv.slice(2);
const t=target(args);
const commands={
 local:['d1','migrations','apply',t.db,'--local'],
 remote:['d1','migrations','apply',t.db,'--remote'],
 dry:['deploy','--dry-run'],
 deploy:['deploy','--secrets-file',t.secrets]
};
if(!Object.hasOwn(commands,op))throw Error('Unknown Wrangler operation');
const cwd=fileURLToPath(new URL('./',import.meta.url));
function run(script,args){
 const result=spawnSync(process.execPath,[script,...args],{cwd,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}
if(op!=='dry')checkBindings(t,await json(t.config));
if(op==='deploy')run('preflight.mjs',[t.name]);
console.log(t.name,op,t.worker,t.db,t.bucket);
run('node_modules/wrangler/bin/wrangler.js',[...commands[op],'--config',t.config]);
