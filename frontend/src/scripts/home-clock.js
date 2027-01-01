// Both releases use the announced dates until a live schedule becomes available.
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
 function setDates(){
  label('[data-date]',EventTime.dates(dates));label('[data-days]',EventTime.dates(dates,'short'));
  label('[data-time]',EventTime.time(dates));tick();
 }
 el('.calendar-add').onclick=()=>{
  const basic=date=>date.replaceAll('-','');
  const finish=new Date(Date.parse(dates.endDate+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  const time=dates.startDate!==dates.endDate&&dates.startTime;
  const start=time?'DTSTART;TZID=Asia/Kolkata:'+basic(dates.startDate)+'T'+time.replace(':','')+'00':'DTSTART;VALUE=DATE:'+basic(dates.startDate);
  const end=time?'DTEND;TZID=Asia/Kolkata:'+basic(dates.endDate)+'T'+time.replace(':','')+'00':'DTEND;VALUE=DATE:'+basic(finish);
  const now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const details=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Genesis//GAT//EN','BEGIN:VEVENT','UID:genesis-1.0@gat.ac.in','DTSTAMP:'+now,'SUMMARY:GENESIS 1.0 · National hackathon','LOCATION:Global Academy of Technology\\, Bengaluru',start,end,'URL:'+location.origin+'/','END:VEVENT','END:VCALENDAR',''];
  const url=URL.createObjectURL(new Blob([details.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='GENESIS-1.0.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 };
 setDates();
 setInterval(()=>{if(!document.hidden)tick()},1000);
 return {sync(schedule,clockOffset){dates=schedule;offset=clockOffset;setDates()}};
})();
