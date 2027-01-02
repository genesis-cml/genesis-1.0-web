import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {review,restoreRegistration} from '../dist/services/reviewService.js';
import {applicationVault,hash,token} from '../dist/services/eventService.js';

for(const [stage,proof] of [['confirmed','stored'],['confirmed','expired'],['confirmed','legacy'],['payment','none'],['submitted','stored']])
test(stage+' removal and restore with '+proof+' proof',async t=>{
 const sql=new DatabaseSync(':memory:');
 t.after(()=>sql.close());
 const dir=new URL('../drizzle/',import.meta.url);
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort())
  sql.exec(readFileSync(new URL(file,dir),'utf8'));
 const db={
  prepare(query){return {bind(...args){return {
   first:()=>sql.prepare(query).get(...args),run:()=>({meta:sql.prepare(query).run(...args)})
  }}}},
  async batch(statements){
   sql.exec('BEGIN');
   try{const results=statements.map(s=>s.run());sql.exec('COMMIT');return results}
   catch(e){sql.exec('ROLLBACK');throw e}
  }
 };
 const id=token(),key='private/'+id+'/'+token(),secret=token()+token(),cleaned=[];
 const env={DB:db,GENESIS_APPLICATION_KEY:secret,BUCKET:{head:async()=>({size:20}),cleanup:async k=>cleaned.push(k)}};
 const vault=await applicationVault(secret);
 const payload=await vault.seal(id,{name:'QA',code:stage==='confirmed'?'GEN-TEST':undefined,people:[{name:'Lead',email:'lead@example.test',phone:'9000000001'}],
  receipt:['none','expired'].includes(proof)?undefined:{key}});
 sql.prepare("INSERT INTO applications(id,applicant,payload,created,stage,demo) VALUES(?,?,?,1,?,1)").run(id,token(),payload,stage);
 if(stage==='confirmed')sql.prepare("INSERT INTO v1_mail(application,member,state,due) VALUES(?,0,'pending',1)").run(id);
 if(proof==='stored'){
  sql.prepare("INSERT INTO r2_objects VALUES(?,?,20,'stored',?,1)").run(key,id,token());
  sql.prepare('INSERT INTO v1_proof_retention VALUES(?,1)').run(id);
 }
 const body={id,op:'removeRegistration',revision:await hash(payload),confirmed:true,removeConfirmed:true};
 const act=extra=>review(env,'staff@example.test',{...body,...extra});
 const denied=(extra,status=409)=>assert.rejects(act(extra),e=>e.status===status);
 await denied({confirmed:false},400);
 if(stage==='confirmed'){
 await denied({removeConfirmed:undefined});
 await denied({op:'rejectReceipt',reason:'test'});

 sql.exec("UPDATE v1_mail SET state='sending'");
 await denied({});
 sql.exec("UPDATE v1_mail SET state='pending'");
 }
 await denied({revision:'outdated'});
 assert.equal(sql.prepare('SELECT count(*) n FROM v1_audit').get().n,0);
 assert.deepEqual(cleaned,[]);
 await act({});
 await denied({});
 for(const table of ['applications','v1_mail','v1_proof_retention'])
  assert.equal(sql.prepare('SELECT count(*) n FROM '+table).get().n,0);
 const record=await vault.open(sql.prepare('SELECT * FROM v1_removed_registrations').get());
 assert.equal(record.stage,stage);
 assert.equal(record.restore.application.receipt,undefined);
 assert.equal(record.code,undefined);
 assert.deepEqual(cleaned,['none','expired'].includes(proof)?[]:[key]);
 assert.equal(sql.prepare("SELECT count(*) n FROM v1_audit WHERE action='removeRegistration'").get().n,1);
 const restore=(confirmed=true)=>restoreRegistration(env,'staff@example.test',{id:record.id,confirmed});
 await assert.rejects(restore(false),e=>e.status===400);
 sql.prepare("INSERT INTO applications(id,applicant,payload,created,stage,demo) VALUES('other',?,'x',1,'payment',1)").run(record.restore.applicant);
 await assert.rejects(restore(),e=>e.status===409);
 assert.equal(sql.prepare('SELECT count(*) n FROM v1_removed_registrations').get().n,1);
 sql.exec("DELETE FROM applications WHERE id='other'");
 sql.exec("WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<80) INSERT INTO applications(id,applicant,payload,created,stage,demo) SELECT i,i,'x',1,'submitted',1 FROM n");
 await assert.rejects(restore(),e=>e.status===409);
 sql.exec("DELETE FROM applications");
 const result=await restore();
 assert.equal(result.stage,stage==='submitted'?'payment':stage);
 const active=sql.prepare("SELECT * FROM applications").get();
 const team=await vault.open(active);
 assert.notEqual(active.payload,payload);
 assert.equal(team.code,stage==='confirmed'?'GEN-TEST':undefined);
 if(stage==='submitted')assert.match(team.correction,/new payment proof/);
 assert.equal(sql.prepare("SELECT count(*) n FROM v1_removed_registrations").get().n,0);
 assert.equal(sql.prepare("SELECT count(*) n FROM v1_audit WHERE action='restoreRegistration'").get().n,1);
 await assert.rejects(restore(),e=>e.status===409);
 await denied({});

});

