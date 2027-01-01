// Station lake in 1672 × 941 coordinates. The platform WebGL program
// handles displacement when available, with the same glints in both paths.
const LakeAir=(()=>{
 const {sin,cos,PI}=Math,tau=PI*2;
 let platform;
 const stationWater=[
  'M23 594L1126 595V674L963 701L759 727L561 765L315 801L23 839Z',
  'M20 605H1126V677L922 710L686 748L394 802L98 840L20 847Z'
 ].map(d=>new Path2D(d));
 // Use more samples near the viewer. The phase compresses towards the
 // horizon, and the reflected light path widens in the foreground.
 function reflections(day){
  const shore=(day?605:595);
  const bottom=847;
  const path=stationWater[+day];
  const left=20,right=1127;
  const beam=day?506:956;
  const bars=[];
  for(let y=shore;y<bottom;y+=2){
   const depth=(y-shore)/(bottom-shore);
   const size=Math.sqrt(depth);
   bars.push({y,size,phase:24*Math.log1p(depth*6.1),drift:sin(y*2.37)});
  }
  let seed=2811;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const sparks=Array.from({length:250},(_,i)=>{
   const v=rand(),y=shore+(bottom-shore)*v;
   const lane=beam+(rand()+rand()-1)*(76+v*165);
   const x=i%3?lane:left+(right-left)*rand();
   return {x,y,offset:rand()*tau,speed:1.5+rand()*2.25,
    width:(3+rand()*16)*(.42+v),height:.75+v*1.6,lit:i%3!==0};
  });
  return (p,img,t,move)=>{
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
   const tint=day?'#fff5d1':'#ffbd79';
   for(const s of sparks){
    const a=sin(t*s.speed+s.offset+.65*sin(s.y*.14+t));
    if(a<.37)continue;
    const k=(a-.37)/.63;
    const x=s.x+8*sin(t*1.8+s.y)+4*cos(s.offset+2.5*t);
    const y=s.y+1.71*cos(t*1.63+s.x*.03);
    const w=s.width*k;
    p.fillStyle=s.lit?tint:day?'#d7f8ff':'#ffddad';
    p.globalAlpha=k*k*(s.lit?.89:day?.61:.48);
    p.fillRect(x-w*.5,y,w,s.height);
    if(s.lit&&k>.7){
     p.globalAlpha=.18*k;p.fillRect(x-w,y-1,2*w,s.height+2);
     p.globalAlpha=.45*k;p.fillRect(x+w*.51,y+3,w*.4,1.15);
    }
   }
   p.restore();
  };
 }
 return {station(p,img,t,day,gpu){
  if(!platform||platform.day!==day)platform={day,draw:reflections(day)};
  platform.draw(p,img,t,!gpu);
 }};
})();
