// The scenery is authored on 1672 × 941 plates. Each paint surface covers
// only the sky or lake it animates. The scenery never moves the train frame.
const LakeAir=(()=>{
 const {sin,cos,max,min,PI}=Math,tau=PI*2;
 const root=document.documentElement;
 const carriage=document.querySelector('#midnight .crew-shore');
 const outside=document.querySelector('#midnight img');
 const compact=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 const paint=(width,height)=>{
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
 };
 function layer(x,y,w,h){
  const p=paint(w,h);
  Object.assign(p.canvas.style,{left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'});
  carriage.append(p.canvas);
  p.translate(-x,-y);
  return p;
 }
 const crewWater=[
  'M815 437L1129 427L1158 418L1286 402L1504 401L1451 419L1386 434L1435 446L1556 444L1640 448L1640 562L1565 548L1518 515L1472 561L1407 553L1374 587L1240 563L1178 573L1121 559L1058 554L1009 516L895 496L872 466L783 464Z',
  'M696 447L1118 431L1164 415L1298 411L1483 411L1410 429L1371 441L1581 447L1637 446V573L1582 556L1556 516L1510 540L1461 562L1428 542L1382 579L1238 559L1160 565L1092 534L1039 511L1010 505L971 488L877 491L785 466L743 464Z'
 ].map(d=>new Path2D(d));
 const stationWater=[
  'M23 594L1126 595V674L963 701L759 727L561 765L315 801L23 839Z',
  'M20 605H1126V677L922 710L686 748L394 802L98 840L20 847Z'
 ].map(d=>new Path2D(d));
 // Use more samples near the viewer. The phase compresses towards the
 // horizon, and the reflected light path widens in the foreground.
 function reflections(onTrain,day){
  const shore=onTrain?(day?408:400):(day?605:595);
  const bottom=onTrain?592:847;
  const path=(onTrain?crewWater:stationWater)[+day];
  const left=onTrain?680:20,right=onTrain?1641:1127;
  const beam=onTrain?1363:day?506:956;
  const bars=[];
  for(let y=shore;y<bottom;y+=2){
   const depth=(y-shore)/(bottom-shore);
   const size=Math.sqrt(depth)*(onTrain?.67:1);
   bars.push({y,size,phase:(onTrain?17:24)*Math.log1p(depth*6.1),drift:sin(y*(onTrain?.39:2.37))});
  }
  let seed=2811;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const sparks=Array.from({length:onTrain?165:250},(_,i)=>{
   const v=rand(),y=shore+(bottom-shore)*v;
   const lane=beam+(rand()+rand()-1)*(76+v*165);
   const x=i%3?lane:left+(right-left)*rand();
   return {x,y,offset:rand()*tau,speed:1.5+rand()*2.25,
    width:(3+rand()*16)*(.42+v),height:.75+v*1.6,lit:i%3!==0};
  });
  return (p,img,t,move)=>{
   if(onTrain)t*=.81;
   p.save();p.clip(path);
   if(move){
    // Shear thin horizontal bands by the local wave slope. Only sample
    // water already in the artwork, leaving piers and rocks untouched.
    for(const {y,size,phase,drift} of bars){
     const swell=sin(phase*.64-t*1.54+drift*.29);
     const small=sin(phase*2.58+t*2.81+1.3*swell);
     const wake=cos(phase*1.19-t*1.91+.61*small);
     const dx=(4.7*wake+3.1*small+2.2*swell)*size;
     const dy=(2.45*swell+1.36*small+1.02*wake)*size;
     p.drawImage(img,left+dx,y+dy,right-left,2,left,y,right-left,2);
    }
   }
   p.globalCompositeOperation='screen';
   const tint=day?'#fff5d1':onTrain?'#ffcef2':'#ffbd79';
   for(const s of sparks){
    const a=sin(t*s.speed+s.offset+.65*sin(s.y*.14+t));
    if(a<.37)continue;
    const k=(a-.37)/.63;
    const x=s.x+8*sin(t*1.8+s.y)+4*cos(s.offset+2.5*t);
    const y=s.y+1.71*cos(t*1.63+s.x*.03);
    const w=s.width*k;
    p.fillStyle=s.lit?tint:day?'#d7f8ff':'#ffddad';
    p.globalAlpha=k*k*(s.lit?(onTrain?.68:.89):day?.61:.48);
    p.fillRect(x-w*.5,y,w,s.height);
    if(s.lit&&k>.7){
     p.globalAlpha=.18*k;p.fillRect(x-w,y-1,2*w,s.height+2);
     p.globalAlpha=.45*k;p.fillRect(x+w*.51,y+3,w*.4,1.15);
    }
   }
   p.restore();
  };
 }
 // Foreground and high clouds have different velocities. Two overlapping
 // passes allow each cloud bank to wrap only when completely transparent.
 function cloudBank(x,y,w,h,drift,speed,path){
  const m=paint(w,h),p=paint(w,h);
  m.filter='blur(7px)';m.translate(-x,-y);m.fill(new Path2D(path));
  return (target,img,t)=>{
   const f=(t*speed/drift+.23)%1,other=(f+.5)%1;
   const rise=2.7*sin(t*.48+x);
   p.globalCompositeOperation='source-over';p.globalAlpha=1;
   p.drawImage(img,x+drift*(f-.5),y+rise,w,h,0,0,w,h);
   p.globalAlpha=.5+.5*cos(tau*f);
   p.drawImage(img,x+drift*(other-.5),y+rise,w,h,0,0,w,h);
   p.globalAlpha=1;p.globalCompositeOperation='destination-in';p.drawImage(m.canvas,0,0);
   target.drawImage(p.canvas,x,y);
  };
 }
 function cabinSky(day){
  // The cloud silhouettes clear Fuji's ridgeline, branches and the
  // carriage edge at both extremes of the sampling range.
  if(day)return [
   cloudBank(640,140,454,174,66,8.6,'M669 180L807 165L913 229L1056 211L1074 288L932 284L814 296L700 279L664 243Z'),
   cloudBank(1000,55,405,240,53,6.7,'M1025 220L1136 158L1232 75L1290 90L1357 151L1377 187L1306 204L1234 241L1115 271L1042 272Z')
  ];
  return [
   cloudBank(670,90,590,212,88,7.3,'M703 176L993 115L1217 126L1233 189L1127 228L988 228L837 276L708 258Z'),
   cloudBank(895,106,726,264,68,9.4,'M916 242L1204 218L1424 170L1579 130L1586 338L1478 346L1290 332L1113 303L943 285Z')
  ];
 }
 let lastPlate,platform,air,water,clouds,surf;
 function paintCarriage(img,t){
  const day=img.currentSrc.includes('mid-day');
  if(!air){
   air=layer(640,40,1006,352);
   water=layer(680,399,962,195);
  }
  if(lastPlate!==img.currentSrc){
   lastPlate=img.currentSrc;
   clouds=cabinSky(day);surf=reflections(true,day);
  }
  air.clearRect(640,40,1006,352);
  for(const flow of clouds)flow(air,img,t);
  water.clearRect(680,399,962,195);
  surf(water,img,t,true);
 }
 let frame=0,previous=0,elapsed=0;
 function tick(ms){
  frame=0;
  if(!enabled())return;
  if(ms-previous>=31){
   if(previous)elapsed+=min(.12,(ms-previous)*.001);
   previous=ms;
   if(outside.complete&&outside.naturalWidth)paintCarriage(outside,elapsed);
  }
  frame=requestAnimationFrame(tick);
 }
 function enabled(){
  return !document.hidden&&root.dataset.stop==='crew'&&!root.classList.contains('paused')&&
    (!compact.matches||root.hasAttribute('data-cabin'));
 }
 function refresh(){
  if(!enabled()){
   cancelAnimationFrame(frame);previous=0;frame=0;return;
  }
  if(!frame)frame=requestAnimationFrame(tick);
 }
 outside.addEventListener('load',()=>{
  if(air&&lastPlate!==outside.currentSrc){
   air.clearRect(640,40,1006,352);water.clearRect(680,399,962,195);
  }
  refresh();
 });
 new MutationObserver(refresh).observe(root,{attributeFilter:['data-stop','data-cabin','class']});
 document.addEventListener('visibilitychange',refresh);
 refresh();
 return {station(p,img,t,day,gpu){
  if(!platform||platform.day!==day)platform={day,draw:reflections(false,day)};
  platform.draw(p,img,t,!gpu);
 }};
})();
