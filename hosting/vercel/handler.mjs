import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {GET as registration} from '../../app/register/route.ts';
import {GET as desk} from '../../app/desk/route.ts';
import {GET as staff} from '../../app/access/[entry]/route.ts';
import {GET as portrait} from '../../app/api/portrait/route.ts';
import {GET as health} from '../../app/api/health/route.ts';
import {serve} from '../../lib/event.ts';
import {env} from './runtime.mjs';
import {authenticate, getChatGPTUser, withRequest} from './identity.mjs';
import {transfer} from './transfers.mjs';

const authConfigured=()=>['AUTH_SECRET','AUTH_GOOGLE_ID','AUTH_GOOGLE_SECRET'].every(key=>process.env[key]);
const servicesConfigured=()=>['TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','GENESIS_S3_REGION','GENESIS_S3_BUCKET',
  'GENESIS_S3_ACCESS_KEY_ID','GENESIS_S3_SECRET_ACCESS_KEY'].every(key=>process.env[key]) &&
  /^[a-f0-9]{64}$/.test(process.env.GENESIS_APPLICATION_KEY||'');
const liveConfigured=()=>authConfigured()&&servicesConfigured()&&Boolean(process.env.GENESIS_OWNER);

async function dispatch(request) {
  const current=new URL(request.url);
  const {pathname, origin}=current;
  if (pathname.startsWith('/auth/')) {
    if (!authConfigured()) return Response.json({error:'Google sign-in is not configured yet. Use the sample dashboard.'},{status:503});
    return authenticate(request);
  }
  if (request.method==='GET') {
    if (pathname==='/api/health') {
      if (!liveConfigured()) return Response.json({ok:false,error:'Live event services are not configured.'},{status:503});
      return health();
    }
    if (pathname==='/api/portrait') return portrait(request);
    if (pathname==='/register') {
      if (!servicesConfigured()&&!current.searchParams.has('preview')) {
        current.searchParams.set('preview','demo');
        return Response.redirect(current,302);
      }
      return registration(request);
    }
    if (pathname==='/desk') {
      if (!servicesConfigured()&&!current.searchParams.has('preview')&&!current.searchParams.has('pass')) {
        current.searchParams.set('preview','team');
        return Response.redirect(current,302);
      }
      return desk();
    }
    if (pathname.startsWith('/access/')) {
      if (current.searchParams.get('mode')!=='demo'&&!liveConfigured()) {
        return Response.redirect(new URL('/access/organiser?mode=demo',request.url),302);
      }
      return staff(request);
    }
  }
  if (pathname==='/api/desk' && request.method==='POST') {
    if (request.headers.get('x-genesis')!=='desk' || request.headers.get('sec-fetch-site')==='cross-site' ||
        (request.headers.has('origin') && request.headers.get('origin')!==origin))
      return Response.json({error:'Open the event page and try again.'},{status:403});
    if (!servicesConfigured()) return Response.json({error:'Live dashboard services are not configured. Use the sample dashboard from the website.'},{status:503});
    const user=await getChatGPTUser();
    if (request.headers.get('content-type')?.includes('application/json')) {
      const input=await request.clone().json().catch(()=>null);
      if (input?.transfer) return transfer(request,input,env,user);
    }
    return serve(request,env,user,env.GENESIS_OWNER);
  }
  return new Response('Page not found.',{status:404});
}

export default async function handler(req,res) {
  try {
    const first=value=>Array.isArray(value)?value[0]?.split(',')[0].trim():typeof value==='string'?value.split(',')[0].trim():'';
    const host=first(req.headers['x-forwarded-host'])||first(req.headers.host)||'localhost';
    const proto=first(req.headers['x-forwarded-proto']).toLowerCase()==='http'?'http':'https';
    const incoming=new URL(req.url,`${proto}://${host}`);
    const configuredOrigin=process.env.GENESIS_ORIGIN?.trim();
    const url=new URL(configuredOrigin||incoming.origin);
    url.pathname=incoming.searchParams.get('__genesis') || incoming.pathname;
    incoming.searchParams.delete('__genesis');
    url.search=incoming.search;
    const headers=new Headers(req.headers);
    headers.set('host',url.host);
    headers.set('x-forwarded-host',url.host);
    headers.set('x-forwarded-proto',url.protocol.slice(0,-1));
    const request=new Request(url,{method:req.method,headers,
      ...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
    let response;
    try { response=await withRequest(request,()=>dispatch(request)); }
    catch (error) { if (!(error instanceof Response)) throw error; response=error; }
    res.statusCode=response.status;
    for (const [name,value] of response.headers) if (name!=='set-cookie') res.setHeader(name,value);
    const cookies=response.headers.getSetCookie();
    if (cookies.length) res.setHeader('Set-Cookie',cookies);
    res.setHeader('Cache-Control','private, no-store');
    const policy=response.headers.get('content-security-policy');
    if (policy?.includes("connect-src 'self'") && process.env.GENESIS_S3_BUCKET) {
      const endpoint='https://'+process.env.GENESIS_S3_BUCKET+'.s3.'+process.env.GENESIS_S3_REGION+'.amazonaws.com';
      res.setHeader('Content-Security-Policy',policy.replace("connect-src 'self'","connect-src 'self' "+endpoint));
    }
    if (response.body) await pipeline(Readable.fromWeb(response.body),res);
    else res.end();
  } catch (error) {
    console.error('GENESIS request failed',error.name);
    if (!res.headersSent) {
      res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});
    }
    res.end(JSON.stringify({error:'Event services unavailable. Check the deployment configuration.'}));
  }
}
