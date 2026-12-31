'use strict';
const EventTime=(()=>{
 const initial={startDate:'2027-03-13',endDate:'2027-03-14',startTime:null};
 const parse=(date,time='00:00')=>Date.parse(date+'T'+time+':00+05:30');
 const format=(day,options)=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',...options}).format(parse(day));
 const short=day=>format(day,{day:'numeric',month:'short'});
 function dates(p,month='long'){
  const a=p.startDate,b=p.endDate,year='numeric',day='numeric';
  if(a===b)return format(a,{day,month,year});
  const first=a.slice(0,7)===b.slice(0,7)?Number(a.slice(-2)):a.slice(0,4)===b.slice(0,4)?format(a,{day,month}):format(a,{day,month,year});
  return first+'–'+format(b,{day,month,year});
 }
 function time(p){
  if(!p.startTime)return 'Start time to be announced';
  const [hh,mm]=p.startTime.split(':');
  return (Number(hh)%12||12)+':'+mm+(Number(hh)<12?' AM':' PM')+' IST';
 }
 function count(p,now=Date.now()){
  const target=parse(p.startDate,p.startTime||'00:00');
  const seconds=Math.ceil((target-now)/1000);
  if(seconds<=0)return {label:now>=parse(p.endDate)+86400000?'Event concluded':p.startTime?'Hackathon underway':'Event dates · '+short(p.startDate)+(p.endDate===p.startDate?'':'–'+short(p.endDate)),units:[]};
  return {label:p.startTime?'Starts in':'Until '+short(p.startDate),units:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0'))};
 }
 return {initial,short,dates,count,time};
})();
