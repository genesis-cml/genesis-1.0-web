const icons={
 exit:'<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m5-13 5 5-5 5m5-5H9"/>',
 upload:'<path d="M12 15V3M7 8l5-5 5 5M3 15v5h18v-5"/>',
 send:'<path d="M21 3 3 10l8 3 3 8 7-18Zm0 0L11 13"/>',
 requests:'<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
 overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 teams:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0m0-15a3.5 3.5 0 0 1 0 6.5m2 3a6 6 0 0 1 4 5.5"/>',
 round:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m0 4v4l3 2m4-9 1.5-1.5"/>',
 log:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9ZM9 13l2 2 4-5"/>',
 people:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5.5 16a3.6 3.6 0 0 1 7 0M15 10h3m-3 4h3"/>',
 access:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2"/>',
 site:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 refresh:'<path d="M20 4v6h-6M4 20v-6h6M5 9a7.9 7.9 0 0 1 15 1m-1 5a7.9 7.9 0 0 1-15-1"/>',
 edit:'<path d="m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h.01m4 0h.01m4 0h.01"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 bulletin:'<path d="M3 9h5l11-5v16L8 15H3zM8 9v6m-3 0 2 5h3l-2-5m14-5v4"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 out:'<path d="M6 18 18 6M6 6h12v12"/>',
 next:'<path d="m9 6 6 6-6 6"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
 print:'<path d="M6 8V3h12v5m-12 9H2V8h20v9h-4M6 14h12v7H6zM17 11h1"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
 file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const ico=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>';
const screens={overview:'Overview',requests:'Registration requests',teams:'Teams & IDs',round:'Rounds & PPTs',log:'Attendance & meals',people:'Crew profiles',access:'Staff access'};
let target='',currentTab='overview',data,offset=0,revision=0;
const filtersByPage={};
const nowIST=ms=>new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(ms)+' IST';
const figures=d=>[d.teams.length,d.teams.reduce((a,t)=>a+t.size,0),d.logs.find(l=>l.kind==='attendance')?.n||0,d.teams.filter(t=>t.filename).length];
const spots=()=>Math.max(0,data.cap-data.teams.length-data.applications.filter(r=>!r.demo&&['payment','submitted'].includes(r.stage)).length);
const plural=(n,s)=>n+' '+s+(n===1?'':'s');
const meter=(n,total,i=0)=>`<span aria-hidden="true" class="track tone-${i}"><i style="width:${total?Math.min(n/total*100,100):0}%"></i></span>`;
const empty=(title,desc='',other='')=>`<div class="empty"><h3>${E(title)}</h3>${desc?'<p>'+E(desc)+'</p>':''}${other}</div>`;
const toolbar=(title,caption,actions='')=>`<div class="subheading"><div><h1>${E(title)}</h1><p>${E(caption)}</p></div><div class="buttons">${actions}</div></div>`;
const quick=(id,text)=>'<button class="link" data-jump="'+id+'">'+text+ico('arrow')+'</button>';
function menuState(open){
 $('#station').classList.toggle('expanded',open);
 $('#sections').setAttribute('aria-expanded',open);
 $('.workspace').inert=open;
 if(open)$('#side-menu [aria-pressed=true]').focus();
}
function deskSection(id){
 if(!$('#work')||!Object.hasOwn(screens,id)||(id==='access'&&!role.isOwner))return;
 currentTab=id;
 clearInterval(beat);
 menuState(false);
 $('#work').onclick=null;
 updateSectionName();
 document.title=screens[id]+' · GENESIS organiser desk';
 desk.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===id)));
 ({overview:summaryScreen,requests:reviewList,teams:teamList,round:rounds,log:logbook,people:people,access:access})[id]();
 scrollTo(0,0);
 $('#work').focus({preventScroll:true});
}
async function overview(background=false){
 const n=route,version=++revision,d=await request('overview');
 if(n!==route||version!==revision||!role.admin||location.hash!=='#staff'||(background&&($('#editor')?.open||document.activeElement?.matches('input,select,textarea'))))return;
 data=d;offset=d.serverTime-Date.now();
 document.body.classList.add('station');
 if(!data.teams.some(t=>t.id===target)&&!['all',...domains].includes(target))target=data.teams[0]?.id||'';
 const links=Object.entries(screens).filter(([id])=>id!=='access'||role.isOwner).map(([id,text])=>{
  const group=({overview:'Event',round:'Operations',people:'Management'})[id];
  const caption=id==='requests'?'Registrations':text;
  const count=id==='requests'&&d.applications.length?'<b>'+d.applications.length+'</b>':'';
  return (group?'<div class="side-heading">'+group+'</div>':'')+`<button data-view="${id}">${ico(id)}${caption}${count}</button>`;
 }).join('');
 desk.innerHTML=`<div id="station">
  <div class="veil"></div>
  <aside class="side" id="side-menu">
   <div class="brand-row">${brandLink()}<button class="icon-btn" id="close-side" aria-label="Close menu">${ico('close')}</button></div>
   <nav aria-label="Organiser tools">${links}</nav>
   <div class="side-end">
    <a href="/#home" class="viewsite" target="_blank" rel="noopener">${ico('site')}Event website${ico('out')}</a>
    <div class="role-line">
     ${ico('user')}
     <div><strong>${demoMode?'Demo account':role.isOwner?'Event owner':'Organiser'}</strong>
      <small>${demoMode?'organiser@genesis.test':'GENESIS 1.0'}</small></div>
     ${demoMode?'<button type="button" data-exit>'+ico('exit')+'Sign out</button>':''}
    </div>
   </div>
  </aside>
  <div class="workspace">
   <div class="worktop"><div class="crumb">
    <button class="icon-btn" id="sections" aria-label="Open menu" aria-controls="side-menu" aria-expanded="false">${ico('menu')}</button>
    <span>Organiser desk</span>${ico('next')}<strong id="section-name"></strong>
   </div><div class="tools">
    ${demoMode?'<span class="demo-tag" title="Sample data resets on reload">Demo</span>':'<span id="updated">Updated '+nowIST(d.serverTime)+'</span>'}
    <button class="icon-btn" aria-label="Refresh data" title="Refresh data" id="refresh">${ico('refresh')}</button>
    <button class="icon-btn" data-mode></button>
    <a href="#scan" class="button">${glyph('scan')}Scan ID</a></div></div>
   <div id="work" tabindex="-1"></div>
  </div>
  <dialog id="editor" aria-labelledby="editor-heading"></dialog>
 </div>`;
 drawTheme();
 const close=()=>{menuState(false);$('#sections').focus()};
 $('#sections').onclick=()=>menuState(true);
 $('#close-side').onclick=$('.veil').onclick=close;
 $('#station').onkeydown=e=>{if(e.key==='Escape'&&$('#station').classList.contains('expanded'))close()};
 desk.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>deskSection(b.dataset.view));
 $('#station').onclick=e=>{
  const jump=e.target.closest('[data-jump]');
  if(jump){
   if(jump.dataset.jump==='teams')filtersByPage.teams={q:'',domain:jump.dataset.domain||'',state:jump.dataset.state||''};
   deskSection(jump.dataset.jump);
   if(jump.hasAttribute('data-participants'))$('#load-logs')?.click();
  }
 };
 $('#refresh').onclick=async e=>{
  const btn=e.currentTarget;btn.disabled=true;
  try{await overview();status('Event data refreshed.')}catch(e){status(e.message,true)}finally{btn.disabled=false}
 };
 deskSection(currentTab==='access'&&!role.isOwner?'overview':currentTab);
}
// Refresh other open workstations after a decision. Avoid replacing a form,
 // search cursor or code dialog while an organiser is using it.
