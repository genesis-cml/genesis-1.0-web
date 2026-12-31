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
const sample=false;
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
function renderPendingStatus(data){
 document.body.classList.remove('manage');delete document.body.dataset.domain;
 const isPayment=data.stage==='payment';
 desk.innerHTML=`<div class="entry">
   <div class="access">
    <div class="label">${icon('tickets')} Registration status</div>
    <h1>${E(data.name)}</h1>
    <p>${E(data.domain)} · ${data.count} members</p>
    <div style="margin:1rem 0;padding:1rem;border:1px solid var(--line,rgba(255,255,255,.15));border-radius:10px">
     <p style="margin:0 0 .5rem"><strong>Payment status:</strong> ${isPayment?'Payment pending':'Submitted for verification'}</p>
     <p style="margin:0"><strong>Team acceptance:</strong> ${isPayment?'Complete payment first':'Awaiting organiser approval'}</p>
     ${data.correction?`<p style="margin:.6rem 0 0;color:#ff9b9b"><b>Note:</b> ${E(data.correction)}</p>`:''}
    </div>
    <div style="display:flex;gap:.75rem;flex-wrap:wrap;margin:1rem 0">
     <a class="button" href="/register" style="display:inline-flex;align-items:center;gap:.5rem;text-decoration:none"><span>${isPayment?'Complete payment':'View registration'}</span><i aria-hidden="true">${icon('arrow')}</i></a>
     <button type="button" class="minor" id="refresh-status">Refresh status</button>
    </div>
   </div>
   ${boardMarkup()}
 </div>`;
 followProgramme();
 desk.querySelectorAll('.pw-toggle').forEach(btn=>{
  btn.onclick=()=>{
   const inp=btn.previousElementSibling;
   const show=inp.type==='password';
   inp.type=show?'text':'password';
   btn.innerHTML=icon(show?'hide':'eye');
   btn.setAttribute('aria-label',show?'Hide password':'Show password');
  };
 });
 $('#refresh-status').onclick=()=>run();
}
function login(message='',signedInEmail='',mustSetPassword=false){
 const authErr=currentUrl.searchParams.get('auth_error')||'';
 if(authErr){history.replaceState(null,'','/desk');message=authErr;}
 document.body.classList.remove('manage');delete document.body.dataset.domain;
 desk.innerHTML=`<div class="entry">
   <div class="access">
    <div class="label">${icon('tickets')} Participant access</div>
    <h1>${mustSetPassword?'Set your password':'Team dashboard'}</h1>
    ${signedInEmail&&mustSetPassword
     ?`<p>Signed in as <b>${E(signedInEmail)}</b>. Set a password for your account before continuing.</p>
       <form id="reset-pw-form" style="margin:1rem 0;display:grid;gap:.6rem">
        <div class="code-label"><label for="reset-pw">New password (at least 8 characters)</label></div>
        <div class="field">${icon('lock')}<input id="reset-pw" name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="New password (8+ chars)"><button class="icon pw-toggle" type="button" aria-label="Show password">${icon('eye')}</button></div>
        <div class="code-label"><label for="reset-pw-confirm">Confirm password</label></div>
        <div class="field">${icon('lock')}<input id="reset-pw-confirm" name="confirm" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Confirm password"><button class="icon pw-toggle" type="button" aria-label="Show password">${icon('eye')}</button></div>
        <button type="submit"><span>Save password &amp; continue</span><i aria-hidden="true">${icon('arrow')}</i></button>
        <small id="reset-pw-msg" role="status"></small>
       </form>`
     :signedInEmail
     ?`<p>Signed in as <b>${E(signedInEmail)}</b>, but no verified team was found for this account yet.</p>
       <div style="display:flex;gap:.75rem;flex-wrap:wrap;margin:1rem 0">
        <a class="button" href="/register" style="display:inline-flex;align-items:center;gap:.5rem;text-decoration:none"><span>Check registration</span><i aria-hidden="true">${icon('arrow')}</i></a>
        <a class="minor" href="/auth/logout?return_to=%2Fdesk" style="display:inline-flex;align-items:center;text-decoration:none">Switch Google account</a>
       </div>`
     :`<p>Sign in with your email &amp; password, or use Google below.</p>
       <form id="pw-login">
        <div class="code-label"><label for="login-email">Registered email address</label></div>
        <div class="field" style="margin-bottom:.6rem"><input id="login-email" name="email" type="email" required autocomplete="email" placeholder="you@gmail.com"></div>
        <div class="code-label"><label for="login-pw">Account password</label></div>
        <div class="field">${icon('lock')}<input id="login-pw" name="password" type="password" required minlength="8" maxlength="128" autocomplete="current-password" placeholder="Enter your password"><button class="icon pw-toggle" type="button" aria-label="Show password">${icon('eye')}</button></div>
        <span class="error" id="login-error" role="alert"></span>
        <button type="submit"><span>Sign in with password</span><i aria-hidden="true">${icon('arrow')}</i></button>
        <p style="margin:.6rem 0 0"><a href="/auth/google?callbackUrl=%2Fdesk%3Freset_pw%3D1"><small>Forgot password? Verify with Google to reset</small></a></p>
       </form>
       <div class="login-or"><span>or</span></div>
       <a class="button ticket-google" href="/auth/google?callbackUrl=%2Fdesk"><img src="/google.png" alt="" width="18" height="18"><span>Sign in with Google</span><i aria-hidden="true">${icon('arrow')}</i></a>`}
    ${message?`<p class="error" role="alert">${E(message)}</p>`:''}
    <div class="support">
     <span>New team? <a href="/register">Register your team</a></span>
     <a href="/#contact">Get help</a></div>
   </div>
   ${boardMarkup()}
 </div>`;
 followProgramme();
 desk.querySelectorAll('.pw-toggle').forEach(btn=>{
  btn.onclick=()=>{
   const inp=btn.previousElementSibling;
   const show=inp.type==='password';
   inp.type=show?'text':'password';
   btn.innerHTML=icon(show?'hide':'eye');
   btn.setAttribute('aria-label',show?'Hide password':'Show password');
  };
 });
 if($('#reset-pw-form'))$('#reset-pw-form').onsubmit=e=>{
  e.preventDefault();
  const f=e.currentTarget,msg=$('#reset-pw-msg');
  msg.textContent='';
  const pw=f.elements.password.value,confirm=f.elements.confirm?.value;
  if(confirm!==undefined&&pw!==confirm){msg.textContent='Passwords do not match.';return}
  busy(f.querySelector('button'),async()=>{
   const res=await fetch('/auth/set-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pw})});
   const out=await res.json().catch(()=>({}));
   if(!res.ok){msg.textContent=out.error||'Could not save password.';return}
   history.replaceState(null,'','/desk');
   await run();
   status('Password updated.');
  });
 };
 if($('#pw-login'))$('#pw-login').onsubmit=e=>{
  e.preventDefault();
  const f=e.currentTarget,err=$('#login-error');
  err.textContent='';
  busy(f.querySelector('button[type=submit]'),async()=>{
   const res=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:f.elements.email.value.trim(),password:f.elements.password.value,returnTo:'/desk'})});
   const out=await res.json().catch(()=>({}));
   if(!res.ok){err.textContent=out.error||'Invalid email or password.';return}
   if(out.needsGoogleVerify&&out.verifyUrl){location.assign(out.verifyUrl);return}
   run();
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
  <div><div class="label">${team.demo?"Passes are not valid for entry":"Team dashboard"}</div><h1>${E(team.name)}</h1>
  <p class="team-meta"><span>${E(team.domain)}</span>${team.college?E(team.college)+' · ':''}${team.members.length} ${team.members.length===1?'member':'members'}</p></div>
  ${sample?'':`<div class="account"><button class="minor" id="leave">Sign out</button><small id="sync" role="status">${synced(team.serverTime)}</small></div>`}
 </div>
 <nav class="jump" aria-label="Dashboard sections"><a href="#challenge">Challenge</a><a href="#presentation">Submission</a><a href="#participants">Passes</a><a href="#bulletins">Updates</a></nav>
 <nav class="phone-tabs" aria-label="Team dashboard"><a id="show-overview" href="#challenge">Overview</a><a id="show-passes" href="#participants">Passes</a><a id="show-updates" href="#bulletins">Updates</a></nav>
 ${!sample&&currentUrl.searchParams.get('reset_pw')==='1'?`<section id="reset-pw-banner" style="margin-bottom:1rem"><h2>Reset your password</h2><p>Your Google account is verified. Enter a new password for Email + Password login.</p><form id="reset-pw-form" style="display:flex;gap:.5rem;flex-wrap:wrap"><input name="password" type="password" required minlength="8" maxlength="128" placeholder="New password (8+ chars)" style="flex:1;min-width:180px"><button type="submit" class="minor">Save new password</button></form><small id="reset-pw-msg" role="status"></small></section>`:''}
 ${team.deadline?`<div class="round apart"><div><strong>${E(team.stage||'Current round')}</strong><small>Ends ${fmt(team.deadline)}</small></div><time id="clock" role="timer"></time></div>`:''}
 <div class="columns"><div>
 <section id="challenge"><div class="apart"><h2>${icon('file')}Problem statement</h2>
 <span class="state ${ready?'good':''}">${ready?icon('ok')+'Released':icon('lock')+'Locked'}</span></div>
 <p id="brief">${ready?E(team.brief):'Your challenge will appear here when the organisers release it on campus.'}</p>
 ${team.released?`<small>Released ${fmt(team.released)}</small>`:''}</section>
 <section id="presentation"><div class="apart"><h2>${icon('upload')}Project &amp; Presentation</h2>
 <span class="state ${team.uploads?'good':''}">${team.uploads?'Open':icon('lock')+'Closed'}</span></div>
 ${hasDeck?`<p class="good">Received ${fmt(team.uploaded)}</p><button class="text-btn" id="slides">${E(team.filename)}</button>`:''}
 ${team.uploads?`<form id="submit">
  <label>PowerPoint file · PPT or PPTX, up to 15 MB<input required name="file" type="file" accept=".ppt,.pptx"></label>
  <div id="upload-progress" hidden style="display:grid;gap:.35rem;margin:.25rem 0">
   <progress id="upload-bar" value="0" max="100" style="width:100%"></progress>
   <small id="upload-msg" role="status"></small>
  </div>
  <button type="submit">${hasDeck?'Replace presentation':'Upload presentation'}</button></form>`:
  hasDeck?'<p>Submissions are closed. You can still download your file.</p>':'<p>Organisers open submissions after Round 1. Prepare a PPT or PPTX file up to 15 MB.</p>'}
 <hr style="margin:1.25rem 0;border:0;border-top:1px solid var(--line,rgba(255,255,255,.12))">
 <div class="apart" style="margin-bottom:.5rem"><h3>GitHub repository</h3>${team.github_url?'<span class="state good">Saved</span>':''}</div>
 ${team.github_url?`<p><a target="_blank" rel="noopener" href="${E(team.github_url)}">${E(team.github_url)}</a></p>`:''}
 <form id="github-form" style="display:grid;gap:.6rem">
  <label>GitHub repository URL<input name="url" type="url" required maxlength="300" placeholder="https://github.com/owner/repo" value="${E(team.github_url||'')}"></label>
  <button type="submit" class="minor">${team.github_url?'Update GitHub link':'Save GitHub link'}</button>
 </form>
 </section>
 ${team.invite?`<section id="invite-box"><div class="apart"><h2>Team invitation</h2><code>${E(team.invite.code)}</code></div>
  <p>Share this invite code or link with teammates (up to 4 members total).</p>
  <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin:.6rem 0">
   <button type="button" class="minor" id="copy-invite-code">Copy code</button>
   <button type="button" class="minor" id="copy-invite-link">Copy invite link</button>
  </div>
  ${team.invite.isLead&&team.invite.pending?.length?`<div style="margin-top:.8rem"><strong>Pending join requests (${team.invite.pending.length})</strong><ul style="list-style:none;padding:0;margin:.4rem 0;display:grid;gap:.5rem">${team.invite.pending.map(m=>`<li style="display:flex;justify-content:space-between;align-items:center;gap:.5rem"><span>${E(m.name)} · <small>${E(m.email)}</small></span><span style="display:flex;gap:.4rem"><button type="button" class="minor" data-accept="${E(m.email)}">Accept</button><button type="button" class="text-btn" data-decline="${E(m.email)}">Decline</button></span></li>`).join('')}</ul></div>`:''}
 </section>`:''}
 <section id="participants"><div class="apart"><h2>${icon('tickets')}Team members &amp; QR passes</h2>${sample?'':'<button class="minor" id="print">Print all</button>'}</div>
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
  if($('#reset-pw-form'))$('#reset-pw-form').onsubmit=e=>{
   e.preventDefault();
   const f=e.currentTarget,msg=$('#reset-pw-msg');
   msg.textContent='';
   busy(f.querySelector('button'),async()=>{
    const res=await fetch('/auth/set-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:f.elements.password.value})});
    const out=await res.json().catch(()=>({}));
    if(!res.ok){msg.textContent=out.error||'Could not save password.';return}
    history.replaceState(null,'','/desk');
    status('Password updated!');
    $('#reset-pw-banner')?.remove();
   });
  };
  $('#leave').onclick=()=>{if(teamCode){saveCode('');run();scrollTo(0,0);desk.focus()}else location.assign('/auth/logout?return_to=%2Fdesk')};
  $('#print').onclick=()=>window.print();
  if($('#slides'))$('#slides').onclick=e=>busy(e.currentTarget,async()=>download(await request('download',teamCode?{code:teamCode}:{},true),team.filename));
  if($('#submit')){
   $('#submit').onsubmit=upload;
   $('#submit input').onchange=e=>{if(!e.target.files.length&&pending)renderTeam(pending)};
  }
  if($('#github-form'))$('#github-form').onsubmit=e=>{
   e.preventDefault();
   const f=e.currentTarget,url=f.elements.url.value.trim();
   busy(f.querySelector('button'),async()=>{
    await request('submitGithub',{...(teamCode?{code:teamCode}:{}),url});
    status('GitHub repository link saved.');
    await sync(true);
   });
  };
  if($('#copy-invite-code'))$('#copy-invite-code').onclick=e=>busy(e.currentTarget,async()=>{await navigator.clipboard.writeText(team.invite.code);status('Invite code copied.')});
  if($('#copy-invite-link'))$('#copy-invite-link').onclick=e=>busy(e.currentTarget,async()=>{await navigator.clipboard.writeText(team.invite.inviteUrl);status('Invite link copied.')});
  desk.querySelectorAll('[data-accept]').forEach(btn=>btn.onclick=e=>busy(e.currentTarget,async()=>{await request('approveInviteMember',{code:team.invite.code,email:btn.dataset.accept});status('Member accepted.');await sync(true)}));
  desk.querySelectorAll('[data-decline]').forEach(btn=>btn.onclick=e=>busy(e.currentTarget,async()=>{await request('declineInviteMember',{code:team.invite.code,email:btn.dataset.decline});status('Request declined.');await sync(true)}));
 }
 if(previous)$(previous)?.focus({preventScroll:true});
}
addEventListener('beforeprint',()=>{
 if(!sample&&$('#printable')&&active)$('#printable').innerHTML=ids(active);
});
addEventListener('afterprint',()=>{if($('#printable'))$('#printable').replaceChildren()});
async function fileFingerprint(file){
 const head=await file.slice(0,65536).arrayBuffer();
 const meta=new TextEncoder().encode(file.name+':'+file.size+':'+file.lastModified+':');
 const buf=new Uint8Array(meta.byteLength+head.byteLength);
 buf.set(meta);buf.set(new Uint8Array(head),meta.byteLength);
 const digest=await crypto.subtle.digest('SHA-256',buf);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
function upload(e){
 e.preventDefault();
 const form=e.currentTarget,file=form.elements.file.files[0],n=route;
 if(!file||!file.size||file.size>15*1048576||!/\.(pptx|ppt)$/i.test(file.name))return status('Choose a non-empty PPT or PPTX up to 15 MB.',true);
 if(active.filename&&!confirm('Replace '+active.filename+' for '+active.name+'?'))return;
 const prog=$('#upload-progress'),bar=$('#upload-bar'),msg=$('#upload-msg'),btn=form.querySelector('button[type=submit]');
 busy(btn,async()=>{
  uploading=true;seq++;form.elements.file.disabled=true;
  if(prog)prog.hidden=false;
  try{
   const chunkSize=1048576,totalChunks=Math.ceil(file.size/chunkSize);
   const fingerprint=await fileFingerprint(file);
   const initRes=await fetch('/api/upload/init',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fingerprint,filename:file.name,size:file.size,totalChunks})});
   const init=await initRes.json().catch(()=>({}));
   if(!initRes.ok)throw Error(init.error||'Could not start upload.');
   const done=new Set(init.uploadedChunks||[]);
   const updateUI=()=>{
    const pct=Math.round((done.size/totalChunks)*100);
    if(bar)bar.value=pct;
    if(msg)msg.textContent=done.size?`Uploaded ${done.size} of ${totalChunks} chunks (${pct}%)…`:'Starting upload…';
   };
   updateUI();
   if(done.size&&done.size<totalChunks&&msg)msg.textContent=`Resuming from checkpoint (${done.size}/${totalChunks} chunks saved)…`;
   for(let i=0;i<totalChunks;i++){
    if(done.has(i))continue;
    const chunk=file.slice(i*chunkSize,Math.min(file.size,(i+1)*chunkSize));
    const res=await fetch('/api/upload/chunk',{method:'POST',headers:{'X-Upload-Id':init.uploadId,'X-Chunk-Index':String(i)},body:chunk});
    if(!res.ok){
     const err=await res.json().catch(()=>({}));
     throw Error(err.error||`Connection interrupted at chunk ${i+1}/${totalChunks}. Click Upload again to resume.`);
    }
    done.add(i);
    updateUI();
   }
   if(msg)msg.textContent='Verifying & saving presentation…';
   const compRes=await fetch('/api/upload/complete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uploadId:init.uploadId})});
   const comp=await compRes.json().catch(()=>({}));
   if(!compRes.ok)throw Error(comp.error||'Could not finalize presentation.');
   if(n===route){
    form.reset();
    if(prog)prog.hidden=true;
    status('Presentation received.');
   }
  }catch(err){
   if(msg)msg.textContent=err.message||'Connection lost. Click Upload to resume from checkpoint.';
   throw err;
  }finally{
   uploading=false;form.elements.file.disabled=false;
   if(n===route&&!form.elements.file.files.length)await sync(true);
  }
 });
}
async function sync(force=false){
 if(sample||document.hidden||uploading||(!teamCode&&!active)||!$('#sync'))return;
 if(checking&&!force)return;
 checking=true;
 const check=++seq;
 try{
  const team=teamCode?await request('team',{code:teamCode}):await request('myTeam');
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
 const poll=()=>{watch=setTimeout(async()=>{const tick=watch;await sync();if(watch===tick&&(teamCode||active))poll()},Math.min(60000,12000*2**Math.min(failures,3))+Math.random()*2600)};
 failures=0;poll();
}
function syncDeskAuth(signedIn,email=''){
 const btn=$('#auth-btn');
 if(!btn)return;
 if(signedIn){
  btn.textContent='Logout';
  btn.href='/auth/logout?return_to=%2Fdesk';
  btn.title=email?'Signed in as '+email:'Sign out';
 }else{
  btn.textContent='Sign in';
  btn.href='/auth/google?callbackUrl=%2Fdesk';
  btn.title='Sign in with Google';
 }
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
 saveCode('');
 let sessionInfo=null;
 try{sessionInfo=await fetch('/auth/session',{cache:'no-store'}).then(r=>r.json())}catch{}
 const resetMode=currentUrl.searchParams.get('reset_pw')==='1';
 if(sessionInfo?.authenticated&&(!sessionInfo.hasPassword||resetMode)){
  syncDeskAuth(true,sessionInfo.user?.email||'');
  return login('',sessionInfo.user?.email||'',true);
 }
 try{
  const team=await request('myTeam');
  if(n===route){
   syncDeskAuth(true);
   if(team.pendingApproval)return renderPendingStatus(team);
   renderTeam(team);startWatch();return;
  }
 }catch(e){
  if(n===route){
   const signedInEmail=sessionInfo?.authenticated?(sessionInfo.user?.email||''):'';
   if(signedInEmail){location.replace('/register');return}
   syncDeskAuth(false,'');
   login('', '');
  }
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&watch)sync()});
run();
