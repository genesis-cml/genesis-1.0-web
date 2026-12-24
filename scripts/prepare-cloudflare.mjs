// Build a separate distribution. Never deploy or mutate the managed site.
import {mkdirSync,cpSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {GENESIS_DOMAIN:domain,GENESIS_DATABASE_ID:id,GENESIS_BUCKET:bucket,GENESIS_ACCESS_ISSUER:issuer,GENESIS_ACCESS_AUD:aud}=process.env;
const staging=process.argv.includes('--staging');
const slug=/^[a-z0-9][a-z0-9-]+[a-z0-9]$/;
if(!domain||!domain.includes('.')||!domain.split('.').every(s=>/^[a-z0-9-]+$/.test(s))||!/^[\da-f-]{36}$/i.test(id||'')||!bucket||!slug.test(bucket)||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer||'')||!/^[a-f0-9]{64}$/.test(aud||''))throw Error('Set deployment values from EVENT-DAY.md.');
const base=resolve('work/cloudflare-'+Date.now());
mkdirSync(base,{recursive:true});
for(const f of ['dist/client','dist/server','drizzle'])cpSync(f,base+'/'+f,{recursive:true});
cpSync('release/access-worker.mjs',base+'/index.mjs');
function patch(name,before,after){
 const path=base+'/dist/client/'+name+'.js',original=readFileSync(path,'utf8');
 if(!original.includes(before))throw Error('Asset signature changed. Check '+name);
 writeFileSync(path,original.replaceAll(before,after));
}
patch('desk-common',"fetch('/api/desk',","fetch(location.pathname.startsWith('/access/')?'/access/api/desk':location.pathname.startsWith('/register')?'/register/api/desk':'/api/desk',");
patch('registration','/signin-with-chatgpt?return_to=%2Fregister','/register');
patch('registration','Sign in with ChatGPT','Sign in with your email');
const config={
 name:staging?'genesis-event-staging':'genesis-event',main:'index.mjs',compatibility_date:'2026-05-15',compatibility_flags:['nodejs_compat'],
 workers_dev:false,preview_urls:false,assets:{directory:'./dist/client',html_handling:'none'},
 routes:[{pattern:domain,custom_domain:true}],observability:{enabled:true},
 vars:{ACCESS_ISSUER:issuer,ACCESS_AUD:aud,GENESIS_ORIGIN:'https://'+domain},
 d1_databases:[{binding:'DB',database_name:staging?'genesis-staging':'genesis',database_id:id,migrations_dir:'drizzle'}],
 r2_buckets:[{binding:'BUCKET',bucket_name:bucket}]
};
writeFileSync(base+'/wrangler.json',JSON.stringify(config,null,2));
writeFileSync(base+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{jose:'^6.1.0'},devDependencies:{wrangler:'^4.0.0'}},null,2));
console.log('Prepared independent distribution at',base);
