// Local dev server for frontend/dist with /api and /auth proxy to backend.
import { buildLive } from './build.mjs';
await buildLive();
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.xml':'application/xml; charset=utf-8',
  '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.txt': 'text/plain',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json',
};
const port = Number(process.env.PORT || 4173);
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8787';

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) {
    try {
      const target = new URL(url.pathname + url.search, backend);
      const skip = new Set(['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'expect', 'content-length']);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v !== undefined && !skip.has(k.toLowerCase())) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      }
      const hasBody = !['GET', 'HEAD'].includes(req.method);
      let body;
      if (hasBody) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        body = Buffer.concat(chunks);
      }
      const upstream = await fetch(target, { method: req.method, headers, redirect: 'manual', body });
      res.statusCode = upstream.status;
      upstream.headers.forEach((v, k) => {
        if (!['set-cookie', 'content-encoding', 'transfer-encoding', 'connection', 'keep-alive'].includes(k.toLowerCase())) res.setHeader(k, v);
      });
      const cookies = upstream.headers.getSetCookie?.() || [];
      if (cookies.length) res.setHeader('set-cookie', cookies);
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch {
      res.writeHead(502, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'Backend unreachable at ' + backend }));
    }
    return;
  }
  try {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    let file = url.pathname.replace(/\/$/, '') || '/index';
    if (!/^\/(?:(?:styles|scripts|assets\/(?:images(?:\/sponsors)?|fonts)|sponsors)\/)?[a-z0-9_.-]+(\.[a-z0-9]+)?$/i.test(file)) throw Error();
    if (!extname(file)) file += '.html';
    const data = await readFile(new URL('./dist' + file, import.meta.url));
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    const page=await readFile(new URL('./dist/404.html',import.meta.url)).catch(()=>null);
    res.writeHead(404,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}).end(req.method==='HEAD'?undefined:page||'Page not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Frontend at http://127.0.0.1:' + port + ' (API proxy -> ' + backend + ')'));
