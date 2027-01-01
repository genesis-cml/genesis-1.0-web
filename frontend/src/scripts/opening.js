// A previous visit doesn't carry a click's fullscreen activation across pages.
function journeyFullscreen(root){
 const button=document.getElementById('journey-fullscreen');
 const scene=document.getElementById('scene-fullscreen');
 const display=matchMedia('(display-mode: fullscreen)');
 const request=root.requestFullscreen||root.webkitRequestFullscreen;
 const exit=document.exitFullscreen||document.webkitExitFullscreen;
 const enabled=document.fullscreenEnabled??document.webkitFullscreenEnabled??true;
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 function sync(){
  const full=active();
  // A home-screen launch can fill the display without a fullscreen element.
  button.hidden=full?!exit:display.matches||!request||!enabled;
  scene.hidden=full||button.hidden||scene.disabled;
  button.classList.toggle('is-fullscreen',full);
  button.title=full?'Exit fullscreen':'Enter fullscreen';
  button.setAttribute('aria-label',button.title);
  const enter=document.getElementById('enter-journey');
  if(full||button.hidden)enter.removeAttribute('aria-label');
  else enter.setAttribute('aria-label','Enter the journey in fullscreen');
 }
 async function set(full){
  if(full===active()||button.hidden)return;
  try{
   if(!full)await exit.call(document);
   else if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
   else await request.call(root);
  }catch{} // A blocked request must never hold up the journey.
  sync();
 }
 async function resume(signal){
  if(button.hidden||active())return;
  try{
   const permission=await navigator.permissions?.query({name:'fullscreen',allowWithoutGesture:true});
   if(permission?.state==='granted'&&!signal?.aborted&&!scene.disabled&&!document.hidden&&!location.hash&&!scrollY){
    await set(true);
   }
  }catch{} // Unsupported permission descriptor. The header button still works.
 }
 document.addEventListener('fullscreenchange',sync);
 document.addEventListener('webkitfullscreenchange',sync);
 display.addEventListener('change',sync);
 button.addEventListener('click',()=>set(!active()));
 sync();
 return {enter:()=>set(true),resume};
}

// The preview and connected homepages share this entrance.
function startJourneyOpening(layout){
 const root=document.documentElement;
 const fullscreen=journeyFullscreen(root);
 // A navigation drops the document's Fullscreen API session. Use the same
 // live data refresh as the homepage, leaving hard reload and F11 alone.
 addEventListener('keydown',event=>{
  if(event.defaultPrevented||!event.cancelable||event.isComposing||
     event.ctrlKey===event.metaKey||event.altKey||event.shiftKey||event.key.toLowerCase()!=='r')return;
  if((document.fullscreenElement||document.webkitFullscreenElement)!==root)return;
  event.preventDefault();
  if(event.repeat)return;
  window.dispatchEvent(new Event('genesisrefresh'));
  // Match a browser reload even when the visitor is down the page.
  if(root.classList.contains('opening')||root.classList.contains('paused')||
     document.querySelector('dialog[open],header.open'))return;
  root.classList.remove('writing');
  root.classList.add('opening');
  playJourneyOpening(layout,fullscreen);
 });
 if(root.classList.contains('opening'))playJourneyOpening(layout,fullscreen);
}

