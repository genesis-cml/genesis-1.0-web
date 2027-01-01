'use strict';
const $=selector=>document.querySelector(selector);
const desk=$('#desk'),note=$('#notice');
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=escapeHtml;
const domains=['Software Development','AI & ML','Cybersecurity'];
const fmt=t=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(t)+' IST';
const opts=(arr,sel)=>arr.map(([v,n])=>'<option value="'+E(v)+'" '+(sel===v?'selected':'')+'>'+E(n)+'</option>').join('');
const domainList=domains.map(n=>[n,n]);
let toast,route=0;
const status=(m='',error=false)=>{clearTimeout(toast);note.textContent=m;note.className=error?'error':'';note.hidden=!m;if(m)toast=setTimeout(()=>note.hidden=true,5500)};
'use strict';
const themeGlyphs={back:'<path d="m10 5-7 7 7 7M3 12h18"/>',check:'<path d="M4 12l5 5L20 6"/>',moon:'<path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'};
const glyph=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">'+(themeGlyphs[k]||'')+'</svg>';
let dayMode=false;try{dayMode=localStorage.getItem('genesis-theme')==='light'}catch{}
function drawTheme(){
 document.documentElement.dataset.theme=dayMode?'light':'dark';
 document.querySelectorAll('[data-mode]').forEach(b=>{
  b.title='Switch to '+(dayMode?'dark':'light')+' theme';b.setAttribute('aria-label',b.title);
  b.innerHTML=glyph(dayMode?'moon':'sun');
  b.onclick=()=>{dayMode=!dayMode;drawTheme();try{localStorage.setItem('genesis-theme',dayMode?'light':'dark')}catch{}};
 });
}
drawTheme();


async function request(op,params={}){
 const headers={'X-Genesis':'desk'};
 let body;
 if(params instanceof FormData){params.set('op',op);body=params}
 else{headers['Content-Type']='application/json';body=JSON.stringify({...params,op})}
 const response=await fetch('/api/desk',{method:'POST',headers,body,cache:'no-store',signal:AbortSignal.timeout(45000)});
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw Error(result?.error||'Could not reach registration. Check your connection and retry.');
 return result;
}
