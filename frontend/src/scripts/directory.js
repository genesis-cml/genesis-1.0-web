// Organisers sit in a central circle and two rings, in directory order.
// Category filters and the illustrated grid share the same roster.
(()=>{
 let lastID='',started=false;
 const root=document.documentElement,preference=matchMedia('(prefers-reduced-motion: reduce)');
 const still=()=>preference.matches||root.classList.contains('paused');
 const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
 const arrow=icon('M15 5l-7 7 7 7');
 const interval=4000;
 function position(i,n){
  // The outer ring starts half a step ahead, as in the reference.
  if(n===1)return [50,50,36];
  if(n<=6){
   const angle=i*2*Math.PI/n-Math.PI/2;
   const radius=n===2?21:n===3?25:28;
   return [50+radius*Math.cos(angle),50+radius*Math.sin(angle),n<5?31:25];
  }
  const inner=n<10?n-1:n===10?3:n<=13?4:n<=15?5:6;
  const outside=n-1-inner,outer=i>inner;
  const r=outer?40.4:outside?21.1:33;
  const count=outer?outside:inner;
  const a=(i-1-(outer?inner-.5:0))*Math.PI*2/count;
  // Offset the outer crests to nest between the five inside. The nearest
  // inner neighbour governs the clearance around each student portrait.
  if(n===15){
   const step=Math.PI*2/inner;
   const offset=a-Math.round(a/step)*step;
   const radius=outer?Math.max(32,34.8*Math.cos(offset)):i?17.4:0;
   return [50+radius*Math.sin(a),50-radius*Math.cos(a),16.55];
  }
  const diameter=outside?(n>15?17.3:18.4):Math.min(25,174/inner);
  if(!i)return [50,50,diameter];
  return [50+r*Math.sin(a),50-r*Math.cos(a),diameter];
 }
 window.CrewCircle=(roll,people,initials,photoURL)=>{
  const n=people.length;
  roll.innerHTML=`<div class="crew-orbit" role="group" aria-label="Choose an organiser"></div>
   <div class="crew-caption">
    <button type="button" aria-label="Previous organiser">${arrow}</button>
    <div class="crew-details" aria-atomic="true"><h3></h3><p><span></span> <strong></strong></p><small></small></div>
    <button type="button" aria-label="Next organiser">${arrow}</button>
   </div>`;
  const el=s=>roll.querySelector(s),orbit=el('.crew-orbit'),detail=el('.crew-details');
  const [prev,next]=roll.querySelectorAll('.crew-caption button');
  prev.hidden=next.hidden=n===1;
  let chosen=Math.max(0,people.findIndex(p=>p.id===lastID)),start=-1;
  let visible=false,progress,buttons=[],swipe;
  const colors={'Faculty Committee':'pine','Technical and Dev':'ocean','Media & Creative':'sakura','Operations':'amber','Core team':'wisteria'};
  function arrange(){
   start=Math.floor(chosen/18)*18;
   const batch=people.slice(start,start+18);
   orbit.dataset.count=batch.length;
   buttons=batch.map((p,i)=>{
    const member=start+i;
    const b=document.createElement('button');
    const [x,y,size]=position(i,batch.length);
    b.className='crew-portrait';b.type='button';
    b.dataset.person=p.id;b.dataset.tone=colors[p.category]||'wisteria';
    b.setAttribute('aria-label',[p.name,p.role,p.speciality,p.category].filter(Boolean).join(', '));
    b.style.left=x+'%';b.style.top=y+'%';b.style.width=size+'%';
    const label=document.createElement('span');label.textContent=initials(p.name);
    label.setAttribute('aria-hidden','true');b.append(label);
    if(p.photo){
     const img=new Image();img.alt='';img.decoding='async';img.src=photoURL(p.photo);img.onerror=()=>img.remove();b.append(img);
    }
    b.insertAdjacentHTML('beforeend','<i class="crew-sweep" aria-hidden="true"><em></em></i>');
    b.onclick=()=>select(member,true);
    return b;
   });
   orbit.replaceChildren(...buttons);
  }
  function introduce(animate){
   const p=people[chosen];lastID=p.id;
   if(chosen<start||chosen>=start+18||start===-1)arrange();
   for(const [j,b] of buttons.entries()){
    const active=start+j===chosen;
    if(b.getAttribute('aria-pressed')!==String(active)){
     b.setAttribute('aria-pressed',String(active));b.tabIndex=active?0:-1;
    }
   }
   el('h3').textContent=p.name;el('p span').textContent=p.role;
   el('p strong').textContent=p.category;el('small').textContent=p.speciality||'';
   if(animate&&!still()&&detail.animate){
    detail.getAnimations().forEach(a=>a.cancel());
    detail.animate([{opacity:.73,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],
     {duration:270,easing:'cubic-bezier(.18,.75,.22,1)'});
   }
  }
  // Paint one small trailing highlight. Its rotation is also the clock
  // for advancing the name, including after a visibility change.
  let keyboard=false,disposed=false;
  function sweep(button){
   const ring=button.querySelector('.crew-sweep');
   const head=ring.querySelector('em');
   const motion=head.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],
    {duration:interval,easing:'linear',fill:'both'});
   const run={
    paused:false,
    pause(){this.paused=true;motion.pause()},
    play(){this.paused=false;motion.play()},
    cancel(){motion.onfinish=null;motion.cancel()}
   };
   motion.onfinish=()=>{
    if(!disposed&&progress===run&&!run.paused)select(chosen+1);
   };
   return run;
  }
  function schedule(){
   if(disposed)return;
   const hold=keyboard||still();
   detail.setAttribute('aria-live',hold?'polite':'off');
   // Only the first arrival gates rotation. Keep the same clock on return.
   if(!started&&visible&&root.dataset.stop==='crew'&&!root.classList.contains('opening')&&!document.hidden){
    started=true;
    observer.disconnect();
    motion.observe(root,{attributeFilter:['class']});
   }
   if(hold||!started||document.hidden||n===1){
    if(progress&&!progress.paused)progress.pause();
    return;
   }
   if(!progress&&buttons[chosen-start].animate)progress=sweep(buttons[chosen-start]);
   else if(progress?.paused)progress.play();
  }
  function select(index,manual=false){
   progress?.cancel();progress=null;
   const nextIndex=(index+n)%n,changed=nextIndex!==chosen;
   chosen=nextIndex;
   if(manual)detail.setAttribute('aria-live','polite');
   introduce(changed&&root.dataset.stop==='crew');schedule();
  }
  prev.onclick=()=>select(chosen-1,true);next.onclick=()=>select(chosen+1,true);
  const events=new AbortController();
  function listen(type,fn){roll.addEventListener(type,fn,{signal:events.signal})}
  listen('pointerdown',()=>{keyboard=false;schedule()});
  listen('focusin',e=>{keyboard=e.target.matches(':focus-visible');schedule()});
  listen('focusout',e=>{
   if(!roll.contains(e.relatedTarget)){keyboard=false;schedule()}
  });
  orbit.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();
   select(e.key==='Home'?0:e.key==='End'?n-1:chosen+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1),true);
   buttons[chosen-start].focus({preventScroll:true});
  };
  orbit.onpointerdown=e=>{if(e.isPrimary&&e.pointerType!=='mouse')swipe=[e.clientX,e.clientY]};
  orbit.onpointercancel=()=>{swipe=null};
  orbit.onpointerup=e=>{
   if(!e.isPrimary||!swipe)return;
   const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
   if(Math.abs(dx)>Math.max(34,Math.abs(dy)*1.4)){
    select(chosen+(dx<0?1:-1),true);
    // Touch releases normally synthesize a click on the first portrait.
    orbit.addEventListener('click',suppress,{capture:true,once:true});
    setTimeout(()=>orbit.removeEventListener('click',suppress,true),350);
   }
  };
  function suppress(e){if(e.detail)e.stopPropagation()}
  introduce(false);
  const observer=new IntersectionObserver(entries=>{
   const e=entries.at(-1);
   visible=e.isIntersecting&&e.intersectionRatio>=.48;schedule();
  },{threshold:[0,.48]});
  if(!started)observer.observe(orbit);
  let frozen=still();
  const motion=new MutationObserver(()=>{if(!started||frozen!==still()){frozen=still();schedule()}});
  motion.observe(root,{attributeFilter:started?['class']:['class','data-stop']});
  document.addEventListener('visibilitychange',schedule);schedule();
  window.CrewCircle.stop=()=>{
   observer.disconnect();motion.disconnect();document.removeEventListener('visibilitychange',schedule);
   disposed=true;events.abort();progress?.cancel();
  };
 };
})();
