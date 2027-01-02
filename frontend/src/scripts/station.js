(()=>{
 const sync=()=>{menuState(false);layout()};
 mobile.addEventListener('change',sync);sync();

 const partnerForm=q('#enquiry'),disclose=document.createElement('button');
 disclose.type='button';disclose.className='phone-partner';
 disclose.setAttribute('aria-controls','enquiry');q('#partners .wrap>div').append(disclose);
 const toggleForm=on=>{
  partnerForm.classList.toggle('expanded',on);
  disclose.setAttribute('aria-expanded',String(on));
  disclose.textContent=on?'Close enquiry form':'Open enquiry form';
  disclose.setAttribute('aria-label',disclose.textContent);
 };
 toggleForm(location.hash==='#enquiry');
 // Expand before the normal section navigation runs. Preserve the heading
 // and leave focus off the inputs so phone visitors don't get a keyboard.
 q('#home .partner-link').addEventListener('click',e=>{
  if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)toggleForm(true);
 });
 disclose.onclick=()=>toggleForm(!partnerForm.classList.contains('expanded'));
 addEventListener('hashchange',()=>{if(location.hash==='#enquiry')toggleForm(true)});
})();

// Only a real mouse gesture arms the quiet rail cue.
(()=>{
 const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
 let audio,previous,lastTick=-Infinity;
 function release(){
  const active=audio;audio=null;previous=null;lastTick=-Infinity;
  if(active)active.close().catch(()=>{});
 }
 addEventListener('pointerdown',event=>{
  if(!event.isTrusted||event.pointerType!=='mouse'||!fine.matches||event.button!==0)return;
  if(!window.AudioContext||event.target.closest('form,input,select,textarea'))return;
  try{
   if(!audio)audio=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(release);
  }catch{release()}
 },{passive:true});
 addEventListener('pointermove',event=>{
  if(!audio||audio.state!=='running'||!fine.matches||document.hidden||event.pointerType!=='mouse'||event.buttons)return;
  if(!event.movementX&&!event.movementY)return;
  const stop=event.target.closest('.route a, #domains [role="tab"]');
  if(previous===stop)return;
  previous=stop;
  const now=audio.currentTime;
  if(!stop||now-lastTick<.46)return;
  lastTick=now;
  for(const [offset,hz,level] of [[0,545,.014],[.05,386,.007]]){
   const at=now+offset;
   const note=audio.createOscillator(),gain=audio.createGain();
   note.frequency.setValueAtTime(hz,at);
   note.frequency.exponentialRampToValueAtTime(hz*.65,at+.061);
   gain.gain.setValueAtTime(.00001,at);
   gain.gain.linearRampToValueAtTime(level,at+.004);
   gain.gain.exponentialRampToValueAtTime(.00001,at+.084);
   note.connect(gain).connect(audio.destination);
   note.start(at);note.stop(at+.085);
  }
 },{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
 addEventListener('pagehide',release);fine.addEventListener('change',release);
})();

// A direct return skips the intro, but still needs the first complete frame.
// Run after the clock, theme and scene scripts have initialized.
(()=>{
 const root=document.documentElement;
 if(!root.dataset.homeArrival)return;
 const cover=document.getElementById('event-handoff');
 const platform=document.getElementById('platform');
 const still=root.classList.contains('paused')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const decode=src=>{
  const img=new Image();
  img.src=src;
  return img.decode?.();
 };
 let timer,release;
 const train=still?document.getElementById('train-stock').decode?.():new Promise(resolve=>{
  release=resolve;
  if(platform.classList.contains('arriving'))resolve();
  else document.addEventListener('platformpainted',release,{once:true});
 });
 function finish(){
  clearTimeout(timer);
  clearTimeout(window.homeRevealFallback);
  if(release)document.removeEventListener('platformpainted',release);
  removeEventListener('pagehide',finish);
  delete root.dataset.homeArrival;
 }
 function show(){
  if(!root.dataset.homeArrival||cover.classList.contains('leaving'))return;
  if(still){finish();return}
  clearTimeout(timer);
  cover.addEventListener('transitionend',finish,{once:true});
  cover.classList.add('leaving');
  timer=setTimeout(finish,270);
 }
 addEventListener('pagehide',finish,{once:true});
 // A missing image or an offscreen canvas must not block navigation.
 timer=setTimeout(show,1350);
 Promise.allSettled([
  train,decode('/sweep.svg'),decode('/passenger.webp'),decode('/fude.svg'),
  decode(root.dataset.theme==='light'?'/mark-day.webp':'/mark.webp'),
  decode(root.dataset.theme==='light'?'/ink-day.svg':'/ink.svg'),
  ...['700 1em DM','1em DM','700 1em Title'].map(font=>document.fonts.load(font))
 ]).then(()=>requestAnimationFrame(show));
})();

// Copy on release so mobile browsers have a fresh user gesture for Clipboard.
(()=>{
 const feedback=document.getElementById('contact-feedback');
 let timeout;
 function announce(text){
  clearTimeout(timeout);
  feedback.textContent=text;
  timeout=setTimeout(()=>feedback.replaceChildren(),2300);
 }
 async function copy(link){
  const number='+'+new URL(link.href).pathname.slice(1);
  try{
   await navigator.clipboard.writeText(number);
   announce('Number copied');
  }catch{
   // Older browsers and pages where clipboard permission is denied.
   const field=document.createElement('input');
   field.readOnly=true;field.value=number;
   field.setAttribute('aria-label','Phone number');
   feedback.replaceChildren(field);
   field.focus({preventScroll:true});field.select();field.setSelectionRange(0,number.length);
   let copied=false;
   try{copied=document.execCommand('copy')}catch{}
   if(copied)announce('Number copied');
   else{
    clearTimeout(timeout);
    feedback.prepend('Copy this number ');
    timeout=setTimeout(()=>feedback.replaceChildren(),12000);
   }
  }
 }
 for(const link of document.querySelectorAll('#support .whatsapp')){
  let press,timer,skipClick=false;
  function reset(){
   clearTimeout(timer);press=null;link.classList.remove('held');
  }
  link.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary)return;
   reset();skipClick=false;
   press={x:e.clientX,y:e.clientY,id:e.pointerId};
   link.setPointerCapture(e.pointerId);
   timer=setTimeout(()=>{
    press.held=true;link.classList.add('held');
   },500);
  });
  link.addEventListener('pointermove',e=>{
   if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12){
    skipClick=true;reset();
   }
  });
  link.addEventListener('pointerup',e=>{
   if(press?.id!==e.pointerId)return;
   if(press.held){skipClick=true;copy(link)}
   reset();
  });
  link.addEventListener('pointercancel',reset);
  link.addEventListener('lostpointercapture',reset);
  link.addEventListener('contextmenu',e=>{
   if(press||e.pointerType==='touch')e.preventDefault();
  });
  link.addEventListener('click',e=>{
   if(skipClick&&e.detail!==0)e.preventDefault();
   skipClick=false;
  });
  link.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'&&!window.getSelection()?.toString()){
    e.preventDefault();copy(link);
   }
  });
  addEventListener('pagehide',reset);
 }
})();
