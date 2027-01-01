'use strict';
(()=>{
 const by=id=>document.getElementById(id);
 const date=ms=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(ms);
 let section,page=1,seq=0,live=false;
 function node(tag,content,cls){
  const n=document.createElement(tag);
  if(content!==undefined)n.textContent=content;
  if(cls)n.className=cls;
  return n;
 }
 function clear(){
  by('rows').replaceChildren();by('inbox').hidden=true;by('actor').textContent='';
  by('team-total').textContent=by('partner-total').textContent=by('summary').textContent=by('feedback').textContent='';
 }
 function denied(err){
  clear();
  const auth=[401,403].includes(err.status);
  by('access').hidden=false;by('access-status').textContent=err.message;
  by('signin').hidden=!auth;by('logout').hidden=err.status!==403;by('retry').hidden=auth;
  by('signin').textContent=err.status===403?'Switch Google account':'Continue with Google';
 }
 async function api(data){
  const res=await fetch('/api/organisers',{method:'POST',headers:{'Content-Type':'application/json','X-Genesis':'desk'},
   body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(30000)});
  if(!res.ok){
   const result=await res.json().catch(()=>({}));
   throw Object.assign(Error(result.error||'Unable to retrieve records. Please retry.'),{status:res.status});
  }
  if(data.op==='export'){
   if(!res.headers.get('Content-Type')?.includes('spreadsheetml'))throw Error('Excel file unavailable.');
   return res.blob();
  }
  if(data.op==='receipt'){
   if(!res.headers.get('Content-Type')?.includes('octet-stream'))throw Error('Download unavailable.');
   return res.blob();
  }
  return res.json();
 }
 function fields(entries){
  const grid=node('dl');
  for(const [name,value] of entries){
   if(value===undefined||value===null||value==='')continue;
   const pair=node('div');pair.append(node('dt',name),node('dd',value));grid.append(pair);
  }
  return grid;
 }
 function card(item){
  const partner=section==='partners',d=node('details'),s=node('summary'),main=node('div'),body=node('div',undefined,'info');
  const ref=item.id.slice(0,10).toUpperCase();
  main.append(node('h3',partner?item.org:item.name),node('p',(partner?item.name:item.domain+' · '+item.people.length+' members')+' · '+date(item.created)));
  const label=partner?item.interest:item.stage==='payment'?'Awaiting demo proof':item.stage==='confirmed'?'Confirmed':'Demo submitted';
  s.append(main,node('span',label,'tag'+(item.stage==='payment'?' pending':'')));
  d.append(s,body);
  if(partner){
   body.append(fields([['Contact',item.name],['Work email',item.email],['Phone',item.phone],['Proposed contribution',item.offer],['Reference',ref]]),
    node('h4','Message'),node('p',item.message,'message'));
  }else{
   item.people.forEach((p,i)=>{
    body.append(node('h4',i?'Member '+(i+1):'Team lead'),fields([['Name',p.name],['College',p.college],['Email',p.email],['Mobile',p.phone],['Email status',p.delivery?({preview:'Preview only · not sent',pending:'Queued',sending:'Sending',accepted:'Accepted by provider',failed:'Delivery failed'}[p.delivery]||p.delivery)+(p.error?' · '+p.error:''):'']]));
   });
   body.append(node('h4','Demo payment'),fields([['Reference',ref],['Fee','₹1,000 · Demo only'],['UTR / RRN',item.reference],['Submitted',item.submitted?date(item.submitted):'Pending']]));
   if(item.hasReceipt){
    const b=node('button','Download screenshot');
    const note=node('p');note.setAttribute('role','status');
    b.onclick=async()=>{
     b.disabled=true;note.textContent='';
     try{
      const data=await api({op:'receipt',id:item.id,section:'registrations'});
      const url=URL.createObjectURL(data),a=node('a');
      a.href=url;a.download='GENESIS-'+ref+(new Uint8Array(await data.slice(0,1).arrayBuffer())[0]===137?'.png':'.jpg');
      a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
     }catch(err){if([401,403].includes(err.status))denied(err);else note.textContent=err.message}
     finally{b.disabled=false}
    };
    body.append(b,note);
    if(item.stage==='submitted'||live&&item.people.some(p=>['failed','preview'].includes(p.delivery))){
     const approve=item.stage==='submitted';
     const action=node('button',approve?'Confirm registration':'Send outstanding emails','approve');
     const msg=approve?('Confirm '+item.name+'? '+(live?'Each member will receive a team code and dashboard link by email.':'Email is in preview mode. No emails will be sent.')):'Send only outstanding confirmation emails to this team?';
     action.onclick=()=>{if(confirm(msg))change(action,{op:approve?'confirm':'retry',section:'registrations',id:item.id},approve?'Registration confirmed.':'Email queue updated.')};
     body.append(action);
    }
   }
  }
  return d;
 }
 const roles={technical:'Technical · Full access',partners:'Partners only',registration:'Registration only'};
 async function change(button,params,success){
  button.disabled=true;
  const view=section;
  try{
   await api(params);
   if(section===view){
    if(params.op==='grant')by('grant').reset();
    await load();
    by('feedback').textContent=success;
   }
  }catch(err){
   if([401,403].includes(err.status))denied(err);
   else by('feedback').textContent=err.message+' Refresh to check the latest status.';
  }finally{button.disabled=false}
 }
 function staffCard(person,actor,owner){
  const row=node('div',undefined,'staff-row'),info=node('div');
  info.append(node('strong',person.email),node('p',person.email===owner?'Owner · Full access':roles[person.role]));
  row.append(info);
  if(person.email!==actor&&person.email!==owner){
   const actions=node('div',undefined,'commands'),edit=node('button','Edit'),remove=node('button','Remove');
   edit.onclick=()=>{
    const form=by('grant');form.elements.email.value=person.email;form.elements.role.value=person.role;
    form.elements.role.focus();
   };
   remove.onclick=()=>{
    if(confirm('Remove access for '+person.email+'?'))change(remove,{op:'revoke',section:'access',email:person.email},'Access removed.');
   };
   actions.append(edit,remove);row.append(actions);
  }
  return row;
 }
 by('grant').onsubmit=e=>{
  e.preventDefault();
  const data=Object.fromEntries(new FormData(e.currentTarget));
  if(!confirm('Grant '+data.email+' access? '+roles[data.role]))return;
  change(e.currentTarget.querySelector('button'),{...data,op:'grant',section:'access'},'Access updated. Share the private dashboard link with this organiser.');
 };
 async function load(next=section,n=page){
  const stamp=++seq;
  by('feedback').textContent='Loading…';by('refresh').disabled=true;
  try{
   const data=await api({op:'list',section:next,page:n});
   if(stamp!==seq)return;
   section=data.section;page=n;live=data.live;
   const {totals,limit,items}=data,partners=section==='partners',manage=section==='access';
   by('access').hidden=true;by('inbox').hidden=false;by('logout').hidden=false;
   by('actor').textContent=data.actor+' · '+roles[data.role];
   for(const name of ['registrations','partners','access']){
    const btn=by(name==='access'?'staff':name);
    btn.hidden=!data.sections.includes(name);
    btn.setAttribute('aria-pressed',String(section===name));
   }
   by('grant').hidden=!manage;by('export').hidden=manage;by('pager').hidden=true;
   by('team-total').textContent=by('partner-total').textContent='';
   by('feedback').textContent='';
   if(manage){
    by('heading').textContent='Organiser access';
    by('summary').textContent='Add a Google email or edit an existing role. Technical staff can grant access to others.';
    by('rows').replaceChildren(...[{email:data.owner,role:'technical'},...items].map(x=>staffCard(x,data.actor,data.owner)));
    return;
   }
   by(partners?'partner-total':'team-total').textContent=totals[section];
   by('heading').textContent=partners?'Partner enquiries':'Team registrations';
   by('summary').textContent=partners?'Newest enquiries first':totals.confirmed+' confirmed · '+totals.submitted+' for review · '+
    (totals.registrations-totals.submitted-totals.confirmed)+' awaiting proof · '+(live?'Email on':'Email preview only');
   by('rows').replaceChildren(...items.map(card));
   by('feedback').textContent=items.length?'':'No '+(partners?'enquiries':'registrations')+' yet.';
   const pages=Math.max(1,Math.ceil(totals[section]/limit));
   by('pager').hidden=pages<=1;by('page').textContent='Page '+page+' of '+pages;
   by('prev').disabled=page<=1;by('next').disabled=page>=pages;
  }catch(err){if(stamp===seq)denied(err)}
  finally{if(stamp===seq)by('refresh').disabled=false}
 }
 by('export').onclick=async()=>{
  const current=section;
  by('export').disabled=true;
  try{
   const blob=await api({op:'export',section:current});
   const a=node('a'),url=URL.createObjectURL(blob);a.href=url;
   a.download='GENESIS-'+current+'-'+new Date().toISOString().slice(0,10)+'.xlsx';a.click();
   setTimeout(()=>URL.revokeObjectURL(url),15000);
  }catch(err){if([401,403].includes(err.status))denied(err);else by('feedback').textContent=err.message}
  finally{by('export').disabled=false}
 };
 by('registrations').onclick=()=>load('registrations',1);
 by('partners').onclick=()=>load('partners',1);
 by('staff').onclick=()=>load('access',1);
 by('prev').onclick=()=>load(section,page-1);
 by('next').onclick=()=>load(section,page+1);
 by('refresh').onclick=by('retry').onclick=()=>load();
 addEventListener('pagehide',()=>{seq++;clear()});
 addEventListener('pageshow',e=>{if(e.persisted)load()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
 load();
})();
