// Both builds use the same Vercel Build Output format. Only a live build
// imports the original server bundler and includes a function.
import {mkdir,readFile,rm,writeFile,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {buildDemo} from './build.mjs';
import {checkLiveConfig,live} from './config.mjs';
import {demoRoutes} from './routes.mjs';

const out=fileURLToPath(new URL('../.vercel/output/',import.meta.url));
const assets=path.join(out,'static');
const config=path.join(out,'config.json');
await rm(out,{recursive:true,force:true});
let output;
if(live){
 checkLiveConfig();
 await import('../scripts/build-vercel.mjs');
 await copyFile(new URL('./mode.js',import.meta.url),path.join(assets,'mode.js'));
 await buildDemo(path.join(assets,'demo'),true);
 output=JSON.parse(await readFile(config,'utf8'));
 output.routes.unshift(...demoRoutes('/demo'));
}else{
 await mkdir(out,{recursive:true});
 await buildDemo(assets);
 output={version:3,routes:[...demoRoutes(''),{handle:'filesystem'}]};
}
await writeFile(config,JSON.stringify(output,null,2)+'\n');
console.log(live?'Live site with separate /demo pages.':'Static demo only. No functions, API or sign-in routes.');
