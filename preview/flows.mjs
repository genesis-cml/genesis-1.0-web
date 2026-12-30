// Run the built simulator in Node. The small in-memory transaction adapter
// substitutes for IndexedDB in these tests only. It never enters dist/.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../dist/demo.js',import.meta.url),'utf8');
class IDBRequest {}
const events=[];
const tables=new Map();
const db={
 createObjectStore(name){
  const table=new Map();tables.set(name,table);
  return {put(row,id){table.set(id,structuredClone(row))}};
 },
 transaction(names,mode){
  const copy=structuredClone(tables);
  const tx={
   abort(){this.aborted=true;queueMicrotask(()=>this.onabort())},
   objectStore(name){
    const table=copy.get(name);
    return {
     put(value,key){assert.equal(mode,'readwrite');table.set(key,structuredClone(value))},
     delete(key){assert.equal(mode,'readwrite');table.delete(key)},
     clear(){assert.equal(mode,'readwrite');table.clear()},
     get(id){
      const read=new IDBRequest();
      read.result=structuredClone(table.get(id));
      queueMicrotask(()=>read.onsuccess?.());
      return read;
     }
    };
   }
  };
  setImmediate(()=>{
   if(tx.aborted)return;
   if(mode==='readwrite')for(const name of names)tables.set(name,copy.get(name));
   tx.oncomplete();
  });
  return tx;
 }
};
const indexedDB={open(){
 const req={result:db};
 queueMicrotask(()=>{if(!tables.size)req.onupgradeneeded();req.onsuccess()});
 return req;
}};
const location={search:'',origin:'https://example.test'};
const context={indexedDB,IDBRequest,crypto,URL,URLSearchParams,location,FormData,
 BroadcastChannel:class{postMessage(op){events.push(op)}}};
const runtime=()=>runInNewContext(source+'\nsampleDesk.request',{...context});
const request=runtime();
const home=()=>request('home');
const overview=()=>request('overview');
const form=data=>{
 const f=new FormData();
 for(const [key,value] of Object.entries(data))f.set(key,value);
 return f;
};
const original=await home();
assert.equal(original.crew.length,18);
const names={
 "tech-head": "Varshith C",
 "tech-development": "Nitin J",
 "tech-operations": "Vinnavan Newton",
 "marketing-food": "Shashank B",
 "hospitality": "Prajna L Tantry",
 "discipline": "Vishwas J",
 "media-head": "Vinay G",
 "creative": "Anish P",
 "culturals": "Sinchana B Talwar",
 "registration": "Vikas G",
 "logistics": "Harsha B P"
};
for(const [id,name] of Object.entries(names))assert.equal(original.crew.find(p=>p.id===id).name,name);
const stored=tables.get('event').get('current');
delete stored.crewRevision;
const oldTech=stored.crew.find(p=>p.id==='tech-development');
Object.assign(oldTech,{name:'Vikas',photo:new Blob(['prior portrait']),photoId:'old-tech'});
stored.crew.find(p=>p.id==='registration').name='Vikas';
const updated=(await home()).crew;
assert.equal(updated.find(p=>p.id==='tech-development').name,'Nitin J');
assert.equal(updated.find(p=>p.id==='tech-development').photo,'');
assert.equal(updated.find(p=>p.id==='registration').name,'Vikas G');
assert.equal(original.left,76);
assert.equal((await overview()).teams.length,3);
assert((await request('session')).isOwner);
const [faculty]=original.crew;
await request('person',form({...faculty,active:'1',role:'Guest'}));
assert.equal((await home()).crew[0].role,'Guest');
await request('person',form({id:faculty.id,name:faculty.name,role:'Guest',category:'Faculty'}));
assert(!(await home()).crew.some(c=>c.id===faculty.id));
const portrait=new File([await readFile(new URL('../dist/mark.webp',import.meta.url))],'portrait.webp',{type:'image/webp'});
await request('person',form({name:'Demo Organiser',category:'Technical',role:'Lead',file:portrait,active:'1'}));
const added=(await home()).crew.find(c=>c.name==='Demo Organiser');
assert.match(added.photo,/^blob:/);
await request('roster',{live:false});
assert.equal((await home()).crew.length,0);
await request('roster',{live:true});
assert.equal((await runtime()('home')).crew.length,18);
await request('removeProfile',{id:added.id});
assert.equal((await home()).crew.length,17);
await request('schedule',{startDate:'2027-04-20',endDate:'2027-04-21',startTime:'09:30'});
await request('notice',{message:'Round update',live:true});
await request('notice',{message:'Draft only',live:false});
assert.equal((await home()).notices[0].message,'Round update');
assert.equal((await request('programme')).schedule.startTime,'09:30');
assert(!(await home()).notices.some(n=>n.message==='Draft only'));
console.log('Crew, portraits, announcements, schedule and independent reads passed.');

