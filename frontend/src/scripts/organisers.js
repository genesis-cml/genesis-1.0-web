'use strict';
(()=>{
 const by=id=>document.getElementById(id);
 const fmtDate=ms=>ms?new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(ms):'—';
 const fmtTime=ms=>new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(ms)+' IST';

 const ROLES={
  technical:'Technical · Full access',
  registration:'Registration · Teams & payments',
  transactions:'Transactions · Payments only',
  partners:'Partners · Enquiries only'
 };
 const SECTION_TITLES={
  overview:'Overview',
  registrations:'Team registrations',
  transactions:'Transactions & payments',
  partners:'Partner enquiries',
  access:'Staff access'
 };
 const STAGE_LABELS={
  confirmed:'Confirmed',
  submitted:'Submitted for review',
  payment:'Awaiting proof'
 };
 const DELIVERY_LABELS={
  preview:'Preview only · not sent',
  pending:'Queued',
  sending:'Sending',
  accepted:'Sent',
  failed:'Failed'
 };

 let section='overview';
 let page=1;
 let seq=0;
 let live=false;
 let allowedSections=[];
 let lastItems=[];
 let lastMeta=null;

 // ---- Theme Toggle (matches v1-2D dark/light backstage) ----
 const savedTheme=localStorage.getItem('genesis_desk_theme');
 if(savedTheme==='light'||savedTheme==='dark')document.documentElement.dataset.theme=savedTheme;
 function syncThemeLabel(){
  const isLight=document.documentElement.dataset.theme==='light';
  const label=by('theme-label');
  if(label)label.textContent=isLight?'Dark theme':'Light theme';
 }
 syncThemeLabel();
 by('theme-toggle')?.addEventListener('click',()=>{
  const next=document.documentElement.dataset.theme==='light'?'dark':'light';
  document.documentElement.dataset.theme=next;
  try{localStorage.setItem('genesis_desk_theme',next)}catch{}
  syncThemeLabel();
 });

 // ---- Mobile Sidebar Drawer ----
 function setDrawer(open){
  by('station').classList.toggle('expanded',open);
  by('open-side')?.setAttribute('aria-expanded',String(open));
 }
 by('open-side')?.addEventListener('click',()=>setDrawer(true));
 by('close-side')?.addEventListener('click',()=>setDrawer(false));
 by('veil')?.addEventListener('click',()=>setDrawer(false));

 function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==undefined&&text!==null)n.textContent=String(text);
  if(cls)n.className=cls;
  return n;
 }

 function showGate(err){
  by('station').hidden=true;
  by('gate').hidden=false;
  const auth=[401,403].includes(err.status);
  by('access-status').textContent=err.message;
  by('signin').hidden=!auth;
  by('signin').textContent=err.status===403?'Switch Google account':'Continue with Google';
  by('gate-logout').hidden=err.status!==403;
  by('retry').hidden=auth;
 }

 async function api(data){
  const res=await fetch('/api/organisers',{
   method:'POST',
   headers:{'Content-Type':'application/json','X-Genesis':'desk'},
   body:JSON.stringify(data),
   cache:'no-store',
   signal:AbortSignal.timeout(30000)
  });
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

 async function runMutation(button,params,successMsg){
  if(button)button.disabled=true;
  const current=section;
  try{
   await api(params);
   if(section===current){
    if(params.op==='grant')by('grant').reset();
    await load(section,page);
    by('feedback').textContent=successMsg;
   }
  }catch(err){
   if([401,403].includes(err.status))showGate(err);
   else by('feedback').textContent=err.message;
  }finally{
   if(button)button.disabled=false;
  }
 }

 async function downloadReceipt(id,ref,button,statusEl){
  button.disabled=true;
  if(statusEl)statusEl.textContent='';
  try{
   const blob=await api({op:'receipt',id,section:section==='transactions'?'transactions':'registrations'});
   const url=URL.createObjectURL(blob);
   const a=el('a');
   const head=new Uint8Array(await blob.slice(0,1).arrayBuffer())[0];
   a.href=url;
   a.download='GENESIS-'+ref+(head===137?'.png':'.jpg');
   a.click();
   setTimeout(()=>URL.revokeObjectURL(url),15000);
  }catch(err){
   if([401,403].includes(err.status))showGate(err);
   else if(statusEl)statusEl.textContent=err.message;
   else by('feedback').textContent=err.message;
  }finally{
   button.disabled=false;
  }
 }

 function makeFields(entries){
  const dl=el('dl',undefined,'dl-grid');
  for(const [k,v] of entries){
   if(v===undefined||v===null||v==='')continue;
   const box=el('div');
   box.append(el('dt',k),el('dd',v));
   dl.append(box);
  }
  return dl;
 }

 function stageTag(stage){
  const cls=stage==='confirmed'?'tag':stage==='submitted'?'tag is-pending':'tag is-await';
  return el('span',STAGE_LABELS[stage]||stage,cls);
 }

 // ---- View 1: Overview Dashboard ----
 function renderOverview(data){
  const root=el('div',undefined,'card-list');
  const totals=data.totals||{};

  const strip=el('div',undefined,'event-strip');
  const left=el('div');
  left.append(
   el('p','GENESIS 1.0 · Live Command Desk','kicker'),
   el('h2','13–14 March 2027 · Global Academy of Technology'),
   el('p','Bengaluru · 80 Team Cap · ₹60,000 Prize Pool · '+(data.live?'Live confirmation emails ON':'Email in preview mode'),'event-meta')
  );
  strip.append(left);
  root.append(strip);

  const kpis=el('div',undefined,'kpi-grid');
  const addKpi=(label,val,sub,target)=>{
   const btn=el('button',undefined,'kpi-card');
   btn.type='button';
   btn.append(el('span',label),el('strong',String(val??0)),el('small',sub));
   if(target&&allowedSections.includes(target)){
    btn.addEventListener('click',()=>load(target,1));
   }
   kpis.append(btn);
  };
  if(allowedSections.includes('registrations')){
   addKpi('Registered teams',totals.registrations??0,(totals.confirmed??0)+' confirmed · 80 cap','registrations');
  }
  if(allowedSections.includes('transactions')){
   const verifiedAmt=(totals.confirmed??0)*1000;
   addKpi('Pending payment review',totals.submitted??0,'₹'+verifiedAmt.toLocaleString('en-IN')+' verified','transactions');
  }
  if(allowedSections.includes('partners')){
   addKpi('Partner enquiries',totals.partners??0,'Sponsorship & collaboration leads','partners');
  }
  if(allowedSections.includes('access')){
   addKpi('Organiser accounts',totals.staff??1,'Technical + domain staff IDs','access');
  }
  root.append(kpis);

  const cols=el('div',undefined,'overview-cols');
  if(allowedSections.includes('registrations')||allowedSections.includes('transactions')){
   const domPanel=el('section',undefined,'panel');
   domPanel.append(el('h3','Teams by domain'));
   const doms=data.domains||{};
   const totalApps=Math.max(1,totals.registrations||0);
   const list=el('div',undefined,'meter-list');
   const known=['Software Development','AI & ML','Cybersecurity'];
   const allKeys=[...new Set([...known,...Object.keys(doms)])];
   for(const name of allKeys){
    const count=doms[name]||0;
    const row=el('div',undefined,'meter-row');
    const head=el('div',undefined,'meter-head');
    head.append(el('span',name),el('strong',count+' team'+(count===1?'':'s')));
    const track=el('span',undefined,'track');
    const bar=el('i');
    bar.style.width=(totals.registrations?Math.min(100,Math.round((count/totalApps)*100)):0)+'%';
    track.append(bar);
    row.append(head,track);
    list.append(row);
   }
   domPanel.append(list);
   cols.append(domPanel);

   const recPanel=el('section',undefined,'panel');
   recPanel.append(el('h3','Latest registrations'));
   const recList=el('div',undefined,'recent-list');
   const recent=data.recentRegistrations||[];
   if(!recent.length){
    recList.append(el('p','No team registrations yet.'));
   }else{
    for(const item of recent){
     const row=el('div',undefined,'recent-item');
     const info=el('div');
     info.append(el('strong',item.name),el('small',item.domain+' · '+item.membersCount+' members · '+fmtDate(item.created)));
     row.append(info,stageTag(item.stage));
     recList.append(row);
    }
   }
   recPanel.append(recList);
   cols.append(recPanel);
  }

  if(allowedSections.includes('partners')){
   const pPanel=el('section',undefined,'panel');
   pPanel.append(el('h3','Latest partner enquiries'));
   const pList=el('div',undefined,'recent-list');
   const recentP=data.recentPartners||[];
   if(!recentP.length){
    pList.append(el('p','No partner enquiries yet.'));
   }else{
    for(const p of recentP){
     const row=el('div',undefined,'recent-item');
     const info=el('div');
     info.append(el('strong',p.org),el('small',p.name+' · '+fmtDate(p.created)));
     row.append(info,el('span',p.interest,'tag'));
     pList.append(row);
    }
   }
   pPanel.append(pList);
   cols.append(pPanel);
  }

  root.append(cols);
  by('content').replaceChildren(root);
 }

 // ---- Client-side instant filter helper ----
 function filteredItems(){
  const q=(by('search-input')?.value||'').trim().toLowerCase();
  const st=by('stage-filter')?.value||'all';
  const dom=by('domain-filter')?.value||'all';
  return lastItems.filter(item=>{
   if(section==='partners'){
    if(!q)return true;
    return [item.org,item.name,item.email,item.phone,item.interest,item.offer,item.message,item.id]
     .some(v=>String(v||'').toLowerCase().includes(q));
   }
   if(st!=='all'&&item.stage!==st)return false;
   if(dom!=='all'&&item.domain!==dom)return false;
   if(!q)return true;
   const peopleText=(item.people||[]).map(p=>[p.name,p.email,p.phone,p.college].join(' ')).join(' ');
   return [item.name,item.domain,item.reference,item.id,peopleText]
    .some(v=>String(v||'').toLowerCase().includes(q));
  });
 }

 // ---- View 2: Team Registrations ----
 function renderRegistrations(items){
  if(!items.length){
   by('content').replaceChildren(el('div','No matching team registrations found.','empty'));
   return;
  }
  const wrap=el('div',undefined,'card-list');
  for(const item of items){
   const d=el('details',undefined,'rec-card');
   const s=el('summary');
   const ref=item.id.slice(0,10).toUpperCase();
   const main=el('div',undefined,'sum-main');
   main.append(el('h3',item.name),el('p',ref+' · '+item.domain+' · '+item.people.length+' members · '+fmtDate(item.created)));
   const right=el('div',undefined,'sum-right');
   right.append(stageTag(item.stage),el('span','+','sum-chev'));
   s.append(main,right);
   d.append(s);

   const body=el('div',undefined,'rec-body');
   item.people.forEach((p,i)=>{
    body.append(el('h4',i?'Member '+(i+1):'Team lead'));
    const statusText=p.delivery?(DELIVERY_LABELS[p.delivery]||p.delivery)+(p.error?' · '+p.error:''):'';
    body.append(makeFields([['Name',p.name],['College',p.college],['Email',p.email],['Mobile',p.phone],['Email status',statusText]]));
   });
   body.append(el('h4','Payment record'));
   body.append(makeFields([
    ['Reference',ref],['Fee','₹1,000'],['UTR / RRN',item.reference||'Not entered'],
    ['Submitted',item.submitted?fmtDate(item.submitted):'Pending'],
    ['Confirmed',item.confirmed?fmtDate(item.confirmed):'—']
   ]));

   if(item.hasReceipt){
    const actions=el('div',undefined,'rec-actions');
    const note=el('span');note.setAttribute('role','status');
    const dlBtn=el('button','Download receipt','secondary');
    dlBtn.type='button';
    dlBtn.addEventListener('click',()=>downloadReceipt(item.id,ref,dlBtn,note));
    actions.append(dlBtn);

    if(item.stage==='submitted'||(live&&item.people.some(p=>['failed','preview'].includes(p.delivery)))){
     const approve=item.stage==='submitted';
     const actBtn=el('button',approve?'Confirm registration':'Send outstanding emails','button');
     actBtn.type='button';
     const msg=approve
      ?('Confirm '+item.name+'? '+(live?'Each member will receive a team code by email.':'Email is in preview mode (no emails sent).'))
      :'Send outstanding confirmation emails to '+item.name+'?';
     actBtn.addEventListener('click',()=>{
      if(confirm(msg))runMutation(actBtn,{op:approve?'confirm':'retry',section:'registrations',id:item.id},approve?'Registration confirmed.':'Email queue updated.');
     });
     actions.append(actBtn);
    }
    actions.append(note);
    body.append(actions);
   }
   d.append(body);
   wrap.append(d);
  }
  by('content').replaceChildren(wrap);
 }

 // ---- View 3: Dedicated Transactions & Payment Verification ----
 function renderTransactions(items,totals){
  const frag=document.createDocumentFragment();
  if(totals){
   const strip=el('div',undefined,'tx-summary');
   const addStat=(label,val)=>{
    const box=el('div',undefined,'tx-stat');
    box.append(el('span',label),el('strong',String(val)));
    strip.append(box);
   };
   addStat('Total entries',totals.transactions??0);
   addStat('Confirmed payments',(totals.confirmed??0)+' (₹'+((totals.confirmed??0)*1000).toLocaleString('en-IN')+')');
   addStat('Pending verification',totals.submitted??0);
   addStat('Awaiting proof',totals.awaitingProof??0);
   frag.append(strip);
  }

  if(!items.length){
   frag.append(el('div','No matching transactions found.','empty'));
   by('content').replaceChildren(frag);
   return;
  }

  const wrap=el('div',undefined,'table-wrap');
  const table=el('table',undefined,'tx-table');
  const thead=el('thead');
  const hr=el('tr');
  for(const col of ['Reference','Team & Lead','Domain','Fee','UTR / RRN','Status','Submitted','Actions']){
   hr.append(el('th',col));
  }
  thead.append(hr);
  table.append(thead);

  const tbody=el('tbody');
  for(const item of items){
   const tr=el('tr');
   const ref=item.id.slice(0,10).toUpperCase();
   const lead=(item.people&&item.people[0])||{};

   tr.append(el('td',ref,'mono'));

   const teamTd=el('td');
   teamTd.append(el('strong',item.name),el('br'),el('small',(lead.name||'')+(lead.phone?' · '+lead.phone:'')));
   tr.append(teamTd);

   tr.append(el('td',item.domain));
   tr.append(el('td','₹1,000','mono'));
   tr.append(el('td',item.reference||'—','mono'));

   const stTd=el('td');
   stTd.append(stageTag(item.stage));
   tr.append(stTd);

   tr.append(el('td',item.submitted?fmtDate(item.submitted):'Pending'));

   const actTd=el('td');
   const actBox=el('div',undefined,'tx-actions');
   if(item.hasReceipt){
    const dlBtn=el('button','Receipt','secondary');
    dlBtn.type='button';
    dlBtn.addEventListener('click',()=>downloadReceipt(item.id,ref,dlBtn));
    actBox.append(dlBtn);
   }
   if(item.stage==='submitted'){
    const okBtn=el('button','Verify & Confirm','button');
    okBtn.type='button';
    okBtn.addEventListener('click',()=>{
     if(confirm('Verify payment and confirm '+item.name+'?'))
      runMutation(okBtn,{op:'confirm',section:'transactions',id:item.id},'Payment verified and registration confirmed.');
    });
    actBox.append(okBtn);
   }else if(!item.hasReceipt){
    actBox.append(el('small','Waiting on upload'));
   }
   actTd.append(actBox);
   tr.append(actTd);

   tbody.append(tr);
  }
  table.append(tbody);
  wrap.append(table);
  frag.append(wrap);
  by('content').replaceChildren(frag);
 }

 // ---- View 4: Partner Enquiries ----
 function renderPartners(items){
  if(!items.length){
   by('content').replaceChildren(el('div','No matching partner enquiries found.','empty'));
   return;
  }
  const wrap=el('div',undefined,'card-list');
  for(const item of items){
   const d=el('details',undefined,'rec-card');
   const s=el('summary');
   const ref=item.id.slice(0,10).toUpperCase();
   const main=el('div',undefined,'sum-main');
   main.append(el('h3',item.org),el('p',item.name+' · '+fmtDate(item.created)));
   const right=el('div',undefined,'sum-right');
   right.append(el('span',item.interest,'tag'),el('span','+','sum-chev'));
   s.append(main,right);
   d.append(s);

   const body=el('div',undefined,'rec-body');
   body.append(makeFields([
    ['Contact',item.name],['Work email',item.email],['Phone',item.phone||'Not provided'],
    ['Interest',item.interest],['Proposed contribution',item.offer||'Not specified'],['Reference',ref]
   ]));
   if(item.message){
    body.append(el('h4','Message'),el('p',item.message,'rec-msg'));
   }
   d.append(body);
   wrap.append(d);
  }
  by('content').replaceChildren(wrap);
 }

 // ---- View 5: Staff Access (Technical Domain Super-Admin) ----
 function renderAccess(data){
  const wrap=el('div',undefined,'card-list');
  const guide=el('div',undefined,'role-guide');
  for(const [k,desc] of [
   ['Technical (Main Access)','All sections, Excel exports, and managing other domain IDs'],
   ['Registration','Overview, Team Registrations, Transactions & Excel exports'],
   ['Transactions','Overview, Payment verification, Receipts & Transactions Excel'],
   ['Partners','Overview, Partner With Us enquiries & Partners Excel']
  ]){
   const chip=el('div',undefined,'role-chip');
   chip.append(el('strong',k),el('small',desc));
   guide.append(chip);
  }
  wrap.append(guide);

  const list=[{email:data.owner,role:'technical',isOwner:true},...(data.items||[])];
  for(const person of list){
   const row=el('div',undefined,'staff-row');
   const info=el('div');
   info.append(el('strong',person.email),el('small',person.isOwner?'Owner · Technical (Full access)':ROLES[person.role]||person.role));
   row.append(info);
   if(!person.isOwner&&person.email!==data.actor){
    const acts=el('div',undefined,'staff-actions');
    const edit=el('button','Edit role','secondary');
    edit.type='button';
    edit.addEventListener('click',()=>{
     const form=by('grant');
     form.elements.email.value=person.email;
     form.elements.role.value=person.role;
     form.elements.role.focus();
    });
    const rem=el('button','Remove','secondary');
    rem.type='button';
    rem.addEventListener('click',()=>{
     if(confirm('Remove organiser access for '+person.email+'?'))
      runMutation(rem,{op:'revoke',section:'access',email:person.email},'Organiser access removed.');
    });
    acts.append(edit,rem);
    row.append(acts);
   }
   wrap.append(row);
  }
  by('content').replaceChildren(wrap);
 }

 function rerenderFiltered(){
  if(!lastMeta)return;
  const items=filteredItems();
  if(section==='registrations')renderRegistrations(items);
  else if(section==='transactions')renderTransactions(items,lastMeta.totals);
  else if(section==='partners')renderPartners(items);
 }

 // ---- Main Data Loader ----
 async function load(next=section,n=page){
  const stamp=++seq;
  setDrawer(false);
  by('feedback').textContent='Loading…';
  by('refresh').disabled=true;
  try{
   const data=await api({op:'list',section:next,page:n});
   if(stamp!==seq)return;
   section=data.section;
   page=n;
   live=!!data.live;
   allowedSections=data.sections||[];
   lastMeta=data;
   lastItems=data.items||[];

   by('gate').hidden=true;
   by('station').hidden=false;
   by('actor-role').textContent=ROLES[data.role]||data.role;
   by('actor-email').textContent=data.actor;
   if(data.serverTime)by('updated').textContent='Updated '+fmtTime(data.serverTime);

   // Update sidebar visibility & active state based on RBAC
   document.querySelectorAll('#side-nav button[data-section]').forEach(btn=>{
    const s=btn.dataset.section;
    btn.hidden=!allowedSections.includes(s);
    btn.setAttribute('aria-pressed',String(s===section));
   });
   by('heading-manage').hidden=!allowedSections.includes('access');

   // Update sidebar count badges when totals are present
   const totals=data.totals||{};
   if(typeof totals.submitted==='number'){
    const bReg=by('badge-registrations');
    const bTx=by('badge-transactions');
    if(bReg){bReg.hidden=totals.submitted===0;bReg.textContent=String(totals.submitted)}
    if(bTx){bTx.hidden=totals.submitted===0;bTx.textContent=String(totals.submitted)}
   }
   if(typeof totals.partners==='number'){
    const bP=by('badge-partners');
    if(bP){bP.hidden=totals.partners===0;bP.textContent=String(totals.partners)}
   }

   const title=SECTION_TITLES[section]||section;
   by('section-name').textContent=title;
   by('heading').textContent=title;
   document.title=title+' · GENESIS organiser desk';
   by('feedback').textContent='';

   const canExport=['registrations','transactions','partners'].includes(section);
   by('export').hidden=!canExport;
   by('grant').hidden=section!=='access';
   by('filters').hidden=!canExport;
   by('stage-filter').hidden=section==='partners';
   by('domain-filter').hidden=section==='partners';

   if(section==='overview'){
    by('summary').textContent='Live summary of registrations, payments and partner enquiries.';
    by('pager').hidden=true;
    renderOverview(data);
    return;
   }
   if(section==='access'){
    by('summary').textContent='Technical domain admins can add Google account IDs and assign domain-specific roles.';
    by('pager').hidden=true;
    renderAccess(data);
    return;
   }

   if(section==='partners'){
    by('summary').textContent=(totals.partners??0)+' total enquiries · newest first';
   }else if(section==='transactions'){
    by('summary').textContent=(totals.confirmed??0)+' verified · '+(totals.submitted??0)+' pending review · '+(totals.awaitingProof??0)+' awaiting proof';
   }else{
    const awaiting=Math.max(0,(totals.registrations??0)-(totals.submitted??0)-(totals.confirmed??0));
    by('summary').textContent=(totals.confirmed??0)+' confirmed · '+(totals.submitted??0)+' for review · '+awaiting+' awaiting proof · '+(live?'Live email ON':'Email preview only');
   }

   rerenderFiltered();

   const totalCount=totals[section]??0;
   const pages=Math.max(1,Math.ceil(totalCount/(data.limit||25)));
   by('pager').hidden=pages<=1;
   by('page').textContent='Page '+page+' of '+pages;
   by('prev').disabled=page<=1;
   by('next').disabled=page>=pages;
  }catch(err){
   if(stamp===seq)showGate(err);
  }finally{
   if(stamp===seq)by('refresh').disabled=false;
  }
 }

 // ---- Wire Controls ----
 document.querySelectorAll('#side-nav button[data-section]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   if(by('search-input'))by('search-input').value='';
   if(by('stage-filter'))by('stage-filter').value='all';
   if(by('domain-filter'))by('domain-filter').value='all';
   load(btn.dataset.section,1);
  });
 });

 by('search-input')?.addEventListener('input',rerenderFiltered);
 by('stage-filter')?.addEventListener('change',rerenderFiltered);
 by('domain-filter')?.addEventListener('change',rerenderFiltered);

 by('grant')?.addEventListener('submit',e=>{
  e.preventDefault();
  const data=Object.fromEntries(new FormData(e.currentTarget));
  if(!confirm('Grant '+data.email+' access as '+(ROLES[data.role]||data.role)+'?'))return;
  runMutation(e.currentTarget.querySelector('button[type=submit]'),{...data,op:'grant',section:'access'},'Access saved. Share /organisers with this organiser.');
 });

 by('export')?.addEventListener('click',async()=>{
  const current=section;
  by('export').disabled=true;
  try{
   const blob=await api({op:'export',section:current});
   const url=URL.createObjectURL(blob);
   const a=el('a');
   a.href=url;
   a.download='GENESIS-'+current+'-'+new Date().toISOString().slice(0,10)+'.xlsx';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(url),15000);
  }catch(err){
   if([401,403].includes(err.status))showGate(err);
   else by('feedback').textContent=err.message;
  }finally{
   by('export').disabled=false;
  }
 });

 by('prev')?.addEventListener('click',()=>load(section,page-1));
 by('next')?.addEventListener('click',()=>load(section,page+1));
 by('refresh')?.addEventListener('click',()=>load(section,page));
 by('retry')?.addEventListener('click',()=>load(section,1));

 addEventListener('keydown',e=>{if(e.key==='Escape')setDrawer(false)});
 load('overview',1);
})();
