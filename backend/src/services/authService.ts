import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AuthUser, Database } from '../models/types.js';

const SESSION_COOKIE = 'genesis_session';
const STATE_COOKIE = 'genesis_oauth_state';
const PENDING_COOKIE = 'genesis_pending_signup';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

export interface GoogleAuthConfig {
  secret?: string;
  clientId?: string;
  clientSecret?: string;
  origin: string;
  devEmail?: string;
  devUserId?: string;
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function encodeToken(data: object, secret: string): string {
  const body = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  return `${body}.${sign(body, secret)}`;
}

function decodeToken<T>(token: string | undefined, secret: string): T | null {
  if (!token) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(body, secret);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function isGoogleAuthConfigured(cfg: GoogleAuthConfig): boolean {
  return Boolean(cfg.secret && cfg.clientId && cfg.clientSecret);
}

function cookieSecret(cfg: GoogleAuthConfig): string | null {
  if (cfg.secret) return cfg.secret;
  if (process.env.NODE_ENV !== 'production') return 'genesis-local-dev-secret';
  return null;
}

export function resolveUser(c: Context, cfg: GoogleAuthConfig): AuthUser {
  const secret = cookieSecret(cfg);
  if (secret) {
    const raw = getCookie(c, SESSION_COOKIE);
    const session = decodeToken<{ userId: string; email: string; exp: number }>(raw, secret);
    if (session && session.exp > Date.now() && session.userId && session.email) {
      return { userId: session.userId, email: session.email };
    }
  }
  return null;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

export function setPendingSignupCookie(
  c: Context,
  cfg: GoogleAuthConfig,
  email: string,
  passwordHash: string,
  mode: 'signup' | 'reset',
  returnTo: string
) {
  const secret = cookieSecret(cfg);
  if (!secret) throw new Error('AUTH_SECRET is required');
  setCookie(
    c,
    PENDING_COOKIE,
    encodeToken({ email: email.trim().toLowerCase(), passwordHash, mode, returnTo, exp: Date.now() + 600_000 }, secret),
    {
      httpOnly: true,
      sameSite: 'Lax',
      secure: cfg.origin.startsWith('https://'),
      path: '/',
      maxAge: 600,
    }
  );
}

export function setSessionCookie(c: Context, cfg: GoogleAuthConfig, userId: string, email: string) {
  const secret = cookieSecret(cfg);
  if (!secret) throw new Error('AUTH_SECRET is required');
  const sessionToken = encodeToken(
    { userId, email: email.trim().toLowerCase(), exp: Date.now() + SESSION_TTL_SEC * 1000 },
    secret
  );
  setCookie(c, SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: cfg.origin.startsWith('https://'),
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
}

export function safeReturnPath(value: string | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/register';
  return value;
}

export async function handleGoogleSignIn(c: Context, cfg: GoogleAuthConfig) {
  const returnTo = safeReturnPath(c.req.query('callbackUrl') || c.req.query('return_to'));
  if (!isGoogleAuthConfigured(cfg)) {
    return c.json({ error: 'Google OAuth is not configured.' }, 503);
  }
  const state = randomBytes(16).toString('hex');
  setCookie(c, STATE_COOKIE, encodeToken({ state, returnTo, exp: Date.now() + 600_000 }, cfg.secret!), {
    httpOnly: true,
    sameSite: 'Lax',
    secure: cfg.origin.startsWith('https://'),
    path: '/auth',
    maxAge: 600,
  });

  const redirectUri = `${cfg.origin.replace(/\/$/, '')}/auth/callback`;
  const loginHint = c.req.query('login_hint');
  const params = new URLSearchParams({
    client_id: cfg.clientId!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
    ...(loginHint ? { login_hint: loginHint } : {}),
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export async function handleGoogleCallback(c: Context, cfg: GoogleAuthConfig, db?: Database) {
  if (!isGoogleAuthConfigured(cfg)) {
    return c.json({ error: 'Google OAuth is not configured.' }, 503);
  }
  const code = c.req.query('code');
  const state = c.req.query('state');
  const statePayload = decodeToken<{ state: string; returnTo: string; exp: number }>(
    getCookie(c, STATE_COOKIE),
    cfg.secret!
  );
  deleteCookie(c, STATE_COOKIE, { path: '/auth' });

  if (!code || !state || !statePayload || statePayload.state !== state || statePayload.exp < Date.now()) {
    return c.text('Invalid or expired sign-in state. Please try again.', 400);
  }

  const redirectUri = `${cfg.origin.replace(/\/$/, '')}/auth/callback`;
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: cfg.clientId!,
      client_secret: cfg.clientSecret!,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) return c.text('Google token exchange failed.', 502);
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return c.text('Missing access token.', 502);

  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!userRes.ok) return c.text('Failed to load Google profile.', 502);
  const profile = (await userRes.json()) as { sub?: string; email?: string; email_verified?: boolean };
  if (!profile.sub || !profile.email || profile.email_verified !== true) {
    return c.text('Verified Google email required.', 403);
  }

  const email = profile.email.trim().toLowerCase();
  const userId = `google:${profile.sub}`;
  const secret = cookieSecret(cfg);
  const pending = secret
    ? decodeToken<{ email: string; passwordHash: string; mode: 'signup' | 'reset'; returnTo: string; exp: number }>(
        getCookie(c, PENDING_COOKIE),
        secret
      )
    : null;
  deleteCookie(c, PENDING_COOKIE, { path: '/' });

  if (pending && pending.exp > Date.now()) {
    if (pending.email !== email) {
      const target = new URL(safeReturnPath(pending.returnTo), cfg.origin);
      target.searchParams.set('auth_error', `You entered ${pending.email}, but verified with ${email}. Use the same Google account.`);
      return c.redirect(target.pathname + target.search);
    }
    if (db) {
      const now = Date.now();
      await db
        .prepare(
          'INSERT INTO user_accounts(email,user_id,password_hash,google_verified,created,updated) VALUES(?,?,?,1,?,?) ON CONFLICT(email) DO UPDATE SET user_id=excluded.user_id,password_hash=excluded.password_hash,google_verified=1,updated=excluded.updated'
        )
        .bind(email, userId, pending.passwordHash, now, now)
        .run();
    }
    setSessionCookie(c, cfg, userId, email);
    return c.redirect(safeReturnPath(pending.returnTo));
  }

  if (db) {
    const now = Date.now();
    await db
      .prepare(
        'INSERT INTO user_accounts(email,user_id,google_verified,created,updated) VALUES(?,?,1,?,?) ON CONFLICT(email) DO UPDATE SET user_id=excluded.user_id,google_verified=1,updated=excluded.updated'
      )
      .bind(email, userId, now, now)
      .run();
  }
  setSessionCookie(c, cfg, userId, email);

  return c.redirect(safeReturnPath(statePayload.returnTo));
}

export function handleLogout(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  const returnTo = safeReturnPath(c.req.query('return_to') || '/');
  return c.redirect(returnTo);
}
