import {spawnSync} from 'node:child_process';
import {checkLiveConfig,live} from './config.mjs';
if(live){
 checkLiveConfig();
 const result=spawnSync('npm',['ci','--omit=dev'],{stdio:'inherit',shell:process.platform==='win32'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status||1);
}else console.log('Static demo selected. Skipping backend dependencies.');
