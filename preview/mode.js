// Navigate to a fresh page so neither form values nor access codes cross modes.
(()=>{
 const script=document.currentScript;
 const demo=script.dataset.siteMode==='demo';
 const enabled=script.dataset.live==='yes';
 const base=demo&&enabled?'/demo':'';
 const path=location.pathname.slice(base.length).replace(/\/$/,'').replace(/\.html$/,'');
 const page=['/desk','/register','/access/organiser','/access/night-shift'].includes(path)?path:'/';
 function target(){
  const fragment=page==='/'&&/^#[a-z-]+$/.test(location.hash)?location.hash:
  page.startsWith('/access/')&&location.hash==='#scan'?'#scan':'';
  return (demo?'':'/demo')+page+fragment;
 }
 // Older bookmarked preview URLs should also open the isolated demo.
 const params=new URLSearchParams(location.search);
 if(!demo&&(params.get('mode')==='demo'||['team','demo'].includes(params.get('preview')))){
  location.replace(target());return;
 }
 function render(){
  if(document.getElementById('genesis-mode'))return;
  const host=document.createElement('div');
  host.id='genesis-mode';
  const band=document.querySelector('.updates-inner');
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
   :host{--bg:#211e2b;--text:#fffaf6;--soft:#d2cdda;--edge:#fff3;--accent:#dec7ff;--on:#281d35;
    position:fixed;bottom:calc(15px + env(safe-area-inset-bottom));right:16px;z-index:72;
    color:var(--text);font:14px/1.5 DM,system-ui,sans-serif;letter-spacing:normal;text-align:left;pointer-events:auto}
   :host(.inline){position:static;flex-shrink:0;margin-left:12px}
   :host-context([data-theme=light]){--bg:#fffaf3;--text:#2b2424;--soft:#635754;--edge:#44342b33;--accent:#573b35;--on:#fff}
   *{box-sizing:border-box}
   button{cursor:pointer;border:1px solid var(--edge);border-radius:9px;background:var(--bg);color:var(--text);font:inherit;font-weight:700;min-height:42px;padding:8px 14px}
   button:hover:not(:disabled){border-color:var(--accent)}
   button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
   #mode-button{display:flex;align-items:center;gap:7px;padding:6px 11px;min-height:34px;border-radius:20px;font-size:13px;box-shadow:0 3px 15px #0002}
   #mode-button:before{content:"";width:7px;height:7px;border-radius:50%;background:${demo?'#bd96f2':'#39be8a'}}
   #mode-button svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
   dialog{margin:auto;padding:24px;position:fixed;inset:0;color:var(--text);background:var(--bg);border:1px solid var(--edge);
    width:min(390px,91vw);border-radius:18px;box-shadow:0 24px 70px #0805124d;font:inherit}
   dialog::backdrop{background:#0b0818a8;backdrop-filter:blur(4px)}
   h2{font-size:21px;line-height:1.2;margin:0 0 12px;letter-spacing:-.03em}
   p{color:var(--soft);margin:0 0 20px}
   .actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}
   #switch{background:var(--accent);color:var(--on);border-color:transparent}
   #switch:disabled{opacity:.55;cursor:default}
   @media(max-width:600px){:host{right:10px;bottom:calc(10px + env(safe-area-inset-bottom))}#mode-button{font-size:12px;min-height:32px}}
   @media print{:host{display:none!important}}
  </style>
  <button type="button" id="mode-button" aria-label="Switch mode. Currently ${demo?'demo':'live'}" aria-haspopup="dialog">
   ${demo?'Demo':'Live'}<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 6h13l-3-3m4 9H3l3 3"/></svg>
  </button>
  <dialog aria-labelledby="mode-title">
   <h2 id="mode-title">${demo?'Demo mode':'Live mode'}</h2>
   <p>${!enabled?'This preview stores changes in this browser. Live mode is off for this build.':
    demo?'Live mode uses the real event backend. Demo records and files stay in this browser. Unsaved changes will be lost.':
    'Demo mode uses local sample records. Your live session stays signed in. Unsaved changes will be lost.'}</p>
   <div class="actions"><button id="stay" type="button">${enabled?'Cancel':'Close'}</button>
   <button id="switch" type="button" ${enabled?'':'disabled'}>${demo?'Switch to live':'Switch to demo'}</button></div>
  </dialog>`;
  const modal=root.querySelector('dialog');
  root.querySelector('#mode-button').onclick=()=>modal.showModal();
  root.querySelector('#stay').onclick=()=>modal.close();
  modal.onclick=event=>{if(event.target===modal){
   const box=modal.getBoundingClientRect();
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)modal.close();
  }};
  if(enabled)root.querySelector('#switch').onclick=()=>location.assign(target());
  function place(){
   const inline=band&&!band.parentElement.hidden;
   host.classList.toggle('inline',!!inline);
   (inline?band:document.body).append(host);
  }
  place();
  if(band)new MutationObserver(place).observe(band.parentElement,{attributes:true,attributeFilter:['hidden']});
  const style=document.createElement('style');
  style.textContent='.opening #genesis-mode,.still-intro #genesis-mode,.welcome #genesis-mode,body.opening #genesis-mode{visibility:hidden}html:has(#genesis-mode){scroll-padding-bottom:62px}';
  document.head.append(style);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();
