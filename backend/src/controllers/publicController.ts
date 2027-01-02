import type {Context} from 'hono';
import {isGoogleAuthConfigured,type GoogleAuthConfig} from '../services/authService.js';
import type {Database,EventEnv,Row} from '../models/types.js';
import {eventUpdates,hash,valid} from '../services/eventService.js';
import {charge,verifyChallenge} from '../services/shields.js';
const interests=['Title sponsor','Platinum sponsor','Gold sponsor','Education partner','In-kind support','Other'];

export function createPublicController(db:Database,env:EventEnv,auth:GoogleAuthConfig,storageMode:string){
 return {
  async updates(c:Context){
   const notices=await eventUpdates(db);
   return c.json({notices:notices.map(({message})=>({message}))});
  },
  async health(c:Context){
   let ready=false;
   try{
    await db.prepare('SELECT a.stage,p.org,u.email,m.state,s.role,n.name FROM applications a,partner_enquiries p,user_accounts u,v1_mail m,v1_staff s,v1_member_names n,v1_sessions z,v1_budgets k,v1_proof_retention g,payment_attempts t,r2_objects o LIMIT 0').all();
    ready=!!await db.prepare('SELECT month,writes,reads,recovery_reads FROM r2_quota WHERE id=1 AND EXISTS(SELECT 1 FROM v1_registration_control WHERE id=1) AND (SELECT COUNT(*) FROM v1_domain_counters)=3').first();
   }catch{}
   const configured=isGoogleAuthConfigured(auth)&&!!env.GENESIS_OWNER&&/^[0-9a-f]{64}$/.test(env.GENESIS_APPLICATION_KEY||'');
   const ok=ready&&configured;
   return c.json({ok,storage:storageMode,storageReady:null,db:ready?'ready':'error',configured},ok?200:503);
  },
  async partner(c:Context){
   const b:Row=await c.req.json().catch(()=>null);
   if(!b||typeof b.requestId!=='string'||!(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(b.requestId||'')))return c.json({error:'Please reload the enquiry form.'},400);
   const name=valid(b.name,80),org=valid(b.org,100),email=valid(b.email,128).toLowerCase();
   const phone=valid(b.phone??'',24,true),interest=valid(b.interest,60),offer=valid(b.offer??'',150,true),message=valid(b.message,600);
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!interests.includes(interest)||(phone&&!/^[+\d() .-]{6,24}$/.test(phone)))
    return c.json({error:'Check your email, phone number and partnership interest.'},400);
   // Repeating a timed-out request returns the same receipt without sending email.
   const values=[name,org,email,phone,interest,offer,message];
   await verifyChallenge(env,'partner',b.turnstileToken);
   const id=(await hash(JSON.stringify([b.requestId,...values]))).slice(0,32);
   const existing=await db.prepare('SELECT 1 FROM partner_enquiries WHERE id=?').bind(id).first();
   if(existing)return c.json({saved:true,id});
   await charge(db,auth.secret!,'partner',email);
   await db.prepare('INSERT INTO partner_enquiries(id,name,org,email,phone,interest,offer,message,emailed,created) VALUES(?,?,?,?,?,?,?,?,0,?) ON CONFLICT(id) DO NOTHING')
    .bind(id,...values,Date.now()).run();
   return c.json({saved:true,id});
  }
 };
}
