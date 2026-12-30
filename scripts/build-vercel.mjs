// Package the event UI and its server routes using Vercel's Build Output API.
import {build} from 'esbuild';
import {copyFile, readdir, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'.vercel/output');
const assets=path.join(out,'static'), fn=path.join(out,'functions/genesis.func');
await rm(out,{recursive:true,force:true});
await mkdir(assets,{recursive:true});
await mkdir(fn,{recursive:true});

function googleLabels(text) {
  return text.replaceAll('/signin-with-chatgpt?return_to=', '/auth/signin?callbackUrl=')
    .replaceAll('ChatGPT', 'Google');
}
// Explicit asset manifest. Uploaded records and development files never enter the site output.
const brandDir=path.join(root,'public','sponsors');
 const brands=(await readdir(brandDir,{withFileTypes:true})).filter(f=>f.isFile()&&/\.(?:png|jpe?g|webp|avif|svg)$/i.test(f.name));
 if(brands.length)await mkdir(path.join(assets,'sponsors'),{recursive:true});
 for(const brand of brands)await copyFile(path.join(brandDir,brand.name),path.join(assets,'sponsors',brand.name));
 const publicAssets=`
  Caveat_700Bold.woff DMSans_400Regular.woff DMSans_700Bold.woff Title-400Regular.woff Title-400Regular_Italic.woff Title-700Bold.woff
  band.css design.css desk.css experience.css identity.css intro-version.css layout.css notices.css platform.css pointer.css registration.css station.css team.css
  coast.js courtyard.css sponsors.js local-train.webp viaduct.webp viaduct-day.webp crew.js daylight.js desk-common.js desk.js domains.js event-time.js glazing.js home-clock.js journey.js motion.js passes.js pointer.js programme.js qr.js railway.js registration.js station.js traveller.js weather.js lake-air.js
  anveshan-day.webp anveshan.webp carriage-steel.webp dawn-day.webp dawn.webp desk-day.webp desk.webp doors-day.webp doors.webp express.webp fuji.webp gat.webp hood.webp mark-day.webp mark.webp mid-day.webp mid.webp seat-day.webp seat.webp sky-patch.webp voyage.webp
  ink.svg ink-day.svg fude.svg sweep.svg Mincho.woff Noren.woff mincho-license.txt shore.webp lane.webp shore-day.webp lane-day.webp wagasa-day.webp lakeside-day.webp kawaguchi.webp kawaguchi-night.webp journey.webp chochin.svg directory.js directory.css ridges.svg matsuri.css matsuri.js shrine.css shrine.js fox-mask.svg passenger.webp prints-a.webp prints-b.webp prints-c.webp waves.svg campus.webp campus-day.webp wagasa.webp kyoto.webp lakeside.webp torii.webp cinema.css cinema.js scenes.js companion.css breeze.css sakura.js
   engraving.svg genesis-title.svg caveat-license.txt dm-sans-license.txt title-license.txt qr-license.txt reader-license.txt
`.trim().split(/\s+/);
for (const name of publicAssets) {
  const source=path.join(root,'public',name), dest=path.join(assets,name);
  if (name==='desk-common.js') {
    const transfer=await readFile(path.join(root,'hosting/vercel/transfer-client.js'),'utf8');
    await writeFile(dest,transfer+'\n'+await readFile(source,'utf8'));
  } else if (name==='registration.js') await writeFile(dest,googleLabels(await readFile(source,'utf8')));
  else await copyFile(source,dest);
}
const homepage=await readFile(path.join(root,'homepage.html'),'utf8');
await writeFile(path.join(assets,'index.html'),homepage.replace(/<!-- launch\s+[\s\S]*?-->/g,'').replace(/<!-- \/?live -->/g,''));

await build({
  entryPoints:[path.join(root,'hosting/vercel/handler.mjs')],outfile:path.join(fn,'index.mjs'),
  bundle:true,platform:'node',target:'node22',format:'esm',logLevel:'warning',
  banner:{js:"import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);"},
  plugins:[{name:'event-runtime',setup(plugin) {
    plugin.onResolve({filter:/^cloudflare:workers$/},()=>({path:path.join(root,'hosting/vercel/runtime.mjs')}));
    plugin.onResolve({filter:/\/chatgpt-auth$/},()=>({path:path.join(root,'hosting/vercel/identity.mjs')}));
    plugin.onResolve({filter:/\?raw$/},args=>({path:path.resolve(args.resolveDir,args.path.slice(0,-4)),namespace:'raw'}));
    plugin.onLoad({filter:/.*/,namespace:'raw'},async args=>({loader:'text',contents:googleLabels(await readFile(args.path,'utf8'))}));
    plugin.onLoad({filter:/app\/access\/\[entry\]\/route\.ts$/},async args=>({
      loader:'ts',resolveDir:path.dirname(args.path),
      contents:(await readFile(args.path,'utf8')).replaceAll('ChatGPT account','Google account').replaceAll('with ChatGPT','with Google'),
    }));
  }}],
});
await writeFile(path.join(fn,'.vc-config.json'),JSON.stringify({runtime:'nodejs22.x',handler:'index.mjs',launcherType:'Nodejs',shouldAddHelpers:false,maxDuration:60}));
const routes=[
  {src:'^/$',dest:'/index.html'},
  {src:'^/(register|desk|access/(?:organiser|night-shift)|api/(?:desk|health|portrait)|auth/[a-z]+(?:/google)?)/?$',dest:'/genesis?__genesis=/$1'},
  {handle:'filesystem'},
];
await writeFile(path.join(out,'config.json'),JSON.stringify({version:3,routes},null,2));
console.log('Built the complete GENESIS app in .vercel/output.');
