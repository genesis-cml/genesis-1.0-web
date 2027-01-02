import {localSettings,openLocalCloudflare} from './services/localCloudflare.js';
import {maintain} from './services/maintenance.js';
import { serve as serveNode } from '@hono/node-server';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './routes/index.js';
import { createDatabase, ensureMigrations } from './services/dbService.js';
import { localStorage } from './services/storageService.js';

function loadDotEnv(filePath: string) {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

const backendRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
loadDotEnv(path.join(backendRoot, '.env'));

if(!process.env.AUTH_SECRET||process.env.AUTH_SECRET.length<32||!process.env.AUTH_GOOGLE_ID||
 !process.env.AUTH_GOOGLE_SECRET||!process.env.GENESIS_OWNER||!process.env.GENESIS_APPLICATION_KEY?.match(/^[a-f0-9]{64}$/)||
 process.env.GENESIS_APPLICATION_KEY===process.env.AUTH_SECRET) throw Error('Set backend/.env using .env.example and STAGE-1.md first.');
if(process.env.NODE_ENV==='production')throw Error('Use the Worker entry point for production.');
const cf=process.argv.includes('--local-cloudflare')?localSettings(process.env):null;
const origin=cf?.origin||process.env.GENESIS_ORIGIN||'http://127.0.0.1:4173';
const port=cf?.port??Number(process.env.PORT||8787);
const hostname=cf?'127.0.0.1':process.env.HOST||'127.0.0.1';

async function openNodeStorage(){
 const dbUrl=process.env.TURSO_DATABASE_URL||'file:'+path.join(backendRoot,'local.db');
 const {db,client}=createDatabase(dbUrl,process.env.TURSO_AUTH_TOKEN);
 await ensureMigrations(client,path.join(backendRoot,'drizzle'));
 return {db,storage:localStorage(db,path.join(backendRoot,'.local-r2')),uploadLimit:undefined,dispose:async()=>client.close()};
}
const runtime=await (cf?openLocalCloudflare(backendRoot):openNodeStorage()).catch(()=>{
 console.error('Backend startup failed. Check local settings, dependencies and database permissions.');
 process.exit(1);
});
const {db,storage,uploadLimit}=runtime;

const app = createApp({
  db,
  storage,
  uploadLimit,
  storageMode:cf?'cloudflare-local':'local',

  env: {
    DB: db,
    GENESIS_OWNER: process.env.GENESIS_OWNER,
    GENESIS_MAIL_MODE: cf?'preview':process.env.GENESIS_MAIL_MODE,
    GENESIS_FROM: cf?undefined:process.env.GENESIS_FROM,RESEND_API_KEY: cf?undefined:process.env.RESEND_API_KEY,
    GENESIS_APPLICATION_KEY: process.env.GENESIS_APPLICATION_KEY,
    GENESIS_ORIGIN: origin,
    localTurnstileTest:!!cf,
    TURNSTILE_SITE_KEY:cf?.site||process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY:cf?.secret||process.env.TURNSTILE_SECRET_KEY,
  },
  authConfig: {
    secret: process.env.AUTH_SECRET,
    clientId: process.env.AUTH_GOOGLE_ID,
    clientSecret: process.env.AUTH_GOOGLE_SECRET,
    origin,
  },
});

const frontendDist = path.resolve(backendRoot, '../frontend/dist');
const mimeTypes: Record<string, string> = {
  '.xml':'application/xml; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest':'application/manifest+json',
};

app.get('*', async (c) => {
  if (!existsSync(frontendDist)) return c.text('Not found.', 404);
  const missing=async()=>c.html(await readFile(path.join(frontendDist,'404.html'),'utf8').catch(()=>'Page not found.'),404);
  const clean = new URL(c.req.url).pathname.replace(/\/$/, '') || '/index';
  if (!/^\/(?:(?:styles|scripts|assets\/(?:images(?:\/sponsors)?|fonts)|sponsors)\/)?[a-z0-9_.-]+(\.[a-z0-9]+)?$/i.test(clean)) return missing();
  const rel = path.extname(clean) ? clean : `${clean}.html`;
  const target = path.resolve(frontendDist, '.' + rel);
  if (!target.startsWith(frontendDist + path.sep)) return c.text('Not found.', 404);
  try {
    const data = await readFile(target);
    const ext = path.extname(target).toLowerCase();
    return new Response(c.req.method === 'HEAD' ? null : new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'private, no-store' : 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return missing();
  }
});

const timer=setInterval(()=>maintain(db,process.env.GENESIS_APPLICATION_KEY!).finally(()=>storage.recover()).catch(()=>console.error('Screenshot cleanup deferred')),300000).unref();
const server=serveNode({fetch:app.fetch,port,hostname},()=>{
 console.log('GENESIS listening at http://'+hostname+':'+port);
 if(cf)console.log('Local Cloudflare D1 and R2 · email preview only · Turnstile '+(process.env.TURNSTILE_SITE_KEY?'configured pair':'public test pair'));
});
let closing=false;
function stop(){
 if(closing)return;
 closing=true;
 clearInterval(timer);
 server.close(()=>{void runtime.dispose().finally(()=>process.exit(0))});
}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
