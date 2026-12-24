// This is the only build switch. No URL or browser preference can turn it on.
export const mode=(process.env.GENESIS_MODE||'demo').trim().toLowerCase();
if(!['demo','live'].includes(mode))throw Error('Use GENESIS_MODE=demo or GENESIS_MODE=live.');
export const live=mode==='live';
export function checkLiveConfig(env=process.env){
 const keys=['AUTH_SECRET','AUTH_GOOGLE_ID','AUTH_GOOGLE_SECRET','GENESIS_OWNER','GENESIS_APPLICATION_KEY',
  'TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','GENESIS_S3_REGION','GENESIS_S3_BUCKET',
  'GENESIS_S3_ACCESS_KEY_ID','GENESIS_S3_SECRET_ACCESS_KEY'];
 const missing=keys.filter(k=>!env[k]?.trim());
 if(missing.length)throw Error('Live mode needs the following settings: '+missing.join(', ')+'. Use GENESIS_MODE=demo for the static preview.');
 if(!/^[a-f0-9]{64}$/.test(env.GENESIS_APPLICATION_KEY))throw Error('GENESIS_APPLICATION_KEY must contain 64 lowercase hexadecimal characters.');
}
