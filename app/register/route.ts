import theme from '../../backstage/theme.js?raw';
import palette from '../../backstage/console-style.html?raw';
import page from '../../registration-page.html?raw';
export function GET(request:Request){
 const url=new URL(request.url);
 const backendReady=['TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','GENESIS_S3_REGION','GENESIS_S3_BUCKET',
  'GENESIS_S3_ACCESS_KEY_ID','GENESIS_S3_SECRET_ACCESS_KEY'].every(key=>process.env[key]) &&
  /^[a-f0-9]{64}$/.test(process.env.GENESIS_APPLICATION_KEY||'');
 if(!backendReady&&url.searchParams.get('preview')!=='demo'){
  url.searchParams.set('preview','demo');
  return Response.redirect(url,302);
 }
 const nonce=crypto.randomUUID().replaceAll('-','');
 const html=page.replace('<!-- theme -->',()=>'<script nonce="'+nonce+'">'+theme+'</script>'+palette);
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; script-src 'self' 'nonce-"+nonce+"'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; base-uri 'none'; object-src 'none'; form-action 'self'; connect-src 'self'"}});
}