function playJourneyOpening(layout,fullscreen){
 const root=document.documentElement;
 const intro=document.getElementById('intro'), enter=document.getElementById('enter-journey');
 const scene=document.getElementById('scene-fullscreen');
 const logo=document.querySelector('header .brand'), dawn=intro.querySelector('.dawn');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const behind=document.querySelectorAll('header,main,.journey-bar,.skip');
 const controls=new AbortController(), options={signal:controls.signal};
 const prompt=root.classList.contains('journey-prompt');
 const atHome=()=>!scrollY&&(!location.hash||location.hash==='#home');
 let painted=!!document.querySelector('#platform.arriving'),timer,cueUntil=0;
 document.addEventListener('platformpainted',()=>{painted=true},options);

 // Keep the live timer and capacity-controlled registration link functional
 // on the opening screen, then put them back before measuring the station.
 const links=[];
 function lend(selector,slot){
  const el=document.querySelector(selector);
  if(!el)return;
  links.push([el,el.parentNode,el.nextSibling]);
  intro.querySelector(slot).append(el);
 }
 function restore(){
  for(const [link,parent,next] of links)parent.insertBefore(link,next);
  links.length=0;
 }

 // Move the permanent header artwork. The two full-resolution crops stay
 // stacked until mid-flight, then ease into their natural positions in the bar.
 function positionMark(){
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
 function finish(){
  controls.abort();
  clearTimeout(timer);
  restore();
  root.classList.remove('opening','docking','journey-prompt','departing');
  dawn.removeAttribute('style');
  behind.forEach(el=>el.inert=false);
  layout();
  if(atHome())document.getElementById('home').focus({preventScroll:true});
 }
 function skip(){
  root.classList.remove('writing');
  finish();
 }
 function dock(){
  document.removeEventListener('platformpainted',dock);
  clearTimeout(timer);
  if(reduced.matches){finish();return}
  // CSS can start well before a slow phone runs the deferred scripts.
  // Give the interactive scene a full logo cycle before it stops taking taps.
  const remaining=cueUntil-performance.now();
  if(!scene.hidden&&remaining>0){
   timer=setTimeout(dock,Math.ceil(remaining));
   return;
  }
  if(atHome())window.Lakeside?.restart();
  positionMark();
  addEventListener('resize',positionMark,options);
  logo.addEventListener('animationend',event=>{
   if(event.animationName==='arrive-at-header')finish();
  },options);
  if(atHome()){
   root.classList.add('writing');
   // Let the home title finish its brush strokes after the logo lands.
   setTimeout(()=>root.classList.remove('writing'),2240);
  }
  root.classList.add('docking');
  behind.forEach(el=>el.inert=false);
  layout();
  timer=setTimeout(finish,1950);
 }
 function assembled(){
  intro.querySelector('.gloss').removeEventListener('animationend',assembled);
  clearTimeout(timer);
  // Reveal the train on its first painted frame. Don't wait indefinitely
  // for missing artwork or a canvas that couldn't be created.
  // The station renderer sleeps while a different section is visible.
  if(painted||!atHome()){dock();return}
  document.addEventListener('platformpainted',dock,{...options,once:true});
  timer=setTimeout(dock,1800);
 }
 function play(){
  if(reduced.matches){finish();return}
  restore();
  root.classList.remove('journey-prompt');
  if(scene.hidden){
   intro.removeAttribute('aria-modal');
   intro.setAttribute('role','status');
  }
  intro.addEventListener('click',skip,options);
  const gleam=intro.querySelector('.gloss');
  // A deferred script can arrive after the CSS sequence has already run.
  if(gleam.getAnimations?.().some(a=>a.playState==='finished')){assembled();return}
  gleam.addEventListener('animationend',assembled,{...options,once:true});
  timer=setTimeout(assembled,1800);
 }

 behind.forEach(el=>el.inert=true);
 document.addEventListener('keydown',event=>{
  if(['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key))skip();
 },options);
 addEventListener('hashchange',skip,options);
 // Restoring scroll position (including an initial fragment jump) is not
 // an instruction to dismiss the logo. Only actual input skips a replay.
 if(prompt){
  addEventListener('scroll',()=>{if(scrollY>0)skip()},{...options,passive:true});
 }else{
  for(const name of ['wheel','touchmove'])addEventListener(name,skip,{...options,passive:true});
 }
 reduced.addEventListener('change',()=>{if(!root.classList.contains('journey-prompt'))skip()},options);
 clearTimeout(window.introFallback);
 if(prompt&&!atHome()){skip();return}
 function enterFromOpening(event){
  event.stopPropagation();
  if(prompt){
   // Pin the takeoff point before returning the countdown and link to Home.
   const rect=dawn.getBoundingClientRect();
   Object.assign(dawn.style,{position:'fixed',left:rect.x+'px',top:rect.y+'px',width:rect.width+'px'});
   root.classList.add('departing');
  }
  scene.disabled=scene.hidden=true;
  fullscreen.enter();
  if(prompt){
   if(reduced.matches){finish();return}
   restore();
   layout();
   assembled();
  }
 }
 scene.addEventListener('click',enterFromOpening,options);
 document.getElementById('skip-journey').addEventListener('click',skip,options);
 // Check on the first visit too. Only a reduced-motion return ends immediately.
 fullscreen.resume(!prompt&&reduced.matches?undefined:controls.signal);
 if(!prompt){
  if(!reduced.matches&&!scene.hidden)requestAnimationFrame(()=>{cueUntil=performance.now()+1800});
  play();
 }else{
  lend('.rail-countdown','.intro-clock');
  lend('#register-button','.intro-register');
  intro.addEventListener('click',event=>{
   if(event.target.closest('a'))skip();
  },options);
  enter.addEventListener('click',enterFromOpening,{...options,once:true});
  enter.focus({preventScroll:true});
 }
}
