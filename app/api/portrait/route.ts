import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const key=new URL(request.url).searchParams.get('id');
 if(!key||!/^[0-9a-f]{32}$/.test(key)||!await env.DB!.prepare('SELECT 1 FROM people WHERE photo=? AND active=1 AND COALESCE((SELECT crewLive FROM programme WHERE id=1),1)=1').bind(key).first())return new Response(null,{status:404});
 const photo=await env.BUCKET!.get('people/'+key);
 if(!photo)return new Response(null,{status:404});
 return new Response(photo.body,{headers:{'Content-Type':photo.httpMetadata?.contentType||'image/jpeg','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
}
