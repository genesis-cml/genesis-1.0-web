// The roster lives only in this tab's memory. Persist pending stamps by
// operator for reload recovery. Re-authorise every replay on the server.
let rosterCache=null,staged=[],replaying=false,operator='',lastSync='',cacheTime=0;
function queueKey(){return 'genesis.stamps.'+operator}
function persistQueue(){
 try{sessionStorage.setItem(queueKey(),JSON.stringify(staged))}
 catch{lastSync='Storage unavailable. Keep this tab open until synced.'}
}
function queueInit(session){
 if(demoMode||!session.operator||operator===session.operator)return;
 operator=session.operator;staged=[];rosterCache=null;lastSync='';
 try{staged=JSON.parse(sessionStorage.getItem(queueKey())||'[]')}catch{}
 if(staged.length)replay();
}
function queueStatus(){
 const label=$('#queue-state');if(!label)return;
 label.textContent=[staged.length?staged.length+' pending · Keep this tab open':'',lastSync,rosterCache?'Roster saved at '+fmt(cacheTime):''].filter(Boolean).join(' · ');
 $('#retry-stamps').hidden=!staged.length;
 $('#retry-stamps').disabled=replaying;
}
async function replay(){
 if(!operator||!staged.length||replaying||!navigator.onLine)return;
 replaying=true;queueStatus();let duplicates=0,count=0;
 const staff=operator;
 try{
  for(const row of staged.slice()){
   if(operator!==staff)break;
   try{
    const result=await request('stamp',{...row,operator:staff});
    if(operator!==staff)break;
    if(result.duplicate)duplicates++;else count++;
    staged=staged.filter(r=>r!==row);persistQueue();
    rosterCache?.set(row.pass,result);
   }catch(e){
    if(e.status===403){rosterCache=null;lastSync='Check scanner access.';return}
    if(e.status===404){lastSync='Revoked pass. Ask the organiser to review.';row.revoked=true;persistQueue();continue}
    break;
   }
  }
  if(count||duplicates)lastSync=count+' synced · '+duplicates+' already recorded';
 }finally{replaying=false;queueStatus()}
}
addEventListener('online',replay);
setInterval(()=>{if(!document.hidden&&staged.length)replay()},18000);
function offlinePerson(pass){
 const saved=rosterCache?.get(pass);
 if(!saved||Date.now()-cacheTime>12*3600000)return null;
 return {...saved,offline:true,logs:[...saved.logs,...staged.filter(r=>r.pass===pass&& !saved.logs.some(l=>l.kind===r.kind)).map(r=>({kind:r.kind,time:r.at,pending:true}))]};
}
async function readPass(pass,kind){
 try{
  if(!demoMode&&!navigator.onLine)throw new TypeError('Offline');
  const data=await request(kind?'stamp':'scan',{pass,kind});
  rosterCache?.set(pass,data);
  return data;
 }catch(e){
  if(e.status===403){rosterCache=null;throw e}
  if(e.status===404){rosterCache?.delete(pass);throw e}
  if(demoMode||!(e instanceof TypeError||e.status===503||e.name==='TimeoutError'))throw e;
  const cached=offlinePerson(pass);
  if(!cached)throw Error('Offline. No saved record for this pass. Reconnect before checking it.');
  if(kind&&!cached.logs.some(l=>l.kind===kind)){
   staged.push({pass,kind,at:Date.now()});persistQueue();
  }
  return offlinePerson(pass);
 }
}
function recoveryUI(){
 if(demoMode||!role.scanner||!$('.handheld'))return;
 $('.handheld').insertAdjacentHTML('beforeend',`<div class="stack backup-panel">
 <small id="queue-state" role="status"></small><button class="secondary" id="retry-stamps" hidden>Sync pending scans</button>
 ${$('#lookup')?'<details><summary>Offline backup</summary><p>Save a roster on this device for up to 12 hours. Keep the tab open. Other stations’ offline scans are checked when you reconnect.</p><button class="secondary" id="keep-roster">Refresh offline roster</button></details>':''}</div>`);
 if($('#keep-roster'))$('#keep-roster').onclick=e=>busy(e.currentTarget,async()=>{
  const data=await request('offlineList');
  rosterCache=new Map(data.rows.map(r=>[r.pass,r]));cacheTime=Date.now();
  lastSync=rosterCache.size+' passes';queueStatus();
 });
 $('#retry-stamps').onclick=()=>replay();
 queueStatus();
}
let role={},media,stopped=0,beat,activePass='',activeKind='attendance';
function parsePass(s){
 s=s.trim();if(/^[a-f0-9]{32}$/i.test(s))return s.toLowerCase();
 try{
  const u=new URL(s);if(u.origin!==location.origin||!['/desk','/desk.html'].includes(u.pathname))return '';
  const val=u.searchParams.get('pass')||'';
  return /^[a-f0-9]{32}$/.test(val)?val:'';
 }catch{return ''}
}
function stopCamera(){stopped++;media?.getTracks().forEach(t=>t.stop());media=null}

