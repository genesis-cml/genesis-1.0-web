// The platform artwork is 1672 x 941. World distances are measured from
// the camera along the rail, with 1 representing the cab's starting position.
const railway=(()=>{
 const express=new Image(),fuji=new Image();
 const {sin,cos,PI}=Math;
 const TAU=PI*2;
 const mask=new Path2D('M586 132Q585 80 663 65L675 36Q676 26 759 23L761 17H775V24Q856 26 860 38L869 64Q951 78 950 131L953 159L950 204L961 209V360L951 367L946 416L937 418L933 473L923 481L902 499H888V520H866V533H842V513H694V533H670V520H648V503L618 499L612 483L600 477L595 417L589 415L585 367L574 358V208L584 201Z');
 const water=[
  new Path2D('M0 594H1080L1020 610L828 650L646 660L540 694L384 711L245 756L0 795Z'),
  new Path2D('M0 582H1141L1027 614L782 660L650 680L455 709L329 745L0 780Z')
 ];
 const paving=[
  new Path2D('M1545 598L1672 599V941H843Z'),
  new Path2D('M1590 583L1672 584V941H802Z')
 ];
 const vp=1608,vy=576,carCount=7;
 // Image dimensions can arrive several frames before pixels. Never cache
 // partial materials, even if the viewport or theme changes during decode.
 let ready=false,loading=false,tries=0;
 function init(day,onLoad){
  if(!day||loading||ready||tries>=3)return;
  loading=true;tries++;
  if(!fuji.src){fuji.onload=onLoad;fuji.src='/fuji.webp'}
  express.fetchPriority='high';
  express.onload=async()=>{
   try{
    if(express.decode)await express.decode();
    if(!express.complete||express.naturalWidth<1495||express.naturalHeight<1013)throw Error('Incomplete train');
    const body=mipmaps(),front=material(570,10,400,530,TrainGlass.cab);
    parked=parkedAt=null;levels=body;cab=front;
    ready=true;loading=false;onLoad();
   }catch{retry()}
  };
  function retry(){
   ready=loading=false;parked=levels=cab=null;
   if(tries<3)setTimeout(()=>init(document.documentElement.dataset.theme==='light',onLoad),tries*450);
  }
  express.onerror=retry;
  express.src='/express.webp'+(tries===1?'':'?retry='+tries);
 }
 function spot(c,x,y,w,h,color,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
  const fade=c.createRadialGradient(0,0,0,0,0,1);fade.addColorStop(0,color);fade.addColorStop(1,'transparent');
  c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
 }
 function wedge(c,color,ax,ay,bx,by,cx,cy,dx,dy){
  c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineTo(cx,cy);c.lineTo(dx,dy);c.closePath();
  c.fillStyle=color;c.fill();
 }
 // Each moving car has a different depth. Project its painted side in
 // narrow vertical slices. A stopped train reuses one cached draw.
 // Pre-filter the painted car body before projection so the narrow window
 // dividers stay stable even when an entire coach occupies just a few pixels.
 let parked,parkedAt,levels,cab;
 // Build the two clean source surfaces only once, at the original scale.
 function material(x,y,w,h,paint){
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;
  const g=surface.getContext('2d');g.translate(-x,-y);
  g.drawImage(express,x,y,w,h,x,y,w,h);
  // Verify opaque body paint before the glass layer is added.
  const pixel=g.getImageData(Math.round(w*.5),Math.round(h*.64),1,1).data;
  if(pixel[3]<64)throw Error('Missing train paint');
  paint(g);
  return surface;
 }
 function mipmaps(){
  const levels=[],body=material(90,639,1405,374,TrainGlass.coach);
  for(let w=1024;w>=16;w/=2){
   const el=document.createElement('canvas');el.width=w;el.height=Math.max(56,Math.round(374*w/1405));
   const ctx=el.getContext('2d');ctx.imageSmoothingQuality='high';
   if(levels.length)ctx.drawImage(levels.at(-1),0,0,w,el.height);
   else ctx.drawImage(body,0,0,w,el.height);
   levels.push(el);
  }
  return levels;
 }
 function sides(c,k){
  const z=1/k;

  for(let car=carCount-1;car>=0;car--){
   const a=z+car*1.15,b=a+1.15,left=vp-292/a,right=vp-292/b;
   const width=right-left, n=Math.ceil(width*1.15);
   const body=levels[Math.min(6,Math.max(0,Math.floor(Math.log2(1024/(width*1.6)))))];
   {
    wedge(c,'#344358',left,vy-73/a,right+3,vy-73/b,right+3,vy+72/b,left,vy+72/a);
    // The side artwork starts just behind the driver's window.
    let x=left;
    for(let i=0;i<n;i++){
     const end=left+(i+1)*width/n;
     const u=(292/(vp-x)-a)/1.15, v=(292/(vp-end)-a)/1.15;
     const scale=(vp-(x+end)*.5)/292;
     c.drawImage(body,Math.max(0,u*body.width),0,(v-u)*body.width,body.height,x-.31,vy-77*scale,end-x+.62,166*scale);
     x=end;
    }
    // Roof, sunlit rain gutter and the seam between cars.
    wedge(c,'#38465b',left-8/a,vy-81/a,right-8/b,vy-81/b,right,vy-76/b,left,vy-76/a);
    wedge(c,'#fffce6',left,vy-70/a,right,vy-70/b,right,vy-68/b,left,vy-68/a);
    wedge(c,'#30354c',left,vy+44/a,right,vy+44/b,right,vy+47/b,left,vy+47/a);
    for(const off of [.22,.68]){
     const s=1/(a+off),e=1/(a+off+.19);
     wedge(c,'#535e73',vp-302*s,vy-89*s,vp-302*e,vy-89*e,vp-299*e,vy-77*e,vp-299*s,vy-77*s);
     wedge(c,'#dfddda',vp-304*s,vy-89*s,vp-304*e,vy-89*e,vp-300*e,vy-86*e,vp-300*s,vy-86*s);
    }
   }
  }
 }
 function paintTrain(c,k){
  const x=vp-418*k,y=vy-97*k;
  spot(c,x+51*k,vy+88*k,136*k,16*k,'#231d34c2',-.15);
  wedge(c,'#211d39aa',x,vy+76*k,1578,vy+10,1584,vy+18,x+108*k,vy+106*k);
  // The tapered front fairing meets the full-width rain gutter behind the cab.
  wedge(c,'#596275',x+42*k,y+6*k,x+124*k,y+17*k,x+132*k,y+54*k,x+43*k,y+55*k);
  wedge(c,'#dedbd1',x+47*k,y+5*k,x+119*k,y+15*k,x+124*k,y+18*k,x+47*k,y+8*k);
  sides(c,k);
  c.save();c.translate(x,y);c.scale(.346*k,.352*k);c.translate(-585,-16);

  c.clip(mask);c.drawImage(cab,570,10);
  c.restore();
 }
 function daytime(c,d,near,t,look=0){
  if(!ready||!cab||!levels)return false;
  const k=1+(d-1)*.74;
  if(near>=.9999){
   if(!parked||parkedAt!==k){
    parkedAt=k;parked=document.createElement('canvas');parked.width=780;parked.height=396;
    const ctx=parked.getContext('2d');
    if(ctx){ctx.translate(-850,-384);paintTrain(ctx,k)}else parked=null;
   }
   if(parked)c.drawImage(parked,850,384);else paintTrain(c,k);
  }else paintTrain(c,k);
  TrainGlass.windows(c,k,t,look,carCount);
  c.save();c.translate(vp-418*k,vy-97*k);c.scale(.346*k,.352*k);c.translate(-585,-16);
  TrainGlass.front(c,k,t,look);c.restore();
  const x=vp-355*k,y=vy+17*k;
  c.save();
  c.globalAlpha=.35+near*.55;
  for(const sign of [-1,1]){
   const sx=x+sign*42*k;
   spot(c,sx,y,25*k,25*k,'#ffc2709e');
   spot(c,sx,y,46*k,1.6*k,'#fff7dba8');
   spot(c,sx,y,4*k,4*k,'#fffeeb');
  }
  c.restore();
  return true;
 }
 function light(c,d,near,day){
  const k=day?1+(d-1)*.74:d;
  const lampX=day?vp-355*k:1492-246*k;
  const x=lampX+(day?131:108)*k;
  const y=day?582+(1590-x)*.454:596+(1550-x)*.452;
  const power=.045+.94*near*near;
  c.save();c.clip(paving[+day]);c.globalAlpha=power;
  // Reflections move along the textured platform edge, with a second
  // narrower ribbon reflected in the raised bumps of the tactile path.
  spot(c,x,y+21,189*k,42*k,day?'#ffbb53ac':'#ff8656ad',-.43);
  spot(c,x+33,y+7,102*k,17*k,'#fff3b8d1',-.43);
  spot(c,x+19,y+15,133*k,3*k,'#fff4c6eb',-.43);
  for(let i=0;i<32;i++){
   const u=i/32,tx=(day?1592:1545)-u*666,ty=(day?587:600)+u*343;
   const dist=(tx-x)/(146*k);
   c.globalAlpha=power*Math.exp(-dist*dist)*(.4+.3*sin(i*15));
   c.fillStyle=day?'#ffffdf':'#ffcca5';
   c.fillRect(tx,ty,10+46*u,.85+2*u);
  }
  c.globalAlpha=.54*power;
  spot(c,1588,659,140,75,'#ffbb7380');c.restore();
 }
 // Clip the real lake to the shoreline. The transparent strips above the
 // plate refract the shoreline reflections without moving mountain edges.
 function ripple(c,t,day,source){
  c.save();c.clip(water[+day]);c.globalAlpha=.94;
  const base=day?582:594;
  for(let i=0;i<92;i++){
   const y=base+2*i;
   const dx=(sin(i*.77+t*2.15)*4.7+sin(i*.21-t*1.26)*3.5)*(.6+i*.013);
   c.drawImage(source,0,y+sin(t*1.62+i*.48)*1.93,1144,2.3,dx,y,1144,2.27);
  }
  for(let j=0;j<94;j++){
   const f=(j*.618034)%1,a=(j*.72143)%1;
   const x=day?60+900*f:335+695*f;
   const y=base+4+131*a;
   c.globalAlpha=(.1+.56*Math.pow(.5+.5*sin(t*1.85+j*2.21),4))*(1-a*.6);
   c.fillStyle=day?'#fffde5':'#ffbfab';
   c.fillRect(x+5*sin(t*.61+j),y+sin(t*1.2+j),1.5+(j%9)*1.7,.68+a);
  }
  c.restore();
 }
 // Cache feathered patches once. Wires, posts and the mountain stay fixed.
 const patches=new Map();
 function drift(c,src,key,x,y,w,h,dx,dy,tilt=0){
  let patch=patches.get(key);
  if(!patch){
   patch=document.createElement('canvas');patch.width=w;patch.height=h;
   const g=patch.getContext('2d');if(!g)return;
   g.drawImage(src,x,y,w,h,0,0,w,h);
   g.globalCompositeOperation='destination-in';
   g.translate(w/2,h/2);g.scale(w/2,h/2);
   const mask=g.createRadialGradient(0,0,0,0,0,1);
   mask.addColorStop(0,'#000');mask.addColorStop(.61,'#000');mask.addColorStop(1,'transparent');
   g.fillStyle=mask;g.fillRect(-1,-1,2,2);
   patches.set(key,patch);
  }
  c.save();c.translate(x+w/2+dx,y+h/2+dy);c.rotate(tilt);c.drawImage(patch,-w/2,-h/2);c.restore();
 }
 function air(c,t,day,nightPlate){
  const src=day?fuji:nightPlate;if(!src.naturalWidth)return;
  ripple(c,t,day,src);
  if(day){
   drift(c,src,'cumuli',550,132,565,220,19*sin(.27*t),2.5*sin(.25*t));
   drift(c,src,'west',110,333,606,166,18*sin(.24*t),1.5*sin(.3*t));
   drift(c,src,'sakura',1150,10,295,247,5.1*sin(t*1.5),4.7*sin(t*1.6),.036*sin(1.61*t));
   drift(c,src,'sprig',890,0,208,82,1.4*sin(t*1.4),1.4*sin(t*1.2),.021*sin(1.8*t));
   drift(c,src,'shore',1475,813,196,132,2.7*sin(1.9*t),.9*cos(t),.015*sin(1.71*t));
  }else{
   drift(c,src,'violet',231,254,610,268,21*sin(.25*t),3*sin(.36*t));
   drift(c,src,'peach',752,402,391,116,10*sin(.22*t),2*sin(.41*t));
   drift(c,src,'evening',1405,837,265,104,2.6*sin(1.8*t),.8*sin(1.5*t),.016*sin(t*1.56));
  }
 }
 // Volumetric cloud wisps. Bake a few rows per frame, leaving the first
 // paint free for layout. The two strata drift past each other without
 // reversing. The cloud deck is clipped away from the overhead wires.
 let bank=null;
 function makeVapour(){
  const w=426,h=123;
  const image=document.createElement('canvas');image.width=w;image.height=h;
  const ctx=image.getContext('2d');if(!ctx)return;
  const surface=ctx.createImageData(w,h);
  let seed=9913;
  const noiseTable=Float32Array.from({length:65536},()=>((seed=seed*48271%2147483647)/2147483647));
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y);
   let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
   const a=(i+j*256)&65535;
   return (noiseTable[a]*(1-u)+noiseTable[(a+1)&65535]*u)*(1-v)+(noiseTable[(a+256)&65535]*(1-u)+noiseTable[(a+257)&65535]*u)*v;
  }
  let row=0;
  return ()=>{
   if(row===h)return image;
   const end=Math.min(h,row+6);
   for(;row<end;row++)for(let i=0;i<w;i++){
    let u=i/57,v=row/36,sum=0,scale=.57;
    for(let j=0;j<6;j++){
     sum+=noise(u,v)*scale;u=u*2.13+3;v=v*2.04+3;scale*=.49;
    }
    const dist=(i/w-.5)**2+(row/h-.5)**2;
    const alpha=Math.min(1,Math.max(0,6*(sum-.44-dist*1.36)));
    const k=(row*w+i)*4,light=251-42*alpha*row/h;
    surface.data[k]=light;surface.data[k+1]=light+1;surface.data[k+2]=253;surface.data[k+3]=255*alpha;
   }
   if(row===h){ctx.putImageData(surface,0,0);return image}
  };
 }
 const sky=[
  new Path2D('M130 124H702L1120 367V396L987 385L650 497L130 478Z'),
  new Path2D('M130 239H696L1123 354L1100 382L996 384L834 417L560 491L130 498Z'),
  new Path2D('M734 217L960 99L1594 358L1512 360L1244 421L996 386L770 348Z')
 ];
 const skyMasks=[];
 let airLayer;
 function vapour(target,t,day,bay=false){
  if(!bank)bank=makeVapour();
  const fog=bank?.();if(!fog)return;
  // Feather the sky at the mountain ridgeline, cables and upper branches.
  const key=bay?2:+day;
  if(!airLayer){
   const tile=document.createElement('canvas');tile.width=836;tile.height=265;
   airLayer=tile.getContext('2d');airLayer.scale(.5,.5);
  }
  const c=airLayer;
  if(!skyMasks[key]){
   const mask=document.createElement('canvas');mask.width=836;mask.height=265;
   const pen=mask.getContext('2d');pen.scale(.5,.5);pen.filter='blur(16px)';
   pen.fill(sky[key]);skyMasks[key]=mask;
  }
  c.clearRect(0,0,1672,530);c.save();
  c.globalCompositeOperation='screen';
  for(let i=0;i<2;i++){
   const dx=i===0?t*10.8:t*17.4;
   const left=(bay?745:367)-dx%721;
   c.globalAlpha=day?(i?.32:.47):(i?.12:.17);
   for(let j=0;j<3;j++){
    c.save();c.translate(left+j*721,(bay?259:day?254:331)+i*76+sin(t*.37+j)*8);
    c.rotate(-.16+i*.09);c.scale(1,1+.075*sin(.45*t+i));
    c.drawImage(fog,-73,-89,864,195-i*40);c.restore();
   }
  }
  c.globalAlpha=1;c.globalCompositeOperation='destination-in';
  c.drawImage(skyMasks[key],0,0,1672,530);c.restore();
  target.save();target.globalCompositeOperation='screen';
  target.drawImage(c.canvas,0,0,1672,530);target.restore();
 }
 // Small near-field flowers. Flexible stems trail the breeze with a
 // length-dependent lag. Each corolla rotates around its own stem tip.
 const garden=Array.from({length:28},(_,i)=>({
  x:1440+((i*61)%240),h:43+(i*113)%76,angle:((i*37)%143)/139-.46,
  r:3+(i*3.64)%6,phase:i*1.617,root:940+(i*7)%30
 }));
 function flowers(c,t,day,bay=false){
  c.save();
  if(bay){c.translate(1548,704);c.scale(.61,.64);c.translate(-1660,-940)}
  for(let i=0;i<garden.length;i++){
   const {x,h,angle,r,phase,root}=garden[i];
   const gust=sin(t*1.53-x*.014)+.46*sin(t*2.43-x*.021)+.24*sin(t*4.3-x*.056);
   const theta=angle+.112*gust+.043*sin(phase+t*3.35);
   const tx=x+sin(theta)*h,ty=root-h*cos(theta)-.5*Math.abs(gust);
   const col=day?'#759348':'#373756';
   c.beginPath();c.moveTo(x,root);c.quadraticCurveTo(x+sin(angle)*h*.26,root-h*.68,tx,ty);
   c.strokeStyle=col;c.lineWidth=.84+r*.09;c.stroke();
   c.beginPath();c.moveTo(x,root);c.quadraticCurveTo(x-10,root-24,x+sin(theta-.43)*h*.65,root-h*.56);c.quadraticCurveTo(x-9,root-30,x,root);
   c.fillStyle=day?'#82963d':'#292d49';c.fill();
   if(i%3===0)continue;
   c.save();c.translate(tx,ty);c.rotate(theta*1.23+.15*sin(t*2+phase));c.scale(r,r*(.61+.26*cos(phase)));
   for(let j=0;j<5;j++){
    c.rotate(TAU/5);
    c.fillStyle=day?['#ffc7d5','#fff3ec','#fbaabf','#ffe9f3','#ffd7df'][j]:['#995f92','#c47c9c','#e9a5b5','#945f94','#674e83'][j];
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.73,-.86,-.25,-1.25,0,-.96);c.bezierCurveTo(.3,-1.27,.66,-.56,0,0);c.fill();
   }
   c.fillStyle=day?'#e5a348':'#ebac88';c.beginPath();c.arc(0,0,.21,0,TAU);c.fill();c.restore();
  }
  c.restore();
 }
 // Light breaks up along a changing wave front. Depth controls the
 // wavelength, vertical displacement and width of the reflected highlights.
 function caustics(c,t,day,bay=false){
  c.save();if(bay)c.clip(new Path2D('M934 536H997L1548 577L1357 660L969 672Z'));else c.clip(water[+day]);
  const sun=bay?(day?1049:1003):day?264:786,base=bay?547:day?587:594;
  for(let j=0;j<144;j++){
   const u=(j*.618033)%1,v=(j*.713823)%1;
   const wavelength=2.6+v*7;
   const phase=t*(1.25+u*1.46)+84*u+v*7;
   const crest=.5+.5*sin(phase);
   const x=sun+(u-.5)*(bay?420:460)+wavelength*cos(phase*.51);
   const y=base+v*(bay?119:78)+(1+v)*sin(phase*.84);
   c.globalAlpha=(.12+.69*crest**3)*(.18+.82*Math.exp(-((u-.5)**2)*31));
   c.fillStyle=day?'#fffde0':'#ffbea1';
   c.beginPath();c.ellipse(x,y,(2+v*12)*(.37+crest),.37+v*.65,.039*sin(phase),0,TAU);c.fill();
  }
  c.restore();
 }

 return {init,daytime,air,light,fuji,vapour,flowers,caustics,get ready(){return ready}};
})();
