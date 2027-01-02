// Festival stops enhance the existing tabs and native disclosures.
(()=>{
 const root=document.documentElement;
 const container=document.querySelector('#domains'),tabs=Array.from(container.querySelectorAll('[role="tab"]'));
 const shop=document.createElement('div');
 shop.id='noren';shop.setAttribute('role','group');shop.setAttribute('aria-label','Lift a curtain to reveal a domain');
 const titles=['Software','AI & ML','Cybersecurity'],kanji=['開発','知能','防御'];
 // Three family crests. A sakura, a hemp leaf and a tortoise shell.
 const rotate=(path,n)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+')">'+path+'</g>').join('');
 const crests=[
  rotate('<path fill="currentColor" d="M0 -4Q-12 -12 -4 -21L0 -18L4 -21Q12 -12 0 -4Z"/>',5)+'<circle r="2" fill="currentColor"/>',
  rotate('<path d="M0 0V-22L19 -11 0 0 -7 -12 0 -22M-7 -12H7L0 0"/>',6),
  rotate('<path d="M0 -21L18 -10.5V10.5L0 21M0 0V-21M0 -7L6 -11 12 -7V0H0"/>',3)
 ];
 const curtains=tabs.map((tab,i)=>{
  const button=document.createElement('button');
  button.type='button';button.setAttribute('aria-controls',tab.getAttribute('aria-controls'));
  button.setAttribute('aria-label','Reveal '+tab.textContent.trim());
  button.innerHTML='<span class="cloth" aria-hidden="true"><svg viewBox="-30 -30 60 60" fill="none" stroke="currentColor" stroke-width="1.35"><circle r="27"/><circle r="24.5" stroke-width=".65"/>'+crests[i]+'</svg><b lang="ja">'+kanji[i]+'</b><span>'+titles[i]+'</span><i></i></span>';
  const brief=document.getElementById(tab.getAttribute('aria-controls'));
  const back=document.createElement('span');
  back.className='domain-back';
  back.setAttribute('aria-hidden','true');
  back.innerHTML='<canvas class="domain-emblem"></canvas><span class="brief-copy"></span>';
  back.lastChild.textContent=brief.querySelector('p').textContent;
  button.prepend(back);
  button.setAttribute('aria-describedby',brief.id);
  button.setAttribute('aria-expanded','false');
  shop.append(button);return button;
 });
 container.append(shop);container.classList.add('noren-ready');
 // The hover preview is transient. Only activation changes the actual form selection.
 const artKeys=['software','intelligence','security'];
 let lifted=-1;
 function lift(i){
  if(lifted===i)return;
  if(lifted>=0)curtains[lifted].setAttribute('aria-expanded','false');
  lifted=i;
  if(i<0){delete shop.dataset.reveal;return}
  shop.dataset.reveal=i;
  curtains[i].setAttribute('aria-expanded','true');
  DomainArt.set(curtains[i].querySelector('canvas'),artKeys[i]);
 }
 for(const [i,tab] of tabs.entries()){
  let tapToClose=false;
  for(const item of [tab,curtains[i]]){
   // On older touch browsers click is a MouseEvent. Record the intent before focus.
   item.addEventListener('pointerdown',e=>{tapToClose=e.pointerType==='touch'&&lifted===i});
   item.addEventListener('pointercancel',()=>{tapToClose=false});
   item.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')lift(i)});
   item.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&lifted===i)lift(-1)});
   item.addEventListener('focus',()=>{if(item.matches(':focus-visible'))lift(i)});
   item.addEventListener('blur',()=>{if(lifted===i)lift(-1)});
  }
  // Forward the selection through the same code path as the domain name.
  curtains[i].addEventListener('click',()=>tab.click());
  tab.addEventListener('click',()=>{lift(tapToClose?-1:i);tapToClose=false});
 }
 document.addEventListener('pointerdown',e=>{
  if(lifted>=0&&!shop.contains(e.target)&&!e.target.closest('#domains .tracks'))lift(-1);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')lift(-1)});
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)lift(-1)}).observe(shop);
 // Ink wicks down the paper grain from the sun, then out into the islands.
 // Visibility alone is not enough. The doors make About transparent during boarding.
 const panel=document.querySelector('#sumi'),pic=panel.querySelector('img'),canvas=panel.querySelector('canvas');
 const ctx=canvas.getContext('2d'),mask=document.createElement('canvas');
 const w=mask.width=288,h=mask.height=360,m=mask.getContext('2d');
 const about=panel.parentElement;
 if(!ctx||!m||!window.IntersectionObserver){panel.dataset.ink='dry';return}
 const pixels=m.createImageData(w,h),field=new Float32Array(w*h),noise=new Float32Array(65536);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const narrow=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 let frame=0,near=false,started,prepared=false,quick=false,initialBoard=0,inkFloor=0;
 function sample(x,y){
  const a=x-Math.floor(x),b=y-Math.floor(y),i=(Math.floor(y)*256+Math.floor(x))&65535;
  return (noise[i]*(1-a)+noise[(i+1)&65535]*a)*(1-b)+(noise[(i+256)&65535]*(1-a)+noise[(i+257)&65535]*a)*b;
 }
 function flow(){
  for(let i=0;i<noise.length;i++)noise[i]=Math.random()-.5;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const dx=x/w-.42,dy=y/h-.42;
   const grain=sample(x/35,y/24)*.21+sample(x/12,y/9)*.128+sample(x/4,y/3)*.065+sample(x,y)*.038;
   field[y*w+x]=Math.hypot(dx*.78,dy, (dx+dy)*.39)+grain;
  }
 }
 // Only a completed animation may expose the source image. Reusing
 // the same field also avoids calculating noise on the first visible frame.
 function prepare(){
  if(!prepared){flow();prepared=true}
 }
 function rest(state){
  cancelAnimationFrame(frame);frame=0;
  panel.dataset.ink=state;
 }
 function paint(now){
  started??=now;
  // A quick swipe advances the wet edge. A slow drag never stalls it,
  // and scrolling back a few pixels cannot unwind the drawing.
  if(quick){
   const delta=(window.Scenery?.board??initialBoard)-initialBoard;
   inkFloor=Math.max(inkFloor,Math.min(.4,delta*1.82));
  }
  const t=Math.min(1,Math.max(inkFloor,(now-started)/(quick?1410:2180)));
  if(t===1){rest('dry');return}
  const wet=quick?.81*(1-(1-t)**1.45)+.054:.96*(1-(1-t)**1.32)-.106;
  for(let i=0;i<field.length;i++)pixels.data[i*4+3]=(wet-field[i])*2750;
  m.putImageData(pixels,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(pic,0,0,canvas.width,canvas.height);
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(mask,0,0,canvas.width,canvas.height);
  ctx.globalCompositeOperation='source-over';
  frame=requestAnimationFrame(paint);
 }
 function check(){
  if(reduced.matches||root.classList.contains('paused')){rest('dry');return}
  if(!about.hasAttribute('data-ink-ready')||root.classList.contains('opening')){
   rest('waiting');return;
  }
  if((!near&&!narrow.matches)||document.hidden||!pic.naturalWidth||panel.dataset.ink!=='waiting')return;
  quick=narrow.matches;initialBoard=window.Scenery?.board??1;inkFloor=0;
  const width=quick?512:896;
  if(canvas.width!==width){canvas.width=width;canvas.height=width*1.25}
  prepare();started=null;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  panel.dataset.ink='painting';
  if(quick)paint(performance.now());
  else frame=requestAnimationFrame(paint);
 }
 new IntersectionObserver(entries=>{
  const entry=entries[entries.length-1];
  near=entry.intersectionRatio>=.32;
  if(entry.isIntersecting&&!prepared&&!reduced.matches){
   if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:300});
   else prepare();
  }
  check();
 },{threshold:[0,.32]}).observe(panel);
 new MutationObserver(check).observe(about,{attributeFilter:['data-ink-ready']});
 new MutationObserver(check).observe(root,{attributeFilter:['class']});
 pic.addEventListener('load',check);document.addEventListener('visibilitychange',check);
 reduced.addEventListener('change',check);
 check();
})();

