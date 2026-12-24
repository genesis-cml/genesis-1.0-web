(()=>{
 const doc=document.documentElement, toggle=document.getElementById('daylight');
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
   const src='/'+asset+(light?'-day.webp?v=9':'.webp');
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
 toggle.onclick=()=>palette(doc.dataset.theme!=='light',true);
 addEventListener('storage',e=>{if(e.key==='genesis-theme')palette(e.newValue==='light')});
 addEventListener('pageshow',event=>{
  if(event.persisted)try{palette(localStorage.getItem('genesis-theme')==='light')}catch{}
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