let watchingDesk=false;
if(!demoMode)setInterval(async()=>{
 const idle=()=>!document.hidden&&location.hash==='#staff'&&['teams','requests','overview'].includes(currentTab)&&
  $('#station')&&!$('#editor')?.open&&!$('#station').classList.contains('expanded')&&
  !document.activeElement?.matches('input,select,textarea')&&!$('#work button:disabled[data-review]');
 if(watchingDesk||!idle())return;
 watchingDesk=true;
 try{
  const state=await request('activity');
  if(idle()&&data?.revision!==state.revision){
   const y=scrollY;await overview(true);scrollTo(0,y);
  }
 }catch{if($('#updated'))$('#updated').textContent='Sync paused. Retrying…'}
 finally{watchingDesk=false}
},13000+Math.random()*1600);
const wideScreen=matchMedia('(min-width: 961px)');
function updateSectionName(){
 const brief={requests:'Registrations',log:'Attendance',round:'Rounds',people:'Crew',access:'Access',teams:'Teams'};
 $('#section-name').textContent=wideScreen.matches?screens[currentTab]:brief[currentTab]||screens[currentTab];
}
wideScreen.addEventListener('change',()=>{if($('#station')){menuState(false);updateSectionName()}});
function clockFace(){
 const {label,units}=EventTime.count(data.schedule,Date.now()+offset);
 if(!$('#t-minus'))return;
 $('#t-minus').textContent=label;
 $('#count-val').textContent=units.map((value,i)=>value+'dhms'[i]).join(' ');
}
function summaryScreen(){
 const d=data,values=figures(d),p=d.schedule,pending=d.applications.length;
 const stats=[['Confirmed teams','teams','teams'],['Participants','log','people'],['Checked in','log','log'],['PPTs received','teams','file']];
 $('#work').innerHTML=`
  <section class="event-strip">
   ${railway()}
   <div class="event-copy"><div class="title-line"><h1>GENESIS 1.0</h1><button id="date-edit" class="icon-btn" aria-label="Edit event dates" title="Edit event dates">${ico('edit')}</button></div>
    <div class="date-line">${ico('calendar')}${E(EventTime.dates(p))}<span>${E(EventTime.time(p))}</span></div>
    <div class="count-line"><span id="t-minus"></span><strong id="count-val"></strong></div>
   </div>
  </section>
  <section class="figures panel" aria-label="Event totals">${stats.map(([label,id,icon],i)=>`<button data-jump="${id}" ${i===3?'data-state="received"':i===1?'data-participants':''}>
   <span>${ico(icon)}${i===0?'<span class="team-label">Confirmed teams</span>':label}</span><strong>${values[i]}${i===0?'<small> / '+d.cap+'</small>':''}</strong>${ico('out')}</button>`).join('')}</section>
  <div class="summary-panels">
   <section class="panel queue">
    <h2>${ico('requests')}Registration requests</h2>
    <div class="pending"><strong>${pending}</strong>${pending?'awaiting review':'pending'}</div>
    <p>${pending?'Oldest request · '+E(fmt(d.applications[0].created)):'All requests reviewed.'}</p>
    <div class="buttons"><button data-jump="requests" class="${pending?'':'secondary'}">Review requests ${ico('arrow')}</button>
     <button class="link" id="new-team" ${!spots()?'disabled':''}>${ico('plus')}Add team</button></div>
   </section>
   <section class="panel breakdown"><div class="spread"><h2>${ico('teams')}Teams by domain</h2><small>${plural(spots(),'spot')} left</small></div>
    ${domains.map((domain,i)=>{
     const total=d.teams.filter(t=>t.domain===domain).length;
     return `<button data-jump="teams" data-domain="${E(domain)}"><span>${E(domain)}</span><strong>${total}</strong>${meter(total,values[0],i)}</button>`;
    }).join('')}
   </section>
  </div>
  <section class="panel list-panel">
   <div class="table-title"><h2>${ico('bulletin')}Homepage updates</h2><button id="post" class="secondary">${ico('plus')}New update</button></div>
   <div id="updates"></div>
  </section>`;
 $('#date-edit').onclick=editDay;
 $('#post').onclick=()=>editNotice();
 $('#new-team').onclick=createTeam;
 clockFace();clearInterval(beat);beat=setInterval(clockFace,1000);
 drawNotices();
}
function drawNotices(){
 $('#updates').innerHTML=data.notices.map(n=>`<div class="bulletin">
  <div class="wording">${E(n.message)}</div><span class="visibility ${n.active?'live':''}">${n.active?'Published':'Draft'}</span>
  <div class="buttons"><button class="link" data-live="${E(n.id)}">${n.active?'Hide':'Publish'}</button>
  <button class="icon-btn" aria-label="Edit update · ${E(n.message)}" title="Edit update" data-edit="${E(n.id)}">${ico('edit')}</button></div></div>`).join('')||empty('No homepage updates');
 desk.querySelectorAll('[data-edit]').forEach(btn=>btn.onclick=()=>editNotice(data.notices.find(n=>n.id===btn.dataset.edit)));
 desk.querySelectorAll('[data-live]').forEach(btn=>btn.onclick=()=>busy(btn,async()=>{
  const entry=data.notices.find(n=>n.id===btn.dataset.live);
  await request('notice',{id:entry.id,message:entry.message,live:!entry.active});
  await overview();status(demoMode?'Demo update saved.':entry.active?'Hidden from homepage.':'Published to homepage.');
 }));
}