const teamName='Demo Orbit';
const people=['One','Two','Three'].map(name=>({name,email:name+'@example.test',college:'Example'}));
const registration=form({name:teamName,domain:'AI & ML',people:JSON.stringify(people),
 id0:new File(['demo PDF'],'demo.pdf',{type:'application/pdf'})});
const {id}=await request('apply',registration);
assert.equal((await home()).left,75);
await assert.rejects(request('apply',registration),/taken/);
assert.equal((await request('registration',{id})).stage,'payment');
await request('pay',form({id,version:1,utr:'DEMO12345',file:new File(['proof'],'sample.png',{type:'image/png'})}));
assert((await request('review')).requests.find(r=>r.id===id&&r.stage==='submitted'));
assert.equal(await (await request('document',{id,index:'proof'})).text(),'proof');
assert.equal(await (await request('document',{id,index:0})).text(),'demo PDF');
await request('correct',{id,version:2,note:'Try again'});
assert.equal((await request('registration',{id})).correction,'Try again');
await request('pay',form({id,version:3,utr:'DEMO9999'}));
await assert.rejects(request('approve',{id,version:2,checked:true}),/changed/);
const result=await request('approve',{id,version:4,checked:true});
const approved=await runtime()('registration',{id});
assert.equal(approved.code,result.code);
assert.equal(approved.stage,'confirmed');
assert.equal(approved.passes.length,3);
assert.equal((await home()).left,75);
assert((await request('review',{confirmed:true})).requests.some(r=>r.id===id));
const team=()=>request('team',{code:result.code});
assert.equal((await team()).name,teamName);
assert.equal((await team()).schedule.startDate,'2027-04-20');
assert.equal((await team()).notices[0].message,'Round update');
assert.equal((await team()).members[0].pass,approved.passes[0].pass);
console.log('Registration, sample documents, proof correction, approval, codes and QR records passed.');

const target=result.id;
await request('release',{target:'AI & ML',brief:'Domain-specific challenge'});
assert.equal((await team()).brief,'Domain-specific challenge');
assert.notEqual((await request('team',{code:'GEN-MERIDIAN'})).brief,(await team()).brief);
assert.equal((await request('timer',{target:'all',stage:'Round 2',deadline:Date.now()+120000})).count,4);
assert.equal((await team()).stage,'Round 2');
const ppt=form({code:result.code,file:new File(['demo slides'],'deck.pptx')});
await assert.rejects(request('submit',ppt),/closed/);
await request('window',{target,open:true});
await request('submit',ppt);
assert.equal((await overview()).teams.find(t=>t.id===target).filename,'deck.pptx');
assert.equal(await (await request('download',{id:target})).text(),'demo slides');
assert.equal(await (await request('download',{code:result.code})).text(),'demo slides');
await request('window',{target,open:false});
const pass=approved.passes[0].pass;
assert.equal((await request('pass',{pass})).name,'One');
assert.equal((await request('scan',{pass})).team,teamName);
for(const kind of ['attendance','lunch','snacks','dinner','breakfast']){
 assert.equal((await request('stamp',{pass,kind})).duplicate,false);
 assert.equal((await request('stamp',{pass,kind})).duplicate,true);
}
assert.equal((await team()).members[0].logs.length,5);
assert.equal((await request('logbook')).rows.filter(r=>r.pass===pass).length,5);
assert.equal((await overview()).logs.find(l=>l.kind==='attendance').n,2);
const reset=await request('reset',{id:target});
await assert.rejects(team(),/not recognised/);
assert.equal((await request('registration',{id})).code,reset.code);
await request('cancel',{id:target,name:teamName});
assert.equal((await home()).left,76);
assert.equal(tables.get('files').size,0);
await assert.rejects(request('pass',{pass}),/pass from this browser/);
console.log('Rounds, upload windows, file round trips, check-in, meal stamps, duplicate handling and removal passed.');

const email='demo@example.test';
await request('staff',{email,permission:'scanner'});
location.search='?as='+(await overview()).staff.find(s=>s.email===email).id;
assert.equal((await request('session')).admin,false);
await request('staff',{email,permission:'organiser'});
assert.equal((await request('session')).admin,true);
await request('staff',{email,remove:true});
assert.equal((await request('session')).scanner,false);
location.search='';
await request('decline',{id:(await request('review')).requests[0].id});
await request('create',{name:'Sprout',domain:'Cybersecurity',college:'Example',names:'A\nB'});
assert.equal((await overview()).teams.length,4);
await request('resetPreview');
assert.equal((await overview()).teams.length,3);
assert.equal((await home()).crew[0].role,faculty.role);
assert.equal((await home()).left,76);
assert(events.includes('approve')&&events.includes('stamp')&&events.includes('resetPreview'));
console.log('Staff roles, manual teams, decline, change notifications and reset passed.');
