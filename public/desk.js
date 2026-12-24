'use strict';
const symbols={
  arrow:'M4 12h16m-6-6 6 6-6 6',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'M3 3l18 18M9 5q7-2 13 7l-3 4M6 7l-4 5q6 9 14 6',
  file:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h4',
  upload:'M3 3h18v13H3zM12 16v5m-5 0 5-3 5 3M7 11l3-4 4 5 2-3 2 2',
  tickets:'M3 4h18v6a2 2 0 0 0 0 4v6H3v-6a2 2 0 0 0 0-4ZM15 4v3m0 4v2m0 4v3',
  calendar:'M3 5h18v16H3zM3 10h18M7 3v4M17 3v4',
  place:'M20 10Q20 15 12 22Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  lock:'M4 10h16v11H4zM7 10V7a5 5 0 1 1 10 0v3M12 14v3',
  bell:'M3 17h18l-2-3V9a7 7 0 0 0-14 0v5ZM10 20q2 3 4 0',
  close:'M5 5l14 14M19 5 5 19', ok:'M4 12l5 5 11-11', qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM21 14v3M15 21h6',
  list:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[k]}"/></svg>`;
const currentUrl=new URL(location.href);
const sample=currentUrl.searchParams.get('preview')==='team'&&!currentUrl.searchParams.get('pass');
const domainArtwork={'Software Development':'software','AI & ML':'intelligence','Cybersecurity':'security'};
function sampleDomain(){
 let chosen=currentUrl.searchParams.get('domain');
 if(!chosen)try{chosen=sessionStorage.getItem('genesis.domain')}catch{}
 return domains.includes(chosen)?chosen:domains[0];
}
const sampleTeam={
 name:'Team Meridian',college:'Sample College',domain:sampleDomain(),serverTime:Date.now(),schedule:EventTime.initial,
 members:['Asha Rao','Kiran Das','Meera Iyer','Rohan Dev'].map((name,i)=>({name,logs:i<2?[{kind:'attendance'}]:[]})),
 notices:[{message:'Show your personal pass at the check-in desk.'},{message:'Problem statements will be released on campus.'}]
};
let checking=false,failures=0,watch, active, pending, uploading=false, seq=0;
const passWindow=$('#pass-window');
function saveCode(code){
 teamCode=code;
 try{if(code)sessionStorage.setItem('genesis.team',code);else sessionStorage.removeItem('genesis.team')}catch{}
}
try{teamCode=sessionStorage.getItem('genesis.team')||''}catch{}
function login(message=''){
 document.body.classList.remove('manage');delete document.body.dataset.domain;
 desk.innerHTML=`<div class="entry">
   <div class="access">
    <div class="label">${icon('tickets')} Participant access</div>
    <h1>Team dashboard</h1>
    <p>Use the private code issued to your team lead.</p>
    <form id="login">
     <div class="code-label"><label for="team-code">Team code</label><a href="/register" class="find-code">Find code or QR pass</a></div>
     <div class="field">${icon('lock')}<input id="team-code" name="code" type="password" required autocomplete="off" maxlength="64" placeholder="Enter your team code" spellcheck="false" autocapitalize="none" aria-describedby="login-error">
      <button class="icon" type="button" id="reveal" aria-label="Show team code">${icon('eye')}</button></div>
     <span class="error" id="login-error" role="alert">${E(message)}</span>
     <button type="submit"><span>Open dashboard</span><i aria-hidden="true">${icon('arrow')}</i></button>
    </form>
    <div class="support"><span>New here? <a href="/register">Register your team</a></span>
     <a href="/#contact">Get help</a></div>
    <a class="preview-link" href="/demo/desk">${icon('list')} Preview a sample dashboard</a>
   </div>
   ${boardMarkup()}
 </div>`;
 followProgramme();
 const input=$('#team-code'),toggle=$('#reveal');
 toggle.onclick=()=>{
  const show=input.type==='password';
  input.type=show?'text':'password';
  toggle.innerHTML=icon(show?'hide':'eye');
  toggle.setAttribute('aria-label',show?'Hide team code':'Show team code');
 };
 input.oninput=()=>{$('#login-error').textContent='';input.removeAttribute('aria-invalid')};
 $('#login').onsubmit=e=>{
  e.preventDefault();const code=input.value.trim();
  if(!code){input.value='';input.reportValidity();return}
  busy(e.submitter||$('#login [type=submit]'),async()=>{
   let team;
   try{team=await request('team',{code})}catch(err){$('#login-error').textContent=err.message;input.setAttribute('aria-invalid','true');input.focus();return}
   saveCode(code);renderTeam(team);startWatch();desk.focus();
  });
 };
}
function roster(team){
 return team.members.map((m,i)=>{
  const present=m.logs.some(l=>l.kind==='attendance');
  return `<li><div class="member-info"><span class="initials" aria-hidden="true">${E(m.name.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase())}</span>
  <div><strong>${E(m.name)}</strong><small class="${present?'good':''}">${present?'Checked in':'Awaiting check-in'}</small></div></div>
  <button class="minor" data-pass="${i}">${icon('qr')} View pass</button></li>`;
 }).join('');
}
function openPass(team,index){
 const m=team.members[index];
 const stamps=Object.entries(kinds).map(([key,name])=>{
  const log=m.logs.find(l=>l.kind===key);
  return `<li>${name}<span class="${log?'good':''}">${log?icon('ok')+'Recorded':'Pending'}</span></li>`;
 }).join('');
 passWindow.innerHTML=`<div class="apart"><div class="label">GENESIS 1.0 · ${sample?'Sample':'Participant'} pass</div><button class="icon" aria-label="Close pass" id="close-pass">${icon('close')}</button></div>
 <h2 id="pass-title">${E(m.name)}</h2><p>${E(team.name)} · ${E(team.domain)}</p>
 ${sample?'<div class="dummy">'+icon('qr')+'<small>Sample only · No valid QR</small></div>':svgFor(m.pass)}
 <ul class="stamps">${stamps}</ul>
 ${sample?'':'<button id="save-pass">Save QR code</button>'}`;
 $('#close-pass').onclick=()=>passWindow.close();
 if(!sample)$('#save-pass').onclick=()=>download(new Blob([svgFor(m.pass)],{type:'image/svg+xml'}),'GENESIS-'+m.name+'.svg');
 passWindow.showModal();
}
passWindow.onclick=e=>{if(e.target===passWindow){const b=passWindow.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)passWindow.close()}};
const synced=ms=>'Last updated '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'numeric',second:'numeric'}).format(ms)+' IST';
function selectPanel(){
 const strip=$('.phone-tabs');
 if(!strip)return;
 const panel=['#participants','#bulletins'].includes(location.hash)?location.hash.slice(1):'challenge';
 desk.dataset.panel=panel;
 for(const link of strip.querySelectorAll('a')){
  if(link.hash==='#'+panel)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
}
addEventListener('hashchange',selectPanel);
addEventListener('popstate',selectPanel);
function renderTeam(team){
 clearInterval(programmeLoop);
 const oldFocus=document.activeElement;
 const previous=oldFocus.dataset.pass!==undefined?`[data-pass="${oldFocus.dataset.pass}"]`:oldFocus.id&&desk.contains(oldFocus)?'#'+CSS.escape(oldFocus.id):'';
 active=team;pending=null;teamSig=sign(team);
 const schedule=team.schedule||EventTime.initial;
 const ready=Boolean(team.brief),hasDeck=!!team.filename;
 document.body.dataset.domain=domainArtwork[team.domain]||'software';
 document.body.classList.add('manage');
 desk.innerHTML=`
 ${sample?'<div class="example"><span>Read-only preview</span><select id="preview-domain" aria-label="Preview a domain"></select><a href="/desk">Exit preview</a></div>':''}
 <div class="team-heading apart"><canvas aria-hidden="true" class="team-device"></canvas>
  <div><div class="label">${team.demo?"Demo · Passes are not valid for entry":"Team dashboard"}</div><h1>${E(team.name)}</h1>
  <p class="team-meta"><span>${E(team.domain)}</span>${team.college?E(team.college)+' · ':''}${team.members.length} ${team.members.length===1?'member':'members'}</p></div>
  ${sample?'':`<div class="account"><button class="minor" id="leave">Sign out</button><small id="sync" role="status">${synced(team.serverTime)}</small></div>`}
 </div>
 <nav class="jump" aria-label="Dashboard sections"><a href="#challenge">Challenge</a><a href="#presentation">Submission</a><a href="#participants">Passes</a><a href="#bulletins">Updates</a></nav>
 <nav class="phone-tabs" aria-label="Team dashboard"><a id="show-overview" href="#challenge">Overview</a><a id="show-passes" href="#participants">Passes</a><a id="show-updates" href="#bulletins">Updates</a></nav>
 ${team.deadline?`<div class="round apart"><div><strong>${E(team.stage||'Current round')}</strong><small>Ends ${fmt(team.deadline)}</small></div><time id="clock" role="timer"></time></div>`:''}
 <div class="columns"><div>
 <section id="challenge"><div class="apart"><h2>${icon('file')}Problem statement</h2>
 <span class="state ${ready?'good':''}">${ready?icon('ok')+'Released':icon('lock')+'Locked'}</span></div>
 <p id="brief">${ready?E(team.brief):'Your challenge will appear here when the organisers release it on campus.'}</p>
 ${team.released?`<small>Released ${fmt(team.released)}</small>`:''}</section>
 <section id="presentation"><div class="apart"><h2>${icon('upload')}Presentation</h2>
 <span class="state ${team.uploads?'good':''}">${team.uploads?'Open':icon('lock')+'Closed'}</span></div>
 ${hasDeck?`<p class="good">Received ${fmt(team.uploaded)}</p><button class="text-btn" id="slides">${E(team.filename)}</button>`:''}
 ${team.uploads?`<form id="submit">
  <label>PowerPoint file · PPT or PPTX, up to 15 MB<input required name="file" type="file" accept=".ppt,.pptx"></label>
  <button type="submit">${hasDeck?'Replace presentation':'Upload presentation'}</button></form>`:
  hasDeck?'<p>Submissions are closed. You can still download your file.</p>':'<p>Organisers open submissions after Round 1. Prepare a PPT or PPTX file up to 15 MB.</p>'}
 </section>
 <section id="participants"><div class="apart"><h2>${icon('tickets')}Participant passes</h2>${sample?'':'<button class="minor" id="print">Print all</button>'}</div>
 <p>Show your individual QR code at check-in and meals.</p><ul class="people">${roster(team)}</ul></section>
 </div><aside><section class="when"><div class="event-logo"><img data-genesis-mark src="/mark${document.documentElement.dataset.theme==='light'?'-day':''}.webp" width="768" height="512" alt="GENESIS 1.0"></div>
 <div>${icon('calendar')}<div><strong>${E(EventTime.dates(schedule))}</strong><small>${E(EventTime.time(schedule))}</small></div></div>
 <div>${icon('place')}<div><strong>Global Academy of Technology</strong><small>Bengaluru · <a target="_blank" rel="noopener" href="https://maps.app.goo.gl/ZxiKZDX2ZfqTRvaz6">Directions</a></small></div></div></section>
 <section id="bulletins"><h2>${icon('bell')}Event updates</h2><ul>${(team.notices||[]).map(n=>`<li>${E(n.message)}${n.updated?`<small>${fmt(n.updated)}</small>`:''}</li>`).join('')||'<li>No announcements yet.</li>'}</ul></section>
 <p class="help">Questions? <a href="/#contact">Contact organisers</a></p></aside></div>
 <div id="printable"></div>`;
 DomainArt.set($('.team-device'),document.body.dataset.domain);
 selectPanel();
 for(const link of desk.querySelectorAll('.phone-tabs a'))link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();if(location.hash!==link.hash)history.pushState(null,'',link.hash);selectPanel();
 };
 if(sample){
  const selector=$('#preview-domain');
  domains.forEach(d=>selector.add(new Option(d,d,false,d===team.domain)));
  selector.onchange=()=>{
   const url=new URL(location.href);
   url.searchParams.set('domain',selector.value);history.replaceState(history.state,'',url);
   sampleTeam.domain=selector.value;renderTeam(sampleTeam);
  };
 }
 clock(team);
 desk.querySelectorAll('[data-pass]').forEach(b=>b.onclick=()=>openPass(team,Number(b.dataset.pass)));
 if(!sample){
  $('#leave').onclick=()=>{saveCode('');run();scrollTo(0,0);desk.focus()};
  $('#print').onclick=()=>window.print();
  if($('#slides'))$('#slides').onclick=e=>busy(e.currentTarget,async()=>download(await request('download',{code:teamCode},true),team.filename));
  if($('#submit')){
   $('#submit').onsubmit=upload;
   $('#submit input').onchange=e=>{if(!e.target.files.length&&pending)renderTeam(pending)};
  }
 }
 if(previous)$(previous)?.focus({preventScroll:true});
}
addEventListener('beforeprint',()=>{
 if(!sample&&$('#printable')&&active)$('#printable').innerHTML=ids(active);
});
addEventListener('afterprint',()=>{if($('#printable'))$('#printable').replaceChildren()});
function upload(e){
 e.preventDefault();
 const form=e.currentTarget,body=new FormData(form),file=body.get('file'),n=route;
 if(!file.size||file.size>15*1048576||!/\.(pptx|ppt)$/i.test(file.name))return status('Choose a non-empty PPT or PPTX up to 15 MB.',true);
 if(active.filename&&!confirm('Replace '+active.filename+' for '+active.name+'?'))return;
 body.set('code',teamCode);
 busy(form.querySelector('button'),async()=>{
  uploading=true;seq++;form.elements.file.disabled=true;
  try{
   await request('submit',body);
   if(n===route){form.reset();status('Presentation received.')}
  }finally{
   uploading=false;form.elements.file.disabled=false;
   if(n===route)await sync(!form.elements.file.files.length);
  }
 });
}
async function sync(force=false){
 if(sample||document.hidden||uploading||!teamCode||!$('#sync'))return;
 if(checking&&!force)return;
 checking=true;
 const check=++seq;
 try{
  const team=await request('team',{code:teamCode});
  if(check!==seq)return;
  failures=0;
  if(sign(team)!==teamSig||force){
   if(passWindow.open||(!force&&$('#submit input')?.files.length&&team.uploads)){
    pending=team;
    $('#sync').textContent=passWindow.open?'Updates available after closing pass.':'New updates. Finish or clear the file selection.';
    return;
   }
   renderTeam(team);
  }else{$('#sync').textContent=synced(team.serverTime);pending=null}
 }catch(e){
  if(check!==seq||!$('#sync'))return;
  if(e.message.includes('code not recognised')){saveCode('');run();return}
  failures++;$('#sync').textContent='Connection lost. Retrying automatically…';
 }finally{checking=false}
}
passWindow.onclose=()=>{if(pending&&!uploading&&!$('#submit input')?.files.length)renderTeam(pending)};
function startWatch(){
 clearTimeout(watch);
 const poll=()=>{watch=setTimeout(async()=>{const tick=watch;await sync();if(watch===tick&&teamCode)poll()},Math.min(60000,12000*2**Math.min(failures,3))+Math.random()*2600)};
 failures=0;poll();
}
async function run(){
 const n=++route;
 seq++;pending=active=null;passWindow.close();passWindow.replaceChildren();
 clearInterval(watch);clearInterval(timer);status();wait();
 const pass=currentUrl.searchParams.get('pass');
 if(pass){
  document.title='Participant pass · GENESIS 1.0';
  try{
   const p=await request('pass',{pass});
   desk.innerHTML='<div class="verify">'+title('Participant pass',p.team,[p.domain,p.college].filter(Boolean).join(' · '))+'<a class="button" href="/desk">Team dashboard</a></div>';
  }catch(e){desk.innerHTML='<div class="verify">'+title('Participant pass','Unable to read pass',e.message)+'<a href="/desk">Team dashboard</a></div>'}
  return;
 }
 if(sample)return renderTeam(sampleTeam);
 if(!teamCode)return login();
 try{
  const team=await request('team',{code:teamCode});
  if(n===route){renderTeam(team);startWatch()}
 }catch(e){if(n===route){if(e.message.includes('code not recognised'))saveCode('');login(e.message)}}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&watch)sync()});
run();
