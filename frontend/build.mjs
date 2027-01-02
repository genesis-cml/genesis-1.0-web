// Keep the v17 root-relative scene URLs (including dynamic day/night paths).
// Only public frontend files are copied. The dashboard is a data-free login shell.
import {readdir,readFile,copyFile,mkdir,rm,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {searchFiles} from './seo.mjs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
const root=fileURLToPath(new URL('./',import.meta.url));
const source=path.join(root,'src');
export async function buildLive(out=path.join(root,'dist'),settings){
 await rm(out,{recursive:true,force:true});
 await mkdir(path.join(out,'sponsors'),{recursive:true});
 const annotate=await searchFiles(out,settings);
 const pages={'privacy':'privacy','not-found':'404','homepage':'index','registration-page':'register','desk':'desk','organisers':'organisers'};
 const files=new Set();
 for(const [page,dest] of Object.entries(pages)){
  let html=await readFile(path.join(source,'pages',page+'.html'),'utf8');
  html=annotate(html.replace(/\r\n?/g,'\n'),dest).replace(/<!-- launch\s+[\s\S]*?-->/g,'').replace(/<!-- \/?live -->/g,'');
  const hashes=Array.from(html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi),
    ([,code])=>" 'sha256-"+createHash('sha256').update(code).digest('base64')+"'").join('');
  const challenge=dest==='index'||dest==='register'?' https://challenges.cloudflare.com':'';
  const policy="default-src 'self'; frame-src"+(challenge||" 'none'")+"; script-src 'self'"+challenge+hashes+"; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'";
  html=html
   .replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">');
  for(const [,name] of html.matchAll(/(?:src|href)="\/?([\w.-]+\.(?:css|js))(?:\?[^"]*)?"/g))files.add(name);
  if(page!=='organisers'&&/\/organisers\b/.test(html))throw Error('Staff link on a public page');
  await writeFile(path.join(out,dest+'.html'),html);
 }
 for(const name of files){
  const content=await readFile(path.join(source,name.endsWith('.css')?'styles':'scripts',name),'utf8');
  if(name.endsWith('.js'))new Script(content,{filename:name});
  if(/\bsampleDesk\b/.test(content))throw Error('Preview data is not a v1 source');
  await writeFile(path.join(out,name),content);
 }
 for(const folder of ['images','fonts','images/sponsors']){
  const dir=path.join(source,'assets',folder);
  for(const name of await readdir(dir)){
   if(!/^[\w. -]+\.(webp|png|avif|jpe?g|svg|woff2?|txt)$/i.test(name))continue;
   await copyFile(path.join(dir,name),path.join(out,folder.endsWith('/sponsors')?'sponsors':'',name));
  }
 }
 await copyFile(path.join(source,'assets/organisers.webmanifest'),path.join(out,'organisers.webmanifest'));
 await copyFile(path.join(source,'assets/genesis.webmanifest'),path.join(out,'genesis.webmanifest'));
 console.log('Built six pages, sitemap, robots.txt and '+files.size+' linked styles and scripts in frontend/dist.');
}
if(process.argv[1]===fileURLToPath(import.meta.url))await buildLive();
