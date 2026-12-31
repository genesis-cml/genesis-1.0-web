import type { Context } from 'hono';
import { resolveUser, type GoogleAuthConfig } from '../services/authService.js';
import { serve as handleEvent } from '../services/eventService.js';
import type { EventEnv } from '../models/types.js';

const PUBLIC_OPS = new Set([
  'programme',
  'home',
  'spots',
  'pass',
  'registration',
  'apply',
  'pay',
  'myTeam',
  'team',
  'submit',
  'download',
  'submitGithub',
]);

export function createDeskController(env: EventEnv, authConfig: GoogleAuthConfig) {
  return {
    async handle(c: Context) {
      let op = '';
      const ct = c.req.header('content-type') || '';
      if (ct.includes('application/json')) {
        const body = (await c.req.raw.clone().json().catch(() => null)) as { op?: unknown } | null;
        op = typeof body?.op === 'string' ? body.op : '';
      } else if (ct.includes('multipart/form-data')) {
        const form = await c.req.raw.clone().formData().catch(() => null);
        const val = form?.get('op');
        op = typeof val === 'string' ? val : '';
      }
      if (!PUBLIC_OPS.has(op)) {
        return c.json({ error: 'Organiser operations are disabled on the public server.' }, 403);
      }
      const user = resolveUser(c, authConfig);
      return handleEvent(c.req.raw, env, user, env.GENESIS_OWNER);
    },
  };
}
