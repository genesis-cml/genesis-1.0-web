// Read-only checks against a deployment. No login, form submission or outgoing email.
import {target,json} from './target.mjs';
const t=target();
const {origin}=await json(t.frontend+'site.json').catch(()=>{
 throw Error('Missing or invalid '+t.frontend+'site.json. Run configure for '+t.name+' first.');
});
if(typeof origin!=='string'||!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)||
   origin==='https://your-event.vercel.app'||(t.test?origin===t.official:origin!==t.official))
 throw Error('Site address does not match '+t.name+'. Check the selected site.json.');
console.log('Checking',t.name,origin);

const indexing=t.test?'noindex,nofollow,noarchive':'index,follow,max-image-preview:large';
const page=(body,path)=>body.includes('<link rel="canonical" href="'+origin+path+'">')&&
 body.includes('<meta name="robots" content="'+indexing+'">');
function sitemap(body){
 if(!/<urlset\b[^>]*>[\s\S]*<\/urlset>/.test(body))return false;
 if(t.test)return /<urlset\b[^>]*>\s*<\/urlset>/.test(body);
 const urls=Array.from(body.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]);
 return urls.length===2&&urls.includes(origin+'/')&&urls.includes(origin+'/register');
}
const probes=[
 ['/',200,(r,b)=>page(b,'/')&&b.includes('application/ld+json')&&!b.includes('/organisers')],
 ['/register',200,(r,b)=>page(b,'/register')&&b.includes('Team registration')],
 ['/organisers',200,(r,b)=>b.includes('noindex')&&r.headers.get('cache-control')?.includes('no-store')],
 ['/desk',200,(r,b)=>b.includes('noindex')],
 ['/robots.txt',200,(r,b)=>t.test?b.trim()==='User-agent: *\nDisallow: /':
  /^Allow: \/$/m.test(b)&&b.includes('Sitemap: '+origin+'/sitemap.xml')],
 ['/sitemap.xml',200,(r,b)=>sitemap(b)],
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
