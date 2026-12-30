// Dependency-free checks for the presentation layer. No database writes.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';

const text=file=>readFileSync(file,'utf8');
const html=text('homepage.html');
assert.ok(html.includes('<title>GENESIS 1.0 · GAT Bengaluru</title>'));
const scripts=['journey','motion','coast','crew','daylight','traveller','weather','glazing','railway','domains','pointer','station','directory','lake-air','cinema','scenes','matsuri','shrine'];
for(const script of scripts){
 const path='public/'+script+'.js';
 new Script(text(path),{filename:path});
 assert.ok(html.includes(script+'.js'),script);
}
assert.match(html,/<h1[^>]*>\s*<span[^>]*>GENESIS 1\.0<\/span>/i);
assert.doesNotMatch(html,/<details\b[^>]*\bopen\b/i);
assert.doesNotMatch(html,/\bskip intro\b|id="(?:pause-crew|skip-intro|pause-roll)"/i);
assert.match(html,/id="daylight"[^>]*aria-pressed=/);
assert.match(html,/id="register-button"/);
assert.ok(html.match(/<details\b/g).length>0);
for (const [,scene] of html.matchAll(/data-scene="([a-z-]+)"/g)){
 for(const suffix of ['', '-day'])assert.ok(existsSync('public/'+scene+suffix+'.webp'),scene+suffix);
}
for(const file of ['express','mark','mark-day','anveshan','anveshan-day','gat','fuji','sky-patch','hood','carriage-steel']){
 assert.equal(readFileSync('public/'+file+'.webp').subarray(8,12).toString(),'WEBP',file);
}

