// Dependency-free checks for the presentation layer. No database writes.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';

const text=file=>readFileSync(file,'utf8');
const html=text('src/pages/homepage.html');
assert.ok(html.includes('<title>GENESIS 1.0 · GAT Bengaluru</title>'));
assert.doesNotMatch(html,/noindex/i);
const arrival=html.split('id="arrival-title"')[1].split('</div>')[0];
assert.ok(arrival.includes('Arriving soon</h2>') && arrival.includes('GAT, Bengaluru'));
assert.doesNotMatch(arrival,/data-date|2027/);
assert.ok(html.includes('href="#support">Contact us</a>'));
assert.match(html,/<h3 data-date>/);
const scripts=['journey','motion','coast','crew','daylight','traveller','weather','glazing','railway','domains','pointer','station','directory','lake-air','cinema','scenes','matsuri','shrine'];
for(const script of scripts){
 const path='src/scripts/'+script+'.js';
 new Script(text(path),{filename:path});
 assert.ok(html.includes(script+'.js'),script);
}
assert.match(html,/<h1[^>]*>\s*<span[^>]*>GENESIS 1\.0<\/span>/i);
assert.doesNotMatch(html,/<details\b[^>]*\bopen\b/i);
assert.doesNotMatch(html,/id="(?:pause-crew|pause-roll)"/i);
assert.match(html,/id="daylight"[^>]*aria-pressed=/);
assert.match(html,/id="register-button"/);
assert.ok(html.match(/<details\b/g).length>0);
for (const [,scene] of html.matchAll(/data-scene="([a-z-]+)"/g)){
 for(const suffix of ['', '-day'])assert.ok(existsSync('src/assets/images/'+scene+suffix+'.webp'),scene+suffix);
}
for(const file of ['express','mark','mark-day','anveshan','anveshan-day','gat','fuji','sky-patch','hood','carriage-steel']){
 assert.equal(readFileSync('src/assets/images/'+file+'.webp').subarray(8,12).toString(),'WEBP',file);
}

