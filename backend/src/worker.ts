import { createClient, type InArgs } from '@libsql/client/web';
import { createApp } from './routes/index.js';
import type { Bucket, Database, Row, Statement } from './models/types.js';

export interface WorkerEnv {
  DB?: any;
  BUCKET: any;
  ASSETS: { fetch(req: Request): Promise<Response> };
  TURSO_DATABASE_URL?: string;
  TURSO_AUTH_TOKEN?: string;
  GENESIS_ORIGIN: string;
  GENESIS_OWNER: string;
  GENESIS_APPLICATION_KEY: string;
  AUTH_SECRET: string;
  AUTH_GOOGLE_ID: string;
  AUTH_GOOGLE_SECRET: string;
  GENESIS_FROM?: string;
  RESEND_API_KEY?: string;
  PARTNER_TO_EMAIL?: string;
}

function wrapTurso(url: string, authToken?: string): Database {
  const client = createClient({ url, authToken });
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
  return {
    prepare: (sql: string) => makeStatement(sql),
    async batch(statements: Statement[]) {
      const queries = statements.map((s) => (s as ReturnType<typeof makeStatement>)._query);
      const results = await client.batch(queries, 'write');
      return results.map((r) => ({ meta: { changes: r.rowsAffected } }));
    },
  };
}

function wrapR2(r2: any): Bucket {
  return {
    async put(key, data, options) {
      await r2.put(key, data, options);
    },
    async get(key) {
      const obj = await r2.get(key);
      if (!obj) return null;
      return {
        body: obj.body,
        arrayBuffer: () => obj.arrayBuffer(),
        size: obj.size,
        httpMetadata: obj.httpMetadata,
      };
    },
    async delete(key) {
      await r2.delete(key);
    },
    async ping() {
      try {
        await r2.list({ limit: 1 });
        return true;
      } catch {
        return false;
      }
    },
  };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/auth/')) {
      return env.ASSETS.fetch(request);
    }

    const db: Database = env.TURSO_DATABASE_URL
      ? wrapTurso(env.TURSO_DATABASE_URL, env.TURSO_AUTH_TOKEN)
      : env.DB;

    const app = createApp({
      db,
      bucket: wrapR2(env.BUCKET),
      storageMode: 'r2',
      partnerToEmail: env.PARTNER_TO_EMAIL,
      env: {
        DB: db,
        BUCKET: wrapR2(env.BUCKET),
        GENESIS_OWNER: env.GENESIS_OWNER,
        GENESIS_APPLICATION_KEY: env.GENESIS_APPLICATION_KEY,
        GENESIS_FROM: env.GENESIS_FROM,
        GENESIS_ORIGIN: env.GENESIS_ORIGIN,
        RESEND_API_KEY: env.RESEND_API_KEY,
      },
      authConfig: {
        secret: env.AUTH_SECRET,
        clientId: env.AUTH_GOOGLE_ID,
        clientSecret: env.AUTH_GOOGLE_SECRET,
        origin: env.GENESIS_ORIGIN,
      },
    });

    return app.fetch(request);
  },
};
