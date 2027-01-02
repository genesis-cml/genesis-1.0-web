// A continuous breeze across the event, registration and dashboard pages.
const Sakura=(()=>{
 const {sin,cos,random,min,max,exp,hypot}=Math,tau=2*Math.PI;
 const root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(n,to=1)=>max(-to,min(to,n));
 const paints=[['#fff3ea','#ffa4be','#ce496b'],['#ffe1e5','#f88fa9','#d05a71'],['#ffd2c8','#ef728a','#ad414c']];
 // Draw each curled sakura petal once at three distances, including a soft near field.
 const petals=paints.map(([tip,heart,edge])=>{
  const tile=document.createElement('canvas');tile.width=80;tile.height=56;
  const p=tile.getContext('2d'),g=p.createLinearGradient(12,7,45,46);
  g.addColorStop(0,tip);g.addColorStop(.62,heart);g.addColorStop(1,edge);
  p.fillStyle=g;p.beginPath();p.moveTo(4,40);p.bezierCurveTo(22,38,31,3,68,9);p.lineTo(62,18);
  p.lineTo(75,14);p.bezierCurveTo(65,44,39,56,4,40);p.fill();
  p.fillStyle='#fff8';p.beginPath();p.moveTo(7,40);p.quadraticCurveTo(27,37,56,21);p.quadraticCurveTo(32,40,7,40);p.fill();
  const soft=document.createElement('canvas');soft.width=80;soft.height=56;
  const b=soft.getContext('2d');b.filter='blur(4px)';b.drawImage(tile,0,0);
  return [tile,soft];
 });
 const field=document.createElement('div'),flakes=[];
 field.id='petals';field.setAttribute('aria-hidden','true');document.body.append(field);
 const booking=!!document.getElementById('booking');
 const separate=booking||document.body.classList.contains('waiting-platform');
 const touch=matchMedia('(pointer:coarse)');
 let W=0,H=0,frame=0,last=0,clock=0,mouse=null;
 // Let the compositor carry the small painted tiles through touch scrolling.
 // Viewport units follow rotation without restarting the fall for toolbar resizes.
 const native=touch.matches&&typeof field.animate==='function';
 function fall(p,i,count){
  const duration=1000*(H+40)/p.speed;
  const scale=(.36+.48*p.z*p.z)*(W<700?.81:1);
  const start=(i*.618034%1)*86+19,drift=18+p.z*22;
  const keys=Array.from({length:49},(_,j)=>{
   const f=j/48,phase=p.turn+f*p.rate*duration*.001;
   const x=start-drift*f+sin(phase)*5;
   const y=-3+106*f+sin(phase*1.69)*.55;
   const flip=.15+.85*Math.abs(cos(phase*1.33));
   const angle=phase*.67+sin(phase)*.55;
   const edge=min(1,Math.abs(x-50)/40);
   const strength=separate?.35+.5*edge:.5+.3*edge+.18*max(0,1-f*2);
   return {transform:'translate3d('+x+'vw,'+y+'vh,0) rotate('+angle+'rad) scale('+scale+','+scale*flip+')',
    opacity:p.alpha*strength*min(1,j,48-j)};
  });
  p.flight=p.node.animate(keys,{duration,delay:-duration*(i+random())/count,iterations:Infinity});
 }
 // Near petals take most of the impulse. The distant painted petals
 // receive only the gentler, slower part of the same air movement.
 const air={tiles:petals,x:0,y:0};
 let pushX=0,pushY=0;
 function resize(){
  const w=innerWidth,h=innerHeight;
  const count=native?(window.SceneMotion?.light?9:12):min(36,max(12,Math.round(7+w*h/58000)));
  for(const p of flakes){p.x*=w/W;p.y*=h/H}
  W=w;H=h;
  while(flakes.length>count)flakes.pop().node.remove();
  while(flakes.length<count){
   const i=flakes.length,z=.15+((i*.618+random()*.18)%1)*.85;
   const image=petals[i%3][z>.94?1:0],node=image.cloneNode();
   node.getContext('2d').drawImage(image,0,0);
   field.append(node);
   flakes.push({node,x:random()*W,y:(i+random())*H/count,z,turn:tau*random(),
    speed:24+z*39+random()*9,rate:(.78+random()*.61)*(i%2?1:-1),
    vx:0,vy:0,alpha:.36+z*.34,opacity:0});
   if(native)fall(flakes[i],i,count);
  }
 }
 function sweep(e){
  if(!frame||e.pointerType!=='mouse'||e.buttons){mouse=null;return}
  const a=mouse,x=e.clientX,y=e.clientY,t=e.timeStamp;
  mouse={x,y,t};
  if(!a||t-a.t>110)return;
  const dx=x-a.x,dy=y-a.y,length=hypot(dx,dy);
  const speed=length/max(2,t-a.t);
  if(speed<.72||length<1)return;
  const gain=min(1,(speed-.72)/1.13)*min(1,290/length);
  const reach=min(340,max(165,W*.23));
  for(const p of flakes){
   // Distance to the whole stroke keeps the gust continuous on slow frames.
   const along=max(0,min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(length*length)));
   const r=hypot(p.x-a.x-dx*along,p.y-a.y-dy*along)/reach;
   const strength=(.31+1.07*exp(-r*r))*(.67+p.z*.48)*gain;
   p.vx=clamp(p.vx+dx*strength,245);
   p.vy=clamp(p.vy+(dy*.67-Math.abs(dx)*.14)*strength,154);
  }
  pushX=clamp(pushX+dx*gain*.9,255);
  pushY=clamp(pushY+(dy*.7-Math.abs(dx)*.1)*gain,160);
 }
 function draw(ms){
  frame=0;
  const msPassed=ms-last;
  if(last&&msPassed<(touch.matches||window.SceneMotion?.light?31:15)){frame=requestAnimationFrame(draw);return}
  const dt=last?min(.06,msPassed/1000):.016;
  last=ms;clock+=dt;
  const loss=exp(-dt*2.42),drift=exp(-dt*1.47);
  pushX*=loss;pushY*=loss;
  air.x=air.x*drift+pushX*dt;air.y=air.y*drift+pushY*dt;
  const stop=root.dataset.stop,home=stop==='home',day=root.dataset.theme==='light';
  const scale=W<700?.81:1,flow=sin(clock*.71)*9;
  for(const p of flakes){
   const phase=clock*p.rate+p.turn;
   p.vx*=loss;p.vy*=loss;
   p.x+=dt*(p.vx+flow-16-14*p.z+sin(phase)*23);
   p.y+=dt*(p.vy+p.speed*(.91+.2*sin(phase*1.69)));
   if(p.y>H+18||p.x< -18||p.x>W+22||p.y< -60){
    if(random()<.55*H/(W+.55*H)){p.x=W+15;p.y=random()*H}
    else{p.x=random()*W;p.y=-17}
    p.vx=p.vy=0;
   }
   // Ease contrast down through copy and form areas, including narrow screens.
   const u=p.x/W,v=p.y/H;
   const margin=max(0,min(1,(Math.abs(u-.5)-.29)*6));
   let strength=.54+.36*margin;
   if(home)strength=W<700?(v<.46?1:.37):u>.5?.98:.49;
   else if(separate)strength=.35+.59*margin;
   else if(stop==='crew')strength=.39+.51*margin;
   const alpha=p.alpha*strength*(day?1:.91);
   p.opacity+=(alpha-p.opacity)*min(1,dt*5);
   const w=(.36+.48*p.z*p.z)*scale,flip=.15+.85*Math.abs(cos(phase*1.33));
   const angle=phase*.67+sin(phase)*.55+p.vx*.0029;
   p.node.style.transform='translate3d('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px,0) rotate('+angle.toFixed(3)+'rad) scale('+w.toFixed(3)+','+(w*flip).toFixed(3)+')';
   const opacity=p.opacity.toFixed(2);
   if(opacity!==p.lastOpacity)p.node.style.opacity=p.lastOpacity=opacity;
  }
  frame=requestAnimationFrame(draw);
 }
 function sync(){
  const stopped=reduced.matches||document.hidden||root.matches('.paused,.opening:not(.journey-prompt)');
  if(native){
   if(!stopped&&!flakes.length)resize();
   for(const {flight} of flakes){
    if(stopped&&flight.playState!=='paused')flight.pause();
    if(!stopped&&flight.playState==='paused')flight.play();
   }
   return;
  }
  if(stopped){
   if(frame)cancelAnimationFrame(frame);
   frame=last=pushX=pushY=air.x=air.y=0;mouse=null;
   for(const p of flakes)p.vx=p.vy=0;
  }else if(!frame){resize();frame=requestAnimationFrame(draw)}
 }
 if(!native){
  addEventListener('resize',()=>{if(frame)resize()},{passive:true});
  addEventListener('pointermove',sweep,{passive:true});
  root.addEventListener('pointerleave',()=>{mouse=null});
 }
 document.addEventListener('visibilitychange',sync);
 new MutationObserver(sync).observe(root,{attributeFilter:['class']});
 reduced.addEventListener('change',sync);sync();
 return air;
})();