const hero=html.split('id="home"')[1].split('</section>')[0];
assert.match(hero,/class="hero-buttons">[\s\S]+id="register-button"[\s\S]+class="partner-link" href="#partners"[\s\S]*Partner with us\s*<\/a>\s*<\/div>\s*<a class="under board" href="#about"/);
assert.ok(html.includes('id="prize-vista"'));
assert.ok(html.includes('id="transfer"')&&html.includes('id="carriage"'));
assert.ok(html.indexOf('journey.js')<html.indexOf('motion.js'));
assert.doesNotMatch(html,/doors(?:-day)?\.webp|id="(?:viaduct|ambience|scenic)"|station-tools/);
assert.doesNotMatch(text('src/scripts/station.js'),/\.mp3|new Audio\(|requestFullscreen/);
assert.match(text('src/scripts/coast.js'),/TrainRide\.windowView/);
assert.equal((html.match(/class="foil-star"/g)||[]).length,2);
assert.match(html,/<a class="compact" aria-label="Team dashboard coming soon" href="\/desk">/);
assert.ok(html.includes('<small class="soon-dot">Soon</small>'));
assert.doesNotMatch(html,/id="(?:lab|lid|machine)"|Open the laptop/i);
assert.ok(html.indexOf('glazing.js')<html.indexOf('railway.js'));
assert.ok(existsSync('src/styles/intro-version.css'));
for(const page of [html,text('src/pages/desk.html')]){
 assert.match(page,/class="intro-version" aria-hidden="true">v1<\/span>/);
 assert.ok(page.includes('/intro-version.css'));
 assert.ok(page.includes('id="pointer"')&&page.includes('/pointer.js')&&page.includes('/pointer.css'));
}
assert.ok(!existsSync('dist/desk.js'));
const crew=text('src/scripts/crew.js');
const start=crew.indexOf(' const filters='),end=crew.indexOf(' let category=',start);
assert.ok(start>=0&&end>start);
const {profiles,filters}=runInNewContext(crew.slice(start,end)+'\n({profiles,filters})');
const people=runInNewContext(crew.slice(crew.indexOf(' const faculty=['),crew.indexOf('// Observe Home'))+'\ncrew');
const original=JSON.stringify(people);
const shown=profiles(people);
assert.deepEqual([...filters],['All Crew','Faculty Committee','Technical and Dev','Media & Creative','Operations']);
assert.equal(JSON.stringify(people),original);
assert.equal(profiles([]).length,0,'Hidden roster must remain hidden');
assert.equal(shown.find(p=>p.name==='Ajay Gowda H').role,'Convener');
assert.equal(shown.find(p=>p.name==='Ajay Gowda H').id,people.find(p=>p.name==='Ajay Gowda H').id);
assert.deepEqual(Array.from(shown.filter(p=>p.category===filters[1]),p=>p.name),['Dr. Chandramma R','Jagadeesh B N','Jayashri Badiger']);
assert.equal(shown.length,people.length);
assert.deepEqual(Array.from(shown.slice(0,4),p=>p.name),['Dr. Chandramma R','Jagadeesh B N','Jayashri Badiger','Ajay Gowda H']);
assert.equal(shown.filter(p=>p.name==='Vikas G').length,1);
assert.equal(shown[3].category,'');
assert.equal(shown.find(p=>p.name==='Varshith C').role,'Technical Head');
assert.equal(shown.find(p=>p.name==='Vinay G').role,'Media Head');
assert.deepEqual(Array.from(shown.filter(p=>p.role==='Media Co-Head'),p=>[p.name,p.speciality]),[
 ['Pavan K','Photography & Videography'],['Hemanth Kumar','Social Media & Content']
]);
assert.deepEqual(Array.from(shown.filter(p=>p.role==='Technical Co-Head'),p=>p.name),['Nitin J','Vinnavan Newton']);
assert.equal(shown.find(p=>p.id==='registration').role,'Registration Head');
assert.ok(shown.slice(4).every(p=>p.role.endsWith('Head')));
assert.ok(shown.some(p=>p.category===filters[2])&&shown.some(p=>p.category===filters[3]));
const managed=profiles(people.map(p=>p.id==='faculty-convener'?{...p,photo:'image'}:p));
assert.equal(managed.length,shown.length);
assert.equal(managed[1].id,'faculty-convener');
assert.equal(managed[3].role,'Convener');
assert.equal(managed.find(p=>p.id==='faculty-convener').photo,'image');
console.log('Experience checks passed for scripts, heading, FAQ, artwork and crew.');

// All footer and header artwork must be available before the theme changes.
const identity=text('src/styles/identity.css');
assert.match(html,/href="\/identity\.css/);
assert.equal((html.match(/class="gat-art" role="img"/g)||[]).length,2);
assert.equal((html.match(/class="club-art" role="img"/g)||[]).length,2);
const logos=[...identity.matchAll(/data:image\/webp;base64,([^"]+)/g)];
assert.equal(logos.length,5);
for(const [,image] of logos)assert.equal(Buffer.from(image,'base64').subarray(8,12).toString(),'WEBP');
const state={page:{dataset:{stop:'home'},classList:{contains:()=>false}},document:{hidden:false},held:false,keyboard:false,reduce:{matches:false},inSight:false,started:false};
const active=runInNewContext(crew.slice(crew.indexOf(' function crewActive()'),crew.indexOf(' function schedule()'))+'\ncrewActive',state);
assert.equal(active(),false);
state.inSight=true;
assert.equal(active(),false,'A partial pass from another section cannot start the strip');
state.page.dataset.stop='crew';
state.page.classList.contains=()=>true;
assert.equal(active(),false,'Intro must complete before movement');
state.page.classList.contains=()=>false;
assert.equal(active(),true);
state.inSight=false;
state.page.dataset.stop='partners';
assert.equal(active(),true,'Keep scrolling after leaving Crew');
state.document.hidden=true;
assert.equal(active(),false);
state.document.hidden=false;
assert.equal(active(),true);
state.page.dataset.stop='crew';
state.inSight=true;
assert.equal(active(),true,'Re-enter the same ongoing loop');
for(const key of ['held','keyboard']){
 state[key]=true;assert.equal(active(),false);state[key]=false;
}
state.reduce.matches=true;
assert.equal(active(),false);
const visibilityHandler=crew.slice(crew.indexOf(' new IntersectionObserver('),crew.indexOf(' new MutationObserver(schedule)'));
assert.doesNotMatch(visibilityHandler,/\bseek\(|currentTime\s*=/,'Leaving Crew cannot rewind the strip');
console.log('OK embedded logo artwork and crew playback conditions');

// A filtered crew and the full set must fit the same square on a phone.
const circle=text('src/scripts/directory.js');
const position=runInNewContext(circle.slice(circle.indexOf(' function position('),circle.indexOf(' window.CrewCircle='))+'\nposition');
for(let n=1;n<=18;n++){
 const points=Array.from({length:n},(_,i)=>position(i,n));
 for(const [i,[x,y,d]] of points.entries()){
  assert.ok(Math.min(x,y,100-x,100-y)>=d/2,'Crest outside roster: '+n);
  for(const [u,v,w] of points.slice(i+1)){
   assert.ok(Math.hypot(x-u,y-v)>(d+w)/2,'Overlapping crests: '+n);
  }
 }
}
assert.equal(position(0,18)[0],50);
assert.equal(position(0,18)[1],50);
assert.ok(!circle.includes('crew-play'));
// Simulate touch and keyboard on the actual rope listeners, without navigation.
const scenes=text('src/scripts/scenes.js'),events={},tug=new Map(),moves=[],history=[];
let captured,focus=0,cancels=0;
const on=(event,fn)=>{events[event]=fn};
const cord={addEventListener:on,setPointerCapture:id=>captured=id,hasPointerCapture:id=>captured===id,
 style:{setProperty:(k,v)=>tug.set(k,v),removeProperty:k=>tug.delete(k)}};
runInNewContext(scenes.slice(scenes.indexOf(' const bell=document'),scenes.indexOf(' const spots=')),{
 document:{querySelector:()=>({parentElement:cord,addEventListener:on})},
 by:id=>({focus:()=>{assert.equal(id,'home');focus++}}),
 root:{classList:{contains:()=>false}},location:{hash:'#crew'},
 history:{pushState:(state,title,url)=>history.push(url)},window:{scrollTo:arg=>moves.push(arg.top)},
 innerHeight:900,scrollY:4500,max:Math.max,min:Math.min,cancelTrip:()=>cancels++
});
const pointer={button:0,pointerId:12,isPrimary:true,clientY:92};
events.pointerdown(pointer);events.pointermove({...pointer,clientY:230});
assert.equal(tug.get('--tug'),'72px');
events.pointercancel();events.pointerup(pointer);assert.equal(moves.length,0);
events.pointerdown(pointer);events.pointermove({...pointer,clientY:137});events.pointerup(pointer);
events.click({detail:1});assert.deepEqual(moves,[0]);
events.click({detail:0});assert.deepEqual(moves,[0,0]);assert.equal(cancels,2);
assert.equal(focus,2);assert.deepEqual(history,['#home','#home']);assert.equal(tug.size,0);
console.log('OK crew circle geometry and pull cord interaction');

{
 const js=crew;
 const {groups,membersFor}=runInNewContext(js.slice(js.indexOf(' const filters='),js.indexOf(' let category='))+'\n({groups:filters,membersFor})');
 assert.deepEqual([...groups], [...filters]);
 const students=membersFor(groups[0],shown);
 const operations=membersFor('Operations',shown);
 assert.equal(operations[0].name,'Jayanth D');
 assert.deepEqual(operations.slice(1),shown.filter(p=>p.category==='Operations'&&p.id!=='sponsorship'));
 assert.deepEqual(membersFor('Operations',operations.slice(1)),operations.slice(1));
 assert.deepEqual(membersFor(groups[0],shown),students);
 assert.equal(students.length,15);
 assert.ok(students.every(p=>p.category!==groups[1]));
 assert.deepEqual(groups.map(g=>membersFor(g,shown).length).join(','),'15,3,3,5,6');
 assert.equal(students.find(p=>p.id==='registration').name,'Vikas G');
 assert.equal(students.find(p=>p.id==='tech-development').name,'Nitin J');
}
assert.equal(new Set(Array.from({length:15},(_,i)=>position(i,15)[2])).size,1);
console.log('OK faculty separation, role assignments and equal student portraits');

// The highlight is the only running animation. Ending its
// rotation advances the name. Pauses and stale finish events never do.
{
 const roll=new EventTarget(),motions=[];
 const animate=(keys,options)=>{
  const a={keys,options,paused:false,cancelled:false,
   pause(){this.paused=true},play(){this.paused=false},cancel(){this.cancelled=true}};
  motions.push(a);return a;
 };
 const ring={querySelector:()=>({animate})};
 const env={interval:4000,roll,visible:true,started:false,root:{dataset:{stop:'crew'},classList:{contains:()=>false}},observer:{disconnect(){}},motion:{observe(){}},AbortController,prev:{},next:{},n:15,chosen:0,start:0,
  detail:{setAttribute(){}},document:{hidden:false},still:()=>false,introduce(){},
  progress:undefined,buttons:Array.from({length:15},()=>({animate,querySelector:()=>ring}))};
 const code=circle.slice(circle.indexOf('  let keyboard=false'),circle.indexOf('  orbit.onkeydown='));
 const run=runInNewContext(code+'\nschedule();({schedule,stop:()=>events.abort()})',env);
 const keyboard=()=>{const event=new Event('focusin');const original=roll.matches;roll.matches=()=>true;roll.dispatchEvent(event);roll.matches=original};
 assert.equal(motions.length,1);
 assert.ok(motions.every(a=>a.options.duration===4000&&a.options.easing==='linear'));
 assert.equal(motions[0].keys[0].transform,'rotate(0deg)');
 assert.equal(motions[0].keys.at(-1).transform,'rotate(360deg)');
 const done=motions[0].onfinish;
 keyboard();assert.ok(motions.every(a=>a.paused));
 done();assert.equal(env.chosen,0);
 roll.dispatchEvent(new Event('pointerdown'));assert.ok(motions.every(a=>!a.paused));
 assert.equal(motions.length,1);
 roll.dispatchEvent(new Event('pointerdown'));assert.ok(motions.every(a=>!a.paused));
 done();assert.equal(env.chosen,1);assert.equal(motions.length,2);
 assert.ok(motions.slice(0,1).every(a=>a.cancelled));
 done();assert.equal(env.chosen,1);
 env.visible=false;run.schedule();assert.ok(motions.slice(1).every(a=>!a.paused));
 env.document.hidden=true;run.schedule();assert.ok(motions.slice(1).every(a=>a.paused));
 env.document.hidden=false;
 env.visible=true;run.schedule();assert.ok(motions.slice(1).every(a=>!a.paused));
 env.next.onclick();assert.equal(env.chosen,2);
 run.stop();
}
assert.doesNotMatch(circle,/strokeDashoffset|setTimeout\(\(\)=>select/);
for(const name of ['kawaguchi','kawaguchi-night']){
 assert.equal(readFileSync('src/assets/images/'+name+'.webp').subarray(8,12).toString(),'WEBP');
 assert.ok(existsSync('dist/'+name+'.webp'));
}
assert.doesNotMatch(text('src/scripts/journey.js'),/#db9765/);
{
 const page=text('src/pages/homepage.html'),motion=text('src/scripts/motion.js');
 assert.match(page,/id="sumi" data-ink="waiting"/);
 assert.doesNotMatch(page,/Replay ink splash/);
 const code=motion.slice(motion.indexOf(' const page=still?'),motion.indexOf(' let index=0;while(index<stops'));
 const ticket=motion.slice(motion.indexOf(' const lift=phone?'),motion.indexOf(' if(transfer.hidden'));
 const range=motion.slice(motion.indexOf('function range('),motion.indexOf('function alpha('));
 const phase=runInNewContext(range+`
 (board,open,phone=false,still=false,wasVisible=false)=>{
  let ready,waiting;
  const alpha=()=>{},fade=0,sections=[{style:{}}],
   domains={style:{getPropertyValue(){return ''},setProperty(){}},toggleAttribute:(k,v)=>waiting=v},
   about={style:{},hasAttribute:()=>wasVisible,toggleAttribute:(k,v)=>ready=v};
  ${ticket}
  ${code}
  return {page,ready,waiting,domainPage,curtains,show}
 }`,{bound:(t,a,b)=>Math.min(b,Math.max(a,t))});
 for(const t of [0,.1,.48,.77])assert.equal(phase(t,0).page,0);
 assert.equal(phase(.89,0).ready,false);
 assert.equal(phase(1,0).ready,true);
 assert.equal(phase(1,.4).ready,false);
 assert.equal(phase(.7,0,true).ready,false);
 assert.equal(phase(.78,0,true).ready,true);
 assert.equal(phase(.73,0,true,false,true).ready,true);
 assert.equal(phase(.9,0,true).page>.98,true);
 assert.equal(phase(1,.4,true).show,1);
 assert.equal(phase(1,.4,true).page,0);
 for(let n=0;n<=100;n++){
  const state=phase(1,n/100,true);
  if(state.show>0){assert.equal(state.curtains,0);assert.equal(state.waiting,true)}
  if(n<69)assert.equal(state.domainPage,0);
  if(n>97)assert.equal(state.curtains,1);
 }
}
console.log('OK keyboard pause and resume, mobile ink, ticket, curtains and reverse scroll');

// The opaque pass is the only safe place to cut between the paper and
// window views. Drive real motion code across the cut in both directions.
{
 const page=text('src/pages/homepage.html'),motion=text('src/scripts/motion.js');
 assert.match(page,/class="ticket-paper"[\s\S]+?<\/svg>\s*<div class="ticket-track">\s*<svg class="service"/);
 const logic=motion.slice(motion.indexOf('function range('),motion.indexOf(' platform.style.transform=',motion.indexOf('function journey(y)')));
 const el=()=>({style:{}});
 const cam=el(),transfer=el(),pass=el(),rider=el(),table=el(),mobile={matches:false};
 let parked;
 const scope={
  cam,transfer,pass,rider,table,mobile,entry:el(),platform:el(),world:el(),vista:el(),midnight:el(),arrival:el(),
  TrainRide:{position(){}},window:{Scenery:{seek(...args){parked=args.at(-1)}}},
  hostStart:-4,hostEnd:-3,h:1,boardingTop:-2,boardingEnd:-1,openingTop:0,openingEnd:1,
  sections:Array(12),stops:Array.from({length:12},(_,i)=>i),prizeTop:3,prizeBottom:4,
  bound:(t,a,b)=>Math.min(b,Math.max(a,t)),still:false
 };
 const seek=runInNewContext(logic+'}\njourney',scope);
 for(const phone of [false,true]){
  mobile.matches=phone;
  const snapshots=[];
  for(const dir of [1,-1]){
   let previous;
   for(let i=0;i<=100;i++){
    const step=dir>0?i:100-i;
    seek(step/100);
    const paper=Number(rider.style.opacity),windowView=Number(table.style.opacity);
    const state=[paper,windowView,transfer.hidden,parked,cam.style.opacity,transfer.hidden?'':pass.style.transform];
    if(dir>0)snapshots[step]=state;else assert.deepEqual(state,snapshots[step]);
    assert.equal(paper+windowView,1);
    assert.equal(parked,cam.style.opacity==='0');
    if(parked){assert.equal(transfer.hidden,false);assert.equal(transfer.style.opacity,'1')}
    if(previous!==undefined&&previous!==paper)assert.ok(parked);
    if(step===0||step===100){assert.ok(transfer.hidden);assert.ok(!parked)}
    previous=paper;
   }
  }
  scope.still=true;
  for(const pos of [0,.45,.8,1]){seek(pos);assert.ok(transfer.hidden);assert.ok(!parked)}
  scope.still=false;
 }
}
for(const css of ['station','matsuri']){
 assert.doesNotMatch(text('src/styles/'+css+'.css'),/#transfer[^{]*\{[^}]*backdrop-filter/);
}
console.log('OK isolated ticket, hidden cabin parking, reverse scrolling and reduced motion');

// A transient preview and an intentional registration choice are independent.
{
 const source=text('src/scripts/matsuri.js');
 const block=source.slice(source.indexOf(' const artKeys='),source.indexOf(' // Ink wicks'));
 const make=()=>({
  attrs:{},events:{},dataset:{},
  setAttribute(k,v){this.attrs[k]=v},
  getAttribute(k){return this.attrs[k]},
  querySelector(){return this},
  matches(){return true},
  addEventListener(k,fn){(this.events[k]??=[]).push(fn)},
  fire(k,e={}){for(const fn of this.events[k]||[])fn(e)},
  click(){this.fire('click')}
 });
 const document=make(),shop=make(),tabs=[make(),make(),make()],curtains=tabs.map(make);
 let selected=-1,drawn='';
 tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{selected=i}));
 runInNewContext(block,{tabs,curtains,document,shop,
  DomainArt:{set(_,key){drawn=key}},IntersectionObserver:class{observe(){}}});
 const check=i=>assert.deepEqual(curtains.map(el=>el.attrs['aria-expanded']==='true'),[0,1,2].map(n=>n===i));
 const mouse={pointerType:'mouse'},tap={pointerType:'touch'};
 curtains[0].fire('pointerenter',mouse);check(0);assert.equal(drawn,'software');
 curtains[1].fire('pointerenter',mouse);curtains[0].fire('pointerleave',mouse);check(1);
 assert.equal(drawn,'intelligence');assert.equal(selected,-1);
 curtains[1].fire('pointerleave',mouse);check(-1);
 curtains[2].fire('pointerdown',tap);curtains[2].click();check(2);
 assert.equal(selected,2);assert.equal(drawn,'security');
 curtains[2].fire('pointerdown',tap);curtains[2].click();check(-1);
 tabs[0].fire('focus');check(0);document.fire('keydown',{key:'Escape'});check(-1);
 {
  const page=text('src/pages/homepage.html');
  assert.ok(page.indexOf('id="home"')<page.indexOf('id="hosts"'));
  assert.ok(page.indexOf('id="hosts"')<page.indexOf('id="boarding"'));
  assert.ok(page.includes('id="sponsor-marks"'));
  assert.ok(!page.includes('class="domain-device"'));
 }
}
console.log('OK curtain hover, touch, keyboard, registration selection and sponsor placement');

{
 const front=text('src/pages/homepage.html');
 assert.doesNotMatch(front,/href="\/access\//);
 for(const [name,number] of [['Vikas G','7899731966'],['Ajay Gowda H','6360186585']]){
  assert.ok(front.includes('href="https://wa.me/91'+number+'?text='));
  assert.ok(front.includes('aria-label="Message '+name+' on WhatsApp'));
  assert.ok(!front.includes('tel:+91'+number));
 }
 assert.match(front,/class="sky-launch"/);
 assert.match(front,/id="support"/);
 assert.match(front,/<img class="campus-portrait" src="\/gat\.webp[^"]*"[^>]*alt="[^"]*25 Years/);
 assert.match(text('src/pages/desk.html'),/class="waiting-platform"/);
 assert.match(text('src/pages/desk.html'),/Coming <em>soon\.<\/em>/);
 assert.doesNotMatch(text('src/pages/desk.html'),/\/scripts\/desk\.js/);
 assert.match(text('src/styles/companion.css'),/--campus-art:url\(\/campus\.webp/);
 assert.match(text('src/scripts/crew.js'),/'#support'/);
}
const head=shown.filter(p=>p.name==='Jayanth D');
assert.equal(head.length,1);
assert.equal(head[0].role,'Sponsorship Head');
assert.equal(head[0].category,'Operations');
console.log('OK dashboard access, help contacts, sponsorship and campus scene');

// The live homepage uses the current artwork and opening sequence.
const openingScript=text('src/scripts/opening.js');
new Script(openingScript,{filename:'opening.js'});
assert.match(openingScript,/classList\.add\('writing'\)/);
// Only a grant for gesture-free fullscreen can trigger an automatic request.
{
 let permission='prompt',requests=0;
 const button={addEventListener(){},classList:{toggle(){}},setAttribute(){}};
 const enter={setAttribute(key,value){this[key]=value},removeAttribute(key){delete this[key]}};
 const scene={disabled:false};
 const display={matches:false,addEventListener(){}};
 const document={querySelector:()=>null,getElementById:id=>({'enter-journey':enter,'scene-fullscreen':scene,'journey-fullscreen':button})[id],addEventListener(){}};
 const navigator={permissions:{async query(descriptor){
  assert.equal(descriptor.name,'fullscreen');
  assert.equal(descriptor.allowWithoutGesture,true);
  if(permission==='unsupported')throw new TypeError();
  return {state:permission};
 }}};
 const init=runInNewContext(openingScript+'\njourneyFullscreen',{document,navigator,matchMedia:()=>display,location:{hash:''},scrollY:0});
 const root={requestFullscreen(){requests++;document.fullscreenElement=root}};
 const fullscreen=init(root);
 assert.equal(scene.hidden,false);
 assert.equal(enter['aria-label'],'Enter the journey in fullscreen');
 for(permission of ['unsupported','denied','prompt'])await fullscreen.resume();
 permission='granted';
 await fullscreen.resume({aborted:true});
 assert.equal(requests,0);
 await fullscreen.resume();
 assert.equal(requests,1);
 assert.equal(enter['aria-label'],undefined);
 assert.equal(scene.hidden,true);
 // Enter can start the animation without requesting fullscreen a second time.
 await fullscreen.enter();
 assert.equal(requests,1);
 document.fullscreenElement=null;
 const manual=init(root);
 await manual.enter();
 assert.equal(requests,2);
 document.fullscreenElement=null;
 display.matches=true;
 const installed=init(root);
 await installed.resume();
 assert.equal(requests,2);
 assert.equal(scene.hidden,true);
 assert.equal(button.hidden,true);

 // Only intercept a plain refresh shortcut while this document owns fullscreen.
 let keydown,refreshes=0;
 document.documentElement=root;
 root.classList={add(){},remove(){},contains:()=>false};let replays=0;
 const start=runInNewContext(openingScript+'\nplayJourneyOpening=onReplay;startJourneyOpening',{
  onReplay:()=>replays++,document,navigator,matchMedia:()=>display,location:{hash:''},scrollY:450,Event,
  addEventListener(name,handler){if(name==='keydown')keydown=handler},
  window:{dispatchEvent(event){assert.equal(event.type,'genesisrefresh');refreshes++}}
 });
 start(()=>{});
 function refresh(options={}){
  let cancelled=false;
  keydown({key:'r',ctrlKey:true,metaKey:false,cancelable:true,preventDefault(){cancelled=true},...options});
  return cancelled;
 }
 assert.equal(refresh(),false); // Browser / installed app display mode.
 display.matches=false;
 document.fullscreenElement=root;
 assert.equal(refresh({shiftKey:true}),false);
 assert.equal(refresh({altKey:true}),false);
 assert.equal(refresh({key:'Escape'}),false);
 assert.equal(refresh({cancelable:false}),false);
 assert.equal(refresh({ctrlKey:false}),false);
 assert.equal(refresh(),true);
 assert.equal(refresh({repeat:true}),true);
 assert.equal(refresh({ctrlKey:false,metaKey:true}),true);
 assert.equal(refreshes,2);assert.equal(replays,2);
 document.fullscreenElement=null;
 assert.equal(refresh(),false);
}
{
 const front=text('src/pages/homepage.html');
 const strokes=front.match(/<mask id="shodo"[^>]*>([\s\S]*?)<\/mask>/)?.[1];
 assert.equal(strokes?.match(/pathLength="1"/g)?.length,7);
 assert.ok(front.includes('fude.svg')&&front.includes('lake-air.js'));
 assert.ok(front.indexOf('lake-air.js')<front.indexOf('cinema.js'));
 assert.ok(front.includes('/opening.js')&&front.indexOf('/opening.js')<front.indexOf('motion.js'));
 assert.match(front,/id="enter-journey"[\s\S]*?Enter the journey/);
 assert.match(front,/id="skip-journey">Skip/);
 assert.match(front,/id="journey-fullscreen"[^>]*hidden/);
 assert.match(front,/id="scene-fullscreen"[^>]*hidden/);
 assert.ok(front.includes('rel="manifest" href="/genesis.webmanifest"'));
 for(const part of ['fragment west','fragment east','fragment slash','fragment lettering','trace','gloss']){
  assert.ok(front.includes('class="'+part+'"'));
 }
 assert.doesNotMatch(front,/class="intro-(rail|train)"/);
 assert.match(text('src/scripts/motion.js'),/startJourneyOpening\(layout\)/);
 // Pick the right opening in the head, before CSS or the deferred scripts.
 const entrance=[...front.split('<link rel="stylesheet"')[0].matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(([,body])=>body.includes('introFallback'))[1];
 const memory=()=>{
  const data=new Map();
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 };
 function visit(window,hash='',type='navigate',search=''){
  const classes=new Set();
  runInNewContext(entrance,{window,location:{hash,search},URLSearchParams,performance:{getEntriesByType:()=>[{type}]},
   document:{documentElement:{classList:classes}},setTimeout(){}});
  return [...classes].sort();
 }
 const browser={localStorage:memory()};
 assert.deepEqual(visit(browser,'#crew'),[]);
 assert.deepEqual(visit(browser,'','back_forward'),[]);
 assert.deepEqual(visit(browser),['journey-prompt','opening']);
 assert.deepEqual(visit(browser,'','reload'),['opening']);
 assert.deepEqual(visit(browser,'','navigate','?intro=1'),['journey-prompt','opening']);
 assert.deepEqual(visit(browser,'#crew','navigate','?intro=1'),[]);
 assert.deepEqual(visit(browser,'#home'),[]);
 const restricted={get localStorage(){throw Error('blocked')},sessionStorage:memory()};
 assert.deepEqual(visit(restricted),['journey-prompt','opening']);
 assert.deepEqual(visit(restricted),['opening']);
 assert.deepEqual(visit({}),['journey-prompt','opening']);
}
assert.ok(existsSync('src/assets/images/fude.svg'));
{
 // Exercise the animated lake, bridge, and garden at phone resolution.
 const sky=[],waves=[],gleams=[],movingTrain=[],layers=[],turns=[],petal={};
 let tick,paused=false,visible=false,first=false,petalDraws=0;
 const observers=[];
 const photo=()=>({complete:true,naturalWidth:1816,currentSrc:'garden.webp',addEventListener(){}});
 const plate=photo(),train=photo();
 const root={classList:{contains:name=>name==='journey-prompt'?first:paused},hasAttribute:()=>visible,dataset:{theme:'dark'}};
 const holder={append(c){layers.push(c)},querySelectorAll:()=>[...layers],querySelector:()=>plate};
 const intro={...holder,querySelector:()=>train};
 const doc={
  documentElement:root,getElementById:()=>holder,querySelector:()=>intro,addEventListener(){},
  createElement(){
   const canvas={style:{},remove(){layers.splice(layers.indexOf(canvas),1)}};
   canvas.getContext=()=>({
    canvas,translate(x,y){if(canvas.width===1036&&x>0)movingTrain.push([x,y])},
    save(){},restore(){},scale(){},rotate(a){if(canvas===layers[0])turns.push(a)},clearRect(){},fill(){},clip(){},stroke(){},
    ellipse(){},rect(){},beginPath(){},createRadialGradient:()=>({addColorStop(){}}),
    drawImage(source,...rect){
     if(source===petal)petalDraws++;
     if(source===plate||source===train)(rect[3]===2?waves:sky).push(rect);
    },
    fillRect(...rect){gleams.push(rect)}
   });
   return canvas;
  }
 };
 const env={window:{},document:doc,Sakura:{x:0,y:0,tiles:[[petal]]},Image:class{constructor(){return photo()}},Path2D:class{rect(){}},
  matchMedia:q=>({matches:q.includes('max-width')||q.includes('max-aspect-ratio'),addEventListener(){}}),
  requestAnimationFrame:fn=>{tick=fn;return 1},cancelAnimationFrame:()=>{tick=null},
  MutationObserver:class{constructor(fn){observers.push(fn)}observe(){}}
 };
 const effects=runInNewContext(text('src/scripts/lake-air.js')+'\nLakeAir',env);
 runInNewContext(text('src/scripts/waterside.js'),env);
 const refresh=observers[0];
 assert.ok(!tick);
 visible=true;refresh();
 const frame=ms=>{
  sky.length=waves.length=gleams.length=turns.length=0;tick(ms);
  assert.ok(turns.length>=7&&turns.every(Number.isFinite),'The canopy and flower joints use the existing sky layer');
  assert.ok(sky.length&&waves.length&&gleams.length);
  return [sky[0][0],waves.at(-1)[0],gleams.at(-1)[0],waves.at(-4)[1],turns[0]];
 };
 for(const day of [false,true]){
  plate.currentSrc=day?'garden-day.webp':'garden.webp';
  const a=frame(day?350:50),b=frame(day?450:150);
  for(const i of [0,1,3,4])assert.notEqual(a[i],b[i]);
  assert.equal(layers.length,2,'Reuse sky and water surfaces on a theme change');
  const c=layers[1].getContext();
  waves.length=0;effects.station(c,plate,1,day,true);
  assert.equal(waves.length,0,'Do not displace water twice on WebGL devices');
  effects.station(c,plate,1,day,false);assert.ok(waves.length);
 }
 assert.ok(petalDraws>0);turns.length=0;
 paused=true;refresh();assert.ok(!tick);assert.equal(turns.length,0);
 paused=false;refresh();assert.ok(tick);
 doc.hidden=true;refresh();assert.ok(!tick);
 doc.hidden=false;refresh();assert.ok(tick);
 visible=false;refresh();assert.ok(!tick);assert.equal(layers.length,0);
 first=true;refresh();petalDraws=0;
 for(const day of [false,true]){
  train.currentSrc=day?'crossing-day.webp':'crossing.webp';
  const a=frame(day?650:500),b=frame(day?720:570);
  assert.notEqual(a[4],b[4],'First-visit cherry boughs must sway in both themes');
 }
 assert.ok(petalDraws>0);
 assert.equal(layers.length,3);
 assert.ok(movingTrain[1][0]>movingTrain[0][0]&&movingTrain[1][1]<movingTrain[0][1]+1);
 first=false;refresh();assert.ok(!tick);assert.equal(layers.length,0);
 {
  for(const asset of ['garden','crossing','express-car']){
   for(const suffix of ['','-day']){
    const name=asset+suffix+'.webp';
    assert.ok(existsSync('dist/'+name));
   }
  }
  assert.ok(existsSync('dist/waterside.js'));
 }
}
console.log('OK brush sequence, moving clouds and lake, offscreen and reduced motion pauses');

// A direct dashboard return skips the intro. Both themes must be applied
// before loading any styles, with no dependency on localStorage access.
{
 const page=text('src/pages/homepage.html');
 assert.match(page,/<b id="rail-left">LIMITED<\/b><small id="capacity-label">spots<\/small>/);
 const script=page.split('<link rel="stylesheet"')[0].match(/<script>([\s\S]*?)<\/script>/)[1];
 for(const [query,stored,theme] of [['','dark','dark'],['','light','light'],['',null,'dark'],['?theme=light','dark','light']]){
  const document={documentElement:{dataset:{}},createElement:()=>({}),head:{append(){}}};
  runInNewContext(script,{document,location:{search:query},URLSearchParams,
   localStorage:{getItem(){if(!stored)throw new Error('blocked');return stored}}});
  assert.equal(document.documentElement.dataset.theme,theme);
 }
 for(const path of ['homepage.html','desk.html','registration-page.html']){
  const template=text('src/pages/'+path);
  assert.ok(template.includes('/breeze.css')&&template.includes('/sakura.js'));
 }
}
// Exercise the real breeze against small mock drawing surfaces. The effect
// must reverse with direction, settle on its own and ignore touch scrolling.
{
 const events={},nodes=[];
 let pending,ms=0;
 const on=(key,fn)=>{events[key]=fn};
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,key)=>o[key]||(()=>{})});
 const node=()=>({getContext:()=>context,cloneNode:node,setAttribute(){},append(n){nodes.push(n)},style:{}});
 const media={matches:false,addEventListener:on};
 const root={matches:()=>false,addEventListener:on,dataset:{theme:'dark',stop:'crew'}};
 const doc={documentElement:root,createElement:node,body:{append(){},classList:{contains:()=>false}},getElementById:()=>null,addEventListener:on};
 const air=runInNewContext(text('src/scripts/sakura.js')+'\nSakura',{
  window:{},document:doc,matchMedia:()=>media,innerWidth:390,innerHeight:844,addEventListener:on,
  requestAnimationFrame:f=>{pending=f;return 1},cancelAnimationFrame:()=>{pending=null},
  MutationObserver:class{observe(){}}
 });
 const step=(n=1)=>{for(let i=0;i<n;i++)pending(ms+=34)};
 const move=(clientX,timeStamp,pointerType='mouse')=>events.pointermove({clientX,clientY:245,timeStamp,pointerType});
 assert.ok(nodes.length>=10&&nodes.length<=15);
 step();const start=nodes[0].style.transform;
 move(25,100);move(29,120);step();assert.equal(air.x,0);
 assert.notEqual(nodes[0].style.transform,start);
 move(315,156);step(8);assert.ok(air.x>18&&air.x<64&&air.y<0);
 step(120);assert.ok(Math.abs(air.x)<1);
 move(345,4700);move(20,4730);step(8);assert.ok(air.x< -18);
 media.matches=true;events.change();assert.equal(pending,null);assert.equal(air.x,0);
 media.matches=false;events.change();move(8,5030,'touch');move(350,5060,'touch');step();assert.equal(air.x,0);
 doc.hidden=true;events.visibilitychange();assert.equal(pending,null);
}
console.log('OK first-paint themes, availability label and directional petal wind');

// Guard against the sweeping post returning and JS undoing the availability caption.
assert.doesNotMatch(text('src/styles/directory.css'),/track-post|window-sheen|\.crew-glass::?before\s*\{/);
{
 assert.ok(html.includes('id="rail-left">LIMITED</b>') && !crew.includes("label('#capacity-label'"));
 const code=text('src/scripts/motion.js');
 const track=code.slice(code.indexOf('let ticket=0'),code.indexOf('// Only explicit navigation'));
 let queued,changed,still=false;
 const positions=[],events=[],classes=new Set();
 const context={
  root:{classList:{add(...names){names.forEach(n=>classes.add(n))},remove(...names){names.forEach(n=>classes.delete(n))}}},window:{scrollTo:({top})=>positions.push(top)},document:{},
  innerHeight:800,scrollY:0,still,bound:(p,a,b)=>Math.max(a,Math.min(b,p)),
  requestAnimationFrame:fn=>{queued=fn;return 1},cancelAnimationFrame:()=>{queued=null},
  updateChapters(){},journey(){},Event:class{},scrollYNow:0,velocity:0
 };
 const nav=runInNewContext(track+'\n({rideTo,cancelTrip,visitStop})',context);
 nav.rideTo({offsetTop:3000,focus(){events.push('focus')}},2000);
 for(let t=0;t<=2000;t+=20)queued(t);
 assert.equal(positions[0],0);assert.equal(positions.at(-1),3000);
 assert.ok(positions.every((y,i)=>!i||y>=positions[i-1]));
 assert.ok(positions[1]<2&&positions.at(-2)>2998);
 assert.equal(events.length,1);
 context.document.startViewTransition=cb=>{changed=cb;return {finished:Promise.resolve(),skipTransition(){}}};
 nav.visitStop(7000);
 assert.deepEqual([...classes],['changing-stop']);
 assert.ok(changed);nav.cancelTrip();changed();
 assert.equal(classes.size,0);
 context.scrollY=7000;
 nav.visitStop(0);
 assert.deepEqual([...classes],['changing-stop','returning-stop']);
 nav.cancelTrip();changed();
 assert.equal(classes.size,0);
 assert.equal(positions.at(-1),3000);
 context.still=true;nav.visitStop(5000);assert.equal(positions.at(-1),5000);
 assert.equal(classes.size,0);
 context.still=false;delete context.document.startViewTransition;
 nav.visitStop(100);assert.equal(positions.at(-1),100);
 assert.equal(classes.size,0);
}
console.log('OK clear carriage glass, limited spots, smooth boarding, interruptible navigation and reduced motion');

{
 const section=id=>html.split('<section id="'+id+'"')[1].split('</section>')[0];
 assert.match(html,/Department of CSE \(AI &amp; ML\)<\/strong><small>Global Academy of Technology, Bengaluru<\/small><span>presents<\/span>/);
 assert.doesNotMatch(html,/13[–-]14 Mar|13 Mar|14 Mar|assessment criteria/i);
 assert.match(html,/Global Academy of Technology logo/);
 assert.match(section('faq'),/March 2027/);
 assert.equal((section('guidelines').match(/class="rule-mark"/g)||[]).length,6);
 for(const id of ['guidelines','timeline']){
  assert.match(section(id),/Round 1[\s\S]*Round 2[\s\S]*Final review[\s\S]*top three teams[\s\S]*auditorium[\s\S]*awards/i);
 }
}

{
 const style=text('src/styles/transitions.css');
 for(const page of ['homepage','registration-page','desk']){
  assert.match(text('src/pages/'+page+'.html'),/href="\/transitions\.css/);
 }
 assert.doesNotMatch(text('src/pages/organisers.html'),/transitions\.css/);
 assert.match(style,/prefers-reduced-motion:reduce[\s\S]*navigation:none/);
 assert.match(style,/:active-view-transition-type\(ticket\)/);
}

// Scrub the real banner handlers across the seam of a paused two-item loop.
{
 const handlers={},tokens=new Set(),toggle={setAttribute(){}};
 const band={classList:{add:k=>tokens.add(k),remove:k=>tokens.delete(k),contains:k=>tokens.has(k),
  toggle:(k,on)=>on?tokens.add(k):tokens.delete(k)}};
 const viewport={clientWidth:260,addEventListener:(k,fn)=>handlers[k]=fn,setPointerCapture(){}};
 const animation={currentTime:0,effect:{getTiming:()=>({duration:4000})}};
 const bounds=left=>()=>({left,width:200});
 const row={children:[0,200].map(left=>({getBoundingClientRect:bounds(left)})),getBoundingClientRect:()=>({left:0,width:400})};
 const track={parentElement:viewport,firstElementChild:row,getAnimations:()=>[animation],getBoundingClientRect:()=>({width:800})};
 const elements={'.updates-band':band,'#update-switch':toggle,'#updates-track':track};
 runInNewContext(crew.slice(crew.indexOf(' const band='),crew.indexOf(' function bulletins')),{
  el:s=>elements[s],addEventListener(){},matchMedia:()=>({matches:true,addEventListener(){}}),
  clearTimeout(){},setTimeout(){},cancelAnimationFrame(){},performance:{now:()=>0}
 });
 const touch=(x,y=0)=>({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y});
 function swipe(x){
  handlers.pointerdown(touch(110));handlers.pointermove(touch(x));handlers.pointerup(touch(x));
  viewport.onclick();assert.ok(tokens.has('paused'));
 }
 swipe(170);assert.equal(animation.currentTime,1820);
 swipe(50);assert.equal(animation.currentTime,3820);
 swipe(50);assert.equal(animation.currentTime,1820);
 handlers.pointerdown(touch(110));handlers.pointermove(touch(113,45));
 assert.equal(animation.currentTime,1820);assert.ok(!tokens.has('scrubbing'));
}
