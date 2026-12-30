// Local file preview only. Never serve repository paths, functions or POSTs.
import {buildDemo} from './build.mjs';
await buildDemo();
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.txt':'text/plain',
 '.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff'};
const portArg=process.argv.indexOf("--port");
const port=Number((portArg>0&&process.argv[portArg+1])||process.env.PORT||4173);
createServer(async(req,res)=>{
 try {
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
  let file=new URL(req.url,'http://localhost').pathname.replace(/\/$/,'')||'/index';
  if(!/^\/(access\/)?[a-z0-9_-]+(\.[a-z0-9]+)?$/i.test(file))throw Error();
  if(!extname(file))file+='.html';
  const data=await readFile(new URL('../dist'+file,import.meta.url));
  res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'});
  res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404).end('Page not found')}
}).listen(port,'127.0.0.1',()=>console.log('Static preview at http://127.0.0.1:'+port));
