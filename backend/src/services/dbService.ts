import { createClient, type Client, type InArgs } from '@libsql/client';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Database, Row, Statement } from '../models/types.js';

/**
 * Wraps a @libsql/client instance in a D1-compatible prepared-statement & batch interface.
 */
export function createDatabase(url: string, authToken?: string): { db: Database; client: Client } {
  const client = createClient({ url, authToken: authToken || undefined });

  function makeStatement(sql: string, args: unknown[] = []): Statement & { _query: { sql: string; args: InArgs } } {
    const _query = { sql, args: args as InArgs };
    return {
      _query,
      bind: (...values: unknown[]) => makeStatement(sql, values),
      async first<T = Row>() {
        const res = await client.execute(_query);
        return (res.rows[0] as T | undefined) ?? null;
      },
      async all<T = Row>() {
        const res = await client.execute(_query);
        return { results: res.rows as T[] };
      },
      async run() {
        const res = await client.execute(_query);
        return { meta: { changes: res.rowsAffected } };
      },
    };
  }

  const db: Database = {
    prepare: (sql: string) => makeStatement(sql),
    async batch(statements: Statement[]) {
      const queries = statements.map((s) => (s as ReturnType<typeof makeStatement>)._query);
      const results = await client.batch(queries, 'write');
      return results.map((r) => ({ meta: { changes: r.rowsAffected } }));
    },
  };

  return { db, client };
}

/**
 * Applies pending SQL migrations from drizzleDir using a _genesis_migrations ledger.
 */
export async function ensureMigrations(client: Client, drizzleDir: string) {
  await client.execute(
    'CREATE TABLE IF NOT EXISTS _genesis_migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)'
  );
  const applied = new Set(
    (await client.execute('SELECT name FROM _genesis_migrations')).rows.map((r) => String(r.name))
  );
  const files = (await readdir(drizzleDir))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const raw = await readFile(path.join(drizzleDir, file), 'utf8');
    const statements = raw
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sql of statements) {
      await client.execute(sql);
    }
    await client.execute({
      sql: 'INSERT INTO _genesis_migrations (name, applied_at) VALUES (?, ?)',
      args: [file, Date.now()],
    });
  }
}
