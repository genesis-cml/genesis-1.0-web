import {env} from 'cloudflare:workers';
import {getChatGPTUser, chatGPTSignInPath} from '../../chatgpt-auth';
import {accessFor} from '../../../lib/event';
import scan from '../../../backstage/scan.js?raw';
import reader from '../../../backstage/reader.js?raw';
import organiser from '../../../backstage/organise.js?raw';
import demo from '../../../backstage/demo.js?raw';
import signIn from '../../../backstage/sign-in.html?raw';
import registeredForm from '../../../backstage/registered-email.html?raw';
import demoChoice from '../../../backstage/demo-choice.html?raw';
import entryScript from '../../../backstage/sign-in.js?raw';
import theme from '../../../backstage/theme.js?raw';
import loader from '../../../backstage/loader.html?raw';
// Keep CSS inside the role-specific HTML so it stays out of public bundles.
import styles from '../../../backstage/station-style.html?raw';
import sharedStyles from '../../../backstage/console-style.html?raw';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff'};
const staffPath='/access/night-shift';
const organiserPath='/access/organiser';
export async function GET(request:Request){
 const url=new URL(request.url);
 const entrance=url.pathname.replace(/\/$/,'');
 const fromSite=entrance===organiserPath;
 const mode=url.searchParams.get('mode');
 // The public organiser demo uses sample data only; live operations stay role-protected.
 if(!fromSite&&entrance!==staffPath)
  return new Response('Page not found.',{status:404,headers});
 const livePath=entrance+'?mode=live';
 const isDemo=mode==='demo';
 const live=mode==='live';
 // The demo only runs a local data provider. The existing identity checks
 // remain mandatory on every live page and independently on every API call.
 const user=isDemo?null:await getChatGPTUser();
 if(live&&!user)return new Response(null,{status:302,headers:{...headers,Location:chatGPTSignInPath(livePath)}});
 const access=user?await accessFor(env.DB!,user,env.GENESIS_OWNER||process.env.GENESIS_OWNER):null;
 const allowed=fromSite?access?.admin:access?.scanner;
 const denied=live&&!allowed;
 const login=(!live&&!isDemo)||denied;
 const admin=!login&&(isDemo||access?.admin);
 const nonce=crypto.randomUUID().replaceAll('-','');
 const script=(code:string)=>'<script nonce="'+nonce+'">'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
 const file=(name:string)=>'<script src="/'+name+'.js"></script>';
 function signInPage(){
  let options=registeredForm+(fromSite?'':demoChoice);
  const emailForm=!fromSite||allowed;
  if(fromSite&&!user){
   options='<p>Use the ChatGPT account linked to your registered organiser email.</p>'+
    '<a class="button entry-action" href="'+chatGPTSignInPath(organiserPath)+'">Sign in with ChatGPT</a>';
  }else if(!emailForm){
   options='<p>Your account doesn’t have organiser access. Ask the event owner to add your registered email.</p>'+
    '<a class="button secondary entry-action" href="/#home">Return to event</a>';
  }
  if(fromSite)options+='<a class="button secondary entry-action" href="/access/night-shift?mode=demo">Open sample demo</a><small>Sample data only. Demo changes reset on reload.</small>';
  const init="drawTheme();document.getElementById('entry-scene').innerHTML=railway();";
  const email=allowed?user?.email.trim().toLowerCase():'';
  return signIn.replace('<!-- entry-options -->',options)+script(init+(emailForm?
   'const registeredEmail='+JSON.stringify(email)+';const deniedAccess='+denied+';\n'+entryScript:''));
 }
 const page=login?'Organiser sign-in':isDemo?'Demo workspace':'Event operations';
 const markup=`<!doctype html><html lang="en-IN" data-workspace="${login?'login':isDemo?'demo':'live'}"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${page} · GENESIS 1.0</title><link rel="icon" href="/mark.webp">
 ${script(theme)}<link rel="stylesheet" href="/desk.css">${sharedStyles}${admin?styles:''}</head>
 <body class="manage ${login?'entry':'opening'}">${login?
 signInPage():
 `${loader}<header><a href="/#home" aria-label="GENESIS home"><img src="/mark.webp" alt="GENESIS 1.0"></a>
 <nav aria-label="Event workspace">${admin?'<a href="#staff">Organiser desk</a>':''}<a href="#scan">Scan ID</a><a href="/register?preview=demo">Registration demo</a><a href="/desk?preview=team">Team dashboard demo</a></nav></header>
 <main id="desk" tabindex="-1"></main><div id="notice" role="status" hidden></div>
 ${file('desk-common')}${isDemo?script(demo):''}${script(reader)}
 ${admin?file('event-time')+file('qr')+file('passes')+script(organiser):''}
 ${script(scan)}`}
 </body></html>`;
 return new Response(markup,{status:denied?404:200,headers:{...headers,'Content-Type':'text/html; charset=utf-8',
  'Content-Security-Policy':"default-src 'self'; script-src 'self' 'nonce-"+nonce+"'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; connect-src "+(isDemo||login?"'none'":"'self'"),
  'Permissions-Policy':'camera=(self), microphone=(), geolocation=()'}});
}
