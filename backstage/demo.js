// This provider exists only on the demo page. All examples and edits live in
// this document, including counters, sample passes and crew photo previews.
const sampleDesk=(()=>{
 const cap=80,teams=[],schedule={startDate:'2027-03-13',endDate:'2027-03-14',startTime:null,crewLive:true};
 const notices=[{id:'news-1',message:'Bring your individual QR pass to the check-in desk.',active:true}];
 const crew=[{id:'crew-1',name:'Anika Rao',category:'Operations',role:'Check-in lead',active:true},
  {id:'crew-2',name:'Nikhil Shah',category:'Technical',role:'Technical coordinator',active:true}];
 const requests=[{id:'request-1',name:'Vector',domain:domains[2],college:'Example Institute',names:'Sara Roy\nDev Raj\nIsha Shah',
  email:'sara@vector.test',created:Date.now()-1800000}];
 let sequence=100;
 const required=(list,id)=>{
  const row=list.find(r=>r.id===id);
  if(!row)throw Error('This sample record is no longer available.');
  return row;
 };
 function add({name,college,domain,names}){
  const participants=names.split(/\r?\n/).map(n=>n.trim()).filter(Boolean);
  if(!participants.length||!name.trim())throw Error('Enter a team and at least one participant.');
  if(teams.length>=cap)throw Error('All spots are taken.');
  if(teams.some(t=>t.name.toLowerCase()===name.trim().toLowerCase()))throw Error('Choose a unique team name.');
  const members=participants.map(name=>({name,pass:'de00'+(++sequence).toString(16).padStart(28,'0'),logs:[]}));
  const team={name:name.trim(),id:'team-'+(++sequence),domain,college,created:Date.now(),members,size:members.length,
   brief:'',released:0,stage:'',deadline:0,uploads:false,filename:'',uploaded:0};
  teams.push(team);
  return team;
 }
 const meridian=add({name:'Meridian',college:'Sample College',domain:domains[0],names:'Asha Rao\nKiran Das\nPriya Sen\nSahil Roy'});
 add({name:'Parallax',college:'Example Institute',domain:domains[1],names:'Maya Dev\nIshan Shah\nLeena Rao'});
 meridian.members[1].logs.push({kind:'attendance',time:Date.now()-300000});
 const people=()=>teams.flatMap(t=>t.members.map(m=>({team:t.name,domain:t.domain,college:t.college,...m})));
 const getPass=()=>teams[0]?.members[0]?.pass;
 const codeFor=t=>({id:t.id,name:t.name,code:'DEMO-'+(++sequence)});
 const summary=()=>({
  teams:teams.map(({members,brief,...info})=>info),serverTime:Date.now(),cap,schedule,crew,staff:[],notices,
  applications:requests.map(({id,created})=>({id,created})),
  logs:Object.keys(kinds).map(kind=>({kind,n:people().filter(p=>p.logs.some(l=>l.kind===kind)).length}))
 });
 function handle(op,p){
  switch(op){
   case 'session':return {admin:true,scanner:true,isOwner:false};
   case 'overview':return summary();
   case 'review':return {requests};
   case 'create':return codeFor(add(p));
   case 'approve':case 'decline':{
    const row=required(requests,p.id);
    const result=op==='approve'?codeFor(add(row)):{};
    requests.splice(requests.indexOf(row),1);return result;
   }
   case 'reset':return codeFor(required(teams,p.id));
   case 'cancel':{
    const t=required(teams,p.id);
    if(t.name!==p.name.trim())throw Error('Enter the team name exactly as shown.');
    teams.splice(teams.indexOf(t),1);return {};
   }
   case 'team':return {...required(teams,p.id),serverTime:Date.now()};
   case 'allids':return {teams};
   case 'scan':case 'stamp':{
    const person=people().find(x=>x.pass===p.pass);
    if(!person)throw Error('Use a sample ID from this demo.');
    const duplicate=person.logs.some(l=>l.kind===p.kind);
    if(op==='stamp'&&!duplicate){
     if(!Object.hasOwn(kinds,p.kind))throw Error('Select a station.');
     person.logs.push({kind:p.kind,time:Date.now()});
    }
    return {...person,duplicate};
   }
   case 'logbook':return {rows:people().flatMap(({logs,...person})=>
    (logs.length?logs:[{kind:null,time:null}]).map(log=>({...person,...log})))};
   case 'timer':case 'release':case 'window':{
    const group=teams.filter(t=>p.target==='all'||t.id===p.target||p.target===t.domain);
    for(const t of group){
     if(op==='timer')Object.assign(t,{stage:p.stage||'',deadline:p.deadline});
     if(op==='release')Object.assign(t,{brief:p.brief,released:Date.now()});
     if(op==='window')t.uploads=p.open;
    }
    return {count:group.length};
   }
   case 'notice':{
    const entry=p.id?required(notices,p.id):{id:'news-'+(++sequence)};
    Object.assign(entry,{message:p.message,active:p.live});
    if(!p.id)notices.unshift(entry);
    return {};
   }
   case 'schedule':
    if(p.endDate<p.startDate)throw Error('Choose an end date on or after the start date.');
    Object.assign(schedule,{startDate:p.startDate,endDate:p.endDate,startTime:p.startTime||null});return {};
   case 'roster':schedule.crewLive=p.live;return {};
   case 'person':{
    const {id,name,role,category,file,active}=Object.fromEntries(p);
    const entry=id?required(crew,id):{id:'crew-'+(++sequence)};
    if(file?.size){
     if(file.size>4194304||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPEG, PNG or WebP up to 4 MB.');
     if(entry.photo)URL.revokeObjectURL(entry.photo);
     entry.photo=URL.createObjectURL(file);
    }
    Object.assign(entry,{name,role,category,active:!!active});
    if(!id)crew.push(entry);
    return {};
   }
   default:throw Error('This action is unavailable in the demo.');
  }
 }
 return {getPass,request:async(op,p={})=>structuredClone(handle(op,p))};
})();
