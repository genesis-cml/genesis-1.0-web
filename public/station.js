(()=>{
 const presenters=q('.presented'),aboutTitle=q('#about h2'),heroTitle=q('#home h1');
 const caption=presenters.querySelector('.credit span');
 const sync=()=>{
  const phone=mobile.matches;
  if(phone){

   aboutTitle.before(presenters);caption.textContent='Presented by';
  }else{

   heroTitle.before(presenters);caption.textContent='presents';
  }
  menuState(false);layout();
 };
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
