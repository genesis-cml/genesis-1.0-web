// Read-only checks against a deployment. No login, form submission or outgoing email.
import {readFile} from 'node:fs/promises';
const {origin}=JSON.parse(await readFile(new URL('../frontend/site.json',import.meta.url),'utf8'));
if(!/^https:\/\/[a-z0-9.-]+$/.test(origin)||origin.includes('your-event.vercel.app'))throw Error('Set your production origin with npm run configure first.');
const probes=[
 ['/',200,(r,b)=>b.includes('href="'+origin+'/"')&&b.includes('application/ld+json')&&!b.includes('/organisers')&&b.includes('content="index,follow')],
 ['/register',200,(r,b)=>b.includes('Team registration')&&b.includes('href="'+origin+'/register"')],
 ['/organisers',200,(r,b)=>b.includes('noindex')&&r.headers.get('cache-control')?.includes('no-store')],
 ['/desk',200,(r,b)=>b.includes('noindex')],
 ['/robots.txt',200,(r,b)=>b.includes('Sitemap: '+origin+'/sitemap.xml')],
 ['/sitemap.xml',200,(r,b)=>b.includes('<loc>'+origin+'/</loc>')&&b.includes('<loc>'+origin+'/register</loc>')&&!/organisers|desk|api\//.test(b)],
 ['/genesis-missing-page-check',404,(r,b)=>b.includes('Station not found')],
 ['/genesis-icon.svg',200,r=>r.headers.get('content-type')?.includes('svg')],
 ['/api/health',200,(r,b)=>JSON.parse(b).ok===true&&r.headers.get('cache-control')?.includes('no-store')],
 ['/auth/google?callbackUrl=/register',302,r=>{
  const u=new URL(r.headers.get('location'));
  return u.hostname==='accounts.google.com'&&u.searchParams.get('redirect_uri')===origin+'/auth/callback'&&!!r.headers.get('set-cookie');
 }]
];
for(const [path,expected,validate] of probes){
 let status='unreachable';
 try{
  const r=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});
  status=r.status;const body=await r.text();
  if(r.status===expected&&validate(r,body)){console.log('OK',path,status);continue}
 }catch{}
 console.error('Check failed',path,status);process.exitCode=1;
}
