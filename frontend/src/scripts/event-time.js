'use strict';
const EventTime=(()=>{
 const initial={startDate:'2027-03-13',endDate:'2027-03-14',startTime:null};
 const parse=(date,time='00:00')=>Date.parse(date+'T'+time+':00+05:30');
 const format=(day,options)=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',...options}).format(parse(day));
 const dates=p=>format(p.startDate,{month:'long',year:'numeric'});
 function time(p){
  if(!p.startTime)return 'Start time to be announced';
  const [hh,mm]=p.startTime.split(':');
  return (Number(hh)%12||12)+':'+mm+(Number(hh)<12?' AM':' PM')+' IST';
 }
 function count(p,now=Date.now()){
  const target=parse(p.startDate,p.startTime||'00:00');
  const seconds=Math.ceil((target-now)/1000);
  if(seconds<=0)return {label:now>=parse(p.endDate)+86400000?'Event concluded':'Hackathon underway',units:[]};
  return {label:'Starts in',units:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0'))};
 }
 return {initial,dates,count,time};
})();
