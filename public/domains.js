// One artwork renderer for the domain selector and the team header.
// The projected packages share a pin pitch, optical plane and trace routing.
const DomainArt=(()=>{
 const palettes={
  software:[25,'#f5bd86','#ffdabe','#c25a27'],
  intelligence:[269,'#c2a5eb','#e9d9ff','#793ec2'],
  security:[163,'#83d9be','#cefff0','#07745f']
 };
 const tau=2*Math.PI;
 const net=Array.from({length:152},(_,i)=>{
  const y=(i+.5)/76-1,r=Math.sqrt(1-y*y),angle=i*2.39996323;
  return [Math.sin(angle)*r,y,Math.cos(angle)*r];
 });
 const links=[];
 for(let i=0;i<net.length;i++)for(let j=0;j<i;j++){
  const d=Math.hypot(...net[i].map((u,k)=>u-net[j][k]));
  if(d<.36)links.push([i,j]);
 }
 const boards=new Map(),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 function artwork(key,day,scale){
  const [hue,tone,pale,ink]=palettes[key],accent=day?ink:tone,light=day?ink:pale;
  const base=document.createElement('canvas');
  base.width=Math.round(900*scale);base.height=Math.round(600*scale);
  const c=base.getContext('2d');
  c.scale(scale,scale);c.translate(450,300);
  c.lineJoin='round';c.lineCap='round';
  const color=(l,a=1,s=65)=>'hsla('+hue+','+s+'%,'+l+'%,'+a+')';
  function grad(x,y,u,v,...stops){
   const g=c.createLinearGradient(x,y,u,v);
   stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
  }
  function path(points,stroke,width=1,fill=null){
   c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function circle(x,y,r,col){
   c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function haze(x,y,w,height,strength){
   c.save();c.translate(x,y);c.scale(w,height);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,color(63,strength,90));g.addColorStop(1,color(55,0,87));
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  const project=(x,y,z=0)=>[x-y,(x+y)*.485-z+103];
  const paths=[];
  haze(0,15,432,282,day?.075:.16);
  // Routed copper lanes, solder pads and vias. Each bank turns a quarter turn.
  for(let bank=0;bank<4;bank++){
   const flip=[(x,y)=>[x,y],(x,y)=>[-y,x],(x,y)=>[-x,-y],(x,y)=>[y,-x]][bank];
   const place=(x,y)=>project(...flip(x,y));
   for(let i=0;i<23;i++){
    const y=(i-11)*7.7,u=114+Math.abs(i-11)*5+(i%3)*5,v=(i<11?-1:1)*(12+(i%4)*6);
    const run=[place(81,y),place(u,y),place(u+Math.abs(v),y+v),place(258+(i*13)%109,y+v)];
    path(run,color(day?24:72,day?.22:.27),i%4===0?1.6:.95);
    const [x0,y0]=run[2];
    if(i%3===1)circle(x0,y0,2.6,color(day?30:82,.63));
    if(i%3===0)paths.push(run);
   }
  }
  const dark=day?color(78,.94,26):color(10,.95,24);
  function layer(size,z,depth,lit){
   const point=(x,y,b=0)=>project(x*size,y*size,z+b);
   const plane=(a=1,b=0)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>point(a*x,a*y,b));
   const top=plane(),floor=plane(1,-depth);
   for(const i of [1,3]){
    const shade=i===1?19:29;
    path([top[0],top[i],floor[i],floor[0]],color(day?35:72,.65),1.1,
     grad(top[i][0],0,0,0,dark,color(day?82:shade,.89,36),color(day?58:18,.95,26),color(day?79:32)));
    const at=(t,j)=>[top[i][0]*t,top[0][1]+(top[i][1]-top[0][1])*t+j];
    if(depth>13)for(let k=1;k<=28;k++){
     const f=k/29;
     path([at(f,4),at(f,depth-4)],k%6===0?light:color(day?30:68,.76),k%5===0?3:1.5);
    }
    path([at(0,depth-2),at(1,depth-2)],color(day?39:78,.68),1.4);
   }
   path(top,light,1.45,grad(-size,-size-z,0,156-z,
    color(day?99:53,.96,37),color(day?93:18,.95,32),color(day?84:13,.98,38),color(day?97:lit?38:24,.93,53)));
   path([...plane(.92),plane(.92)[0]],color(day?39:84,.65),1.1);
   if(lit){
    c.save();c.shadowColor=tone;c.shadowBlur=day?0:8*scale;
    path([top[3],top[0],top[1]],day?ink:pale,2.6);c.restore();
   }
  }
  haze(0,110,238,129,.44);
  layer(103,13,24,false);layer(92,35,11,true);
  if(key==='software'){
   for(let j=0;j<3;j++){
    const z=75+j*62;
    haze(0,124-z,202,71,.43);
    layer(89,z,15,true);
    for(const a of [-1,1])for(const b of [-1,1]){
     const [x,y]=project(73*a,73*b,z);circle(x,y,3,accent);circle(x,y,1.25,pale);
    }
    if(j===2){
     c.save();c.translate(0,103-z);c.transform(1,.485,-1,.485,0,0);
     c.shadowColor=tone;c.shadowBlur=day?0:8*scale;
     for(const seq of [[[-30,-23],[-55,0],[-30,23]],[[30,-23],[55,0],[30,23]],[[10,-37],[-10,37]]]){
      path(seq,day?ink:'#ffecd5',10);
     }
     c.restore();
    }
   }
  }else{
   for(let i=1;i<=4;i++){
    c.beginPath();c.ellipse(0,68,23*i,11*i,0,0,tau);
    c.strokeStyle=color(day?28:88,.72/i+.13);c.lineWidth=1.5;c.stroke();
   }
   haze(0,62,152,68,.36);
  }
  if(key==='security'){
   const shield=new Path2D('M0 -154Q49 -118 121 -110L115 -21Q106 70 0 120Q-106 70 -115 -21L-121 -110Q-49 -118 0 -154Z');
   c.save();c.translate(0,-54);c.transform(.91,.125,0,1,0,0);
   for(let i=18;i>=0;i--){
    c.save();c.translate(i,-i*.49);
    c.fillStyle=grad(0,-151,0,115,light,color(42),dark,tone,color(30),pale);
    c.fill(shield);c.restore();
   }
   c.fillStyle=grad(-111,-139,83,84,color(day?91:57),color(day?97:16),color(day?82:9),color(day?75:32));
   c.fill(shield);c.strokeStyle=light;c.lineWidth=3;c.stroke(shield);
   c.save();c.translate(0,-3);c.scale(.88,.88);c.lineWidth=1.7;c.stroke(shield);
   c.clip(shield);path([[0,-154],[0,125],[-165,125],[-165,-154]],null,0,color(87,.16));
   c.restore();
   c.shadowBlur=day?0:12*scale;c.shadowColor=tone;
   c.fillStyle=light;c.fill(new Path2D('M-10 -12A24 24 0 1 1 10 -12L17 32H-17Z'));
   c.restore();
  }
  // Cache the case and traces. Moving signals and the projected mesh are drawn separately.
  return {base,paths,accent,light,tone,day,scale,key};
 }
 function signals(c,a,t){
  const {paths,accent,light,tone,day,key}=a;
  c.lineCap='round';
  for(let i=0;i<paths.length;i++){
   const u=(t*(.28+.025*(i%4))+i*.38197)%1;
   const [from,to]=paths[i].slice(-2);
   const x=from[0]+(to[0]-from[0])*u,y=from[1]+(to[1]-from[1])*u;
   c.globalAlpha=.82*Math.sin(Math.PI*u);c.strokeStyle=accent;c.lineWidth=1.7;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+(to[0]-from[0])*.12,y+(to[1]-from[1])*.12);c.stroke();
   c.fillStyle=light;c.beginPath();c.arc(x,y,2.2,0,tau);c.fill();
  }
  c.globalAlpha=1;
  if(key!=='intelligence')return;
  const sin=Math.sin(t*.18),cos=Math.cos(t*.18);
  const nodes=net.map(([x,y,z])=>{
   const d=x*sin+z*cos,k=1/(1-d*.17);
   return [(x*cos-z*sin)*131*k,y*131*k-85,d];
  });
  for(const [i,j] of links){
   const [x,y,z]=nodes[i],b=nodes[j];
   c.globalAlpha=.38+z*.28;c.strokeStyle=accent;c.lineWidth=1.3;
   c.beginPath();c.moveTo(x,y);c.lineTo(b[0],b[1]);c.stroke();
  }
  nodes.forEach(([x,y,z],i)=>{
   const spark=Math.max(0,Math.sin(t*1.8+i*63.77))**8;
   c.fillStyle=day?accent:light;c.globalAlpha=.64+z*.32;
   c.beginPath();c.arc(x,y,2.1+1.1*z+spark*1.7,0,tau);c.fill();
   if(spark>.4){c.fillStyle=tone;c.globalAlpha=spark*.25;c.beginPath();c.arc(x,y,8,0,tau);c.fill()}
  });
  c.globalAlpha=1;
 }
 let frame=0,last=0;
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(boards.has(e.target))boards.get(e.target).visible=e.isIntersecting;
  schedule();
 });
 function paint(ms){
  frame=0;if(document.hidden)return;
  let playing=false;
  const day=document.documentElement.dataset.theme==='light';
  for(const [el,obj] of boards){
   if(!el.isConnected){observer.unobserve(el);boards.delete(el);continue}
   const target=el.closest('.view');
   if(!obj.visible||target&&Number(target.style.opacity||0)<.01)continue;
   const emblem=el.classList.contains('domain-emblem');
   if(emblem&&el.closest('button').getAttribute('aria-expanded')!=='true')continue;
   const animate=!reduced.matches;
   if(animate)playing=true;
   const scale=emblem?.72:el.classList.contains('team-device')?.88:1.5;
   if(obj.cached?.key!==obj.key||obj.cached?.day!==day){
    obj.cached=artwork(obj.key,day,scale);
    el.width=obj.cached.base.width;el.height=obj.cached.base.height;
   }else if(!animate||ms-last<41)continue;
   const c=el.getContext('2d');if(!c)continue;
   c.clearRect(0,0,el.width,el.height);c.drawImage(obj.cached.base,0,0);
   c.save();c.scale(scale,scale);c.translate(450,300);
   signals(c,obj.cached,animate?ms/1000:0);c.restore();
  }
  if(ms-last>=41)last=ms;
  if(playing)schedule();
 }
 function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(paint)}
 function set(el,key){
  if(!el)return;
  if(!boards.has(el)){boards.set(el,{visible:true});observer.observe(el)}
  boards.get(el).key=key;el.dataset.kind=key;schedule();
 }
 const root=document.documentElement;
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-theme','data-stop']});
 reduced.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
 return {set,schedule};
})();

