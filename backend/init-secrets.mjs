// Run once in a secure checkout. Never rotate the encryption key on an existing database.
import {writeFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {target} from './target.mjs';
const {secrets}=target();
const file=new URL(secrets,import.meta.url);
const values={
 GENESIS_OWNER:'',
 AUTH_GOOGLE_ID:'',
 AUTH_GOOGLE_SECRET:'',
 AUTH_SECRET:randomBytes(32).toString('hex'),
 GENESIS_APPLICATION_KEY:randomBytes(32).toString('hex')
};
try{
 await writeFile(file,JSON.stringify(values,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Created backend/'+secrets+'. Fill in the owner and both Google fields. Save a secure backup of all five values.');
}catch(error){
 if(error.code!=='EEXIST')throw error;
 console.error('Secrets file already exists. Preserve it and the original encryption key.');process.exitCode=1;
}
