import type { Context } from 'hono';
import { resolveUser, type GoogleAuthConfig } from '../services/authService.js';
import { applicationVault } from '../services/eventService.js';
import type { EventEnv, Row } from '../models/types.js';

import {confirm,deliver,audit,live} from '../services/confirmationService.js';
import {workbook,type ExportKind} from '../services/exportService.js';

const scopes:Record<string,string[]>={
 technical:['overview','registrations','transactions','partners','access'],
 registration:['overview','registrations','transactions'],
 transactions:['overview','transactions'],
 partners:['overview','partners']
};

export function createOrganiserController(env:EventEnv,auth:GoogleAuthConfig){
 const db=env.DB!;
 const owner=env.GENESIS_OWNER?.trim().toLowerCase();
 return async (c:Context)=>{
  const actor=resolveUser(c,auth);
  if(!actor)return c.json({error:'Sign in with your organiser account.'},401);
  const email=actor.email;
  const role=email===owner?'technical':(await db.prepare('SELECT role FROM v1_staff WHERE email=?').bind(email).first())?.role;
  const sections=Object.hasOwn(scopes,role)?scopes[role]:null;
  if(!sections)return c.json({error:'This Google account does not have organiser access.'},403);
  const input:Row=await c.req.json().catch(()=>null);
  if(!input||typeof input.op!=='string')return c.json({error:'Invalid operation.'},400);
  const defaultSection=sections.find(s=>s!=='overview')??sections[0];
  const data:Row={...input,section:input.section??defaultSection};
  const account={actor:email,role,sections,live:live(env)};
  const denied=()=>c.json({error:'You do not have permission for this section.'},403);
  if(!sections.includes(data.section))return denied();

  const visible="demo=1 AND stage IN ('payment','submitted','confirmed')";

  // ---- Overview Dashboard (strictly scoped to the actor's allowed sections) ----
  if(data.section==='overview'){
   if(data.op!=='list')return denied();
   const totals:Row={};
   const domains:Record<string,number>={};
   let recentRegistrations:Row[]=[];
   let recentPartners:Row[]=[];
   const canApps=sections.includes('registrations')||sections.includes('transactions');
   const canPartners=sections.includes('partners');
   const canAccess=sections.includes('access');

   if(canApps){
    const appTotals=await db.prepare("SELECT COUNT(*) registrations,COUNT(CASE WHEN stage='submitted' THEN 1 END) submitted,COUNT(CASE WHEN stage='confirmed' THEN 1 END) confirmed,COUNT(CASE WHEN stage='payment' THEN 1 END) awaitingProof FROM applications WHERE "+visible).first();
    Object.assign(totals,appTotals);
    const {results}=await db.prepare('SELECT id,stage,payload,created,updated FROM applications WHERE '+visible+' ORDER BY updated DESC,id LIMIT 100').all();
    const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
    const decoded=await Promise.all(results.map(async row=>{
     const a=await vault.open(row);
     const d=String(a.domain||'Other');
     domains[d]=(domains[d]||0)+1;
     return {id:row.id,created:row.created,updated:row.updated,stage:row.stage,name:a.name,domain:a.domain,
      membersCount:Array.isArray(a.people)?a.people.length:0,reference:a.receipt?.utr,hasReceipt:!!a.receipt?.key};
    }));
    recentRegistrations=decoded.slice(0,5);
   }
   if(canPartners){
    const pTotals=await db.prepare('SELECT COUNT(*) partners FROM partner_enquiries').first();
    Object.assign(totals,pTotals);
    recentPartners=(await db.prepare('SELECT id,name,org,interest,created FROM partner_enquiries ORDER BY created DESC,id LIMIT 5').all()).results;
   }
   if(canAccess){
    const sTotals=await db.prepare('SELECT COUNT(*) staff FROM v1_staff').first();
    totals.staff=(sTotals?.staff??0)+1;
   }
   return c.json({...account,section:'overview',totals,domains,recentRegistrations,recentPartners,serverTime:Date.now()});
  }

  // ---- Staff Access Management (Technical domain only) ----
  if(data.section==='access'){
   if(data.op==='grant'||data.op==='revoke'){
    const target=String(data.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)||target.length>254||target===owner||target===email)
     return c.json({error:'Use a valid address other than your own or the owner’s.'},400);
    if(data.op==='grant'&&!Object.hasOwn(scopes,data.role))return c.json({error:'Select a valid role.'},400);
    const edit=data.op==='grant'?db.prepare('INSERT INTO v1_staff(email,role,changed) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role,changed=excluded.changed')
      .bind(target,data.role,Date.now()):db.prepare('DELETE FROM v1_staff WHERE email=?').bind(target);
    await db.batch([edit,audit(db,email,data.op==='grant'?'grant '+data.role:'revoke',target)]);
    return c.json({saved:true});
   }
   if(data.op!=='list')return denied();
   const {results}=await db.prepare('SELECT email,role,changed FROM v1_staff ORDER BY email').all();
   return c.json({...account,owner,section:'access',items:results.filter(x=>x.email!==owner),serverTime:Date.now()});
  }

  const partners=data.section==='partners';
  const transactions=data.section==='transactions';

  // ---- Actions (confirm, retry, receipt download) ----
  if(!['list','export'].includes(data.op)){
   if(partners||(!sections.includes('registrations')&&!sections.includes('transactions')))return denied();
   if(!/^[a-f0-9]{32}$/.test(data.id))return c.json({error:'Invalid application.'},400);
   if(data.op==='confirm'||data.op==='retry'){
    if(data.op==='confirm')await confirm(env,data.id,email);
    else{
     if(!live(env))return c.json({error:'Live email is disabled.'},409);
     await db.batch([
      db.prepare("UPDATE v1_mail SET state='pending',attempts=0,due=? WHERE application=? AND state IN ('failed','preview')").bind(Date.now(),data.id),
      audit(db,email,'retry',data.id)
     ]);
    }
    // Durable jobs are already committed. The Worker cron recovers an interrupted request.
    try{await deliver(env,data.id)}catch{console.error('Confirmation mail queued for retry')}
    return c.json({saved:true,live:live(env)});
   }
   if(data.op==='receipt'){
    const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
    if(!/^[a-f0-9]{32}$/.test(data.id))return c.json({error:'Invalid registration.'},400);
    const row=await db.prepare("SELECT id,payload FROM applications WHERE id=? AND stage IN ('submitted','confirmed') AND demo=1").bind(data.id).first();
    if(!row)return c.json({error:'Screenshot unavailable.'},404);
    const proof=(await vault.open(row)).receipt;
    if(!proof?.key?.startsWith('private/'+row.id+'/')||!['image/png','image/jpeg'].includes(proof.type))
     return c.json({error:'Screenshot unavailable.'},404);
    const obj=await env.BUCKET!.get(proof.key);
    if(!obj)return c.json({error:'File missing from private storage.'},404);
    const bytes=await vault.unlock(proof.key,await obj.arrayBuffer());
    const ext=proof.type==='image/png'?'png':'jpg';
    return new Response(bytes,{headers:{
     'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="genesis-'+row.id.slice(0,10)+'.'+ext+'"',
     'Content-Security-Policy':"default-src 'none'; sandbox"
    }});
   }
   return denied();
  }

  // ---- List & Excel Export (registrations, transactions, partners) ----
  const page=data.page??1;
  if(!Number.isSafeInteger(page)||page<1||page>100000)return c.json({error:'Invalid page.'},400);
  const exporting=data.op==='export',limit=exporting?1001:25;
  const query=partners?
   'SELECT id,name,org,email,phone,interest,offer,message,created FROM partner_enquiries ORDER BY created DESC,id LIMIT ? OFFSET ?':
   'SELECT id,stage,payload,created,updated FROM applications WHERE '+visible+' ORDER BY updated DESC,id LIMIT ? OFFSET ?';
  const {results}=await db.prepare(query).bind(limit,exporting?0:(page-1)*limit).all();
  if(exporting&&results.length>=limit)return c.json({error:'More than 1,000 entries. Use the database export procedure in the hosting guide.'},413);
  const delivery=partners?[]:(await db.prepare('SELECT application,member,state,last_error FROM v1_mail').all()).results;
  const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
  const items=partners?results:await Promise.all(results.map(async row=>{
   const a=await vault.open(row);
   return {id:row.id,created:row.created,stage:row.stage,name:a.name,domain:a.domain,confirmed:a.confirmed,
    people:a.people.map(({name,email,phone,college}:Row,i:number)=>{
     const sent=delivery.find(d=>d.application===row.id&&d.member===i);
     return {name,email,phone,college,delivery:sent?.state,error:sent?.last_error};
    }),
    reference:a.receipt?.utr,submitted:a.receipt?.submitted,hasReceipt:!!a.receipt?.key};
  }));
  if(exporting){
   await audit(db,email,'export',data.section).run();
   return workbook(data.section as ExportKind,items);
  }
  const totals=partners
   ?await db.prepare('SELECT COUNT(*) partners FROM partner_enquiries').first()
   :transactions
    ?await db.prepare("SELECT COUNT(*) transactions,COUNT(CASE WHEN stage='submitted' THEN 1 END) submitted,COUNT(CASE WHEN stage='confirmed' THEN 1 END) confirmed,COUNT(CASE WHEN stage='payment' THEN 1 END) awaitingProof FROM applications WHERE "+visible).first()
    :await db.prepare("SELECT COUNT(*) registrations,COUNT(CASE WHEN stage='submitted' THEN 1 END) submitted,COUNT(CASE WHEN stage='confirmed' THEN 1 END) confirmed FROM applications WHERE "+visible).first();
  return c.json({...account,items,page,limit,totals,section:data.section,serverTime:Date.now()});
 };
}
