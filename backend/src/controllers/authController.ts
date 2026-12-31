import type { Context } from 'hono';
import {
  handleGoogleCallback,
  handleGoogleSignIn,
  handleLogout,
  hashPassword,
  isGoogleAuthConfigured,
  resolveUser,
  setSessionCookie,
  verifyPassword,
  type GoogleAuthConfig,
} from '../services/authService.js';
import type { Database } from '../models/types.js';
import { checkAuthOrigin, createRateLimiter } from '../middleware/security.js';

export function createAuthController(db: Database, authConfig: GoogleAuthConfig) {
  const limiter = createRateLimiter(10, 15 * 60_000);

  return {
    signIn: (c: Context) => handleGoogleSignIn(c, authConfig),
    callback: (c: Context) => handleGoogleCallback(c, authConfig, db),
    logout: (c: Context) => handleLogout(c),

    async session(c: Context) {
      const user = resolveUser(c, authConfig);
      let hasPassword = false;
      if (user?.email) {
        const acc = await db
          .prepare('SELECT password_hash FROM user_accounts WHERE email=?')
          .bind(user.email.toLowerCase())
          .first<{ password_hash: string | null }>();
        hasPassword = Boolean(acc?.password_hash);
      }
      return c.json({
        authenticated: Boolean(user),
        googleConfigured: isGoogleAuthConfigured(authConfig),
        hasPassword,
        user: user ? { email: user.email } : null,
      });
    },

    async setPassword(c: Context) {
      if (!checkAuthOrigin(c.req.raw, authConfig.origin)) {
        return c.json({ error: 'Invalid request origin.' }, 403);
      }
      const user = resolveUser(c, authConfig);
      if (!user?.userId || !user.email) {
        return c.json({ error: 'Verify with Google first before setting a password.' }, 401);
      }
      const body = (await c.req.json().catch(() => null)) as { password?: string } | null;
      const password = typeof body?.password === 'string' ? body.password : '';
      if (password.length < 8 || password.length > 128) {
        return c.json({ error: 'Password must be between 8 and 128 characters.' }, 400);
      }
      const now = Date.now();
      const passwordHash = hashPassword(password);
      await db
        .prepare(
          'INSERT INTO user_accounts(email,user_id,password_hash,google_verified,created,updated) VALUES(?,?,?,1,?,?) ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash,updated=excluded.updated'
        )
        .bind(user.email.toLowerCase(), user.userId, passwordHash, now, now)
        .run();
      return c.json({ saved: true });
    },

    async login(c: Context) {
      if (!checkAuthOrigin(c.req.raw, authConfig.origin)) {
        return c.json({ error: 'Invalid request origin.' }, 403);
      }
      const body = (await c.req.json().catch(() => null)) as { email?: string; password?: string } | null;
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return c.json({ error: 'Enter a valid email address.' }, 400);
      }
      const ip =
        c.req.header('cf-connecting-ip') ||
        c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
        'local';
      const rateKey = `${ip}:${email}`;
      if (limiter.isLimited(rateKey)) {
        return c.json({ error: 'Too many attempts. Please wait 15 minutes or sign in with Google.' }, 429);
      }
      if (password.length < 8 || password.length > 128) {
        return c.json({ error: 'Invalid email or password.' }, 401);
      }
      const acc = await db
        .prepare('SELECT user_id, password_hash FROM user_accounts WHERE email=?')
        .bind(email)
        .first<{ user_id: string; password_hash: string | null }>();

      if (!acc?.password_hash || !verifyPassword(password, acc.password_hash)) {
        return c.json({ error: 'Invalid email or password.' }, 401);
      }
      limiter.clear(rateKey);
      setSessionCookie(c, authConfig, acc.user_id, email);
      return c.json({ authenticated: true, email });
    },
  };
}