drawTheme();
const stationSelect=()=>'<label class="station-choice">Station<select id="mode">'+opts(Object.entries(kinds),activeKind)+'</select></label>';
function scannerPage(content){
 document.body.classList.add('scanning');
 desk.innerHTML='<div class="handheld"><div class="handtop">'+(role.admin?'<a href="#staff">'+glyph('back')+'Organiser desk</a>':brandLink())+
 (demoMode?'<span class="demo-tag">Demo</span>':'')+'<button type="button" class="icon-btn" data-mode></button></div>'+content+'</div>';
 drawTheme();recoveryUI();scrollTo(0,0);
}
function closeCamera(message=''){
 stopCamera();
 const video=$('#screen');
 if(!video)return;
 video.pause();video.srcObject=null;
 $('#frame').classList.remove('reading');
 $('#view-hint').textContent='Align the QR code inside the frame';
 $('#torch').hidden=true;
 $('#camera').disabled=false;
 $('#camera').innerHTML=glyph('camera')+'Start camera';
 scanError(message);
}
function scanError(message){
 const out=$('#scan-error');
 if(out){out.textContent=message;out.hidden=!message}
}
async function camera(){
 if(media){closeCamera();return}
 const token=++stopped,button=$('#camera'),video=$('#screen');
 button.disabled=true;button.textContent='Starting camera…';scanError('');
 try{
  if(!navigator.mediaDevices?.getUserMedia||!window.jsQR)throw Error();
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
  if(token!==stopped){stream.getTracks().forEach(track=>track.stop());return}
  media=stream;video.srcObject=stream;await video.play();
  if(token!==stopped)return;
  $('#frame').classList.add('reading');
  button.innerHTML=glyph('stop')+'Stop camera';button.disabled=false;
  const track=stream.getVideoTracks()[0],torch=$('#torch');
  track.onended=()=>{if(token===stopped)closeCamera('Camera stopped. Restart it or paste the pass link.')};
  if(track.getCapabilities?.().torch){
   torch.hidden=false;torch.setAttribute('aria-pressed','false');
   torch.onclick=async()=>{
    const on=torch.getAttribute('aria-pressed')!=='true';
    try{await track.applyConstraints({advanced:[{torch:on}]});torch.setAttribute('aria-pressed',String(on))}
    catch{if(token===stopped)scanError('The camera light is unavailable.')}
   };
  }
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  function read(){
   if(token!==stopped||!media)return;
   if(video.readyState>=2&&video.videoWidth&&video.videoHeight&&video.clientWidth&&video.clientHeight){
    // Decode the same central crop that the operator sees.
    const scale=Math.max(video.clientWidth/video.videoWidth,video.clientHeight/video.videoHeight);
    const w=video.clientWidth/scale,h=video.clientHeight/scale,f=Math.min(1,850/Math.max(w,h));
    canvas.width=Math.round(w*f);canvas.height=Math.round(h*f);
    ctx.drawImage(video,(video.videoWidth-w)/2,(video.videoHeight-h)/2,w,h,0,0,canvas.width,canvas.height);
    const code=jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
    if(code){
     const pass=parsePass(code.data);
     if(pass){openScan(pass);return}
     $('#view-hint').textContent='Use a GENESIS participant QR code';
    }
   }
   setTimeout(read,115);
  }
  read();
 }catch(e){
  if(token===stopped)closeCamera(e.name==='NotAllowedError'?'Allow camera access in your browser or paste the pass link below.':'Camera unavailable. Paste the pass link below.');
 }
}
function lookup(){
 activePass='';
 scannerPage(`<h1>Scan participant ID</h1>
  ${stationSelect()}
  <section class="panel scan-panel">
   <div id="frame"><video id="screen" autoplay playsinline muted></video>
    <div class="reticle"><i></i><i></i><i></i><i></i>${glyph('qr')}</div>
    <span id="view-hint">Align the QR code inside the frame</span>
   </div>
   <div class="capture"><button id="camera">${glyph('camera')}Start camera</button>
   <button id="torch" class="secondary" aria-label="Camera light" aria-pressed="false" hidden>${glyph('light')}</button></div>
   <p id="scan-error" class="error" role="alert" hidden></p>
  </section>
  <form id="lookup"><label for="pass-entry">Or enter a pass manually</label>
   <div class="lookup-row"><input id="pass-entry" name="pass" placeholder="Pass link or ID" required autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="550">
   <button class="secondary">Look up</button></div></form>
   ${demoMode&&sampleDesk.getPass()?'<button class="link" id="sample-id">Try a sample ID</button>':''}`);
 if($('#sample-id'))$('#sample-id').onclick=()=>openScan(sampleDesk.getPass());
 $('#mode').onchange=e=>activeKind=e.target.value;
 $('#camera').onclick=camera;
 $('#lookup').onsubmit=e=>{
  e.preventDefault();const field=$('#pass-entry'),pass=parsePass(field.value);
  if(!pass){scanError('Enter a GENESIS pass link or 32-character ID.');field.focus();return}
  openScan(pass);
 };
}
async function openScan(pass){
 stopCamera();activePass=pass;
 const current=route;
 scannerPage('<p role="status">Checking participant ID…</p>');
 try{
  const info=await readPass(pass);
  if(current===route&&activePass===pass)showScan(info);
 }catch(e){
  if(current!==route||activePass!==pass)return;
  scannerPage('<section class="panel stack"><h1>Unable to check ID</h1><p role="alert">'+E(e.message)+'</p><button id="again">Try another ID</button></section>');
  $('#again').onclick=lookup;
 }
}
function showScan(person,recorded=''){
 const prev=person.logs.find(l=>l.kind===activeKind),done=recorded===activeKind;
 const result=prev?.pending?'Saved offline · sync pending':person.offline&&!prev?'Offline · confirm locally':prev?(done?'Recorded':'Already recorded'):'Ready to confirm';
 const action=activeKind==='attendance'?'attendance':kinds[activeKind].toLowerCase();
 scannerPage(`<h1>Participant details</h1>${stationSelect()}
  <section class="panel person-check">
   <div class="result ${prev?(done?'saved':'duplicate'):''}" role="status">
    ${glyph(prev?(done?'done':'time'):'qr')}<div><strong>${result}</strong>${prev?'<small>'+E(fmt(prev.time))+'</small>':''}</div>
   </div>
   <div class="identity"><h2>${E(person.name)}</h2><strong>${E(person.team)}</strong><p>${E(person.domain)}</p><p>${E(person.college)}</p></div>
   <p id="scan-error" class="error" role="alert" hidden></p>
   ${prev?'':'<button id="mark">'+glyph('check')+'Confirm '+action+'</button>'}
   <button class="${prev?'':'secondary'}" id="nextCamera">${glyph('scan')}Scan next ID</button>
   <button id="again" class="link">Back to manual entry</button>
  </section>
  <details class="history"><summary>Station history (${person.logs.length}/${Object.keys(kinds).length})</summary>
   ${Object.entries(kinds).map(([k,label])=>{
    const log=person.logs.find(l=>l.kind===k);
    return '<div class="item spread"><strong>'+label+'</strong><small>'+(log?E(fmt(log.time)):'Not recorded')+'</small></div>';
   }).join('')}</details>`);
 $('#again').onclick=()=>{lookup();$('#pass-entry').focus()};
 $('#nextCamera').onclick=()=>{lookup();camera()};
 $('#mode').onchange=e=>{activeKind=e.target.value;showScan(person,recorded);$('#mode').focus({preventScroll:true})};
 if(!prev)$('#mark').onclick=async()=>{
  const pass=activePass,kind=activeKind,current=route,button=$('#mark');
  const controls=desk.querySelectorAll('.person-check button,#mode');
  controls.forEach(el=>el.disabled=true);button.textContent='Recording…';
  try{
   const updated=await readPass(pass,kind);
   if(current===route&&pass===activePass)showScan(updated,updated.duplicate?'':kind);
  }catch(e){
   if(current===route&&pass===activePass){
    controls.forEach(el=>el.disabled=false);button.innerHTML=glyph('check')+'Confirm '+action;
    scanError(e.message);
   }
  }
 };
}

