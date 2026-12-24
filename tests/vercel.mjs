// Run after npm run build:vercel. Exercises the packaged function and the storage adapters offline.
import assert from 'node:assert/strict';
import {randomBytes, createHash} from 'node:crypto';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Readable, Writable} from 'node:stream';
import {createClient} from '@libsql/client';
import {database} from '../hosting/vercel/database.mjs';
import {transfer} from '../hosting/vercel/transfers.mjs';
import {migrate} from '../scripts/migrate-vercel.mjs';
import {serve} from '../lib/event.ts';
import handler from '../.vercel/output/functions/genesis.func/index.mjs';

Object.assign(process.env, {
  GENESIS_ORIGIN:'https://event.example.test', AUTH_SECRET:randomBytes(32).toString('hex'),
  AUTH_GOOGLE_ID:'local-test', AUTH_GOOGLE_SECRET:'local-test', GENESIS_OWNER:'owner@example.test',
  GENESIS_APPLICATION_KEY:randomBytes(32).toString('hex'), TURSO_DATABASE_URL:'https://example.invalid',
  TURSO_AUTH_TOKEN:'local-test', GENESIS_S3_BUCKET:'genesis-test', GENESIS_S3_REGION:'eu-west-1',
  GENESIS_S3_ACCESS_KEY_ID:'local-test', GENESIS_S3_SECRET_ACCESS_KEY:'local-test',
});
async function invoke(url, body) {
  const req=Readable.from(body?[Buffer.from(JSON.stringify(body))]:[]);
  Object.assign(req,{url,method:body?'POST':'GET',headers:body?{'content-type':'application/json','x-genesis':'desk'}:{}});
  const chunks=[], headers=new Map();
  const res=new Writable({write(chunk, encoding, done){chunks.push(chunk);done();}});
  res.setHeader=(k,v)=>headers.set(k.toLowerCase(),v);
  res.writeHead=(status,values)=>{res.statusCode=status;for(const [k,v] of Object.entries(values))res.setHeader(k,v);};
  await handler(req,res);
  return {status:res.statusCode,headers,text:Buffer.concat(chunks).toString()};
}
const homepage=await readFile('.vercel/output/static/index.html','utf8');
assert.match(homepage,/href="\/register"/);
assert.doesNotMatch(homepage,/Registration <br><em>opens soon/);
for (const [route,content] of [['/register','Team registration'],['/desk','<title>'],['/access/organiser','Sign in with Google'],['/access/night-shift?mode=demo','Demo workspace'],['/auth/signin','Google']]) {
  const page=await invoke(route);
  assert.equal(page.status,200,route);assert.ok(page.text.includes(content),route);
}
const providers=await invoke('/genesis?__genesis=/auth/providers');
assert.equal(providers.status,200);
assert.ok(JSON.parse(providers.text).google);
const signInPage=await invoke('/genesis?__genesis=%2Fauth%2Fsignin&callbackUrl=%2Fregister');
assert.equal(signInPage.status,200);
assert.match(signInPage.text,/Google/);
const csrf=await invoke('/genesis?__genesis=/auth/csrf');
assert.equal(csrf.status,200);
assert.ok(csrf.headers.has('set-cookie'));
const guest=await invoke('/genesis?__genesis=/api/desk',{op:'registration'});
assert.equal(guest.status,200);assert.equal(JSON.parse(guest.text).authenticated,false);
const register=await invoke('/register');
assert.ok(register.headers.get('content-security-policy').includes('https://genesis-test.s3.eu-west-1.amazonaws.com'));
console.log('Packaged homepage, registration, desk, demo workspace and Google sign-in pages passed.');

const temp=await mkdtemp(path.join(tmpdir(),'genesis-vercel-'));
const sql=createClient({url:'file:'+path.join(temp,'test.db')});
try {
  await migrate(sql);await migrate(sql);
  const DB=database(sql),objects=new Map();
  const env={DB,GENESIS_APPLICATION_KEY:randomBytes(32).toString('hex'),BUCKET:{
    uploadForm:async key=>({url:'https://storage.example.test',fields:{key}}),
    get:async key=>objects.has(key)?{size:objects.get(key).byteLength,arrayBuffer:async()=>objects.get(key)}:null,
    put:async(key,data)=>objects.set(key,data),delete:async key=>objects.delete(key),downloadUrl:async key=>'https://storage.example.test/'+key,
  }};
  const url='https://event.example.test/api/desk';
  const api=(op,fields={})=>new Request(url,{method:'POST',headers:{'content-type':'application/json','x-genesis':'desk'},body:JSON.stringify({op,...fields})});
  assert.equal((await (await serve(api('home'),env,null)).json()).cap,80);
  const code='test-team-code';
  const access=createHash('sha256').update(code).digest('hex');
  await DB.prepare("INSERT INTO teams(id,name,slug,domain,college,access,created,uploads) VALUES('1','Team','team','AI & ML','GAT',?,0,1)").bind(access).run();
  const bytes=new Uint8Array(15*1048576);
  bytes.set([208,207,17,224,161,177,26,225]);
  const input={transfer:'prepare',op:'submit',fields:{code},files:[{field:'file',name:'deck.ppt',size:bytes.length}]};
  const tickets=await (await transfer(api('submit'),input,env,null)).json();
  input.files[0].key=tickets[0].key;objects.set(tickets[0].key,bytes.buffer);input.transfer='finish';
  assert.equal((await transfer(api('submit'),input,env,null)).status,200);
  assert.ok(!objects.has(tickets[0].key));
  const download=await (await serve(api('download',{code}),env,null)).json();
  assert.match(download.downloadUrl,/\/slides\/1\//);
  assert.equal((await serve(api('download',{code:'unknown'}),env,null)).status,403);

  const user={userId:'test-lead',email:'lead@example.test'};
  const people=Array.from({length:4},(_,i)=>({name:'Member '+i,email:i?'member'+i+'@example.test':user.email,phone:'987650000'+i,college:'GAT'}));
  const pdf=new Uint8Array(2097152);
  pdf.set(new TextEncoder().encode('%PDF-1.4'));pdf.set(new TextEncoder().encode('%%EOF'),pdf.length-5);
  const application={transfer:'prepare',op:'apply',fields:{name:'Test team',domain:'AI & ML',consent:'yes',mode:'demo',people:JSON.stringify(people)},
    files:people.map((_,i)=>({field:'id'+i,name:'sample.pdf',size:pdf.length}))};
  const docs=await (await transfer(api('apply'),application,env,user)).json();
  for(const [i,ticket] of docs.entries()){application.files[i].key=ticket.key;objects.set(ticket.key,pdf.buffer);}
  application.transfer='finish';
  assert.equal((await transfer(api('apply'),application,env,user)).status,200);
  assert.equal((await (await serve(api('registration'),env,user)).json()).stage,'payment');
  assert.equal([...objects.keys()].filter(key=>key.startsWith('private/')).length,4);
  console.log('Repeatable SQLite migrations, four 2 MB IDs, a 15 MB presentation, cleanup and authorised download passed.');
} finally {sql.close();await rm(temp,{recursive:true,force:true});}
