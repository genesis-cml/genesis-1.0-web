(()=>{
 const el=s=>document.querySelector(s),els=s=>document.querySelectorAll(s);
 const label=(selector,value)=>els(selector).forEach(n=>{if(n.textContent!==value)n.textContent=value});
 const items=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const band=el('.updates-band'),toggle=el('#update-switch'),ticker=el('#updates-track');
 const updates=ticker.parentElement;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let drag,settling,resumeTimer,skipTap=false;
 function releaseTicker(){
  clearTimeout(resumeTimer);cancelAnimationFrame(settling);
  drag=null;band.classList.remove('scrubbing');
 }
 function pauseBand(on){
  releaseTicker();
  band.classList.toggle('paused',on);
  toggle.setAttribute('aria-pressed',String(on));toggle.setAttribute('aria-label',on?'Resume updates':'Pause updates');
 }
 pauseBand(reduce.matches);
 reduce.addEventListener('change',()=>pauseBand(reduce.matches));
 toggle.onclick=()=>pauseBand(!band.classList.contains('paused'));
 updates.onclick=()=>{if(!skipTap)toggle.onclick();skipTap=false};
 // Use the existing seamless CSS loop as a scrubber. Seek its playhead
 // directly so a swipe never competes with a separate scroll offset.
 const wrap=(n,size)=>((n%size)+size)%size;
 function seekBulletin(state,x){
  state.animation.currentTime=wrap(x,state.width)*state.duration/state.width;
 }
 updates.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  releaseTicker();skipTap=false;
  const row=ticker.firstElementChild,animation=ticker.getAnimations()[0];
  if(!row||!animation)return;
  band.classList.add('scrubbing');
  const width=ticker.getBoundingClientRect().width/2;
  const duration=animation.effect.getTiming().duration;
  const start=wrap(animation.currentTime,duration)*width/duration;
  const left=row.getBoundingClientRect().left;
  // Split wide notices into overlapping reading positions on small screens.
  const stops=[],stride=updates.clientWidth*.8;
  for(const span of row.children){
   const box=span.getBoundingClientRect();
   const count=Math.ceil(box.width/Math.max(stride,1));
   for(let i=0;i<count;i++)stops.push(box.left-left-18+i*box.width/count);
  }
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start,width,duration,animation,stops,cycle:row.getBoundingClientRect().width};
  updates.setPointerCapture(e.pointerId);
 });
 updates.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
  if(!drag.moved){
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
   skipTap=true;
   if(Math.abs(dx)<Math.abs(dy)){releaseTicker();return}
   drag.moved=true;
  }
  seekBulletin(drag,drag.start+dx);
 });
 updates.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  const state=drag,dx=state.x-e.clientX;
  if(!state.moved&&Math.abs(dx)<7){releaseTicker();return}
  drag=null;skipTap=true;
  const position=state.start+dx;
  // A short flick advances one notice. For long text or a deliberate drag,
  // keep the reader's chosen position so every word stays reachable.
  let target=position;
  if(Math.abs(dx)>=22&&Math.abs(dx)<updates.clientWidth*.65){
   const direction=Math.sign(dx);
   const distances=state.stops.map(x=>wrap((x-state.start)*direction,state.cycle));
   const step=Math.min(...distances.filter(d=>d>24));
   if(Number.isFinite(step)&&step>Math.abs(dx))target=state.start+direction*step;
  }
  const began=performance.now();
  function settle(now){
   const t=reduce.matches||target===position?1:Math.min(1,Math.max(0,(now-began)/220));
   seekBulletin(state,position+(target-position)*(1-(1-t)**3));
   if(t<1)settling=requestAnimationFrame(settle);
   else resumeTimer=setTimeout(releaseTicker,2700);
  }
  settle(began);
 });
 function cancelSwipe(e){
  if(drag?.id===e.pointerId){skipTap=true;releaseTicker()}
 }
 updates.addEventListener('pointercancel',cancelSwipe);
 updates.addEventListener('lostpointercapture',cancelSwipe);
 addEventListener('pagehide',releaseTicker);
 function bulletins(notices){
  const messages=notices.map(n=>n.message);
  const key=JSON.stringify(messages);if(key===story)return;story=key;releaseTicker();ticker.replaceChildren();
  band.hidden=!messages.length;if(!messages.length)return;
  const row=document.createElement('div');row.append(...messages.map(m=>items('span',m)));
  ticker.replaceChildren(row);
  const repeat=Math.min(12,Math.ceil((window.innerWidth+400)/Math.max(row.offsetWidth,1)));
  for(let i=1;i<repeat;i++){const copy=row.cloneNode(true);copy.setAttribute('aria-hidden','true');ticker.append(copy)}
  ticker.style.setProperty('--run',ticker.offsetWidth/46+'s');
  for(const n of Array.from(ticker.children)){const copy=n.cloneNode(true);copy.setAttribute('aria-hidden','true');ticker.append(copy)}
  ticker.parentElement.scrollLeft=0;
  for(const animation of ticker.getAnimations())animation.currentTime=0;
 }
 function capacity(open){el('#register-button').hidden=!open}
 const roll=el('#roll'),state=el('#roll-state'),groups=el('#groups'),roster=el('#roster'),grid=el('#all-profiles');
 let selected=new URLSearchParams(location.search).get('crew'),people='',story='',version=0;
 const smallScreen=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 const picker=items('select','');picker.id='crew-picker';picker.hidden=true;picker.setAttribute('aria-label','Filter organisers');
 groups.after(picker);
 const filters=['All Crew','Faculty Committee','Technical and Dev','Media & Creative','Operations'];
 const profiles=crew=>crew.map(person=>{
  const category=({Faculty:filters[1],Technical:filters[2],'Media & creative':filters[3],'No group':''})[person.category]??person.category;
  return {...person,category};
 }).sort((a,b)=>Number(b.category===filters[1])-Number(a.category===filters[1]));
 // Faculty have a dedicated tab. Ungrouped and core student organisers
 // stay in All Crew even when they don't have a separate team filter.
 function membersFor(group,people){
  const members=people.filter(p=>group===filters[0]?p.category!==filters[1]:p.category===group);
  if(group==='Operations'){
   const lead=members.findIndex(p=>p.id==='sponsorship');
   if(lead>0)members.unshift(...members.splice(lead,1));
  }
  return members;
 }
 let category=filters[0],showAll=false,current=[],inSight=false,pinned='',scrollable=false,held=false;
 for(const name of filters)picker.add(new Option(name,name));
 picker.onchange=()=>{if(picker.value===filters[0])directory=!!window.CrewCircle;category=picker.value;selected='';showAll=false;renderCards()};
 smallScreen.addEventListener('change',()=>renderCards());
 const initials=name=>name.replace(/^Dr\.\s*/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase();
 function card(p,index){
  const node=items('article','');node.className='member';
  node.dataset.hue=({[filters[1]]:4,[filters[2]]:1,[filters[3]]:3,Operations:2})[p.category]||0;
  node.dataset.person=p.id;
  if(category===filters[0]){
   const seat=current.findIndex(member=>member.id===p.id)+1;
   const print=(seat-1)%18;
   node.dataset.art=String(print%6);
   node.dataset.series='abc'[Math.floor(print/6)];
   node.style.setProperty('--print-x',['.42%','50%','99.58%'][print%3]);
   node.style.setProperty('--print-y',print%6<3?'1%':'99%');
   node.dataset.number='G • '+String(seat).padStart(2,'0');
  }
  const engraving=items('div','');engraving.className='engraving';engraving.setAttribute('aria-hidden','true');
  const type=items('span',p.category);type.className='crew-tag';
  if(!p.category)type.classList.add('plain-stub');
  const face=items('div',initials(p.name));face.className='face';face.setAttribute('aria-hidden','true');
  if(p.photo){
   const img=document.createElement('img');img.alt='';img.src=p.photo;
   img.loading='lazy';img.onerror=()=>img.remove();face.append(img);
  }
  const info=items('div','');info.className='identity';info.append(items('h3',p.name),items('p',p.role));
  if(p.speciality)info.append(items('small',p.speciality));
  const rail=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(rail.namespaceURI,'use');
  use.setAttribute('href','#train');rail.setAttribute('aria-hidden','true');rail.append(use);
  type.prepend(rail);
  node.append(engraving,face,info,type);
  if(p.id===selected)node.classList.add('chosen');
  return node;
 }
 // Two short rows share one compositor animation. The duplicate is excluded
 // from the accessibility tree. Touch scrolling and hover never toggle playback.
 let glide,cycle=0,period=0,down=null,keyboard=false,started=false,stripGroup='';
 const page=document.documentElement;
 function crewActive(){
  if(document.hidden||held||reduce.matches||keyboard)return false;
  // Only the first arrival gates playback. Leave the compositor's clock
  // running across section changes so a return never rewinds the row.
  if(inSight&&page.dataset.stop==='crew'&&!page.classList.contains('opening'))started=true;
  return started;
 }
 function schedule(){
  if(!glide)return;
  if(crewActive()){
   if(glide.playState!=='running')glide.play();
  }else if(glide.playState==='running')glide.pause();
 }
 function seek(time){
  if(glide)glide.currentTime=((time%period)+period)%period;
 }
 function hold(on,id=''){
  held=on;pinned=on?id:'';
  if(glide&&smallScreen.matches)state.textContent=roll.firstElementChild.childElementCount+' crew · Tap to '+(on?'resume':'pause');
  for(const b of roll.querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(pinned===b.parentElement.dataset.person));
   b.setAttribute('aria-label',(on?'Resume scrolling from ':'Pause on ')+Array.from(b.parentElement.querySelector('.identity').children,part=>part.textContent).join(', '));
  }
  schedule();
 }
 roster.addEventListener('pointerdown',e=>{
  keyboard=false;down={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false,prior:e.clientX};
 },{passive:true});
 roster.addEventListener('pointermove',e=>{
  if(!glide||down?.id!==e.pointerId||!e.buttons)return;
  const dx=e.clientX-down.x,dy=e.clientY-down.y;
  if(Math.hypot(dx,dy)>8)down.drag=true;
  if(down.drag&&Math.abs(dx)>Math.abs(dy)){
   seek(glide.currentTime+(down.prior-e.clientX)*period/cycle);
   down.prior=e.clientX;
  }
 },{passive:true});
 roster.addEventListener('pointercancel',()=>{if(down)down.drag=true},{passive:true});
 roster.addEventListener('click',e=>{
  const button=e.target.closest('.hold-card');
  if(!glide||!button||e.detail&&down?.drag)return;
  const id=button.parentElement.dataset.person;
  keyboard=false;hold(!held,id);
 });
 function reveal(button){
  roster.scrollLeft=0;
  const cells=roll.firstElementChild.children;
  const index=Array.prototype.indexOf.call(cells,button.parentElement);
  if(index>=0)seek(index*period/cells.length);
 }
 roster.addEventListener('keydown',e=>{
  if(!glide||!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();keyboard=true;schedule();
  const cells=roll.firstElementChild.children;
  const i=Array.prototype.indexOf.call(cells,e.target.closest('.member'));
  const next=cells[(Math.max(0,i)+(e.key==='ArrowLeft'?-1:1)+cells.length)%cells.length];
  next.querySelector('button').focus({preventScroll:true});
 });
 roster.addEventListener('focusin',e=>{
  if(glide&&e.target.matches('.hold-card:focus-visible')&&!down){
   keyboard=true;schedule();reveal(e.target);
  }
 });
 roster.addEventListener('focusout',e=>{
  if(!roster.contains(e.relatedTarget)){keyboard=false;schedule()}
 });
 document.addEventListener('keydown',()=>{down=null},true);
 // Keep the first faculty card in place on page load, intro and fast jumps.
 new IntersectionObserver(entries=>{
  const view=entries[entries.length-1];
  inSight=view.isIntersecting&&view.intersectionRatio>=.5;
  schedule();
 },{threshold:[0,.5]}).observe(roster);
 new MutationObserver(schedule).observe(page,{attributeFilter:['data-stop','class']});
 document.addEventListener('visibilitychange',schedule);
 let directory=!!window.CrewCircle;
 const strip=items('button','Card strip');strip.type='button';strip.hidden=true;strip.className='under';
 grid.before(strip);
 strip.onclick=()=>{directory=!directory;selected='';showAll=false;renderCards()};
 function renderCards(){
  if(!people)return;
  window.CrewCircle?.stop?.();
  // Reflow (including phone rotation) can change the cycle length.
  const sameStrip=glide&&stripGroup===category;
  const progress=sameStrip&&started?(glide.currentTime%period)/period:null;
  const keepPaused=sameStrip&&held;
  glide?.cancel();glide=null;keyboard=false;
  const cards=membersFor(category,current);
  for(const b of groups.children)b.setAttribute('aria-pressed',String(category===b.textContent));
  const compact=smallScreen.matches;
  picker.value=category;picker.hidden=!current.length;
  const department=category!==filters[0];
  const circle=!!(!department&&directory&&!showAll&&!selected&&cards.length);
  roster.classList.toggle('group-view',department);
  roster.classList.toggle('circle-view',circle);
  strip.hidden=department||reduce.matches||cards.length<2||showAll||!!selected||!window.CrewCircle;
  strip.textContent=directory?'Card strip':'Crew circle';
  if(circle){
   roster.classList.remove('moving-strip','as-grid');roster.hidden=false;roster.scrollLeft=0;
   grid.hidden=false;grid.textContent=compact?'View list':'View as grid';grid.setAttribute('aria-pressed','false');
   state.textContent=cards.length+(cards.length===1?' organiser':' organisers');
   window.CrewCircle(roll,cards,initials,src=>src);return;
  }
  const row=items('div','');row.className='crew-row';row.append(...cards.map(card));roll.replaceChildren(row);
  const canGlide=!reduce.matches&&typeof Animation==='function'&&typeof KeyframeEffect==='function';
  const listMode=showAll||!!selected||!canGlide;
  grid.hidden=directory?!cards.length:cards.length<2||!canGlide;
  grid.setAttribute('aria-pressed',String(listMode));
  grid.textContent=listMode?(!department&&directory?'Crew circle':'View as strip'):compact?'View list':'View as grid';
  roster.classList.toggle('as-grid',listMode);
  state.textContent=cards.length?(department?cards.length+' of '+current.length+' roles':cards.length+' organisers'):'Crew reveal coming soon.';
  roster.hidden=!cards.length;
  roster.classList.toggle('moving-strip',!listMode&&cards.length>1);
  roster.scrollLeft=0;
  scrollable=!listMode&&cards.length>1&&row.scrollWidth>roster.clientWidth+1;
  roster.tabIndex=-1;
  if(scrollable&&roster.classList.contains('moving-strip')){
   for(const member of row.children){
    const b=items('button','');b.className='hold-card';b.type='button';
    member.append(b);
   }
   const copy=row.cloneNode(true);copy.setAttribute('aria-hidden','true');
   for(const b of copy.querySelectorAll('button'))b.tabIndex=-1;
   for(const img of copy.querySelectorAll('img'))img.onerror=()=>img.remove();
   const first=row.firstElementChild.getBoundingClientRect(),second=row.children[1].getBoundingClientRect();
   cycle=(second.left-first.left)*cards.length;
   row.style.marginInlineEnd=(cycle-row.getBoundingClientRect().width)+'px';
   roll.append(copy);
   const pixelsPerSecond=2*Math.max(14,Math.min(34,first.width/5.6));
   period=1000*cycle/pixelsPerSecond;
   // Element.animate auto-plays even when the row is off screen. Construct
   // a paused timeline and let schedule() be the sole place that starts it.
   const frames=[{transform:'translate3d(0,0,0)'},{transform:'translate3d(-'+cycle+'px,0,0)'}];
   glide=new Animation(new KeyframeEffect(roll,frames,{duration:period,iterations:Infinity,easing:'linear'}),document.timeline);
   // Start the first name just inside the fade. The preceding ticket stays
   // in the transparent edge until the strip completes its first loop.
   const inset=Math.min(135,roster.clientWidth*.088);
   stripGroup=category;
   seek(progress===null?-inset*period/cycle:progress*period);
  }else roster.classList.remove('moving-strip');
  hold(!!(keepPaused&&glide),pinned);
  if(department)state.textContent=cards.length+' of '+current.length+' roles';
 }

 let lastWidth;
 new ResizeObserver(()=>{const width=roster.clientWidth;if(width&&width!==lastWidth){
  const focus=roll.querySelector(':focus')?.parentElement.dataset.person;
  const id=pinned;lastWidth=width;renderCards();
  if(focus||id)Array.from(roll.querySelectorAll('.member')).find(n=>n.dataset.person===(focus||id))?.querySelector('button')?.focus({preventScroll:true});
 }}).observe(roster);
 reduce.addEventListener('change',renderCards);
 grid.onclick=()=>{const old=showAll||!!selected;selected='';showAll=!old;renderCards()};
 // Single stroke pictograms keep the filter labels compact on phones.
 const signs=[
  'M3 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1 M13 7.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 0 1 7 0 M16 4.3a3.5 3.5 0 0 1 0 6.5 M17.5 14.3q4 1 4 5.7',
  'M1.5 9 12 3.7 22.5 9 12 14.3Z M5.5 11.3V17q6.5 5.2 13 0v-5.7 M22 9v8',
  'M7 6 1 12l6 6M17 6l6 6-6 6M14.5 3l-5 18',
  'M12 19 3 21l2-9L15 5l4 4Z M14.5 4.5l3-3 5 5-3 3 M4 20l6-6 M13 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M16.8 7.2l-3 6.6-6.6 3 3-6.6Z M12 12h.01'
 ];
 function sign(index){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',signs[index]);svg.append(path);return svg;
 }
 function renderCrew(crew){
  const key=JSON.stringify(crew);if(key===people)return;
  const first=!people;people=key;current=profiles(crew);
  
  const target=current.find(p=>p.id===selected);
  if(!target)selected='';
  else category=target.category===filters[1]?filters[1]:filters[0];
  groups.replaceChildren();groups.hidden=!crew.length;
  function populated(group){return membersFor(group,current).length>0}
  if(!populated(category))category=filters.find(populated)||filters[0];
  for(const opt of picker.options)opt.disabled=opt.hidden=!populated(opt.value);
  for(const [index,group] of filters.entries()){
   if(!populated(group))continue;
   const b=items('button','');b.append(sign(index),items('span',group));b.setAttribute('aria-controls','roster');
   b.onclick=()=>{if(group===filters[0])directory=!!window.CrewCircle;category=group;selected='';showAll=false;renderCards()};groups.append(b);
  }
  renderCards();lastWidth=roster.clientWidth;window.dispatchEvent(new Event('resize'));
  // The roster has a different height once profiles and fonts are ready.
  // Re-align links below it, unless a visitor has already started navigating.
  const anchor=location.hash;
  if(first&&['#crew','#partners','#enquiry','#faq','#registration','#contact','#support'].includes(anchor)){
   const before=scrollY;
   document.fonts.ready.then(()=>{
    if(location.hash!==anchor||Math.abs(scrollY-before)>innerHeight*.92&&before>0)return;
    if(anchor==='#crew'&&selected&&el('#roll .chosen'))el('#roll .chosen').scrollIntoView({block:'center',behavior:'instant'});
    else el(anchor)?.scrollIntoView({block:'start',behavior:'instant'});
   });
  }
 }


 const faculty=[
  {id:'faculty-hod',name:'Dr. Chandramma R',role:'Head of Department'},
  {id:'faculty-convener',name:'Jagadeesh B N',role:'Faculty Convener'},
  {id:'faculty-co-convener',name:'Jayashri Badiger',role:'Faculty Co-Convener'}
 ];
 const crew=[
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


 // Observe Home even when every update is hidden so the next publication can restore the band.
 let homeVisible=false,fetching=false,updateTimer,nextUpdate=0,urgent=false;
 async function refreshUpdates(force=false){
  if(force===true)urgent=true;
  clearTimeout(updateTimer);
  if(!homeVisible||document.hidden||fetching)return;
  const delay=nextUpdate-Date.now();
  if(!urgent&&delay>0){updateTimer=setTimeout(refreshUpdates,delay);return}
  const fresh=urgent;
  urgent=false;fetching=true;
  try{
   const response=await fetch(fresh?'/api/updates?fresh=1':'/api/updates',{
    cache:fresh?'no-store':'default',signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw Error();
   const {notices}=await response.json();
   bulletins(notices);
   nextUpdate=Date.now()+300000;
  }catch{
   if(!story)bulletins([]);
   nextUpdate=Date.now()+60000;
  }finally{
   fetching=false;
   if(homeVisible&&!document.hidden)updateTimer=setTimeout(refreshUpdates,urgent?0:Math.max(0,nextUpdate-Date.now()));
  }
 }
 new IntersectionObserver(([entry])=>{
  homeVisible=entry.isIntersecting;
  refreshUpdates();
 }).observe(el('#home'));
 document.addEventListener('visibilitychange',refreshUpdates);
 window.addEventListener('genesisrefresh',()=>refreshUpdates(true));
 renderCrew(crew);
})();
