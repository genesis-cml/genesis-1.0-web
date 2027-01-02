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
 function calendarURL(){
  const {startDate,endDate,startTime}=dates;
  const basic=day=>day.replaceAll('-','');
  const instant=day=>new Date(day+'T'+startTime+':00+05:30').toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  // All-day events use an exclusive end date. A timed hackathon runs
  // until the same local time on the closing day.
  const nextDay=new Date(Date.parse(endDate+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  const range=startTime&&startDate!==endDate?instant(startDate)+'/'+instant(endDate):basic(startDate)+'/'+basic(nextDay);
  const url=new URL('https://calendar.google.com/calendar/r/eventedit');
  url.search=new URLSearchParams({
   action:'TEMPLATE',text:'GENESIS 1.0 · National hackathon',dates:range,
   ctz:'Asia/Kolkata',stz:'Asia/Kolkata',etz:'Asia/Kolkata',
   location:'Global Academy of Technology, Ideal Homes Township, RR Nagar, Bengaluru, Karnataka 560098',
   details:'24-hour national hackathon at Global Academy of Technology, Bengaluru.\nEvent details and registration: '+location.origin+'/'
  }).toString();
  return url.href;
 }
 function setDates(){
  label('[data-date]',EventTime.dates(dates));label('[data-days]',EventTime.dates(dates,'short'));
  const href=calendarURL();
  document.querySelectorAll('[data-calendar]').forEach(link=>{link.href=href});
  label('[data-time]',EventTime.time(dates));tick();
 }
 setDates();
 setInterval(()=>{if(!document.hidden)tick()},1000);
 return {sync(schedule,clockOffset){dates=schedule;offset=clockOffset;setDates()}};
})();
