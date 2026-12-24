'use strict';
const $=selector=>document.querySelector(selector);
const desk=$('#desk'),note=$('#notice');
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=escapeHtml;
const kinds={attendance:'Day 1 attendance',lunch:'Lunch',snacks:'Snacks',dinner:'Dinner',breakfast:'Breakfast'};
const domains=['Software Development','AI & ML','Cybersecurity'];
const fmt=t=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(t)+' IST';
const opts=(arr,sel)=>arr.map(([v,n])=>'<option value="'+E(v)+'" '+(sel===v?'selected':'')+'>'+E(n)+'</option>').join('');
const domainList=domains.map(n=>[n,n]);
let toast,route=0;
const status=(m='',error=false)=>{clearTimeout(toast);note.textContent=m;note.className=error?'error':'';note.hidden=!m;if(m)toast=setTimeout(()=>note.hidden=true,5500)};
const wait=()=>{desk.innerHTML='<p role="status">Loading…</p>'};
const title=(tag,heading,summary='')=>'<div class="lead"><div class="label">'+E(tag)+'</div><h1>'+E(heading)+'</h1>'+(summary?'<p>'+E(summary)+'</p>':'')+'</div>';
async function request(op,params={},binary=false){
 if(document.documentElement.dataset.workspace==='demo')return sampleDesk.request(op,params);
 const headers={'X-Genesis':'desk'};
 let body;
 if(params instanceof FormData){params.set('op',op);body=params}
 else{headers['Content-Type']='application/json';body=JSON.stringify({...params,op})}
 const largeForm = typeof sendLargeForm==='function' && params instanceof FormData && ['apply','submit'].includes(op) &&
  [...params.values()].reduce((bytes,value)=>bytes+(value instanceof File?value.size:0),0)>3.9*1048576;
 const resp=largeForm?await sendLargeForm(op,params):await fetch('/api/desk',{method:'POST',headers,body,cache:'no-store',signal:AbortSignal.timeout(['scan','stamp'].includes(op)?9000:params instanceof FormData?120000:30000)});
 if(!resp.ok)throw Object.assign(Error((await resp.json().catch(()=>({}))).error||'Request failed. Please retry.'),{status:resp.status});
 if(binary){
  if(resp.headers.get('content-type')?.includes('application/json')&&op==='download'){
   const {downloadUrl}=await resp.json();
   const file=await fetch(downloadUrl,{credentials:'omit',referrerPolicy:'no-referrer'});
   if(!file.ok)throw Error('Download expired. Please retry.');
   return file.blob();
  }
  return resp.blob();
 }
 if(!resp.headers.get('content-type')?.includes('json'))throw Error('Sign in to the event site again.');
 return resp.json();
}
async function busy(btn,task){
 if(!btn||btn.disabled)return;
 const label=Array.from(btn.childNodes);btn.disabled=true;btn.textContent='Working…';
 try{await task()}catch(e){status(e.message,true)}finally{btn.replaceChildren(...label);btn.disabled=false}
}
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function records(logs,dates=false){
 return Object.entries(kinds).map(([k,label])=>{
  const log=logs.find(l=>l.kind===k);
  return '<span class="stamp '+(log?'checked':'')+'">'+(log?'✓ ':'')+label+(log&&dates?' · '+fmt(log.time):'')+'</span>';
 }).join('');
}
