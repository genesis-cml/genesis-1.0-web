(()=>{
 const doc=document.documentElement, toggle=document.getElementById('daylight');
 const sceneURL=(asset,light)=>'/'+asset+(light?'-day':'')+'.webp'+(asset==='campus'?'?v=12':light?'?v=9':'');
 const focusArt={crew:'garden',partners:'wagasa',jury:'wagasa',faq:'wagasa',contact:'campus',registration:'viaduct',domains:'desk',timeline:'lane',guidelines:'lane'};
 function palette(light,save=false){
  doc.dataset.theme=light?'light':'dark';
  toggle.setAttribute('aria-pressed',String(light));
  toggle.title=light?'Switch to dark theme':'Switch to light theme';
  const mark=light?'/mark-day.webp':'/mark.webp';
  document.querySelector('meta[name="theme-color"]').content=light?'#fbf9f4':'#14111e';
  document.querySelector('link[rel="icon"]').href=mark;
  for(const img of document.querySelectorAll('img[data-scene]')){
   const asset=img.dataset.scene;
   if(!asset)continue;
   if(asset!=='shore'&&asset!=='lakeside'){
    img.fetchPriority=asset===focusArt[doc.dataset.stop||location.hash.slice(1)]?'high':'low';
    img.decoding='async';
   }
   const src=sceneURL(asset,light);
   if(img.getAttribute('src')!==src){
    img.onerror=()=>{img.onerror=null;img.src='/'+asset+'.webp'};
    img.src=src;
   }
  }
  for(const logo of document.querySelectorAll('img[data-genesis-mark]'))logo.src=mark;
  if(save){
   try{localStorage.setItem('genesis-theme',doc.dataset.theme)}catch{}
   const url=new URL(location.href);
   if(url.searchParams.has('theme')){
    url.searchParams.set('theme',doc.dataset.theme);history.replaceState(history.state,'',url);
   }
  }
 }
 palette(doc.dataset.theme==='light',new URLSearchParams(location.search).has('theme'));
 // Decode both train plates before committing a palette. A second tap
 // cancels the pending change even on a cold connection.
 let requested=doc.dataset.theme==='light',revision=0,transition;
 async function switchTo(light,save){
  requested=light;
  const ticket=++revision;
  transition?.skipTransition();
  if((doc.dataset.theme==='light')===light)return;
  const focus=focusArt[doc.dataset.stop];
  const urls=['shore','lakeside',focus].filter(Boolean).map(asset=>
   asset==='lane'?(light?'/lane-day.webp':'/lane.webp'):sceneURL(asset,light));
  urls.push(light?'/mark-day.webp':'/mark.webp');
  const frames=urls.map(src=>{const frame=new Image();frame.src=src;return frame});
  await Promise.allSettled(frames.map(frame=>frame.decode()));
  if(ticket!==revision)return;
  const swap=async()=>{
   if(ticket!==revision)return;
   palette(light,save);
   const plates=['shore','train-stock'].map(id=>document.getElementById(id));
   if(doc.dataset.stop==='crew')plates.push(document.querySelector('#midnight img'));
   await Promise.allSettled(plates.map(img=>img.decode()));
   if(ticket!==revision)return;
   window.Lakeside?.refresh();
   document.dispatchEvent(new Event('stationpalette'));
  };
  if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden){
   await swap();return;
  }
  transition=document.startViewTransition(swap);
  await transition.finished;
  if(ticket===revision)transition=null;
 }
 toggle.onclick=()=>switchTo(!requested,true);
 addEventListener('storage',e=>{if(e.key==='genesis-theme')switchTo(e.newValue==='light',false)});
 addEventListener('pageshow',event=>{
  if(event.persisted)try{switchTo(localStorage.getItem('genesis-theme')==='light',false)}catch{}
 });
 // Keep the current station visible inside the swipeable stop map at phone widths.
 const route=document.querySelector('.route');
 if(route){
  const center=()=>{
   const stop=route.querySelector('[aria-current]');
   if(stop&&route.scrollWidth>route.clientWidth)route.scrollLeft=stop.offsetLeft-(route.clientWidth-stop.offsetWidth)/2;
  };
  new MutationObserver(center).observe(route,{subtree:true,attributeFilter:['aria-current']});
  addEventListener('resize',center);center();
 }
})();
