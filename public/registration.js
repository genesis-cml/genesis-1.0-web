'use strict';
drawTheme();
$('#entry-scene').innerHTML=railway();
if(new URLSearchParams(location.search).get('preview')==='demo'){
 document.documentElement.dataset.workspace='demo';
 const previewSteps=['Team','Members','College IDs','Payment'];
 const preview={team:'',domain:new URLSearchParams(location.search).get('domain')||'',size:3,members:[],step:0};
 const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function previewProgress(step){
  $('#steps').innerHTML=previewSteps.map((name,index)=>`<li ${step===index?'aria-current="step"':step>index?'class="past"':''}><span>${step>index?'✓':index+1}</span>${name}</li>`).join('');
 }
 function previewView(step,heading,caption,body){
  preview.step=step;previewProgress(step);
  $('#desk').innerHTML=`<div class="intro"><div class="label">${step<4?'Step '+(step+1)+' of 4':'GENESIS 1.0 · Preview'}</div><h2>${heading}</h2><p>${caption}</p></div>${body}`;
  $('#desk').focus({preventScroll:true});scrollTo(0,0);
 }
 function previewTeam(){
  previewView(0,'Team details','Choose a team name, domain, and team size. This demo keeps everything in this browser.',
   `<p class="callout"><b>Frontend demo.</b> No registration is submitted and no payment is requested.</p>
   <form id="preview-form"><label>Team name<input name="team" required maxlength="80" value="${safe(preview.team)}" placeholder="Enter your team name"></label>
   <label>Domain<select name="domain" required><option value="">Choose a domain</option>${['Software Development','AI & ML','Cybersecurity'].map(domain=>`<option ${preview.domain===domain?'selected':''}>${domain}</option>`).join('')}</select></label>
   <fieldset><legend>Team size, including the lead</legend><div class="choice">${[2,3,4].map(size=>`<label><input type="radio" name="size" value="${size}" ${preview.size===size?'checked':''}>${size}</label>`).join('')}</div></fieldset>
   <div class="actions"><span></span><button type="submit">Continue</button></div></form>`);
  $('#preview-form').onsubmit=event=>{event.preventDefault();const data=new FormData(event.currentTarget);preview.team=String(data.get('team')).trim();preview.domain=String(data.get('domain'));preview.size=Number(data.get('size'));preview.members=Array.from({length:preview.size},(_,index)=>preview.members[index]||{});previewMembers()};
 }
 function previewMembers(){
  previewView(1,'Participant details','Enter sample details to preview the member registration form.',
   `<p class="callout"><b>Use fictional details.</b> Nothing entered here is saved or sent.</p><form id="preview-form">
   ${Array.from({length:preview.size},(_,index)=>{const person=preview.members[index]||{};return `<section class="person"><h3>${index===0?'Team lead':'Member '+(index+1)}</h3><label>Full name<input required maxlength="80" name="name-${index}" value="${safe(person.name)}" placeholder="Sample participant"></label><div class="pair"><label>Email address<input required type="email" name="email-${index}" value="${safe(person.email)}" placeholder="name@example.test"></label><label>Mobile number<input required type="tel" name="phone-${index}" pattern="[0-9+() -]{10,20}" value="${safe(person.phone)}" placeholder="Sample number"></label></div><label>College name<input required maxlength="120" name="college-${index}" value="${safe(person.college)}" placeholder="College name"></label></section>`}).join('')}
   <div class="actions"><button type="button" class="link" id="preview-back">Back</button><button type="submit">College IDs <span class="next">${glyph('back')}</span></button></div></form>`);
  $('#preview-back').onclick=previewTeam;
  $('#preview-form').onsubmit=event=>{event.preventDefault();const data=new FormData(event.currentTarget);preview.members=Array.from({length:preview.size},(_,index)=>({name:String(data.get('name-'+index)).trim(),email:String(data.get('email-'+index)).trim(),phone:String(data.get('phone-'+index)).trim(),college:String(data.get('college-'+index)).trim()}));previewDocuments()};
 }
 function previewDocuments(){
  previewView(2,'College ID cards','The live flow accepts one PDF per participant. The preview never uploads files.',
   `<p class="callout"><b>Local preview only.</b> You can select sample PDFs to see the form state; files stay in your browser.</p><form id="preview-form"><strong>${safe(preview.team)} · ${safe(preview.domain)}</strong>
   ${preview.members.map((person,index)=>`<label class="file">${safe(person.name)}<small>${safe(person.email)} · ${safe(person.college)}</small><input type="file" data-preview-file="${index}" accept=".pdf,application/pdf"><small>PDF · optional in this preview</small></label>`).join('')}
   <label class="consent"><input type="checkbox" required><span>Preview the registration consent step</span></label><div class="actions"><button type="button" class="link" id="preview-back">Back</button><button type="submit">Continue to payment</button></div></form>`);
  $('#preview-back').onclick=previewMembers;
  $('#preview-form').onsubmit=event=>{event.preventDefault();previewPayment()};
 }
 function previewPayment(){
  previewView(3,'Payment review','The live registration includes a team fee and payment verification.',
   `<p class="callout"><b>Demo only. Do not transfer money.</b> This preview does not show bank details or accept payment proof.</p><dl><div><dt>Team</dt><dd>${safe(preview.team)}</dd></div><div><dt>Domain</dt><dd>${safe(preview.domain)}</dd></div><div><dt>Participants</dt><dd>${preview.members.length}</dd></div><div><dt>Live fee</dt><dd>₹1,000 per team</dd></div><div><dt>Preview status</dt><dd>No payment requested</dd></div></dl><div class="actions"><button type="button" class="link" id="preview-back">Back</button><button type="button" id="preview-finish">View sample confirmation</button></div>`);
  $('#preview-back').onclick=previewDocuments;
  $('#preview-finish').onclick=previewConfirmation;
 }
 function previewConfirmation(){
  previewProgress(4);
  const cards=preview.members.map((person,index)=>`<article class="pass"><div class="label">Sample pass · not valid for entry</div><h3>${safe(person.name)}</h3><p>${safe(preview.team)} · ${safe(preview.domain)}</p>${svgFor('GENESIS-DEMO-'+(index+1))}<small>Visual sample only · not linked to an event record</small></article>`).join('');
  $('#desk').innerHTML=`<div class="intro"><div class="label">GENESIS 1.0 · Preview</div><h2>Registration preview complete</h2><p>This sample was not submitted or saved.</p></div><div class="stack"><strong>${safe(preview.team)}</strong><p>${safe(preview.domain)} · ${preview.members.length} participants</p><p class="callout"><b>Demo confirmation.</b> No team account or valid QR pass was created.</p></div><div class="cards">${cards}</div><div class="actions"><a class="link" href="/">Return to event home</a><button type="button" id="preview-restart">Start again</button></div>`;
  $('#preview-restart').onclick=previewTeam;
 }
 previewTeam();
}else{
const steps=['Team','Members','College IDs','Payment'];
const draft={name:'',domain:'',size:2,members:[],files:[]};
try{draft.domain=new URLSearchParams(location.search).get('domain')||sessionStorage.getItem('genesis.domain')||''}catch{}
let reg,poll,submitting=false;
const demoNote='<p class="callout"><b>Demo registration.</b> Use sample files and test details only. No money should be sent.</p>';
const signIn='<a class="button" href="/signin-with-chatgpt?return_to=%2Fregister" target="_top">Sign in with ChatGPT</a>';
function progress(step){
 $('#steps').innerHTML=steps.map((n,i)=>`<li ${step===i?'aria-current="step"':step>i?'class="past"':''}><span>${step>i?glyph('check'):i+1}</span>${n}</li>`).join('');
}
function render(step,heading,caption,body){
 progress(step);
 desk.innerHTML=`<div class="intro"><div class="label">${step<4?'Step '+(step+1)+' of 4':'GENESIS 1.0'}</div><h2>${E(heading)}</h2><p>${E(caption)}</p></div>${body}`;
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
function teamStep(){
 render(0,'Team details','Choose a name and one domain for your team.',reg.demo?demoNote:'');
 form(`<label>Team name<input required maxlength="80" name="team" value="${E(draft.name)}" placeholder="Enter your team name" autocomplete="off"></label>
 <label>Domain<select name="domain" required>${opts([['','Choose a domain'],...domainList],draft.domain)}</select></label>
 <fieldset><legend>Team size, including the lead</legend><div class="choice">${[2,3,4].map(n=>`<label><input type="radio" name="size" value="${n}" ${draft.size===n?'checked':''}>${n}</label>`).join('')}</div></fieldset>`,'Continue',null,f=>{
  draft.name=f.elements.team.value.trim();draft.domain=f.elements.domain.value;draft.size=Number(f.elements.size.value);
  if(!draft.name)throw Error('Enter a team name.');
  draft.members.length=draft.size;draft.files.length=draft.size;
  try{sessionStorage.setItem('genesis.domain',draft.domain)}catch{}
  if(!reg.authenticated){
   try{sessionStorage.setItem('genesis.join',JSON.stringify({size:draft.size,name:draft.name,domain:draft.domain}))}catch{}
   render(0,'Sign in to continue','Use the team lead’s email. We’ll ask for the other members’ details next.',`<div class="stack">${signIn}<button class="link" type="button" id="back">Back to team details</button></div>`);
   $('#back').onclick=teamStep;return;
  }
  membersStep();
 });
 if(!reg.authenticated)desk.insertAdjacentHTML('beforeend','<p>Already registered? <a href="/signin-with-chatgpt?return_to=%2Fregister" target="_top">Sign in for status and QR passes</a></p>');
}
function membersStep(index=0){
 const i=typeof index==='number'?index:0;
 const p=draft.members[i]||{};
 function save(f){
  const prev=draft.members[i];
  draft.members[i]=Object.fromEntries(Array.from(new FormData(f),([key,val])=>[key,val.trim()]));
  if(prev&&(prev.name!==draft.members[i].name||prev.email!==draft.members[i].email))draft.files[i]=null;
 }
 render(1,'Participant details','Each member signs in with their own email to collect their QR pass.',reg.demo?demoNote:'');
 form(`<div class="person-nav" aria-label="Team members">${Array.from({length:draft.size},(_,j)=>`<button type="button" class="${i===j?'':'secondary'}" ${i===j?'aria-current="step"':''} data-member="${j}">${j===0?'Lead':j+1}</button>`).join('')}</div>
   <div class="person"><h3>${i?'Member '+(i+1):'Team lead · 1'} of ${draft.size}</h3>
   <label>Full name<input name="name" maxlength="80" autocomplete="off" required value="${E(p.name)}"></label>
   <div class="pair"><label>Email address<input name="email" type="email" maxlength="254" autocomplete="off" required value="${E(i?p.email:reg.email)}" ${i?'':'readonly'}></label>
   <label>Mobile number<input name="phone" type="tel" autocomplete="off" required maxlength="25" placeholder="10-digit Indian mobile" value="${E(p.phone)}"></label></div>
   <label>College name<input name="college" required maxlength="120" autocomplete="off" value="${E(p.college)}"></label>
   ${i&&draft.members[0]?.college?'<button type="button" class="link same">Use team lead’s college</button>':''}
  </div>`,i===draft.size-1?'College IDs':'Next member',f=>{save(f);if(i)membersStep(i-1);else teamStep()},f=>{
  save(f);
  const seen=new Set();
  for(let j=0;j<=i;j++){
   const person=draft.members[j];
   const num=person?.phone.replace(/[\s()-]/g,'').replace(/^(\+91|91)(?=\d{10}$)/,'');
   if(!person?.name||!person.college||!person.email||!/^[6-9]\d{9}$/.test(num)){
    if(j!==i){membersStep(j);status('Complete this member’s details first.',true);return}
    throw Error('Check the name, college and mobile number for member '+(j+1)+'.');
   }
   if(seen.has(num)||seen.has(person.email.toLowerCase()))throw Error('Use a unique email and mobile number for each member.');
   seen.add(num);seen.add(person.email.toLowerCase());
  }
  if(i+1<draft.size)membersStep(i+1);else docsStep();
 });
 if($('.same'))$('.same').onclick=e=>{e.currentTarget.form.elements.college.value=draft.members[0].college};
 desk.querySelectorAll('[data-member]').forEach(btn=>btn.onclick=()=>{
  const j=+btn.dataset.member;
  if(j===i)return;
  if(j>i+1){status('Complete each member in order.',true);return}
  if(j>i){btn.form.requestSubmit(btn.form.querySelector('[type=submit]'));return}
  save(btn.form);membersStep(j);
 });
}
function docsStep(){
 render(2,'College ID cards','Attach one PDF per member, up to 2 MB each. Check your details before continuing to payment.',reg.demo?demoNote:'');
 form(`<strong>${E(draft.name)} · ${E(draft.domain)}</strong>
 ${draft.members.map((p,i)=>`<label class="file">${E(p.name)}<small>${E(p.email)} · ${E(p.college)}</small>
 <input type="file" data-doc="${i}" accept=".pdf,application/pdf" ${draft.files[i]?'':'required'}><small>${draft.files[i]?'Selected · '+E(draft.files[i].name):'PDF · 2 MB maximum'}</small></label>`).join('')}
 <label class="consent"><input type="checkbox" required><span>Each member agrees to share these details and ID with the organisers for GENESIS registration and verification.</span></label>`,
 'Continue to payment',()=>membersStep(draft.size-1),async()=>{
  const data=new FormData();
  draft.members.forEach((p,i)=>{
   const file=draft.files[i];
   if(!file||file.size>2097152||!file.name.match(/\.pdf$/i))throw Error('Select a PDF up to 2 MB for '+p.name+'.');
   data.set('id'+i,file);
  });
  for(const [k,v] of Object.entries({name:draft.name,domain:draft.domain,people:JSON.stringify(draft.members),consent:'yes',mode:reg.demo?'demo':'live'}))data.set(k,v);
  await request('apply',data);
  draft.members=[];draft.files=[];
  await refresh();
 });
 desk.querySelectorAll('[data-doc]').forEach(el=>el.onchange=()=>{
  const file=el.files[0];draft.files[+el.dataset.doc]=file;el.required=true;
  el.nextElementSibling.textContent=file?(file.size>2097152?'Too large. Choose a smaller file.':Math.ceil(file.size/1024)+' KB'):'PDF · 2 MB maximum';
 });
}
function resetTest(){
 if(!reg.demo||!reg.id)return;
 desk.insertAdjacentHTML('beforeend','<button type="button" class="link restart" id="clear-test">Delete demo and start over</button>');
 $('#clear-test').onclick=e=>{if(!submitting&&confirm('Delete this test registration, sample files and demo passes?'))busy(e.currentTarget,async()=>{await request('clearTest',{id:reg.id});location.assign('/register')})};
}
function paymentStep(){
 const b=reg.bank;
 render(3,'Bank transfer',reg.name+' · '+reg.count+' members · ₹1,000 per team',
 (reg.demo?'<p class="callout"><b>Demo only. Do not transfer money.</b> Enter a test reference such as DEMO12345678 and attach a sample image.</p>':'')+
 (reg.correction?'<p class="callout"><b>Correct the payment proof</b><br>'+E(reg.correction)+'<br>Do not pay again.</p>':'')+
 '<dl>'+[['Amount','₹1,000'],['Account holder',b.holder],['Bank',b.bank],['Account number',b.account],['IFSC',b.ifsc]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+E(v)+'</dd></div>').join('')+'</dl><p>Return here with the same account to finish. If you have already transferred the fee, submit your proof only.</p>');
 form(`<label>UTR / transaction reference<input name="utr" required maxlength="35" minlength="8" pattern="[A-Za-z0-9]{8,35}" autocomplete="off" placeholder="Bank reference without spaces"></label>
 <label class="file">Transaction screenshot<input name="file" required type="file" accept="image/jpeg,image/png"><small>JPG or PNG up to 4 MB. Hide balances and unrelated transactions.</small></label>`,
 reg.demo?'Submit demo proof':'Submit for verification',null,async f=>{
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
  el.innerHTML=`<div class="label">${p.demo?'Demo pass · not valid for entry':'Participant pass'}</div><h3>${E(p.name)}</h3><p>${E(p.team)} · ${E(p.domain)}</p>${svgFor(p.pass)}<button class="secondary">Save QR pass</button>`;
  el.querySelector('button').onclick=()=>download(new Blob([svgFor(p.pass)],{type:'image/svg+xml'}),'GENESIS-pass.svg');
 }
}
async function refresh(auto=false){
 clearTimeout(poll);
 try{
  const state=await request('registration');
  if(auto&&state.stage===reg?.stage&&state.id===reg?.id)return;
  reg=state;
  if(!state.authenticated)return teamStep();
  if(!state.stage&&!state.passes.length){
   try{
    const resume=JSON.parse(sessionStorage.getItem('genesis.join')||'null');
    sessionStorage.removeItem('genesis.join');
    if(resume?.name&&[2,3,4].includes(resume.size)&&domains.includes(resume.domain)){
     draft.size=resume.size;draft.name=resume.name;draft.domain=resume.domain;
     return membersStep();
    }
   }catch{}
   return teamStep();
  }
  if(state.stage==='payment')return paymentStep();
  if(state.stage==='confirmed'||!state.stage){
   render(4,state.stage?(state.demo?'Demo confirmed':'Team confirmed'):'Your QR pass',state.name||'Keep your pass private. Show it at check-in and meals.',
    state.code?`<div class="stack"><strong>Private team code</strong><code>${E(state.code)}</code><div class="buttons"><button id="copy" class="secondary">Copy code</button><button id="open">Open team dashboard</button></div><p>Each member can sign in at this page with their registered email to download their own QR pass.</p></div>`:'');
   if(state.code){
    $('#copy').onclick=e=>busy(e.currentTarget,async()=>{await navigator.clipboard.writeText(state.code);status('Code copied.')});
    $('#open').onclick=()=>{try{sessionStorage.setItem('genesis.team',state.code)}catch{}location.assign('/desk')};
   }
   passes();resetTest();return;
  }
  render(4,state.stage==='legacy'?'Request received':'Awaiting verification',state.name+' · '+state.domain,
    (state.demo?demoNote:'')+'<div class="stack"><p>The organisers will check your registration. Once confirmed, your team code and QR pass will appear here automatically.</p><button id="check" class="secondary">Check status</button></div>');
  $('#check').onclick=e=>busy(e.currentTarget,()=>refresh());passes();resetTest();
 }catch(err){
  if(!auto){render(0,'Couldn’t load registration',err.message,'<button id="retry">Try again</button>');$('#retry').onclick=()=>refresh()}
 }finally{
  if(reg?.stage==='submitted')poll=setTimeout(()=>{if(!document.hidden)refresh(true)},12000+Math.random()*2500);
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&reg?.stage==='submitted')refresh(true)});
refresh();
}
