// Only the standalone Vercel test project should use this entry point.
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { buildLive } from '../frontend/build.mjs';

const live = JSON.parse(await readFile(new URL('../frontend/site.json', import.meta.url), 'utf8'));
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
if (!host || !/^[a-z0-9][a-z0-9-]*\.vercel\.app$/.test(host)) {
  throw new Error('Use the separate test project’s .vercel.app domain and enable Vercel system environment variables.');
}
const origin = 'https://' + host;
if (origin === live.origin || host === 'genesis-10-pi.vercel.app') {
  throw new Error('Refusing to build the test frontend on the official event domain.');
}
const out = fileURLToPath(new URL('./dist/', import.meta.url));
// A branch marked Production on Vercel is still a test site for GENESIS.
await buildLive(out, { origin, environment: 'preview' });
console.log('GENESIS test website', origin);
if (!process.env.GENESIS_TEST_SUBDOMAIN?.trim()) {
  console.warn('UI only. Set GENESIS_TEST_SUBDOMAIN in the Vercel test project and redeploy to enable /api and /auth.');
}