function pop(heading,body,save){
 const modal=$('#editor');
 modal.innerHTML=`<div class="spread"><h2 id="editor-heading">${E(heading)}</h2><button class="icon-btn" aria-label="Close" id="close-editor">${ico('close')}</button></div>
  <form>${body}<p class="error" role="alert"></p></form>`;
 const form=modal.querySelector('form');
 $('#close-editor').onclick=()=>modal.close();
 modal.oncancel=e=>{if(form.dataset.saving)e.preventDefault()};
 modal.onclose=()=>{if(!modal.open)modal.replaceChildren()};
 form.onsubmit=async e=>{
  e.preventDefault();
  if(form.dataset.saving||!save)return;
  const go=e.submitter||form.querySelector('button[type=submit]');
  form.dataset.saving='1';
  const controls=Array.from(modal.querySelectorAll('button:enabled'));
  controls.forEach(b=>b.disabled=true);
  try{
   const result=await save(form,go);
   if(!modal.isConnected)return;
   if(!result)return;
   modal.close();
   if(result.code){revealCode(result);return}
   await overview();status(result);
  }catch(err){if(!modal.open)status(err.message,true);else form.querySelector('.error').textContent=err.message}
  finally{delete form.dataset.saving;controls.forEach(b=>b.disabled=false)}
 };
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;return form;
}

function editDay(){
 const p=data.schedule;
 const f=pop('Event dates',`<div class="date-pair"><label>First day<input type="date" name="startDate" required value="${E(p.startDate)}"></label>
 <label>Last day<input type="date" name="endDate" required value="${E(p.endDate)}"></label></div>
 <label>Start time in IST (optional)<input type="time" name="startTime" value="${E(p.startTime)}"></label>
 <p>Leave the time blank to count down to the first day without announcing a start time.</p>
 <div class="buttons"><button type="submit">Save dates</button><button type="button" class="link" id="clear-time">Clear time</button></div>`,
 async form=>{
  await request('schedule',Object.fromEntries(new FormData(form)));return 'Event dates updated.';
 });
 $('#clear-time').onclick=()=>f.startTime.value='';
}
function editNotice(entry={}){
 const f=pop(entry.id?'Edit update':'New update',`<label>Banner message<textarea name="message" required autofocus maxlength="180" rows="3" placeholder="Write an announcement for participants">${E(entry.message)}</textarea></label>
 <div class="spread counter"><span>Homepage preview</span><span id="letter-count"></span></div>
 <div class="tiny-preview">${ico('bulletin')}<span id="sample"></span></div>
 <div class="buttons"><button type="submit" value="yes">${entry.active?'Publish changes':'Publish'}</button><button type="submit" value="no" class="secondary">${entry.active?'Save and hide':'Save draft'}</button></div>`,
 async (form,btn)=>{
  const live=btn.value==='yes';
  await request('notice',{id:entry.id||'',live,message:form.message.value});return live?(demoMode?'Published in this demo.':'Published to homepage.'):'Saved as a draft.';
 });
 const sync=()=>{$('#letter-count').textContent=f.message.value.length+' / 180';$('#sample').textContent=f.message.value.trim()||'Your update will appear here.'};f.message.oninput=sync;sync();
}

