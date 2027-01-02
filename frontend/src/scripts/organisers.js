'use strict';
(()=>{
const $=selector=>document.querySelector(selector);
const desk=$('#desk'),note=$('#notice');
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=escapeHtml;
let installOffer;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installOffer=e});
function installed(){document.documentElement.classList.add('desk-installed');installOffer=null}
if(navigator.standalone)installed();
window.addEventListener('appinstalled',installed);
document.addEventListener('click',async e=>{
 if(!e.target.closest('[data-install]'))return;
 const offer=installOffer;installOffer=null;
 if(offer)try{await offer.prompt();return}catch{}
 $('#install-help').showModal();
});
const receivedAt=t=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(t);
const fmt=t=>receivedAt(t)+' IST';
const opts=(arr,sel)=>arr.map(([v,n])=>'<option value="'+E(v)+'" '+(sel===v?'selected':'')+'>'+E(n)+'</option>').join('');
const icons={
 trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 4-5 5 6"/>',
 redo:'<path d="M9 4 3 10l6 6M3 10h11q7 0 7 10"/>',

 updates:'<path d="M4 9h5l11-5v16L9 15H4zM9 9v6m-4 0 2 6h3l-2-6"/>',
 exit:'<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m5-13 5 5-5 5m5-5H9"/>',
 requests:'<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
 overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 teams:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0m0-15a3.5 3.5 0 0 1 0 6.5m2 3a6 6 0 0 1 4 5.5"/>',
 round:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m0 4v4l3 2m4-9 1.5-1.5"/>',
 log:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9ZM9 13l2 2 4-5"/>',
 people:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5.5 16a3.6 3.6 0 0 1 7 0M15 10h3m-3 4h3"/>',
 access:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2"/>',
 site:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 refresh:'<path d="M20 4v6h-6M4 20v-6h6M5 9a7.9 7.9 0 0 1 15 1m-1 5a7.9 7.9 0 0 1-15-1"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h.01m4 0h.01m4 0h.01"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 out:'<path d="M6 18 18 6M6 6h12v12"/>',
 next:'<path d="m9 6 6 6-6 6"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
 file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const ico=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>';
icons.partners='<path d="m3 6 4-2 5 2 5-2 4 2v10l-4 2-2 2-3-1-2 1-7-5Z"/><path d="m12 6-4 4 2 2 3-2 5 5-1 3m-5-2 3 3"/>';
const symbols={
 scan:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m0-4h18M8 7v2m4-2v2m4-2v2M8 15v2m4-2v2m4-2v2"/>',
 moon:'<path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
};
const glyph=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">'+symbols[k]+'</svg>';
const brandLink=()=>'<a class="wordmark" href="/#home" aria-label="GENESIS 1.0 home"><i></i><i></i></a>';
let dayMode=document.documentElement.dataset.theme==='light';
function drawTheme(){
 $('meta[name="theme-color"]').content=dayMode?'#f7f7f5':'#121216';
 document.documentElement.dataset.theme=dayMode?'light':'dark';
 document.querySelectorAll('[data-mode]').forEach(button=>{
  button.title='Switch to '+(dayMode?'dark':'light')+' theme';
  button.setAttribute('aria-label',button.title);
  button.innerHTML=glyph(dayMode?'moon':'sun');
  button.onclick=()=>{
   dayMode=!dayMode;drawTheme();
   try{localStorage.setItem('genesis-theme',dayMode?'light':'dark')}catch{}
  };
 });
}
drawTheme();
// A small railway vignette, drawn in the event palette.
function railway(){
 const cars=[0,1,2,3].map(i=>`<g transform="translate(${i*77},0)">
  <path d="M1 16V5Q1 1 6 1h64q5 0 5 5v10Z" fill="var(--car)" stroke="var(--rail)"/>
  <path d="M2 13h72M4 18h9m50 0h9" stroke="var(--rail)" stroke-width="2"/>
  ${Array.from({length:8},(_,j)=>`<rect x="${5+j*8.5}" y="5" width="6" rx=".8" height="5.5" fill="var(--lit)" opacity="${(j+i)%6===0?.42:.98}"/>`).join('')}
 </g>`).join('');
 return `<svg class="railway" viewBox="0 0 560 144" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset=".78" stop-color="var(--glow)"/></linearGradient></defs>
  <path fill="url(#sky)" d="M0 0h560v144H0z"/>
  <path class="stars" d="M177 14h.2m51 4h.1m36-6h.1m32 17h.1m26-6h.1m39-7h.1m64-7h.1m30 2h.1m11 16h.1m42-11h.1m-15 31h.1m-189-3h.1" stroke="#f9eeff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
  <path class="stars" d="m443 8-58 28 10-3z" fill="#f6e5ff" opacity=".8"/>
  <circle class="moon" cx="402" cy="70" r="43" fill="var(--sun)"/>
  <path d="M143 39h110m63 11h55m76-17h86M389 59h94M205 29h21" fill="none" stroke="var(--sun)" opacity=".5"/>
  <path d="m0 93 72-34 43 13 94-45 51 29 14-3 36 19 42-7 42 18 34-13 32 4 100-51v121H0Z" fill="var(--hill)" opacity=".65"/>
  <path d="m0 110 90-21 41 7 100-35 93 31 45-15 76 11 92-41 23 5v92H0Z" fill="var(--hill)"/>
  <path d="M0 113q70-40 190 2t230-4q77-31 140-33v66H0" fill="var(--ridge)"/>
  <g stroke="var(--rail)" fill="none" opacity=".9">
  <path d="M60 62q67 18 134 0 67 18 134 0 67 18 134 0 67 18 134 0M48 72h512" stroke-width=".8"/>
  ${[60,194,328,462].map(x=>`<path d="M${x} 104V52m-5 10h21l-16 10" stroke-width="1.6"/>`).join('')}
  <path stroke-width="5" d="M0 105h560M130 106v40m94-40v40m94-40v40m94-40v40m94-40v40"/>
  <path stroke-width="1.4" d="M0 113h560M0 99h560${Array.from({length:26},(_,i)=>'M'+i*22+' 106l11 7 11-7').join('')}"/>
  </g><g transform="translate(168,84)" class="rail-cars">${cars}</g>
  <path fill="var(--rail)" d="M0 144V97l112 33 51 14zm415 0 48-12 16-2 51-15 30-5v34Z"/>
 </svg>`;
}

addEventListener('storage',event=>{
 if(event.key==='genesis-theme'){dayMode=event.newValue==='light';drawTheme()}
});

const nowIST=ms=>new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(ms)+' IST';
const plural=(n,s)=>n+' '+s+(n===1?'':'s');
const meter=(n,total,i=0)=>`<span aria-hidden="true" class="track tone-${i}"><i style="width:${total?Math.min(n/total*100,100):0}%"></i></span>`;
const empty=(title,desc='',other='')=>`<div class="empty"><h3>${E(title)}</h3>${desc?'<p>'+E(desc)+'</p>':''}${other}</div>`;
const toolbar=(title,caption,actions='')=>`<div class="subheading"><div><h1>${E(title)}</h1><p>${E(caption)}</p></div><div class="buttons">${actions}</div></div>`;
function menuState(open){
 $('#station').classList.toggle('expanded',open);
 $('#sections').setAttribute('aria-expanded',open);
 $('.workspace').inert=open;
 if(open)$('#side-menu [aria-pressed=true]').focus();
}

const roles={technical:'Technical',registration:'Registration',partners:'Partners'};
const screens={activity:'Activity log',overview:'Overview',registrations:'Registration requests',partners:'Partner enquiries',access:'Member access'};
const domains=['Software Development','AI & ML','Cybersecurity'];
const wideScreen=matchMedia('(min-width:961px)');
let data,beat,offset=0,toast,revision=0,currentTab='overview',queryTimer;
let filters={};

function status(message='',error=false){
 clearTimeout(toast);note.textContent=message;note.className=error?'error':'';note.hidden=!message;
 if(message)toast=setTimeout(()=>{note.hidden=true},error?5500:3000);
}
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
async function request(body){
 const response=await fetch('/api/organisers',{method:'POST',cache:'no-store',
  headers:{'Content-Type':'application/json','X-Genesis':'desk'},
  body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 if(!response.ok){
  const result=await response.json().catch(()=>({}));
  throw Object.assign(Error(result.error||'Unable to load records. Please try again.'),{status:response.status});
 }
 const type=response.headers.get('Content-Type')||'';
 if(body.op==='export'||body.op==='receipt'){
  if(!type.includes(body.op==='export'?'spreadsheetml':'octet-stream'))throw Error('Download unavailable.');
  return response.blob();
 }
 if(!type.includes('application/json'))throw Error('The organiser API is unavailable.');
 const result=await response.json();
 if(result.actor&&body.op!=='overview'&&data&&result.actor!==data.actor){
  throw Object.assign(Error('Your Google account changed. Sign in again.'),{status:401});
 }
 return result;
}
function clearDesk(){
 revision++;clearInterval(beat);clearTimeout(queryTimer);status();
 $('#editor')?.close();desk.replaceChildren();
 data=null;filters={};currentTab='overview';
 document.body.className='manage opening';
 document.title='Organiser Desk · GENESIS 1.0';
}
function entry(error){
 clearDesk();
 const auth=error.status===401||error.status===403;
 desk.append($('#entry').content.cloneNode(true));
 document.body.className='entry';
 $('#entry-scene').innerHTML=railway();
 $('#entry-message').textContent=error.status===401?'Sign in with the Google account registered for event operations.':error.message;
 $('#signin').hidden=!auth;
 $('#leave').hidden=error.status!==403;
 if(error.status===403)$('#signin span').textContent='Switch Google account';
 $('#retry').hidden=auth;$('#retry').onclick=openDesk;
 drawTheme();
}
function report(error){
 if([401,403].includes(error.status)){entry(error);return}
 if($('#editor')?.open)$('#editor .error').textContent=error.message;
 else status(error.message,true);
}
async function busy(button,task){
 if(button.disabled)return;
 button.disabled=true;button.setAttribute('aria-busy','true');
 try{await task()}catch(error){if(button.isConnected)report(error)}
 finally{button.disabled=false;button.removeAttribute('aria-busy')}
}
function setTitle(){
 const short={registrations:'Registrations',partners:'Partners',access:'Access'};
 $('#section-name').textContent=(!wideScreen.matches&&short[currentTab])||screens[currentTab];
 document.title=screens[currentTab]+' · GENESIS Organiser Desk';
}
wideScreen.addEventListener('change',()=>{if($('#station')){menuState(false);setTitle()}});
const widthKey='genesis.organiser.sidebar';
let preferredWidth=0;
try{preferredWidth=Number(localStorage.getItem(widthKey))||0}catch{}
function sizeSidebar(){
 const handle=$('#resize-side');
 if(!handle)return;
 const station=$('#station');
 if(!wideScreen.matches){station.style.removeProperty('--rail');return}
 const max=Math.min(384,Math.max(246,document.documentElement.clientWidth-710));
 const width=Math.round(Math.min(max,Math.max(204,preferredWidth||(innerWidth<=1170?231:246))));
 station.style.setProperty('--rail',width+'px');
 handle.setAttribute('aria-valuemax',max);
 handle.setAttribute('aria-valuenow',width);
 handle.setAttribute('aria-valuetext',width+' pixels');
}
window.addEventListener('resize',sizeSidebar);
function bindSidebar(){
 const handle=$('#resize-side');
 sizeSidebar();
 const current=()=>Number(handle.getAttribute('aria-valuenow'));
 const maximum=()=>Number(handle.getAttribute('aria-valuemax'));
 const resize=width=>{
  preferredWidth=Math.max(204,Math.min(maximum(),width));
  if(Math.round(preferredWidth)!==current())sizeSidebar();
 };
 const remember=()=>{
  try{localStorage.setItem(widthKey,String(preferredWidth))}catch{}
 };
 let offsetX=0;
 handle.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  offsetX=e.clientX-current();
  handle.setPointerCapture(e.pointerId);
  handle.classList.add('dragging');
 };
 handle.onpointermove=e=>{
  if(!handle.hasPointerCapture(e.pointerId)||!wideScreen.matches)return;
  resize(e.clientX-offsetX);
 };
 handle.onlostpointercapture=()=>{handle.classList.remove('dragging');remember()};
 handle.onkeydown=e=>{
  const width=current();
  const next={ArrowLeft:width-8,ArrowRight:width+8,Home:204,End:maximum()};
  if(!Object.hasOwn(next,e.key))return;
  e.preventDefault();
  resize(next[e.key]);remember();
 };
 handle.ondblclick=()=>{preferredWidth=0;sizeSidebar();remember()};
}
function shell(d){
 const technical=d.sections.includes('access');
 const tabs=(id,icon,title,count=0)=>`<button data-view="${id}" aria-pressed="false">${ico(icon)}${title}${count?' <b>'+E(count)+'</b>':''}</button>`;
 const later=(icon,title)=>`<button disabled title="Unavailable in v1">${ico(icon)}${title}</button>`;
 const links=`<div class="side-heading">Event</div>${tabs('overview','overview','Overview')}
  ${d.summary.registrations?tabs('registrations','requests','Registrations',d.summary.registrations.submitted):''}
  ${d.summary.partners?tabs('partners','partners','Partner enquiries',d.summary.partners.total):''}
  ${technical?`${later('teams','Teams & IDs')}<div class="side-heading">Operations</div>
    ${later('round','Rounds & PPTs')}${later('log','Attendance & meals')}
    <div class="side-heading">Management</div>${tabs('access','access','Member access')}${d.isOwner?tabs('activity','log','Activity log'):''}`:''}`;
 document.body.className='manage station';
  desk.innerHTML=`<div id="station">
  <div class="veil"></div>
  <aside class="side" id="side-menu">
   <div class="brand-row">${brandLink()}<button class="icon-btn" id="close-side" aria-label="Close menu">${ico('close')}</button></div>
   <nav aria-label="Organiser tools">${links}</nav>
   <div class="side-end">
    <a href="/register" class="viewsite" target="_blank" rel="noopener">${ico('requests')}Registration${ico('out')}</a>
    <a href="/desk" class="viewsite" target="_blank" rel="noopener">${ico('teams')}Team dashboard${ico('out')}</a>
    <a href="/#home" class="viewsite" target="_blank" rel="noopener">${ico('site')}Event website${ico('out')}</a>
    <div class="role-line">
     ${ico('user')}
     <div><strong>${E(d.name||(d.isOwner?'Event owner':roles[d.role]))}</strong><small>${E(d.actor)}</small></div>
     <a class="button secondary" data-exit href="/auth/logout?return_to=/organisers">${ico('exit')}Sign out</a>
    </div>
   </div>
  </aside>
  <div id="resize-side" role="separator" tabindex="0" aria-orientation="vertical"
   aria-label="Sidebar width" aria-controls="side-menu" aria-valuemin="204"
   title="Drag to resize or double-click to reset"></div>
  <div class="workspace">
   <div class="worktop"><div class="crumb">
    <button class="icon-btn" id="sections" aria-label="Open menu" aria-controls="side-menu" aria-expanded="false">${ico('menu')}</button>
    <span>Organiser desk</span>${ico('next')}<strong id="section-name"></strong>
   </div><div class="tools">
    <span id="updated">Updated ${nowIST(d.serverTime)}</span>
    <button class="icon-btn" aria-label="Refresh data" title="Refresh data" id="refresh">${ico('refresh')}</button>
    <button class="icon-btn" data-mode></button>
    <button type="button" class="install-pill" data-install>${ico('download')}Get the app</button>

    ${technical?'<button class="button" disabled title="Unavailable in v1">'+glyph('scan')+'Scan ID</button>':''}
   </div></div>
   <div id="work" tabindex="-1"></div>
  </div>
  <dialog id="editor" aria-labelledby="editor-heading"></dialog>
 </div>`;
 bindSidebar();
 drawTheme();
 const close=()=>{menuState(false);$('#sections').focus()};
 $('#sections').onclick=()=>menuState(true);
 $('#close-side').onclick=$('.veil').onclick=close;
 $('#station').onkeydown=e=>{if(e.key==='Escape'&&$('#station').classList.contains('expanded'))close()};

 $('#station').onclick=e=>{
  const jump=e.target.closest('[data-jump],[data-view]');
  if(jump){
   const {jump:view,view:tab,domain,state,interest}=jump.dataset;
   show(view||tab,{domain,state,interest});
  }
 };
 $('#refresh').onclick=e=>busy(e.currentTarget,()=>refresh());
}
async function activityScreen(){
 if(!data.isOwner)return;
 const stamp=revision,work=$('#work');
 work.innerHTML=toolbar('Activity log','Owner only · Latest 30 organiser actions')+'<section id="activity-feed" class="panel list-panel" aria-label="Recent activity">'+loadHint+'</section>';
 const root=$('#activity-feed');
 const labels={
  'open registration':'Opened registration','close registration':'Closed registration',
  'publish update':'Published or edited an update','hide update':'Saved a hidden update','delete update':'Deleted an update',
  rename:'Changed display name',revoke:'Revoked staff access',confirm:'Confirmed registration',
  rejectReceipt:'Requested new payment proof',removeRegistration:'Removed registration',restoreRegistration:'Restored registration',
  deleteRemoved:'Deleted archived record',viewTeamCode:'Viewed or copied team code',deskEmail:'Sent an email',
  downloadProof:'Downloaded payment proof',export:'Exported records',retry:'Retried confirmation email'
 };
 try{
  const {items}=await request({op:'activity',section:'access'});
  if(stamp!==revision||!root.isConnected)return;
  root.innerHTML=items.map(row=>{
   const action=labels[row.action]||row.action.replace(/^grant /,'Granted access · ').replace(/^edit /,'Changed access · ');
   const subject=/^[a-f0-9]{32}$/.test(row.subject)?'Record unavailable':row.subject;
   const icon=/delete|remove|revoke/i.test(row.action)?'trash':'log';
   return `<article class="activity-item">${ico(icon)}<div><h3>${E(action)}</h3><p>${E(subject)}</p><small>${E(row.actor)}</small></div><time>${E(fmt(row.created))}</time></article>`;
  }).join('')||empty('No organiser activity yet','New actions will appear here.');
 }catch(err){if(stamp===revision)listError(err,root)}
}
function show(view,options={},reset=true){
 if(!data||!(view==='overview'||(view==='activity'&&data.isOwner)||data.sections.includes(view)))return;
 clearInterval(beat);clearTimeout(queryTimer);revision++;
 if(reset){status();filters={q:'',page:1,...options}}
 currentTab=view;
 menuState(false);setTitle();
 desk.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 const work=$('#work');
 if(view==='overview')summaryScreen();
 else if(view==='activity')activityScreen();
 else if(view==='access')staffScreen();
 else directory(view);
 if(reset){scrollTo(0,0);work.focus({preventScroll:true})}
}
async function refresh(message='Event data refreshed.'){
 const stamp=revision;
 const fresh=await request({op:'overview'});
 if(stamp!==revision)return;
 const changed=data?.actor!==fresh.actor||data?.role!==fresh.role;
 const view=changed?'overview':currentTab;
 data=fresh;offset=data.serverTime-Date.now();
 shell(data);show(view,{},changed);
 status(message);
}
async function openDesk(launch=false){
 clearDesk();
 const stamp=revision;
 // Run the first logo cycle alongside authentication. Retries stay immediate.
 const intro=launch===true&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  ? new Promise(resolve=>setTimeout(resolve,Math.max(0,1700-($(".ignite").getAnimations?.()[0]?.currentTime || 0))))
  : null;
 let fresh,error;
 try{fresh=await request({op:'overview'})}catch(err){error=err}
 if(intro)await intro;
 if(stamp!==revision)return;
 if(error){entry(error);return}
 data=fresh;offset=data.serverTime-Date.now();
 shell(data);show('overview');
}
function clockFace(){
 const {label,units}=EventTime.count(EventTime.initial,Date.now()+offset);
 if(!$('#t-minus'))return;
 $('#t-minus').textContent=label;
 $('#count-val').textContent=units.map((value,i)=>value+'dhms'[i]).join(' ');
}


function deleteUpdate(item){
   pop('Delete event update?',`<p class="body-preview">${E(item.message)}</p><p>This removes the update from the website and organiser desk.</p>
    <button type="submit" class="danger">${ico('trash')}Delete update</button>`,async()=>{
     await request({op:'deleteUpdate',section:'access',id:item.id,updated:item.updated});
     return 'Event update deleted.';
    });
}

function editUpdate(update={}){
 const form=pop(update.id?'Edit event update':'Add event update',`
  <label>Banner message<textarea name="message" maxlength="180" required rows="3" placeholder="Write a short event announcement">${E(update.message)}</textarea></label>
  <label class="verify-entry"><input type="checkbox" name="publish" ${update.active===0?'':'checked'}>Show on the event website</label>
  <button type="submit">Publish update</button>
  ${update.id?`<button type="button" class="link destructive" id="delete-bulletin">${ico('trash')}Delete update</button>`:''}`,async f=>{
   const publish=f.elements.publish.checked;
   await request({section:'access',op:'saveUpdate',id:update.id,updated:update.updated,message:f.elements.message.value.trim(),publish});
   return publish?'Update published on the event website.':'Update saved and hidden from the website.';
  });
 const label=()=>form.querySelector('[type=submit]').textContent=form.elements.publish.checked?'Publish update':'Save hidden update';
 if(update.id)form.querySelector('#delete-bulletin').onclick=()=>deleteUpdate(update);
 form.elements.publish.onchange=label;
 label();
}

function summaryScreen(){
 const p=EventTime.initial,{registrations:r,partners:b}=data.summary;
 const stats=[];
 if(r){
  stats.push(['Confirmed teams','teams',r.confirmed,'confirmed'],['Participants','people',r.participants,'confirmed'],
   ['Awaiting review','log',r.submitted,'submitted']);
  if(!b)stats.push(['Awaiting proof','requests',r.payment,'payment']);
 }
 if(b)stats.push(['Partner enquiries','partners',b.total,'partners']);
 const figures=stats.map(([label,icon,n,state],i)=>`<button data-jump="${state==='partners'?'partners':'registrations'}" data-state="${state}">
   <span>${ico(icon)}${r&&i===0?'<span class="team-label">Confirmed teams</span>':label}</span>
   <strong>${n}${r&&i===0?'<small> / '+r.cap+'</small>':''}</strong>${ico('out')}</button>`).join('');
 const control=r?`<section class="panel list-panel">
   <div class="table-title"><div><h2>Team registration <span class="availability ${r.open?'is-open':''}">${r.open?'Open':'Closed'}</span></h2>
    <small>${E(location.host)}</small></div>
    ${data.sections.includes('access')?`<button class="secondary" id="registration-toggle">${r.open?'Close':'Open'} registration</button>`:''}
   </div></section>`:'';
 const queue=r?`<div class="summary-panels">
   <section class="panel queue">
    <h2>${ico('requests')}Registration requests</h2>
    <div class="pending"><strong>${r.submitted}</strong>awaiting review</div>
    <p>${r.submitted?'Oldest request · '+E(fmt(r.oldest)):'No requests awaiting review.'}</p>
    <div class="buttons"><button data-jump="registrations" data-state="submitted">Review requests ${ico('arrow')}</button>
     <button class="link" data-jump="registrations">All registrations</button></div>
   </section>
   <section class="panel breakdown"><div class="spread"><h2>${ico('teams')}Teams by domain</h2><small>${plural(r.available,'spot')} left</small></div>
    ${domains.map((domain,i)=>{
     const n=r.domains[domain]||0;
     return `<button data-jump="registrations" data-state="confirmed" data-domain="${E(domain)}"><span>${E(domain)}</span><strong>${n}</strong>${meter(n,r.confirmed,i)}</button>`;
    }).join('')}
   </section>
  </div>`:'';
 const recent=b?`<section class="panel list-panel">
   <div class="table-title"><h2>${ico('partners')}Latest partner enquiries</h2>
    <button class="secondary" data-jump="partners">View all ${ico('arrow')}</button></div>
   ${b.recent.map(x=>`<div class="bulletin"><div class="wording">${E(x.org)}<small>${E(fmt(x.created))}</small></div>
    <span class="visibility">${E(x.interest)}</span>
    <div class="buttons"><button class="link" data-enquiry="${E(x.id)}">View ${ico('next')}</button></div></div>`).join('')||
   empty('No partner enquiries yet','New messages from the partnership form will appear here.')}
  </section>`:'';
 const interests=!r&&b.interests.length?`<section class="panel breakdown"><h2>${ico('partners')}Enquiries by interest</h2>
   ${b.interests.map(({interest,n},i)=>`<button data-jump="partners" data-interest="${E(interest)}"><span>${E(interest)}</span><strong>${n}</strong>${meter(n,b.total,i%3)}</button>`).join('')}
   </section>`:'';
 const updates=data.summary.updates;
 const banner=updates?`<section class="panel list-panel">
   <div class="table-title"><h2>${ico('updates')}Event updates</h2>
    <button id="add-update">${ico('plus')}Add update</button></div>
   ${updates.map((item,i)=>`<div class="bulletin">
    <div class="wording">${E(item.message)}${item.updated?'<small>'+E(fmt(item.updated))+'</small>':''}</div>
    <span class="visibility">${item.active?'Published':'Hidden'}</span>
    <div class="buttons"><button class="link" data-update="${i}">Edit</button><button class="link destructive" title="Delete update" aria-label="Delete update" data-delete-update="${i}">${ico('trash')}Delete</button></div>
   </div>`).join('')}
  </section>`:'';
 $('#work').innerHTML=`
    ${data.summary.storageWarning?'<p class="panel" role="status">'+E(data.summary.storageWarning)+'</p>':''}
    <section class="event-strip">
   ${railway()}
   <div class="event-copy"><div class="title-line"><h1>GENESIS 1.0</h1></div>
    <div class="date-line">${ico('calendar')}${E(EventTime.dates(p))}<span>${E(EventTime.time(p))}</span></div>
    <div class="count-line"><span id="t-minus"></span><strong id="count-val"></strong></div>
   </div>
  </section>

  <section class="figures panel${r?'':' single'}" aria-label="Event totals">${figures}</section>
  ${control}${queue}${recent}${banner}${interests}`;
 const toggle=$('#registration-toggle');
 if(toggle)toggle.onclick=()=>{
  const action=r.open?'Close':'Open';
  pop(action+' registration?',`<p>Site: <strong>${E(location.host)}</strong></p>
   <p>${r.open?'New teams will be blocked. Existing teams can still sign in and finish payment.':'New teams can register until all places are filled or you close registration.'}</p>
   <button type="submit">${action} registration</button>`,async()=>{
    await request({section:'access',op:'setRegistrationOpen',open:!r.open,revision:r.revision});
    return r.open?'Registration closed.':'Registration opened.';
   });
 };
 if(updates){
  for(const btn of desk.querySelectorAll('[data-delete-update]'))btn.onclick=()=>deleteUpdate(updates[btn.dataset.deleteUpdate]);
  $('#add-update').onclick=()=>editUpdate();
  for(const btn of desk.querySelectorAll('[data-update]'))btn.onclick=()=>editUpdate(updates[btn.dataset.update]);
 }
 for(const btn of desk.querySelectorAll('[data-enquiry]'))btn.onclick=()=>busy(btn,async()=>{
  const result=await request({op:'list',section:'partners',id:btn.dataset.enquiry});
  if(!btn.isConnected)return;
  if(!result.items.length)throw Error('Enquiry unavailable. Refresh the desk.');
  inspectPartner(result.items[0]);
 });
 clockFace();beat=setInterval(clockFace,1000);
}


function badge(x){
 const state=x.correction?'correction':x.stage;
 return `<span class="stage-badge state-${state}">${x.correction?'Reupload requested':E(stages[x.stage])}</span>`;
}
const stages={submitted:'For review',payment:'Awaiting proof',confirmed:'Confirmed'};
const loadHint='<div class="empty loading-requests" role="status">Loading records…</div>';
function listError(err,root){
 if(!root.isConnected)return;
 if([401,403].includes(err.status)){entry(err);return}
 root.innerHTML=empty('Unable to load records',err.message,'<button class="link">Try again</button>');
 root.querySelector('button').onclick=()=>show(currentTab,{},false);
}
function proofFilename(team,ext,used=new Set()){
 // Keep codes, payment numbers and internal keys out of downloaded filenames.
 const cleaned=String(team||'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _-]+/gu,' ').trim().replace(/\s+/g,'-');
 const stem='GENESIS-'+(Array.from(cleaned).slice(0,48).join('')||'team')+'-payment-proof';
 let filename=stem+'.'+ext;
 for(let n=2;used.has(filename.toLowerCase());n++)filename=stem+' ('+n+').'+ext;
 used.add(filename.toLowerCase());
 return filename;
}
async function downloadScreenshots(button){
 const label=button.innerHTML;
 let saved=0;
 try{
  const parent=await window.showDirectoryPicker({mode:'readwrite'});
  const {items,totals}=await request({op:'list',section:'registrations',directory:true});
  const receipts=items.filter(x=>x.hasReceipt);
  if(items.length!==totals.registrations||receipts.length!==totals.submitted+totals.confirmed)
   throw Error('The registration list changed or a screenshot is missing. Refresh and retry.');
  if(!receipts.length)return status('No screenshots to download.');
  const folder=await parent.getDirectoryHandle('GENESIS-'+crypto.randomUUID(),{create:true});
  const filenames=new Set();
  for(const row of receipts){
   if(!button.isConnected)throw Error('Download interrupted.');
   button.textContent='Saving '+(saved+1)+' of '+receipts.length;
   const blob=await request({op:'receipt',section:'registrations',id:row.id});
   const ext=new Uint8Array(await blob.slice(0,1).arrayBuffer())[0]===137?'png':'jpg';
   const file=await folder.getFileHandle(proofFilename(row.name,ext,filenames),{create:true});
   const writer=await file.createWritable();
   try{await writer.write(blob);await writer.close()}
   catch(error){await writer.abort().catch(()=>{});throw error}
   saved++;
  }
  status('Saved '+saved+' screenshots. Verify the images before deleting any records.');
 }catch(error){
  if(error.name!=='AbortError'||saved)throw Error('Saved '+saved+' screenshots. '+error.message);
 }finally{button.innerHTML=label}
}
async function removedRegistrations(button,before){
 await busy(button,async()=>{
  const {items,next}=await request({op:'removed',section:'registrations',before});
  if(!button.isConnected)return;
  const records=items.map((x,i)=>`<section class="member-info archive-card">
   <h3>${E(x.team)}</h3>
   <p>Lead · ${E(x.lead)}</p><p>${E(x.email)} · ${E(x.phone)}</p>
   <p>Stage at removal · ${E(stages[x.stage])}</p>
   <small>Removed by ${E(x.removedBy)} · ${E(fmt(x.removedAt))}</small>
   <div class="archive-actions">
    ${x.restorable?`<button type="button" class="secondary" data-restore="${i}" aria-label="Restore ${E(x.team)}">Restore</button>`:'<small>Older record · Team details unavailable for restore</small>'}
    <button type="button" class="link destructive" data-delete-removed="${i}" aria-label="Delete record for ${E(x.team)}">Delete</button></div>
  </section>`).join('');
  const form=pop('Removed registrations',(records||'<p>No registrations have been removed.</p>')+
   (next?'<button type="button" class="secondary" id="older-records">Older records</button>':''));
  if(next)form.querySelector('#older-records').onclick=e=>removedRegistrations(e.currentTarget,next);
  for(const restore of form.querySelectorAll('[data-restore]')){
   restore.onclick=()=>{
    const item=items[restore.dataset.restore];
    const outcome=item.stage==='confirmed'?'The team will be confirmed again with its original code. No emails will be resent.':
     item.stage==='submitted'?'The lead must upload a new proof before review.':'The lead can continue from the payment step.';
    pop('Restore registration?',`<p>Restore <strong>${E(item.team)}</strong> for ${E(item.email)}? This uses one team place.</p>
     <p>${outcome} Removed screenshots cannot be recovered.</p>
     <div class="removal-actions"><button type="button" class="secondary" id="cancel-restore">Cancel</button>
     <button type="submit">Restore registration</button></div>`,async()=>{
      const result=await request({op:'restoreRegistration',section:'registrations',id:item.id,confirmed:true});
      return 'Registration restored · '+stages[result.stage];
     });
    $('#cancel-restore').onclick=e=>removedRegistrations(e.currentTarget,before);
    $('#cancel-restore').focus({preventScroll:true});
   };
  }
  for(const button of form.querySelectorAll('[data-delete-removed]')){
   button.onclick=()=>{
    const item=items[button.dataset.deleteRemoved];
    pop('Delete removed registration?',`<p>Permanently delete the record for <strong>${E(item.team)}</strong> removed on ${E(fmt(item.removedAt))}? This permanently disables restoration. Any new registration will stay active.</p>
     <button type="submit" class="danger">Delete record</button>
     <button type="button" class="secondary" id="cancel-delete">Cancel</button>`,async()=>{
      await request({op:'deleteRemoved',section:'registrations',id:item.id,confirmed:true});
      return 'Removed registration record deleted.';
     },()=>removedRegistrations($('#removed'),before));
    $('#cancel-delete').onclick=e=>removedRegistrations(e.currentTarget,before);
   };
  }
 });
}
function directory(section){
 const partner=section==='partners',r=data.summary.registrations,b=data.summary.partners;
 const noun=partner?'enquiry':'registration';
 const title=partner?'Partner enquiries':'Registrations';
 const caption=partner?'View contact details and proposed contributions. Newest enquiries appear first.':
  plural(r.submitted,'request')+' awaiting review · '+plural(r.available,'spot')+' left';
 const columns=partner?['Organisation','Interest','Contact email','Received','']:['Team','Domain','Lead email','Status','Team code',''];
 const placeholder=partner?'Search enquiries':'Team, code, email or member';
 const choices=partner?[['','All interests'],...b.interests.map(row=>[row.interest,row.interest])]:[['','All statuses'],...Object.entries(stages)];
 const style=partner?'partners':'requests';
 $('#work').innerHTML=toolbar(title,caption,`${partner?'':'<button class="secondary" id="removed">'+ico('trash')+'Removed registrations</button>'}${!partner&&window.showDirectoryPicker?'<button class="secondary" id="screenshots">'+ico('image')+'Save screenshots</button>':''}<button id="export" title="Download all ${title.toLowerCase()}">${ico('download')}Export to Excel</button>`)+
 `<section id="directory" class="panel list-panel">
   <div class="filters">
    <label>${ico('search')}<input id="filter" type="search" maxlength="160" placeholder="${placeholder}" aria-label="${placeholder}" value="${E(filters.q)}"></label>
    ${partner?'':`<select id="by-domain" aria-label="Filter by domain">${opts([['','All domains'],...domains.map(d=>[d,d])],filters.domain)}</select>`}
    <select id="by-state" aria-label="Filter by ${partner?'interest':'status'}">${opts(choices,partner?filters.interest:filters.state)}</select>
   </div>
   <div class="matches-head"><small id="result-count" role="status"></small><button class="link" id="reset-filters">Clear filters</button></div>
   <div class="column-labels listing ${style}">${columns.map(c=>'<span>'+c+'</span>').join('')}</div>
   <div id="matches">${loadHint}</div>
   <div id="pager" class="spread" hidden><button class="secondary" id="prev">Previous</button><small id="page"></small><button class="secondary" id="next">Next</button></div>
  </section>`;
 const root=$('#matches'),stamp=revision;
 let serial=0,teams;
 if(!partner)$('#removed').onclick=e=>removedRegistrations(e.currentTarget);
 const save=$('#screenshots');
 if(save)save.onclick=()=>busy(save,()=>downloadScreenshots(save));
 $('#export').onclick=e=>busy(e.currentTarget,async()=>{
  const blob=await request({op:'export',section});
  if(stamp===revision)download(blob,'GENESIS-'+section+'-'+new Date().toISOString().slice(0,10)+'.xlsx');
 });
 const rowFor=x=>partner?
  `<div><h3>${E(x.org)}</h3><small>${E(x.name)}</small></div>
   <span class="domain">${E(x.interest)}</span><span>${E(x.email)}</span><small class="received-time">${E(receivedAt(x.created))}</small>`:
  `<div><h3>${E(x.name)}</h3><small>${E(x.people[0]?.college)}</small></div>
   <span class="domain">${E(x.domain)}</span><span>${E(x.people[0]?.email)}</span>
   ${badge(x)}${codeCell(x)}`;
 function render(rows,count,limit){
  const pages=Math.max(1,Math.ceil(count/limit));
  if(filters.page>pages){filters.page=pages;results();return}
  $('#result-count').textContent=count+' '+(count===1?noun:partner?'enquiries':'registrations');
  root.innerHTML=rows.map((x,i)=>`<article class="listing ${style}">${rowFor(x)}
    <button data-review="${i}">${x.stage==='submitted'?'Review':'View'} ${ico('next')}</button></article>`).join('')||
   ($('#reset-filters').hidden?empty(partner?'No partner enquiries yet':'No registrations yet','New submissions will appear here.'):
    empty('No matches','Try another search or clear the filters.'));
  root.onclick=e=>{
   const action=e.target.closest('[data-code]');
   if(action)return useCode(action,rows[Number(action.closest('article').querySelector('[data-review]').dataset.review)]);
   const btn=e.target.closest('[data-review]');
   if(!btn)return;
   const inspect=partner?inspectPartner:inspectRequest;
   inspect(rows[Number(btn.dataset.review)]);
  };
  $('#pager').hidden=pages<=1;$('#prev').disabled=filters.page<=1;$('#next').disabled=filters.page>=pages;
  $('#page').textContent='Page '+filters.page+' of '+pages;
 }
 function readFields(){
  filters.q=$('#filter').value;
  filters.domain=$('#by-domain')?.value||'';
  filters[partner?'interest':'state']=$('#by-state').value;
  $('#reset-filters').hidden=!filters.q.trim()&&!filters.domain&&!$('#by-state').value;
 }
 async function results(){
  const id=++serial;
  readFields();
  try{
   if(partner){
    const result=await request({op:'list',section,q:filters.q.trim(),interest:filters.interest,page:filters.page});
    if(stamp===revision&&id===serial)render(result.items,result.totals.partners,result.limit);
   }else{
    if(!teams)return;
    const q=filters.q.trim().toLowerCase();
    const raw=q.replace(/^gen-/,'');
    const full=/^(sd|cs|aiml)-[0-9]{2,}$/.test(q)?q.toUpperCase():/^[0-9a-f]{16}$/.test(raw)?'GEN-'+raw.toUpperCase():null;
    const digest=full?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(full))),n=>n.toString(16).padStart(2,'0')).join(''):null;
    if(stamp!==revision||id!==serial)return;
    const matching=teams.filter(x=>(!filters.state||x.stage===filters.state)&&(!filters.domain||x.domain===filters.domain)&&
     (!q||(digest&&x.codeHash===digest)||(x.codeTail&&raw===x.codeTail.toLowerCase())||[x.name,x.domain,...x.people.flatMap(p=>[p.name,p.college,p.email,p.phone])].join(' ').toLowerCase().includes(q)));
    const from=(filters.page-1)*12;
    render(matching.slice(from,from+12),matching.length,12);
   }
  }catch(error){if(stamp===revision&&id===serial)listError(error,root)}
 }
 $('#filter').oninput=()=>{
  clearTimeout(queryTimer);serial++;filters.page=1;readFields();
  if(partner)queryTimer=setTimeout(results,200);
  else results();
 };
 for(const field of desk.querySelectorAll('#directory select'))field.onchange=()=>{
  clearTimeout(queryTimer);filters.page=1;results();
 };
 $('#reset-filters').onclick=()=>{
  clearTimeout(queryTimer);
  desk.querySelectorAll('#directory input,#directory select').forEach(field=>field.value='');
  filters.page=1;results();$('#filter').focus();
 };
 for(const [id,step] of [['prev',-1],['next',1]])$('#'+id).onclick=()=>{
  clearTimeout(queryTimer);filters.page+=step;
  $('#prev').disabled=$('#next').disabled=true;
  results();$('#directory').scrollIntoView({block:'start'});
 };
 readFields();
 if(partner)results();
 else request({op:'list',section,directory:true}).then(result=>{
  if(stamp!==revision)return;
  teams=result.items;results();
 }).catch(err=>listError(err,root));
}

