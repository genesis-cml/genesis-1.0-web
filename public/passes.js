let timer,teamSig,teamCode='';
function svgFor(pass){
 return makeQR(document.documentElement.dataset.workspace==='demo'?pass:location.origin+'/desk?pass='+pass);
}
function makeQR(value){
 const qr=new PassQR(-1,0);qr.addData(value);qr.make();
 const n=qr.getModuleCount(),dim=n+8;
 let d='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+dim*10+'" height="'+dim*10+'" viewBox="0 0 '+dim+' '+dim+'" role="img" aria-label="Personal GENESIS pass" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#070719" d="'+d+'"/></svg>';
}
function ids(team){
 return team.members.map((m,i)=>'<article class="id"><div class="label">Genesis 1.0 · Participant</div><h3>'+E(m.name)+'</h3><p>'+E(team.name)+'<br>'+E(team.domain)+'</p>'+svgFor(m.pass)+'<small>Scan for attendance and meals</small><div class="row">'+records(m.logs)+'</div><div class="buttons"><button class="link" data-qr="'+i+'">Save QR</button><button class="link" data-show="'+i+'">View pass</button></div></article>').join('');
}
function bindIDs(team){
 desk.querySelectorAll('[data-qr]').forEach(b=>b.onclick=()=>{
  const m=team.members[+b.dataset.qr];
  download(new Blob([svgFor(m.pass)],{type:'image/svg+xml'}),'GENESIS-'+m.name+'.svg');
 });
 desk.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{const pass=team.members[+b.dataset.show].pass;if(document.documentElement.dataset.workspace==='demo')showSamplePass(pass);else location.href='/desk?pass='+pass});
 $('#print').onclick=()=>window.print();
}
const idHeading='<div class="spread item"><h2>Participant IDs</h2><button id="print" class="secondary">Print IDs</button></div>';
function clock(team){
 clearInterval(timer);const offset=team.serverTime-Date.now();
 function tick(){
  const time=Math.max(0,Math.ceil((team.deadline-Date.now()-offset)/1000));
  const e=$('#clock');if(e)e.textContent=time?[Math.floor(time/3600),Math.floor(time/60)%60,time%60].map(s=>String(s).padStart(2,'0')).join(':'):'Round ended';
 }
 if(team.deadline){tick();timer=setInterval(tick,1000)}
}
function sign(team){return JSON.stringify({...team,serverTime:null})}
function showTeam(team,staff=false){
 document.body.classList.add('manage');document.body.classList.remove('station');
 teamSig=sign(team);
 desk.innerHTML='<div class="lead"><div class="spread"><div class="label">'+(staff?(document.documentElement.dataset.workspace==='demo'?'Demo · Organiser view':'Organiser view'):'Team dashboard')+'</div><button class="link" id="leave">'+(staff?'All teams':'Sign out of team')+'</button></div><h1>'+E(team.name)+'</h1><p>'+[team.domain,team.college,team.members.length+(team.members.length===1?' participant':' participants')].filter(Boolean).map(E).join(' · ')+'</p><div class="row">'+team.members.map(m=>'<span class="stamp">'+E(m.name)+'</span>').join('')+'</div><small id="sync" role="status">'+(staff?'':'Last synced '+fmt(Date.now()))+'</small></div>'+
 '<div class="grid"><div class="panel stack"><div class="label">'+(team.released?'Released '+fmt(team.released):'Hackathon day')+'</div><h2>Problem statement</h2><p id="brief">'+E(team.brief||'Your organiser will release the challenge here. Keep this page open for updates.')+'</p>'+
 (team.deadline?'<hr><div class="label">'+E(team.stage)+'</div><div id="clock"></div><small>Ends '+fmt(team.deadline)+'</small>':'')+'</div>'+
 '<div class="panel stack"><div class="label">'+(team.uploads?'Submissions open':'Submissions closed')+'</div><h2>Presentation</h2>'+
 (team.filename?'<p>Received '+fmt(team.uploaded)+'</p><button class="link" id="slides">Download '+E(team.filename)+'</button>':'')+
 (team.uploads&&!staff?'<form id="submit"><label>PowerPoint · PPT or PPTX up to 15 MB<input required name="file" type="file" accept=".ppt,.pptx"></label><button>'+(team.filename?'Replace presentation':'Upload presentation')+'</button></form>':!team.uploads?'<p>Organisers control submissions after Round 1.</p>':'<p>Your team can submit their presentation now.</p>')+
 '</div></div><div style="height:32px"></div>'+idHeading+'<div class="cards">'+ids(team)+'</div>';
 bindIDs(team);clock(team);
 $('#leave').onclick=()=>{if(!staff)saveCode('');run()};
 if($('#slides'))$('#slides').onclick=e=>busy(e.target,async()=>download(await request('download',staff?{id:team.id}:{code:teamCode},true),team.filename));
 if($('#submit'))$('#submit').onsubmit=e=>{
  e.preventDefault();const form=e.target;
  if(team.filename&&!confirm('Replace the current submission for '+team.name+'?'))return;
  busy(form.querySelector('button'),async()=>{
   const body=new FormData(form);body.set('code',teamCode);
   if(body.get('file').size>15*1048576)throw Error('Use a file up to 15 MB.');
   await request('submit',body);status('Presentation received.');await sync(true)
  });
 };
}