let samplePass='';
function showSamplePass(pass){
 samplePass=pass;
 location.hash='#scan';
}
function exitDemo(){
 try{sessionStorage.removeItem('genesis-demo')}catch{}
 stopCamera();desk.replaceChildren();location.replace(location.pathname);
}
if(demoMode)desk.addEventListener('click',e=>{
 if(e.target.closest('[data-exit]'))exitDemo();
});
async function run(){
 if(demoMode){
  let authorised=false;
  try{authorised=sessionStorage.getItem('genesis-demo')==='1'}catch{}
  if(!authorised){location.replace('/demo'+location.pathname);return}
 }
 const n=++route;
 const initial=document.body.classList.contains('opening');
 const start=performance.now();
 $('#loading-label').textContent=location.hash==='#scan'||typeof overview!=='function'?'Opening scanner…':'Opening organiser desk…';
 document.body.classList.add('opening');
 desk.replaceChildren();
 clearInterval(beat);if(typeof timer!=="undefined")clearInterval(timer);stopCamera();activePass='';status();
 document.body.classList.remove('station','scanning');document.body.classList.add('manage');
 scrollTo(0,0);
 try{
  const session=await request('session');
  if(n!==route)return;
  if(!session.scanner){location.replace('/');return}
  role=session;queueInit(session);
  const admin=role.admin&&typeof overview==='function';
  const page=admin&&location.hash!=='#scan'?'staff':'scan';
  history.replaceState(null,'',location.pathname+location.search+'#'+page);
  document.querySelectorAll('header nav a').forEach(a=>{if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(page==='staff')await overview();
  else{
   document.title='ID scanner · GENESIS 1.0';
   if(demoMode&&samplePass){const pass=samplePass;samplePass='';await openScan(pass)}
   else lookup();
  }
 }catch(e){
  if(n===route){desk.innerHTML=title('GENESIS 1.0','Unable to connect',e.message)+'<button id="retry">Retry</button>';$('#retry').onclick=run}
 }finally{
  if(initial&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const remaining=800-(performance.now()-start);
   if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining));
  }
  if(n===route){document.body.classList.remove('opening');desk.focus({preventScroll:true})}
 }
}
const returnLink=$('header nav a[href="#staff"]');
if(returnLink)returnLink.onclick=e=>{
 if(location.hash==='#staff'){e.preventDefault();run()}
};
addEventListener('hashchange',run);
addEventListener('pagehide',()=>{stopCamera();desk.replaceChildren()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&$('#camera'))closeCamera();
});
run();
