import {next} from '@vercel/functions';

export const config={matcher:['/api/:path*','/auth/:path*']};

// Sign only backend requests. Neither the signing key nor the address is forwarded
// in a custom header. Replace any values supplied by the incoming client.
export default async function middleware(request){
 const secret=process.env.GENESIS_PROXY_SECRET;
 if(!/^[0-9a-f]{64}$/.test(secret||''))return Response.json({error:'Server verification unavailable.'},
  {status:503,headers:{'Cache-Control':'no-store'}});
 const encode=value=>new TextEncoder().encode(value);
 const key=await crypto.subtle.importKey('raw',encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sign=async value=>Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,encode(value))),
  n=>n.toString(16).padStart(2,'0')).join('');
 const addr=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'shared';
 const client=await sign('client\n'+addr.split(',')[0].trim());
 const stamp=String(Date.now());
 const headers=new Headers(request.headers);
 const path=new URL(request.url).pathname;
 headers.set('x-genesis-client',client);
 headers.set('x-genesis-time',stamp);
 headers.set('x-genesis-proxy',await sign([stamp,request.method,path,client].join('\n')));
 return next({request:{headers}});
}
