// Lakeside station. All measurements here are in the 1672 × 941 painting.
// The front is perpendicular to the track. The carriage sides recede toward
// the rail intersection, so each window must move at its own projected speed.
(()=>{
 const station=document.getElementById('platform'),shore=document.getElementById('shore');
 const source=document.getElementById('train-stock');
 let material='',day=false,parkedAt=0;
 const {min,max,sin,cos}=Math;
 const outline=new Path2D('M1113 580L1114 459Q1114 426 1137 422L1199 409L1202 396L1237 392V386H1246V391L1310 394L1325 401L1332 401L1356 415L1360 436L1360 634L1345 692L1333 699L1151 698Q1132 697 1131 687L1126 637L1120 635Z');
 const X=1640,Y=582,edge=1356,D=X-edge;
 const sides=document.createElement('canvas');
 sides.width=226;sides.height=294;
 function prepare(){
  if(!source.naturalWidth)return;
  day=source.currentSrc.includes('lakeside-day');
  sides.getContext('2d').drawImage(source,1352,408,226,294,0,0,226,294);
  parkedAt=0;material=source.currentSrc;
 }
 source.addEventListener('load',prepare);
 if(source.complete)prepare();
 const ice=new Path2D('M1238 359Q1247 340 1260 342L1348 338Q1360 337 1368 354M1242 361Q1254 341 1260 345L1344 341M1271 342L1261 382L1269 398M1330 340L1341 377L1337 399M1271 342L1339 379M1329 341L1263 382M1274 342L1288 393');
 const walk=new Path2D('M1574 519L1583 519L1583 616L1574 616Z');
 function halo(c,x,y,w,h,intensity){
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=intensity;
  const g=c.createRadialGradient(0,0,.02,0,0,1);
  g.addColorStop(0,'#fffddf');g.addColorStop(.18,'#ffa336aa');g.addColorStop(.5,'#ff783849');g.addColorStop(1,'#ff4b1c00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 // Isolate hanging sprays from the two paintings once per theme. The hard
 // trunk, moon, electric poles and power lines stay on the original plate.
 // Each twig rotates around its own joint, with a phase lag out to the tips.
 let branches=[],plateKey='';
 function canopy(){
  const specs=day?[
   [580,20, 'M579 0L486 40 401 95 267 194 80 280 75 245 130 217 134 182 188 185 249 135 340 89 454 33 475 0Z'],
   [1059,30,'M1059 22L930 91 853 157 720 187 701 150 748 87 831 45 950 44 1005 0Z'],
   [1052,88,'M1054 92L975 178 921 256 804 311 809 273 737 281 741 241 833 196 859 144 977 92Z'],
   [1335,46,'M1335 47L1265 147 1164 216 1050 265 1040 232 1106 193 1168 116 1255 67Z'],
   [1510,134,'M1508 130L1423 193 1284 260 1285 229 1344 160 1446 116Z'],
   [1620,215,'M1619 204L1538 267 1462 326 1366 394 1351 366 1390 279 1478 220 1555 189Z']
  ]:[
   [1120,17,'M908 0L1124 0 1108 33 1028 54 945 63Z'],
   [1200,93,'M1198 88L1121 151 1068 203 953 224 933 125 998 133 1031 88 1090 72Z'],
   [1264,53,'M1258 47L1234 138 1173 212 1104 211 1111 162 1154 123 1165 78Z'],
   [1362,62,'M1361 59L1340 107 1250 207 1180 255 1172 224 1242 164 1255 105 1317 66Z'],
   [1575,130,'M1577 126L1569 178 1489 190 1471 144 1507 117Z'],
   [1633,220,'M1632 215L1566 263 1497 330 1405 362 1404 301 1460 227 1556 195Z']
  ];
  branches=specs.map(([ax,ay,d],i)=>{
   const left=Math.max(0,ax-535),top=Math.max(0,ay-70);
   const tile=document.createElement('canvas'),w=tile.width=Math.min(560,1672-left),h=tile.height=365;
   const b=tile.getContext('2d',{willReadFrequently:true});
   b.save();b.translate(-left,-top);b.clip(new Path2D(d));b.drawImage(shore,0,0);b.restore();
   const spray=b.getImageData(0,0,w,h),clear=b.createImageData(w,h),s=spray.data,out=clear.data;
   // Chroma key out the sky. Sample the nearest exposed sky under each
   // flower so that gusts never leave a second set of petals behind.
   for(let p=0;p<s.length;p+=4){
    if(!s[p+3])continue;
    const r=s[p],g=s[p+1],blue=s[p+2];
    const coverage=day?Math.min(r-blue*.935,r-g+4,(r-110)*.72,(r+g+blue-378)*.3):Math.min(r-g*1.25,r-blue*.61);
    const a=Math.min(1,Math.max(0,(coverage+3)/16));
    s[p+3]*=a;
   }
   const ref=document.createElement('canvas');ref.width=w;ref.height=h;
   const back=ref.getContext('2d');back.drawImage(shore,-left,-top);
   const sky=back.getImageData(0,0,w,h).data;
   for(let p=0;p<s.length;p+=4){
    if(!s[p+3])continue;
    let k=p;
    for(let j=2;j<58;j+=2){
     const q=p+j*w*4;
     if(q<s.length&&!s[q+3]&&sky[q+2]>sky[q]*1.03){k=q;break}
     const u=p-j*w*4;
     if(u>0&&!s[u+3]&&sky[u+2]>sky[u]*1.03){k=u;break}
    }
    out[p]=sky[k];out[p+1]=sky[k+1];out[p+2]=sky[k+2];out[p+3]=k===p?0:s[p+3];
   }
   b.putImageData(spray,0,0);back.putImageData(clear,0,0);
   return {ax,ay,left,top,tile,ref,i};
  });
  plateKey=shore.currentSrc;
 }
 function spring(c,t){
  if(plateKey!==shore.currentSrc)canopy();
  for(const b of branches)c.drawImage(b.ref,b.left,b.top);
  for(const {ax,ay,left,top,tile,i} of branches){
   const phase=t-ax*.0016,wind=sin(phase*1.36)+.38*sin(phase*2.63+i*.62)+.14*cos(phase*5.3+i);
   c.save();c.translate(ax,ay);c.rotate((day?.019:.033)*wind);
   c.drawImage(tile,left-ax,top-ay);c.restore();
  }
 }
 // The original print includes a meteor. Reconstruct just the narrow line
 // of sky under it once, so there is no frozen trail between crossings.
 let skyRepair,clouds;
 function nightSky(){
  const tile=(w,h)=>{
   const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
   return sheet.getContext('2d');
  };
  const strip=tile(176,102);
  strip.drawImage(shore,-830,-66);
  const pixels=strip.getImageData(0,0,176,102),p=pixels.data;
  for(let x=0;x<166;x++){
   const u=x-13,y=86-.553*u+.00063*u*u;
   const r=u<20?10:6;
   const a=max(0,Math.floor(y-r)),b=min(101,Math.ceil(y+r));
   for(let j=a+1;j<b;j++){
    const k=(j*176+x)*4,v=(j-a)/(b-a);
    for(let m=0;m<3;m++)p[k+m]=(1-v)*p[(a*176+x)*4+m]+v*p[(b*176+x)*4+m];
   }
  }
  strip.putImageData(pixels,0,0);skyRepair=strip.canvas;
  // Opaque cores move the detailed cloud contours from the source painting.
  // Soft boundaries hold the stars, branches, power lines and Fuji still.
  clouds=[
   [202,0,577,261,105,8.5,19,'M55 -50H427L472 14L519 81L541 133L412 218L191 213Z'],
   [280,177,598,248,102,12,14,'M41 48L269 13L470 35L536 98L554 180L261 221L32 186Z'],
   [543,307,416,139,66,7.2,10,'M22 26L292 14L370 64L328 92L137 123L17 98Z'],
   [1233,202,238,99,34,5.3,6,'M48 23L114 20L143 28L202 28L184 60L94 81Z']
  ].map(([x,y,w,h,span,speed,soft,path])=>{
   const matte=tile(w,h),film=tile(w,h);
   matte.filter='blur('+soft+'px)';matte.fill(new Path2D(path));
   return {matte:matte.canvas,film,x,y,w,h,span,speed};
  });
 }
 function driftNight(c,t){
  if(!skyRepair)nightSky();
  c.drawImage(skyRepair,830,66);
  for(const [i,layer] of clouds.entries()){
   // These western cloud banks are outside the portrait crop.
   if(portrait.matches&&i<2)continue;
   const {matte,film,x,y,w,h,span,speed}=layer;
   const phase=(t*speed/span+i*.17)%1,second=(phase+.5)%1;
   const blend=.5+.5*cos(2*Math.PI*phase);
   const lift=i===0?0:(i===3?1.2:3.4)*sin(.49*t+i);
   // Both exposures travel west. Each wraps only at zero opacity.
   film.globalCompositeOperation='source-over';
   film.globalAlpha=1;
   film.drawImage(shore,x+span*(phase-.5),y+lift,w,h,0,0,w,h);
   film.globalAlpha=blend;
   film.drawImage(shore,x+span*(second-.5),y+lift,w,h,0,0,w,h);
   film.globalAlpha=1;
   film.globalCompositeOperation='destination-in';film.drawImage(matte,0,0);
   c.drawImage(film.canvas,x,y);
  }
 }
 function meteor(c,t){
  // Stagger the starts and trajectories. On phones use the visible gap
  // under the canopy, just above the wires.
  const mobile=portrait.matches;
  const cycle=t%24;
  const flights=mobile?[[.9,1136,206,208,99],[8.8,1108,227,182,95],[17.6,1356,222,117,45]]:
   [[.85,997,100,402,199],[8.6,1142,207,339,140],[17.1,905,73,310,175]];
  for(const [start,x0,y0,dx,dy] of flights){
   const u=(cycle-start)/1.48;
   if(u<=0||u>=1)continue;
   const x=x0-u*dx,y=y0+u*dy,light=min(1,u*6,(1-u)*3.3);
   const tail=min(.49,u*1.22)*(1-.46*u);
   const trail=c.createLinearGradient(x,y,x+dx*tail,y-dy*tail);
   trail.addColorStop(0,'#fff');trail.addColorStop(.18,'#ffe1f2f7');
   trail.addColorStop(.55,'#efc6ff96');trail.addColorStop(1,'#ccb3ff00');
   c.save();c.globalAlpha=light;
   c.fillStyle=trail;c.beginPath();c.moveTo(x-1,y-1.6);
   c.lineTo(x+dx*tail,y-dy*tail);c.lineTo(x+1,y+1.6);c.closePath();c.fill();
   const head=c.createRadialGradient(x,y,1,x,y,15);
   head.addColorStop(0,'#fff');head.addColorStop(.17,'#ffdcff');
   head.addColorStop(.42,'#f091f376');head.addColorStop(1,'#cd93ff00');
   c.fillStyle=head;c.fillRect(x-15,y-15,30,30);c.restore();
  }
 }
 // Isolate the printed petals on the platform in both crops. Each small
 // repair and its transparent sprite are cached until the theme changes.
 const portrait=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 let breeze;
 function prepareBreeze(){
  const canvas=(w,h,read=false)=>{
   const el=document.createElement('canvas');el.width=w;el.height=h;
   return el.getContext('2d',{willReadFrequently:read});
  };
  const sheet=canvas(794,211,true);
  sheet.drawImage(shore,780,194,794,211,0,0,794,211);
  const areas=day?[[1113,305,12,8],[1330,267,9,6],[371,220,24,17]]:[
   [950,281,8,7],[1000,292,5,5],[1012,246,16,9],[1066,281,7,5],
   [1079,330,6,6],[1089,370,13,10],[1113,305,14,9],[1493,362,14,14],[1522,385,15,9],
   [1063,673,15,12],[1296,183,8,9],[910,86,6,5]
  ];
  const scraps=areas.map(([x,y,rx,ry])=>{
   const w=2*rx+1,h=2*ry+1,ox=x-780-rx,oy=y-194-ry;
   const tile=canvas(w,h,true);
   tile.drawImage(shore,x-rx,y-ry,w,h,0,0,w,h);
   const bg=tile.getImageData(0,0,w,h),fg=tile.createImageData(w,h);
   const data=bg.data,out=fg.data;
   for(let i=1;i<w-1;i++)for(let j=1;j<h-1;j++){
    const u=i/(w-1),v=j/(h-1),k=4*(j*w+i);
    const strength=min(1,max(0,(1-Math.hypot(2*u-1,2*v-1))*5));
    if(!strength)continue;
    let diff=0;
    for(let ch=0;ch<3;ch++){
     const across=data[j*w*4+ch]*(1-u)+data[(j*w+w-1)*4+ch]*u;
     const down=data[i*4+ch]*(1-v)+data[((h-1)*w+i)*4+ch]*v;
     const backdrop=across*.45+down*.55;
     out[k+ch]=data[k+ch];
     if(!ch)diff=data[k]-backdrop;
     data[k+ch]=data[k+ch]*(1-strength)+backdrop*strength;
    }
    out[k+3]=255*strength*min(1,max(0,(diff-12)/48));
   }
   tile.putImageData(bg,0,0);
   sheet.putImageData(bg,ox,oy);
   const petal=canvas(w,h);petal.putImageData(fg,0,0);
   return {x,y,rx,ry,petal:petal.canvas,patch:tile.canvas};
  });
  // Only move cloud pixels inside the spaces between the poles. A soft
  // edge on each patch protects the mountain and the wires above it.
  const decks=[
   [814,201,212,93,61,13.7,day?'M43 32L169 22L193 65L58 72Z':'M23 32L114 16L173 62L46 71Z'],
   [864,257,248,100,78,17,day?'M40 39L145 13L196 31L183 69L40 63Z':'M21 17L141 14L198 40L177 77L18 69Z'],
   [840,331,277,68,58,13.6,'M21 17L234 12L250 40L126 56L19 48Z'],
   [1150,326,150,61,29,8.2,'M40 42L60 12L110 12L137 44Z'],
   [1381,321,137,78,43,12,'M22 12L93 11L121 41L99 59L58 55Z']
  ].map(([x,y,w,h,span,speed,path])=>{
   const mask=canvas(w,h);
   mask.filter='blur(7px)';mask.fill(new Path2D(path));
   return {x,y,w,h,span,speed,mask:mask.canvas,layer:canvas(w,h)};
  });
  // A few close petals catch the light on their curled edge.
  const close=canvas(42,28),tint=close.createLinearGradient(8,22,28,5);
  tint.addColorStop(0,day?'#be4264':'#e96196');
  tint.addColorStop(.6,day?'#ff8595':'#ffb2c6');
  tint.addColorStop(1,'#fff1df');close.fillStyle=tint;
  close.fill(new Path2D('M3 21Q10 6 31 4L36 5L32 9L39 8Q32 22 16 21L3 23Z'));
  close.fillStyle='#ffefdb9c';close.fill(new Path2D('M4 21Q14 18 27 10Q18 19 4 22Z'));
  return {key:shore.currentSrc,sheet:sheet.canvas,scraps,decks,close:close.canvas};
 }
 function platformSky(c,t){
  if(breeze?.key!==shore.currentSrc)breeze=prepareBreeze();
  const {sheet,scraps,decks}=breeze;
  for(const {x,y,rx,ry,patch} of scraps)c.drawImage(patch,x-rx,y-ry);
  for(const {x,y,w,h,span,speed,mask,layer} of decks){
   const f=(t*speed/span+y*.043)%1;
   const rise=2.95*sin(y+.48*t);
   layer.globalCompositeOperation='source-over';layer.globalAlpha=1;
   layer.drawImage(sheet,x-780+span*(f-.5),y-194+rise,w,h,0,0,w,h);
   layer.globalAlpha=.5+.5*cos(2*Math.PI*f);
   layer.drawImage(sheet,x-780+span*((f+.5)%1-.5),y-194+rise,w,h,0,0,w,h);
   layer.globalCompositeOperation='destination-in';layer.globalAlpha=1;
   layer.drawImage(mask,0,0);c.drawImage(layer.canvas,x,y);
  }
 }
 function blossomFlight(c,t,compact){
  // Painted petals fall from the branches with a common breeze. Their
  // broad sides catch the light, then narrow as the stem turns over.
  const pieces=breeze.scraps;
  const sway=21*sin(t*.89)+9*cos(t*1.36);
  for(let i=0;i<(compact?24:32);i++){
   const close=i%4===0||i===7;
   const depth=.5+.5*sin(i*2.7);
   const start=i%3===0?1430+(i*89)%270:970+(i*71)%315;
   const span=compact?371:420+depth*80;
   const f=(t/(7.3+(i%5)*.78-depth*1.7)+i*.618034)%1;
   const phase=t*(1.24+.61*depth)+i*2.73;
   const x=start-f*(152+104*depth)+(sway+Sakura.x)*(.58+depth*.46)+sin(phase*.82)*37+11*cos(phase*1.6);
   const y=163+span*f+sin(phase)*12+cos(phase*2.17)*4+Sakura.y*(.4+depth*.5);
   const roll=.43+.57*cos(phase*1.31+i*.35);
   const size=close?.39+depth*.26:(day?1.25:.94)+depth*.21;
   const {petal,rx,ry}=pieces[(i*5+2)%(day?2:9)];
   c.save();c.translate(x,y);c.rotate(.84*sin(phase)+.33*cos(phase*.62)+.24*t*(i%2?1:-1));
   c.transform(size,.12*roll,.15*sin(phase),size*(.17+.88*Math.abs(roll)),0,0);
   c.globalAlpha=min(1,f*9,(1-f)*5)*(.64+.34*Math.abs(roll));
   if(close)c.drawImage(breeze.close,-21,-14);
   else c.drawImage(petal,-rx,-ry);
   c.restore();
  }
 }
 function atmosphere(c,t,compact){
  const gpu=weather.render(station,shore,t,day,false);
  LakeAir.station(c,shore,t,day,gpu);
  if(!day)driftNight(c,t);
  platformSky(c,t);
  railway.vapour(c,t,day,false);
  spring(c,t);
  blossomFlight(c,t,compact);
 }
 function skyLights(c,t){
  c.save();
  c.globalCompositeOperation='screen';
  if(day){
   c.globalCompositeOperation='source-over';
   // Birds are behind the train and the passenger, strictly above either roof.
   for(let i=0;i<4;i++){
    const x=1492-((t*37+i*25+196)%1590),y=249+21*sin(x*.007)+i*7+sin(t+i)*5,wing=sin(6*t+i)*3.4;
    c.globalAlpha=Math.min(1,Math.max(0,(1450-x)/175));
    c.beginPath();c.moveTo(x-6,y-wing);c.quadraticCurveTo(x-2,y,x,y+1.8);
    c.quadraticCurveTo(x+2,y,x+6,y-wing);c.lineWidth=1.25;c.strokeStyle='#17183ea9';c.stroke();
   }

   c.restore();return;
  }
  halo(c,1419,171,134,134,.21+.09*sin(t*1.23));
  halo(c,1606,437,88,78,.48+.16*sin(t*2.9));
  halo(c,1594,485,36,43,.35+.1*cos(t*4));
  meteor(c,t);
  c.restore();
 }
 // Inverse map the carriages one screen column at a time.
 const parked=document.createElement('canvas');
 parked.width=352;parked.height=390;
 function windows(c,nose,end,z){
  const dx=1;
  for(let x=max(0,Math.floor(nose)-1);x<end;x+=dx){
   const depth=D/(X-x);
   const u=depth-z+1;
   const src=X-D/u,scale=u/depth;
   const top=416+(src-edge)*.66-Math.max(0,src-1486)*.14;
   const bottom=689-(src-edge)*.44+Math.max(0,src-1486)*.15;
   c.drawImage(sides,src-1352,top-408,max(.48,dx/(scale*scale)),bottom-top,x,Y+(top-Y)*scale,dx+.05,(bottom-top)*scale);
  }
 }
 function train(c,z,t){
  const back= D/(X-1574)-1;

  const end=X-D/(z+back),s=1/z,nose=X-D*s;
  c.save();
  // Contact shadow on the rails.
  c.fillStyle='#100815bb';c.beginPath();
  c.moveTo(end,Y+38/(z+back));c.lineTo(X-534*s,Y+114*s);
  c.lineTo(X-345*s,Y+144*s);c.lineTo(end,Y+108/(z+back));c.fill();
  // The windows stop moving at the end of the approach. The lights
  // and water keep their own clocks, while the carriage only needs one blit.
  if(time===8.5){
   if(parkedAt!==z){
    const side=parked.getContext('2d');
    side.setTransform(1,0,0,1,-1280,-375);
    side.clearRect(1280,375,parked.width,parked.height);
    windows(side,nose,end,z);
    parkedAt=z;
   }
   c.drawImage(parked,1280,375);
  }else windows(c,nose,end,z);
  {
   c.translate(X,Y);c.scale(s,s);c.translate(-X,-Y);
   // Headlamps reflect down the rails, well ahead of the bogies.
   c.save();c.globalCompositeOperation='screen';
   for(const x of [1154,1312]){
    c.save();c.translate(x-163,762);c.rotate(-.31);
    halo(c,0,0,239,19,day?.18:.68);halo(c,0,0,306,66,day?.06:.24);c.restore();
   }
   c.restore();
   c.translate(0,min(1,max(0,z-.93)*3)*(sin(t*9)*.48+sin(t*3.4)*.46));
   c.save();c.strokeStyle='#191729';c.lineWidth=2.1;c.stroke(ice);
   c.clip(outline);c.drawImage(source,1110,382,254,320,1110,382,254,320);c.restore();
   c.globalCompositeOperation='screen';
   for(const x of [1154,1312]){
    halo(c,x,586,79,66,.52+.08*sin(t*2.1));halo(c,x,586,147,6,.32);
   }
   halo(c,1232,494,30,61,.16+.08*sin(t*3.5));
  }
  c.restore();
  c.save();c.clip(walk);c.drawImage(shore,1573,518,12,100,1573,518,12,100);c.restore();
 }
 let time=0,elapsed=0,last=null;
 document.addEventListener('visibilitychange',()=>{last=null});
 window.Lakeside={
  refresh:prepare,
  restart(){time=0;last=null},
  get ready(){return source.complete&&shore.complete&&material&&source.currentSrc===material&&!!shore.naturalWidth},
  paint(c,dt,ms){
   if(!this.ready){station.classList.remove('arriving');return}
   station.classList.add('arriving');
   // Keep the approach on a wall clock even when a frame takes over 70 ms.
   const advance=last===null?0:Math.max(0,(ms-last)/1000);last=ms;
   elapsed+=min(advance,.24);time=min(8.5,time+advance);
   const compact=portrait.matches;
   atmosphere(c,elapsed,compact);skyLights(c,elapsed);
   const stop=compact?.955:.895;
   // A single approach with a smooth, fixed stop at the boarding mark.
   // Scrolling early can bring the train in, but cannot reverse it.
   time=max(time,8.5*min(1,(window.Scenery?.board||0)*6));
   const z=stop+0.75*(1-time/8.5)**2.1;
   train(c,z,elapsed);
  }
 };
})();