// Each stop follows the reference's vermilion brush line and stamped seal.
(()=>{
 const list=document.querySelector('#timeline .steps'),root=document.documentElement;
 const phrases=['Before the event','On campus','First review','After Round 1','Second review','Auditorium','Closing ceremony'];
 const marks=Array.from(list.children,(li,i)=>{
  const seal=document.createElement('span'),when=document.createElement('span');
  seal.className='hanko';seal.lang='ja';seal.ariaHidden='true';seal.textContent='登着作提選演賞'[i];
  when.className='when';when.textContent=phrases[i];li.prepend(seal,when);
  return seal;
 });
 let frame=0;
 function follow(){
  frame=0;
  const {top,height}=list.getBoundingClientRect();
  if(top>innerHeight||top+height<0)return;
  const pos=root.classList.contains('paused')?1:Math.min(1,Math.max(0,(innerHeight*.65-top)/height));
  const points=marks.map(m=>m.parentElement.offsetTop+16);
  list.style.setProperty('--written',pos);
  marks.forEach((mark,i)=>{
   if(points[i]<height*pos+10)mark.parentElement.classList.add('printed');
  });
 }
 let nearby=false;
 function update(){if(nearby&&!frame)frame=requestAnimationFrame(follow)}
 new IntersectionObserver(entries=>{
  nearby=entries[0].isIntersecting;
  if(nearby)update();
 },{rootMargin:'128px'}).observe(list);
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);
 new ResizeObserver(update).observe(list);update();

 // Keep native details as the no-script fallback. The tracks and each pair of
 // doors have independent timelines, reversed in place on a second click.
 const ease='cubic-bezier(.55,.03,.18,1)';
 if(!Element.prototype.animate)return;
 for(const [i,item] of document.querySelectorAll('#faq details').entries()){
  const trigger=item.querySelector('summary'),answer=item.querySelector('p');
  const box=document.createElement('div'),room=document.createElement('div');
  box.className='screen-track';room.className='tea-room';
  const num=document.createElement('span');num.lang='ja';num.ariaHidden='true';
  num.className='index-mark';num.textContent='一二三四五六'[i];trigger.prepend(num);
  item.append(box);box.append(room);room.append(answer);
  const doors=['left','right'].map(side=>{
   const leaf=document.createElement('span');leaf.ariaHidden='true';leaf.className='panel-'+side;
   room.append(leaf);return leaf;
  });
  let active=[],wanted=item.open;
  function done(){
   active.forEach(a=>{a.onfinish=null;a.cancel()});active=[];
   item.open=wanted;room.inert=!wanted;
   trigger.removeAttribute('aria-expanded');
  }
  trigger.addEventListener('click',event=>{
   event.preventDefault();
   if(active.length===0)wanted=item.open;
   wanted=!wanted;
   if(root.classList.contains('paused')||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
   trigger.setAttribute('aria-expanded',String(wanted));
   if(active.length){active.forEach(a=>a.reverse());return}
   item.open=true;room.inert=true;
   const opts={duration:wanted?510:410,fill:'both',direction:wanted?'normal':'reverse'};
   const height=room.offsetHeight+'px';
   active.push(box.animate([{height:'0px',easing:ease},{height,offset:.56},{height}],opts));
   doors.forEach((d,i)=>{
    const transform='translateX('+(i?'':'-')+'88%)';
    active.push(d.animate([{transform:'translateX(0)'},{transform:'translateX(0)',offset:.21,easing:ease},{transform}],opts));
   });
   active[0].onfinish=done;
  });
 }
})();

