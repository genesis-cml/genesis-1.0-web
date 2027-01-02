import type {Row} from '../models/types.js';
import {Sheet,st,stripe,col,literal as t,formula as f,packageSheets} from './excel.js';

const domains=['Software Development','AI & ML','Cybersecurity'];
const interests=['Title sponsor','Platinum sponsor','Gold sponsor','Education partner','In-kind support','Other'];
const stages=['Confirmed','For review','Awaiting proof','Reupload requested'];
const colors=[st.good,st.review,st.wait,st.alert];
const fee=1000;
const serial=(ms:number)=>ms?(ms+19800000)/86400000+25569:'';
const enquiryReference=(x:Row)=>String(x.id).slice(0,10).toUpperCase();
const ratio=(n:number,d:number)=>d?n/d:0;
const rate=(a:string,b:string)=>'IF('+b+'=0,0,'+a+'/'+b+')';
const stage=(x:Row)=>x.stage==='confirmed'?0:x.stage==='submitted'?1:x.correction?3:2;
const members=(xs:Row[])=>xs.reduce((sum,x)=>sum+x.people.length,0);
const mail:Record<string,string>={preview:'Preview',pending:'Queued',sending:'Sending',accepted:'Accepted',failed:'Failed'};
const domainOf=(x:Row)=>x.domain||'Unspecified';
const typeOf=(x:Row)=>x.interest||'Unspecified';
const present=(x:unknown)=>String(x??'').length>0;
// The controller caps exports at 1,000 records. Only trusted formulas reference
// bounded data ranges. Names and categories are never interpolated into formulas.
const team=(c:string)=>'Teams!$'+c+'$3:$'+c+'$1002';
const enquiry=(c:string)=>'Enquiries!$'+c+'$3:$'+c+'$1002';
const stamp=()=>new Date(Date.now()+19800000).toISOString().slice(0,16).replace('T',' ')+' IST';

type Kind='text'|'bold'|'number'|'date'|'amount'|'ref'|'status'|'delivery';
type Field=[string,Kind,number,number?];
type Group=[string,Field[]];
function directory(name:string,groups:Group[],rows:unknown[][]){
 const fields=groups.flatMap(g=>g[1]);
 const widths=fields.map(([label,kind,min,max=38],j)=>{
  if(kind==='date')return 27;
  const lengths=rows.map(r=>Array.from(String(r[j]??'')).length);
  return Math.min(max,Math.max(min,label.length+6,...lengths.map(n=>n+5)));
 });
 const sh=new Sheet(name,widths,'564681',2);
 sh.row(28,groups.map(([title,cols],i)=>t(title,[st.band,st.teal,st.navy][i%3],cols.length)));
 sh.row(32,fields.map(([label])=>t(label,st.head)));
 rows.forEach((row,i)=>{
  const s=stripe[i%2];
  let lines=1;
  const cells=row.map((v,j)=>{
   const kind=fields[j][1];
   if(kind==='status')return t(v,colors[stages.indexOf(String(v))]??s.text);
   if(kind==='delivery')return t(v,v==='Failed'?st.alert:v==='Accepted'?st.good:v==='Queued'?st.wait:s.text);
   if(typeof v==='string'){
    const count=v.split(/\r?\n/).reduce((n,line)=>n+Math.max(1,Math.ceil(Array.from(line).length/(widths[j]-5))),0);
    lines=Math.max(lines,count);
   }
   return t(v,s[kind]);
  });
  sh.row(Math.min(405,lines===1?28:lines*18+12),cells);
 });
 sh.filter='A2:'+col(fields.length-1)+(rows.length+2);
 return sh;
}
function teamDirectory(items:Row[]){
 const groups:Group[]=[
  ['GENESIS 1.0   /   Team registrations',[['Team','bold',24],['Domain','text',24],['Status','status',25],['Members','number',14],['Team code','ref',29]]],
  ['Team lead',[['Lead name','bold',22],['Lead email','text',30,44],['Lead mobile','text',19],['Lead college','text',26],['Lead email status','delivery',20]]],
  ['Registration and demo payment',[['Registered (IST)','date',27],['Demo fee (INR)','amount',21],['Demo UTR / RRN','ref',23,42],['Submitted (IST)','date',27],['Confirmed (IST)','date',27]]]
 ];
 for(let i=2;i<=4;i++)groups.push(['Member '+i,[
  ['Name '+i,'bold',22],['Email '+i,'text',30,44],['Mobile '+i,'text',19],['College '+i,'text',26],['Email status '+i,'delivery',20]
 ]]);
 const person=(p?:Row)=>[p?.name,p?.email,p?.phone,p?.college,p?.delivery?mail[p.delivery]||p.delivery:''];
 return directory('Teams',groups,items.map(x=>[
  x.name,domainOf(x),stages[stage(x)],x.people.length,x.stage==='confirmed'?x.code??'':'',
  ...person(x.people[0]),serial(x.created),fee,x.reference,serial(x.submitted),serial(x.confirmed),
  ...person(x.people[1]),...person(x.people[2]),...person(x.people[3])
 ]));
}
function partnerDirectory(items:Row[]){
 return directory('Enquiries',[
  ['GENESIS 1.0   /   Partner enquiries',[['Organisation','bold',26],['Partnership type','text',25],['Received (IST)','date',27]]],
  ['Contact details',[['Contact name','bold',22],['Work email','text',30,44],['Phone','text',19]]],
  ['Enquiry details',[['Proposed contribution','text',32,50],['Message','text',46,66],['Reference','ref',18]]]
 ],items.map(x=>[x.org,typeOf(x),serial(x.created),x.name,x.email,x.phone,x.offer,x.message,enquiryReference(x)]));
}

