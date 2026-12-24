// Dependency-free checks for the presentation layer. No database writes.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';

const text=file=>readFileSync(file,'utf8');
const html=text('homepage.html');
assert.ok(html.includes('<title>GENESIS 1.0 · GAT Bengaluru</title>'));
const scripts=['journey','motion','coast','crew','daylight','traveller','weather','glazing','railway','domains','pointer','station'];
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
assert.match(html,/<a class="compact" aria-label="Team dashboard" href="\/desk">/);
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
assert.equal(shown.filter(p=>p.name==='Vikas').length,2);
assert.equal(shown[3].category,'');
assert.equal(shown.find(p=>p.name==='Varshith').role,'Technical Head');
assert.equal(shown.find(p=>p.name==='Vinay').role,'Media Head');
assert.deepEqual(Array.from(shown.filter(p=>p.role==='Media Co-Head'),p=>[p.name,p.speciality]),[
 ['Pavan K','Photography & Videography'],['Hemanth Kumar','Social Media & Content']
]);
assert.deepEqual(Array.from(shown.filter(p=>p.role==='Technical Co-Head'),p=>p.name),['Vikas','Vinnavan']);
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
