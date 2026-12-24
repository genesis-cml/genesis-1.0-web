'use strict';
drawTheme();
$('#entry-scene').innerHTML=railway();
const steps=['Team','Members','College IDs','Payment'];
const draft={name:'',domain:'',size:2,members:[],files:[]};
try{draft.domain=new URLSearchParams(location.search).get('domain')||sessionStorage.getItem('genesis.preview.domain')||''}catch{}
const query=new URLSearchParams(location.search);
let registrationId=query.get('application'),fresh=query.has('new')||query.has('domain');
let reg,submitting=false,loadId=0;
function remember(id){
 registrationId=id;fresh=!id;
 history.replaceState(null,'',id?'/register?application='+encodeURIComponent(id):'/register?new=1');
}
function switcher(){
 if(!reg.list.length)return;
 const options=reg.list.map(item=>[item.id,item.name+' · '+({payment:'Payment',submitted:'Pending',confirmed:'Confirmed'})[item.stage]]);
 if(reg.id&&!reg.list.some(row=>row.id===reg.id))options.unshift([reg.id,reg.name]);
 desk.insertAdjacentHTML('beforeend',`<label class="history">Registrations in this browser<select id="registrations">${opts([['','New registration'],...options],reg.id||'')}</select></label>`);
 $('#registrations').onchange=e=>location.assign('/register?'+(e.target.value?'application='+encodeURIComponent(e.target.value):'new=1'));
}
const demoNote='<p class="callout"><b>Demo only.</b> Use fictional details and sample files. They stay in this browser. No payment or email will be sent.</p>';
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
 render(0,'Team details','Choose a name and one domain for your team.',demoNote);
 if(!reg.left){
  render(0,'All team spots are filled','An organiser can free a spot in the demo.',demoNote+'<a href="/access/organiser?view=teams">Manage teams</a>');
  switcher();return;
 }
 form(`<label>Team name<input required maxlength="80" name="team" value="${E(draft.name)}" placeholder="Enter your team name" autocomplete="off"></label>
 <label>Domain<select name="domain" required>${opts([['','Choose a domain'],...domainList],draft.domain)}</select></label>
 <fieldset><legend>Team size, including the lead</legend><div class="choice">${[2,3,4].map(n=>`<label><input type="radio" name="size" value="${n}" ${draft.size===n?'checked':''}>${n}</label>`).join('')}</div></fieldset>`,'Continue',null,f=>{
  draft.name=f.elements.team.value.trim();draft.domain=f.elements.domain.value;draft.size=Number(f.elements.size.value);
  if(!draft.name)throw Error('Enter a team name.');
  draft.members.length=draft.size;draft.files.length=draft.size;
  try{sessionStorage.setItem('genesis.preview.domain',draft.domain)}catch{}
  membersStep();
 });
 const actions=$('#step-form .actions');
 actions.firstElementChild.outerHTML='<button type="button" id="fill-demo" class="link">Use sample details</button>';
 $('#fill-demo').onclick=()=>{
  const f=$('#step-form');
  const suffix=String(Date.now()).slice(-5);
  if(!f.elements.team.value.trim())f.elements.team.value='Orbit '+suffix;
  if(!f.elements.domain.value)f.elements.domain.value=domains[0];
  draft.members=['Aditi Shah','Nikhil Rao','Tara Sen','Amir Das'].map((name,i)=>({
   name,email:'orbit'+suffix+'.'+(i+1)+'@example.test',phone:'90000'+String((Number(suffix)+i)%100000).padStart(5,'0'),college:'Example Institute'
  }));
  draft.files=[];f.requestSubmit(f.querySelector('[type=submit]'));
 };
 switcher();
}
function membersStep(index=0){
 const i=typeof index==='number'?index:0;
 const p=draft.members[i]||{};
 function save(f){
  const prev=draft.members[i];
  draft.members[i]=Object.fromEntries(Array.from(new FormData(f),([key,val])=>[key,val.trim()]));
  if(prev&&(prev.name!==draft.members[i].name||prev.email!==draft.members[i].email))draft.files[i]=null;
 }
 render(1,'Participant details','Enter one participant at a time. Each will have an individual demo QR pass.',demoNote);
 form(`<div class="person-nav" aria-label="Team members">${Array.from({length:draft.size},(_,j)=>`<button type="button" class="${i===j?'':'secondary'}" ${i===j?'aria-current="step"':''} data-member="${j}">${j===0?'Lead':j+1}</button>`).join('')}</div>
   <div class="person"><h3>${i?'Member '+(i+1):'Team lead · 1'} of ${draft.size}</h3>
   <label>Full name<input name="name" maxlength="80" autocomplete="off" required value="${E(p.name)}"></label>
   <div class="pair"><label>Email address<input name="email" type="email" maxlength="254" autocomplete="off" required value="${E(p.email)}"></label>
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
 render(2,'College ID cards','Sample PDFs are optional. Leave the fields blank to skip attachments.',demoNote);
 form(`<strong>${E(draft.name)} · ${E(draft.domain)}</strong>
 ${draft.members.map((p,i)=>`<label class="file">${E(p.name)}<small>${E(p.email)} · ${E(p.college)}</small>
 <input type="file" data-doc="${i}" accept=".pdf,application/pdf"><small>${draft.files[i]?'Selected · '+E(draft.files[i].name):'PDF · 2 MB maximum'}</small></label>`).join('')}
 <label class="consent"><input type="checkbox" required><span>I’m using sample details and understand this is a local demo.</span></label>`,
 'Continue to payment',()=>membersStep(draft.size-1),async()=>{
  const data=new FormData();
  draft.members.forEach((p,i)=>{
   const file=draft.files[i];
   if(!file)return;
   if(!file.size||file.size>2097152||!file.name.match(/\.pdf$/i))throw Error('Select a PDF up to 2 MB for '+p.name+'.');
   data.set('id'+i,file);
  });
  for(const [k,v] of Object.entries({name:draft.name,domain:draft.domain,people:JSON.stringify(draft.members),consent:'yes',mode:'demo'}))data.set(k,v);
  const saved=await request('apply',data);remember(saved.id);
  draft.members=[];draft.files=[];
  await refresh();
 });
 desk.querySelectorAll('[data-doc]').forEach(el=>el.onchange=()=>{
  const file=el.files[0];draft.files[+el.dataset.doc]=file;
  el.nextElementSibling.textContent=file?(file.size>2097152?'Too large. Choose a smaller file.':Math.ceil(file.size/1024)+' KB'):'PDF · 2 MB maximum';
 });
}
function resetTest(){
 if(!reg.demo||!reg.id)return;
 desk.insertAdjacentHTML('beforeend','<button type="button" class="link restart" id="clear-test">Delete demo and start over</button>');
 $('#clear-test').onclick=e=>{if(!submitting&&confirm('Delete this test registration, sample files and demo passes?'))busy(e.currentTarget,async()=>{await request('clearTest',{id:reg.id,version:reg.version});location.assign('/register?new=1')})};
}
function paymentStep(){
 render(3,'Payment review',reg.name+' · '+reg.count+' members · ₹1,000 per team',
  '<p class="callout"><b>Simulated payment.</b> Do not transfer money. Keep the sample reference or enter your own test value.</p>'+
  (reg.correction?'<p class="callout"><b>Correction requested</b><br>'+E(reg.correction)+'</p>':'')+
  '<dl><div><dt>Team</dt><dd>'+E(reg.name)+'</dd></div><div><dt>Domain</dt><dd>'+E(reg.domain)+'</dd></div><div><dt>Demo fee</dt><dd>₹1,000</dd></div></dl>');
 form(`<label>Demo transaction reference<input name="utr" value="DEMO${E(reg.id.slice(0,8).toUpperCase())}" required maxlength="35" minlength="8" pattern="[A-Za-z0-9]{8,35}" autocomplete="off"></label>
 <label class="file">Sample screenshot (optional)<input name="file" type="file" accept="image/jpeg,image/png"><small>JPG or PNG up to 4 MB. Use a sample image only.</small></label>`,
 'Submit demo proof',null,async f=>{
  const data=new FormData(f);data.set('id',reg.id);data.set('version',reg.version);
  await request('pay',data);await refresh();
 });
 switcher();resetTest();
}
function passes(){
 const box=document.createElement('div');desk.append(box);
 for(const p of reg.passes){
  const el=document.createElement('div');el.className='pass';box.append(el);
  el.innerHTML=`<div class="label">Demo pass · not valid for entry</div><h3>${E(p.name)}</h3><p>${E(reg.name)} · ${E(reg.domain)}</p>${svgFor(p.pass)}<button class="secondary">Save QR pass</button>`;
  el.querySelector('button').onclick=()=>download(new Blob([svgFor(p.pass)],{type:'image/svg+xml'}),'GENESIS-pass.svg');
 }
}
async function refresh(auto=false){
 const n=++loadId;
 try{
  let state=await request('registration',{id:registrationId});
  if(!fresh&&!registrationId&&state.activeId){
   remember(state.activeId);state=await request('registration',{id:registrationId});
  }
  if(n!==loadId)return;
  if(auto&&reg?.id===state.id&&reg?.version===state.version&&reg?.code===state.code)return;
  reg=state;
  if(!state.stage){
   const removed=!!registrationId;
   if(removed)remember('');
   teamStep();
   if(removed)status('This demo registration was declined or removed.',true);
   return;
  }
  if(state.stage==='payment')return paymentStep();
  if(state.stage==='confirmed'){
   render(4,'Demo confirmed',state.name+' · '+state.domain,
    `<div class="stack"><strong>Demo team code</strong><code>${E(state.code)}</code><div class="buttons"><button id="copy" class="secondary">Copy code</button><button id="open">Open team dashboard</button></div><p>These passes work with the demo scanner in this browser only.</p></div>`);
   $('#copy').onclick=e=>busy(e.currentTarget,async()=>{
    try{await navigator.clipboard.writeText(state.code);status('Code copied.')}
    catch{status('Select the code above to copy it manually.')}
   });
   $('#open').onclick=()=>location.assign('/desk?team='+encodeURIComponent(state.teamId));
   passes();
  }else{
   render(4,'Awaiting verification',state.name+' · '+state.domain,
    `<div class="stack"><p class="callout">Demo request saved in this browser. Review and approve it in the organiser desk to issue a team code and QR passes.</p>
     <a class="button" href="/access/organiser?review=${E(state.id)}" target="_blank" rel="noopener">Review as organiser</a>
     <button id="check" class="secondary">Check status</button></div>`);
   $('#check').onclick=e=>busy(e.currentTarget,()=>refresh());
  }
  desk.insertAdjacentHTML('beforeend','<p class="restart"><a href="/register?new=1">Register another demo team</a></p>');
  switcher();resetTest();
 }catch(err){
  render(0,'Couldn’t load registration',err.message,'<button id="retry">Try again</button>');
  $('#retry').onclick=()=>refresh();
 }
}
function resume(){if(reg?.id&&!submitting)refresh(true)}
addEventListener('demochange',e=>{if(e.detail==='resetPreview')location.replace('/register');else resume()});
addEventListener('pageshow',e=>{if(e.persisted)resume()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
refresh();
