import {buildDemo} from './build.mjs';
await buildDemo();
import {readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
const dir=new URL('../dist/',import.meta.url);
const paths=await readdir(dir,{recursive:true});
assert.deepEqual(paths.filter(x=>x.endsWith('.html')).sort(),
 ['access/night-shift.html','access/organiser.html','desk.html','index.html','register.html']);
for(const name of paths){
 if(name==='access')continue;
 assert.match(name,/\.(html|js|css|webp|svg|woff|txt)$/);
 if(!/\.(html|js|css)$/.test(name))continue;
 const content=await readFile(new URL(name,dir),'utf8');
 assert.doesNotMatch(content,/\bfetch\s*\(|\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b|\/api\/|\/auth\/|signin-with-chatgpt/i,name);
 if(name.endsWith('.js'))new Script(content,{filename:name});
 if(name.endsWith('.html')){
  assert.match(content,/connect-src 'none'/);
  assert.match(content,/data-workspace="demo"/);
  for(const [,ref] of content.matchAll(/(?:src|href|action)="\/?([^"'#?:]+)(?:[?#][^"]*)?"/g)){
   assert(ref==='/'||paths.includes(ref)||paths.includes(ref+'.html'),name+' has an unresolved link to '+ref);
  }
 }
}
console.log('Checked static routes, linked resources, script syntax and network isolation.');
