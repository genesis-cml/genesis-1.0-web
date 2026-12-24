// Initialise a fresh local installation. Never modify an existing database.
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
if (!existsSync('dist/server/wrangler.json')) throw new Error('Run npm run build from the project root first.');
if (existsSync('.wrangler/state/v3/d1')) {
  console.error('Existing local database detected. No changes made. For pending migrations see RUNTIME.md.');
  process.exit(1);
}
const files = readdirSync('drizzle').filter(s => /^\d+_[\w-]+\.sql$/.test(s)).sort();
if (!files.length) throw new Error('No SQL migrations found.');
for (const file of files) {
  console.log('Applying', file);
  const result = spawnSync(process.execPath, [
    '--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js',
    'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json',
    '--persist-to', '.wrangler/state', '--file', 'drizzle/' + file
  ], {stdio:'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('Fresh local database ready.');
