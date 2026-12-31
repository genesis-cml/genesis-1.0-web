'use strict';
const q=s=>document.querySelector(s), qa=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement, header=q('header'), menu=q('#menu'), nav=q('#nav'), main=q('main');
const low=matchMedia('(prefers-reduced-motion:reduce)'), mouse=matchMedia('(pointer:fine) and (hover:hover)');
const mobile=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
const bound=(n,a,b)=>Math.max(a,Math.min(n,b));
let still=low.matches,opening=false,resetIntro;
const dawn=q('.dawn'), logo=q('header .brand');
// Move the permanent header artwork. The two full-resolution crops stay
// stacked until mid-flight, then ease into their natural positions in the bar.
function positionMark(){
 if(!opening)return;
 const start=dawn.getBoundingClientRect(),dock=logo.getBoundingClientRect();
 if(!start.width||!dock.width)return;
 const firstX=start.left+start.width/2,firstY=start.top+start.height/2;
 const midX=firstX*.54+(dock.left+dock.width/2)*.46;
 const midY=firstY*.44+(dock.top+dock.height/2)*.56;
 const bounds=Array.from(logo.children,slot=>slot.getBoundingClientRect());
 for(const [index,end] of bounds.entries()){
  const layer=logo.children[index].firstElementChild;
  const width=end.width*(index===0?1.4:1.08);
  const endX=end.left+end.width/2,endY=end.top+end.height/2;
  const baseline=Number.parseFloat(getComputedStyle(layer).getPropertyValue('--plate-center'));
  const offset=width*2/3*(.5-baseline/100);
  const pose=(x,y,w)=>'translate3d('+(x-endX)+'px,'+(y-endY)+'px,0) scale('+w/start.width+')';
  layer.style.setProperty('--land',pose(endX,endY+offset,width));
  layer.style.setProperty('--takeoff',pose(firstX,firstY,start.width));
  layer.style.setProperty('--halfway',pose(midX,midY,start.width*.62));
 }
}
// The station background is an empty platform until the first composed frame.
const platformPainted=new Promise(resolve=>document.addEventListener('platformpainted',resolve,{once:true}));
let travelling=false;
async function travel(){
 if(!opening||travelling)return;
 travelling=true;
 clearTimeout(resetIntro);
 if(scrollY<innerHeight){
  // A failed image must never block navigation.
  await Promise.race([platformPainted,new Promise(resolve=>setTimeout(resolve,1800))]);
  if(!opening)return;
 }
 positionMark();
 if(scrollY<innerHeight&&!low.matches){
  root.classList.add('writing');
  // Header docking ends at 1.6 s. The last stroke crosses the links at 2.18 s.
  const release=()=>root.classList.remove('writing');
  setTimeout(release,2240);
 }
 root.classList.add('docking');
 resetIntro=setTimeout(finishIntro,1950);
}
function startIntro(){
 if(low.matches||still){finishIntro();return}
 opening=true;
 q('#intro').addEventListener('click',()=>{root.classList.remove('writing');finishIntro()},{once:true});
 positionMark();
 addEventListener('resize',positionMark);
 [header,main,q('.journey-bar'),q('.skip')].forEach(el=>el.inert=true);
 clearTimeout(window.introFallback);
 // Wait for the original artwork to assemble before starting a fresh clock
 // for the trip. Delayed script execution must not shorten the journey.
 resetIntro=setTimeout(travel,1800);
 const gleam=q('.gloss');
 gleam.addEventListener('animationend',travel,{once:true});
 if(gleam.getAnimations?.().some(a=>a.playState==='finished'))travel();
}
function finishIntro(){
 removeEventListener('resize',positionMark);
 opening=false;clearTimeout(resetIntro);
 root.classList.remove('opening','docking');
 [header,main,q('.journey-bar'),q('.skip')].forEach(el=>el.inert=false);
 request();
}
logo.addEventListener('animationend',e=>{if(e.animationName==='arrive-at-header')finishIntro()});
function menuState(on,focus=false){
 if(header.classList.contains('open')===on)return;
 header.classList.toggle('open',on);
 menu.setAttribute('aria-expanded',on);
 menu.setAttribute('aria-label',on?'Close menu':'Open menu');
 if(on)nav.querySelector('a').focus({preventScroll:true});
 else if(focus)menu.focus({preventScroll:true});
}
matchMedia('(max-width:1060px)').addEventListener('change',()=>menuState(false));
menu.onclick=()=>menuState(!header.classList.contains('open'),true);
document.addEventListener('keydown',e=>{
 if(opening&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key))finishIntro();
 if(e.key==='Escape'){
  if(opening)finishIntro();
  else if(header.classList.contains('open'))menuState(false,true);
 }
});
document.addEventListener('focusin',e=>{if(!header.contains(e.target))menuState(false)});
document.addEventListener('click',e=>{
 const anchor=e.target.closest('a[href^="#"]');
 if(anchor||!header.contains(e.target))menuState(false);
 if(!anchor||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const to=document.getElementById(anchor.hash.slice(1));if(!to)return;
 e.preventDefault();
 if(location.hash!==anchor.hash)history.pushState(null,'',anchor.hash);
 cancelTrip();
 const fromAbout=to===domains&&root.dataset.stop==='about';
 const fromStation=to===about&&root.dataset.stop==='home';
 if(!still&&(anchor.dataset.travel||fromAbout||fromStation)){
  rideTo(to,to===domains?2080:1930);return;
 }
 to.focus({preventScroll:true});
 if(to===form){form.elements.namedItem("name").focus({preventScroll:true});if(form.getBoundingClientRect().bottom>innerHeight-65)form.scrollIntoView({block:"start",behavior:still?"instant":"smooth"});return}
 const offset=to.getBoundingClientRect().top-(['sponsors','hosts','support'].includes(to.id)?header.offsetHeight:0);
 visitStop(scrollY+offset);
});
const form=q('#enquiry'), draft=q('#draft');
form.addEventListener('input',e=>{e.target.setCustomValidity('');draft.style.color='';draft.textContent='We’ll send your enquiry directly to the GENESIS team.'});
form.onsubmit=async e=>{
 e.preventDefault();
 for(const inp of form.querySelectorAll('[required]')){
  if(!inp.value.trim()){inp.setCustomValidity('Please fill in this field.');inp.reportValidity();return}
 }
 const data=Object.fromEntries(new FormData(form));
 const btn=form.querySelector('button[type=submit]'),label=btn.querySelector('span'),old=label.innerHTML;
 btn.disabled=true;label.textContent='Sending…';
 try{
  const res=await fetch('/api/partner',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const out=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(out.error||'Could not send enquiry.');
  form.reset();
  draft.style.color='#8be28b';
  draft.innerHTML=out.emailed
   ?'<strong>✓ Enquiry sent!</strong> Your message has been emailed directly to the GENESIS team.'
   :'<strong>✓ Enquiry sent!</strong> Your enquiry has been received by the GENESIS team.';
  label.textContent='✓ Sent';
  setTimeout(()=>{if(!btn.disabled)label.innerHTML=old},3000);
 }catch(err){
  draft.style.color='#ff9b9b';
  draft.textContent=err.message||'Could not send enquiry. You can also email genesis.cml@gat.ac.in.';
 }finally{
  btn.disabled=false;if(label.textContent==='Sending…')label.innerHTML=old;
 }
};

const cam=q('#camera'),sections=qa('main section'),links=qa('header a,.route a');
const [platform,rider,table,world,midnight,arrival]=qa('.view');
const carriage=q('#carriage'),entry=q('#entry'),transfer=q('#transfer'),pass=transfer.querySelector('svg');
const vista=q('#prize-vista'),tint=q('.tint');
const about=q('#about'),domains=q('#domains'),boarding=q('#boarding'),crossing=q('#crossing'),route=q('.route');
const tracks=qa('.tracks button'),panes=qa('[role=tabpanel]'),topics=['software','intelligence','security'];
const domainSelect=q('#application select');
function choose(n,focus=false,remember=false){
 root.dataset.domain=topics[n];
 for(const [i,b] of tracks.entries()){
  b.setAttribute('aria-selected',i===n);b.tabIndex=i===n?0:-1;
  panes[i].hidden=n!==i;

 }
 if(focus)tracks[n].focus({preventScroll:true});
 if(domainSelect&&remember){
  if(domainSelect.dataset.manual!=='yes')domainSelect.selectedIndex=n+1;
  rememberDomain(domainSelect.value);
 }
}
function rememberDomain(value){
 try{if(value)sessionStorage.setItem('genesis.domain',value);else sessionStorage.removeItem('genesis.domain')}catch{}
}
domainSelect?.addEventListener('change',e=>{e.target.dataset.manual='yes';rememberDomain(e.target.value)});
tracks.forEach((b,i)=>{
 b.onclick=()=>choose(i,false,true);
 b.onkeydown=e=>{
  const n={ArrowDown:(i+1)%3,ArrowRight:(i+1)%3,ArrowUp:(i+2)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
  if(n!==undefined){e.preventDefault();choose(n,true,true)}
 }
});
choose(0);
let ticket=0,cut=null;
// Keep the train ride between adjacent stops. For a long jump, dissolve
// directly into the destination without flashing the intervening artwork.
function visitStop(address){
 const far=Math.abs(address-scrollY)>innerHeight*1.8;
 if(still||!far||document.hidden||!document.startViewTransition){
  window.scrollTo({top:address,behavior:still||far?'instant':'smooth'});return;
 }
 root.classList.add('changing-stop');
 const trip=document.startViewTransition(()=>{
  if(cut!==trip)return;
  window.scrollTo({top:address,behavior:'instant'});
  scrollYNow=scrollY;velocity=0;
  updateChapters(scrollYNow);journey(scrollYNow);
  document.dispatchEvent(new Event('stoparrived'));
 });
 cut=trip;
 trip.finished.finally(()=>{
  if(cut===trip){cut=null;root.classList.remove('changing-stop')}
 });
}
function cancelTrip(){
 cancelAnimationFrame(ticket);ticket=0;
 if(cut){cut.skipTransition();cut=null;root.classList.remove('changing-stop')}
}
function rideTo(el,duration){
 const initial=scrollY,destination=el.offsetTop;let start;
 
 function travel(t){
  start??=t;
  const p=bound((t-start)/duration,0,1);
  // Accelerate and brake over the first and last fifth, with a steady middle.
  const cruise=p<.2?p*p/.32:p>.8?1-(1-p)*(1-p)/.32:(p-.1)/.8;
  const top=initial+(destination-initial)*cruise;
  window.scrollTo({top,behavior:"instant"});
  if(p<1){ticket=requestAnimationFrame(travel)}
  else{el.focus({preventScroll:true});ticket=0}
 }
 ticket=requestAnimationFrame(travel);
}
// Only explicit navigation or manual scrolling should interrupt the trip.
for(const ev of ['wheel','touchmove','popstate'])window.addEventListener(ev,cancelTrip,{passive:true});
window.addEventListener('keydown',e=>{
 if(['Escape','Tab','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))cancelTrip();
});
let w,h,lastTime=0,scrollYNow=scrollY,frame,dirty=true,hot=-1,velocity=0,depth=0;
let sx=0,sy=0,vx=0,vy=0,tx=0,ty=0,drift=false;
const inkPanel=q('#sumi'),hostPanel=q('#hosts');
let hostStart=0,hostEnd=0;
let inkHeight=1,inkSpace=0,inkTop=0;
let sectionEnds=[],wrapBounds=[],maxScroll=1;
let seat,stops=[],boardingTop=0,boardingEnd=0,openingTop=0,openingEnd=0,prizeTop=0,prizeBottom=0;
new MutationObserver(()=>layout()).observe(root,{attributeFilter:['data-theme']});
function layout(){
 w=cam.clientWidth;h=cam.clientHeight;
 const phone=mobile.matches,ratio=1672/941;
 for(const [view,pivot] of [[platform,.805],[rider,.761],[table,.5],[world,.795],[midnight,.846],[arrival,.74]]){
  let height=phone&&view!==table&&view!==midnight?Math.max(w/ratio,h*((view===rider||view===world||view===arrival) ? .57 : .67)):Math.max(w/ratio,h);
  let width=height*ratio;
  let x=phone?bound((w*.59-width*pivot),w-width,0):(w-width)*(view===table?.5:.92);
  let top=phone&&view!==table&&view!==midnight?0:(h-height)*.52;
  if(view===world){width=w;height=phone?Math.max(215,h*.37):h;top=0;x=0}
  if(phone&&view===platform){
   height=Math.max(w/ratio,Math.min(h*.592,(h-74)*.76));width=height*ratio;
   x=bound(w*.53-width*.756,w-width,0);
   top=-height*.036;
  }
  // Protect a fixed text column plus camera bleed at every aspect ratio.
  // Both palettes stop before their leading edge reaches that line.
  if(view===platform&&!phone){
   x=bound(Math.min(w*.752-width*.74,w*.933-width*.848),w-width,0);
   // Keep the platform under the traveller and preserve a strip of sky on wide monitors.
   if(w/h>1.82) top=(h-height)*.74;
  }
  if(view===platform){
   const scale=width/1672;
   root.style.setProperty('--cab-left',x+scale*(phone?1098:1056)+'px');
   root.style.setProperty('--cab-top',top+scale*424+'px');
   root.style.setProperty('--cab-width',scale*(phone?280:324)+'px');
   root.style.setProperty('--cab-height',scale*257+'px');
  }
  if(view===arrival){
   // Keep the wheels clear of the registration form at every aspect ratio.
   const stacked=phone||w<=800;
   height=Math.max(w/ratio,h*(stacked?.545:1.105));width=height*ratio;
   top=(stacked?.397:.813)*h-height*.744;
   x=bound(w*(stacked?.68:.84)-width*.838,w-width,0);
  }
  if(view===rider)seat={x,top,width,height};
  if(view===midnight&&phone){
   cam.style.setProperty('--crew-offset',x+'px '+top+'px');
   cam.style.setProperty('--crew-size',width+'px '+height+'px');
  }
  Object.assign(view.style,{width:width+'px',height:height+'px',top:top+'px',left:x+'px'});
 }
 measureStops();
}
// Opening an answer changes the document height, not the size of the
// stage. Keep those reads separate from camera sizing and image crops.
function measureStops(){
 const phone=mobile.matches;
 hostStart=hostPanel.offsetTop-header.offsetHeight;
 hostEnd=hostPanel.offsetTop+hostPanel.offsetHeight;
 stops=sections.map(el=>el.offsetTop);
 sectionEnds=sections.map((el,i)=>stops[i]+el.offsetHeight);
 wrapBounds=sections.map(el=>{
  const rect=el.querySelector('.wrap').getBoundingClientRect();
  return {top:rect.top+scrollY,bottom:rect.bottom+scrollY};
 });
 maxScroll=Math.max(1,document.documentElement.scrollHeight-h);
 if(phone){
  inkHeight=Math.max(1,inkPanel.offsetHeight);
  inkTop=inkPanel.offsetTop-inkHeight*.5;
  inkSpace=Math.max(0,wrapBounds[1].top-stops[1]-inkTop-inkHeight-30);
 }
 // Leave the action usable when a browser centers it for keyboard or touch access.
 const readableUntil=section=>section.querySelector('.actions').getBoundingClientRect().bottom+scrollY-h*.5;
 boardingTop=Math.max(0,boarding.offsetTop-h*.76,readableUntil(sections[0]));
 boardingEnd=about.offsetTop;
 openingTop=Math.max(about.offsetTop,crossing.offsetTop-h,readableUntil(about));
 openingEnd=domains.offsetTop;
 prizeTop=stops[3];prizeBottom=stops[4];
 dirty=true;request();
}
const mix=(a,b,t)=>a+(b-a)*t;
function range(a,b,t){
 const f=bound((t-a)/(b-a),0,1);return f*f*(3-2*f)
}
function alpha(el,amount){
 const a=String(+amount.toFixed(4)); if(el.style.opacity!==a)el.style.opacity=a;
}
function journey(y){
 let board=bound((y-boardingTop)/Math.max(1,boardingEnd-boardingTop),0,1);
 let open=bound((y-openingTop)/Math.max(1,openingEnd-openingTop),0,1);
 let near=range(stops[3]+h*.12,stops[4]-.06*h,y);
 let morning=range(stops[sections.length-2]-.85*h,stops[sections.length-2]+.13*h,y);
 if(still){
  board=Number(y+h*.5>=boardingEnd);open=Number(y+h*.5>=openingEnd);
  near=Number(y+h*.5>=stops[4]);morning=Number(y+h*.5>=stops[sections.length-2]);
 }
 // Establish the interior before the transparent leaves separate.
 const arriving=range(.085,.235,board);
 const doors=.018*range(.34,.41,board)+.982*range(.41,.81,board);
 const onBoard=board>.07&&board<.94;
 entry.style.display=onBoard?'block':'none';
 if(onBoard){
  alpha(entry,arriving*(1-range(.78,.94,board)));
  carriage.style.transform='scale('+(1+.045*arriving+.87*range(.62,.95,board))+')';
 }
 // Move the transfer ticket into focus while the cabin changes behind it.
 const phone=mobile.matches&&!still;
 // Phones have room for one focal point. Let the ticket settle, then
 // clear the full ticket before dropping the cloth over the window.
 const lift=phone?range(.025,.265,open):range(.045,.36,open);
 const away=phone?range(.53,.72,open):range(.60,.94,open);
 const show=lift*(1-away);
 if(transfer.hidden!==(show===0)) transfer.hidden=show===0;
 if(show>0){
  alpha(transfer,show);
  const delta=open-(phone?.40:.48);
  pass.style.transform='perspective(1050px) translate3d('+(-delta*7)+'%,'+
   (58*(1-lift)-65*away-delta*33)+'%,0) rotateX('+((1-lift)*18-away*10)+
   'deg) rotateZ('+(-3+delta*18)+'deg) scale('+(.85+show*.15)+')';
 }
 TrainRide.position(doors,open);
 const panorama=range(.32,.64,open);
 const prizes=still?Number(y+h*.5>=prizeTop&&y+h*.5<prizeBottom):
  range(prizeTop-h*.81,prizeTop-h*.04,y)*(1-range(prizeBottom-h*.88,prizeBottom-h*.12,y));
 const art=range(.63,.99,open)*(1-range(prizeTop-h*.96,prizeTop-h*.35,y));
 alpha(platform,arriving<1?1:0);
 alpha(rider,arriving*Number(panorama<1));
 alpha(table,panorama);
 alpha(world,art);
 alpha(vista,prizes);
 alpha(midnight,near);
 alpha(arrival,morning);
 window.Scenery?.seek(y,stops,h,still,board,prizes,y>=hostStart&&y+h<=hostEnd+1);
 platform.style.transform='scale('+(1+.15*arriving)+')';
 platform.style.transformOrigin='78% 54%';
 // The passenger view starts behind the two transparent panes and
 // settles back to normal reading distance as the leaves open.
 const enter=range(.46,.95,board);
 const zoom=1.26*Math.max(w/(1672/941),h)/seat.height;
 const finalScale=1.025+.047*range(.025,.58,open);
 const left=mix(w*.5-seat.width*zoom*.594-seat.x,seat.width*.65*(1-finalScale),enter);
 const top=mix(h*.5-seat.height*zoom*.50-seat.top,seat.height*.45*(1-finalScale),enter);
 rider.style.transformOrigin='0 0';
 rider.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+mix(zoom,finalScale,enter)+')';
 table.style.transform='scale('+(1+.065*(1-range(.5,.95,open)))+')';
 table.style.transformOrigin='65% 40%';
 world.style.setProperty('--focus',art.toFixed(3));
 const passage=range(.012,.17,board)*(1-range(.79,.98,board));
 const passage2=range(.025,.25,open)*(1-range(.695,.97,open));
 const fade=Math.max(passage,passage2);
 tint.style.opacity=1-fade;
 // About can enter the viewport before boarding starts on short displays.
 // Keep the whole page behind the doors until their leaves separate.
 // Let the painting linger just under the header as the first swipe ends.
 // Use only the space above the presenter credits, including on short phones.
 if(phone){
  const shift=bound(y-boardingEnd+68-inkTop,0,inkSpace+inkHeight*.31);
  const scale=1-Math.max(0,shift-inkSpace)/inkHeight;
  inkPanel.style.transform='translateY('+shift.toFixed(2)+'px) scale('+scale.toFixed(4)+')';
 }else if(inkPanel.style.transform)inkPanel.style.transform='';
 const page=still?1:(phone?range(.708,.865,board):range(.79,.98,board))*(1-range(.025,.25,open));
 alpha(about,page);
 about.style.pointerEvents=page<.2?'none':'';
 // A little hysteresis protects the brush stroke from mobile toolbar reflow.
 const inkAt=phone?(about.hasAttribute('data-ink-ready')?.72:.765):.94;
 about.toggleAttribute('data-ink-ready',board>=inkAt&&open<.25);
 alpha(sections[0],1-fade);
 sections[0].style.pointerEvents=fade>.8?'none':'';
 // The native hash offset lands just short of openingEnd on small screens.
 const domainPage=phone?range(.695,.86,open):1-fade;
 alpha(domains,domainPage);
 domains.style.pointerEvents=domainPage<.2?'none':'';
 const curtains=phone?range(.725,.885,open):1;
 const entryValue=curtains.toFixed(4);
 if(domains.style.getPropertyValue('--curtain-entry')!==entryValue)domains.style.setProperty('--curtain-entry',entryValue);
 domains.toggleAttribute('data-await-ticket',phone&&curtains===0);
 let index=0;while(index<stops.length-1&&y>=stops[index+1]-1)index++;
 const f=index===stops.length-1?0:bound((y-stops[index])/(stops[index+1]-stops[index]),0,1);
 const v=(index+f)/(stops.length-1)*100;
 route.style.setProperty('--track',v+'%');route.style.setProperty('--route',v*(1-1/stops.length)+'%');
}
let hotTracks=false;
function updateChapters(y){
 let nearest=0,dim=0,dist=1e7;
 const centre=y+h*.5;
 for(const [i,sec] of sections.entries()){
  const top=stops[i],bt=sectionEnds[i];
  const gap=Math.max(top-centre,centre-bt,0);
  if(gap<dist){nearest=i;dist=gap}
  const strength=bound(Math.min((bt-centre)/(h*.86)+.5,(centre-top)/(h*.86)+.5),0,1);
  dim+=Number(sec.dataset.dim)*strength*strength*(3-2*strength);
 }
 if(hot!==nearest){
  if(sections[nearest]===domains&&!still&&!hotTracks&&tracks[0].animate){
   hotTracks=true;
   tracks.forEach((button,i)=>button.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:480,delay:i*80,fill:'backwards',easing:'cubic-bezier(.18,.7,.25,1)'}));
  }
  root.dataset.stop=sections[nearest].id;
  hot=nearest;
  for(const item of links){
   if(item.hash==='#'+sections[nearest].id)item.setAttribute('aria-current','location');else item.removeAttribute('aria-current')
  }
 }
 header.classList.toggle('shade',y>32);
 root.classList.toggle('beyond-platform',y>h*.085);
 const last=wrapBounds[nearest];
 const blocked=last.bottom-y>h-76 && last.top-y<h-16;
 q('.journey-bar').classList.toggle('covered',blocked && nearest!==0);
 tint.style.setProperty('--dim',Math.min(.62,dim).toFixed(3));
 header.style.setProperty('--progress',bound(y/maxScroll,0,1));
}
function request(){if(!frame&&!document.hidden)frame=requestAnimationFrame(paint)}
function paint(t){
 frame=0;
 const dt=Math.min(1.6,Math.max(.15,(t-lastTime)/16.667||1));lastTime=t;
 const y=Math.max(0,scrollY);
 if(dirty){updateChapters(y);journey(y);dirty=false}
 if(still)return;
 const v=bound((y-scrollYNow)/Math.max(h,1),-.08,.08);
 velocity+=(v-velocity)*(1-Math.pow(.84,dt));
 scrollYNow=y;
 depth=y/Math.max(h,1);
 // Damped spring in screen coordinates. Clamp camera travel within the bleed.
 vx=(vx+(tx-sx)*.032*dt)*Math.pow(.824,dt);
 vy=(vy+(ty-sy)*.032*dt)*Math.pow(.824,dt);
 sx=bound(sx+vx*dt,-1.28,1.28);sy=bound(sy+vy*dt,-1.28,1.28);
 const wash=1-Math.exp(-depth*2.3);
 const z=1.018+.009*wash+.005*Math.sin(depth*1.88);
 const dx=-(Math.min(w*.008,12)*sx + w*.005*Math.sin(depth*1.5));
 const dy=-h*(wash*.003+.005*Math.sin(depth*1.88)+velocity*.55)-Math.min(h*.006,7)*sy;
 const r=bound(vx*.16,-.04,.04);
 cam.style.transform='translate3d('+bound(dx,-w*(z-1)*.42,w*(z-1)*.42).toFixed(2)+'px,'+bound(dy,-h*(z-1)*.39,h*(z-1)*.39).toFixed(2)+'px,0) rotate('+r.toFixed(3)+'deg) scale('+z.toFixed(5)+')';
 drift=Math.abs(sx-tx)+Math.abs(sy-ty)+Math.abs(vx)+Math.abs(vy)+Math.abs(velocity)>.001;
 if(drift)request();
}
function reset(){tx=ty=0;request()}
addEventListener('pointermove',e=>{
 if(still||!mouse.matches||e.pointerType!=='mouse'||opening)return;
 tx=bound(2*e.clientX/w-1,-1,1);ty=bound(2*e.clientY/h-1,-1,1);
 request();
},{passive:true});
document.documentElement.addEventListener('pointerleave',reset);
addEventListener('blur',reset);
addEventListener('keydown',e=>{if(e.key==='Tab')reset()});
addEventListener('scroll',()=>{dirty=true;request()},{passive:true});
addEventListener('resize',layout);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(frame);frame=0;reset()}else request()
});
function mode(){
 root.classList.toggle('paused',still);
 if(still){
  finishIntro();reset();cam.style.transform='none';sx=sy=vx=vy=velocity=0;
 }
 dirty=true;request();
}
low.addEventListener('change',()=>{still=low.matches;mode();layout()});
document.fonts.ready.then(layout);
new ResizeObserver(measureStops).observe(main);
layout();mode();
if(root.classList.contains('opening'))startIntro();
