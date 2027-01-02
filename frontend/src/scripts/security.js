(()=>{
 'use strict';
 let loader,leaving=false;
 const failure=()=>Error('Verification did not finish. Check your connection and try again.');
 function load(){
  if(window.turnstile)return Promise.resolve();
  if(loader)return loader;
  loader=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   const stop=()=>{clearTimeout(timer);script.remove();loader=undefined;reject(failure())};
   const timer=setTimeout(stop,15000);
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.async=true;
   script.onerror=stop;
   script.onload=()=>{if(!window.turnstile)return stop();clearTimeout(timer);resolve()};
   document.head.append(script);
  });
  return loader;
 }
 async function challenge(action,form){
  const response=await fetch('/api/challenge',{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw failure();
  const {siteKey}=await response.json();
  if(!siteKey&&location.hostname==='127.0.0.1'&&location.protocol==='http:')return '';
  if(!siteKey)throw failure();
  await load();
  const slot=document.createElement('div');
  slot.style.gridColumn='1 / -1';
  const actions=form.querySelector('.actions');
  if(actions)actions.before(slot);else form.append(slot);
  let id,timer;
  try{
   return await new Promise((resolve,reject)=>{
    const stop=()=>{reject(failure());return true};
    timer=setTimeout(stop,120000);
    id=window.turnstile.render(slot,{sitekey:siteKey,action,appearance:'interaction-only',
     size:'flexible',retry:'never',callback:resolve,'response-field':false,
     'error-callback':stop,'expired-callback':stop,'timeout-callback':stop,
     'before-interactive-callback':()=>slot.scrollIntoView({block:'nearest'})});
   });
  }finally{
   clearTimeout(timer);
   try{if(id!=null)window.turnstile.remove(id)}finally{slot.remove()}
  }
 }
 async function logout(destination){
  if(leaving)return;
  leaving=true;
  try{
   const r=await fetch('/auth/logout',{method:'POST',headers:{'X-Genesis':'logout'},cache:'no-store',
    redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!r.ok||!(await r.json()).signedOut)throw Error();
   location.replace(['/desk','/organisers','/register'].includes(destination)?destination:'/');
  }catch{
   leaving=false;
   window.alert('Sign-out did not finish. Please try again before leaving this device.');
  }
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="/auth/logout"]');
  if(!link)return;
  event.preventDefault();
  logout(new URL(link.href).searchParams.get('return_to'));
 },true);
 window.GenesisSecurity={challenge,logout};
})();
