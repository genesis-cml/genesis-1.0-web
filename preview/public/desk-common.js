'use strict';
const $=selector=>document.querySelector(selector);
const desk=$('#desk'),note=$('#notice');
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=escapeHtml;
const kinds=sampleDesk.stations;
const domains=sampleDesk.fields;
const fmt=t=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(t)+' IST';
const opts=(arr,sel)=>arr.map(([v,n])=>'<option value="'+E(v)+'" '+(sel===v?'selected':'')+'>'+E(n)+'</option>').join('');
const domainList=domains.map(n=>[n,n]);
let toast,route=0;
const status=(m='',error=false)=>{clearTimeout(toast);note.textContent=m;note.className=error?'error':'';note.hidden=!m;if(m)toast=setTimeout(()=>note.hidden=true,5500)};
const wait=()=>{desk.innerHTML='<p role="status">Loading…</p>'};
const title=(tag,heading,summary='')=>'<div class="lead"><div class="label">'+E(tag)+'</div><h1>'+E(heading)+'</h1>'+(summary?'<p>'+E(summary)+'</p>':'')+'</div>';
const request=sampleDesk.request;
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