test('removal opens a separate screen and Cancel returns without a write',async()=>{
 const src=readFileSync(new URL('../../frontend/src/scripts/organisers.js',import.meta.url),'utf8');
 const body=src.slice(src.indexOf('function inspectRequest('),src.indexOf('function editStaff('));
 const controls={},requests=[];
 let save,title;
 const inspect=runInNewContext(body+'\ninspectRequest',{
  data:{live:false},E:String,fmt:String,ico:String,badge:()=>'',codeCell:()=>'',request:async b=>{requests.push(b);return {}},
  pop:(heading,html,action)=>{
   title=heading;save=action;
   if(heading.startsWith('Remove'))assert.match(html,/id="final-remove" disabled/);
   return {querySelectorAll:()=>[],querySelector:s=>html.includes('id="'+s.slice(1)+'"')?(controls[s]={focus(){}}):null};
  }
 });
 inspect({id:'demo',name:'QA',people:[{}],stage:'confirmed',revision:'current'});
 controls['#remove-request'].onclick();
 assert.equal(title,'Remove confirmed registration?');
 controls['#keep-team'].onclick();
 assert.equal(title,'Registration details');
 assert.equal(requests.length,0);
 controls['#remove-request'].onclick();
 const check=controls['#confirm-removal'];
 check.checked=true;check.onchange();
 assert.equal(controls['#final-remove'].disabled,false);
 await save();
 assert.equal(requests[0].removeConfirmed,true);
 assert.equal(requests[0].revision,'current');
});

test('restore confirmation, cancellation and older archive records',async()=>{
 const src=readFileSync(new URL('../../frontend/src/scripts/organisers.js',import.meta.url),'utf8');
 const body=src.slice(src.indexOf('async function removedRegistrations('),src.indexOf('function directory('));
 const button={isConnected:true},restore={dataset:{restore:0}},cancel={isConnected:true,focus(){}};
 const requests=[];
 let title,submit,markup;
 const open=runInNewContext(body+'\nremovedRegistrations',{
  busy:async(_,f)=>f(),E:String,fmt:String,stages:{confirmed:'Confirmed'},$:()=>cancel,
  request:async b=>{
   if(b.op==='removed')return {items:[{id:'abc',team:'Test',stage:'confirmed',restorable:true},{id:'old',team:'Old'}]};
   requests.push(b);return {stage:'confirmed'};
  },
  pop:(heading,html,action)=>{
   title=heading;submit=action;markup=html;
   return {querySelectorAll:s=>s==='[data-restore]'?[restore]:[]};
  }
 });
 await open(button);
 assert.match(markup,/data-restore="0"/);
 assert.doesNotMatch(markup,/data-restore="1"/);
 restore.onclick();
 assert.equal(title,'Restore registration?');
 await cancel.onclick({currentTarget:cancel});
 assert.equal(title,'Removed registrations');
 assert.equal(requests.length,0);
 restore.onclick();
 await submit();
 assert.equal(requests[0].op,'restoreRegistration');
 assert.equal(requests[0].id,'abc');
 assert.equal(requests[0].confirmed,true);
});

test('Received keeps Indian local time without its zone suffix',()=>{
 const src=readFileSync(new URL('../../frontend/src/scripts/organisers.js',import.meta.url),'utf8');
 const [short,full]=runInNewContext(src.slice(src.indexOf('const receivedAt='),src.indexOf('const opts='))+'[receivedAt(0),fmt(0)]');
 assert.match(short,/5:30/);
 assert.equal(full,short+' IST');
});