// Local shortcuts stay in sync with the event clock and registration state.
(()=>{
 const root=document.documentElement;
 const charm=document.createElement('button'),book=document.createElement('dialog'),express=document.createElement('a');
 charm.id='chochin';charm.type='button';charm.setAttribute('aria-label','Open journey guide');charm.setAttribute('aria-haspopup','dialog');
 charm.innerHTML='<img src="/chochin.svg" alt=""><small>Journey guide</small>';
 book.id='guide';book.setAttribute('aria-labelledby','guide-title');
 book.innerHTML=`<div class="guide-page">
 <button class="shut" type="button" aria-label="Close guide">×</button>
 <div class="kicker">GENESIS 1.0</div><h2 id="guide-title">Journey <em>guide.</em></h2>
 <p><span data-days></span> · GAT, Bengaluru</p>
 <div class="waypoints"></div>
 <div class="trip-actions"><a data-calendar aria-haspopup="dialog" aria-controls="calendar-picker"><svg aria-hidden="true"><use href="#date"/></svg>Add to calendar</a>
 <a target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#pin"/></svg>Directions</a></div></div>`;
 const stops=book.querySelector('.waypoints');
 for(const [i,id] of ['hosts','about','domains','prizes','timeline','guidelines','jury','crew','partners','faq','registration','contact'].entries()){
  const link=document.createElement('a');link.href='#'+id;link.dataset.index=String(i+1).padStart(2,'0');
  link.textContent=id==='hosts'?'Sponsors & hosts':id==='faq'?'FAQ':id[0].toUpperCase()+id.slice(1);stops.append(link);
 }
 book.querySelector('.trip-actions a:not([data-calendar])').href=document.querySelector('#contact a[href^="https://maps"]').href;
 const calendar=document.querySelector('.calendar-add'),guideCalendar=book.querySelector('[data-calendar]');
 guideCalendar.hidden=calendar.hidden;
 if(!calendar.hidden)guideCalendar.href=calendar.href;
 book.onclick=e=>{if(e.target===book||e.target.closest('.shut,a:not([data-calendar])'))book.close()};
 charm.onclick=()=>{

  for(const a of stops.children)a.classList.toggle('here',a.hash==='#'+root.dataset.stop);
  show('guide');
 };
 express.id='express-stop';express.href='#about';express.dataset.travel='yes';express.setAttribute('aria-label','Board the express');
 express.innerHTML='<span>Board the train →</span>';
 const fast=document.createElement('div');
 fast.id='platform-links';fast.setAttribute('role','group');fast.setAttribute('aria-label','Event shortcuts');
 // Keep planning local. A draft never includes the visitor's access code
 // or any query parameters, even when opened through a private link.
 const contents=book.querySelector('.guide-page');
 const kit=document.createElement('div');kit.className='guide-page kit';kit.hidden=true;
 kit.innerHTML=`<button class="shut" type="button" aria-label="Close panel">×</button>
  <div class="kicker">GENESIS 1.0</div>
  <div class="invitation">
   <h2 id="invitation-title">Invite <em>teammates.</em></h2>
   <p>Choose a domain and team size to draft an invitation.</p>
   <div class="options">
    <label>Domain<select><option value="">Undecided</option><option>Software Development</option><option>AI &amp; ML</option><option>Cybersecurity</option></select></label>
    <label>Team size<select><option value="2">2 people</option><option value="3">3 people</option><option value="4" selected>4 people</option></select></label>
   </div>
   <textarea aria-label="Invitation draft" rows="6"></textarea>
   <div class="response"><button type="button" class="copy-draft">Copy invitation</button><span role="status"></span></div>
  </div>
  <div class="packing">
   <h2 id="packing-title">Team <em>checklist.</em></h2>
   <p>Before registration</p><div class="tasks"></div>
   <div class="completion"><progress></progress><span role="status"></span></div>
   <small>Saved in this browser</small>
  </div>
  <button type="button" class="under return-guide">← Journey guide</button>`;
 book.append(kit);
 const pack=kit.querySelector('.packing'),invite=kit.querySelector('.invitation');
 const [field,size]=invite.querySelectorAll('select'),message=invite.querySelector('textarea');
 const response=invite.querySelector('[role=status]');
 function draft(){
  const day=document.querySelector('#timeline [data-date]').textContent.trim();
  const link=['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'':'\n\n'+new URL('/',location.origin).href;
  const domain=field.value?' in '+field.value:'';
  const share=size.value==='3'?'about ₹333.33':'₹'+1000/Number(size.value);
  message.value='Want to join my team for GENESIS 1.0? It’s a 24-hour hackathon at Global Academy of Technology, Bengaluru, in '+day+'.\n\nI’m putting together a team of '+size.value+domain+'. The ₹1,000 team fee works out to '+share+' each.'+link;
  response.textContent='';
 }
 field.onchange=size.onchange=draft;
 message.oninput=()=>{response.textContent=''};
 invite.querySelector('.copy-draft').onclick=async()=>{
  try{await navigator.clipboard.writeText(message.value);response.textContent='Copied'}
  catch{message.focus();message.select();response.textContent='Select Copy to finish'}
 };
 const tasks=['Form a team of 2–4 students','Choose a team lead','Agree on one domain','Collect each member’s email, phone and college name','Get a college ID PDF from each teammate','Plan the ₹1,000 team payment'];
 const key='genesis.1.checklist',meter=pack.querySelector('progress');
 let saved='';
 try{saved=localStorage.getItem(key)||''}catch{}
 const boxes=tasks.map((task,i)=>{
  const row=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=saved[i]==='1';
  row.append(input,task);pack.querySelector('.tasks').append(row);return input;
 });
 function update(save){
  meter.max=boxes.length;meter.value=boxes.filter(el=>el.checked).length;
  pack.querySelector('[role=status]').textContent=meter.value+' of '+meter.max+' ready';
  if(save)try{localStorage.setItem(key,boxes.map(b=>Number(b.checked)).join(''))}
  catch{pack.querySelector('small').textContent='Available until you close this page'}
 }
 pack.onchange=()=>update(true);update(false);
 function show(page){
  contents.querySelector('[data-days]').textContent=document.querySelector('#home [data-days]').textContent;
  contents.hidden=page!=='guide';kit.hidden=!contents.hidden;
  invite.hidden=page!=='invitation';pack.hidden=page!=='packing';
  if(!invite.hidden&&!message.value){
   const savedDomain=document.querySelector('#application select')?.value;
   if(savedDomain)field.value=savedDomain;
   draft();
  }
  book.setAttribute('aria-labelledby',page+'-title');
  if(!book.open)book.showModal();
  else book.querySelector('.guide-page:not([hidden]) .shut').focus({preventScroll:true});
  book.scrollTop=0;
 }
 kit.querySelector('.return-guide').onclick=()=>show('guide');
 const tools=[
  ['invitation','Invite teammates','<circle cx="9" cy="7" r="3.5"/><path d="M2.5 20v-1a6.5 5.5 0 0 1 13 0v1M19 7v7m-3.5-3.5h7"/>'],
  ['packing','Team checklist','<rect x="4" y="4" width="16" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1" fill="var(--base)"/><path d="m8 14 2.5 2.5L16 11"/>'],
  ['screening','Watch train arrival','<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M10 9v7l5.5-3.5Z"/>']
 ];
 // Use the existing animated train for a clean view of the station.
 const screen=document.createElement('dialog');
 screen.id='screening';screen.setAttribute('aria-label','Train arrival');
 screen.innerHTML='<button type="button">× &nbsp; Exit view</button>';
 document.body.append(screen);
 let begin,end;
 screen.onclick=()=>screen.close();
 screen.onclose=()=>{clearTimeout(begin);clearTimeout(end)};
 function watch(){
  if(screen.open||root.classList.contains('paused'))return;
  window.scrollTo({top:0,behavior:'instant'});
  screen.showModal();
  begin=setTimeout(()=>window.Lakeside?.restart(),310);
  end=setTimeout(()=>screen.close(),10700);
 }
 for(const [id,label,path] of tools){
  const item=document.createElement('button');item.type='button';
  item.setAttribute('aria-label',label);item.setAttribute('aria-haspopup','dialog');
  item.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg><small>'+label+'</small>';
  item.onclick=id==='screening'?watch:()=>show(id);
  fast.append(item);
  if(id==='screening'){item.className='cinema-view';continue}
  const mini=item.cloneNode(true);mini.onclick=item.onclick;
  contents.querySelector('.trip-actions').append(mini);
 }
 document.querySelector('.eaves').prepend(charm);
 document.body.append(fast,book,express);
})();

// Let a heading lead its supporting lines. The original nodes stay in the
// document, so links, search, layout and screen-reader order do not change.
(()=>{
 if(!window.IntersectionObserver||!Element.prototype.animate)return;
 const root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');
 const quiet=()=>media.matches||root.classList.contains('paused');
 if(quiet())return;
 const visible=new Set(),playing=new Map(),cues=new Map();
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(entry.isIntersecting)visible.add(entry.target);
   else visible.delete(entry.target);
  }
  reveal();
 },{threshold:0});
 const gate=new MutationObserver(reveal);
 // The train can cover the next section while its text is already on screen.
 for(const id of ['about','domains'])gate.observe(document.getElementById(id),{attributeFilter:['style']});
 gate.observe(root,{attributeFilter:['class']});
 function release(node){
  observer.unobserve(node);visible.delete(node);cues.delete(node);
  node.classList.remove('copy-waiting');
 }
 function reveal(){
  if(quiet()){finish();return}
  if(root.classList.contains('opening')&&!root.classList.contains('docking'))return;
  for(const node of visible){
   if(!cues.has(node)){visible.delete(node);continue}
   const {section,delay,title}=cues.get(node);
   if(Number(section.style.opacity||1)<.45)continue;
   release(node);
   if(node.contains(document.activeElement))continue;
   // Whole words remain intact for layout, selection and assistive tech.
   // Use a different gesture for a heading, a station label and a caption.
   const ease='cubic-bezier(.19,.72,.2,1)';
   let duration=500,frames=[{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}];
   if(node.matches('.kicker,.when,.ribbon-title')){
    duration=440;frames=[{opacity:0,translate:'-11px 0'},{opacity:1,translate:'0 0'}];
   }else if(node.matches('.campus-print')){
    duration=900;
    frames=[{opacity:0,rotate:'-7deg',scale:.91},{opacity:1,rotate:'0deg',scale:1}];
   }else if(node.id==='arrival-title'){
    duration=1080;
    frames=[{opacity:.01,scale:.92,translate:'0 11px'},{opacity:1,scale:1,translate:'0 0'}];
   }else if(title||node.matches('.steps h3')){
    const brush=section.matches('#about,#jury,#hosts,#registration,#faq');
    frames=brush?[
     {opacity:0,translate:'0 6px',clipPath:'polygon(-6% -28%,0% -28%,-10% 135%,-6% 135%)'},
     {opacity:1,offset:.54},
     {opacity:1,translate:'0 0',clipPath:'polygon(-6% -28%,119% -28%,108% 135%,-6% 135%)'}
    ]:[
     {opacity:0,translate:'0 15px',clipPath:'inset(0 -15% 96% -15%)'},
     {opacity:1,translate:'0 0',clipPath:'inset(-22% -15% -30% -15%)'}
    ];
    duration=brush?785:645;
   }else if(node.matches('.rules > div')){
    node.style.setProperty('--rule-lag',delay+'ms');node.classList.add('inked');
    duration=545;frames=[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}];
   }else if(node.matches('.awards > div,.foot-cols > *')){
    duration=570;frames=[{opacity:0,scale:.983,translate:'0 12px'},{opacity:1,scale:1,translate:'0 0'}];
   }
   const fx=node.animate(frames,{duration,delay,easing:ease,fill:'backwards'});
   playing.set(node,fx);
   fx.onfinish=fx.oncancel=()=>playing.delete(node);
  }
  if(!cues.size){gate.disconnect();observer.disconnect()}
 }
 function finish(){
  for(const el of cues.keys())release(el);
  for(const fx of playing.values())fx.cancel();
  playing.clear();observer.disconnect();gate.disconnect();
 }
 function add(section,node,delay){
  if(!node||cues.has(node))return;
  cues.set(node,{section,delay,title:node.matches('h2')});
  node.classList.add('copy-waiting');observer.observe(node);
 }
 const hosts=document.getElementById('hosts');
 for(const [i,n] of hosts.querySelectorAll('.ribbon-title,#sponsor-note,#sponsor-marks,.sponsor-ribbon a,.campus-print').entries()){
  if(!n.hidden)add(hosts,n,Math.min(i,2)*75)
 }
 for(const item of hosts.querySelectorAll('article')){
  for(const [i,n] of item.querySelectorAll('.kicker,h2,p,.under').entries())add(hosts,n,i*83)
 }
 for(const section of document.querySelectorAll('main section:not(#home)')){
  const kicker=section.querySelector('.kicker'),head=section.querySelector('h2');
  add(section,kicker,0);add(section,head,kicker?65:0);
  for(const [i,n] of section.querySelectorAll('.wrap > p, .wrap.split > div:first-child > :is(h3,p), .arrival-message > p, .wrap > .actions').entries()){
   add(section,n,96+Math.min(i,3)*54);
  }
  for(const [i,n] of section.querySelectorAll('.rules > div, .awards > div, .questions summary, .foot-cols > *').entries()){
   add(section,n,64+(i%3)*45);
  }
  for(const item of section.querySelectorAll('.steps li')){
   for(const [i,n] of item.querySelectorAll('.when,h3,p').entries())add(section,n,58*i);
  }
 }
 document.addEventListener('focusin',e=>{
  for(const node of cues.keys())if(node.contains(e.target))release(node);
  for(const [node,fx] of playing)if(node.contains(e.target))fx.cancel();
 });
 media.addEventListener('change',()=>{if(quiet())finish()});
 addEventListener('beforeprint',finish);
})();