const hero=html.split('id="home"')[1].split('</section>')[0];
assert.match(hero,/class="hero-buttons">[\s\S]+id="register-button"[\s\S]+class="partner-link" href="#partners"[\s\S]*Partner with us\s*<\/a>\s*<\/div>\s*<a class="under board" href="#about"/);
assert.ok(html.includes('id="prize-vista"'));
assert.ok(html.includes('id="transfer"')&&html.includes('id="carriage"'));
assert.ok(html.indexOf('journey.js')<html.indexOf('motion.js'));
assert.doesNotMatch(html,/doors(?:-day)?\.webp|id="(?:viaduct|ambience|scenic)"|station-tools/);
assert.doesNotMatch(text('public/station.js'),/\.mp3|new Audio\(|requestFullscreen/);
assert.match(text('public/coast.js'),/TrainRide\.windowView/);
assert.equal((html.match(/class="foil-star"/g)||[]).length,2);
assert.match(html,/<a class="compact" aria-label="Team dashboard coming soon" href="\/desk">/);
assert.doesNotMatch(html,/id="(?:lab|lid|machine)"|Open the laptop/i);
assert.ok(html.indexOf('glazing.js')<html.indexOf('railway.js'));
assert.ok(existsSync('public/intro-version.css'));
for(const page of [html,text('desk.html')]){
 assert.match(page,/class="intro-version" aria-hidden="true">v1<\/span>/);
 assert.ok(page.includes('/intro-version.css'));
 assert.ok(page.includes('id="pointer"')&&page.includes('/pointer.js')&&page.includes('/pointer.css'));
}
assert.ok(text('public/desk.js').includes('data-genesis-mark'));
const crew=text('public/crew.js');
const start=crew.indexOf(' const filters='),end=crew.indexOf(' let category=',start);
assert.ok(start>=0&&end>start);
const {profiles,filters}=runInNewContext(crew.slice(start,end)+'\n({profiles,filters})');
const people=JSON.parse(text('lib/event.ts').match(/const organisers=(\[[\s\S]*?\]);/)[1]);
const original=JSON.stringify(people);
const shown=profiles(people);
assert.deepEqual([...filters],['All Crew','Faculty Committee','Technical and Dev','Media & Creative','Operations']);
assert.equal(JSON.stringify(people),original);
assert.equal(profiles([]).length,0,'Hidden roster must remain hidden');
assert.equal(shown.find(p=>p.name==='Ajay Gowda H').role,'Convener');
assert.equal(shown.find(p=>p.name==='Ajay Gowda H').id,people.find(p=>p.name==='Ajay Gowda H').id);
assert.deepEqual(Array.from(shown.filter(p=>p.category===filters[1]),p=>p.name),['Dr. Chandramma R','Jagadeesh B N','Jayashri Badiger']);
assert.equal(shown.length,people.length+3);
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
const managed=profiles([...people,{id:'test',name:'Dr. Jagadeesh B N',photo:'image',category:'Faculty'}]);
assert.equal(managed.length,shown.length);
assert.equal(managed[1].id,'test');
assert.equal(managed[3].role,'Convener');
assert.equal(managed.find(p=>p.id==='test').photo,'image');
console.log('Experience checks passed for scripts, heading, FAQ, artwork and crew.');

// All footer and header artwork must be available before the theme changes.
const identity=text('public/identity.css');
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
const circle=text('public/directory.js');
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
const scenes=text('public/scenes.js'),events={},tug=new Map(),moves=[],history=[];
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

for(const path of ['public/crew.js','preview/public/crew.js']){
 const js=text(path);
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
 const env={interval:4000,roll,visible:true,AbortController,prev:{},next:{},n:15,chosen:0,start:0,
  detail:{setAttribute(){}},document:{hidden:false},still:()=>false,introduce(){},
  progress:undefined,buttons:Array.from({length:15},()=>({animate,querySelector:()=>ring}))};
 const code=circle.slice(circle.indexOf('  let reading=false'),circle.indexOf('  orbit.onkeydown='));
 const run=runInNewContext(code+'\nschedule();({schedule,stop:()=>events.abort()})',env);
 const pointer=(kind,type='mouse')=>roll.dispatchEvent(Object.assign(new Event(kind),{pointerType:type}));
 assert.equal(motions.length,1);
 assert.ok(motions.every(a=>a.options.duration===4000&&a.options.easing==='linear'));
 assert.equal(motions[0].keys[0].transform,'rotate(0deg)');
 assert.equal(motions[0].keys.at(-1).transform,'rotate(360deg)');
 const done=motions[0].onfinish;
 pointer('pointerenter');assert.ok(motions.every(a=>a.paused));
 done();assert.equal(env.chosen,0);
 pointer('pointerleave');assert.ok(motions.every(a=>!a.paused));
 assert.equal(motions.length,1);
 pointer('pointerenter','touch');assert.ok(motions.every(a=>!a.paused));
 done();assert.equal(env.chosen,1);assert.equal(motions.length,2);
 assert.ok(motions.slice(0,1).every(a=>a.cancelled));
 done();assert.equal(env.chosen,1);
 env.visible=false;run.schedule();assert.ok(motions.slice(1).every(a=>a.paused));
 env.visible=true;run.schedule();assert.ok(motions.slice(1).every(a=>!a.paused));
 env.next.onclick();assert.equal(env.chosen,2);
 run.stop();
}
assert.doesNotMatch(circle,/strokeDashoffset|setTimeout\(\(\)=>select/);
for(const name of ['kawaguchi','kawaguchi-night']){
 assert.equal(readFileSync('public/'+name+'.webp').subarray(8,12).toString(),'WEBP');
 for(const build of ['scripts/build-vercel.mjs','preview/build.mjs'])assert.ok(text(build).includes(name+'.webp'));
}
assert.doesNotMatch(text('public/journey.js'),/#db9765/);
for(const folder of ['', 'preview/']){
 const page=text(folder+'homepage.html'),motion=text(folder+'public/motion.js');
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
console.log('OK hover pause and resume, mobile ink, ticket, curtains and reverse scroll');

// A transient preview and an intentional registration choice are independent.
{
 const source=text('public/matsuri.js');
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
 for(const prefix of ['','preview/']){
  const page=text(prefix+'homepage.html');
  assert.ok(page.indexOf('id="home"')<page.indexOf('id="hosts"'));
  assert.ok(page.indexOf('id="hosts"')<page.indexOf('id="boarding"'));
  assert.ok(page.includes('id="sponsor-marks"'));
  assert.ok(!page.includes('class="domain-device"'));
 }
}
console.log('OK curtain hover, touch, keyboard, registration selection and sponsor placement');

for(const prefix of ['', 'preview/']){
 const front=text(prefix+'homepage.html');
 assert.doesNotMatch(front,/href="\/access\//);
 for(const [name,number] of [['Vikas G','7899731966'],['Ajay Gowda H','6360186585']]){
  assert.ok(front.includes('href="tel:+91'+number+'" aria-label="Call '+name));
 }
 assert.match(front,/class="sky-launch"/);
 assert.match(front,/id="support"/);
 assert.match(front,/class="campus-portrait"/);
 assert.match(text(prefix+'desk.html'),/Coming <em>soon\./);
 assert.doesNotMatch(text(prefix+'desk.html'),/src="\/desk\.js/);
 assert.match(text(prefix+'public/crew.js'),/'#support'/);
}
const head=shown.filter(p=>p.name==='Jayanth D');
assert.equal(head.length,1);
assert.equal(head[0].role,'Sponsorship Head');
assert.equal(head[0].category,'Operations');
console.log('OK dashboard announcement, help contacts, sponsorship and campus scene');

// Preview and connected builds use the same artwork and opening sequence.
for(const prefix of ['','preview/']){
 const front=text(prefix+'homepage.html');
 const strokes=front.match(/<mask id="shodo"[^>]*>([\s\S]*?)<\/mask>/)?.[1];
 assert.equal(strokes?.match(/pathLength="1"/g)?.length,7);
 assert.ok(front.includes('fude.svg')&&front.includes('lake-air.js'));
 assert.ok(front.indexOf('lake-air.js')<front.indexOf('cinema.js'));
 assert.match(text(prefix+'public/motion.js'),/classList\.add\('writing'\)/);
}
assert.ok(existsSync('public/fude.svg'));
{
 // Capture the source rectangles used for each draw, without a browser or GPU.
 let tick,refresh,paused=false,seated=true;
 const layers=[],sky=[],waves=[],gleams=[];
 const plate={complete:true,naturalWidth:1672,currentSrc:'mid.webp',addEventListener(){}};
 const holder={append(canvas){layers.push(canvas)}};
 const root={dataset:{stop:'home'},classList:{contains:()=>paused},hasAttribute:()=>seated};
 const doc={
  documentElement:root,querySelector:s=>s.endsWith('img')?plate:holder,addEventListener(){},
  createElement(){
   const canvas={style:{}};
   canvas.getContext=()=>({
    canvas,translate(){},save(){},restore(){},clearRect(){},fill(){},clip(){},
    drawImage(source,...rect){
     if(source===plate)(rect[3]===2?waves:sky).push(rect);
    },
    fillRect(...rect){gleams.push(rect)}
   });
   return canvas;
  }
 };
 const effects=runInNewContext(text('public/lake-air.js')+'\nLakeAir',{
  document:doc,Path2D:class{},matchMedia:()=>({matches:true}),
  requestAnimationFrame:fn=>{tick=fn;return 1},cancelAnimationFrame:()=>{tick=null},
  MutationObserver:class{constructor(fn){refresh=fn}observe(){}}
 });
 assert.ok(!tick);
 root.dataset.stop='crew';refresh();
 const frame=ms=>{
  sky.length=waves.length=gleams.length=0;tick(ms);
  assert.ok(sky.length&&waves.length&&gleams.length);
  return [sky[0][0],waves.at(-1)[0],gleams[0][0]];
 };
 for(const day of [false,true]){
  plate.currentSrc=day?'mid-day.webp':'mid.webp';
  const first=frame(day?350:50),second=frame(day?450:150);
  first.forEach((value,i)=>assert.notEqual(value,second[i]));
  assert.equal(layers.length,2,'Reuse sky and water surfaces on a theme change');
  const c=layers[1].getContext();
  waves.length=0;effects.station(c,plate,1,day,true);
  assert.equal(waves.length,0,'Do not displace water twice on WebGL devices');
  effects.station(c,plate,1,day,false);assert.ok(waves.length);
 }
 paused=true;refresh();assert.ok(!tick);
 paused=false;refresh();assert.ok(tick);
 doc.hidden=true;refresh();assert.ok(!tick);
 doc.hidden=false;refresh();assert.ok(tick);
 seated=false;refresh();assert.ok(!tick);
}
console.log('OK brush sequence, moving clouds and lake, offscreen and reduced motion pauses');

// A direct dashboard return skips the intro. Both themes must be applied
// before loading any styles, with no dependency on localStorage access.
for(const prefix of ['','preview/']){
 const page=text(prefix+'homepage.html');
 assert.match(page,/<b id="rail-left">LIMITED<\/b><small id="capacity-label">spots<\/small>/);
 const script=page.split('<link rel="stylesheet"')[0].match(/<script>([\s\S]*?)<\/script>/)[1];
 for(const [query,stored,theme] of [['','dark','dark'],['','light','light'],['',null,'dark'],['?theme=light','dark','light']]){
  const document={documentElement:{dataset:{}},createElement:()=>({}),head:{append(){}}};
  runInNewContext(script,{document,location:{search:query},URLSearchParams,
   localStorage:{getItem(){if(!stored)throw new Error('blocked');return stored}}});
  assert.equal(document.documentElement.dataset.theme,theme);
 }
 for(const path of ['homepage.html','desk.html','registration-page.html']){
  const template=text(prefix+path);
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
 const air=runInNewContext(text('public/sakura.js')+'\nSakura',{
  document:doc,matchMedia:()=>media,innerWidth:390,innerHeight:844,addEventListener:on,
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
assert.doesNotMatch(text('public/directory.css'),/track-post|window-sheen|\.crew-glass::?before\s*\{/);
for(const prefix of ['','preview/']){
 assert.ok(text(prefix+'public/crew.js').includes("label('#capacity-label',left>0?'spots':'spots filled')"));
 const code=text(prefix+'public/motion.js');
 const track=code.slice(code.indexOf('let ticket=0'),code.indexOf('// Only explicit navigation'));
 let queued,changed,still=false;
 const positions=[],events=[];
 const context={
  root:{classList:{add(){},remove(){}}},window:{scrollTo:({top})=>positions.push(top)},document:{},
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
 assert.ok(changed);nav.cancelTrip();changed();
 assert.equal(positions.at(-1),3000);
 context.still=true;nav.visitStop(5000);assert.equal(positions.at(-1),5000);
}
console.log('OK clear carriage glass, live capacity, smooth boarding, interruptible navigation and reduced motion');