function pop(heading,body,save,afterSave){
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
  const controls=Array.from(modal.querySelectorAll('button:enabled'));
  form.dataset.saving='1';controls.forEach(b=>b.disabled=true);
  form.querySelector('.error').textContent='';
  try{
   const actor=data.actor;
   const message=await save(form);
   if(message===false)return;
   if(!modal.isConnected)return;
   modal.close();
   try{await refresh(message)}
   catch(error){
    if([401,403].includes(error.status))entry(error);
    else{status(message+' Refresh to see the latest data.');show(currentTab,{},false)}
   }
   if(data?.actor===actor&&currentTab==='registrations'&&!$('#editor').open)afterSave?.(message);
  }catch(error){if(modal.isConnected)report(error)}
  finally{delete form.dataset.saving;controls.forEach(b=>b.disabled=false)}
 };
 modal.showModal();modal.scrollTop=0;
 return form;
}
function composer(to,message=''){
 return `<div class="reply-panel"><label>Reply to ${E(to)}<textarea name="message" maxlength="3000" rows="5" required placeholder="Write your response…">${E(message)}</textarea></label>
  <small>${data.live?'From genesis.cml@gat.ac.in':'Email preview · No email will be sent.'}</small>
  <button type="submit">${ico('requests')}${data.live?'Send email':'Preview email'}</button></div>`;
}
function sendReply(target,to){
 return async f=>{
  const message=f.elements.message.value.trim();
  if(!message)throw Error('Enter your response.');
  if(!data.live){
   const panel=f.querySelector('.reply-panel');
   let preview=panel.querySelector('output');
   if(!preview){preview=document.createElement('output');preview.className='body-preview';panel.append(preview)}
   preview.textContent='To '+to+'\n\n'+message+(target.section==='registrations'?'\n\nSign in with your team lead account and resubmit payment proof at '+location.origin+'/register':'');
   preview.scrollIntoView({block:'nearest'});
   return false;
  }
  const result=await request({...target,op:'reply',message});
  if(result.delivery!=='accepted')throw Error('Email delivery unconfirmed. Check mail settings and retry.');
  return 'Email accepted for delivery.';
 };
}
function inspectPartner(x){
 pop('Partner enquiry',`<div><h2>${E(x.org)}</h2><p>${E(x.interest)}</p><small>${E(fmt(x.created))}</small></div>
   <section class="member-info"><strong>${E(x.name)}</strong>
   ${x.phone?`<p><a href="tel:${E(x.phone.replace(/[^\d+]/g,''))}">${E(x.phone)}</a></p>`:''}</section>
   ${x.offer?`<div><h3>Proposed contribution</h3><p>${E(x.offer)}</p></div>`:''}
   <div><h3>Message</h3><p class="body-preview">${E(x.message)}</p></div>
   ${composer(x.email)}`,sendReply({section:'partners',id:x.id},x.email));
}
function maskedCode(x){return x.codePrefix?x.codePrefix+'-••':'•••• '+x.codeTail}
function codeCell(x){
 if(!x.codeTail&&!x.codePrefix)return '<span class="code-empty">—</span>';
 return `<div class="team-code"><code>${E(maskedCode(x))}</code><div><button type="button" class="link" data-code="show">Reveal</button><button type="button" class="link" data-code="copy">Copy</button></div><small role="status"></small></div>`;
}
async function useCode(btn,x){
 const box=btn.closest('.team-code'),value=box.querySelector('code'),msg=box.querySelector('small');
 const reveal=box.querySelector('[data-code=show]');
 const mask=()=>{clearTimeout(box.timer);value.textContent=maskedCode(x);reveal.textContent='Reveal';msg.textContent=''};
 if(btn===reveal&&reveal.textContent==='Hide'){mask();return}
 const buttons=box.querySelectorAll('button');
 buttons.forEach(b=>b.disabled=true);
 try{
  const result=await request({op:'teamCode',section:'registrations',id:x.id});
  if(!box.isConnected)return;
  if(!result.code)throw Error('Code unavailable.');
  msg.textContent='';
  if(btn!==reveal){
   try{await navigator.clipboard.writeText(result.code);msg.textContent='Copied';return}
   catch{msg.textContent='Select the code to copy.'}
  }
  value.textContent=result.code;reveal.textContent='Hide';
 }catch(err){mask();report(err)}
 finally{
  buttons.forEach(b=>b.disabled=false);
  clearTimeout(box.timer);box.timer=setTimeout(mask,20000);
 }
}
async function reloadRegistration(x,button){
 const stamp=revision;
 const result=await request({op:'list',section:'registrations',directory:true});
 if(stamp!==revision||!button.isConnected)return;
 const latest=result.items.find(item=>item.id===x.id);
 if(!latest){$('#editor').close();await refresh('Registration no longer available.');return}
 inspectRequest(latest);
}
function inspectRequest(x){
 const target={section:'registrations',id:x.id,revision:x.revision};
 const approve=x.stage==='submitted'&&x.hasReceipt;
 const retry=x.stage==='confirmed'&&data.live&&x.people.some(p=>['failed','preview'].includes(p.delivery));
 const delivery={preview:'Preview only · not sent',pending:'Queued',sending:'Sending',accepted:'Accepted by provider',failed:'Delivery failed'};
 const explanation=data.live?'Each member will be emailed a team code and dashboard link.':'Email preview is on. Confirmation won’t send any emails.';
 const form=pop('Registration details',`<div><h2>${E(x.name)}</h2><p>${E(x.domain)} · ${E(fmt(x.created))}</p></div>
  <div class="proof-box">${badge(x)}
   ${x.reference?`<p>UTR/RRN Number · <strong>${E(x.reference)}</strong></p>`:''}
   <p>₹1,000 per team · Demo bank transfer</p>
   ${x.submitted?`<small>Submitted ${E(fmt(x.submitted))}</small>`:''}
   ${x.confirmed?`<small>Confirmed ${E(fmt(x.confirmed))}</small>`:''}
   ${x.codeTail||x.codePrefix?'<h3>Team code</h3>'+codeCell(x):''}
   ${x.correction?`<div class="correction-note"><strong>Requested correction</strong><p>${E(x.correction)}</p></div><button type="button" class="secondary" id="email-lead">${ico('requests')}Email team lead</button>`:''}
   ${x.hasReceipt?`<button type="button" id="proof" class="link">${ico('download')}Download screenshot</button>`:x.stage==='confirmed'?'<p>The payment screenshot is no longer stored.</p>':'<p>Waiting for the team lead to upload a screenshot.</p>'}
  </div>
  <div class="roster-cards"><h3>Participants · ${x.people.length}</h3>${x.people.map((p,i)=>`<section class="member-info">
   <strong>${E(p.name)}${i===0?' · Lead':''}</strong><p>${E(p.college)}</p>
   <p>${E(p.email)}</p><p>${E(p.phone)}</p>
   ${p.delivery?`<small>Email · ${E(delivery[p.delivery]||p.delivery)}${p.error?' · '+E(p.error):''}</small>`:''}
  </section>`).join('')}
  </div>
  ${approve?`<p>${explanation}</p>
   <label class="verify-entry"><input type="checkbox" required>I have reviewed the team details and demo screenshot.</label>
   <button type="submit">${glyph('check')}Confirm registration</button>
   <button type="button" class="secondary" id="reject-proof">${ico('redo')}Request reupload</button>`:''}
  ${['payment','submitted','confirmed'].includes(x.stage)?'<button type="button" class="link destructive" id="remove-request">'+ico('trash')+'Remove registration</button>':''}
  ${retry?'<button type="submit">Send outstanding emails</button>':''}`,async()=>{
   if(!approve&&!retry)throw Error('There is no action available.');
   await request({op:approve?'confirm':'retry',...target});
   return approve?'Registration confirmed.':'Email queue updated.';
  });
 form.querySelectorAll('[data-code]').forEach(btn=>btn.onclick=()=>useCode(btn,x));
 const emailButton=form.querySelector('#email-lead');
 const lead=x.people[0].email;
 if(emailButton)emailButton.onclick=()=>pop('Email team lead',composer(lead,x.correction)+'<small>The registration link is included automatically.</small>',sendReply(target,lead));
 const reject=form.querySelector('#reject-proof');
 if(reject)reject.onclick=()=>{
  pop('Request a new payment proof',`<p><strong>${E(x.name)}</strong> keeps its place. The old screenshot and UTR/RRN will be removed. The lead can sign in and resubmit even after registration closes.</p>
   <label>Message to ${E(lead)}<textarea name="reason" rows="5" required maxlength="300" placeholder="Explain what to correct in the UTR/RRN or screenshot."></textarea></label>
   <small>This message appears on the Payment step. ${data.live?'We’ll email it with a link to continue registration.':'Email preview is on. No email will be sent.'}</small>
   <button type="submit">${ico('redo')}${data.live?'Return to Payment and email lead':'Return to Payment'}</button>`,async f=>{
    const reason=f.elements.reason.value.trim();
    if(!reason)throw Error('Enter the correction needed.');
    let result;
    try{result=await request({...target,op:'rejectReceipt',reason,notify:true})}
    catch(error){
     if(error.status===409&&f.isConnected&&!f.querySelector('[data-reload]')){
      const reload=document.createElement('button');
      reload.type='button';reload.className='secondary';reload.dataset.reload='';
      reload.textContent='Reload team details';
      reload.onclick=()=>busy(reload,()=>reloadRegistration(x,reload));
      f.querySelector('[type=submit]').hidden=true;
      f.append(reload);
     }
     throw error;
    }
    return 'Returned to Payment. '+(result.delivery==='accepted'?'Email accepted for delivery.':result.delivery==='preview'?'Preview mode. No email sent.':'Email unconfirmed. Reopen this team and use Email team lead to retry.')+(result.cleanupPending?' Screenshot cleanup pending.':'');
   });
 };
 const remove=form.querySelector('#remove-request');
 if(remove)remove.onclick=()=>{
  const approved=x.stage==='confirmed';
  const reviewForm=pop(approved?'Remove confirmed registration?':'Remove registration?',`<p>This will remove <strong>${E(x.name)}</strong>${x.hasReceipt?' and their screenshot':''} and free one place. You can restore the team from Removed registrations while the encrypted record is available and a place is free. Deleted screenshots cannot be restored.</p>
   ${approved?'<p class="removal-warning">The team code will be inactive until the registration is restored. Queued confirmation emails will be cancelled. Emails already sent cannot be recalled.</p>':''}
   <label class="verify-entry"><input id="confirm-removal" type="checkbox" required>Yes, remove this ${approved?'confirmed ':''}registration.</label>
   <div class="removal-actions">
    <button type="button" class="secondary" id="keep-team">Cancel</button>
    <button class="danger" type="submit" id="final-remove" disabled>Remove registration</button>
   </div>`,async()=>{
    const result=await request({...target,op:'removeRegistration',confirmed:true,removeConfirmed:approved});
    return 'Registration removed. One place released.'+(result.cleanupPending?' Screenshot cleanup pending.':'');
   });
  const check=reviewForm.querySelector('#confirm-removal');
  const submit=reviewForm.querySelector('#final-remove');
  const cancel=reviewForm.querySelector('#keep-team');
  check.onchange=()=>{submit.disabled=!check.checked};
  cancel.onclick=()=>inspectRequest(x);
  cancel.focus({preventScroll:true});
 };
 const proof=form.querySelector('#proof');
 if(proof)proof.onclick=()=>busy(proof,async()=>{
  const blob=await request({op:'receipt',section:'registrations',id:x.id});
  const png=new Uint8Array(await blob.slice(0,1).arrayBuffer())[0]===137;
  if(proof.isConnected)download(blob,proofFilename(x.name,png?'png':'jpg'));
 });
}


