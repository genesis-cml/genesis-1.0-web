// Validate both URL layouts with no servers or real credentials.
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {runInNewContext,Script} from 'node:vm';
import {checkLiveConfig} from './config.mjs';
import {buildDemo} from './build.mjs';
import {demoRoutes} from './routes.mjs';

assert.throws(()=>checkLiveConfig({}),/Live mode needs/);
const control=await readFile(new URL('./mode.js',import.meta.url),'utf8');
function switchTarget(path,mode,available){
 const url=new URL(path,'https://example.test');
 let target;
 const buttons={'#mode-button':{},'#stay':{},'#switch':{},dialog:{showModal(){}}};
 const root={querySelector:selector=>buttons[selector]};
 const host={attachShadow:()=>root,classList:{toggle(){}}};
 const document={
  currentScript:{dataset:{siteMode:mode,live:available?'yes':'no'}},
  getElementById(){return null},querySelector(){return null},
  createElement:()=>host,head:{append(){}},body:{append(){}}
 };
 const location={pathname:url.pathname,hash:url.hash,search:url.search,assign:value=>target=value,replace:value=>target=value};
 runInNewContext(control,{document,location,URLSearchParams});
 if(!target){
  buttons['#mode-button'].onclick();
  buttons['#switch'].onclick?.();
  assert.equal(/id="switch" type="button" disabled/.test(root.innerHTML),!available);
 }
 return target;
}
assert.equal(switchTarget('/?mode=live','demo',false),undefined);
assert.equal(switchTarget('/desk?pass=private','live',true),'/demo/desk');
assert.equal(switchTarget('/demo/desk?team=sample','demo',true),'/desk');
assert.equal(switchTarget('/demo/register?application=local','demo',true),'/register');
assert.equal(switchTarget('/demo/#crew','demo',true),'/#crew');
assert.equal(switchTarget('/access/organiser?mode=live#scan','live',true),'/demo/access/organiser#scan');
assert.equal(switchTarget('/demo/access/night-shift?as=sample#scan','demo',true),'/access/night-shift#scan');
assert.equal(switchTarget('/register?preview=demo','live',true),'/demo/register');
console.log('Mode switch, live configuration guard and isolation of form, pass and team parameters passed.');

const temp=await mkdtemp(join(tmpdir(),'genesis-demo-'));
try{
 await buildDemo(temp,true);
 for(const prefix of ['','/demo']){
  const dir=prefix?temp:new URL('../dist/',import.meta.url);
  const read=file=>readFile(typeof dir==='string'?join(dir,file):new URL(file,dir),'utf8');
  const files=await readdir(dir,{recursive:true});
  for(const r of demoRoutes(prefix)){
   assert(files.includes(r.dest.slice(prefix.length+1)));
   const re=new RegExp(r.src);
   assert(!re.test('/api/desk')&&!re.test('/auth/signin'));
  }
  for(const name of files){
   if(!/\.(js|html)$/.test(name))continue;
   const source=await read(name);
   assert.doesNotMatch(source,/\/api\/|\/auth\/|\bfetch\(/);
   if(prefix&&name!=='mode.js')assert.doesNotMatch(source,/["']\/(?:#|access\/|desk(?:['"?]|\.(?:html|js))|register['"?])/);
   if(!name.endsWith('.html'))continue;
   assert(source.includes('data-site-mode="demo" data-live="'+(prefix?'yes':'no')+'"'));
   const scripts=[];
   for(const [,attrs,inline] of source.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
    const file=attrs.match(/src="([^"?]+)/)?.[1];
    if(file)assert(file.startsWith(prefix+'/'),file);
    scripts.push(file?await read(file.slice(prefix.length+1)):inline);
   }
   // Catch conflicts between global lexical bindings in separate scripts.
   new Script(scripts.join('\n;\n'),{filename:name});
  }
  // Encode a pass, then feed its pixel grid to the bundled scanner decoder.
  const origin='https://example.test',token='de00'+'1'.repeat(28);
  const parts=await Promise.all(['qr.js','passes.js','reader.js','scan.js'].map(read));
  const code=parts[0]+'\n'+parts[1]+'\n'+parts[2]+'\n'+parts[3].slice(parts[3].indexOf('function parsePass'),parts[3].indexOf('function stopCamera'));
  const {svgFor,jsQR,parsePass}=runInNewContext(code+'\n;({svgFor,jsQR,parsePass})',{location:{origin},URL});
  const svg=svgFor(token);
  const width=Number(svg.match(/width="(\d+)"/)[1]);
  const pixels=new Uint8ClampedArray(width*width*4).fill(255);
  for(const [,left,top] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)){
   for(let x=0;x<10;x++)for(let y=0;y<10;y++){
    const offset=((Number(top)*10+y)*width+Number(left)*10+x)*4;
    pixels.fill(0,offset,offset+3);
   }
  }
  const decoded=jsQR(pixels,width,width);
  assert.equal(decoded.data,origin+prefix+'/desk?pass='+token);
  assert.equal(parsePass(decoded.data),token);
 }
 console.log('Standalone and embedded routes, scripts and QR encoding/decoding passed.');
}finally{await rm(temp,{recursive:true,force:true})}
