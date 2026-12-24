export function demoRoutes(prefix){
 const headers={'X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(self), microphone=(), geolocation=()',
  'Cache-Control':'no-store'};
 const pages=['register','desk','access/organiser','access/night-shift'];
 return [
  {src:prefix?'^/demo/?$':'^/$',dest:prefix+'/index.html',headers},
  ...pages.map(page=>({src:'^'+prefix+'/'+page+'/?$',dest:prefix+'/'+page+'.html',headers}))
 ];
}
