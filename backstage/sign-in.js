const entry=document.getElementById('staff-entry');
const address=document.getElementById('registered-email');
const warning=document.getElementById('entry-error');
const sample=document.getElementById('demo-email')?.textContent.trim();
const tryDemo=document.getElementById('demo-entry');
function entryError(message){
 warning.hidden=!message;
 warning.textContent=message;
 address.setAttribute('aria-invalid',String(!!message));
}
if(deniedAccess)entryError('This account has no staff access. Ask the event owner to register your email.');
address.addEventListener('input',()=>entryError(''));
entry.addEventListener('submit',event=>{
 event.preventDefault();
 const email=address.value.trim().toLowerCase(),demo=email===sample;
 if(!demo&&email!==registeredEmail){
  entryError(registeredEmail?'Use the registered email of your signed-in account.':'This email is not verified for this session. Sign in with your registered ChatGPT account or try the demo.');
  if(!registeredEmail){
   const link=document.createElement('a');
   link.href=location.pathname+'?mode=live'+(location.hash==='#scan'?'#scan':'');
   link.textContent='Verify with ChatGPT';
   warning.append(' ',link);
  }
  address.focus();return;
 }
 if(demo){
  try{sessionStorage.setItem('genesis-demo','1')}
  catch{entryError('Enable session storage to use the demo.');return}
 }
 entryError('');
 entry.querySelector('button').disabled=true;
 if(tryDemo)tryDemo.disabled=true;
 location.assign(location.pathname+'?mode='+(demo?'demo':'live')+(location.hash==='#scan'?'#scan':'#staff'));
});
if(tryDemo)tryDemo.onclick=()=>{address.value=sample;entry.requestSubmit()};
addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
