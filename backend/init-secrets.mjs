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
 TURNSTILE_SITE_KEY:'',
 TURNSTILE_SECRET_KEY:'',
 GENESIS_PROXY_SECRET:randomBytes(32).toString('hex'),
 AUTH_SECRET:randomBytes(32).toString('hex'),
 GENESIS_APPLICATION_KEY:randomBytes(32).toString('hex')
};
try{
 await writeFile(file,JSON.stringify(values,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Created backend/'+secrets+'. Fill in the owner, both Google fields and Turnstile keys. Match the proxy key in Vercel. Back up these values securely.');
}catch(error){
 if(error.code!=='EEXIST')throw error;
 console.error('Secrets file already exists. Preserve it and the original encryption key.');process.exitCode=1;
}
