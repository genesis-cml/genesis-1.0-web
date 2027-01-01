import type { Bucket, Database, EventEnv } from '../models/types.js';
const organisers=[
 {
  "id": "president",
  "name": "Ajay Gowda H",
  "role": "Convener",
  "category": "No group",
  "active": 1,
  "photo": null
 },
 {
  "id": "tech-head",
  "name": "Varshith C",
  "role": "Technical Head",
  "category": "Technical",
  "active": 1,
  "photo": null
 },
 {
  "id": "tech-development",
  "name": "Nitin J",
  "role": "Technical Co-Head",
  "category": "Technical",
  "active": 1,
  "photo": null
 },
 {
  "id": "tech-operations",
  "name": "Vinnavan Newton",
  "role": "Technical Co-Head",
  "category": "Technical",
  "active": 1,
  "photo": null
 },
 {
  "id": "marketing-food",
  "name": "Shashank B",
  "role": "Marketing & Food Head",
  "category": "Operations",
  "active": 1,
  "photo": null
 },
 {
  "id": "hospitality",
  "name": "Prajna L Tantry",
  "role": "Hospitality Head",
  "category": "Operations",
  "active": 1,
  "photo": null
 },
 {
  "id": "discipline",
  "name": "Vishwas J",
  "role": "Discipline Head",
  "category": "Operations",
  "active": 1,
  "photo": null
 },
 {
  "id": "media-head",
  "name": "Vinay G",
  "role": "Media Head",
  "category": "Media & creative",
  "active": 1,
  "photo": null
 },
 {
  "id": "photo-video",
  "name": "Pavan K",
  "role": "Media Co-Head",
  "speciality": "Photography & Videography",
  "category": "Media & creative",
  "active": 1,
  "photo": null
 },
 {
  "id": "social-content",
  "name": "Hemanth Kumar",
  "role": "Media Co-Head",
  "speciality": "Social Media & Content",
  "category": "Media & creative",
  "active": 1,
  "photo": null
 },
 {
  "id": "creative",
  "name": "Anish P",
  "role": "Creative Head",
  "category": "Media & creative",
  "active": 1,
  "photo": null
 },
 {
  "id": "culturals",
  "name": "Sinchana B Talwar",
  "role": "Culturals Head",
  "category": "Media & creative",
  "active": 1,
  "photo": null
 },
 {
  "id": "registration",
  "name": "Vikas G",
  "role": "Registration Head",
  "category": "Operations",
  "active": 1,
  "photo": null
 },
 {
  "id": "logistics",
  "name": "Harsha B P",
  "role": "Logistics Head",
  "category": "Operations",
  "active": 1,
  "photo": null
 },
 {
  "id": "sponsorship",
  "name": "Jayanth D",
  "role": "Sponsorship Head",
  "category": "Operations",
  "active": 1,
  "photo": null
 }
];
// Published portrait overrides may still contain the original titles. Match
// both the ID and the former name so that custom profiles stay intact.
const previousNames:Record<string,string>={
 "sponsorship":"Jayanth",
 "tech-head": "Varshith",
 "tech-development": "Vikas",
 "tech-operations": "Vinnavan",
 "marketing-food": "Shashank",
 "hospitality": "Prajna Tantry",
 "discipline": "Vishwas",
 "media-head": "Vinay",
 "creative": "Aneesh",
 "culturals": "Sinchana Talwar",
 "registration": "Vikas",
 "logistics": "Harsha"
};
const previousRoles:Record<string,string>={
 "president": "President",
 "tech-head": "Technical – Overall Head",
 "tech-development": "Technical Development",
 "tech-operations": "Technical Operations",
 "marketing-food": "Marketing & Food",
 "hospitality": "Hospitality",
 "discipline": "Discipline",
 "media-head": "Media – Overall",
 "photo-video": "Photography & Videography",
 "social-content": "Social Media & Content",
 "creative": "Creative",
 "culturals": "Culturals",
 "registration": "Registration",
 "logistics": "Logistics",
 "sponsorship": "Sponsorship"
};
const defaultDates={startDate:'2027-03-13',endDate:'2027-03-14',startTime:null,crewLive:1};
function day(value:unknown){
 const s=valid(value,10),n=Date.parse(s+'T00:00:00Z');
 if(!/^20\d\d-\d\d-\d\d$/.test(s)||!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==s)fail('Choose a valid date.');
 return s;
}
const firstNotices=[
 {id:'registration',message:'Team registration · 80 teams in total',active:1,updated:0},
 {id:'challenges',message:'Problem statements will be revealed on campus',active:1,updated:0},
 {id:'prize',message:'Three domains · 24 hours · ₹60,000 in prizes',active:1,updated:0}
];
export async function eventUpdates(db:Database,includeHidden=false){
 const {results:rows}=await db.prepare('SELECT id,message,active,updated FROM bulletins ORDER BY updated DESC,id').all();
 const saved=new Set(rows.map(row=>row.id));
 return [...rows,...firstNotices.filter(n=>!saved.has(n.id))].filter(n=>includeHidden||n.active);
}
const fields=['Software Development','AI & ML','Cybersecurity'];
const types=['attendance','lunch','snacks','dinner','breakfast'];
const cap=80;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const hash=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const noCache={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(data:object,status=200)=>Response.json(data,{status,headers:noCache});
function fail(msg:string,status=400):never{throw json({error:msg},status)}
function valid(v:unknown,limit=80,optional=false){
 if(typeof v!=='string'||(!optional&&!v.trim())||v.trim().length>limit)fail('Check that the required fields are filled out and within their limits.');
 return v.trim();
}
type Row=Record<string,any>;
type User={email:string,userId:string}|null;
function sig(a:Uint8Array,b:number[],start=0){return b.every((n,i)=>a[i+start]===n)}
async function validateUpload(file:File,ppt:boolean) {
 const max=ppt?15:4;
 if(!file.size||file.size>max*1048576)fail('Choose a non-empty file up to '+max+' MB.');
 const head=new Uint8Array(await file.slice(0,16).arrayBuffer());
 if(!ppt) {
  if(sig(head,[255,216,255]))return 'image/jpeg';
  if(sig(head,[137,80,78,71,13,10,26,10]))return 'image/png';
  if(sig(head,[82,73,70,70])&&sig(head,[87,69,66,80],8))return 'image/webp';
  fail('Choose a valid image. Only sample JPG or PNG files are accepted for demo payments.');
 }
 if(/\.ppt$/i.test(file.name)&&sig(head,[208,207,17,224,161,177,26,225]))return 'application/vnd.ms-powerpoint';
 if(/\.pptx$/i.test(file.name)&&sig(head,[80,75,3,4])){
  const dir=new TextDecoder('latin1').decode(await file.slice(-1048576).arrayBuffer());
  if(dir.includes('ppt/presentation.xml')&&dir.includes('[Content_Types].xml')&&!dir.includes('vbaProject.bin'))return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
 }
 fail('Select a valid PowerPoint file (.ppt or .pptx).');
}
// Protect pending requests separately from the team-code verifier. Keep the
// application key server-side and bind the ciphertext to the individual row.
async function applicationVault(secret?:string) {
 if(!secret||!/^[a-f0-9]{64}$/.test(secret))fail('Registration is unavailable. Please contact the organisers.',503);
 const bytes=(s:string)=>Uint8Array.from(s.match(/../g)!,h=>parseInt(h,16));
 const key=await crypto.subtle.importKey('raw',bytes(secret),'AES-GCM',false,['encrypt','decrypt']);
 const text=new TextEncoder();
 return {
  async lock(path:string,file:File){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:text.encode(path)},key,await file.arrayBuffer());
   const result=new Uint8Array(data.byteLength+12);result.set(iv);result.set(new Uint8Array(data),12);return result;
  },
  async unlock(path:string,data:ArrayBuffer){
   return crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:text.encode(path)},key,data.slice(12));
  },
  async seal(id:string,value:object){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:text.encode(id)},key,text.encode(JSON.stringify(value)));
   return btoa(String.fromCharCode(...iv,...new Uint8Array(ciphertext)));
  },
  async open(row:Row) {
   const data=Uint8Array.from(atob(row.payload),c=>c.charCodeAt(0));
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:text.encode(row.id)},key,data.slice(12));
   return {...JSON.parse(new TextDecoder().decode(clear)),id:row.id,created:row.created};
  }
 };
}
function teamFields(input:Row,allowSingle=false) {
 const name=valid(input.name),domain=valid(input.domain),college=valid(input.college||'',120,true);
 if(!fields.includes(domain))fail('Choose a valid domain.');
 const names=valid(input.names,4000).split(/\r?\n/).filter(n=>n.trim()).map(s=>valid(s));
 if(names.length<(allowSingle?1:2)||names.length>4)fail('Enter 2–4 participant names, one per line.');
 const slug=name.toLowerCase().normalize('NFKC').replace(/\s+/g,' ');
 return {name,domain,college,names,slug};
}
// Identity comes only from the hosting platform. Never trust email, IDs or roles in the request body.
export async function accessFor(db:Database,user:User,owner?:string) {
 const email=user?.email?.trim().toLowerCase()||'';
 const isOwner=!!(email && user?.userId && owner && email===owner.trim().toLowerCase());
 const assigned=user?.userId&&email&&!isOwner ? await db.prepare('SELECT permission FROM staff WHERE email=?').bind(email).first<Row>() : null;
 const admin=isOwner||assigned?.permission==='organiser';
 return {admin,isOwner,scanner:admin||assigned?.permission==='scanner',authenticated:!!user};
}
// Historical event operations remain in source for later releases. The v1 router
// deliberately imports only the validation, encryption and identity helpers below.
export { applicationVault, valid, fail, teamFields, token, hash, cap, json, validateUpload };
export async function serve(req:Request,env:EventEnv,user:User,owner?:string) {
 try{
  const db=env.DB!,store=env.BUCKET!;
  const now=Date.now();
  if(req.headers.get('x-genesis')!=='desk'||req.headers.get('sec-fetch-site')==='cross-site')fail('Open the event page and try again.',403);
  if(Number(req.headers.get('content-length'))>16*1048576)fail('Upload limit exceeded.',413);
  const email=user?.email?.trim().toLowerCase()||'';
  const stmt=(sql:string,...args:any[])=>db.prepare(sql).bind(...args);
  const one=(sql:string,...args:any[])=>stmt(sql,...args).first<Row>();
  const all=async(sql:string,...args:any[])=>(await stmt(sql,...args).all<Row>()).results;
  let b:Row={},file:File|undefined;
  if(req.headers.get('content-type')?.includes('multipart/form-data')){
    const f=await req.formData();b=Object.fromEntries(f);if(b.file instanceof File&&b.file.name)file=b.file;
  }else if(req.headers.get('content-type')?.includes('application/json')) b=await req.json() as Row;
  if(!b||typeof b.op!=='string')fail('Choose an action.');
  const op=b.op;
  const dates=async()=>await one('SELECT startDate,endDate,startTime,crewLive FROM programme WHERE id=1')||defaultDates;
  async function crew(includeDrafts=false){
   const changed=await all('SELECT id,name,role,category,photo,active FROM people ORDER BY created');
   const defaults=organisers.map(p=>{
    const entry=changed.find(c=>c.id===p.id);
    if(!entry)return p;
    const replacing=entry.name===previousNames[p.id]||(p.id==='tech-development'&&entry.name==='Vikas G');
    if(!replacing&&entry.name!==p.name)return entry;
    // Never display the previous technical co-head's portrait for Nitin.
    const photo=replacing&&p.id==='tech-development'?null:entry.photo;
    // Older saved portraits may have either earlier title. Keep custom roles intact.
    const legacyTitle=entry.role===previousRoles[p.id]||(p.speciality&&entry.role===p.speciality+' Head');
    const role=legacyTitle?p.role:entry.role;
    return {...entry,name:p.name,photo,role,speciality:role===p.role?p.speciality:undefined,
     category:['president','sponsorship'].includes(p.id)&&entry.category==='Core team'?p.category:entry.category};
   });
   const profiles=[...defaults,...changed.filter(c=>!organisers.some(p=>c.id===p.id))];
   return profiles.filter(c=>includeDrafts||c.active);
  }
  const notices=(includeDrafts=false)=>eventUpdates(db,includeDrafts);
  if(op==='programme'){
   const [schedule,updates]=await Promise.all([dates(),notices()]);
   return json({schedule,notices:updates,serverTime:now});
  }
  // A payment instruction is a durable hold. An organiser must release the
  // hold after checking for an incoming transfer. Demo holds are isolated.
  const used="(SELECT COUNT(*) FROM teams)+(SELECT COUNT(*) FROM applications WHERE demo=0 AND stage IN ('payment','submitted'))";
  const recipient=(addr:string)=>hash('inbox:'+env.GENESIS_APPLICATION_KEY+':'+addr);
  const demoBank={version:0,demo:true,holder:'GENESIS · Sample beneficiary',bank:'Demo Bank',account:'XXXX XXXX 0000',ifsc:'DEMO0XXXXXX'};
  const bank=async(vault:Awaited<ReturnType<typeof applicationVault>>)=>{
   const entry=await one("SELECT * FROM payment_settings WHERE id='bank'");
   if(!entry)return demoBank;
   const {demo,holder,bank,account,ifsc}=await vault.open(entry);
   return {version:entry.updated,demo,holder,bank,account,ifsc};
  };
  const cleanDocs=async(docKeys:string[])=>{
   await Promise.all(docKeys.filter(Boolean).map(async k=>{try{await store.delete(k)}catch{console.error('Private file cleanup failed',k)}}));
  };
  const filesOf=(a:Row)=>[...(a.people||[]).map((p:Row)=>p.document),a.receipt?.key].filter(Boolean);
  const postMail=async(a:Row)=>{
   if(a.bank.demo||!env.RESEND_API_KEY||!env.GENESIS_FROM||!env.GENESIS_ORIGIN?.match(/^https:\/\/[a-z\d.-]+$/i))return 0;
   const inbox=await all('SELECT pass,delivery FROM pass_inbox WHERE registration=?',a.id);
   let accepted=0;
   for(const [i,p] of a.people.entries()){
    const row=inbox.find(r=>r.pass===p.pass);
    if(!row)continue;
    if(row.delivery==='accepted'){accepted++;continue}
    try{
     const text='Your GENESIS registration is confirmed. Sign in with this email at '+env.GENESIS_ORIGIN+'/register to download your individual QR pass'+(i===0?' and get your team code':'')+'.';
     const res=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(3500),
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'genesis-'+a.id+'-'+i},
      body:JSON.stringify({from:env.GENESIS_FROM,to:[p.email],subject:'GENESIS · Your participant pass is ready',text})});
     if(res.ok){await stmt("UPDATE pass_inbox SET delivery='accepted' WHERE pass=?",p.pass).run();accepted++}
    }catch{console.error('Pass notification pending')}
   }
   return accepted;
  };
  if(op==='registration'||op==='apply'||op==='pay'||op==='clearTest'||op==='createInvite'||op==='lookupInvite'||op==='joinInvite'||op==='approveInviteMember'||op==='declineInviteMember'||op==='finalizeInvite'||op==='discardInvite'){
   if(!user?.userId||!email){
    if(op==='registration')return json({authenticated:false});
    fail('Sign in with Google to continue.',401);
   }
   const applicant=await hash(user.userId);
   const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
   const row=await one('SELECT * FROM applications WHERE applicant=?',applicant);
   const a=row?await vault.open(row):null;
   const inviteOrigin=(env.GENESIS_ORIGIN||'http://127.0.0.1:4173').replace(/\/$/,'');
   const parsePhone=(v:unknown)=>valid(v,25).replace(/[\s()-]/g,'').replace(/^(\+91|91)(?=\d{10}$)/,'');
   const checkPdf=async(pdf:unknown,label:string)=>{
    if(!(pdf instanceof File)||pdf.size>2097152||!pdf.name.match(/\.pdf$/i)||
      !((await pdf.slice(0,5).text())==='%PDF-')||!(await pdf.slice(-1024).text()).includes('%%EOF'))fail('Choose a valid college ID PDF up to 2 MB for '+label+'.');
    return pdf;
   };
   const sendInviteEmails=async(code:string,teamName:string,domain:string,emails:string[])=>{
    if(!env.RESEND_API_KEY||!env.GENESIS_FROM||!emails.length)return 0;
    let sent=0;
    const link=inviteOrigin+'/register?invite='+encodeURIComponent(code);
    for(const to of emails){
     try{
      const text=`You are invited to join team "${teamName}" (${domain}) for GENESIS 1.0.\n\nJoin link: ${link}\nOr enter invite code: ${code}\n\nSign in with Google at the link above and upload your college ID PDF to complete your spot.`;
      const res=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(3500),
       headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
       body:JSON.stringify({from:env.GENESIS_FROM,to:[to],subject:`GENESIS 1.0 · Invite to join ${teamName} (${code})`,text})});
      if(res.ok)sent++;
     }catch{console.error('Invite email pending')}
    }
    return sent;
   };
   if(op==='registration'){
    const inbox=await all('SELECT a.id,a.payload,a.created,a.demo,i.pass FROM pass_inbox i JOIN applications a ON a.id=i.registration WHERE i.recipient=?',await recipient(email));
    const passes=await Promise.all(inbox.map(async r=>{
     const item=await vault.open(r);
     return {name:item.people.find((p:Row)=>p.pass===r.pass).name,team:item.name,domain:item.domain,pass:r.pass,demo:!!r.demo};
    }));
    const draftRow=await one("SELECT * FROM team_invites WHERE lead_user_id=? ORDER BY created DESC",applicant);
    const draftMembers=draftRow?(JSON.parse(draftRow.members_json) as Row[]):[];
    const draft=draftRow?{
     code:draftRow.code,teamName:draftRow.team_name,domain:draftRow.domain,college:draftRow.college,
     members:draftMembers.filter(m=>m.approved!==false).map(m=>({name:m.name,email:m.email,college:m.college})),
     pending:draftMembers.filter(m=>m.approved===false).map(m=>({name:m.name,email:m.email,phone:m.phone})),
     inviteUrl:inviteOrigin+'/register?invite='+encodeURIComponent(draftRow.code),
    }:null;
    const result={authenticated:true,email,fee:1000,passes,draft,demo:a?!!row!.demo:(await bank(vault)).demo};
    if(!a)return json(result);
    return json({...result,name:a.name,domain:a.domain,count:a.people?.length,id:a.id,stage:row!.stage,
     bank:row!.stage==='payment'?a.bank:undefined,correction:a.correction,
     code:row!.stage==='confirmed'?a.code:undefined});
   }
   if(op==='createInvite'){
    if(row)fail('You already have a registration.',409);
    const existing=await one("SELECT code FROM team_invites WHERE lead_user_id=?",applicant);
    if(existing)fail('You already have an active team invite ('+existing.code+').',409);
    const teamName=valid(b.name),domain=valid(b.domain),college=valid(b.college,120);
    if(!fields.includes(domain))fail('Choose a valid domain.');
    const leadName=valid(b.leadName),leadPhone=parsePhone(b.leadPhone);
    if(!/^[6-9]\d{9}$/.test(leadPhone)||/[\r\n]/.test(leadName))fail('Check the team lead name and 10-digit mobile number.');
    const pdf=(b.id0 instanceof File&&b.id0.size)?await checkPdf(b.id0,'team lead'):(file instanceof File&&file.size?await checkPdf(file,'team lead'):null);
    const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes=crypto.getRandomValues(new Uint8Array(6));
    const code='GEN-'+Array.from(bytes,n=>chars[n%chars.length]).join('');
    const teamId=token();
    let docKey:string|undefined;
    if(pdf){docKey='private/invite-'+code+'/'+token();await store.put(docKey,await vault.lock(docKey,pdf));}
    const leadMember={name:leadName,college,email,phone:leadPhone,...(docKey?{document:docKey}:{}),lead:true,approved:true};
    const members=[leadMember];
    await stmt('INSERT INTO team_invites(code,team_id,lead_user_id,lead_email,team_name,domain,college,invited_emails,members_json,status,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
     code,teamId,applicant,email,teamName,domain,college,'[]',JSON.stringify(members),'draft',now,now).run();
    return json({saved:true,code,inviteUrl:inviteOrigin+'/register?invite='+encodeURIComponent(code),
     draft:{code,teamName,domain,college,members:members.map(m=>({name:m.name,email:m.email,college:m.college})),pending:[],inviteUrl:inviteOrigin+'/register?invite='+encodeURIComponent(code)}});
   }
   if(op==='lookupInvite'){
    const code=valid(b.code,20).toUpperCase();
    const inv=await one("SELECT * FROM team_invites WHERE code=?",code);
    if(!inv)fail('Invite code not found.',404);
    const members=JSON.parse(inv.members_json) as Row[];
    const mine=members.find(m=>m.email===email);
    const accepted=members.filter(m=>m.approved!==false);
    return json({code:inv.code,teamName:inv.team_name,domain:inv.domain,college:inv.college,leadEmail:inv.lead_email,
     count:accepted.length,max:4,alreadyJoined:Boolean(mine),approved:mine?mine.approved!==false:false,
     members:accepted.map(m=>({name:m.name,email:m.email,college:m.college}))});
   }
   if(op==='joinInvite'){
    const code=valid(b.code,20).toUpperCase();
    const inv=await one("SELECT * FROM team_invites WHERE code=?",code);
    if(!inv)fail('Invite code not found.',404);
    const members=JSON.parse(inv.members_json) as Row[];
    const accepted=members.filter(m=>m.approved!==false);
    if(accepted.length>=4)fail('This team already has 4 accepted members.',409);
    const name=valid(b.name),college=valid(b.college||inv.college,120),phone=parsePhone(b.phone);
    if(!/^[6-9]\d{9}$/.test(phone)||/[\r\n]/.test(name))fail('Check your name and 10-digit mobile number.');
    if(members.some(m=>m.email===email||m.phone===phone))fail('You or your mobile number is already in this team.',409);
    const rawPdf=file||b.id;
    const pdf=(rawPdf instanceof File&&rawPdf.size)?await checkPdf(rawPdf,'your college ID'):null;
    let docKey:string|undefined;
    if(pdf){docKey='private/invite-'+code+'/'+token();await store.put(docKey,await vault.lock(docKey,pdf));}
    members.push({name,college,email,phone,...(docKey?{document:docKey}:{}),approved:false});
    const res=await stmt("UPDATE team_invites SET members_json=?,updated=? WHERE code=? AND updated=?",
     JSON.stringify(members),now,code,inv.updated).run();
    if(!res.meta.changes){if(docKey)await cleanDocs([docKey]);fail('Team changed while joining. Try again.',409)}
    return json({saved:true,code,teamName:inv.team_name,count:accepted.length,pending:true});
   }
   if(op==='approveInviteMember'||op==='declineInviteMember'){
    const code=valid(b.code,20).toUpperCase(),targetEmail=valid(b.email,254).toLowerCase();
    const inv=await one("SELECT * FROM team_invites WHERE code=? AND lead_user_id=?",code,applicant);
    if(!inv)fail('Team invite not found.',404);
    const members=JSON.parse(inv.members_json) as Row[];
    const idx=members.findIndex(m=>m.email===targetEmail&&!m.lead);
    if(idx===-1)fail('Member request not found.',404);
    if(op==='approveInviteMember'){
     if(members.filter(m=>m.approved!==false).length>=4)fail('Team already has 4 accepted members.',409);
     members[idx].approved=true;
     const appRow=await one('SELECT * FROM applications WHERE id=?',inv.team_id);
     if(appRow){
      const appData=await vault.open(appRow);
      const accepted=members.filter(m=>m.approved!==false);
      if(appRow.stage==='confirmed'&&appRow.teamId){
       const newPass=token();
       members[idx].pass=newPass;
       if(!appRow.demo){
        await stmt('INSERT INTO members(pass,name,team) VALUES(?,?,?)',newPass,members[idx].name,appRow.teamId).run();
       }
       await stmt('INSERT INTO pass_inbox(pass,registration,recipient) VALUES(?,?,?)',newPass,appRow.id,await recipient(members[idx].email)).run();
      }
      appData.people=accepted;
      appData.names=accepted.map(m=>m.name).join('\n');
      await stmt('UPDATE applications SET payload=?,updated=? WHERE id=?',await vault.seal(appRow.id,appData),now,appRow.id).run();
     }
    }else{
     const removed=members.splice(idx,1)[0];
     if(removed?.document)await cleanDocs([removed.document]);
    }
    await stmt("UPDATE team_invites SET members_json=?,updated=? WHERE code=?",JSON.stringify(members),now,code).run();
    return json({saved:true});
   }
   if(op==='discardInvite'){
    const code=valid(b.code,20).toUpperCase();
    const inv=await one("SELECT * FROM team_invites WHERE code=? AND lead_user_id=?",code,applicant);
    if(!inv)fail('Invite not found.',404);
    const linked=await one('SELECT stage FROM applications WHERE id=?',inv.team_id);
    if(linked&&linked.stage!=='payment')fail('Cannot cancel invite after payment has been submitted.',403);
    const members=JSON.parse(inv.members_json) as Row[];
    await stmt('DELETE FROM team_invites WHERE code=?',code).run();
    await cleanDocs(members.map(m=>m.document));
    return json({saved:true});
   }
   if(op==='finalizeInvite'){
    if(row)fail('You already have a registration.',409);
    const code=valid(b.code,20).toUpperCase();
    const inv=await one("SELECT * FROM team_invites WHERE code=? AND lead_user_id=? AND status='draft'",code,applicant);
    if(!inv)fail('Draft invite not found.',404);
    const members=(JSON.parse(inv.members_json) as Row[]).filter(m=>m.approved!==false);
    if(members.length<1||members.length>4)fail('At least 1 member (and at most 4) is required before proceeding to payment.');
    const payment=await bank(vault);
    const names=members.map(m=>m.name).join('\n');
    const {name,domain,slug}=teamFields({name:inv.team_name,domain:inv.domain,college:inv.college,names},true);
    const id=inv.team_id,nameKey=payment.demo?'test-'+id:await hash(slug);
    const payload=await vault.seal(id,{name,domain,college:inv.college,names,email,people:members,bank:payment,consent:now});
    const saved=await stmt(`INSERT OR IGNORE INTO applications(id,applicant,payload,created,stage,nameKey,demo,updated)
     SELECT ?,?,?,?,'payment',?,?,? WHERE (?=1 OR ((${used})<? AND NOT EXISTS(SELECT 1 FROM teams WHERE slug=?)))
     AND COALESCE((SELECT updated FROM payment_settings WHERE id='bank'),0)=?`,
     id,applicant,payload,now,nameKey,+payment.demo,now,+payment.demo,cap,slug,Number(payment.version||0)).run();
    if(!saved.meta.changes)fail('Registration changed, team name is taken, or all spots are full.',409);
    await stmt("UPDATE team_invites SET status='finalized',updated=? WHERE code=?",now,code).run();
    return json({saved:true,id});
   }
   if(op==='clearTest'){
    if(!a||!row?.demo||a.id!==b.id)fail('Choose your own demo registration.',403);
    if(row.stage!=='payment')fail('Registration cannot be deleted after payment.',403);
    await stmt('DELETE FROM applications WHERE id=? AND demo=1 AND stage=\'payment\'',a.id).run();
    await cleanDocs(filesOf(a));return json({saved:true});
   }
   if(op==='apply'){
    if(row)fail('You already have a registration. Reload to continue.',409);
    if(b.consent!=='yes')fail('Confirm consent before completing registration.');
    let list;
    try{list=JSON.parse(valid(b.people,6000))}catch{fail('Enter each participant’s details.')}
    if(!Array.isArray(list)||list.length<2||list.length>4)fail('A team needs 2 to 4 members, including the lead.');
    const teamCollege=valid(b.college||'',120,true);
    const people:Row[]=[],id=token();
    const filesToStore:Array<{key:string,file:File}>=[];
    for(const [i,p] of list.entries()){
     const name=valid(p?.name),college=valid(p?.college||teamCollege,120),addr=valid(p?.email,254).toLowerCase();
     const phone=valid(p?.phone,25).replace(/[\s()-]/g,'').replace(/^(\+91|91)(?=\d{10}$)/,'');
     if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)||!/^[6-9]\d{9}$/.test(phone)||/[\r\n]/.test(name))fail('Check the name, phone and email for member '+(i+1)+'.');
     if(!i&&addr!==email)fail('Use the sign-in email for the team lead.');
     if(people.some(q=>q.email===addr||q.phone===phone))fail('Use a different email and mobile number for each participant.');
     const pdf=b['id'+i];
     let docKey:string|undefined;
     if(pdf instanceof File&&pdf.size){
      await checkPdf(pdf,'member '+(i+1));
      docKey='private/'+id+'/'+token();
      filesToStore.push({key:docKey,file:pdf});
     }
     people.push({name,college,email:addr,phone,...(docKey?{document:docKey}:{})});
    }
    const names=people.map(p=>p.name).join('\n'),college=teamCollege||people[0].college;
    const {name,domain,slug}=teamFields({...b,names,college});
    const nameKey=await hash(slug);
    const code=token(),access=await hash(code),teamId=token();
    const passes=people.map(()=>token());
    people.forEach((p,i)=>{p.pass=passes[i]});
    const payload=await vault.seal(id,{name,domain,college,names,email,people,code,verifiedAt:now,consent:now});
    const stored:string[]=[];
    try{
     for(const item of filesToStore){
      await store.put(item.key,await vault.lock(item.key,item.file));stored.push(item.key);
     }
     const batch=[
      stmt(`INSERT OR IGNORE INTO teams(id,name,slug,college,domain,access,created)
       SELECT ?,?,?,?,?,?,? WHERE (${used})<? AND NOT EXISTS(SELECT 1 FROM teams WHERE slug=?) AND NOT EXISTS(SELECT 1 FROM applications WHERE nameKey=?)`,
       teamId,name,slug,college,domain,access,now,cap,slug,nameKey),
      stmt(`INSERT OR IGNORE INTO applications(id,applicant,payload,created,stage,nameKey,demo,teamId,updated)
       SELECT ?,?,?,?,'confirmed',?,0,?,? WHERE EXISTS(SELECT 1 FROM teams WHERE id=?)`,
       id,applicant,payload,now,nameKey,teamId,now,teamId),
      ...people.map(p=>stmt('INSERT INTO members(pass,name,team) SELECT ?,?,id FROM teams WHERE id=?',p.pass,p.name,teamId)),
     ];
     for(const p of people){
      batch.push(stmt('INSERT INTO pass_inbox(pass,registration,recipient) SELECT ?,id,? FROM applications WHERE id=? AND teamId=?',p.pass,await recipient(p.email),id,teamId));
     }
     const [teamRes,appRes]=await db.batch(batch);
     if(!teamRes.meta.changes||!appRes.meta.changes)fail('Registration has changed, your team name is taken or all spots are full. Refresh and try again.',409);
    }catch(error){if(error instanceof Response||!await one('SELECT id FROM applications WHERE id=?',id))await cleanDocs(stored);throw error}
    return json({saved:true,id,stage:'confirmed',code});
   }
   if(!a||row?.stage!=='payment'||a.id!==b.id)fail('Refresh to check your payment status. Do not pay again.',409);
   const utr=valid(b.utr,35).toUpperCase();
   if(!/^[A-Z0-9]{8,35}$/.test(utr)||!/\d/.test(utr))fail('Enter the 8–35 character bank reference without spaces.');
   if(!file)fail('Attach your transfer screenshot.');
   const type=await validateUpload(file,false);
   if(!['image/jpeg','image/png'].includes(type))fail('Select a JPG or PNG screenshot.');
   const key='private/'+a.id+'/'+token(),utrKey=await hash((row.demo?a.id:'live')+':'+utr);
   a.receipt={key,type,utr,submitted:now};delete a.correction;
   const payload=await vault.seal(a.id,a);
   await store.put(key,await vault.lock(key,file));
   try{
    const result=await stmt("UPDATE OR IGNORE applications SET stage='submitted',payload=?,utrKey=?,updated=? WHERE id=? AND stage='payment' AND updated=?",payload,utrKey,now,a.id,row.updated).run();
    if(!result.meta.changes)fail('This reference is already recorded or the request changed. Contact the organisers before retrying.',409);
   }catch(error){if((await one('SELECT payload FROM applications WHERE id=?',a.id))?.payload!==payload)await cleanDocs([key]);throw error}
   return json({saved:true});
  }
  if(op==='spots'||op==='home'){
   const info=await one('SELECT '+used+' AS n');
   const stats={cap,left:Math.max(0,cap-Number(info?.n)),serverTime:now};
   if(op==='spots')return json(stats);
   const schedule=await dates();
   return json({...stats,schedule,notices:await notices(),crew:schedule.crewLive?await crew():[]});
  }
  if(op==='pass'){
   // Public QR landing reveals only the team description printed on a badge.
   const view=await one('SELECT t.name AS team,t.domain,t.college FROM members m JOIN teams t ON t.id=m.team WHERE m.pass=?',valid(b.pass,32));
   if(!view)fail('Pass not found. Use a current GENESIS ID.',404);
   return json(view);
  }
  // Possession of the team code is sufficient for team reads. Only look up
  // the staff ACL for privileged operations or when addressing a team by ID.
  const codeOnly=false;
  const access=await accessFor(db,user,owner);
  const {isOwner,admin,scanner}=access;
  const clerk=async()=>hash('clerk:'+user!.userId);
  if(op==='session')return json({...access,cap,operator:scanner?await clerk():undefined});
  if(op==='offlineList'){
   if(!scanner)fail('Access denied.',403);
   const rows=await all('SELECT m.pass,t.name AS team,t.domain,m.name FROM members m JOIN teams t ON t.id=m.team');
   const logs=await all('SELECT pass,kind,time FROM stamps');
   return json({rows:rows.map(r=>({...r,logs:logs.filter(l=>l.pass===r.pass)}))});
  }
  if(op==='scan'||op==='stamp'){
   if(!scanner)fail('Access denied.',403);
   const pass=valid(b.pass,32);
   const p=await one('SELECT t.name AS team,t.college,t.domain,m.name FROM members m JOIN teams t ON t.id=m.team WHERE m.pass=?',pass);
   if(!p)fail('Pass not found. Scan a current GENESIS ID.',404);
   let duplicate=false;
   if(op==='stamp'){
    if(b.operator&&b.operator!==await clerk())fail('Resume with the original scanner account.',403);
    const at=b.operator&&Number.isSafeInteger(b.at)&&b.at>now-2*86400000&&b.at<=now?b.at:now;
    if(!types.includes(b.kind))fail('Choose a check-in or meal.');
    const result=await stmt('INSERT OR IGNORE INTO stamps(pass,kind,time,clerk) VALUES(?,?,?,?)',pass,b.kind,at,user!.userId).run();
    duplicate=!result.meta.changes;
   }
   return json({...p,duplicate,logs:await all('SELECT kind,time FROM stamps WHERE pass=? ORDER BY time',pass)});
  }
  async function members(id:string){
   const rows=await all('SELECT m.pass,m.name,s.kind,s.time FROM members m LEFT JOIN stamps s ON m.pass=s.pass WHERE m.team=? ORDER BY m.rowid,s.time',id);
   const result=new Map<string,Row>();
   for(const {pass,name,kind,time} of rows){
    if(!result.has(pass))result.set(pass,{pass,name,logs:[]});
    if(kind)result.get(pass)!.logs.push({pass,kind,time});
   }
   return [...result.values()];

  }
  async function inviteForTeam(teamId:string,viewerEmail:string){
   const inv=await one('SELECT * FROM team_invites WHERE team_id=?',teamId);
   if(!inv){
    const appRow=await one('SELECT * FROM applications WHERE teamId=?',teamId);
    if(!appRow)return null;
    const inv2=await one('SELECT * FROM team_invites WHERE team_id=?',appRow.id);
    if(!inv2)return null;
    return formatInvite(inv2,viewerEmail);
   }
   return formatInvite(inv,viewerEmail);
  }
  function formatInvite(inv:Row,viewerEmail:string){
   const list=JSON.parse(inv.members_json) as Row[];
   const origin=(env.GENESIS_ORIGIN||'http://127.0.0.1:4173').replace(/\/$/,'');
   return {
    code:inv.code,
    inviteUrl:origin+'/register?invite='+encodeURIComponent(inv.code),
    isLead:Boolean(viewerEmail&&inv.lead_email===viewerEmail),
    members:list.filter(m=>m.approved!==false).map(m=>({name:m.name,email:m.email,college:m.college})),
    pending:viewerEmail&&inv.lead_email===viewerEmail?list.filter(m=>m.approved===false).map(m=>({name:m.name,email:m.email,phone:m.phone})):[],
   };
  }
  async function resolveTeamBySession(){
   if(!user?.userId||!email)return null;
   const inbox=await one('SELECT a.id,a.payload,a.created,a.demo,a.teamId FROM pass_inbox i JOIN applications a ON a.id=i.registration WHERE i.recipient=? ORDER BY a.created DESC',await recipient(email));
   if(!inbox?.teamId)return null;
   return inbox;
  }
  if(op==='myTeam'){
   if(!user?.userId||!email)fail('Sign in with Google to open your team dashboard.',401);
   const inbox=await resolveTeamBySession();
   if(!inbox||!inbox.teamId){
    const appRow=await one('SELECT * FROM applications WHERE applicant=?',await hash(user.userId));
    if(appRow){
     const appData=await (await applicationVault(env.GENESIS_APPLICATION_KEY)).open(appRow);
     return json({pendingApproval:true,stage:appRow.stage,name:appData.name,domain:appData.domain,count:appData.people?.length||0,correction:appData.correction});
    }
    fail('No registration found for '+email+'.',404);
   }
   if(inbox.demo){
    const a=await (await applicationVault(env.GENESIS_APPLICATION_KEY)).open(inbox);
    return json({id:a.id,demo:true,name:a.name+' (Demo)',domain:a.domain,college:a.college,uploads:0,
     members:a.people.map((p:Row)=>({pass:p.pass,name:p.name,logs:[]})),schedule:await dates(),notices:await notices(),serverTime:now});
   }
   const t=await one('SELECT id,name,domain,college,brief,released,uploads,stage,deadline,filename,uploaded,github_url FROM teams WHERE id=?',inbox.teamId);
   if(!t)fail('Team not found.',404);
   const [roster,schedule,updates,invite]=await Promise.all([members(t.id),dates(),notices(),inviteForTeam(t.id,email)]);
   return json({...t,members:roster,schedule,notices:updates,invite,serverTime:now});
  }
  if(['team','submit','download','submitGithub'].includes(op)){
   const byId=admin&&b.id;
   if(!byId&&(!user?.userId||!email))fail('Sign in with Google to access the team dashboard.',401);
   let t:Row|null=null;
   if(byId){
    t=await one('SELECT id,name,domain,college,brief,released,uploads,stage,deadline,filename,uploaded,github_url,file FROM teams WHERE id=?',byId);
   }else{
    const inbox=await resolveTeamBySession();
    if(inbox?.teamId&&!inbox.demo){
     t=await one('SELECT id,name,domain,college,brief,released,uploads,stage,deadline,filename,uploaded,github_url,file FROM teams WHERE id=?',inbox.teamId);
    }else if(inbox?.demo&&op==='team'){
     const a=await (await applicationVault(env.GENESIS_APPLICATION_KEY)).open(inbox);
     return json({id:a.id,demo:true,name:a.name+' (Demo)',domain:a.domain,college:a.college,uploads:0,
      members:a.people.map((p:Row)=>({pass:p.pass,name:p.name,logs:[]})),schedule:await dates(),notices:await notices(),serverTime:now});
    }
   }
   if(!t)fail('No verified team found for your account.',403);
   if(op==='team'){
    delete t.file;
    const [roster,schedule,updates,invite]=await Promise.all([members(t.id),dates(),notices(),inviteForTeam(t.id,email)]);
    return json({...t,members:roster,schedule,notices:updates,invite,serverTime:now});
   }
   if(op==='submitGithub'){
    const rawUrl=valid(b.url,300);
    let parsed:URL;
    try{parsed=new URL(rawUrl)}catch{fail('Enter a valid GitHub repository URL (https://github.com/...).')}
    if(parsed.protocol!=='https:'||!/^(www\.)?github\.com$/i.test(parsed.hostname)||parsed.pathname.split('/').filter(Boolean).length<2){
     fail('Enter a valid GitHub repository URL (e.g. https://github.com/owner/repo).');
    }
    await stmt('UPDATE teams SET github_url=? WHERE id=?',parsed.toString(),t.id).run();
    return json({saved:true,github_url:parsed.toString()});
   }
   if(op==='download'){
    if(!t.file)fail('There is no presentation for this team yet.',404);
    const files=store as Bucket & {downloadUrl?:(key:string)=>Promise<string>};
    if(files.downloadUrl)return json({downloadUrl:await files.downloadUrl(t.file)});
    const obj=await store.get(t.file);
    if(!obj)fail('Presentation unavailable. Contact the event organisers.',404);
    return new Response(obj.body,{headers:{...noCache,'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(t.filename)}});
   }
   if(!t.uploads)fail('Uploads are closed for this team.',403);
   if(!file)fail('Choose a presentation.');
   const contentType=await validateUpload(file,true);
   const key='slides/'+t.id+'/'+token();
   await store.put(key,await file.arrayBuffer(),{httpMetadata:{contentType}});
   const result=await stmt('UPDATE teams SET file=?,filename=?,uploaded=? WHERE id=? AND uploads=1 AND file IS ?',key,valid(file.name,255),now,t.id,t.file).run();
   if(!result.meta.changes){await store.delete(key);fail('The upload window or file has changed. Refresh and try again.',409)}
   if(t.file)await store.delete(t.file).catch(()=>{});
   return json({saved:true});
  }
  if(!admin)fail('Use the organiser account to manage this event.',403);
  const activity=async()=>JSON.stringify(await one(`SELECT
   (SELECT COUNT(*) FROM applications) AS requests,(SELECT MAX(updated) FROM applications) AS reviewed,
   (SELECT COUNT(*) FROM teams) AS teams,(SELECT MAX(created) FROM teams) AS lastTeam,
   (SELECT MAX(uploaded) FROM teams) AS presentation,(SELECT COUNT(*) FROM stamps) AS scanned`));
  if(op==='activity')return json({revision:await activity()});
  if(op==='overview'){
    const revision=await activity();
    const teams=await all('SELECT id,name,domain,college,created,released,uploads,filename,uploaded,stage,deadline,(SELECT COUNT(*) FROM members WHERE team=t.id) AS size FROM teams t ORDER BY created DESC');
    const logs=await all('SELECT kind,count(*) n FROM stamps GROUP BY kind');
    const applications=await all("SELECT id,created,stage,demo FROM applications WHERE stage!='confirmed' ORDER BY created");
    return json({revision,teams,logs,cap,applications,serverTime:now,schedule:await dates(),notices:await notices(true),crew:await crew(true),staff:isOwner?await all('SELECT email,permission FROM staff ORDER BY email'):[]});
  }
  if(op==='schedule'){
   const start=day(b.startDate),end=day(b.endDate);
   const time=b.startTime?valid(b.startTime,5):null;
   if(end<start)fail('The last date must be on or after the first date.');
   if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))fail('Enter a valid time or leave it blank.');
   await stmt('INSERT INTO programme(id,startDate,endDate,startTime,crewLive) VALUES(1,?,?,?,1) ON CONFLICT(id) DO UPDATE SET startDate=excluded.startDate,endDate=excluded.endDate,startTime=excluded.startTime',start,end,time).run();
   return json({saved:true});
  }
  if(op==='roster'){
   if(b.live===true&&!(await crew()).length)fail('Include at least one organiser before publishing.');
   await stmt('INSERT INTO programme(id,startDate,endDate,crewLive) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET crewLive=excluded.crewLive',defaultDates.startDate,defaultDates.endDate,b.live===true?1:0).run();
   return json({saved:true});
  }
  if(op==='notice'){
   const message=valid(b.message,180).replace(/\s+/g,' ');
   const id=b.id?valid(b.id,32):token();
   if(b.id&&!firstNotices.some(n=>n.id===id)&&!await one('SELECT id FROM bulletins WHERE id=?',id))fail('This update no longer exists. Refresh and try again.',409);
   await stmt('INSERT INTO bulletins(id,message,active,updated) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET message=excluded.message,active=excluded.active,updated=excluded.updated',id,message,b.live===true?1:0,now).run();
   return json({saved:true,id});
  }
  if(op==='bank'||op==='setBank'){
   if(!isOwner)fail('Only the event owner can change payment details.',403);
   const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
   if(op==='bank')return json(await bank(vault));
   let config=demoBank;
   if(b.mode==='live'){
    const account=valid(b.account,20),ifsc=valid(b.ifsc,11).toUpperCase();
    if(b.confirm!=='LIVE'||!/^\d{6,20}$/.test(account)||account!==b.repeat||!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)||ifsc.startsWith('DEMO'))fail('Check both account numbers, the IFSC and confirmation.');
    config={version:0,demo:false,account,ifsc,bank:valid(b.bank),holder:valid(b.holder)};
   }else if(b.mode!=='demo')fail('Choose a payment mode.');
   await stmt("INSERT INTO payment_settings(id,payload,updated) VALUES('bank',?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated",await vault.seal('bank',config),now).run();
   return json({saved:true});
  }
  if(op==='review'){
   const vault=await applicationVault(env.GENESIS_APPLICATION_KEY);
   const list=await all("SELECT * FROM applications WHERE stage "+(b.confirmed===true?"=":"!=")+" 'confirmed' ORDER BY demo,created");
   return json({requests:await Promise.all(list.map(async row=>{
    const {id,name,names,email,college,domain,created}=await vault.open(row);
    return {id,name,names,email,college,domain,created,demo:!!row.demo,stage:row.stage};
   }))});
  }
  if(['inspect','document','decline','correct','notify'].includes(op)){
   const id=valid(b.id,32),row=await one('SELECT * FROM applications WHERE id=?',id);
   if(!row)fail('Request no longer available.',404);
   const vault=await applicationVault(env.GENESIS_APPLICATION_KEY),a=await vault.open(row);
   if(op==='document'){
    const proof=b.index==='proof';
    const key=proof?a.receipt?.key:Number.isInteger(b.index)?a.people?.[b.index]?.document:null;
    if(!key)fail('Document not found.',404);
    const obj=await store.get(key);
    if(!obj)fail('Document not found.',404);
    const ext=proof?(a.receipt.type==='image/png'?'png':'jpg'):'pdf';
    return new Response(await vault.unlock(key,await obj.arrayBuffer()),{headers:{...noCache,'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="genesis-'+(proof?'transfer':'id-'+(b.index+1))+'.'+ext+'"',"Content-Security-Policy":"default-src 'none'; sandbox"}});
   }
   if(op==='inspect'){
    const deliveries=await all('SELECT * FROM pass_inbox WHERE registration=?',id);
    return json({stage:row.stage,version:row.updated,demo:!!row.demo,teamId:row.demo?undefined:row.teamId,
     people:a.people?.map((p:Row)=>({name:p.name,email:p.email,college:p.college,phone:p.phone,pass:p.pass,
      delivery:deliveries.find(r=>r.pass===p.pass)?.delivery})),utr:a.receipt?.utr,type:a.receipt?.type,
     account:a.bank?.account.slice(-4),correction:a.correction,mail:!!(env.RESEND_API_KEY&&env.GENESIS_FROM&&env.GENESIS_ORIGIN)});
   }
   if(b.version!==row.updated)fail('The request changed. Refresh and review it again.',409);
   if(op==='notify'){
    if(row.stage!=='confirmed'||row.demo)fail('Choose a confirmed live registration.');
    return json({accepted:await postMail(a)});
   }
   if(op==='decline'){
    if(row.stage==='confirmed'||b.checked!==true)fail('Check the payment and confirm before declining.');
    const result=await stmt('DELETE FROM applications WHERE id=? AND updated IS ? AND stage=?',id,row.updated,row.stage).run();
    if(!result.meta.changes)fail('Already reviewed. Refresh this page.',409);
    await cleanDocs(filesOf(a));return json({saved:true});
   }
   if(row.stage!=='submitted')fail('No proof to return.',409);
   const old=a.receipt.key;
   delete a.receipt;a.correction=valid(b.note,240);
   const result=await stmt("UPDATE applications SET payload=?,stage='payment',utrKey=NULL,updated=? WHERE id=? AND stage='submitted' AND updated=?",await vault.seal(id,a),now,id,row.updated).run();
   if(!result.meta.changes)fail('Already reviewed. Refresh this page.',409);
   await cleanDocs([old]);return json({saved:true});
  }
  if(op==='create'||op==='approve'){
   const ticket=op==='approve'?valid(b.id,32):'';
   const row=ticket?await one('SELECT * FROM applications WHERE id=?',ticket):null;
   if(ticket&&(!row||row.stage!=='submitted'||row.updated!==b.version))fail('Review the latest payment proof before approving.',409);
   if(ticket&&b.checked!==true)fail('Verify the college IDs and match the transfer with your bank first.');
   const vault=ticket?await applicationVault(env.GENESIS_APPLICATION_KEY):null;
   const input=row?await vault!.open(row):b;
   const {name,domain,college,names,slug}=teamFields(input,!!row);
   const code=token(),access=await hash(code),id=row?.demo?'test-'+access:token();
   const passes=names.map(()=>token());
   const batch=[];
   if(!row?.demo){
    batch.push(stmt(`INSERT OR IGNORE INTO teams(id,name,slug,college,domain,access,created)
     SELECT ?,?,?,?,?,?,? WHERE ((${used})<? AND NOT EXISTS(SELECT 1 FROM applications WHERE nameKey=?) AND ?='')
     OR EXISTS(SELECT 1 FROM applications WHERE id=? AND stage='submitted' AND demo=0 AND updated=?)`,
      id,name,slug,college,domain,access,now,cap,await hash(slug),ticket,ticket,row?.updated??null),
     ...names.map((n,i)=>stmt('INSERT INTO members(pass,name,team) SELECT ?,?,id FROM teams WHERE id=?',passes[i],n,id)));
   }
   if(row){
    input.code=code;input.verifiedBy=user!.userId;input.verifiedAt=now;
    input.people.forEach((p:Row,i:number)=>{p.pass=passes[i]});
    batch.push(stmt(`UPDATE applications SET payload=?,stage='confirmed',teamId=?,updated=? WHERE id=? AND updated=? AND stage='submitted' AND (demo=1 OR EXISTS(SELECT 1 FROM teams WHERE id=?))`,
     await vault!.seal(ticket,input),id,now,ticket,row.updated,id));
    for(const p of input.people)batch.push(stmt('INSERT INTO pass_inbox(pass,registration,recipient) SELECT ?,id,? FROM applications WHERE id=? AND teamId=?',p.pass,await recipient(p.email),ticket,id));
   }
   const [created]=await db.batch(batch);
   if(!created.meta.changes)fail('Request changed, name taken or all places filled. Refresh and try again.',409);
   const accepted=row?await postMail(input).catch(()=>0):undefined;
   return json({id:row?.demo?ticket:id,name,code,demo:!!row?.demo,accepted,recipients:names.length});
  }
  if(op==='staff'){
   if(!isOwner)fail('Only the owner can manage staff permissions.',403);
   const addr=valid(b.email,254).toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)||addr===email)fail('Enter another staff member’s sign-in email.');
   if(b.remove)await stmt('DELETE FROM staff WHERE email=?',addr).run();
   else await stmt('INSERT INTO staff(email,permission) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET permission=excluded.permission',addr,b.permission==='organiser'?'organiser':'scanner').run();
   return json({saved:true});
  }
  if(op==='person'){
   const id=b.id?valid(b.id,50):token(),name=valid(b.name),role=valid(b.role);
   const category=valid(b.category||'Core team',35);
   if(!['Core team','Technical','Operations','Media & creative','Faculty','No group'].includes(category))fail('Select a crew group.');
   const old=await one('SELECT photo FROM people WHERE id=?',id);
   let photo=old?.photo||null;
   if(file){
    const contentType=await validateUpload(file,false);
    photo=token();
    await store.put('people/'+photo,await file.arrayBuffer(),{httpMetadata:{contentType}});
   }
   await stmt('INSERT INTO people(id,name,role,category,photo,active,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,category=excluded.category,photo=excluded.photo,active=excluded.active',id,name,role,category,photo,b.active==='1'?1:0,now).run();
   if(file&&old?.photo)await store.delete('people/'+old.photo).catch(()=>{});
   return json({saved:true});
  }
  if(op==='allids'){
   const teams=await all('SELECT id,name,domain FROM teams ORDER BY name');
   const people=await all('SELECT team,name,pass FROM members ORDER BY rowid');
   return json({teams:teams.map(t=>({...t,members:people.filter(p=>p.team===t.id)}))});
  }
  if(op==='logbook')return json({rows:await all('SELECT t.name team,t.domain,m.name,m.pass,s.kind,s.time FROM teams t JOIN members m ON m.team=t.id LEFT JOIN stamps s ON s.pass=m.pass ORDER BY t.name,m.rowid')});
  if(op==='reset'||op==='cancel'){
   const id=valid(b.id,40);
   const t=await one('SELECT name,file FROM teams WHERE id=?',id);
   if(!t)fail('Team not found.',404);
   const row=await one('SELECT * FROM applications WHERE teamId=?',id);
   const vault=row?await applicationVault(env.GENESIS_APPLICATION_KEY):null;
   const a=row?await vault!.open(row):null;
   if(op==='reset'){
    const code=token(),batch=[stmt('UPDATE teams SET access=? WHERE id=?',await hash(code),id)];
    if(a)batch.push(stmt("UPDATE applications SET payload=?,updated=? WHERE teamId=?",await vault!.seal(a.id,{...a,code}),now,id));
    await db.batch(batch);return json({code,name:t.name});
   }
   if(t.name!==b.name)fail('Enter the team name exactly.');
   await db.batch([stmt('DELETE FROM teams WHERE id=?',id),stmt('DELETE FROM applications WHERE teamId=?',id)]);
   if(a)await cleanDocs(filesOf(a));
   if(t.file)await store.delete(t.file).catch(()=>{});
   return json({saved:true});
  }
  if(['release','window','timer'].includes(op)){
   const allTeams=b.target==='all',domain=fields.includes(b.target),args=allTeams?[]:[valid(b.target)];
   const where=allTeams?'1':domain?'domain=?':'id=?';
   let edit;
   if(op==='release')edit=stmt('UPDATE teams SET brief=?,released=? WHERE '+where,valid(b.brief,8000),now,...args);
   else if(op==='window')edit=stmt('UPDATE teams SET uploads=? WHERE '+where,b.open===true?1:0,...args);
   else {
    const deadline=Number(b.deadline);
    if(deadline&&(!Number.isSafeInteger(deadline)||deadline<=now))fail('Choose a future deadline.');
    edit=stmt('UPDATE teams SET stage=?,deadline=? WHERE '+where,deadline?valid(b.stage):null,deadline||null,...args);
   }
   const count=(await edit.run()).meta.changes;
   if(!count)fail('There are no confirmed teams in that selection.');
   return json({count});
  }
  fail('Unknown action.',404);
 }catch(error){
  if(error instanceof Response||(error&&typeof error==='object'&&'status' in error&&'headers' in error&&'text' in error))return error as Response;
  console.error('Event request failed',error instanceof Error?error.name:typeof error,error);
  return json({error:'We could not complete this request. Check your connection and try again.'},503);
 }
}
