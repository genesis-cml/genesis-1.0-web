// Public programme only. Rendering this panel never requires a team record.
function boardMarkup(){
 return `<aside class="programme" aria-labelledby="event-name">
   <div class="board-text">
    <div class="board-header"><span>Event information</span><time id="local-time" aria-label="Local time in Bengaluru"></time></div>
    <h2 id="event-name"><img width="680" height="152" src="/genesis-title.svg" alt="GENESIS 1.0"></h2>
    <div class="event-line">${icon('calendar')}<span id="event-date">${EventTime.dates(EventTime.initial)}</span></div>
    <div class="event-line">${icon('place')}<a target="_blank" rel="noopener" href="https://maps.app.goo.gl/ZxiKZDX2ZfqTRvaz6">Global Academy of Technology, Bengaluru</a></div>
    <div class="board-header board-top"><h3>Latest updates</h3><div class="paging" hidden>
     <button id="prev-post" aria-label="Previous updates"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button>
     <button id="next-post" aria-label="Next updates"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button>
    </div></div>
    <ul id="event-posts" aria-live="polite"><li>Checking for updates…</li></ul>
   </div>
   ${railwayEtching()}
 </aside>`;
}
function railwayEtching(){
 const windows=Array.from({length:5},(_,i)=>`<rect x="${39+14*i}" y="7" width="10" height="9" rx="1.4"/>`).join('');
 const city=Array.from({length:35},(_,i)=>{
  const h=6+((i*17+i*i*9)%32);
  return `<path d="M${i*18} 108v-${h}h14v${h}m-9-4v-${h-4}"/>`;
 }).join('');
 return `<svg class="bridge-art" aria-hidden="true" viewBox="0 0 610 160" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <pattern id="truss" width="64" height="22" patternUnits="userSpaceOnUse"><path d="M0 0L16 22 32 0 48 22 64 0M0 3H64M0 19H64" stroke="#8d769a" stroke-width="1.3"/></pattern>
   <g id="tower" fill="none" stroke="#b69cba" stroke-width="1.4"><path d="M0 108V43h4v65M0 50l41 7H2m3 19 16-19M12 51v6M37 56v7"/></g>
   <g id="coach" stroke="#e9d9df" stroke-width="1.2" fill="#40344f">
    <path d="M0 29V6Q0 1 6 1h128q5 0 5 5v23zm8-28v-3h42v3m42 0v-3h36v3M0 20h139m-139 4h139M17 29V6h14v23M109 29V6h14v23M24 6v23M116 6v23"/>
    <g fill="#ffd1a1" stroke="none">${windows}<path d="M4 7h8v9H4zm124 0h8v9h-8z"/></g>
    <g fill="#1f182f" stroke="#b4a4c6"><path d="M10 30h24v4H10zm95 0h24v4h-24z"/><circle cx="14" cy="34" r="2.5"/><circle cx="30" cy="34" r="2.5"/><circle cx="109" cy="34" r="2.5"/><circle cx="125" cy="34" r="2.5"/></g>
   </g>
  </defs>
  <g class="twilight"><circle cx="478" cy="63" r="60" fill="#ffe5bb" opacity=".06"/><circle cx="478" cy="63" r="42" fill="#ffe5bb" opacity=".1"/></g>
  <circle cx="478" cy="63" r="32" fill="#ffdaaa"/>
  <g stroke="#695778" stroke-width="1.5"><path d="M0 61l49-22 16-13 35 24 31-8 32 10 11-5 65 27 49-17 29 9 93-27 31 21 74-19 21 12 32-26 47 15"/>
   <path d="M0 71l70-18 38 14 13-6 61 19 20-1 67 11 86-35 19 4 16-6 68 10 43-15 30 8 85-27V116H0Z" fill="#352a48"/>
   ${city}</g>
  <path d="M-20 43Q33 55 122 48T302 48T482 48T662 48M-20 61H632" stroke="#b69cba"/>
  <g><use href="#tower" x="84"/><use href="#tower" x="264"/><use href="#tower" x="444"/></g>
  <g class="commuter"><g transform="translate(0 72)"><path d="M0 14L-34 24H0Z" fill="#ffda99" opacity=".22"/><use href="#coach"/><use href="#coach" x="144"/><use href="#coach" x="288"/><path d="M40 1l13-6-15-6h29M328 1l13-6-15-6h29" stroke="#f7e4e8" fill="none"/></g></g>
  <path fill="url(#truss)" d="M0 110H610V132H0Z"/>
  <path stroke="#9e8cab" stroke-width="2.5" d="M0 109H610M0 132H610"/>
  <path fill="#4b3e5c" d="M50 133h56l-15 9v18H65v-18zm195 0h56l-15 9v18h-26v-18zm195 0h56l-15 9v18h-26v-18z"/>
 </svg>`;
}
let programmeLoop;
function followProgramme(){
 clearInterval(programmeLoop);
 const list=$('#event-posts'),clockFace=$('#local-time');
 const formatter=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false});
 let notices=[],page=0,offset=0,requesting=false,updatedAt=0,loaded=false;
 function draw(){
  const subset=notices.slice(page*3,page*3+3);
  list.innerHTML=subset.length?subset.map(n=>`<li>${E(n.message)}</li>`).join(''):'<li>No updates yet.</li>';
  $('.paging').hidden=notices.length<=3;
  $('#prev-post').disabled=page===0;$('#next-post').disabled=(page+1)*3>=notices.length;
 }
 $('#prev-post').onclick=()=>{if(page){page--;draw()}};
 $('#next-post').onclick=()=>{if((page+1)*3<notices.length){page++;draw()}};
 async function refresh(){
  if(document.hidden||!list.isConnected||requesting)return;
  clockFace.textContent=formatter.format(Date.now()+offset)+' IST';
  if(Date.now()-updatedAt<25000)return;
  updatedAt=Date.now();requesting=true;
  try{
   const data=await request('programme');
   if(!list.isConnected)return;
   offset=data.serverTime-(updatedAt+Date.now())/2;
   const s=data.schedule;
   $('#event-date').textContent=EventTime.dates(s)+(s.startTime?' · '+EventTime.time(s):'');
   if(!loaded||JSON.stringify(data.notices)!==JSON.stringify(notices)){
    notices=data.notices;page=0;draw();loaded=true;
   }
  }catch{
   if(!loaded)list.innerHTML='<li>Updates unavailable. Reconnecting…</li>';
  }finally{requesting=false}
 }
 refresh();programmeLoop=setInterval(refresh,5000);
}