function revealCode(res){
 const modal=$('#editor');
 pop(demoMode?'Sample team code':'Private team code',`<div><h3>${E(res.name)}</h3><p>${E(res.email||'')}</p></div>
  <code>${E(res.code)}</code><p>${demoMode?'This sample code cannot open a live dashboard.':res.demo?'The demo team can open its dashboard at /register. Test passes are not valid for entry.':res.accepted!==undefined?'Code and QR passes are ready at /register. '+res.accepted+' of '+res.recipients+' pass emails accepted.':'Copy the code and share it privately with the team lead.'}</p>
  <div class="buttons"><button type="button" id="copycode">Copy access details</button><button class="secondary" type="button" id="dismiss">Done</button></div>
  <small id="copy-note" role="status"></small>`);
 $('#dismiss').onclick=()=>modal.close();
 if(demoMode)$('#copycode').hidden=true;
 $('#copycode').onclick=async()=>{
  try{
   await navigator.clipboard.writeText('GENESIS 1.0 · '+res.name+'\n'+location.origin+'/desk\nPrivate team code: '+res.code);
   if($('#copy-note'))$('#copy-note').textContent='Copied the team name, dashboard link and private code.';
  }catch{if($('#copy-note'))$('#copy-note').textContent='Select the code above to copy it manually.'}
 };
 modal.onclose=()=>{
  if(modal.open)return;
  modal.replaceChildren();
  if(modal.isConnected)overview().catch(e=>status(e.message,true));
 };
}
function createTeam(){
 pop('Add a confirmed team',`<label>Team name<input name="name" maxlength="80" required autofocus></label>
 <label>College or institution (optional)<input name="college" maxlength="120"></label>
 <label>Domain<select name="domain">${opts(domainList)}</select></label>
 <label>Participants (2–4)<textarea name="names" maxlength="4000" rows="4" required placeholder="One name per line"></textarea></label>
 <p>Each participant gets a QR pass. This uses one of ${spots()} remaining team spots.</p>
 <button type="submit">Confirm and issue IDs</button>`,async f=>{
  const result=await request('create',Object.fromEntries(new FormData(f)));
  target=result.id;delete filtersByPage.teams;currentTab='teams';return result;
 });
}
// Keep filters across a data refresh, including a return from the pass viewer.
function directory(rows,config){
 const page=currentTab,root=$('#directory'),states=config.states||[];
 const filters=filtersByPage[page]??={q:'',domain:'',state:''};
 const useDomain=config.domain!==false;
 root.innerHTML=`<div class="filters">
  <label>${ico('search')}<input id="filter" type="search" placeholder="${E(config.placeholder)}" aria-label="${E(config.placeholder)}" value="${E(filters.q)}"></label>
  ${useDomain?'<select id="by-domain" aria-label="Filter by domain">'+opts([['','All domains'],...domainList],filters.domain)+'</select>':''}
  ${states.length?'<select id="by-state" aria-label="'+E(config.stateLabel||'Filter by status')+'">'+opts(states,filters.state)+'</select>':''}
 </div><div class="matches-head"><small id="result-count" role="status"></small><button class="link" id="reset-filters">Clear filters</button></div>
 <div class="column-labels listing ${page}">${config.columns.map(c=>'<span>'+E(c)+'</span>').join('')}</div><div id="matches"></div>`;
 function results(){
  filters.q=$('#filter').value;filters.domain=$('#by-domain')?.value||'';filters.state=$('#by-state')?.value||'';
  const query=filters.q.toLowerCase().trim();
  const matches=rows.filter(row=>(!filters.domain||row.domain===filters.domain)&&(!filters.state||config.matches(row,filters.state))&&config.search(row).join(' ').toLowerCase().includes(query));
  $('#result-count').textContent=matches.length+' of '+plural(rows.length,config.noun);
  $('#reset-filters').hidden=!query&&!filters.domain&&!filters.state;
  $('#matches').innerHTML=matches.map(row=>'<article class="listing '+page+'">'+config.row(row)+'</article>').join('')||empty('No matches','Try a different search or clear the filters.');
 }
 $('#filter').oninput=results;
 root.querySelectorAll('select').forEach(s=>s.onchange=results);
 $('#reset-filters').onclick=()=>{root.querySelectorAll('input,select').forEach(field=>field.value='');results();$('#filter').focus()};
 results();
}
function teamList(){
 const teams=data.teams;
 $('#work').innerHTML=toolbar('Teams & IDs',plural(teams.length,'confirmed team')+' · '+plural(spots(),'spot')+' left',
  `<button class="secondary" id="all-print" ${!teams.length?'disabled':''}>${ico('print')}Print all IDs</button>
   <button id="create" ${!spots()?'disabled':''}>${ico('plus')}Add team</button>`)+
  '<section class="panel list-panel" id="directory"></section>';
 $('#create').onclick=createTeam;
 $('#all-print').onclick=e=>busy(e.currentTarget,printAll);
 if(!teams.length){$('#directory').innerHTML=empty('No confirmed teams','Approve a registration request or add a team to issue participant passes.',quick('requests','Review requests'));return}
 directory(teams,{
  placeholder:'Search team or college',noun:'team',columns:['Team','Domain','Brief','Presentation','Actions'],
  states:[['','All statuses'],['waiting','Brief pending'],['released','Brief released'],['received','PPT received'],['missing','PPT missing'],['accepting','Uploads open']],
  matches:(t,s)=>({waiting:!t.released,released:t.released,received:t.filename,missing:!t.filename,accepting:t.uploads})[s],
  search:t=>[t.name,t.college,t.domain],
  row:t=>`<div><h3>${E(t.name)}</h3><small>${E([t.college,plural(t.size,'member')].filter(Boolean).join(' · '))}</small></div>
   <span class="domain">${E(t.domain)}</span>
   <span class="flag ${t.released?'live':''}"><span class="mini">Brief </span>${t.released?'Released':'Pending'}</span>
   ${t.filename?`<button class="link" data-download="${E(t.id)}" title="${E(t.filename)}">${ico('download')}PPT</button>`:'<span class="flag"><span class="mini">PPT </span>Not received</span>'}
   <div class="actions"><button class="secondary" data-open="${E(t.id)}">View IDs</button>
    <button class="icon-btn" aria-label="Manage ${E(t.name)}" data-manage="${E(t.id)}">${ico('more')}</button></div>`
 });
 $('#matches').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const {open,manage,download:file}=btn.dataset,t=teams.find(t=>t.id===(open||manage||file));
  if(!t)return;
  if(manage){teamActions(t);return}
  busy(btn,async()=>{
   if(file)download(await request('download',{id:file},true),t.filename);
   if(open){const team=await request('team',{id:open});if(btn.isConnected){showTeam(team,true);scrollTo(0,0)}}
  });
 };
}
function teamActions(team){
 const id=team.id;
 pop(team.name,`<p>${E(team.domain)} · ${plural(team.size,'member')}</p><div class="action-list">
  <button type="button" class="secondary" id="team-round">${ico('round')}Manage rounds</button>
  <button type="button" class="secondary" id="reset-code">${ico('access')}Reset team code</button>
  <button type="button" class="secondary destructive" id="remove-team">Remove team</button></div>`);
 $('#team-round').onclick=()=>{$('#editor').close();target=id;deskSection('round')};
 $('#reset-code').onclick=()=>pop('Reset team code?',`<p>The current code for <strong>${E(team.name)}</strong> will stop working immediately.</p>
  <button type="submit">Issue new code</button>`,()=>request('reset',{id}));
 $('#remove-team').onclick=()=>pop('Remove team?',`<p>This permanently removes ${E(team.name)}, its registration, ID files, transfer proof, passes, check-ins, meal records and submitted presentation.</p>
  <label>Type the team name to confirm<input name="team" required autocomplete="off"></label>
  <button class="danger" type="submit">Remove team</button>`,async form=>{
   const name=form.team.value;if(name!==team.name)throw Error('Enter the exact team name.');
   await request('cancel',{id,name});target='';return 'Team removed.';
  });
}
async function printAll(){
 const n=route,work=$('#directory');
   const {teams}=await request('allids');
   if(!teams.length||route!==n||!work.isConnected)return;
   document.body.classList.remove("station");
   desk.innerHTML='<div class="spread"><button class="link" id="leave">All teams</button>'+idHeading+'</div><div class="cards"></div>';
   scrollTo(0,0);$('#leave').onclick=run;
   const printBtn=$('#print');printBtn.disabled=true;const box=$('.cards'),renderRoute=route;
   for(const [i,team] of teams.entries()){
    if(route!==renderRoute)return;
    printBtn.textContent='Preparing team '+(i+1)+' of '+teams.length;
    const cards=team.members.map(m=>'<article class="id"><div class="label">Genesis 1.0 · Participant</div><h3>'+E(m.name)+'</h3><p>'+E(team.name)+'<br>'+E(team.domain)+'</p>'+svgFor(m.pass)+'</article>').join('');
    box.insertAdjacentHTML('beforeend',cards);
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
   printBtn.textContent='Print all IDs';printBtn.disabled=false;printBtn.onclick=()=>window.print();
}
const stepNames={payment:'Awaiting proof',submitted:'Verify payment',legacy:'Previous form',confirmed:'Confirmed'};
let confirmedView=false;
async function paymentOptions(){
 const info=await request('bank');
 const f=pop('Payment settings',`<p>₹1,000 per team. Existing requests retain the account shown when their IDs were uploaded. Only new registrations use changes made here.</p>
 <label>Payment instructions<select name="mode">${opts([['demo','Demo · transfers disabled'],['live','Live bank transfer']],info.demo?'demo':'live')}</select></label>
 <fieldset id="bank-fields" class="stack">
 <label>Account holder<input name="holder" maxlength="80" required></label><label>Bank name<input name="bank" maxlength="80" required></label>
 <label>Account number<input name="account" inputmode="numeric" autocomplete="off" required></label>
 <label>Repeat account number<input name="repeat" inputmode="numeric" autocomplete="off" required></label>
 <label>IFSC<input name="ifsc" maxlength="11" required></label>
 <label>To enable real transfers, type LIVE<input name="confirm" required autocomplete="off"></label></fieldset>
 <button type="submit">Save payment settings</button>`,async form=>{
  await request('setBank',Object.fromEntries(new FormData(form)));return 'Payment instructions saved.';
 });
 const mode=f.elements.mode;
 const update=()=>{$('#bank-fields').hidden=$('#bank-fields').disabled=mode.value==='demo'};
 mode.onchange=update;update();
 if(!info.demo)for(const k of ['holder','bank','account','ifsc'])f.elements[k].value=info[k];
}
async function inspectRequest(item){
 const id=item.id,info=await request('inspect',{id}),version=info.version;
 if(!$('#editor')||currentTab!=='requests')return;
 const test=info.demo,confirmed=info.stage==='confirmed',check=info.stage==='submitted';
 const people=info.people||item.names.split('\n').map(name=>({name}));
 const form=pop(test?'Demo registration':'Registration details',`<div><h2>${E(item.name)}</h2><p>${E(item.domain)} · ${E(fmt(item.created))}</p></div>
 <div class="proof-box"><h3>${E(stepNames[info.stage])}${test?' · Demo':''}</h3>
 ${info.utr?`<p>₹1,000 · Account ending ${E(info.account)}</p><p>UTR <strong>${E(info.utr)}</strong></p><button type="button" data-doc="proof" class="link">${ico('download')}Transaction screenshot</button>`:''}
 ${info.correction?'<p>'+E(info.correction)+'</p>':''}
 ${info.stage==='legacy'?'<p>Previous registration form. Contact the lead to arrange re-registration with IDs and payment proof.</p>':''}
 ${confirmed?'<p>'+(test?'Demo passes are excluded from event attendance.':info.mail?'Email status shows acceptance by the mail provider.':'Email delivery is not configured. Members can sign in at /register for their passes.')+'</p>':''}</div>
 ${people.map((p,i)=>`<section class="member-info">
 <strong>${E(p.name)}${i===0?' · Lead':''}</strong><p>${E(p.college||item.college)}</p><p>${E(p.email||item.email)} ${p.phone?' · '+E(p.phone):''}</p>
 ${p.email?`<div class="buttons"><button type="button" class="link" data-doc="${i}">${ico('download')}ID card PDF</button>
 ${p.pass?`<button type="button" class="link" data-pass-index="${i}">${glyph('qr')}Save QR</button>`:''}</div>`:''}
 ${confirmed&&!test?'<small>Email · '+(p.delivery==='accepted'?'Accepted':'Pending')+'</small>':''}</section>`).join('')}
 ${check?`<label class="verify-entry"><input type="checkbox" required>${test?'I understand this is a test. No payment was made.':'I checked all college IDs and matched ₹1,000 and this UTR in the bank statement.'}</label>
 <div class="buttons"><button type="submit">${glyph('check')}${test?'Confirm demo':'Confirm registration'}</button><button type="button" class="secondary" id="return-proof">Request correction</button></div>`:''}
 ${!confirmed?'<button type="button" class="link destructive" id="decline">Decline request</button>':!test&&info.mail&&people.some(p=>p.delivery!=='accepted')?'<button type="submit">Send pending pass emails</button>':''}`,
 async()=>{
  if(confirmed){const result=await request('notify',{id,version});return result.accepted+' of '+people.length+' emails accepted.'}
  const result=await request('approve',{id,version,checked:true});
  return {...result,email:item.email};
 });
 form.querySelectorAll('[data-doc]').forEach(btn=>btn.onclick=async()=>{
  const proof=btn.dataset.doc==='proof',index=proof?'proof':Number(btn.dataset.doc);
  btn.disabled=true;
  try{download(await request('document',{id,index},true),proof?'GENESIS-transfer.'+(info.type==='image/png'?'png':'jpg'):'GENESIS-college-ID-'+(index+1)+'.pdf')}
  catch(e){form.querySelector('.error').textContent=e.message}finally{btn.disabled=false}
 });
 form.querySelectorAll('[data-pass-index]').forEach(btn=>btn.onclick=()=>{
  const p=people[Number(btn.dataset.passIndex)];
  download(new Blob([svgFor(p.pass)],{type:'image/svg+xml'}),'GENESIS-'+p.name+'.svg');
 });
 if(!confirmed)$('#decline').onclick=()=>pop('Decline registration?',`<p>Release the hold and permanently remove the registration and uploaded documents for ${E(item.name)}.</p>
 <label class="verify-entry"><input type="checkbox" required>I have checked for an incoming transfer and resolved any payment with the lead.</label>
 <button class="danger" type="submit">Decline request</button>`,async()=>{
  await request('decline',{id,version,checked:true});return 'Request declined.';
 });
 if(check)$('#return-proof').onclick=()=>pop('Request corrected proof',`<p>This keeps the team’s place and lets the lead replace the proof without paying again.</p>
 <label>Message for the lead<textarea name="note" maxlength="240" required></textarea></label><button type="submit">Return for correction</button>`,async f=>{
  await request('correct',{id,version,note:f.elements.note.value});return 'Correction requested.';
 });
}
async function reviewList(){
 const total=data.applications.length;
 const buttons=demoMode?'':`<button class="secondary" id="past">${confirmedView?'Pending requests':'Confirmed registrations'}</button>${role.isOwner?'<button id="bank-settings">Payment settings</button>':''}`;
 $('#work').innerHTML=toolbar(confirmedView?'Confirmed registrations':'Registration requests',plural(total,'pending request')+' · '+plural(spots(),'spot')+' left',buttons)+
 '<section id="directory" class="panel list-panel"><div class="empty loading-requests" role="status">Loading requests…</div></section>';
 if($('#past'))$('#past').onclick=()=>{confirmedView=!confirmedView;delete filtersByPage.requests;reviewList()};
 if($('#bank-settings'))$('#bank-settings').onclick=e=>busy(e.currentTarget,paymentOptions);
 const root=$('#directory');
 try{
  const {requests}=await request('review',{confirmed:confirmedView});
  if(!root.isConnected)return;
  if(!requests.length){root.innerHTML=empty(confirmedView?'No confirmed registrations':'No pending requests',confirmedView?'Verified registrations will appear here.':'New registrations will appear here for review.',quick('teams','View confirmed teams'));return}
  directory(requests,{
   placeholder:'Team, email or member',noun:'registration',columns:['Team','Domain','Lead email','Status',''],
   states:confirmedView||demoMode?[]:[['','All statuses'],['submitted','Verify payment'],['payment','Awaiting proof'],['legacy','Previous form'],['demo','Demo']],
   matches:(item,s)=>s==='demo'?item.demo:item.stage===s,
   search:r=>[r.name,r.college,r.email,r.names,r.domain],
   row:r=>`<div><h3>${E(r.name)}${r.demo?' · Demo':''}</h3><small>${E(r.college)}</small></div>
    <span class="domain">${E(r.domain)}</span><span>${E(r.email)}</span><small>${E(stepNames[r.stage]||'Pending')}</small>
    <button data-review="${E(r.id)}">${confirmedView?'View':'Review'} ${ico('next')}</button>`
  });
  $('#matches').onclick=e=>{
   const btn=e.target.closest('[data-review]');if(!btn)return;
   const team=requests.find(r=>r.id===btn.dataset.review);
   if(!demoMode)return busy(btn,()=>inspectRequest(team));
   const names=team.names.split('\n');
   pop('Review registration',`<div><h2>${E(team.name)}</h2><p>${E(team.domain)} · ${E(team.college)}</p><small>${E(fmt(team.created))}</small></div>
    <div><strong>Team lead email</strong><p>${E(team.email)}</p></div>
    <div><strong>${plural(names.length,'participant')}</strong><ol>${names.map(n=>'<li>'+E(n)+'</li>').join('')}</ol></div>
    <p>${spots()?'Approval reserves one spot. Copy the private code and share it with the lead.':'All team spots are filled.'}</p>
    <div class="buttons"><button type="submit" ${!spots()?'disabled':''}>${glyph('check')}Approve team</button>
    <button type="button" id="decline" class="secondary destructive">Decline</button></div>`,async()=>{
     const res=await request('approve',{id:team.id});
     return {...res,email:team.email};
    });
   $('#decline').onclick=()=>pop('Decline registration?',`<p>This removes the pending request from <strong>${E(team.name)}</strong>.</p>
    <button class="danger" type="submit">Decline request</button>`,async()=>{
     await request('decline',{id:team.id});return 'Request declined.';
    });
  };
 }catch(e){if(root.isConnected)root.innerHTML=empty('Unable to load requests',e.message)}
}
function rounds(){
 const teams=data.teams;
 $('#work').innerHTML=toolbar('Rounds & PPTs','Manage challenges, deadlines and presentation uploads.',teams.length?quick('teams','View teams'):'');
 if(!teams.length){$('#work').innerHTML+='<section class="panel">'+empty('No confirmed teams','Confirm a team to release a challenge or open submissions.',quick('requests','Review requests'))+'</section>';return}
 const choices=[...teams.map(t=>[t.id,t.name]),...domainList.map(([d])=>[d,'Domain · '+d]),['all','All confirmed teams']];
 if(!choices.some(([id])=>id===target))target=teams[0].id;
 $('#work').insertAdjacentHTML('beforeend',`<div class="panel audience"><label>Apply changes to<select id="target">
   <optgroup label="Groups">${opts(choices.slice(teams.length),target)}</optgroup>
   <optgroup label="Individual teams">${opts(choices.slice(0,teams.length),target)}</optgroup></select></label><div id="targetState" role="status"></div></div>
  <div class="grid round-grid">
   <form id="publish" class="panel"><h2>${ico('file')}Problem statement</h2>
    <label><span class="spread">Challenge brief<small id="brief-count">0 / 8,000</small></span><textarea name="brief" rows="7" maxlength="8000" required placeholder="Enter the problem statement"></textarea></label>
    <small>This replaces the brief on the selected dashboards within 15 seconds.</small><button>${ico('send')}Release brief</button></form>
   <div class="stack">
    <form id="timer" class="panel"><h2>${ico('round')}Round timer</h2>
     <label>Round name<input name="stage" maxlength="80" placeholder="Round 1" required></label>
     <label>Deadline in IST<input name="end" type="datetime-local" required></label>
     <div class="buttons"><button>Start timer</button><button type="button" id="clear" class="secondary">Clear timer</button></div></form>
    <div class="panel stack uploads"><h2>${ico('upload')}PPT uploads</h2><p>Open after Round 1. Uploads stay open until you close them.</p>
     <div class="buttons"><button id="open">Open uploads</button><button id="close" class="secondary">Close uploads</button></div></div>
   </div>
  </div>`);
 $('#publish textarea').oninput=e=>$('#brief-count').textContent=e.target.value.length.toLocaleString('en-IN')+' / 8,000';
 function summary(){
  const match=teams.filter(t=>target==='all'||t.domain===target||t.id===target);
  const first=match[0];
  const progress=match.length===1?
   [first.released?'Brief released':'Brief pending',first.uploads?'Uploads open':'Uploads closed',first.filename?'PPT received':'No PPT yet']:
   [match.filter(t=>t.released).length+' with briefs',match.filter(t=>t.uploads).length+' accepting uploads',plural(match.filter(t=>t.filename).length,'PPT')+' received'];
  $('#targetState').innerHTML='<strong>'+ico('teams')+plural(match.length,'team')+' selected</strong><p>'+progress.join(' · ')+'</p>'+
   (match.length===1&&first.deadline?'<small>'+E(first.stage)+' · '+E(fmt(first.deadline))+'</small>':'');
  $('#work .grid').querySelectorAll('button').forEach(btn=>btn.disabled=!match.length);
 }
 summary();
 $('#target').onchange=e=>{target=e.target.value;summary()};
 function apply(op,body,action){
  const selection=target,label=choices.find(([id])=>id===selection)[1];
  pop(action+'?',`<div><small>Applies to</small><h3>${E(label)}</h3></div>
  ${op==='release'?'<p class="body-preview">'+E(body.brief)+'</p>':body.deadline?'<p>'+E(body.stage)+' · '+E(fmt(body.deadline))+'</p>':''}
  <button type="submit">${E(action)}</button>`,async()=>{
   const res=await request(op,{...body,target:selection});return 'Updated '+plural(res.count,'team dashboard')+'.';
  });
 }
 $('#publish').onsubmit=e=>{e.preventDefault();apply('release',{brief:e.target.brief.value},'Release brief')};
 $('#timer').onsubmit=e=>{e.preventDefault();apply('timer',{deadline:Date.parse(e.target.end.value+':00+05:30'),stage:e.target.stage.value},'Start timer')};
 $('#clear').onclick=()=>apply('timer',{deadline:0},'Clear timer');
 $('#open').onclick=()=>apply('window',{open:true},'Open uploads');
 $('#close').onclick=()=>apply('window',{open:false},'Close uploads');
}
function logbook(){
 const totals=Object.fromEntries(data.logs.map(l=>[l.kind,l.n])),count=figures(data)[1];
 $('#work').innerHTML=toolbar('Attendance & meals',plural(count,'participant')+' · One stamp per person at each station',
  '<button id="export" class="secondary">'+ico('download')+'Download CSV</button>')+
  `<section class="panel list-panel"><div class="table-title"><h2>${glyph('scan')}Stations</h2><small>Recorded / total</small></div>
   ${Object.entries(kinds).map(([kind,name])=>`<div class="service">
    <strong>${E(name)}</strong>${meter(totals[kind]||0,count,kind==='attendance'?0:1)}
    <span>${totals[kind]||0} <small>/ ${count}</small></span>
    <a href="#scan" class="button secondary" data-kind="${kind}" aria-label="Scan for ${E(name)}">${glyph('scan')}Scan</a>
   </div>`).join('')}</section>
   <section class="panel list-panel"><div class="table-title"><h2>${ico('log')}Participant log</h2><button id="load-logs" class="secondary">View log</button></div>
    <div id="directory" hidden></div></section>`;
 desk.querySelectorAll('[data-kind]').forEach(a=>a.onclick=()=>activeKind=a.dataset.kind);
 $('#load-logs').onclick=e=>{
  const btn=e.currentTarget;
  busy(btn,async()=>{
   const rows=await stationRecords();
   if(!btn.isConnected)return;
   btn.remove();$('#directory').hidden=false;
   if(!rows.length){$('#directory').innerHTML=empty('No participants yet');return}
   directory(rows,{
    placeholder:'Find a participant or team',noun:'participant',columns:['Participant','Day 1','Lunch','Snacks','Dinner','Breakfast'],
    stateLabel:'Filter by missing stamp',states:[['','All records'],...Object.entries(kinds).map(([k,v])=>[k,'Missing · '+v])],
    matches:(r,k)=>!r.stamps[k],search:r=>[r.name,r.team,r.domain],
    row:r=>`<div><h3>${E(r.name)}</h3><small>${E(r.team)}</small></div>${Object.entries(kinds).map(([k,label])=>`<span class="flag ${r.stamps[k]?'live':''}" title="${r.stamps[k]?E(fmt(r.stamps[k])):'Not recorded'}"><span class="mini">${E(label)} </span>${r.stamps[k]?E(nowIST(r.stamps[k]).replace(' IST','')):'—'}</span>`).join('')}`
   });
  });
 };
 $('#export').onclick=e=>busy(e.currentTarget,async()=>{
  const rows=await stationRecords();
  const entries=rows.map(r=>[r.team,r.domain,r.name,...Object.keys(kinds).map(k=>r.stamps[k]?fmt(r.stamps[k]):'')]);
  const csv=[['Team','Domain','Participant',...Object.values(kinds)],...entries].map(r=>r.map(s=>'"'+(/^[=+\-@\t\r]/.test(s)?"'":'')+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n');
  download(new Blob(['\uFEFF'+csv],{type:'text/csv'}),'GENESIS-logbook.csv');
 });
}
async function stationRecords(){
 const {rows}=await request('logbook');
 const entries=new Map();
 for(const {pass,team,domain,name,kind,time} of rows){
  if(!entries.has(pass))entries.set(pass,{team,domain,name,stamps:{}});
  if(kind)entries.get(pass).stamps[kind]=time;
 }
 return [...entries.values()];
}

function access(){
 if(!role.isOwner)return;
 const permissions=[['scanner','Scanner only'],['organiser','Organiser']];
 $('#work').innerHTML=toolbar('Staff access','Only the event owner can change permissions.',
  '<button id="add-staff">'+ico('plus')+'Add staff</button>')+`<div class="panel list-panel">
   <div class="table-title"><h2>${ico('access')}Staff accounts</h2><small>${plural(data.staff.length,'account')}</small></div>
   ${data.staff.map((s,i)=>`<div class="service staff-line"><strong>${E(s.email)}</strong>
    <span>${s.permission==='organiser'?'Organiser':'Scanner only'}</span>
    <div class="buttons"><button class="secondary" data-change="${i}">Edit</button>
    <button class="link destructive" data-remove="${i}">Revoke</button></div></div>`).join('')||empty('No staff added','Add a staff member using their sign-in email.')}
   </div><div class="grid"><div class="panel stack"><h2>Scanner only</h2><p>Look up participant passes and record check-ins and meals.</p></div>
    <div class="panel stack"><h2>Organiser</h2><p>All scanner tools, plus event settings, team records, presentations and website updates.</p></div></div>`;
 function editStaff(staff={}){
  const form=pop(staff.email?'Edit permission':'Add staff',`<label>Staff sign-in email<input type="email" name="email" maxlength="254" value="${E(staff.email)}" required ${staff.email?'readonly':''}></label>
   <label>Permission<select name="permission">${opts(permissions,staff.permission)}</select></label>
   <p>Staff also need access to the event site.</p>
   <label class="row" id="grant"><input type="checkbox" name="consent">Allow access to participant data, team files and event settings.</label>
   <button type="submit">Save access</button>`,async f=>{
    await request('staff',{email:f.email.value,permission:f.permission.value});return 'Staff access saved.';
   });
  const update=()=>{form.consent.required=form.permission.value==='organiser';$('#grant').hidden=!form.consent.required};
  form.permission.onchange=update;update();
 }
 $('#add-staff').onclick=()=>editStaff();
 desk.querySelectorAll('[data-change]').forEach(b=>b.onclick=()=>editStaff(data.staff[b.dataset.change]));
 desk.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
  const {email}=data.staff[b.dataset.remove];
  pop('Revoke access?',`<p>${E(email)} will lose access to the event tools.</p><button class="danger" type="submit">Revoke access</button>`,async()=>{
   await request('staff',{email,remove:true});return 'Staff access revoked.';
  });
 });
}
function people(){
 const displayRole=c=>c.name.toLowerCase()==='ajay gowda h'&&/^president$/i.test(c.role)?'Convener':c.role;
 const live=!!data.schedule.crewLive,ready=data.crew.filter(c=>c.active).length;
 const groups=['Core team','Technical','Operations','Media & creative','Faculty','No group'].map(s=>[s,s]);
 const initials=c=>E(c.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase());
 $('#work').innerHTML=toolbar('Crew profiles','Manage the organisers shown on the event website.',
  '<button id="add-profile">'+ico('plus')+'Add organiser</button>')+
  `<div class="panel spread roster"><div><h3 class="visibility ${live&&ready?'live':''}">${live&&ready?'Roster published':'Roster hidden'}</h3>
   <p>${plural(ready,'profile')} included · <a href="/#crew" target="_blank" rel="noopener">View website</a></p></div>
   <button id="reveal" class="secondary" ${!ready&&!live?'disabled':''}>${live?'Hide roster':'Publish roster'}</button></div>
   <section id="directory" class="panel list-panel"></section>`;
 $('#reveal').onclick=()=>pop(live?'Hide crew roster?':'Publish crew roster?',`<p>${live?'The crew section will no longer show the roster.':plural(ready,'profile')+' will appear in Meet the crew.'}</p>
  <button type="submit">${live?'Hide roster':'Publish roster'}</button>`,async()=>{
   await request('roster',{live:!live});return live?'Roster hidden.':'Roster published.';
  });
 function edit(c={name:'',role:'',category:'Core team',active:1}){
  pop(c.id?'Edit profile':'Add organiser',`<input type="hidden" name="id" value="${E(c.id)}">
   <label>Name<input required name="name" maxlength="80" value="${E(c.name)}"></label>
   <label>Role<input required name="role" maxlength="80" value="${E(displayRole(c))}"></label>
   <label>Crew group<select name="category">${opts(groups,c.category)}</select></label>
   <label>Portrait · JPEG, PNG or WebP up to 4 MB<input type="file" name="file" accept="image/jpeg,image/png,image/webp"></label>
   <small>${c.photo?'Leave blank to keep the existing portrait.':'Initials appear until you add a photo.'}</small>
   <label class="row"><input type="checkbox" name="active" value="1" ${c.active?'checked':''}>Include in the published roster</label>
   <button type="submit">Save profile</button>`,async form=>{
    await request('person',new FormData(form));return 'Crew profile saved.';
   });
 }
 $('#add-profile').onclick=()=>edit();
 if(!data.crew.length){$('#directory').innerHTML=empty('No profiles yet');return}
 directory(data.crew,{
  placeholder:'Search name or role',noun:'profile',columns:['Organiser','Group','Roster','Actions'],
  domain:false,states:[['','All groups'],...groups],stateLabel:'Filter by crew group',
  search:c=>[c.name,displayRole(c),c.speciality||'',c.category],matches:(c,s)=>c.category===s,
  row:c=>`<div class="person-line">
   ${c.photo&&c.active&&live?'<img alt="" src="'+(demoMode?'':'/api/portrait?id=')+E(c.photo)+'">':'<span class="initials">'+initials(c)+'</span>'}
   <div><h3>${E(c.name)}</h3><small>${E(displayRole(c))}${c.speciality?'<br>'+E(c.speciality):''}</small></div></div>
   <span>${E(c.category)}</span><span class="visibility ${c.active?'live':''}">${c.active?'Included':'Hidden'}</span>
   <div class="actions">${c.active?'<button class="link" data-code="'+E(c.id)+'">'+ico('download')+'Save QR</button>':''}
    <button class="secondary" data-person="${E(c.id)}">Edit</button></div>`
 });
 $('#matches').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const c=data.crew.find(p=>p.id===(btn.dataset.person||btn.dataset.code));
  if(btn.dataset.person){edit(c);return}
  const svg=makeQR(location.origin+'/?crew='+encodeURIComponent(c.id)+'#crew');
  download(new Blob([svg],{type:'image/svg+xml'}),'GENESIS-crew-'+c.name+'.svg');
 };
}
