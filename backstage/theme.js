const symbols={
 scan:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m0-4h18M8 7v2m4-2v2m4-2v2M8 15v2m4-2v2m4-2v2"/>',
 moon:'<path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 back:'<path d="m10 5-7 7 7 7M3 12h18"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 done:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 camera:'<path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
 light:'<path d="M6 2h12v5l-3 4v10H9V11L6 7zM6 6h12m-6 7v2"/>',
 qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3v4m7-7v3m-3 4h3M6.5 6.5h.01m11 0h.01m-11 11h.01"/>'
};
const glyph=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">'+symbols[k]+'</svg>';
const brandLink=()=>'<a class="wordmark" href="/#home" aria-label="GENESIS 1.0 home"><i></i><i></i></a>';
const demoMode=document.documentElement.dataset.workspace==='demo';
let dayMode=false;
try{dayMode=localStorage.getItem('genesis-theme')==='light'}catch{}
function drawTheme(){
 document.documentElement.dataset.theme=dayMode?'light':'dark';
 document.querySelectorAll('[data-mode]').forEach(button=>{
  button.title='Switch to '+(dayMode?'dark':'light')+' theme';
  button.setAttribute('aria-label',button.title);
  button.innerHTML=glyph(dayMode?'moon':'sun');
  button.onclick=()=>{
   dayMode=!dayMode;drawTheme();
   try{localStorage.setItem('genesis-theme',dayMode?'light':'dark')}catch{}
  };
 });
}
drawTheme();
// A small railway vignette, drawn in the event palette.
function railway(){
 const cars=[0,1,2,3].map(i=>`<g transform="translate(${i*77},0)">
  <path d="M1 16V5Q1 1 6 1h64q5 0 5 5v10Z" fill="var(--car)" stroke="var(--rail)"/>
  <path d="M2 13h72M4 18h9m50 0h9" stroke="var(--rail)" stroke-width="2"/>
  ${Array.from({length:8},(_,j)=>`<rect x="${5+j*8.5}" y="5" width="6" rx=".8" height="5.5" fill="var(--lit)" opacity="${(j+i)%6===0?.42:.98}"/>`).join('')}
 </g>`).join('');
 return `<svg class="railway" viewBox="0 0 560 144" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset=".78" stop-color="var(--glow)"/></linearGradient></defs>
  <path fill="url(#sky)" d="M0 0h560v144H0z"/>
  <path class="stars" d="M177 14h.2m51 4h.1m36-6h.1m32 17h.1m26-6h.1m39-7h.1m64-7h.1m30 2h.1m11 16h.1m42-11h.1m-15 31h.1m-189-3h.1" stroke="#f9eeff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
  <path class="stars" d="m443 8-58 28 10-3z" fill="#f6e5ff" opacity=".8"/>
  <circle class="moon" cx="402" cy="70" r="43" fill="var(--sun)"/>
  <path d="M143 39h110m63 11h55m76-17h86M389 59h94M205 29h21" fill="none" stroke="var(--sun)" opacity=".5"/>
  <path d="m0 93 72-34 43 13 94-45 51 29 14-3 36 19 42-7 42 18 34-13 32 4 100-51v121H0Z" fill="var(--hill)" opacity=".65"/>
  <path d="m0 110 90-21 41 7 100-35 93 31 45-15 76 11 92-41 23 5v92H0Z" fill="var(--hill)"/>
  <path d="M0 113q70-40 190 2t230-4q77-31 140-33v66H0" fill="var(--ridge)"/>
  <g stroke="var(--rail)" fill="none" opacity=".9">
  <path d="M60 62q67 18 134 0 67 18 134 0 67 18 134 0 67 18 134 0M48 72h512" stroke-width=".8"/>
  ${[60,194,328,462].map(x=>`<path d="M${x} 104V52m-5 10h21l-16 10" stroke-width="1.6"/>`).join('')}
  <path stroke-width="5" d="M0 105h560M130 106v40m94-40v40m94-40v40m94-40v40m94-40v40"/>
  <path stroke-width="1.4" d="M0 113h560M0 99h560${Array.from({length:26},(_,i)=>'M'+i*22+' 106l11 7 11-7').join('')}"/>
  </g><g transform="translate(168,84)" class="rail-cars">${cars}</g>
  <path fill="var(--rail)" d="M0 144V97l112 33 51 14zm415 0 48-12 16-2 51-15 30-5v34Z"/>
 </svg>`;
}

// The live workspace uses the site's normal navigation only.
if(demoMode)location.replace(location.pathname);
document.addEventListener('DOMContentLoaded',()=>{
 for(const link of document.querySelectorAll('.demo-choice,a[href*="mode=demo"]')){
  if(link.nextElementSibling?.matches('small'))link.nextElementSibling.remove();
  link.remove();
 }
 for(const link of document.querySelectorAll('header nav a[href*="preview="]')){
  link.href=link.pathname;
  link.textContent=link.pathname==='/desk'?'Team dashboard':'Registration';
 }
});
