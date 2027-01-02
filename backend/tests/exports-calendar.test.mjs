import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {unzipSync,strFromU8} from 'fflate';
import {workbook} from '../dist/services/exportService.js';

async function sheets(partners,rows){
 const response=workbook(partners,rows);
 const files=unzipSync(new Uint8Array(await response.arrayBuffer()));
 const read=name=>strFromU8(files['xl/'+name+'.xml']);
 assert.deepEqual([...read('workbook').matchAll(/<sheet name="([^"]+)"/g)].map(m=>m[1]),
  partners?['Enquiries','Summary','Partnership Report']:['Teams','Summary','Domain Report']);
 const result=[1,2,3].map(i=>read('worksheets/sheet'+i));
 assert.doesNotMatch(result[0],/<f>/);
 assert.match(result[0],/state="frozen"/);
 assert.match(result[0],/<autoFilter /);
 return result;
}
function totals(sheet,cells){
 for(const [ref,n] of Object.entries(cells)){
  const value=sheet.match(new RegExp('<c r="'+ref+'" [^>]+><f>[^<]+</f><v>([^<]+)</v>'));
  assert.ok(value,'Expected formula and cached value in '+ref);
  assert.equal(Number(value[1]),n,ref);
 }
}
const team=(name,domain,count,stage='confirmed')=>({
 name,domain,stage,id:'00000'+name,created:1798800000000,code:'GEN-0123456789ABCDEF',
 people:Array.from({length:count},(_,i)=>({name:name+' member '+(i+1),phone:'0012345678'}))
});
test('2 teams, 7 participants, one fee per team and no participant tab',async()=>{
 const [list,summary,report]=await sheets(false,[
  {...team('Zeroth','AI & ML',3),reference:'0009988'},team('Team','Software Development',4)
 ]);
 assert.equal((list.match(/<row /g)||[]).length,4);
 assert.match(list,/A2:AD4/);
 assert.match(list,/Team member 4/);
 assert.match(list,/<c r="M3" [^>]+><is><t [^>]+>0009988<\/t>/);
 assert.match(list,/>Demo UTR \/ RRN</);
 assert.doesNotMatch(list+summary+report,/\breference\b/i);
 assert.match(list,/>0012345678</);
 assert.match(list,/<c r="E2" [^>]+><is><t [^>]+>Team code<\/t>/);
 assert.match(list,/<c r="E3" [^>]+><is><t [^>]+>GEN-0123456789ABCDEF<\/t>/);
 assert.doesNotMatch(list,/>Reference<|00000ZERO|00000TEAM/);
 assert.doesNotMatch(summary+report,/GEN-0123456789ABCDEF/);
 totals(summary,{A4:2,C4:7,E4:2,A6:2,C6:7,E6:1,B13:2,C13:7,E13:2000,F13:1});
 totals(report,{B4:1,C4:4,B5:1,C5:3,B6:0,I6:0,B7:2,C7:7,E7:7,I7:1,J7:2000});
 assert.match(report,/SUMIFS\(Teams!\$L/);
});
test('the exporter never reads a registration ID or creates a code for a pending team',async()=>{
 const pending={...team('Pending','AI & ML',2,'submitted'),reference:'001234567890',
  get id(){throw Error('Unexpected registration ID access')}};
 const [list,summary]=await sheets(false,[pending]);
 assert.match(list,/>001234567890</);
 assert.doesNotMatch(list,/GEN-0123456789ABCDEF/);
 totals(summary,{F10:1,F13:1});
});
test('proof downloads use team names and handle filename collisions',async()=>{
 const src=await readFile(new URL('../../frontend/src/scripts/organisers.js',import.meta.url),'utf8');
 const fn=runInNewContext(src.slice(src.indexOf('function proofFilename('),src.indexOf('async function downloadScreenshots('))+'\nproofFilename');
 const used=new Set();
 assert.equal(fn('Team One','png',used),'GENESIS-Team-One-payment-proof.png');
 assert.equal(fn('../team/one','png',used),'GENESIS-team-one-payment-proof (2).png');
 assert.equal(fn('...','jpg'),'GENESIS-team-payment-proof.jpg');
});
test('confirmation rates and totals distinguish all four review states',async()=>{
 const rows=['confirmed','submitted','payment','payment'].map((stage,i)=>({
  ...team('Team '+i,'AI & ML',i%2+2,stage),correction:i===3?'Retry':''
 }));
 const [list,summary,report]=await sheets(false,rows);
 assert.equal(list.split('GEN-0123456789ABCDEF').length-1,1);
 for(const r of [4,5,6])assert.match(list,new RegExp('<c r="E'+r+'" s="[0-9]+"/>'));
 totals(summary,{A4:4,C4:10,A6:1,C6:2,E6:0.25,E13:4000,C16:1000,F16:3000});
 totals(report,{B5:4,C5:10,D5:1,E5:2,F5:1,G5:1,H5:1,I7:0.25,J7:1000});
});
test('partner type totals, blank optional fields and literal untrusted input',async()=>{
 const org={org:'=1+1',interest:'Education partner',id:'0011223344',message:'<f>1+1</f>'};
 const [list,summary,report]=await sheets(true,[org,{...org,offer:'Workshop',phone:'0000012345'},{...org,interest:'Other'}]);
 assert.match(list,/>Reference</);
 assert.match(list,/>0011223344</);
 assert.doesNotMatch(list,/>Team code</);
 assert.match(list,/>=1\+1</);
 assert.match(list,/&lt;f&gt;1\+1/);
 assert.match(report,/COUNTIFS\(Enquiries!/);
 totals(summary,{A4:3,C4:1,A6:1,C6:1/3,E6:1/3,D11:2});
 totals(report,{B4:0,B7:2,C7:2/3,D7:1,E7:1,F7:1,G7:1,H7:0.5,B10:3,C10:1,H10:1/3});
});
test('empty reports keep every category and have zero totals and rates',async()=>{
 for(const partners of [true,false]){
  const [,summary,report]=await sheets(partners,[]);
  totals(summary,{A4:0,C4:0,E4:0,A6:0,C6:0,E6:0});
  totals(report,partners?{B10:0,C10:0,H10:0}:{B7:0,I7:0,J7:0});
 }
});
test('homepage and guide share a Google Calendar draft for full days or a timed IST event',async()=>{
 const source=file=>readFile(new URL('../../frontend/src/'+file,import.meta.url),'utf8');
 for(const file of ['pages/homepage.html','scripts/matsuri.js'])assert.match(await source(file),/<a [^>]*data-calendar/);
 const links=[{},{}];
 const clock={querySelectorAll:()=>[],setAttribute(){},classList:{toggle(){}}};
 const document={querySelector:()=>clock,querySelectorAll:s=>s==='[data-calendar]'?links:[]};
 const code=await source('scripts/event-time.js')+'\n'+await source('scripts/home-clock.js');
 const home=runInNewContext(code+'\nHomeClock',{document,URL,URLSearchParams,setInterval(){},location:{origin:'https://example.test'}});
 for(const link of links){assert.equal(link.hidden,true);assert.equal(link.href,undefined)}
 function check(dates){
  for(const link of links){
   const url=new URL(link.href);
   assert.equal(url.origin,'https://calendar.google.com');
   assert.equal(url.searchParams.get('action'),'TEMPLATE');
   assert.equal(url.searchParams.get('dates'),dates);
   assert.match(url.searchParams.get('location'),/Global Academy of Technology/);
   assert.match(url.searchParams.get('details'),/https:\/\/example.test\//);
  }
 }
 home.sync({datesPublished:true,startDate:'2027-12-31',endDate:'2028-01-01',startTime:null},0);
 check('20271231/20280102');
 home.sync({datesPublished:true,startDate:'2027-03-13',endDate:'2027-03-14',startTime:'09:30'},0);
 check('20270313T040000Z/20270314T040000Z');
});

test('public month stays broad while the countdown follows both event days in IST',async()=>{
 const source=await readFile(new URL('../../frontend/src/scripts/event-time.js',import.meta.url),'utf8');
 const time=runInNewContext(source+'\nEventTime');
 const count=local=>time.count(time.initial,Date.parse(local+'+05:30'));
 assert.equal(time.dates(time.initial),'March 2027');
 assert.equal(count('2027-03-12T23:59:59').units.join(':'),'00:00:00:01');
 assert.equal(count('2027-03-13T00:00:00').label,'Hackathon underway');
 assert.equal(count('2027-03-14T23:59:59').label,'Hackathon underway');
 assert.equal(count('2027-03-15T00:00:00').label,'Event concluded');
});
