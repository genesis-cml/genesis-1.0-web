import {fileURLToPath} from 'node:url';
import {createClient} from '@libsql/client';
import {readFile, readdir} from 'node:fs/promises';

export async function migrate(client) {
  const dir = new URL('../drizzle/', import.meta.url);
  const files = (await readdir(dir)).filter(name => /^\d+_.*\.sql$/.test(name)).sort();
  const tx = await client.transaction('write');
  try {
    await tx.execute('CREATE TABLE IF NOT EXISTS genesis_migrations (name TEXT PRIMARY KEY)');
    const applied = new Set((await tx.execute('SELECT name FROM genesis_migrations')).rows.map(row => row.name));
    for (const name of files) {
      if (applied.has(name)) continue;
      const sql = await readFile(new URL(name, dir), 'utf8');
      for (const part of sql.split('--> statement-breakpoint').filter(part => part.trim())) await tx.execute(part);
      await tx.execute({sql:'INSERT INTO genesis_migrations VALUES (?)', args:[name]});
    }
    await tx.commit();
  } finally { tx.close(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const client = createClient({url:process.env.TURSO_DATABASE_URL, authToken:process.env.TURSO_AUTH_TOKEN});
  try { await migrate(client); console.log('GENESIS database migrations applied.'); }
  finally { client.close(); }
}
