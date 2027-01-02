// Hand-drawn, independent motion layers in the coordinate space of the six backgrounds.
(()=>{
 const views=Array.from(document.querySelectorAll('.view'));
 const prizeScene=document.querySelector('#prize-vista');
 const compact=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 const cabin=new Set(['rider','table']);
 let canvasView,paintLayer,lastStill='';
 const tau=Math.PI*2,sin=Math.sin,cos=Math.cos;
 let seed=785,random=()=>((seed=(seed*16807)%2147483647)/2147483647);
 const points=Array.from({length:160},()=>[random(),random(),random(),random()]);
 function draw(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill()}
 function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function line(c,x,y,x2,y2,w,color){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 // The viaduct, train and reflections use the same coordinates, even on
 // a phone crop. Nothing is erased from the lake to move the carriages.
 const local=new Image();
 local.decoding='async';local.fetchPriority='low';local.src='/local-train.webp';
 let crossing=0,clouds;
 function cloudBand(img){
  if(clouds?.key===img.currentSrc)return clouds;
  const layer=document.createElement('canvas');layer.width=1672;layer.height=570;
  const b=layer.getContext('2d');if(!b)return;
  b.drawImage(img,0,0);b.globalCompositeOperation='destination-in';
  const sky=b.createLinearGradient(0,164,0,549);
  for(const [f,a] of [[0,0],[.29,.83],[.67,1],[1,0]])sky.addColorStop(f,'rgba(0,0,0,'+a+')');
  b.fillStyle=sky;b.fillRect(0,0,1672,570);
  b.globalCompositeOperation='destination-out';
  // The shoreline, moon, sakura and both slopes of Fuji stay fixed.
  const mask=new Path2D('M0 0H663L495 218H233L78 440L0 426Z M930 531L1404 364L1690 464V620H930Z M1407 0H1672V205L1468 210Z');
  b.fillStyle='#000';b.fill(mask);
  layer.key=img.currentSrc;clouds=layer;return layer;
 }
 function surface(c,img,t,day){
  const band=cloudBand(img);
  if(band){
   const f=t*.032%1;
   c.save();
   for(const phase of [f,(f+.5)%1]){
    c.globalAlpha=.48-.48*cos(tau*phase);
    c.drawImage(band,(phase-.5)*94,0);
   }
   c.restore();
  }
  // Preserve the vertical pier silhouettes. Use narrow, broken strips
  // in the distance and wider wavelets near the viewer.
  for(let y=659;y<940;y+=2){
   if(y>693&&y<769)continue;
   const d=(y-654)/287;
   const wave=sin(y*.43+1.9*t)+.6*sin(y*.19-2.35*t);
   const dx=(1.5+6*d)*wave;
   c.drawImage(img,0,y,1672,2,dx,y,1672,2.1);
  }
  c.save();
  for(let j=0;j<90;j++){
   const x=103+(j%8)*212+28*sin(j*27+t*.32);
   const y=774+151*points[j][2];
   c.globalAlpha=(.13+.11*sin(t*2.36+j*3.43))*(day?.84:1);
   line(c,x,y,x+5+16*points[j][1],y,1.7,day?'#ffffe8':'#ffb46e');
  }
  c.restore();
 }
 function bridge(c,t,img,day,dt){
  if(!img.complete||!img.naturalWidth){weather.hide();return}
  const moving=weather.render(views[5],img,t,day,true);
  c.save();c.scale(490/1672,276/941);
  if(!moving)surface(c,img,t,day);
  if(local.complete&&local.naturalWidth){
   // Constant travel on the level deck with a gentler approach to the
   // lakeside stop. Reset only when the entire train is outside the frame.
   const width=420,height=width*local.naturalHeight/local.naturalWidth;
   const phase=(.53+crossing/25)%1;
   const x=(phase+.087*sin(tau*(phase-.22))-.087*sin(-tau*.22))*(1672+width+40)-width-20;
   const rail=day?699:700,top=rail-height+2;
   crossing+=dt;
   c.save();c.globalAlpha=.42;
   line(c,x+12,rail,x+width-12,rail,3,'#140f26');
   c.restore();
   c.drawImage(local,x,top,width,height);
   const front=x+width-6;
   glow(c,front,rail-height*.39,day?13:26,day?'#ffffdeb0':'#ffcf81cc');
   glow(c,front,rail-height*.39,5,'#fffdda');
   glow(c,x+7,rail-height*.39,6,'#f84a29cc');
   c.save();
   // Project the train into the water with the reflected axle just
   // below the deck. The fragmented image begins beyond the pier bases.
   for(let j=0;j<32;j++){
    const dx=sin(t*1.8+j*1.49)*5+sin(3.2*t-j*.61)*3;
    const y=771+j*2.4;
    c.globalAlpha=(1-j/32)*(day?.17:.4)*(.76+.22*sin(j*.6+t*3));
    c.drawImage(local,0,local.naturalHeight-6-j*4.8,local.naturalWidth,4.6,x+dx,y,width,2.5);
    line(c,front+dx-7,y,front+dx+5,y,1.6,'#ffe8a9');
   }
   c.restore();
  }
  c.save();
  for(let i=0;i<3;i++){
   const x=1440-(t*13+i*29)%1170,y=342+13*sin(i*.83+t*.42)+i*5;
   const wing=3.5*sin(t*5+i*1.35);
   c.beginPath();c.moveTo(x-6,y-wing);c.quadraticCurveTo(x-2,y-1,x,y+1.7);
   c.quadraticCurveTo(x+2,y-2,x+6,y-wing);c.strokeStyle=day?'#203852a8':'#17102db8';c.lineWidth=1.25;c.stroke();
  }
  c.restore();c.restore();
 }
 let raf,prev=0,t=0,announced=false;
 const root=document.documentElement;
 function platformReady(){
  return window.Lakeside?.ready;
 }



 function frame(ms){
  if(window.genesisScrolling){raf=0;return}
  // Paint one complete frame under the opaque intro. The train starts moving
  // when the logo begins to dock, without clearing the already visible canvas.
  const preparing=root.matches('.opening:not(.docking)');
  if(preparing&&!platformReady()){
   raf=requestAnimationFrame(frame);
   return;
  }
  if(ms-prev>=(entry.style.display==='block'?15:30)){
   const dt=Math.min((ms-prev)/1000,.07);t+=dt;prev=ms;
   const view=views.findLast(v=>v.id!=='world'&&Number(v.style.opacity||0)>.47)||views[0];
   
   // The host panel or the opaque pass can fully cover this canvas.
   // Scenery.seek emits viewuncovered on either exit, including reverse scroll.
   if(window.Scenery?.parked&&!preparing){raf=0;return}
   if(view.id==='midnight'||window.Scenery?.opaque){
    if(paintLayer&&!paintLayer.canvas.hidden)paintLayer.canvas.hidden=true;
    weather.hide();raf=0;return;
   }
   if(view.id!=='platform'&&view.id!=='arrival'&&
      entry.style.display!=='block')weather.hide();
   if(cabin.has(view.id)||entry.style.display==='block')TrainRide.paint(dt);
   // Reuse the same drawing surface instead of retaining six GPU backing stores.
   if(!paintLayer){
    const el=document.createElement('canvas');el.className='horizon';paintLayer=el.getContext('2d');
    if(!paintLayer)return;
   }
   const el=paintLayer.canvas;
   // Same artwork coordinates at both sizes. Save 44% of the animated
   // pixels on phones while leaving the static base art at full resolution.
   const width=compact.matches?960:1672;
   if(el.width!==width){
    lastStill='';
    el.width=width;el.height=compact.matches?540:941;
    paintLayer.imageSmoothingQuality=compact.matches?'low':'high';
    paintLayer.setTransform(el.width/490,0,0,el.height/276,0,0);
   }
   if(canvasView!==view){canvasView=view;view.append(el)}
   const c=paintLayer;
   const hidden=Number(prizeScene.style.opacity)===1;
   if(c.canvas.hidden!==hidden)c.canvas.hidden=hidden;
   if(c.canvas.hidden){weather.hide();raf=requestAnimationFrame(frame);return}
   // The paper under the About painting is a still once the lake loads.
   // Retain its pixels while the ink, doors and camera move independently.
   const still=view.id==='rider'?TrainRide.stillKey():'';
   if(still&&still===lastStill){raf=requestAnimationFrame(frame);return}
   lastStill=still;
   c.clearRect(0,0,490,276);c.save();
   if(view.id==='arrival')bridge(c,t,view.querySelector('img'),document.documentElement.dataset.theme==='light',dt);
   else if(cabin.has(view.id))TrainRide.windowView(c,view.id);
   else if(view.id==='platform'){
    drawTraveller(t);
    if(!window.Lakeside?.ready)weather.hide();
    c.scale(490/1672,276/941);
    window.Lakeside?.paint(c,dt,ms);
    if(!announced&&platformReady()){
     announced=true;
     document.dispatchEvent(new Event('platformpainted'));
    }
   }
   c.restore();
   if(preparing)return;
  }
  raf=requestAnimationFrame(frame);
 }
 function update(){
  cancelAnimationFrame(raf);
  if(!document.hidden&&!root.classList.contains('paused'))raf=requestAnimationFrame(frame);
  else{weather.hide();if(paintLayer)paintLayer.canvas.hidden=true}
 }
 new MutationObserver(update).observe(document.documentElement,{attributeFilter:['class','data-theme']});
 document.addEventListener('visibilitychange',update);
 document.addEventListener('genesis-scroll-rest',update);
 document.addEventListener('viewuncovered',update);
 // View transitions pause normal paint callbacks until the next snapshot.
 function repaint(){
  cancelAnimationFrame(raf);raf=0;prev=0;
  if(!document.hidden&&!root.classList.contains('paused'))frame(performance.now());
 }
 document.addEventListener('stationpalette',repaint);
 document.addEventListener('stoparrived',repaint);
 const wake=new MutationObserver(()=>{
  if(!raf&&!window.Scenery?.opaque&&
     (Number(midnight.style.opacity)<=.47||Number(arrival.style.opacity)>.47))update();
 });
 for(const view of [midnight,arrival])wake.observe(view,{attributeFilter:['style']});
 update();
})();
