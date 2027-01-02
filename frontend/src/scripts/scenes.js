// Plate coordinates stay tied to the artwork as the viewport changes.
// Motion is timed in seconds. The foreground and the skyline move at different speeds.
(()=>{
 const root=document.documentElement,by=id=>document.getElementById(id);
 const {PI,cos,sin,random,min,max}=Math,tau=2*PI;
 const compact=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 const clamp=x=>min(1,max(0,x)),petals=Sakura.tiles;
 let clock=0,previous,raf=0;
 // One shared surface for all outdoor stops. It only draws while visible.
 const film=document.createElement('canvas');
 const ctx=film.getContext('2d'),eaves=document.querySelector('.eaves');
 function sizeFilm(){
  if(!ctx)return;
  film.width=compact.matches?960:1672;film.height=compact.matches?540:941;
  ctx.setTransform(film.width/1672,0,0,film.height/941,0,0);
 }
 sizeFilm();compact.addEventListener('change',sizeFilm);
 // Keep the bell usable with a mouse, touch, keyboard and reduced motion.
 const bell=document.querySelector('.bell'),cord=bell.parentElement;
 let dragOrigin=null,extension=0;
 function release(){
  cord.style.removeProperty('--tug');dragOrigin=null;extension=0;
 }
 function home(){
  const top=by('home'),length=extension;
  release();
  if(typeof cancelTrip==='function')cancelTrip();
  if(location.hash!=='#home')history.pushState(null,'','#home');
  top.focus({preventScroll:true});
  const reduced=root.classList.contains('paused');
  if(typeof visitStop==='function')visitStop(0);
  else window.scrollTo({top:0,behavior:reduced||scrollY>1.6*innerHeight?'instant':'smooth'});
  if(!reduced&&cord.animate)cord.animate([
   {transform:'translateY('+(length||12)+'px)'},{transform:'translateY(-4px) rotate(2deg)'},
   {transform:'rotate(-1deg)'},{transform:'none'}
  ],{duration:640,easing:'ease-out'});
 }
 cord.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  cord.setPointerCapture(e.pointerId);dragOrigin=e.clientY;
 });
 cord.addEventListener('pointermove',e=>{
  if(dragOrigin===null||!cord.hasPointerCapture(e.pointerId))return;
  extension=max(0,min(72,e.clientY-dragOrigin));
  cord.style.setProperty('--tug',extension+'px');
 });
 cord.addEventListener('pointerup',e=>{if(e.isPrimary&&dragOrigin!==null)home()});
 cord.addEventListener('pointercancel',release);
 cord.addEventListener('lostpointercapture',release);
 bell.addEventListener('click',e=>{if(!e.detail||dragOrigin!==null)home()});
 const spots=['prize-vista','street','festival','campus'].map(id=>{
  const element=by(id);
  return {id,element,layer:element.firstElementChild,img:element.querySelector('img'),amount:0,travel:0};
 });
 // Leave the static street in its own image layer. Only the walker and
 // reflections need to be painted on every frame.
 const lane=new Image();
 lane.alt='';lane.decoding='async';lane.hidden=true;
 function loadLane(){
  lane.fetchPriority=['#guidelines','#timeline'].includes(location.hash)?'high':'low';
  lane.src=root.dataset.theme==='light'?'/lane-day.webp':'/lane.webp';
 }
 loadLane();
 new MutationObserver(loadLane).observe(root,{attributeFilter:['data-theme']});
 let scene=null,foot=0,stride=0;
 const softEdge=CSS.supports('mask-image','linear-gradient(black,transparent)');
 const gardenLight=document.querySelector('.garden-light');
 const ease=t=>clamp(t)**2*(3-2*clamp(t));
 function place(spot,amount,progress,still){
  spot.amount=amount;spot.travel=clamp(progress);
  if(spot.id!=='prize-vista'){const a=String(+amount.toFixed(4));if(spot.element.style.opacity!==a)spot.element.style.opacity=a}
  spot.element.style.visibility=amount>0?'visible':'hidden';
  if(!amount)return;
  spot.layer.style.transform=still?'none':'scale('+(1.01+spot.travel*(spot.id==='street'?.22:spot.id==='campus'?.035:.105)).toFixed(4)+')';
 }
 window.Scenery={
  opaque:false,parked:false,board:0,
  seek(y,stops,h,still,board,prizes,parked=false){
   this.board=board;
   eaves.style.setProperty('--lift',max(0,(innerWidth>700?46:40)-y)+'px');
   const dissolve=(i,lead=.86,tail=.04)=>still?Number(y>=stops[i]-.5*h):ease((y-stops[i]+h*lead)/(h*(lead-tail)));
   const street=dissolve(4),festival=dissolve(6,.96,.50),rail=dissolve(10,.98,.5),campus=Number(y+h>=stops[11]);
   const progress=(start,end)=>(y-stops[start]+h*.66)/(stops[end]-stops[start]+h*.35);
   place(spots[0],prizes,progress(3,4),still);
   place(spots[1],festival===1?0:street,progress(4,6),still);
   // The same stretch of water stays under both parasol scenes. One
   // scroll fraction drives the art and the reading light in both directions.
   const garden=dissolve(7,.81,.13)*(1-dissolve(8,.89,.14));
   if(this.garden!==garden){
    this.garden=garden;
    gardenLight.style.opacity=garden;
    // Keep a single focal point as the parasol opens onto the far bank.
    // The feather follows scroll position exactly, including in reverse.
    if(softEdge&&!compact.matches){
     const edge=(100-164*garden).toFixed(3)+'%';
     spots[2].element.style.maskImage=garden>0&&garden<1?
       'linear-gradient(108deg,black '+edge+',transparent calc('+edge+' + 64%))':'';
    }
    root.toggleAttribute('data-garden',garden>0);
   }
   const shore=y<stops[7]?'jury':'partners';
   if(root.dataset.bank!==shore)root.dataset.bank=shore;
   if(compact.matches&&spots[2].element.style.maskImage)spots[2].element.style.maskImage='';
   const parasol=softEdge&&!compact.matches?Number(garden<1):1-garden;
   place(spots[2],festival*(1-rail)*parasol,progress(6,10),still);
   // The two skies meet at a moving, feathered edge. As the clock tower
   // reaches the header the mask clears, leaving a fully opaque campus.
   const distance=stops[11]-y;
   // Complete the fade before the bridge can cross the clock face.
   const feather=min(h*.38,362)*ease(distance/(h*.68));
   spots[3].element.style.setProperty('--mist',feather.toFixed(1)+'px');
   place(spots[3],campus,(y-stops[11]+h*.5)/h,still);
   const covered=prizes===1||spots[1].amount===1||spots[2].amount===1||y>=stops[11];
   const uncovered=(this.opaque||this.parked)&&!covered&&!parked;
   this.opaque=covered;this.parked=parked;
   if(uncovered)document.dispatchEvent(new Event('viewuncovered'));
   // On phones a swipe can settle partway between scenes. Keep the
   // crossfade, but retire the festival canvas while browsing the crew.
   const readingCrew=compact.matches&&garden>.88;
   // Do not take the live walker off its layer until the parasol
   // completely covers it. Swapping canvases mid-dissolve causes a jump.
   const walking=spots[1].amount>.1&&festival<1;
   const next=still||readingCrew?null:walking?spots[1]:spots.findLast(v=>v.amount>.1);
   if(scene!==next){
    if(scene?.id==='street'){scene.img.style.visibility='';lane.remove()}
    scene=next;
    if(scene){
     scene.layer.append(film);ctx.clearRect(0,0,1672,941);foot=scene.travel;stride=0;
    }else film.remove();
   }
   by('arrival').style.visibility=rail&&y<stops[11]?'visible':'hidden';
   // Let the bridge train pass the hills before the platform gives way to campus.
   by('arrival').style.opacity=rail;
   run();
  }
 };
 function glow(x,y,w,h,a){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);ctx.globalAlpha=a;
  ctx.globalCompositeOperation='screen';
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'#fff7c0');g.addColorStop(.23,'#ff973fbf');g.addColorStop(1,'#ff531600');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 function lights(list,t){
  for(const [x,y,r] of list)glow(x,y,r,r*1.16,.45+.17*sin(t*2.4+x)+.07*sin(t*6+y));
 }
 const waterline=new Path2D('M480 610H974L1048 658L968 731L810 805L500 850ZM1364 639L1539 650L1375 755L1142 931L1129 854L1300 733Z');
 // Cut soft-edged sprays from the tree itself. Anchor the inner twigs
 // and let the flowers at their ends trail the same wind as the petals.
 const sprays=new WeakMap();
 const clusters={
  campus:[[1458,94,116,83],[1607,186,122,63],[1344,49,93,46],[540,60,133,70],[303,205,134,67]],
  festival:[[413,170,99,88],[754,126,142,68],[957,63,160,63],[854,238,95,58],[83,47,102,53]],
  'prize-vista':[[1307,41,123,52],[1436,139,93,59],[1637,235,54,136],[1553,95,115,100]]
 };
 function flowers(t,img){
  const name=scene.id,list=clusters[name];
  let data=sprays.get(img);
  if(!data||data.key!==img.currentSrc){
   const tiles=list.map(([x,y,w,h])=>{
    const tile=document.createElement('canvas');tile.width=w*2;tile.height=h*2;
    const p=tile.getContext('2d');p.drawImage(img,w-x,h-y);
    p.scale(w,h);p.globalCompositeOperation='destination-in';
    const g=p.createRadialGradient(1,1,.33,1,1,1);
    g.addColorStop(0,'black');g.addColorStop(1,'transparent');p.fillStyle=g;p.fillRect(0,0,2,2);
    return tile;
   });
   data={tiles,key:img.currentSrc};sprays.set(img,data);
  }
  const wind=sin(t*1.62)+.48*sin(.73*t)+.22*sin(t*3.1);
  list.forEach(([x,y,w,h],i)=>{
   const sway=2*wind+1.7*sin(2*t+i*.84);
   ctx.save();ctx.translate(x+sway,y+sway*.43);ctx.rotate(sway*.005);
   ctx.drawImage(data.tiles[i],-w,-h);ctx.restore();
  });
  const campus=name==='campus',jury=name==='festival';
  for(let i=0;i<(compact.matches?15:22);i++){
   const f=(t/(8+(i%6)*.8)+i*.618034)%1;
   const origin=jury?120+(i*263)%960:1220+(i*241)%500;
   const angle=t*(1+i%3*.35)+i*3.3;
   const x=origin-(jury?-1:1)*f*(191+i%4*74)+sin(angle)*26+wind*11+Sakura.x*(.72+i%5*.12);
   const y=25+f*(campus?830:890)+sin(.51*angle)*10+Sakura.y;
   const w=12+(i*17)%21;
   ctx.save();ctx.globalAlpha=.86*min(1,f*13,(1-f)*7);ctx.translate(x,y);
   ctx.rotate(angle*.73);ctx.scale(1,.22+.78*Math.abs(cos(angle)));
   ctx.drawImage(petals[i%3][0],-w*.5,-w*.35,w,w*.7);ctx.restore();
  }
 }
 // Crossfade two passes of the original open sky. The clock tower and
 // the roofline are never sampled by the moving patches.
 let clouds;
 function courtyardSky(t,img){
  if(!clouds||clouds.key!==img.currentSrc){
   const strips=[[627,178,444,174,50],[747,53,306,93,34],[1244,226,171,81,34]];
   clouds={key:img.currentSrc,strips:strips.map(([x,y,w,h,d])=>{
    const el=document.createElement('canvas');el.width=w;el.height=h;
    const mask=el.cloneNode(),m=mask.getContext('2d');
    m.scale(w/2,h/2);const g=m.createRadialGradient(1,1,.43,1,1,1);
    g.addColorStop(0,'#000');g.addColorStop(1,'#0000');m.fillStyle=g;m.fillRect(0,0,2,2);
    return {x,y,w,h,d,mask,p:el.getContext('2d')};
   })};
  }
  for(const {x,y,w,h,d,mask,p} of clouds.strips){
   const f=(t*(.109+(.001*y)% .06))%1;
   p.globalCompositeOperation='source-over';p.globalAlpha=1;
   p.drawImage(img,x+d*(f-.5),y,w,h,0,0,w,h);
   p.globalAlpha=.5+.5*cos(tau*f);
   p.drawImage(img,x+d*((f+.5)%1-.5),y,w,h,0,0,w,h);
   p.globalCompositeOperation='destination-in';p.globalAlpha=1;p.drawImage(mask,0,0);
   ctx.drawImage(p.canvas,x,y);
  }
 }
 // Use the existing film clock and the projected viewBox so a tap lands
 // in the same place on the cropped phone skyline as on a wide display.
 const launcher=document.querySelector('.sky-launch'),rockets=[];
 let nextFire=0,campusInView=true;
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   campusInView=entry.isIntersecting;
   if(!campusInView){rockets.length=0;nextFire=0}
   else if(scene===spots[3])run();
  }).observe(launcher.parentElement);
 }
 function launch(x,y,scale){
  if(rockets.length>=3)rockets.shift();
  rockets.push({start:clock,x,y,scale,angle:random()*tau});
  nextFire=clock+9+random()*5;
 }
 launcher.addEventListener('click',event=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const view=spots[3].layer.getBoundingClientRect();
  if(!view.width||!view.height)return;
  const x=event.detail?(event.clientX-view.left)*1672/view.width:914;
  const y=event.detail?(event.clientY-view.top)*941/view.height:178;
  launch(max(50,min(1622,x)),max(137,min(286,y)),1);
 });
 function fireworks(t){
  if(t>=nextFire)launch(860+random()*125,156+random()*68,.62);
  while(rockets.length&&t-rockets[0].start>2.05)rockets.shift();
  const day=root.dataset.theme==='light';
  ctx.save();ctx.lineCap='round';
  for(const {start,x,y,scale,angle} of rockets){
   const age=t-start;
   if(age<.53){
    const f=age/.53,py=y+196*(1-f)**1.54,px=x+12*(1-f);
    const trail=ctx.createLinearGradient(px,py,px,py+40);
    trail.addColorStop(0,day?'#e37c35':'#fff7bf');trail.addColorStop(1,'#ffc88a00');
    ctx.strokeStyle=trail;ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+3,py+39);ctx.stroke();
    glow(px,py,14,16,.92);continue;
   }
   const u=clamp((age-.53)/1.52),travel=1-(1-u)**3;
   glow(x,y,54,54,.65*(1-u)**9);
   for(let i=0;i<36;i++){
    const a=angle+i*tau/36,r=scale*(i%2?98:65)*(1+.1*sin(i*3.7));
    const distance=r*travel,dy=57*u*u,tail=scale*(2+19*(1-u)**3);
    ctx.globalAlpha=(1-u*u)*(.78+.22*cos(22*u+i))*scale;
    ctx.strokeStyle=day?(i%3?'#d65e49':'#fffce7'):(i%3?'#ffdd9f':'#ffb4c9');
    ctx.lineWidth=2.25-1.15*u;ctx.beginPath();
    ctx.moveTo(x+cos(a)*(distance-tail),y+sin(a)*(distance-tail)+dy-6*u);
    ctx.lineTo(x+cos(a)*distance,y+sin(a)*distance+dy);ctx.stroke();
   }
  }
  ctx.restore();
 }

 function shrine(t,img){
  ctx.save();ctx.clip(waterline);
  for(let y=612;y<924;y+=compact.matches?3:2){
   const shift=(sin(y*.26+t*2.6)+cos(y*.58-t*2))*(y-563)*.025;
   const band=compact.matches?3:2;
   ctx.drawImage(img,440,y+sin(y*.27+t*1.52)*1.6,1130,band,440+shift,y,1130,band);
  }
  ctx.fillStyle='#ffdcad';
  for(let i=0;i<70;i++){
   const x=633+(i*211)%821,y=630+(i*143)%253;
   ctx.globalAlpha=.72*max(0,sin(t*2.63+i*8.2))**5;
   ctx.fillRect(x+sin(t*1.8+i)*8,y,4+i%12,1.6);
  }
  ctx.restore();
  lights([[1582,732,91],[1491,810,132],[1531,645,52],[757,642,48],[895,623,57]],t);
 }
 // Separate cutouts from the source frame. Each leg pivots from the hip,
 // the shoes lift on the recovery step, and the bag lags the shoulders.
 const coat=new Path2D('M325 520L315 510L319 507L315 501L322 494L318 491L331 488L337 484L347 489L357 494L354 502L350 515L362 527L375 544L380 585L395 630L380 640L371 649L365 638L371 695L354 700L333 689L304 696L304 680L291 675L295 642L280 599L284 580L300 539L314 530L315 522Z');
 const bag=new Path2D('M284 618L295 608L323 596L320 637L305 648L292 649L282 641Z');
 const scarf=new Path2D('M337 540L355 535Q390 581 419 575Q452 573 467 595L453 590L464 604L458 606L461 625Q453 607 429 607L386 581Q354 571 337 540');
 const legs=[new Path2D('M310 672L337 671L331 733L333 748L330 759L333 778L321 778L320 739L312 737Z'),new Path2D('M328 677L358 676L357 719L350 732L347 748L351 766L348 772L336 770L333 743Z')];
 function part(img,path,x,y,angle,dy=0){
  ctx.save();ctx.translate(x,y+dy);ctx.rotate(angle);ctx.translate(-x,-y);
  ctx.clip(path);ctx.drawImage(img,275,478,202,310,275,478,202,310);ctx.restore();
 }
 function walk(t,dt,img){
  if(!lane.complete||!lane.naturalWidth)return;
  if(!lane.isConnected){
   scene.layer.insertBefore(lane,film);lane.hidden=false;
   scene.img.style.visibility='hidden';
  }
  const delta=(scene.travel-foot)*(1-Math.exp(-dt*5));
  foot+=delta;stride+=(min(1,Math.abs(delta)*210)-stride)*min(1,dt*9);
  const phase=foot*36,bob=stride*cos(phase*2)*3+1.1*sin(t*2.1);
  const size=1.15-foot*.47;
  ctx.save();ctx.translate(288+foot*186,810-foot*128);ctx.scale(size,size);ctx.translate(-335,-778);
  ctx.fillStyle='#30111599';ctx.beginPath();ctx.ellipse(310,784,58,9,-.14,0,tau);ctx.fill();
  const step=sin(phase)*stride;
  part(img,legs[1],345,688,.082*step,5-12*max(0,-step));
  part(img,legs[0],322,688,-.082*step,-12*max(0,step));
  ctx.translate(2*step,bob);
  part(img,coat,335,578,.013*step);
  part(img,bag,317,597,.048*sin(phase-.5)*stride);
  part(img,scarf,341,539,.062*sin(t*2.9)+.024*sin(t*5.9)+Sakura.x*.0015);
  ctx.restore();
  lights([[75,238,202],[305,437,64],[436,504,45],[494,534,32],[672,698,92],[441,677,43],[369,738,37]],t);
  for(let j=0;j<10;j++)glow(396+j*31,850-j*8,3,48,.18+.08*sin(t+j*3));
 }
 const parasol=new Path2D('M0 346Q85 368 215 403Q361 422 548 564L513 582L687 692L726 696L703 711L863 941H0Z');
 // Free the large petals silhouetted beside the parasols. Sample the
 // adjacent sky along each row once, keeping the bright ribs untouched.
 let loose;
 function parasolPetals(t,img){
  if(loose?.src!==img.currentSrc){
   const day=img.currentSrc.includes('-day.');
   const edges=day?[[784,349,20,13],[722,484,25,20],[788,593,25,26],[793,699,23,20],[850,798,31,17]]:
    [[783,350,18,13],[757,479,24,17],[784,592,18,21],[794,695,19,15],[851,799,27,16]];
   const tiles=edges.map(([x,y,w,h])=>{
    const sky=document.createElement('canvas');sky.width=w*2;sky.height=h*2;
    const cover=sky.getContext('2d');
    cover.drawImage(img,x+w,y-h,5,2*h,0,0,2*w,2*h);
    cover.scale(w,h);cover.globalCompositeOperation='destination-in';
    const g=cover.createRadialGradient(1,1,.76,1,1,1);
    g.addColorStop(0,'black');g.addColorStop(1,'transparent');
    cover.fillStyle=g;cover.fillRect(0,0,2,2);
    const tile=sky.cloneNode(),p=tile.getContext('2d');
    p.drawImage(img,w-x,h-y);
    const pixels=p.getImageData(0,0,w*2,h*2);
    for(let j=0;j<h*2;j++){
     const d=pixels.data,end=((j+1)*2*w-1)*4;
     for(let i=0;i<2*w;i++){
      const k=(j*2*w+i)*4;
      const weight=day?(d[k+2]-d[k+1])-(d[end+2]-d[end+1]):d[k]-d[end];
      d[k+3]=255*clamp((weight-2)/(day?9:35))*clamp(5*(1-Math.hypot(i/w-1,j/h-1)));
     }
    }
    p.putImageData(pixels,0,0);return {sky,tile,x,y,w,h};
   });
   loose={src:img.currentSrc,tiles};
  }
  for(const {sky,x,y,w,h} of loose.tiles)ctx.drawImage(sky,x-w,y-h);
  loose.tiles.forEach(({tile,x,w,h},i)=>{
   const age=(t/(11+i*.77)+i*.191+.11)%1,turn=t*1.15+i*2;
   ctx.save();ctx.globalAlpha=min(1,age*12,(1-age)*8);
   ctx.translate(x-210+age*300+55*sin(turn*.71)+14*cos(turn*1.17)+Sakura.x,35+940*age+19*sin(turn)+Sakura.y);
   ctx.rotate(.88*sin(turn)+age*4.6);ctx.scale(1,.17+.83*Math.abs(cos(turn*.89)));
   ctx.drawImage(tile,-w,-h);ctx.restore();
  });
 }
 function festival(t,img){
  ctx.save();ctx.translate(192,751);ctx.rotate(.014*sin(t*.98)+.09*(scene.travel-.61));ctx.translate(-192,-751);
  ctx.clip(parasol);ctx.drawImage(img,0,0);ctx.restore();
  parasolPetals(t,img);
  lights([[486,307,108],[604,216,164],[578,489,82],[183,761,174]],t);
 }
 function destination(t){
  if(root.dataset.theme==='dark')lights([[1162,647,78],[369,512,91],[255,663,60],[1181,740,84],[759,471,48]],t);
  // Swifts settling on the clock tower.
  ctx.save();ctx.strokeStyle='#241720bd';ctx.lineWidth=1.65;
  for(let i=0;i<5;i++){
   const x=1570-((t*43+i*43)%1660),y=79+i*9+18*sin(i+t*.36),wing=6*sin(t*6.1+i);
   if(x>1070&&x<1260)continue;ctx.beginPath();ctx.moveTo(x-11,y-wing);ctx.quadraticCurveTo(x-4,y-4,x,y+1);ctx.quadraticCurveTo(x+4,y-4,x+12,y-wing);ctx.stroke();
  }
  ctx.restore();
 }
 function draw(ms){
  raf=0;if(window.genesisScrolling||document.hidden||root.classList.contains('paused'))return;
  if(!previous||ms-previous>=31){
   const dt=min(.08,(ms-(previous||ms))/1000);previous=ms;clock+=dt;
   if(ctx&&scene&&scene.img.complete&&scene.img.naturalWidth&&(scene!==spots[3]||campusInView)){
    ctx.clearRect(0,0,1672,941);
    if(scene===spots[0])shrine(clock,scene.img);
    if(scene===spots[1])walk(clock,dt,scene.img);
    if(scene===spots[2])festival(clock,scene.img);
    if(scene===spots[3]){
     courtyardSky(clock,scene.img);fireworks(clock);destination(clock);
    }
    if(scene!==spots[1])flowers(clock,scene.img);
   }
  }
  // seek() wakes the painter as soon as the carriage gives way.
  if(scene&&(scene!==spots[3]||campusInView))run();
 }
 function run(){
  if(!raf&&!window.genesisScrolling&&!document.hidden&&!root.classList.contains('paused')&&!root.classList.contains('opening'))raf=requestAnimationFrame(draw);
 }
 function repaint(){
  cancelAnimationFrame(raf);previous=0;draw(performance.now());
 }
 document.addEventListener('stoparrived',repaint);
 document.addEventListener('stationpalette',repaint);
 new MutationObserver(run).observe(root,{attributeFilter:['class']});
 document.addEventListener('genesis-scroll-rest',run);
 document.addEventListener('visibilitychange',run);
 // Deferred script execution may follow the first layout on a slow device.
 dispatchEvent(new Event('resize'));run();
})();
