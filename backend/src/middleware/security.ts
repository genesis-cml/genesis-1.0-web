import type { MiddlewareHandler } from 'hono';


export function checkAuthOrigin(req: Request, allowedOrigin: string): boolean {
  if (req.headers.get('sec-fetch-site') === 'cross-site') return false;
  const reqOrigin = req.headers.get('origin');
  if (reqOrigin && reqOrigin !== allowedOrigin) return false;
  return true;
}

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  c.header('Cross-Origin-Resource-Policy','same-origin');
  if(new URL(c.req.url).protocol==='https:')c.header('Strict-Transport-Security','max-age=31536000');
  if(!c.res.headers.has('Content-Security-Policy'))
   c.header('Content-Security-Policy',(c.req.path.startsWith('/api/')||c.req.path.startsWith('/auth/')?"default-src 'none'; ":"")+"object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Frame-Options', 'DENY');
};
