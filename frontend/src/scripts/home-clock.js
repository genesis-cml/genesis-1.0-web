// Display only the month. Keep the exact schedule for the countdown.
const HomeClock=(()=>{
 const el=s=>document.querySelector(s);
 const label=(selector,value)=>document.querySelectorAll(selector).forEach(n=>{if(n.textContent!==value)n.textContent=value});
 let dates=EventTime.initial,offset=0;
 function tick(){
  const {label:when,units}=EventTime.count(dates,Date.now()+offset);
  label('#rail-when',when);
  label('#arrival-title',units.length?'Arriving soon':when==='Event concluded'?'Until next time':'Welcome aboard');
  const clock=el('#rail-clock');
  clock.hidden=!units.length;
  if(units.length){
   clock.querySelectorAll('b').forEach((part,i)=>{
    if(part.textContent!==units[i])part.textContent=units[i];
   });
   clock.classList.toggle('wide',units[0].length>2);
   clock.setAttribute('aria-label',units.map((unit,i)=>Number(unit)+' '+['day','hour','minute','second'][i]+(Number(unit)===1?'':'s')).join(', '));
   clock.dateTime='P'+units[0]+'DT'+units[1]+'H'+units[2]+'M'+units[3]+'S';
  }
 }
 // All calendar formats use the same event. Never carry private query
 // parameters or fragments from an invitation into a calendar entry.
 const title='GENESIS 1.0 · National hackathon';
 const venue='Global Academy of Technology, Ideal Homes Township, RR Nagar, Bengaluru, Karnataka 560098';
 const website=location.origin+'/';
 const details='24-hour national hackathon at Global Academy of Technology, Bengaluru.\nEvent details and registration: '+website;
 const basic=value=>value.replace(/[-:]/g,'');
 const utc=ms=>new Date(ms).toISOString().slice(0,19)+'Z';
 function eventRange(){
  const {startDate,endDate,startTime}=dates;
  const nextDay=new Date(Date.parse(endDate+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  // All-day ends are exclusive. Use the same IST time on the closing
  // date, or a full 24 hours when only the start date was announced.
  if(!startTime)return {start:startDate,end:nextDay,allDay:true};
  const instant=day=>utc(Date.parse(day+'T'+startTime+':00+05:30'));
  return {start:instant(startDate),end:instant(startDate===endDate?nextDay:endDate),allDay:false};
 }
 function google({start,end}){
  const params=new URLSearchParams({
   action:'TEMPLATE',text:title,dates:basic(start)+'/'+basic(end),
   ctz:'Asia/Kolkata',stz:'Asia/Kolkata',etz:'Asia/Kolkata',
   location:venue,details
  });
  return 'https://calendar.google.com/calendar/r/eventedit?'+params;
 }
 function outlook(host,{start,end,allDay}){
  const params=new URLSearchParams({
   path:'/calendar/action/compose',rru:'addevent',subject:title,location:venue,body:details,
   startdt:start,enddt:end,allday:String(allDay)
  });
  return 'https://outlook.'+host+'/calendar/0/deeplink/compose?'+params;
 }
 function calendarFile({start,end,allDay}){
  const text=value=>value.replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
  // Fold content lines at 75 UTF-8 octets, including the continuation space.
  const encoder=new TextEncoder();
  function fold(line){
   let out='',size=0;
   for(const char of line){
    const n=encoder.encode(char).length;
    if(size+n>75){out+='\r\n ';size=1}
    out+=char;size+=n;
   }
   return out;
  }
  const type=allDay?';VALUE=DATE:':':';
  const data=[
   'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GAT Bengaluru//GENESIS 1.0//EN','CALSCALE:GREGORIAN',
   'BEGIN:VEVENT','UID:genesis-1.0-2027@'+location.hostname,'DTSTAMP:'+basic(utc(Date.now())),
   'DTSTART'+type+basic(start),'DTEND'+type+basic(end),'SUMMARY:'+text(title),
   'LOCATION:'+text(venue),'DESCRIPTION:'+text(details),'URL:'+website,
   'END:VEVENT','END:VCALENDAR',''
  ].map(fold).join('\r\n');
  return new File([data],'GENESIS-1.0.ics',{type:'text/calendar'});
 }
 const picker=el('#calendar-picker');
 let file,fileURL;
 function choices(){
  const range=eventRange();
  el('#calendar-google').href=google(range);
  el('#calendar-outlook').href=outlook('live.com',range);
  el('#calendar-office').href=outlook('office.com',range);
  if(fileURL)URL.revokeObjectURL(fileURL);
  file=calendarFile(range);
  fileURL=URL.createObjectURL(file);
  el('#calendar-file').href=fileURL;
  const share=el('#calendar-share');
  share.hidden=true;
  if(navigator.share&&navigator.canShare){
   try{share.hidden=!navigator.canShare({files:[file]})}catch{} // Keep direct links on older mobile browsers.
  }
  el('#calendar-hint').textContent='Choose a calendar, then tap Save or Add. If a file downloads, open it in your calendar app.';
 }
 if(picker?.addEventListener){
  // Older mobile browsers can use the same choices without native dialogs.
  function close(){
   if(picker.close)picker.close();
   else picker.removeAttribute('open');
  }
  // The guide is added after the clock has initialized.
  document.addEventListener('click',e=>{
   if(!dates.datesPublished||!e.target.closest('[data-calendar]')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   choices();
   e.preventDefault();
   if(picker.showModal)picker.showModal();
   else{
    picker.setAttribute('open','');
    picker.querySelector('button').focus({preventScroll:true});
   }
  });
  picker.addEventListener('click',e=>{
   if(e.target===picker||e.target.closest('a,button.close-calendar'))close();
  });
  el('#calendar-share').onclick=async()=>{
   try{
    await navigator.share({files:[file]});
    close();
   }catch(err){
    if(err.name!=='AbortError')el('#calendar-hint').textContent='Use the .ics link to open the event in your calendar app.';
   }
  };
 }
 function setDates(){
  label('[data-date]',EventTime.dates(dates));label('[data-days]',EventTime.dates(dates));
  const href=dates.datesPublished?google(eventRange()):null;
  if(picker?.open){if(href)choices();else picker.close()}
  document.querySelectorAll('[data-calendar]').forEach(link=>{
   link.hidden=!href;
   if(href)link.href=href;
   else link.removeAttribute?.('href');
  });
  label('[data-time]',EventTime.time(dates));tick();
 }
 setDates();
 setInterval(()=>{if(!document.hidden)tick()},1000);
 return {sync(schedule,clockOffset){dates=schedule;offset=clockOffset;setDates()}};
})();
