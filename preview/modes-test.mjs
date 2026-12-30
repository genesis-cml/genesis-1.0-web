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
const temp=await mkdtemp(join(tmpdir(),'genesis-demo-'));
try{
 await buildDemo(temp);
 for(const prefix of ['']){
  const dir=temp;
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

   if(!name.endsWith('.html'))continue;
   assert.doesNotMatch(source,/mode\.js|register-compact|\?preview=|\?mode=demo/);
   if(name==='index.html'){
    assert.match(source,/id="register-button"/);
    assert.match(source,/aria-label="Team dashboard coming soon"/);
   }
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
  const parts=await Promise.all([read('qr.js'),read('passes.js'),readFile(new URL('../backstage/reader.js',import.meta.url),'utf8'),readFile(new URL('./backstage/scan.js',import.meta.url),'utf8')]);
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
 console.log('Static routes, scripts and QR encoding/decoding passed.');
}finally{await rm(temp,{recursive:true,force:true})}
