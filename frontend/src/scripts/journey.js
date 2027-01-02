// The doors and their panes move over one continuous outside view.
const TrainRide=(()=>{
 const valley=document.querySelector('#table img');
 const tablePane=new Path2D('M44 30Q44 12 64 12H426Q445 12 445 32V136Q445 154 425 154H65Q44 154 44 135Z');
 const terrace=document.querySelector('#door-vista'),lake=new Image();
 lake.decoding='async';
 function loadLake(){
  lake.src=night()?'/kawaguchi-night.webp':'/kawaguchi.webp';
 }
 const shell=new Image();shell.src='/carriage-steel.webp';
 const entrance=document.querySelector('#entry'),door=document.querySelector('#carriage');
 const {sin,cos}=Math,tau=Math.PI*2;
 const night=()=>document.documentElement.dataset.theme!=='light';
 const ready=img=>img.complete&&img.naturalWidth>0;
 const loop=(x,w)=>((x%w)+w)%w;
 loadLake();
 new MutationObserver(loadLake).observe(document.documentElement,{attributeFilter:['data-theme']});
 function surface(width,height){
  const el=document.createElement('canvas');el.width=width;el.height=height;
  return el.getContext('2d');
 }
 function fill(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function gradient(c,x,y,u,v,colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
 }
 function line(c,x,y,u,v,width,paint){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=paint;c.lineWidth=width;c.stroke();
 }
 let seed=232;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const waves=Array.from({length:380},()=>[rand(),rand(),rand()*tau,rand()]);
 const petals=Array.from({length:32},()=>[rand(),rand(),rand(),rand()]);
 let strip,landKey,grass,nightGrass,aperture=0,span=0,travel=0,elapsed=0;
 // Feather the two headlands once for a continuous, one-way panorama.
 function prepare(){
  if(!ready(valley))return false;
  if(valley.currentSrc===landKey&&strip)return true;
  const c=surface(2160,442),join=surface(166,442);
  if(!c||!join)return false;
  c.drawImage(valley,213,58,1080,442,0,0,1080,442);
  join.drawImage(valley,1293,58,166,442,0,0,166,442);
  join.globalCompositeOperation='destination-in';
  fill(join,0,0,166,442,gradient(join,0,0,166,0,['#000','#000d','#0003','#0000']));
  c.drawImage(join.canvas,0,0);
  c.drawImage(c.canvas,0,0,1080,442,1080,0,1080,442);
  strip=c.canvas;landKey=valley.currentSrc;return true;
 }
 function rushes(dark){
  if(grass)return dark?nightGrass:grass;
  const c=surface(1740,150);if(!c)return null;
  c.lineCap='round';
  for(let k=0;k<3;k++){
   for(let i=0;i<1100;i++){
    const x=rand()*1740;
    const h=8+Math.pow(Math.max(0,sin(.012*x)+.48*sin(.051*x)),2)*29+rand()*17;
    const tip=13+rand()*35,y=148-h*(.6+rand()*.65);
    c.strokeStyle=['#2f452f','#526640','#91a050','#b4b564','#d8c380'][k+Math.floor(rand()*3)];
    c.lineWidth=1.25+rand()*3;c.beginPath();c.moveTo(x,154);c.quadraticCurveTo(x+3,y+11,x+tip,y);c.stroke();
    if(i%9===0)line(c,x+tip,y,x+tip+13,y-4,2.7,'#fae5b5');
   }
  }
  grass=c.canvas;
  const shade=surface(1740,150);
  if(shade){
   shade.drawImage(grass,0,0);shade.globalCompositeOperation='source-atop';
   fill(shade,0,0,1740,150,gradient(shade,0,38,0,150,['#ffc9acb0','#6f4b89de','#251a3dfb','#130e26']));
   nightGrass=shade.canvas;
  }
  return dark?nightGrass:grass;
 }
 // A soft miniature from the existing window art, independent of screen
 // resolution. The two resampling passes happen on image load, never on
 // scroll. The opaque paper gradient alone also works if the art fails.
 const mist=document.querySelector('#transfer .ticket-mist');
 function prepareWindow(){
  if(!ready(valley))return;
  const out=mist?.getContext('2d'),small=surface(48,27);
  if(out&&small){
   out.imageSmoothingQuality='high';
   out.drawImage(valley,0,0,mist.width,mist.height);
   small.imageSmoothingQuality='high';
   small.drawImage(mist,0,0,48,27);
   out.drawImage(small.canvas,0,0,mist.width,mist.height);
  }
  // Prepare the stitched window and reeds before the cabin is revealed.
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   const warm=()=>{if(prepare())rushes(night())};
   if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:1800});
   else setTimeout(warm,450);
  }
 }
 valley.addEventListener('load',prepareWindow);
 if(ready(valley))prepareWindow();
 function flock(c,t,dark){
  const centre=1150-loop(160+t*54,1460);
  if(centre< -155||centre>1100)return;
  c.lineCap='round';c.strokeStyle=dark?'#161128db':'#24304bcc';
  for(let i=0;i<6;i++){
   const a=petals[i],x=centre+i*20,y=89+a[1]*33+12*sin(.97*t+i*.31);
   const v=sin(7*t+i*2.2)*3.7-1.8,size=4+a[2]*4.5;
   c.beginPath();c.moveTo(x-size,y+v);c.quadraticCurveTo(x-size*.32,y+v-2,x,y+1);
   c.quadraticCurveTo(x+size*.35,y+v-2,x+size,y+v);c.lineWidth=.78+a[3]*.72;c.stroke();
  }
 }
 function water(c,t,x0,dark,count=waves.length){
  c.lineCap='round';
  for(let j=0;j<count;j++){
   const [u,z,a,size]=waves[j];
   const x=loop(u*1080-t*(10+z*z*23)+sin(a+t)*3,1080);
   const y=335+z*z*86+sin(a+t*2.1+z)*1.4;
   const dx=loop(x+x0-742+540,1080)-540;
   const beam=Math.exp(-dx*dx/(2600+9500*z*z));
   const flicker=(.5+.5*sin(t*(2.4+size*2.5)+a*7+z*6))**2;
   c.globalAlpha=flicker*(.24+.62*beam)*(.55+.45*z);
   const w=(1.8+10*z*size+5*beam)*(.45+flicker);
   line(c,x,y,x+w,y+.35*cos(a+t),.64+z*.9,dark?'#fbe3ff':'#fffde1');
   if(z>.43)line(c,x-w*.6,y+2.8,x+w*.3,y+2.9,1.05,dark?'#251855':'#1b6988');
  }
  c.globalAlpha=1;
 }
 function lines(c,t,dark,rate){
  const x=1140-loop(425+t*rate,1340),tone=dark?'#171422':'#3e4145';
  for(const offset of [0,10]){
   c.beginPath();
   for(let i=-1;i<=1;i++){
    const left=x+i*1340,y=120-.087*left+offset;
    c.moveTo(left,y);c.quadraticCurveTo(left+670,y-23,left+1340,y-116.58);
   }
   c.lineWidth=offset?1:1.45;c.strokeStyle=dark?'#110f22b5':'#27304295';c.stroke();
  }
  if(x< -70||x>1150)return;
  c.save();c.translate(x,120-.087*x);c.transform(1,-.087,-.026,1,0,0);
  fill(c,-6,-200,12,700,gradient(c,-6,0,6,0,[tone,dark?'#4e3d55':'#97948c',tone,'#171824']));
  line(c,-41,12,42,12,4,tone);line(c,-36,12,0,44,3,tone);
  line(c,-41,10,42,10,1,dark?'#e4aea18a':'#ffebbe');
  for(const j of [-33,-12,23,32]){
   fill(c,j-1.4,-4,3,16,tone);
   for(let i=0;i<3;i++)fill(c,j-3,2+i*3,6,1.8,tone);
  }
  for(let i=0;i<3;i++)fill(c,-6,40+8*i,12,3,'#181520');
  c.restore();
 }
 function air(c,t,dark,rate){
  for(const [u,z,a,b] of petals){
   const x=loop(u*1490-(45+rate*z*.46)*t+Sakura.x*.43,1490)-160;
   const y=loop(a*620+t*(18+22*z)+22*sin(t*1.2+b*31)+Sakura.y*.3,620)-94;
   if(x>1100||y>449||x< -6||y< -6)continue;
   c.save();c.translate(x,y);c.rotate(b*35+t*(1.4+z));
   c.scale(.22+.86*z,.24+.74*Math.abs(cos(t*2+u*6)));
   c.fillStyle=dark?'#eebcdb88':'#ffe7e9ed';
   c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-2,-4.2,4,-.6);c.quadraticCurveTo(1,3.8,-4,0);c.fill();
   c.restore();
  }
 }
 // The two panes and the opening between them share one panorama. Grip
 // straps and reflections belong to the carriage, not the distant water.
 // Full height open water behind the train. The horizon belongs to the
 // landscape, independent of the magnification of the doors.
 let fallback;
 function outsideLake(t,dark){
  if(!ready(lake))return false;
  // The station and the doors share a single GL context. While the
  // closed doors fade in, leave that context with the station.
  if(!terrace.style.opacity||terrace.style.opacity==='0')return true;
  if(Number(rider.style.opacity)>.47&&weather.render(terrace,lake,t,!dark,false,true)){
   if(fallback)fallback.canvas.hidden=true;
   return true;
  }
  // Non-WebGL phones use the same artwork with depth-dependent refraction.
  // Sample neighbouring rows without disturbing the houses at the waterline.
  if(!fallback){
   const el=terrace.querySelector('canvas.horizon');
   el.width=window.SceneMotion.light?768:1152;el.height=el.width*2/3;
   fallback=el.getContext('2d',{alpha:false});
   if(!fallback)return false;
  }
  if(fallback.canvas.hidden)fallback.canvas.hidden=false;
  const g=fallback;
  const scale=g.canvas.width/1536;
  g.save();g.scale(scale,scale);
  g.drawImage(lake,0,0);
  // Distant high clouds drift more slowly than the swells below them.
  const wind=22*sin(.26*t);
  const skyEnd=dark?130:215;
  for(let y=0;y<skyEnd;y+=3){
   const offset=wind*Math.min(1,(skyEnd-y)/78);
   g.drawImage(lake,0,y,1536,3,offset,y,1536,3);
  }
  const step=window.SceneMotion.light?4:2;
  for(let y=600;y<1024;y+=step){
   const z=(y-600)/424,p=91*Math.log(1+z*4);
   const a=sin(p*1.22-1.8*t),b=sin(p*2.31+t*2.75+.5*a);
   const dy=z*(2.54*a+1.32*b),dx=z*(4.7*b+2.4*sin(.77*p-t));
   g.drawImage(lake,0,Math.min(1024-step,y+dy),1536,step,dx,y,1536,step);
  }
  g.fillStyle=dark?'#ffc687':'#fff7d8';
  for(let i=0;i<135;i++){
   const [u,z,a,s]=waves[i],p=sin(2.3*t+a*9+z*5);
   if(p<.56)continue;
   g.globalAlpha=(p-.56)*(dark?.42:1.21);
   g.fillRect(410+u*650+6*sin(t+a),608+393*z*z+z*p,s*(2.5+7*z),.65+z*.9);
  }
  g.restore();return true;
 }
 function panorama(c,throughGlass){
  if(!prepare())return;
  const dark=night(),t=elapsed;
  // Frame Fuji or the moon in one of the panes rather than behind the seam.
  const offset=loop((dark?31:37)+travel,1080);
  const below=throughGlass?1.18:1;
  c.save();
  if(throughGlass){
   c.globalCompositeOperation='destination-over';
   const fade=Math.min(1,Math.max(0,(aperture-.4)/.6));
   c.globalAlpha=1-fade*fade*(3-2*fade);
   if(c.globalAlpha===0){c.restore();return}
   // Use a single composited plate so the foreground and the water fade together.
   pane??=surface(1672,941);
   if(!pane){c.restore();return}
   pane.clearRect(0,0,1672,941);
  }
  const g=throughGlass?pane:c;
  g.save();
  if(throughGlass){g.translate(0,-63);g.scale(1672/1080,below*854/442)}
  else{g.translate(-106,0);g.scale(690/1080,276/442)}
  g.drawImage(strip,offset,0,1080,442,0,0,1080,442);
  water(g,t,offset,dark);flock(g,t,dark);
  const fg=rushes(dark),x=-loop(t*(throughGlass?172:70),1740);
  if(fg)for(const k of [0,1740])g.drawImage(fg,x+k,368,1740,115);
  if(throughGlass)air(g,t,dark,195);
  g.restore();
  if(throughGlass){
   c.drawImage(pane.canvas,0,0);
  }
  c.restore();
 }
 let pane;
 function windowView(c,id){
  if(id==='rider'){
   if(ready(lake)){
    // A faint continuation in the paper behind the ink reveal.
    if(mobile.matches)c.drawImage(lake,135,-4,430,287);
    else c.drawImage(lake,-3,-11,496,331);
    return;
   }
   return panorama(c,false);
  }
  if(!prepare())return;
  const dark=night(),t=elapsed;
  const [x,y,w,h]=[43,10,405,146];
  const scale=h/442,sx=Math.max(scale,w/1060),visible=w/sx;
  const start=loop(924-visible*.61+travel,1080);
  c.save();c.clip(tablePane);c.save();c.translate(x,y);c.scale(sx,scale);
  c.drawImage(strip,start,0,visible,442,0,0,visible,442);
  water(c,t,start,dark);flock(c,t,dark);
  const rate=315;
  lines(c,t,dark,rate);
  const fg=rushes(dark),left=-loop(t*rate*1.64,1740);
  if(fg){
   c.globalAlpha=dark?.81:.9;
   for(const k of [0,1740])c.drawImage(fg,left+k,360,1740,102);
   c.globalAlpha=1;
  }
  air(c,t,dark,rate);c.restore();
  const light=257+68*sin(.69*t)+span*72;
  fill(c,0,0,490,200,gradient(c,light-75,0,light+59,55,['#10132612','#fff0dc04','#fff8df2b','#fffdf203','#21223709']));
  c.restore();
 }
 // Swing the straps in carriage space rather than attaching them to the doors.
 let body,bodyDark,strapLayer;
 function straps(c,t,dark){
  c.save();c.globalAlpha=1-Math.min(1,aperture*aperture*1.5);
  c.translate(0,-30-aperture*150);
  const pole=gradient(c,0,100,0,126,dark?['#191422','#6f6372','#aa8f8e','#675464','#241e2b']:['#201e25','#726956','#e7cd9e','#96816a','#5e544e','#211e24']);
  fill(c,0,81,1672,34,'#1f1920');fill(c,0,107,1672,18,pole);
  fill(c,0,124,1672,30,gradient(c,0,124,0,154,['#0b122a80','#13173100']));
  for(let i=0;i<9;i++){
   const x=38+i*196;
   c.save();c.translate(x,116);
   c.rotate(.071*sin(t*2.99+.17*i)+.019*cos(t*4.4)-.036*sin(aperture*tau));
   fill(c,-7,-8,14,61,gradient(c,-7,0,7,0,['#2b2427','#817567','#392f2a','#201c20']));
   for(const y of [-8,12,48])fill(c,-9,y,18,5,gradient(c,-9,0,9,0,['#695847','#e5d3bb','#796858']));
   c.beginPath();c.moveTo(-5,59);c.quadraticCurveTo(0,51,5,59);c.lineTo(28,97);
   c.quadraticCurveTo(32,105,23,106);c.lineTo(-23,106);c.quadraticCurveTo(-32,105,-28,97);c.closePath();
   c.lineJoin='round';
   for(const [width,color] of [[12,'#1e1a20a8'],[9,'#94877a'],[6,dark?'#938378':'#ead9be'],[3,dark?'#bba790':'#fff5e0']]){
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
   }
   c.restore();
  }
  c.restore();
 }
 function steel(dark){
  if(body&&bodyDark===dark)return body;
  const g=surface(1672,941);if(!g)return null;
  g.drawImage(shell,0,0);
  g.globalCompositeOperation='multiply';
  fill(g,0,0,1672,941,gradient(g,0,40,1672,950,dark?
   ['#352c50','#655074','#453865','#634962','#453658']:['#b1b7c8','#fffbeb','#ffe4c4','#fff3d8','#abc0cf']));
  g.globalCompositeOperation='source-over';
  if(dark)fill(g,0,0,1672,941,gradient(g,0,0,0,941,['#17153581','#4d335323','#d77d5e14','#130d2480']));
  body=g.canvas;bodyDark=dark;return body;
 }
 function glass(c,x,y,w,h,r,t,dark,edge){
  if(x+w<0||x>1672)return;
  c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();
  c.clearRect(x-1,y-1,w+2,h+2);
  fill(c,x,y,w,h,gradient(c,0,y,0,y+h,dark?
   ['#0808196e','#1713212e','#53456556','#0b0a26a6']:['#0a233586','#20465a4f','#042b3b33','#20374e88']));
  const shift=96*sin(.84*t)+edge*(aperture*132+25*sin(t*.63)),band=x+w*.52+shift;
  fill(c,x,y,w,h,gradient(c,band-170,y,band+120,y+112,['#deedff00','#ffebcf03','#d9edf548','#fef5df0c','#f6fbff04','#c6d3ef00']));
  for(const off of [0,9]){
   line(c,band+51+off,y-5,band-124+off,y+h+5,off?2.2:6,off?'#f4f6fb20':'#f4f6fb39');
  }
  const pillar=loop(t*207+aperture*660,2140)-190;
  fill(c,pillar-80,y,140,h,gradient(c,pillar-80,0,pillar+60,0,['#1a2e4100','#24354e46','#142e3f12','#142e3f00']));
  fill(c,pillar-29,y,3,h,'#fff9ec57');
  fill(c,x,y,w,44,gradient(c,0,y,0,y+44,['#080a19ba','#14142300']));
  for(const sign of [-1,1]){
   const edgeX=sign<0?x:x+w;
   fill(c,x,y,w,h,gradient(c,edgeX,0,edgeX-sign*18,0,['#080a1877','#0a162600']));
  }
  c.beginPath();c.roundRect(x,y,w,h,r);c.lineWidth=3;c.strokeStyle='#e1ecff29';c.stroke();c.restore();
 }
 function board(t){
  if(!ready(shell))return;
  const c=door.getContext('2d'),dark=night(),metal=steel(dark);
  if(!c||!metal)return;
  const width=window.SceneMotion.light?920:window.SceneMotion.phone?1254:1672;
  if(door.width!==width){
   door.width=width;door.height=Math.round(width*941/1672);
   c.setTransform(door.width/1672,0,0,door.height/941,0,0);
  }
  c.clearRect(0,0,1672,941);
  const slide=aperture*455;
  for(const dir of [-1,1]){
   const trim=dir<0?384:836;
   c.save();c.beginPath();c.rect(trim,0,452,941);c.clip();
   c.drawImage(metal,trim,0,452,941,trim+dir*slide,0,452,941);
   glass(c,(dir<0?455:926)+dir*slide,95,292,456,44,t,dark,dir);
   c.globalCompositeOperation='source-atop';
   const a=dir<0?384:1288;
   fill(c,trim,0,452,941,gradient(c,a,0,a-dir*64,0,['#0e0d19ab','#0e0d1924','#11102100']));
   const joint=836+dir*slide;
   fill(c,joint+(dir<0?-7:0),0,7,941,'#17141c');
   fill(c,joint+(dir<0?-8:7),0,1.5,941,'#e7d6cb');
   c.restore();
  }
  c.drawImage(metal,0,0,384,941,0,0,384,941);
  c.drawImage(metal,1288,0,384,941,1288,0,384,941);
  glass(c,-174,90,300,425,30,t,dark,-1);
  glass(c,1546,90,300,425,30,t,dark,1);
  c.save();c.globalCompositeOperation='source-atop';
  const a=520+sin(t*.76)*210+aperture*360;
  fill(c,0,0,1672,941,gradient(c,a-425,0,a+560,426,dark?
   ['#21133240','#c3b4e71d','#ffe6bf37','#968cd612','#110b191f']:
   ['#2327372d','#41354b08','#fff3c947','#fceec81b','#1a234226']));
  c.restore();
  if(aperture<.82){
   strapLayer??=surface(1672,212);
   if(strapLayer){
    strapLayer.clearRect(0,0,1672,212);straps(strapLayer,t,dark);
    c.save();c.globalCompositeOperation='destination-over';
    c.drawImage(strapLayer.canvas,0,0);c.restore();
   }
  }
  if(outsideLake(t,dark)){
   // A small flock passes outside the glass. It stays behind the metal.
   c.save();c.globalCompositeOperation='destination-over';
   if(!dark){c.translate(150,93);c.scale(1.1,1.1);flock(c,t,false)}
   c.restore();
  }else panorama(c,true);
 }
 function position(slide,progress){
  aperture=slide;span=progress;
  const fade=Math.min(1,Math.max(0,(slide-.55)/.45));
  terrace.style.opacity=String(1-fade*fade*(3-2*fade));
 }
 function paint(dt){
  const onBoard=entrance.style.display==='block';
  elapsed+=dt;travel=loop(travel+dt*(onBoard?19:9),1080);
  if(onBoard)board(elapsed);
 }
 // Only the rider's lake is a still. Its crop changes on a breakpoint.
 function stillKey(){
  return ready(lake)?lake.currentSrc+(mobile.matches?':compact':':wide'):'';
 }
 return {position,paint,windowView,stillKey};
})();
