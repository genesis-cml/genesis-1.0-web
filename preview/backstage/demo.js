'use strict';
// Browser-only event simulator. The event row and any changed files commit
// together, so a concurrent tab cannot overwrite an approval or a stamp.
const sampleDesk=(()=>{
 const fields=['Software Development','AI & ML','Cybersecurity'];
 const stations={attendance:'Day 1 attendance',lunch:'Lunch',snacks:'Snacks',dinner:'Dinner',breakfast:'Breakfast'};
 const cap=80;
 const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 const issue=()=> 'GEN-'+uid().slice(0,8).toUpperCase();
 const required=(rows,id)=>{
  const row=rows.find(r=>r.id===id);
  if(!row)throw Error('This record has changed. Refresh to see the latest data.');
  return row;
 };
 function clean(value,label){
  const text=String(value??'').trim();
  if(!text)throw Error('Enter '+label+'.');
  return text;
 }
 function createTeam(name,domain,college,participants){
  if(!fields.includes(domain)||participants.length<2||participants.length>4)throw Error('Select a domain and enter 2–4 participants.');
  const members=participants.map(name=>({name:clean(name,'a participant name'),pass:uid(),logs:[]}));
  return {id:uid(),code:issue(),name,domain,college,created:Date.now(),members,size:members.length,demo:true,
   brief:'',released:0,stage:'',deadline:0,uploads:false,filename:'',uploaded:0};
 }
 const faculty=[
  {id:'faculty-hod',name:'Dr. Chandramma R',role:'Head of Department'},
  {id:'faculty-convener',name:'Jagadeesh B N',role:'Faculty Convener'},
  {id:'faculty-co-convener',name:'Jayashri Badiger',role:'Faculty Co-Convener'}
 ];
 const previewCrew=[
  ...faculty.map(person=>({...person,category:'Faculty'})),
  {id:'president',name:'Ajay Gowda H',role:'Convener',category:'No group'},
  {id:'tech-head',name:'Varshith C',role:'Technical Head',category:'Technical'},
  {id:'tech-development',name:'Nitin J',role:'Technical Co-Head',category:'Technical'},
  {id:'tech-operations',name:'Vinnavan Newton',role:'Technical Co-Head',category:'Technical'},
  {id:'marketing-food',name:'Shashank B',role:'Marketing & Food Head',category:'Operations'},
  {id:'hospitality',name:'Prajna L Tantry',role:'Hospitality Head',category:'Operations'},
  {id:'discipline',name:'Vishwas J',role:'Discipline Head',category:'Operations'},
  {id:'media-head',name:'Vinay G',role:'Media Head',category:'Media & creative'},
  {id:'photo-video',name:'Pavan K',role:'Media Co-Head',speciality:'Photography & Videography',category:'Media & creative'},
  {id:'social-content',name:'Hemanth Kumar',role:'Media Co-Head',speciality:'Social Media & Content',category:'Media & creative'},
  {id:'creative',name:'Anish P',role:'Creative Head',category:'Media & creative'},
  {id:'culturals',name:'Sinchana B Talwar',role:'Culturals Head',category:'Media & creative'},
  {id:'registration',name:'Vikas G',role:'Registration Head',category:'Operations'},
  {id:'logistics',name:'Harsha B P',role:'Logistics Head',category:'Operations'},
  {id:'sponsorship',name:'Jayanth D',role:'Sponsorship Head',category:'Operations'}
 ];

 // Apply the roster revision to existing browser previews as well as new ones.
 // Only match the old defaults. Staff edits and unrelated stored files survive.
 const previousNames={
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
 function updateNames(state){
  if(state.crewRevision===3)return;
  for(const person of state.crew){
   const id=person.id;
   if(id==='sponsorship'&&['Jayanth','Jayanth D'].includes(person.name)){
    person.name='Jayanth D';
    if(person.category==='Core team')person.category='Operations';
   }
   if(person.name!==previousNames[id]&&!(id==='tech-development'&&person.name==='Vikas G'))continue;
   const current=previewCrew.find(p=>p.id===id);
   if(!current)continue;
   if(id==='tech-development'&&person.photo){
    state.formerTechnicalPortrait={photo:person.photo,photoId:person.photoId};
    delete person.photo;delete person.photoId;
   }
   person.name=current.name;
  }
  state.crewRevision=3;
 }
 function initial(){
  const now=Date.now();
  const teams=[
   createTeam('Meridian',fields[0],'Hillview College',['Asha Rao','Kiran Das','Priya Sen','Sahil Roy']),
   createTeam('Parallax',fields[1],'Example Institute',['Maya Dev','Ishan Shah','Leena Rao']),
   createTeam('Cipher',fields[2],'Riverside University',['Riya Das','Sam Roy'])
  ];
  for(const t of teams)t.code='GEN-'+t.name.toUpperCase();
  teams[0].members[1].logs.push({kind:'attendance',time:now-300000});
  Object.assign(teams[0],{brief:'Design a campus lost-and-found service. Help students report a missing item, find likely matches and arrange a safe handover.',
   released:now-600000,uploads:true,stage:'Round 1',deadline:now+86400000});
  const people=['Sara Roy','Dev Raj','Isha Shah'].map(name=>({name,email:name.split(' ')[0].toLowerCase()+'@vector.test',college:'Example Institute'}));
  return {revision:0,crewRevision:3,teams,crew:previewCrew.map(p=>({...p,active:true})),
   schedule:{startDate:'2027-03-13',endDate:'2027-03-14',startTime:null,crewLive:true},
   notices:[{id:'news-1',message:'Team registration · 80 teams in total',active:true,updated:now},
    {id:'news-2',message:'Problem statements will be revealed on campus',active:true,updated:now},
    {id:'news-3',message:'Three domains · 24 hours · ₹60,000 in prizes',active:true,updated:now}],
   staff:[{id:'sample-scanner',email:'scanner@genesis.test',permission:'scanner'}],
   applications:[{id:uid(),name:'Vector',domain:fields[2],college:people[0].college,people,created:now-1800000,
    stage:'submitted',version:1,utr:'GEN12345678',demo:true,seed:true}]};
 }

 const name='genesis-preview-v1';
 let dbPromise;
 function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const open=indexedDB.open(name,1);
   open.onupgradeneeded=()=>{
    open.result.createObjectStore('event').put(initial(),'current');
    open.result.createObjectStore('files');
   };
   open.onerror=()=>reject(Error('Enable site storage to continue.'));
   open.onsuccess=()=>resolve(open.result);
  });
  return dbPromise;
 }
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(name):null;
 const signal=op=>dispatchEvent(new CustomEvent('demochange',{detail:op}));
 if(channel)channel.onmessage=e=>signal(e.data);
 else addEventListener('storage',e=>{if(e.key===name&&e.newValue)signal(e.newValue.split('.')[0])});
 function notify(op){
  if(channel)channel.postMessage(op);
  else try{localStorage.setItem(name,op+'.'+uid())}catch{}
 }
 // Keep object URLs stable across refreshes and retire replaced portraits.
 const photos=new Map();
 function portraits(crew){
  const used=new Set(crew.map(p=>p.photoId));
  for(const [id,url] of photos)if(!used.has(id)){URL.revokeObjectURL(url);photos.delete(id)}
  return crew.map(({photo,photoId,...person})=>{
   if(photo&&!photos.has(photoId))photos.set(photoId,URL.createObjectURL(photo));
   return {...person,photo:photos.get(photoId)||''};
  });
 }
 const readOnly=new Set(['session','home','programme','team','overview','activity','scan','pass','logbook',
  'allids','review','inspect','registration','document','download']);
 async function request(op,params={}){
  const db=await database(),write=!readOnly.has(op);
  const p=params instanceof FormData?Object.fromEntries(params):params;
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['event','files'],write?'readwrite':'readonly');
   const events=tx.objectStore('event'),files=tx.objectStore('files');
   let result,problem;
   tx.onabort=()=>reject(problem||Error(tx.error?.name==='QuotaExceededError'?'Browser storage is full. Remove some files.':'Unable to access browser storage.'));
   tx.oncomplete=()=>{
    if(write)notify(op);
    if(result instanceof IDBRequest){
     if(!result.result)return reject(Error('This file is no longer available.'));
     resolve(result.result);
    }else resolve(result);
   };
   const read=events.get('current');
   read.onsuccess=()=>{
    try{
     const state=op==='resetPreview'?initial():read.result;
     updateNames(state);
     result=handle(state,files,op,p);
     if(write){state.revision++;events.put(state,'current')}
    }catch(e){problem=e;tx.abort()}
   };
  });
 }

 function handle(state,files,op,p){
  const {teams,applications,crew,schedule,notices,staff,revision}=state;
  // Update only the old built-in announcements, preserving organiser edits.
  for(const n of notices){
   if(n.id==='news-1'&&n.message.startsWith('GENESIS 1.0 · Interactive'))n.message='Team registration · 80 teams in total';
   if(n.id==='news-2'&&n.message==='Bring your individual QR pass to the check-in desk.')n.message='Problem statements will be revealed on campus';
  }
  const pending=applications.filter(a=>a.stage!=='confirmed');
  const left=Math.max(0,cap-teams.length-pending.length);
  const published=notices.filter(n=>n.active);
  const now=Date.now();
  const people=()=>teams.flatMap(t=>t.members.map(m=>({team:t.name,domain:t.domain,college:t.college,...m})));
  const byCode=code=>{
   const team=teams.find(t=>t.code===String(code).trim().toUpperCase());
   if(!team)throw Error('Team code not recognised. Use a code from this browser.');
   return team;
  };
  const teamInfo=t=>({name:t.name,id:t.id,code:t.code,demo:true});
  const unique=value=>{
   const name=clean(value,'a team name');
   if([...teams,...pending].some(t=>t.name.toLowerCase()===name.toLowerCase()))throw Error('This team name is taken. Choose a different name.');
   if(!left)throw Error('All team spots are taken.');
   return name;
  };
  function application(){
   const a=required(applications,p.id);
   if(p.version!==undefined&&a.version!==Number(p.version))throw Error('This request changed. Reopen it to review the latest details.');
   return a;
  }
  function remove(a){
   if(!a)return;
   applications.splice(applications.indexOf(a),1);
   a.people.forEach((_,i)=>files.delete(a.id+'/'+i));
   files.delete(a.id+'/proof');
  }
  function removeTeam(t){
   remove(applications.find(a=>a.teamId===t.id));
   teams.splice(teams.indexOf(t),1);
   files.delete(t.id+'/deck');
  }
  switch(op){
   case 'resetPreview':files.clear();return {};
   case 'session':{
    const id=new URLSearchParams(location.search).get('as');
    const user=id&&staff.find(s=>s.id===id);
    if(id&&!user)return {scanner:false};
    return {admin:!id||user.permission==='organiser',scanner:true,isOwner:!id,email:user?.email||'organiser@genesis.test'};
   }
   case 'staff':{
    const email=clean(p.email,'an email').toLowerCase();
    if(email==='organiser@genesis.test')throw Error('This address belongs to the event owner.');
    const existing=staff.find(s=>s.email===email);
    if(p.remove){if(existing)staff.splice(staff.indexOf(existing),1)}
    else if(existing)existing.permission=p.permission;
    else staff.push({id:uid(),email,permission:p.permission});
    return {};
   }
   case 'activity':return {revision};
   case 'home':return {cap,left,schedule,notices:published,crew:portraits(schedule.crewLive?crew.filter(c=>c.active):[]),serverTime:now};
   case 'programme':return {schedule,notices:published,serverTime:now};
   case 'overview':return {
    revision,cap,left,schedule,staff,notices,crew:portraits(crew),serverTime:now,
    teams:teams.map(({members,brief,...summary})=>summary),
    applications:pending.map(({id,created,stage})=>({id,created,stage})),
    logs:Object.keys(stations).map(kind=>({kind,n:people().filter(m=>m.logs.some(l=>l.kind===kind)).length}))
   };
   case 'team':{
    const t=p.id?required(teams,p.id):p.code?byCode(p.code):teams.find(t=>t.domain===p.domain)||teams[0];
    if(!t)throw Error('Add a team in the organiser desk to open a dashboard.');
    return {...t,choices:teams.map(({id,name,domain})=>({id,name,domain})),schedule,notices:published,serverTime:now};
   }
   case 'create':{
    const participants=p.names.split(/\r?\n/).map(n=>n.trim()).filter(Boolean);
    const t=createTeam(unique(p.name),p.domain,p.college.trim(),participants);
    teams.push(t);return teamInfo(t);
   }
   case 'reset':{
    const t=required(teams,p.id);t.code=issue();return teamInfo(t);
   }
   case 'cancel':{
    const t=required(teams,p.id);
    if(t.name!==p.name)throw Error('Enter the exact team name.');
    removeTeam(t);return {};
   }
   case 'apply':{
    const name=unique(p.name),id=uid(),members=JSON.parse(p.people);
    if(!fields.includes(p.domain)||members.length<2||members.length>4)throw Error('Choose a domain and 2–4 members.');
    for(const [i,m] of members.entries()){
     const file=p['id'+i];
     if(file?.size){
      if(file.size>2097152||!file.name.match(/\.pdf$/i))throw Error('Choose a sample PDF up to 2 MB.');
      files.put(file,id+'/'+i);m.hasId=true;
     }
    }
    applications.push({id,name,domain:p.domain,college:members[0].college,people:members,created:now,stage:'payment',version:1,demo:true});
    return {id};
   }
   case 'pay':{
    const a=application();
    if(a.stage!=='payment')throw Error('This request was already submitted.');
    if(p.file?.size){
     if(p.file.size>4194304||!['image/png','image/jpeg'].includes(p.file.type))throw Error('Choose a JPG or PNG up to 4 MB.');
     files.put(p.file,a.id+'/proof');a.type=p.file.type;
    }else{files.delete(a.id+'/proof');a.type=''}
    a.utr=clean(p.utr,'a reference');a.stage='submitted';a.correction='';a.version++;return {};
   }
   case 'registration':{
    const list=applications.filter(a=>!a.seed).reverse().map(({id,name,stage})=>({id,name,stage}));
    const a=p.id?applications.find(row=>row.id===p.id):null;
    const t=a?.teamId?required(teams,a.teamId):null;
    return {list,left,activeId:list[0]?.id,...(a?{id:a.id,version:a.version,stage:a.stage,name:a.name,domain:a.domain,
     count:a.people.length,correction:a.correction,code:t?.code,teamId:t?.id,passes:t?.members||[]}:{}),demo:true};
   }
   case 'review':return {requests:applications.filter(a=>(a.stage==='confirmed')===!!p.confirmed).map(a=>({
    ...a,email:a.people[0].email,names:a.people.map(m=>m.name).join('\n')
   }))};
   case 'document':return files.get(application().id+'/'+p.index);
   case 'inspect':{
    const a=application(),t=teams.find(t=>t.id===a.teamId);
    return {...a,code:t?.code,people:a.people.map((m,i)=>({...m,pass:t?.members[i].pass}))};
   }
   case 'clearTest':case 'decline':{
    const a=application();
    if(a.teamId&&op==='decline')throw Error('This registration was already approved.');
    if(a.teamId)removeTeam(required(teams,a.teamId));else remove(a);
    return {};
   }
   case 'approve':case 'correct':{
    const a=application();
    if(a.stage!=='submitted'||(op==='approve'&&!p.checked))throw Error('Review the submitted proof first.');
    a.version++;
    if(op==='correct'){
     a.correction=clean(p.note,'a message');a.stage='payment';a.utr='';a.type='';files.delete(a.id+'/proof');return {};
    }
    const t=createTeam(a.name,a.domain,a.college,a.people.map(m=>m.name));
    teams.push(t);a.teamId=t.id;a.stage='confirmed';return teamInfo(t);
   }
   case 'allids':return {teams};
   case 'pass':case 'scan':case 'stamp':{
    const person=people().find(m=>m.pass===p.pass);
    if(!person)throw Error('Use a pass from this browser.');
    const duplicate=person.logs.some(l=>l.kind===p.kind);
    if(op==='stamp'&&!duplicate){
     if(!Object.hasOwn(stations,p.kind))throw Error('Select a station.');
     person.logs.push({kind:p.kind,time:now});
    }
    return {...person,duplicate};
   }
   case 'logbook':return {rows:people().flatMap(({logs,...person})=>
    (logs.length?logs:[{kind:null,time:null}]).map(log=>({...person,...log})))};
   case 'timer':case 'release':case 'window':{
    const group=teams.filter(t=>p.target==='all'||p.target===t.id||p.target===t.domain);
    if(!group.length)throw Error('Choose an existing team or group.');
    for(const t of group){
     if(op==='timer'){
      if(!Number.isFinite(p.deadline))throw Error('Choose a valid deadline.');
      t.stage=p.deadline?clean(p.stage,'a round name'):'';t.deadline=p.deadline;
     }
     if(op==='release'){t.brief=clean(p.brief,'a problem statement');t.released=now}
     if(op==='window')t.uploads=p.open;
    }
    return {count:group.length};
   }
   case 'submit':{
    const t=byCode(p.code),file=p.file;
    if(!t.uploads)throw Error('Presentation submissions are closed.');
    if(!file?.size||file.size>15*1048576||!/\.(ppt|pptx)$/i.test(file.name))throw Error('Choose a PPT or PPTX up to 15 MB.');
    files.put(file,t.id+'/deck');t.filename=file.name;t.uploaded=now;return {};
   }
   case 'download':return files.get((p.id?required(teams,p.id):byCode(p.code)).id+'/deck');
   case 'notice':{
    const n=p.id?required(notices,p.id):{id:uid()};
    if(p.id)notices.splice(notices.indexOf(n),1);
    notices.unshift({...n,message:clean(p.message,'an announcement'),active:p.live,updated:now});return {};
   }
   case 'schedule':
    if(![p.startDate,p.endDate].every(d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d)))||p.endDate<p.startDate)
     throw Error('Choose dates between 2000 and 2099. The last day cannot come before the first.');
    Object.assign(schedule,{startDate:p.startDate,endDate:p.endDate,startTime:p.startTime||null});return {};
   case 'roster':
    if(p.live&&!crew.some(c=>c.active))throw Error('Include a profile before publishing.');
    schedule.crewLive=p.live;return {};
   case 'removeProfile':crew.splice(crew.indexOf(required(crew,p.id)),1);return {};
   case 'person':{
    const c=p.id?required(crew,p.id):{id:uid()};
    if(p.removePhoto){delete c.photo;delete c.photoId}
    if(p.file?.size){
     if(p.file.size>4194304||!['image/jpeg','image/png','image/webp'].includes(p.file.type))throw Error('Choose a JPEG, PNG or WebP up to 4 MB.');
     c.photo=p.file;c.photoId=uid();
    }
    Object.assign(c,{name:clean(p.name,'a name'),role:clean(p.role,'a role'),category:p.category,
     speciality:p.speciality?.trim()||'',active:!!p.active});
    if(!p.id)crew.push(c);
    return {};
   }
   default:throw Error('Unknown action.');
  }
 }
 return {request,fields,stations,previewCrew};
})();
