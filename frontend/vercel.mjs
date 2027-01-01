// Vercel loads only this file. The release CLI maintains the shared settings
// and the live Worker URLs in vercel.base.json.
import base from './vercel.base.json' with { type: 'json' };

const { $schema, rewrites: live, ...shared } = base;
const branch = process.env.VERCEL_GIT_COMMIT_REF;
const environment = process.env.VERCEL_ENV;
const paths = ['/api/:path*', '/auth/:path*'];
let rewrites = [];

if (environment === 'production') {
  if (branch === 'production') {
    throw new Error('The Git branch named production is for testing. Keep main as the Vercel production branch.');
  }
  // Refuse to publish placeholder URLs or the test Worker as production.
  const api = live[0]?.destination?.split('/api/')[0] || '';
  if (!/^https:\/\/genesis-v1-api\.[a-z0-9-]+\.workers\.dev$/.test(api) ||
      live.length !== paths.length ||
      !paths.every(path => live.some(rule => rule.source === path && rule.destination === api + path))) {
    throw new Error('Configure the live Worker and run the production preflight before releasing.');
  }
  rewrites = live;
} else if (environment === 'preview' && branch === 'production') {
  const prefix = process.env.GENESIS_TEST_SUBDOMAIN?.trim();
  if (prefix) {
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(prefix) || prefix === 'your-subdomain') {
      throw new Error('Set GENESIS_TEST_SUBDOMAIN to the Workers account prefix only.');
    }
    const testApi = 'https://genesis-v1-api-test.' + prefix + '.workers.dev';
    rewrites = paths.map(source => ({source, destination: testApi + source}));
  }
}

// Other previews and previews without a configured test Worker are UI-only.
export const config = { ...shared, rewrites };