const permissions=[['registration','Registration only'],['partners','Partners only'],['technical','Technical · Full access']];
function editStaff(person={}){
 const editing=!!person.email,self=person.email===data.actor;
 const form=pop(editing?'Edit member':'Add member',`
   <label>Full name<input name="fullName" maxlength="80" value="${E(person.name)}" required autocomplete="off"></label>
   <label>Google account email
   <input type="email" name="email" maxlength="254" value="${E(person.email)}" required ${editing?'readonly':''} autocomplete="off"></label>
   ${self?`<label>Role<input readonly value="${data.isOwner?'Event owner':'Technical · Full access'}"></label>`:`
    <label>Role<select name="role">${opts(permissions,person.role)}</select></label>
    ${editing?'':'<p>Share the private organiser link with this person. They must sign in with the Google account above.</p>'}
    <label class="verify-entry" id="grant"><input type="checkbox" name="consent">Allow this account to manage members and access both directories.</label>`}
   <button type="submit">${editing?'Save changes':'Add member'}</button>`,async f=>{
    const fields=f.elements;
    const name=fields.fullName.value.trim();
    if(!name)throw Error('Enter a name.');
    if(self)await request({op:'renameSelf',section:'access',name});
    else await request({op:editing?'editMember':'grant',section:'access',name,role:fields.role.value,email:fields.email.value.trim()});
    return editing?'Member updated.':'Member added.';
   });
 if(self)return;
 const update=()=>{
  const full=form.elements.role.value==='technical'&&person.role!=='technical';
  form.elements.consent.required=full;$('#grant').hidden=!full;
 };
 form.elements.role.onchange=update;update();
}
async function staffScreen(){
 const stamp=revision;
 $('#work').innerHTML=toolbar('Member access','Members with technical access can add accounts and change permissions.',
  '<button id="add-staff" disabled>'+ico('plus')+'Add member</button>')+'<div class="panel list-panel" id="staff-list">'+loadHint+'</div>'+
  `<div class="grid permissions">
    <section class="panel stack"><h2>${ico('requests')}Registration only</h2><p>Review screenshots, confirm teams, remove or restore registrations and export registration data.</p></section>
    <section class="panel stack"><h2>${ico('partners')}Partners only</h2><p>View partnership enquiries, contact partners and export enquiry data.</p></section>
    <section class="panel stack"><h2>${ico('access')}Technical</h2><p>Publish event updates, manage member access and work with both directories.</p></section></div>`;
 const root=$('#staff-list');
 try{
  const result=await request({op:'list',section:'access'});
  if(stamp!==revision)return;
  const accounts=[{email:result.owner,name:result.ownerName,role:'technical'},...result.items];
  root.innerHTML=`<div class="table-title"><h2>${ico('access')}Member accounts</h2><small>${plural(accounts.length,'account')}</small></div>
   ${accounts.map(({email,role,name},i)=>`<div class="service staff-line"><strong>${E(name||email)}${name?`<small>${E(email)}</small>`:''}</strong>
    <span>${email===result.owner?'Event owner':E(permissions.find(p=>p[0]===role)?.[1])}</span>
    <div class="buttons">${email===data.actor?'<small>You</small>':''}
     ${email===result.owner&&email!==data.actor?ico('access'):`<button class="secondary" data-change="${i}">Edit</button>`}
     ${email!==result.owner&&email!==data.actor?`<button class="link destructive" data-remove="${i}">Delete</button>`:''}</div></div>`).join('')}`;
  $('#add-staff').disabled=false;$('#add-staff').onclick=()=>editStaff();
  root.querySelectorAll('[data-change]').forEach(b=>b.onclick=()=>editStaff(accounts[b.dataset.change]));
  root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
   const {email}=accounts[b.dataset.remove];
   pop('Delete member?',`<p>${E(email)} will lose access to the organiser desk.</p><button class="danger" type="submit">Delete member</button>`,async()=>{
    await request({op:'revoke',section:'access',email});return 'Member deleted.';
   });
  });
 }catch(error){listError(error,root)}
}

// Drop private views from the back/forward cache and recheck permissions on return.
addEventListener('pagehide',clearDesk);
addEventListener('pageshow',e=>{if(e.persisted)openDesk()});
document.addEventListener('visibilitychange',async()=>{
 if(document.hidden||!data)return;
 const stamp=revision;
 try{
  const needsOverview=currentTab==='overview'&&!$('#editor')?.open&&!$('#station').classList.contains('expanded');
  const latest=await request({op:needsOverview?'overview':'session'});
  if(stamp!==revision)return;
  if(latest.actor!==data.actor||latest.role!==data.role){openDesk();return}
  if(needsOverview&&currentTab==='overview'&&!$('#editor')?.open&&!$('#station').classList.contains('expanded')){
   data=latest;offset=data.serverTime-Date.now();shell(data);show('overview',{},false);
  }
 }catch(error){if(stamp===revision)report(error)}
});
openDesk(true);
})();

