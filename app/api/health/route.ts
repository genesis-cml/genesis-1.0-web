import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export async function GET(){
 let ok=false;
 try{
  ok=!!(env.BUCKET&&env.GENESIS_APPLICATION_KEY&&env.GENESIS_OWNER&&await env.DB?.prepare("SELECT 1 AS ready FROM (SELECT count(*) FROM pass_inbox)").first());
 }catch{}
 return Response.json({ok},{status:ok?200:503,headers:{'Cache-Control':'no-store'}});
}
