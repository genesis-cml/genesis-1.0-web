// Independent deployment only. The managed site uses the platform identity
// integration directly and never imports this module.
import site from './dist/server/index.js';
import {createRemoteJWKSet,jwtVerify} from 'jose';
let keys,origin;
export async function verifiedVisitor(req,env){
 const assertion=req.headers.get('cf-access-jwt-assertion');
 if(!assertion||!env.ACCESS_AUD||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER))return null;
 if(!keys||origin!==env.ACCESS_ISSUER){
  origin=env.ACCESS_ISSUER;
  keys=createRemoteJWKSet(new URL('/cdn-cgi/access/certs',origin));
 }
 try{
  const {payload}=await jwtVerify(assertion,keys,{issuer:env.ACCESS_ISSUER,audience:env.ACCESS_AUD,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email']});
  if(payload.type!=='app'||typeof payload.sub!=='string'||!payload.sub||typeof payload.email!=='string'||!/^[\x21-\x7e]+@[\x21-\x7e]+$/.test(payload.email))return null;
  return {userId:'access:'+payload.sub,email:payload.email.toLowerCase()};
 }catch{return null}
}
export default {
 async fetch(req,env,ctx){
  const url=new URL(req.url);
  const protectedRoute=/^\/(register|access)(?:\/|$)/.test(url.pathname);
  const headers=new Headers(req.headers);
  for(const key of [...headers.keys()])if(/^(oai-|x-middleware-|x-matched-path|x-invoke-|x-now-route-matches)/i.test(key))headers.delete(key);
  const user=protectedRoute?await verifiedVisitor(req,env):null;
  headers.delete('cf-access-jwt-assertion');
  headers.delete('cookie');
  if(protectedRoute&&!user)return new Response('An event email sign-in is required. Return to the event site and sign in again.',{status:401,headers:{'Cache-Control':'no-store'}});
  if(user){
   headers.set('oai-authenticated-user-id',user.userId);
   headers.set('oai-authenticated-user-email',user.email);
  }
  if(['/access/api/desk','/register/api/desk'].includes(url.pathname))url.pathname='/api/desk';
  return site.fetch(new Request(url,{method:req.method,headers,body:req.body,redirect:'manual'}),env,ctx);
 }
};
