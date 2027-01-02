import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AuthUser, Database } from '../models/types.js';

const SESSION_COOKIE = 'genesis_session';
const STATE_COOKIE = 'genesis_oauth_state';

const SESSION_TTL_SEC = 60 * 60 * 8; // 8 hours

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
  if (!/^[a-zA-Z0-9_-]+$/.test(sig) || sig.length !== expected.length) return null;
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

  return null;
}

export const accountKey=(secret:string,email:string)=>sign('account\0'+email.trim().toLowerCase(),secret);
function session(c:Context,cfg:GoogleAuthConfig){
 const secret=cookieSecret(cfg);
 if(!secret)return null;
 const data=decodeToken<{userId:string;email:string;displayName?:string;exp:number;sid:string}>(getCookie(c,SESSION_COOKIE),secret);
 if(!data?.sid||!data.userId||!data.email||!Number.isSafeInteger(data.exp)||data.exp<=Date.now())return null;
 return {data,handle:sign('session\0'+data.sid,secret),account:accountKey(secret,data.email)};
}
// A valid signature assigns a rate budget only. resolveUser still checks D1 revocation.
export function signedAccountKey(c:Context,cfg:GoogleAuthConfig){
 return session(c,cfg)?.account;
}

export async function resolveUser(c:Context,cfg:GoogleAuthConfig,db:Database):Promise<AuthUser>{
 const cached=c.get('verifiedUser') as AuthUser|undefined;
 if(cached!==undefined)return cached;
 const current=session(c,cfg);
 if(!current)return null;
 const {data,handle,account}=current;
 const active=await db.prepare('SELECT 1 FROM v1_sessions WHERE handle=? AND account=? AND expires>?')
   .bind(handle,account,Date.now()).first();
 if(!active)return null;
 const user={userId:data.userId,email:data.email,displayName:data.displayName};
 c.set('verifiedUser',user);
 return user;
}

async function setSessionCookie(c:Context,cfg:GoogleAuthConfig,db:Database,userId:string,email:string,displayName?:string){
 const secret=cookieSecret(cfg);
 if(!secret)throw Error('Sign-in unavailable');
 const sid=randomBytes(32).toString('hex'),exp=Date.now()+SESSION_TTL_SEC*1000;
 await db.prepare('INSERT INTO v1_sessions(handle,account,expires) VALUES(?,?,?)')
   .bind(sign('session\0'+sid,secret),accountKey(secret,email),exp).run();
 const sessionToken=encodeToken({userId,displayName,email,exp,sid},secret);
  setCookie(c, SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: cfg.origin.startsWith('https://'),
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
}

export function safeReturnPath(value: string | undefined): string {
  return value === '/organisers' || value === '/desk' || value === '/' ? value : '/register';
}

export async function handleGoogleSignIn(c: Context, cfg: GoogleAuthConfig) {
  const returnTo = safeReturnPath(c.req.query('callbackUrl') || c.req.query('return_to'));
  if (!isGoogleAuthConfigured(cfg)) {
    return c.json({ error: 'Google OAuth is not configured.' }, 503);
  }
  const state = randomBytes(16).toString('hex');
  const verifier=randomBytes(48).toString('base64url');
  setCookie(c, STATE_COOKIE, encodeToken({ state, verifier, returnTo, exp: Date.now() + 600_000 }, cfg.secret!), {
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
    code_challenge_method:'S256',
    code_challenge:createHash('sha256').update(verifier).digest('base64url'),
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
    ...(loginHint ? { login_hint: loginHint } : {}),
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export async function handleGoogleCallback(c: Context, cfg: GoogleAuthConfig, db: Database) {
  if (!isGoogleAuthConfigured(cfg)) {
    return c.json({ error: 'Google OAuth is not configured.' }, 503);
  }
  const code = c.req.query('code');
  const state = c.req.query('state');
  const statePayload = decodeToken<{ state: string; verifier:string; returnTo: string; exp: number }>(
    getCookie(c, STATE_COOKIE),
    cfg.secret!
  );
  deleteCookie(c, STATE_COOKIE, { path: '/auth' });

  if (!code || !state || !statePayload?.verifier || statePayload.state !== state || statePayload.exp < Date.now()) {
    return c.text('Invalid or expired sign-in state. Please try again.', 400);
  }

  const redirectUri = `${cfg.origin.replace(/\/$/, '')}/auth/callback`;
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal:AbortSignal.timeout(10000), redirect:'error',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, code_verifier:statePayload.verifier,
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
    signal:AbortSignal.timeout(10000),redirect:'error',headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!userRes.ok) return c.text('Failed to load Google profile.', 502);
  const profile = (await userRes.json()) as { sub?: string; name?: string; given_name?: string; family_name?: string; email?: string; email_verified?: boolean };
  if (!profile.sub || !profile.email || profile.email_verified !== true) {
    return c.text('Verified Google email required.', 403);
  }

  const email = profile.email.trim().toLowerCase();
  const userId = `google:${profile.sub}`;
  if (db) {
    const now = Date.now();
    await db
      .prepare('INSERT INTO user_accounts(email,user_id,google_verified,created,updated) VALUES(?,?,1,?,?) ON CONFLICT(email) DO UPDATE SET user_id=excluded.user_id,google_verified=1,updated=excluded.updated')
      .bind(email, userId, now, now)
      .run();
  }
  const cleanName = (value: unknown) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  const name = cleanName(profile.name) || [cleanName(profile.given_name), cleanName(profile.family_name)].filter(Boolean).join(' ');
  await setSessionCookie(c, cfg, db, userId, email, name.length <= 80 ? name : undefined);
  return c.redirect(safeReturnPath(statePayload.returnTo));
}

export async function handleLogout(c:Context,cfg:GoogleAuthConfig,db:Database){
 if(c.req.header('origin')!==cfg.origin||c.req.header('x-genesis')!=='logout'||c.req.header('sec-fetch-site')==='cross-site')
  return c.json({error:'Sign out on the event site.'},403);
 const current=session(c,cfg);
 if(current)await db.prepare('DELETE FROM v1_sessions WHERE handle=?').bind(current.handle).run();
 deleteCookie(c,SESSION_COOKIE,{path:'/',secure:cfg.origin.startsWith('https://'),httpOnly:true,sameSite:'Lax'});
 return c.json({signedOut:true});
}
