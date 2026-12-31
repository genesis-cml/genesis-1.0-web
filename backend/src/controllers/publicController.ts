import type { Context } from 'hono';
import { isGoogleAuthConfigured, type GoogleAuthConfig } from '../services/authService.js';
import type { Bucket, Database, EventEnv } from '../models/types.js';
import { checkAuthOrigin } from '../middleware/security.js';

export function createPublicController(
  db: Database,
  bucket: Bucket,
  env: EventEnv,
  authConfig: GoogleAuthConfig,
  storageMode: string,
  partnerToEmail: string
) {
  return {
    async health(c: Context) {
      let dbReady = false;
      try {
        await db.prepare('SELECT 1 AS ready FROM (SELECT count(*) FROM pass_inbox)').first();
        dbReady = true;
      } catch {}
      const storageReady = bucket.ping ? await bucket.ping() : true;
      const ok = Boolean(dbReady && storageReady && env.GENESIS_APPLICATION_KEY && env.GENESIS_OWNER);
      return c.json(
        {
          ok,
          storage: storageMode,
          storageReady,
          db: dbReady ? 'ready' : 'error',
          auth: isGoogleAuthConfigured(authConfig) ? 'google' : 'unconfigured',
        },
        ok ? 200 : 503
      );
    },

    async portrait(c: Context) {
      const key = c.req.query('id');
      if (!key || !/^[0-9a-f]{32}$/.test(key)) return c.body(null, 404);
      const active = await db
        .prepare(
          'SELECT 1 FROM people WHERE photo=? AND active=1 AND COALESCE((SELECT crewLive FROM programme WHERE id=1),1)=1'
        )
        .bind(key)
        .first();
      if (!active) return c.body(null, 404);
      const photo = await bucket.get('people/' + key);
      if (!photo) return c.body(null, 404);
      return new Response(photo.body, {
        headers: {
          'Content-Type': photo.httpMetadata?.contentType || 'image/jpeg',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    },

    async partner(c: Context) {
      if (!checkAuthOrigin(c.req.raw, authConfig.origin)) {
        return c.json({ error: 'Invalid request origin.' }, 403);
      }
      const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return c.json({ error: 'Invalid request.' }, 400);
      const str = (v: unknown, max: number, optional = false) => {
        const s = typeof v === 'string' ? v.trim() : '';
        if ((!optional && !s) || s.length > max) return null;
        return s;
      };
      const name = str(body.name, 80);
      const org = str(body.org, 100);
      const email = str(body.email, 128)?.toLowerCase() ?? null;
      const phone = str(body.phone ?? '', 24, true) ?? '';
      const interest = str(body.interest, 60);
      const offer = str(body.offer ?? '', 150, true) ?? '';
      const message = str(body.message, 600);
      if (!name || !org || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !interest || !message) {
        return c.json({ error: 'Please fill in all required fields with a valid email.' }, 400);
      }
      const id = crypto.randomUUID().replaceAll('-', '');
      const now = Date.now();
      let emailed = false;
      if (env.RESEND_API_KEY && env.GENESIS_FROM) {
        try {
          const text = [
            `Partnership enquiry from ${name} (${org})`,
            `Email: ${email}`,
            phone ? `Phone: ${phone}` : '',
            `Interest: ${interest}`,
            offer ? `Proposed contribution: ${offer}` : '',
            '',
            message,
          ]
            .filter(Boolean)
            .join('\n');
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            signal: AbortSignal.timeout(4000),
            headers: {
              Authorization: `Bearer ${env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: env.GENESIS_FROM,
              to: [partnerToEmail],
              reply_to: email,
              subject: `GENESIS 1.0 | ${interest} | ${org}`,
              text,
            }),
          });
          emailed = res.ok;
        } catch {
          console.error('Partner email delivery failed');
        }
      }
      await db
        .prepare(
          'INSERT INTO partner_enquiries(id,name,org,email,phone,interest,offer,message,emailed,created) VALUES(?,?,?,?,?,?,?,?,?,?)'
        )
        .bind(id, name, org, email, phone, interest, offer, message, emailed ? 1 : 0, now)
        .run();
      return c.json({ saved: true, emailed, id });
    },
  };
}
