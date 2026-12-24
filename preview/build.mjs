// Static-only build. Copy a fixed set of browser assets and assemble the HTML
// shells from the original templates. No framework, server entry or secrets.
import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {existsSync} from 'node:fs';

const root=fileURLToPath(new URL('../',import.meta.url));
// Keep the shared assets in public/. Interactive demo files override their live counterparts.
const resolve=file=>existsSync(path.join(root,'preview',file))?path.join(root,'preview',file):path.join(root,file);
const read=file=>readFile(resolve(file),'utf8');

export async function buildDemo(out=path.join(root,'dist'),embedded=false){
 const prefix=embedded?'/demo':'';
 function scope(text){
  if(!embedded)return text;
  // Scope only page references. Assets are handled separately so strings in
  // the storage, QR and reader libraries cannot change the saved records.
  return text.replace(/(["'`])\/(?=#|\?crew=|access\/|desk(?:\.html)?(?:['"?`]|$)|register(?:['"?`]|$))/g,'$1/demo/')
   .replaceAll("location.origin+'/'","location.origin+'/demo/'");
 }
 const write=(file,content)=>writeFile(path.join(out,file),scope(content));
 await rm(out,{recursive:true,force:true});
 await mkdir(path.join(out,'access'),{recursive:true});
 const publicAssets=`
   Caveat_700Bold.woff DMSans_400Regular.woff DMSans_700Bold.woff Title-400Regular.woff Title-400Regular_Italic.woff Title-700Bold.woff
   band.css design.css desk.css experience.css identity.css intro-version.css layout.css notices.css platform.css pointer.css registration.css station.css team.css
   coast.js crew.js daylight.js desk-common.js desk.js domains.js event-time.js glazing.js home-clock.js journey.js motion.js passes.js pointer.js programme.js qr.js railway.js registration.js station.js traveller.js weather.js
   anveshan-day.webp anveshan.webp carriage-steel.webp dawn-day.webp dawn.webp desk-day.webp desk.webp doors-day.webp doors.webp express.webp fuji.webp gat.webp hood.webp mark-day.webp mark.webp mid-day.webp mid.webp seat-day.webp seat.webp sky-patch.webp voyage.webp
   engraving.svg genesis-title.svg caveat-license.txt dm-sans-license.txt title-license.txt qr-license.txt reader-license.txt
 `.trim().split(/\s+/);
 for(const name of publicAssets){
  const file=resolve('public/'+name);
  if(/\.(css|js)$/.test(name))await write(name,await readFile(file,'utf8'));
  else await copyFile(file,path.join(out,name));
 }
 for(const name of ['demo','theme','organise','scan','reader']){
  await write(name+'.js',await read('backstage/'+name+'.js'));
 }
 await copyFile(resolve('mode.js'),path.join(out,'mode.js'));
 const palette=await read('backstage/console-style.html');
 const station=await read('backstage/station-style.html');
 const loader=await read('backstage/loader.html');
 const theme='<script src="/theme.js"></script>';
 const access=`<!doctype html>
 <html lang="en-IN"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Demo workspace · GENESIS 1.0</title><link rel="icon" href="/mark.webp">
 ${theme}<link rel="stylesheet" href="/desk.css">${palette}${station}</head>
 <body class="manage opening">
 ${loader}
 <header><a href="/#home" aria-label="GENESIS home"><img src="/mark.webp" alt="GENESIS 1.0"></a>
 <nav aria-label="Event workspace"><a href="#staff">Organiser desk</a><a href="#scan">Scan ID</a>
 <a href="/register">Registration</a><a href="/desk">Team dashboard</a></nav></header>
 <main id="desk" tabindex="-1"></main><div id="notice" role="status" hidden></div>
 ${['desk-common','reader','event-time','qr','passes','organise','scan'].map(name=>'<script src="/'+name+'.js"></script>').join('\n')}
 </body></html>`;
 async function page(filename,html){
  const head=`<head><meta charset="utf-8">
 <meta http-equiv="Content-Security-Policy" content="connect-src 'none'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'">
 <meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
 <script src="/demo.js"></script><script defer src="/mode.js" data-site-mode="demo" data-live="${embedded?'yes':'no'}"></script>`;
  html=html.replace('<meta charset="utf-8">','').replace('<html lang="en-IN">','<html lang="en-IN" data-workspace="demo">').replace('<head>',head);
  // All JS and stylesheets must come from this mode, even on a dual build.
  html=html.replace(/(src|href)="\/?([a-z0-9-]+\.(?:js|css))(?=[?"])/gi,'$1="'+prefix+'/$2');
  await write(filename,html);
 }
 await page('index.html',(await read('homepage.html')).replace(/<!-- launch\s+[\s\S]*?-->/g,'').replace(/<!-- \/?live -->/g,''));
 await page('register.html',(await read('registration-page.html')).replace('<!-- theme -->',()=>theme+palette));
 await page('desk.html',await read('desk.html'));
 await page('access/organiser.html',access);
 await page('access/night-shift.html',access);
 console.log('Built five static GENESIS demo pages.');
}