type Metric=[string,string,number,number?];
function summary(title:string,metrics:Metric[]){
 const sh=new Sheet('Summary',[26,17,19,20,20,22],'13655F');
 sh.row(37,[t('GENESIS 1.0    /    '+title,st.title,6)]);
 sh.row(25,[t('Exported '+stamp()+'     •     Totals include all rows unless marked visible.',st.subtitle,6)]);
 for(let i=0;i<6;i+=3){
  const group=metrics.slice(i,i+3);
  sh.row(25,group.map(m=>t(m[0],st.label,2)));
  sh.row(37,group.map(m=>f(m[1],m[2],m[3]??st.big,2)));
 }
 sh.row(10,[]);
 return sh;
}
function teamSummary(items:Row[]){
 const status=team('C'),size=team('D'),amount=team('L'),n=items.length;
 const confirmed=items.filter(x=>stage(x)===0);
 const sh=summary('Registration summary',[
  ['Registered teams','COUNTA('+team('A')+')',n],
  ['Participants', 'SUM('+size+')',members(items)],
  ['Visible teams','SUBTOTAL(103,'+team('A')+')',n],
  ['Confirmed teams','B9',confirmed.length],
  ['Confirmed participants','C9',members(confirmed)],
  ['Confirmation rate',rate('A6','A4'),ratio(confirmed.length,n),st.bigRate]
 ]);
 sh.row(32,['Registration status','Teams','Participants','Team share','Demo fee (INR)','UTR / RRN on file'].map(h=>t(h,st.head)));
 const paymentNumbers=(xs:Row[])=>xs.filter(x=>present(x.reference)).length;
 stages.forEach((label,i)=>{
  const row=9+i,group=items.filter(x=>stage(x)===i),s=stripe[i%2];
  sh.row(30,[t(label,colors[i]),f('COUNTIF('+status+',A'+row+')',group.length,s.number),
   f('SUMIF('+status+',A'+row+','+size+')',members(group),s.number),
   f(rate('B'+row,'$A$4'),ratio(group.length,n),s.percent),
   f('SUMIF('+status+',A'+row+','+amount+')',group.length*fee,s.amount),
   f('COUNTIFS('+status+',A'+row+','+team('M')+',"<>"' +')',paymentNumbers(group),s.number)]);
 });
 sh.row(30,[t('All registrations',st.head),f('SUM(B9:B12)',n,st.total),f('SUM(C9:C12)',members(items),st.total),
  f('SUM(D9:D12)',n?1:0,st.ratio),f('SUM(E9:E12)',n*fee,st.money),f('SUM(F9:F12)',paymentNumbers(items),st.total)]);
 sh.row(12,[]);
 sh.row(25,[t('Payment review',st.teal,6)]);
 sh.row(30,[t('Confirmed demo fees (INR)',st.note,2),f('E9',confirmed.length*fee,stripe[0].amount),
  t('Unconfirmed demo fees (INR)',st.note,2),f('E13-E9',(n-confirmed.length)*fee,stripe[0].amount)]);
 sh.row(36,[t('Demo fees are counted once per team. No money was collected. The UTR/RRN count includes only saved payment numbers.',st.note,6)]);
 return sh;
}
function partnerSummary(items:Row[]){
 const n=items.length,org=enquiry('A');
 const count=(k:string)=>items.filter(x=>present(x[k])).length;
 const offers=count('offer'),phones=count('phone');
 const sh=summary('Partner enquiry summary',[
  ['Total enquiries','COUNTA('+org+')',n],['With a proposal','COUNTA('+enquiry('G')+')',offers],
  ['Visible enquiries','SUBTOTAL(103,'+org+')',n],
  ['With a phone number','COUNTA('+enquiry('F')+')',phones],
  ['Proposal rate',rate('C4','A4'),ratio(offers,n),st.bigRate],
  ['Phone coverage',rate('A6','A4'),ratio(phones,n),st.bigRate]
 ]);
 sh.row(29,[t('Contact and proposal details',st.head,2),t('Provided',st.head),t('Missing',st.head),t('Coverage',st.head,2)]);
 const fields:[string,string,number][]=[['Contact name','D',count('name')],['Work email','E',count('email')],['Phone number','F',phones],['Proposed contribution','G',offers],['Message','H',count('message')]];
 fields.forEach(([label,c,num],i)=>{
  const s=stripe[i%2],r=i+9;
  sh.row(28,[t(label,s.bold,2),f('COUNTA('+enquiry(c)+')',num,s.number),f('$A$4-C'+r,n-num,s.number),
   f(rate('C'+r,'$A$4'),ratio(num,n),s.percent,2)]);
 });
 sh.row(36,[t('Each enquiry counts once. Proposed contributions include offers that may still need approval.',st.note,6)]);
 return sh;
}

