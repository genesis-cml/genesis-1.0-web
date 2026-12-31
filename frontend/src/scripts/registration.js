'use strict';
const themeGlyphs={back:'<path d="m10 5-7 7 7 7M3 12h18"/>',check:'<path d="M4 12l5 5L20 6"/>',moon:'<path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'};
const glyph=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">'+(themeGlyphs[k]||'')+'</svg>';
let dayMode=false;try{dayMode=localStorage.getItem('genesis-theme')==='light'}catch{}
function drawTheme(){
 document.documentElement.dataset.theme=dayMode?'light':'dark';
 document.querySelectorAll('[data-mode]').forEach(b=>{
  b.title='Switch to '+(dayMode?'dark':'light')+' theme';b.setAttribute('aria-label',b.title);
  b.innerHTML=glyph(dayMode?'moon':'sun');
  b.onclick=()=>{dayMode=!dayMode;drawTheme();try{localStorage.setItem('genesis-theme',dayMode?'light':'dark')}catch{}};
 });
}
drawTheme();

const steps=['Team','Members','Passes'];
const draft={name:'',domain:'',college:'',size:2,members:[],step:'team',memberIndex:0};
try{draft.domain=new URLSearchParams(location.search).get('domain')||sessionStorage.getItem('genesis.domain')||''}catch{}
let reg,poll,submitting=false,authInfo={hasPassword:false};
const demoNote='';
const signIn=`<a class="button" href="/auth/google?callbackUrl=${encodeURIComponent(location.pathname+location.search)}" target="_top" style="display:inline-flex;align-items:center;gap:10px;justify-content:center"><img src="/google.png" alt="" width="18" height="18" style="width:18px;height:18px;border-radius:50%;background:#fff;padding:1px"><span>Sign in with Google</span></a>`;
function progress(step){
 $('#steps').innerHTML=steps.map((n,i)=>`<li ${step===i?'aria-current="step"':step>i?'class="past"':''}><span>${step>i?glyph('check'):i+1}</span>${n}</li>`).join('');
}
function render(step,heading,caption,body){
 progress(step);
 desk.innerHTML=`<div class="intro"><div class="label">${step<3?'Step '+(step+1)+' of 3':'GENESIS 1.0'}</div><h2>${E(heading)}</h2><p>${E(caption)}</p></div>${body}`;
 desk.focus({preventScroll:true});scrollTo(0,0);
}
function form(inner,label,back,submit){
 desk.insertAdjacentHTML('beforeend',`<form id="step-form">${inner}<p class="error" role="alert"></p>
 <div class="actions">${back?'<button type="button" id="back" class="link">'+glyph('back')+' Back</button>':'<span></span>'}
 <button type="submit">${label}<span class="next">${glyph('back')}</span></button></div></form>`);
 const f=$('#step-form');
 if(back)$('#back').onclick=()=>{if(!submitting)back(f)};
 f.onsubmit=async e=>{
  e.preventDefault();if(submitting)return;
  const button=f.querySelector('[type=submit]'),old=button.innerHTML,problem=f.querySelector('.error');
  problem.textContent='';submitting=true;button.disabled=true;button.textContent='Saving…';
  try{await submit(f)}
  catch(err){problem.textContent=err.message;problem.scrollIntoView({block:'center'})}
  finally{submitting=false;button.disabled=false;button.innerHTML=old}
 };
}
const eyeOpen='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"/></svg>';
const eyeClosed='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M9 5q7-2 13 7l-3 4M6 7l-4 5q6 9 14 6"/></svg>';
function bindPasswordToggles(rootEl=desk){
 rootEl.querySelectorAll('.pw-toggle').forEach(btn=>{
  btn.innerHTML=eyeOpen;
  btn.onclick=()=>{
   const inp=btn.previousElementSibling;
   const show=inp.type==='password';
   inp.type=show?'text':'password';
   btn.innerHTML=show?eyeClosed:eyeOpen;
   btn.setAttribute('aria-label',show?'Hide password':'Show password');
  };
 });
}
function signUpStep(){
 const authErr=new URLSearchParams(location.search).get('auth_error')||'';
 if(authErr)history.replaceState(null,'',location.pathname);
 render(0,'Sign in to register','Verify your Google account first to start your team registration.',
  (reg.demo?demoNote:'')+(authErr?`<p class="callout" role="alert">${E(authErr)}</p>`:'')+`<div class="auth-box">
   ${signIn}
   <p><small>Already registered? <a href="/desk">Sign in on Team Dashboard</a></small></p>
  </div>`);
}
function setPasswordStep(resetMode=false){
 render(0,resetMode?'Reset your password':'Create your password',
  'Your Google account is verified. Create a password so you can also sign in with Email + Password anytime.',
  (reg.demo?demoNote:''));
 form(`<label for="verified-email">Email address<input id="verified-email" type="email" readonly value="${E(reg.email)}"></label>
 <label for="new-pw">Create password (at least 8 characters)<div class="pw-field"><input id="new-pw" name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Create a password"><button type="button" class="pw-toggle" aria-label="Show password"></button></div></label>
 <label for="confirm-pw">Retype password<div class="pw-field"><input id="confirm-pw" name="confirm" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Retype your password"><button type="button" class="pw-toggle" aria-label="Show password"></button></div></label>`,
 resetMode?'Save new password':'Save password & continue',null,async f=>{
  const pw=f.elements.password.value,confirm=f.elements.confirm.value;
  if(pw.length<8)throw Error('Password must be at least 8 characters.');
  if(pw!==confirm)throw Error('Passwords do not match.');
  const res=await fetch('/auth/set-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pw})});
  const out=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(out.error||'Could not save password.');
  authInfo.hasPassword=true;
  const wasReset=location.search.includes('reset_pw=');
  if(wasReset)history.replaceState(null,'','/register');
  await refresh();
  status(wasReset?'Password updated.':'Password saved.');
 });
 bindPasswordToggles();
}
function saveDraftLocal(){
 try{sessionStorage.setItem('genesis.draft',JSON.stringify(draft))}catch{}
}
function loadDraftLocal(){
 try{
  const saved=JSON.parse(sessionStorage.getItem('genesis.draft')||'null');
  if(saved){
   if(saved.name)draft.name=saved.name;
   if(saved.domain)draft.domain=saved.domain;
   if(saved.college)draft.college=saved.college;
   if(saved.size>=2&&saved.size<=4)draft.size=saved.size;
   if(Array.isArray(saved.members))draft.members=saved.members;
   if(saved.step==='members'||saved.step==='team')draft.step=saved.step;
   if(Number.isInteger(saved.memberIndex)&&saved.memberIndex>=0&&saved.memberIndex<4)draft.memberIndex=saved.memberIndex;
  }
 }catch{}
}
loadDraftLocal();
function teamStep(){
 if(!reg.authenticated)return signUpStep();
 render(0,'Team details','Enter your team name, domain, and college name.',(reg.demo?demoNote:'')+
  `<p>Signed in as <b>${E(reg.email)}</b></p>`);
 form(`<label>Team name<input required maxlength="80" name="team" value="${E(draft.name)}" placeholder="Enter your team name" autocomplete="off"></label>
 <label>Domain<select name="domain" required>${opts([['','Choose a domain'],...domainList],draft.domain)}</select></label>`,'Continue to members',null,f=>{
  draft.name=f.elements.team.value.trim();draft.domain=f.elements.domain.value;
  if(!draft.name)throw Error('Enter a team name.');
  if(draft.size<2||draft.size>4)draft.size=2;
  draft.members.length=draft.size;
  if(!draft.members[0])draft.members[0]={};
  draft.members[0].email=reg.email;
  draft.members[0].sameCollege=true;
  draft.step='members';draft.memberIndex=0;
  saveDraftLocal();
  try{sessionStorage.setItem('genesis.domain',draft.domain)}catch{}
  membersStep(0);
 });
}
async function submitTeam(){
 const leadCollege=(draft.members[0]?.college||draft.college||'').trim();
 const people=draft.members.map((p,i)=>({
  name:p.name,
  email:i===0?reg.email:p.email,
  phone:p.phone,
  college:i===0||p.sameCollege!==false?leadCollege:p.college,
 }));
 await request('apply',{name:draft.name,domain:draft.domain,college:leadCollege,people:JSON.stringify(people),consent:'yes',mode:'live'});
 draft.members=[];
 try{sessionStorage.removeItem('genesis.draft')}catch{}
 await refresh();
}
function membersStep(index=0){
 const i=typeof index==='number'?index:0;
 draft.step='members';draft.memberIndex=i;saveDraftLocal();
 const p=draft.members[i]||{};
 const leadCollege=(draft.members[0]?.college||draft.college||'').trim();
 const sameCollege=i===0?true:(p.sameCollege!==false);
 function save(f){
  const same=i===0?true:Boolean(f.elements.sameCollege?.checked);
  const col=i===0?(f.elements.college?.value.trim()||''):(same?leadCollege:(f.elements.college?.value.trim()||''));
  if(i===0)draft.college=col;
  draft.members[i]={
   name:f.elements.name.value.trim(),
   email:i===0?reg.email:f.elements.email.value.trim(),
   phone:f.elements.phone.value.trim(),
   sameCollege:same,
   college:col,
  };
  saveDraftLocal();
 }
 render(1,'Participant details','Enter 2 to 4 members. Enter each member’s name exactly as printed on their College ID (cannot be changed later).',reg.demo?demoNote:'');
 form(`<div class="person-nav" aria-label="Team members">${Array.from({length:draft.size},(_,j)=>`<button type="button" class="${i===j?'':'secondary'}" ${i===j?'aria-current="step"':''} data-member="${j}">${j===0?'Lead':j+1}</button>`).join('')}${draft.size<4?'<button type="button" class="secondary" id="add-member">+ Add member</button>':''}</div>
   <div class="person"><h3>${i?'Member '+(i+1):'Team lead · 1'} of ${draft.size}${i>=2?' <button type="button" class="link" id="remove-member">Remove</button>':''}</h3>
   <label>Full name (as on College ID)<input name="name" maxlength="80" autocomplete="off" required placeholder="Exact name on College ID" value="${E(p.name)}"></label>
   <div class="pair"><label>Email address<input name="email" type="email" maxlength="254" autocomplete="off" required value="${E(i?p.email:reg.email)}" ${i?'':'readonly'}></label>
   <label>Mobile number<input name="phone" type="tel" autocomplete="off" required maxlength="25" placeholder="10-digit Indian mobile" value="${E(p.phone)}"></label></div>
   ${i?`<label class="consent"><input type="checkbox" name="sameCollege" ${sameCollege?'checked':''}><span>Same college as Team Lead (${E(leadCollege)})</span></label>
   <label id="other-college-wrap" ${sameCollege?'hidden':''}>College name<input name="college" maxlength="120" autocomplete="off" placeholder="Enter member’s college name" value="${E(sameCollege?'':p.college)}" ${sameCollege?'':'required'}></label>`
   :`<label>College name<input name="college" required maxlength="120" autocomplete="organization" placeholder="Enter Team Lead’s college name" value="${E(p.college||draft.college)}"></label>`}
   ${i===draft.size-1?'<label class="consent"><input type="checkbox" required><span>Each member agrees to share these details with the organisers for GENESIS registration and verification.</span></label>':''}
  </div>`,i===draft.size-1?'Complete registration':'Next member',f=>{save(f);if(i)membersStep(i-1);else{draft.step='team';saveDraftLocal();teamStep()}},async f=>{
  save(f);
  const seen=new Set();
  const baseCol=(draft.members[0]?.college||draft.college||'').trim();
  for(let j=0;j<=i;j++){
   const person=draft.members[j];
   const num=person?.phone.replace(/[\s()-]/g,'').replace(/^(\+91|91)(?=\d{10}$)/,'');
   const col=j===0||person?.sameCollege!==false?baseCol:person?.college;
   if(!person?.name||!person.email||!col||!/^[6-9]\d{9}$/.test(num)){
    if(j!==i){membersStep(j);status('Complete this member’s details first.',true);return}
    throw Error('Check the name, college, email and mobile number for member '+(j+1)+'.');
   }
   if(seen.has(num)||seen.has(person.email.toLowerCase()))throw Error('Use a unique email and mobile number for each member.');
   seen.add(num);seen.add(person.email.toLowerCase());
  }
  if(i+1<draft.size)membersStep(i+1);
  else await submitTeam();
 });
 const sameCb=$('#step-form [name="sameCollege"]');
 if(sameCb){
  sameCb.onchange=()=>{
   const wrap=$('#other-college-wrap'),inp=wrap.querySelector('input');
   wrap.hidden=sameCb.checked;
   inp.required=!sameCb.checked;
  };
 }
 if($('#add-member'))$('#add-member').onclick=e=>{save(e.currentTarget.form);draft.size=Math.min(4,draft.size+1);draft.members.length=draft.size;membersStep(draft.size-1)};
 if($('#remove-member'))$('#remove-member').onclick=()=>{draft.members.splice(i,1);draft.size=Math.max(2,draft.members.length);membersStep(Math.min(i,draft.size-1))};
 desk.querySelectorAll('[data-member]').forEach(btn=>btn.onclick=()=>{
  const j=+btn.dataset.member;
  if(j===i)return;
  if(j>i+1){status('Complete each member in order.',true);return}
  if(j>i){btn.form.requestSubmit(btn.form.querySelector('[type=submit]'));return}
  save(btn.form);membersStep(j);
 });
}
function resetTest(){
 if(!reg.demo||!reg.id||reg.stage!=='payment')return;
 desk.insertAdjacentHTML('beforeend','<button type="button" class="link restart" id="clear-test">Delete registration and start over</button>');
 $('#clear-test').onclick=e=>{if(!submitting&&confirm('Delete this test registration, sample files and passes?'))busy(e.currentTarget,async()=>{await request('clearTest',{id:reg.id});location.assign('/register')})};
}
function paymentStep(){
 const b=reg.bank;
 render(2,'Bank transfer',reg.name+' · '+reg.count+' members · ₹1,000 per team',
 (reg.demo?'<p class="callout"><b>Do not transfer money.</b> Enter a test reference such as GEN12345678 and attach a sample image.</p>':'')+
 (reg.correction?'<p class="callout"><b>Correct the payment proof</b><br>'+E(reg.correction)+'<br>Do not pay again.</p>':'')+
 '<dl>'+[['Amount','₹1,000'],['Account holder',b.holder],['Bank',b.bank],['Account number',b.account],['IFSC',b.ifsc]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+E(v)+'</dd></div>').join('')+'</dl><p>Return here with the same account to finish. If you have already transferred the fee, submit your proof only.</p>');
 form(`<label>UTR / transaction reference<input name="utr" required maxlength="35" minlength="8" pattern="[A-Za-z0-9]{8,35}" autocomplete="off" placeholder="Bank reference without spaces"></label>
 <label class="file">Transaction screenshot<input name="file" required type="file" accept="image/jpeg,image/png"><small>JPG or PNG up to 4 MB. Hide balances and unrelated transactions.</small></label>`,
 reg.demo?'Submit proof':'Submit for verification',null,async f=>{
  const data=new FormData(f);data.set('id',reg.id);
  if(data.get('file').size>4194304)throw Error('Choose a screenshot up to 4 MB.');
  await request('pay',data);await refresh();
 });
 resetTest();
}
function passes(){
 const box=document.createElement('div');desk.append(box);
 for(const p of reg.passes){
  const el=document.createElement('div');el.className='pass';box.append(el);
  el.innerHTML=`<div class="label">${p.demo?'Pass · not valid for entry':'Participant pass'}</div><h3>${E(p.name)}</h3><p>${E(p.team)} · ${E(p.domain)}</p>${svgFor(p.pass)}<button class="secondary">Save QR pass</button>`;
  el.querySelector('button').onclick=()=>download(new Blob([svgFor(p.pass)],{type:'image/svg+xml'}),'GENESIS-pass.svg');
 }
}
function syncAuthButton(state){
 const btn=$('#auth-btn');
 if(!btn)return;
 if(state?.authenticated){
  btn.textContent='Logout';
  btn.href='/auth/logout?return_to='+encodeURIComponent(location.pathname+location.search);
  btn.title='Signed in as '+(state.email||'');
 }else{
  btn.textContent='Sign in';
  btn.href='/desk';
  btn.title='Sign in on Team Dashboard';
 }
}
async function refresh(auto=false){
 clearTimeout(poll);
 try{
  const [state,session]=await Promise.all([
   request('registration'),
   fetch('/auth/session',{cache:'no-store'}).then(r=>r.json()).catch(()=>({hasPassword:false})),
  ]);
  if(auto&&state.stage===reg?.stage&&state.id===reg?.id)return;
  reg=state;
  authInfo=session||{hasPassword:false};
  syncAuthButton(state);
  if(!state.authenticated)return signUpStep();
  const resetMode=new URLSearchParams(location.search).get('reset_pw')==='1';
  if(!authInfo.hasPassword||resetMode)return setPasswordStep(resetMode);
  if(!state.stage&&!state.passes.length){
   if(draft.step==='members'&&draft.name&&draft.domain){
    if(!draft.members[0])draft.members[0]={};
    draft.members[0].email=state.email;
    draft.members[0].sameCollege=true;
    return membersStep(Math.min(draft.memberIndex||0,Math.max(0,draft.size-1)));
   }
   return teamStep();
  }
  if(state.stage==='payment')return paymentStep();
  if(state.stage==='confirmed'||!state.stage){
   location.assign('/desk');
   return;
  }
  render(3,'Already registered · Awaiting verification',state.name+' · '+state.domain,
    (state.demo?demoNote:'')+'<div class="stack"><p><b>Payment status:</b> Submitted for verification<br><b>Team acceptance:</b> Pending organiser approval</p><p>Your registration is complete. View your status on the Team Dashboard.</p><div class="buttons"><a class="button" href="/desk">Go to Team Dashboard</a><button id="check" class="secondary">Refresh status</button></div></div>');
  $('#check').onclick=e=>busy(e.currentTarget,()=>refresh());passes();resetTest();
 }catch(err){
  if(!auto){render(0,'Couldn’t load registration',err.message,'<button id="retry">Try again</button>');$('#retry').onclick=()=>refresh()}
 }finally{
  if(reg?.stage==='submitted')poll=setTimeout(()=>{if(!document.hidden)refresh(true)},12000+Math.random()*2500);
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&reg?.stage==='submitted')refresh(true)});
refresh();
