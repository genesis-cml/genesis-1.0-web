'use strict';
const steps=['Team','Members','Payment'];
const draft={name:'',domain:'',size:2,members:[]};
let reg,submitting=false;
try{
 draft.domain=new URLSearchParams(location.search).get('domain')||sessionStorage.getItem('genesis.domain')||'';
 if(domains.includes(draft.domain))sessionStorage.setItem('genesis.domain',draft.domain);
}catch{}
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
  f.querySelectorAll('button[type=button]').forEach(b=>b.disabled=true);
  try{await submit(f)}
  catch(err){problem.textContent=err.message;problem.scrollIntoView({block:'center'})}
  finally{f.querySelectorAll('button[type=button]').forEach(b=>b.disabled=false);submitting=false;button.disabled=false;button.innerHTML=old}
 };
}
function teamStep(){
 render(0,'Team details','Choose a name and one domain for your team.',
  '<p class="callout">Team lead · '+E(reg.email)+'</p>');
 form(`<label>Team name<input required maxlength="80" name="team" value="${E(draft.name)}" placeholder="Enter your team name" autocomplete="off"></label>
 <label>Domain<select name="domain" required>${opts([['','Choose a domain'],...domainList],draft.domain)}</select></label>
 <fieldset><legend>Team size, including the lead</legend><div class="choice">${[2,3,4].map(n=>`<label><input type="radio" name="size" value="${n}" ${draft.size===n?'checked':''}>${n}</label>`).join('')}</div></fieldset>`,'Continue',null,f=>{
  draft.name=f.elements.team.value.trim();draft.domain=f.elements.domain.value;draft.size=Number(f.elements.size.value);
  if(!draft.name)throw Error('Enter a team name.');
  draft.members.length=draft.size;draft.members[0]={name:reg.leadName||'',...draft.members[0],email:reg.email};
  try{sessionStorage.setItem('genesis.domain',draft.domain)}catch{}
  membersStep();
 });
}
function membersStep(index=0){
 const i=typeof index==='number'?index:0;
 const p=draft.members[i]||{};
 function save(f){
  draft.members[i]=Object.fromEntries(Array.from(new FormData(f),([key,val])=>[key,val.trim()]));
  if(!i)draft.members[i].email=reg.email;

 }
 render(1,'Participant details','Add each member’s contact and college details.','');
 form(`<div class="person-nav" aria-label="Team members">${Array.from({length:draft.size},(_,j)=>`<button type="button" class="${i===j?'':'secondary'}" ${i===j?'aria-current="step"':''} data-member="${j}">${j===0?'Lead':j+1}</button>`).join('')}</div>
   <div class="person"><h3>${i?'Member '+(i+1):'Team lead · 1'} of ${draft.size}</h3>
   <label>Full name<input name="name" maxlength="80" autocomplete="off" required value="${E(p.name)}"></label>
   <div class="pair"><label>Email address<input name="email" type="email" maxlength="254" autocomplete="off" required value="${E(p.email)}" ${i?"":"readonly"}></label>
   <label>Mobile number<input name="phone" type="tel" autocomplete="off" required maxlength="25" placeholder="10-digit Indian mobile" value="${E(p.phone)}"></label></div>
   <label>College name<input name="college" required maxlength="120" autocomplete="off" value="${E(p.college)}"></label>
   ${i&&draft.members[0]?.college?'<button type="button" class="link same">Use team lead’s college</button>':''}
   ${i===draft.size-1?'<label class="consent"><input type="checkbox" required><span>Each member agrees to share their details with organisers as described in the <a href="/privacy" target="_blank" rel="noopener">privacy notice</a>. Check email addresses for team codes. Changes after this step require contacting the organisers.</span></label>':''}
  </div>`,i===draft.size-1?'Save & continue':'Next member',f=>{save(f);if(i)membersStep(i-1);else teamStep()},async f=>{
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
  if(i+1<draft.size)membersStep(i+1);else{
   const saved=await request('apply',{name:draft.name,domain:draft.domain,college:draft.members[0].college,
     people:JSON.stringify(draft.members),consent:'yes',
     turnstileToken:await window.GenesisSecurity.challenge('registration',$('#step-form'))});
   if(!saved.saved)throw Error('Could not save the team. Please retry.');
   reg={...reg,...saved,name:draft.name,domain:draft.domain,count:draft.size};
   draft.members=[];paymentStep();
  }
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
function facts(pairs){
 return '<dl>'+pairs.map(([k,v])=>'<div><dt>'+E(k)+'</dt><dd>'+E(v)+'</dd></div>').join('')+'</dl>';
}
async function prepareScreenshot(file){
 if(!['image/jpeg','image/png'].includes(file.type)||!file.size||file.size>1900000)
  throw Error('Choose a JPG or PNG up to 1.9 MB.');
 if(file.size<=500000)return file;
 const canvas=document.createElement('canvas');
 let image;
 try{
  image=await createImageBitmap(file);
  const ctx=canvas.getContext('2d',{alpha:false});
  // Avoid upscaling small images. Prefer legible text over forcing a tiny JPEG.
  const longest=Math.max(image.width,image.height);
  let best=file;
  for(const side of new Set([2560,2048,1600].map(n=>Math.min(n,longest)))){
   const scale=side/longest;
   const width=Math.max(1,Math.round(image.width*scale));
   const height=Math.max(1,Math.round(image.height*scale));
   canvas.width=width;canvas.height=height;
   ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(image,0,0,width,height);
   for(const quality of [.92,.82,.74]){
    const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(jpeg?.size&&jpeg.size<best.size)best=jpeg;
    if(best.size<=500000)return best;
   }
  }
  return best;
 }catch{
  throw Error('Unable to prepare this image. Try a smaller JPG or PNG.');
 }finally{
  image?.close();canvas.width=canvas.height=0;
 }
}
function paymentStep(){
 const b=reg.bank;
 render(2,'Payment','Your team details are saved. You can sign in again to finish this step.',
  (reg.correction?'<p class="callout" role="alert"><b>Payment correction requested.</b> '+E(reg.correction)+' Your team details are saved. Re-enter the correct UTR/RRN and upload a new screenshot.</p>':'')+
  '<p class="callout"><b>Demo payment · Do not transfer money.</b> Upload a sample bank transfer screenshot for review. Never upload real financial details.</p>'+
  facts([['Team',reg.name],['Domain',reg.domain],['Fee','₹1,000']])+
  '<h3 class="bank-heading">Bank transfer details</h3>'+
  facts([['Account holder',b.holder],['Bank',b.bank],['Account number',b.account],['IFSC code',b.ifsc],['Branch',b.branch]]));
 form(`<label>UTR/RRN Number<input type="text" required name="utr" minlength="8" autocapitalize="characters" spellcheck="false" maxlength="35" pattern="(?=.*[0-9])[a-zA-Z0-9]{8,35}" autocomplete="off" placeholder="Enter a sample UTR/RRN" title="Use 8–35 letters and digits, including at least one digit."><small>Use a sample reference with 8–35 letters or digits, including at least one digit.</small></label><label class="file">Payment screenshot<input type="file" required name="file" accept="image/jpeg,image/png"><small>Sample JPG or PNG only, up to 1.9 MB. Larger images are compressed on this device. No real bank information.</small></label>`,
 reg.correction?'Resubmit payment proof':'Submit registration',null,async f=>{
  const data=new FormData(f);data.set('id',reg.id);
  const image=await prepareScreenshot(data.get('file'));
  data.set('file',image,image.type==='image/png'?'sample.png':'sample.jpg');
  const result=await request('pay',data);
  if(!result.saved)throw Error('No confirmation received. Refresh to check the status.');
  reg.stage='submitted';complete();
 });
}
function complete(checked=false){
 if(reg.stage==='confirmed'){
  progress(3);
  desk.innerHTML=`<section class="team-pass" aria-labelledby="pass-title">
   <svg class="pass-seal" viewBox="0 0 176 78" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M4 39h35m98 0h35" opacity=".5"/>
    <path d="m44 34 4 5-4 5-4-5zm88 0 4 5-4 5-4-5z" fill="currentColor"/>
    <circle cx="88" cy="39" r="35" stroke-dasharray="2 4"/>
    <circle cx="88" cy="39" r="28" fill="currentColor" fill-opacity=".11" stroke-width="1.5"/>
    <path d="m76 39 8 8 16-17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
   </svg>
   <h2 id="pass-title">Registration confirmed</h2>
   <div class="pass-team"><strong>${E(reg.name)}</strong> · ${E(reg.domain)}</div>
   <div class="pass-ticket">
    <div class="pass-heading">Team code</div>
    <code id="team-code">${E(reg.code)}</code>
    <button type="button" id="copy-code">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/></svg>
     <span aria-live="polite">Copy team code</span>
    </button>
    <div class="pass-note" role="status">Share this code only with your teammates.</div>
   </div>
   ${reg.demo?'<div class="pass-demo">Demo payment · No money was transferred.</div>':''}
   <footer><a href="/#home">Back to the event</a><a href="/desk">Team dashboard <small>Coming soon</small></a></footer>
  </section>`;
  const copy=$('#copy-code'),code=$('#team-code'),note=$('.pass-note');
  const hint=note.textContent;
  let reset;
  copy.onclick=async()=>{
   clearTimeout(reset);
   try{
    await navigator.clipboard.writeText(code.textContent);
    copy.querySelector('span').textContent='Copied!';
    note.textContent=hint;
    reset=setTimeout(()=>{copy.querySelector('span').textContent='Copy team code'},2400);
   }catch{
    const range=document.createRange();
    range.selectNodeContents(code);
    const selection=window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    note.textContent='Copy the selected code using your device’s Copy command.';
   }
  };
  desk.focus({preventScroll:true});scrollTo(0,0);
  return;
 }
 progress(3);
 desk.innerHTML=`<section class="registration-success" role="status">
   <svg class="success-tick" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="31" fill="currentColor"/>
    <path d="M17 33l10 10 20-22" fill="none" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
   </svg>
   <h2>${reg.correction?'Payment proof resubmitted':'Registration submitted'}</h2>
   <p><strong>Pending verification</strong><br>${checked?'Your team is still awaiting review.':'The organisers will review your team details and payment proof.'} Once approved, your team code will appear here.</p>
   <button type="button" class="button" id="check-status">Check registration status</button>
   <p><a href="/#home">Back to the event</a></p>
  </section>`;
 const check=$('#check-status');
 check.onclick=()=>{
  check.disabled=true;
  check.textContent='Checking…';
  return loadRegistration(true);
 };
 desk.focus({preventScroll:true});scrollTo(0,0);
}
async function loadRegistration(checked=false){
 try{
  reg=await request('registration');
  if(!reg.stage&&reg.registrationOpen!==true){
   $('#logout').hidden=!reg.authenticated;
   render(3,'Registration is currently closed',reg.authenticated?'Please check the event page for updates on team registration.':'Already registered? Sign in to check your status or finish payment.',
    reg.authenticated?'<a class="button" href="/#home">Back to the event</a>':'<a class="google-signin" href="/auth/google?callbackUrl=/register">Sign in with Google</a>');
   $('#steps').replaceChildren();
   return;
  }
  if(!reg.authenticated){
   render(0,'Team lead sign-in','Sign in to start a registration or pick up where you left off.',
    `<a class="google-signin" href="/auth/google?callbackUrl=/register">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
       <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
       <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z"/>
       <path fill="#FBBC05" d="M10.53 28.59a14.41 14.41 0 0 1 0-9.18l-7.97-6.19a24.03 24.03 0 0 0 0 21.56Z"/>
       <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48Z"/>
      </svg>Continue with Google
     </a>
     <p class="signin-note">Have each member’s email, phone and college name ready.<br><strong>Demo payment only. Do not send money.</strong></p>
     <a class="signin-privacy" href="/privacy" target="_blank" rel="noopener">Privacy and data use</a>`);
   return;
  }
  $('#logout').hidden=false;
  if(reg.stage==='payment')paymentStep();
  else if(['submitted','confirmed'].includes(reg.stage))complete(checked);
  else if(reg.available)teamStep();
  else render(0,'All spots are filled','Please contact the registration head about availability.','<a href="/#support">Help &amp; support</a>');
 }catch(error){
  render(0,'Registration unavailable',error.message,'<a class="button" href="/register">Try again</a>');
 }
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
loadRegistration();