function breakdown(partners:boolean,items:Row[]){
 const kind=partners?typeOf:domainOf;
 const names=[...new Set([...(partners?interests:domains),...items.map(kind)])];
 const labels=partners?['Partnership type','Enquiries','Share','With proposal','No proposal','With phone','No phone','Proposal rate']:
  ['Domain','Teams','Participants','Confirmed teams','Confirmed participants','For review','Awaiting proof','Reupload requested','Confirmation rate','Confirmed demo fees (INR)'];
 const sh=new Sheet(partners?'Partnership Report':'Domain Report',partners?[27,16,14,17,17,16,16,18]:[29,13,16,16,19,14,16,18,17,21],'37466E',3);
 const len=labels.length,n=items.length;
 sh.row(36,[t('GENESIS 1.0    /    '+(partners?'Enquiries by partnership type':'Registrations by domain'),st.title,len)]);
 sh.row(26,[t(partners?'Enquiry share is based on all enquiries. Proposal rate is calculated within each partnership type.':
  'Participants include team leads. Confirmed demo fees are illustrative only. No money was collected.',st.subtitle,len)]);
 sh.row(42,labels.map(l=>t(l,st.head)));
 const source=partners?enquiry('B'):team('B');
 const counts=(xs:Row[])=>{
  if(partners){
   const offers=xs.filter(x=>present(x.offer)).length,phones=xs.filter(x=>present(x.phone)).length;
   return [xs.length,ratio(xs.length,n),offers,xs.length-offers,phones,xs.length-phones,ratio(offers,xs.length)];
  }
  const groups=stages.map((_,i)=>xs.filter(x=>stage(x)===i));
  return [xs.length,members(xs),groups[0].length,members(groups[0]),...groups.slice(1).map(g=>g.length),ratio(groups[0].length,xs.length),groups[0].length*fee];
 };
 const end=names.length+3;
 names.forEach((name,i)=>{
  const r=i+4,match=source+',A'+r,s=stripe[i%2];
  const expressions=partners?[
   'COUNTIF('+match+')',rate('B'+r,'$B$'+(end+1)),
   'COUNTIFS('+match+','+enquiry('G')+',"<>"' +')','B'+r+'-D'+r,
   'COUNTIFS('+match+','+enquiry('F')+',"<>"' +')','B'+r+'-F'+r,rate('D'+r,'B'+r)
  ]:[
   'COUNTIF('+match+')','SUMIF('+match+','+team('D')+')',
   'COUNTIFS('+match+','+team('C')+',"Confirmed")',
   'SUMIFS('+team('D')+','+match+','+team('C')+',"Confirmed")',
   ...stages.slice(1).map(label=>'COUNTIFS('+match+','+team('C')+',"'+label+'")'),
   rate('D'+r,'B'+r),'SUMIFS('+team('L')+','+match+','+team('C')+',"Confirmed")'
  ];
  const vals=counts(items.filter(x=>kind(x)===name));
  sh.row(32,[t(name,s.bold),...expressions.map((expr,j)=>f(expr,vals[j],
   (partners?j===1||j===6:j===7)?s.percent:j===8?s.amount:s.number))]);
 });
 const r=end+1;
 sh.row(34,[t(partners?'All enquiries':'All domains',st.head),...counts(items).map((v,j)=>{
  const c=col(j+1);
  const weighted=partners?j===6:j===7;
  const expr=weighted?rate('D'+r,'B'+r):'SUM('+c+'4:'+c+end+')';
  return f(expr,v,weighted||(partners&&j===1)?st.ratio:j===8?st.money:st.total);
 })]);
 return sh;
}
export function workbook(partners:boolean,items:Row[]){
 return packageSheets(partners?[partnerDirectory(items),partnerSummary(items),breakdown(true,items)]:
  [teamDirectory(items),teamSummary(items),breakdown(false,items)],partners?'partners':'registrations');
}
