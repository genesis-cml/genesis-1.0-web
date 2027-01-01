import { serve as serveNode } from '@hono/node-server';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './routes/index.js';
import { createDatabase, ensureMigrations } from './services/dbService.js';
import { createR2Storage } from './services/storageService.js';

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
 process.env.GENESIS_APPLICATION_KEY===process.env.AUTH_SECRET) throw Error('Set backend/.env using .env.example and HOSTING.md first.');
if(process.env.NODE_ENV==='production'&&(!process.env.TURSO_DATABASE_URL?.startsWith('libsql://')||!process.env.TURSO_AUTH_TOKEN||
 !process.env.GENESIS_ORIGIN?.startsWith('https://')||!process.env.R2_ACCOUNT_ID||!process.env.R2_BUCKET||
 !process.env.R2_ACCESS_KEY_ID||!process.env.R2_SECRET_ACCESS_KEY))throw Error('Production requires HTTPS, persistent storage and a remote database.');
const dbUrl = process.env.TURSO_DATABASE_URL || `file:${path.join(backendRoot, 'local.db')}`;
const { db, client } = createDatabase(dbUrl, process.env.TURSO_AUTH_TOKEN);

const { bucket, mode: storageMode } = createR2Storage({
  accountId: process.env.R2_ACCOUNT_ID,
  bucket: process.env.R2_BUCKET,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  localDir: path.join(backendRoot, '.local-r2'),
});

const origin = process.env.GENESIS_ORIGIN || 'http://127.0.0.1:4173';

const app = createApp({
  db,
  bucket,
  storageMode,

  env: {
    DB: db,
    BUCKET: bucket,
    GENESIS_OWNER: process.env.GENESIS_OWNER,
    GENESIS_MAIL_MODE: process.env.GENESIS_MAIL_MODE,
    GENESIS_FROM: process.env.GENESIS_FROM,RESEND_API_KEY: process.env.RESEND_API_KEY,
    GENESIS_APPLICATION_KEY: process.env.GENESIS_APPLICATION_KEY,
    GENESIS_ORIGIN: origin,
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

const port = Number(process.env.PORT || 8787);
const hostname = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

ensureMigrations(client, path.join(backendRoot, 'drizzle'))
  .then(() => {
    serveNode({ fetch: app.fetch, port, hostname }, () => {
      console.log(`GENESIS Hono server listening at http://${hostname}:${port} (storage: ${storageMode})`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize backend:', err);
    process.exit(1);
  });
