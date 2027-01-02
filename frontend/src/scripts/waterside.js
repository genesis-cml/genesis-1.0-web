// Two landscapes, one clock. Paint only the parts of each illustration
// that move. Coordinates are in artwork space, independent of the CSS crop.
(()=>{
 const root=document.documentElement, {sin,cos,min,max,PI}=Math;
 const compact=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=n=>min(1,max(0,n));
 const tau=2*PI;
 const garden=document.getElementById('midnight');
 const start=document.querySelector('#first-light .panorama');
 const rail=start.querySelector('img'),lake=garden.querySelector('img');
 const car=new Image();
 const prompt=()=>root.classList.contains('journey-prompt');
 const still=()=>reduced.matches||root.classList.contains('paused');
 function load(){
  if(!prompt())return;
  const ext=root.dataset.theme==='light'?'-day.webp':'.webp';
  rail.src='/crossing'+ext;car.src='/express-car'+ext;
 }
 function surface(parent,x,y,w,h,detail=1){
  const el=document.createElement('canvas');
  // The foreground train retains its fine lines even on high-density phones.
  const scale=detail*(h<=200?1:window.SceneMotion?.light ? .41 : compact.matches ? .55 : 1);
  el.width=Math.round(w*scale);el.height=Math.round(h*scale);
  const c=el.getContext('2d');
  if(!c)return null;
  c.scale(el.width/w,el.height/h);c.translate(-x,-y);
  if(parent){
   Object.assign(el.style,{left:x/18.16+'%',top:y/8.66+'%',width:w/18.16+'%',height:h/8.66+'%'});
   parent.append(el);
  }
  return c;
 }
 // Two travelling samples never wrap in view. The feathered cloud mattes
 // stop short of the eaves, stars, cherry branches, moon and mountain edges.
 function mist(x,y,w,h,path,speed,distance){
  const layer=surface(null,0,0,w,h),mask=surface(null,0,0,w,h);
  if(!layer||!mask)return ()=>{};
  mask.translate(-x,-y);
  mask.filter='blur(9px)';mask.fill(new Path2D(path));
  return (ctx,img,t)=>{
   const phase=(t*speed/distance+.24)%1;
   layer.globalCompositeOperation='source-over';
   const paint=f=>layer.drawImage(img,x+distance*(f-.5),y+2.7*sin(t*.36+x),w,h,0,0,w,h);
   layer.globalAlpha=1;paint(phase);
   layer.globalAlpha=.5+.5*cos(tau*phase);paint((phase+.5)%1);
   layer.globalAlpha=1;
   layer.globalCompositeOperation='destination-in';
   layer.drawImage(mask.canvas,0,0,w,h);
   ctx.drawImage(layer.canvas,x,y,w,h);
  };
 }
 function sky(crossing){
  if(crossing)return [
   mist(495,14,600,203,'M542 130L879 50L1031 42L1060 64L903 108L766 183L577 191Z',4.9,74),
   mist(454,172,765,219,'M492 256L720 212L1003 197L1107 235L1171 306L1134 359L902 344L664 352L492 319Z',7.7,84)
  ];
  return [
   mist(415,52,516,303,'M465 216L587 117L778 72L866 103L885 315L613 328L485 296Z',5.8,84),
   mist(869,43,677,329,'M911 272L1132 165L1363 83L1501 118L1493 272L1347 300L1230 344L953 335Z',8.1,85)
  ];
 }
 function glow(c,x,y,r,amount){
  c.save();c.globalAlpha=amount;c.globalCompositeOperation='screen';
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fff9cd');g.addColorStop(.3,'#ffbb63ac');g.addColorStop(1,'#ff934000');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
 }
 const lamps=[[1487,621,20],[1570,602,15],[1642,697,37]];
 function water(crossing){
  const shore=crossing?577:499;
  // The foreground shore, piers and lanterns do not refract with the water.
  const outline=crossing?'M28 568H789V578H1806V670L1754 692L1709 708L1685 676L1678 709L1652 746L1601 765L1562 797L1481 778L1394 815L1266 826L1110 866H28Z':
    'M231 551L490 542V500H1357L1577 505L1809 522V866H598L435 825L353 785L307 746L258 710Z';
  const path=new Path2D(outline);
  if(!crossing)for(const [x,y,s] of lamps)path.rect(x-s-8,y-1.48*s-6,2*s+16,1.48*s+10);
  const lines=[];
  // Perspective compresses wave spacing and amplitude at the far shore.
  const step=window.SceneMotion?.light?4:2;
  for(let y=shore;y<866;y+=step){
   const d=(y-shore)/(866-shore);
   lines.push([y,Math.sqrt(d),Math.log1p(6*d)*28]);
  }
  // Glints sit only on the painted reflections, with different phases
  // across the width of each reflected band.
  let seed=40917;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const lights=crossing?[740,1030,1177,1270,1290,1300,1510,1620]:[312,390,453,1386,1424,1487,1640,1722];
  const flecks=Array.from({length:step===4?105:210},(_,i)=>{
   const d=random(),x=lights[i%lights.length]+(random()+random()-1)*(55+53*d);
   return [x,shore+d*(866-shore),(.5+d)*(2+random()*11),random()*tau,1.1+random()*2.9];
  });
  return (c,img,t,day,head)=>{

   c.save();c.clip(path,'evenodd');
   for(const [y,k,p] of lines){
    const swell=sin(.62*p-t*1.45+sin(.043*y+t)*.44);
    const crest=cos(1.36*p+2.44*t+.37*swell);
    const chop=sin(3.3*p-t*2.95+.65*crest);
    const dx=k*(4.4*crest+2.6*chop+2.2*swell);
    const dy=k*(2.25*swell+1.22*chop+.73*crest);
    // A second wave train meets the first at a slant. One continuous
    // affine span per row keeps long reflections free of vertical seams.
    const shear=.0048*k*sin(p*.82+1.44*t+crest);
    const srcW=1790*(1+shear);
    c.drawImage(img,12+dx-shear*895,min(866-step,y+dy),srcW,step,12,y,1790,step);
   }
   c.globalCompositeOperation='screen';
   c.fillStyle=day?'#fff8ce':'#ffd18f';
   for(const [x,y,w,f,s] of flecks){
    const a=max(0,(sin(f+s*t+.55*sin(t+y*.094))-.48)/.52);
    if(!a)continue;
    c.globalAlpha=a*a*(day?.82:.61);
    c.fillRect(x+7*cos(t*1.69+f),y+1.9*sin(f+t),w*a,1.2);
   }
   if(crossing&&head){
    // Window light travels under the carriages, broken by the same swell.
    for(let i=0;i<41;i++){
     const x=head-i*9+sin(i*1.8+t*2)*8;
     const a=.5+.5*sin(i*1.7+t*2.2);
     c.globalAlpha=(day?.1:.21)*a*clamp((x-810)/180);
     c.fillRect(x,593+i%9*4+sin(i+t)*2,15+a*11,1.5);
     c.fillRect(x-7,655+sin(i*1.8)*33,9+a*7,1.2);
    }
   }
   c.restore();
   if(!crossing)for(const [x,y,s] of lamps){
    // A lantern bobs about its base. Keep its paper panels rigid.
    const f=t*1.53+x,dx=sin(.71*f)*s*.088,dy=sin(f)*s*.044;
    c.save();c.translate(x+dx,y+dy);c.rotate(.018*sin(1.21*f));
    c.drawImage(img,x-s,y-1.45*s,2*s,1.56*s,-s,-1.45*s,2*s,1.56*s);
    c.restore();
    glow(c,x+dx,y-.61*s+dy,2.2*s,(day?.09:.33)+.07*sin(f));
    const wave=(t*.46+x*.254)%1;
    c.beginPath();c.ellipse(x,y+3,s*(1+wave*1.22),s*(.13+wave*.19),0,.14,3.05);
    c.strokeStyle='rgba(255,220,160,'+(.47*sin(PI*wave))+')';c.lineWidth=1.2;c.stroke();
   }
  };
 }
 // The original two-car illustration is projected along the sloping track.
 // Reconstruct the short portion of the carriage hidden by the fixed pole.
 function rollingStock(){
  const c=surface(null,0,0,460,120);
  if(!c)return null;
  const shape=new Path2D('M5 77Q5 67 15 66L34 65L37 60L166 51L176 54L194 53L201 51L219 51L224 47L334 40L340 42L382 39L413 38L439 40Q452 42 452 51L453 95L448 99L443 104L410 104L406 99L353 101L349 107L324 107L318 102L250 105L246 111L227 111L221 106L192 108L187 113L162 113L156 109L65 113L61 117L31 118L26 114L6 114Z');
  c.save();c.clip(shape);c.drawImage(car,0,0);
  c.drawImage(car,218,51,10,62,205,51,10,62);
  c.restore();
  c.lineWidth=2.1;c.strokeStyle='#251d29';c.lineJoin='round';
  c.stroke(new Path2D('M362 40L347 27L368 12L380 12L399 25L386 39M357 10L392 9M353 39L388 37'));
  return c.canvas;
 }
 function bridge(c,img,t,stock,day){
  c.clearRect(780,339,1036,194);
  if(!stock)return 0;
  // Cars approach the viewer, so both their size and projected speed grow.
  const f=(.465+t/26)%1;
  const nose=800+1010*f+680*f*f,k=.67+(nose-800)*.00038;
  const line=485-(nose-1664)*.033;
  const tail=nose-451*k;
  if(tail>1816)return 0;
  c.save();
  c.beginPath();c.rect(823,348,993,174);c.clip();
  c.translate(nose,line+.31*sin(t*6.5));
  c.scale(k,k);c.drawImage(stock,-452,-104);
  glow(c,-6,-21,day?15:29,day?.25:.76);
  c.restore();
  // The train emerges from behind the orchard. Redraw foreground posts
  // over the moving cars so their bases never skate along the track.
  c.drawImage(img,800,399,87,123,800,399,87,123);
  for(const [x,y,w] of [[886,456,6],[1011,425,7],[1184,407,8],[1414,384,9],[1764,380,10]]){
   if(nose>=x-2&&tail<=x+w+6)c.drawImage(img,x,y,w,520-y,x,y,w,520-y);
  }
  return nose;
 }
 // Each spray turns around its own stem, with a second, lighter joint at
 // the outer blossom. Coordinates are local to the left edge of its tree.
 // [pivotX, pivotY, flex in radians, canopy outline, optional flower x/y/r]
 const branches={
  crossing:[
   [304,4,.026,[56,0,325,0,312,19,261,15,219,61,161,51,62,35],[91,18,15]],
   [356,33,.034,[53,77,159,55,206,72,306,9,358,25,295,89,224,122,155,166,133,140,174,122,61,116],[119,93,23]],
   [451,13,.029,[307,76,377,37,412,3,480,8,446,68,370,103,316,97],[349,76,16]],
   [599,90,.034,[331,141,399,117,412,87,516,68,571,36,604,100,515,159,494,150,443,184,422,160,350,182],[373,153,16]],
   [623,194,.037,[404,214,478,177,567,150,620,169,629,207,544,232,453,250,408,237],[486,207,18]],
   [580,211,.046,[449,272,503,236,555,213,580,231,525,283,458,298],[517,263,17]],
   [614,229,.065,[537,274,590,244,602,230,610,246,566,304,538,294]],
   [793,266,.045,[678,249,748,237,789,265,759,303,693,341,678,316,715,297,678,279],[710,267,16]],
   [808,307,.025,[731,332,764,305,817,275,817,334,743,370,727,364]]
  ],
  inn:[
   [310,15,.034,[286,0,570,0,565,76,520,64,514,103,458,94,438,68,388,89,320,44],[491,76,20]],
   [198,74,.037,[175,65,246,40,294,61,361,86,438,147,450,197,345,211,303,159,261,159,220,119],[369,181,22]],
   [61,150,.019,[51,140,92,122,143,150,155,176,111,182,67,169],[113,161,17]],
   [18,293,.017,[0,246,93,249,144,308,113,314,77,301,0,329],[91,274,14]],
   [20,316,.021,[6,292,86,308,154,355,136,383,79,364,48,345,8,352],[108,356,16]],
   [2,393,.018,[0,356,42,370,110,411,92,452,16,430,0,412]]
  ],
  pagoda:[
   [499,15,.033,[197,25,302,22,319,4,494,0,511,37,459,57,406,107,384,81,356,65,284,104,217,74],[306,69,22]],
   [592,37,.043,[433,130,491,79,585,26,609,63,560,118,464,150],[486,119,20]],
   [615,112,.056,[525,146,598,107,616,91,616,155,547,178,521,170],[566,146,17]],
   // The smaller crowns hinge above the trunks. The bridge and its lights stay still.
   [191,455,.026,[95,447,130,391,177,357,238,382,253,427,211,451,196,440,161,452,123,467]],
   [310,436,.026,[224,420,278,352,317,334,365,365,378,419,344,411,299,428,258,447]],
   [543,404,.038,[371,378,439,333,487,308,552,324,563,365,489,411,428,425,400,385],[472,377,15]],
   [569,387,.027,[481,316,521,262,561,242,616,263,616,372,567,380,532,336]]
  ]
 };
 function cutSpray(img,origin,[px,py,flex,outline,flower],index){
  const xs=[],ys=[];
  for(let i=0;i<outline.length;i+=2){xs.push(outline[i]);ys.push(outline[i+1])}
  const x=max(-origin,min(...xs)-9),y=max(0,min(...ys)-9);
  const w=min(1816-origin,max(...xs)+9)-x,h=max(...ys)+9-y;
  const tile=surface(null,x,y,w,h);
  if(!tile)return null;
  // Feather once using strokes. This also works without Canvas filters in Safari.
  const mask=new Path2D('M'+outline.join(' ')+'Z');
  tile.fill(mask);tile.lineJoin='round';tile.strokeStyle='rgba(0,0,0,.24)';
  for(let width=16;width>0;width-=2){tile.lineWidth=width;tile.stroke(mask)}
  tile.globalCompositeOperation='source-in';
  tile.drawImage(img,-origin,0,1816,866);
  let bloom=null;
  if(flower){
   const [bx,by,r]=flower;
   bloom=surface(null,0,0,r*2,r*2);
   if(bloom){
    const edge=bloom.createRadialGradient(r,r,r*.56,r,r,r);
    edge.addColorStop(0,'black');edge.addColorStop(1,'transparent');
    bloom.fillStyle=edge;bloom.fillRect(0,0,2*r,2*r);
    bloom.globalCompositeOperation='source-in';
    bloom.drawImage(img,r-bx-origin,r-by,1816,866);
   }
  }
  return {px:px+origin,py,flex,tile:tile.canvas,x:x-px,y:y-py,w,h,
   bloom:bloom?.canvas,bx:flower?flower[0]-px:0,by:flower?flower[1]-py:0,
   angle:0,rate:0,phase:index*2.4,petal:null};
 }
 function canopy(crossing){
  let key,parts=[],previous;
  const trees=crossing?[[1000,branches.crossing]]:[[0,branches.inn],[1200,branches.pagoda]];
  const portrait=matchMedia('(max-aspect-ratio:4/5)');
  return (c,img,t)=>{
   // The phone crop excludes the inn. Avoid allocating its sprites until
   // the viewport widens, and discard the old palette when the theme changes.
   const rightOnly=!crossing&&portrait.matches;
   const nextKey=img.currentSrc+(rightOnly?'#right':'#full');
   if(key!==nextKey){
    key=nextKey;
    parts=trees.flatMap(([origin,list])=>rightOnly&&!origin?[]:
     list.map((shape,i)=>cutSpray(img,origin,shape,i))).filter(Boolean);
    previous=t;
   }
   const dt=min(.085,max(0,t-previous));previous=t;
   const air=typeof Sakura==='undefined'?null:Sakura;
   const gust=max(-1,min(1,(air?.x||0)*.024));
   for(const p of parts){
    const {px,py,phase,flex}=p;
    // The same gust travels across the canopy. Short, stiff stems settle
    // first. Limit the time step so a resumed tab cannot whip the branches.
    const s=t-px*.00087+py*.0017;
    const load=.75*sin(1.63*s)+.32*sin(2.45*s+phase*.4)+.17*sin(3.9*s+phase)-.44*gust;
    const target=flex*max(-1.1,min(1.1,load));
    const spring=5.7+flex*30;
    for(let rest=dt;rest>0;){
     const h=min(rest,.02);
     p.rate+=((target-p.angle)*spring*spring-p.rate*spring*1.36)*h;
     p.angle+=p.rate*h;rest-=h;
    }
    c.save();c.translate(px,py);c.rotate(p.angle);
    c.drawImage(p.tile,p.x,p.y,p.w,p.h);
    if(p.bloom){
     const r=p.bloom.width/2;
     c.translate(p.bx,p.by);
     c.rotate(.112*sin(3.72*s+phase)+p.rate*.95);
     c.drawImage(p.bloom,-r,-r);
    }
    c.restore();
    if(!p.bloom||!air?.tiles)continue;
    // A few petals let go at the moving flower head. After release they
    // carry the twig's velocity, then follow the breeze independently.
    const age=(t+phase*1.81+px*.007)%(6.7+phase*.15);
    if(age>2.9){p.petal=null;continue}
    if(!p.petal){
     const a=p.angle,dx=p.bx*cos(a)-p.by*sin(a),dy=p.bx*sin(a)+p.by*cos(a);
     p.petal={x:px+dx,y:py+dy,vx:-dy*p.rate,vy:dx*p.rate};
    }
    const leaf=p.petal;
    const fall=age*age/(age+.46);
    const x=leaf.x+leaf.vx*age/(1+age)-age*29+age*9*sin(3*age+phase)+air.x*age*.26;
    const y=leaf.y+leaf.vy*age/(1+age)+fall*(48+phase)+age*4*cos(4*age+phase)+air.y*age*.16;
    const size=p.bloom.width*.31;
    c.save();c.globalAlpha=.89*clamp(age*7)*clamp((2.9-age)*1.8)*clamp((490-y)/38);
    c.translate(x,y);c.rotate(phase+age*2.2);c.scale(1,.19+.81*Math.abs(cos(4.5*age+phase)));
    c.drawImage(air.tiles[px%air.tiles.length][0],-.5*size,-.35*size,size,.7*size);c.restore();
   }
  };
 }
 function scene(parent,crossing){
  const skyLayer=surface(parent,0,0,1816,493);
  const surf=surface(parent,0,485,1816,381);
  const track=crossing&&surface(parent,780,339,1036,194);
  if(!skyLayer||!surf||crossing&&!track)return null;
  const wind=sky(crossing),waves=water(crossing),flowers=canopy(crossing);
  const lights=crossing?[[1648,298,88]]:[[249,384,52],[376,403,39],[433,413,32],[473,420,26],[1423,470,28],[1589,265,38]];
  let stock,stockKey;
  return (img,t,frozen)=>{
   const day=img.currentSrc.includes('-day');
   skyLayer.clearRect(0,0,1816,493);
   surf.clearRect(0,485,1816,381);
   let head;
   if(crossing){
    if(car.complete&&car.naturalWidth&&stockKey!==car.currentSrc){
     stock=rollingStock();stockKey=car.currentSrc;
    }
    head=bridge(track,img,t,stock,day);
   }
   if(frozen)return;
   for(const flow of wind)flow(skyLayer,img,t);
   for(const [x,y,r] of lights){
    glow(skyLayer,x,y,r,(day?.07:.21)+.045*sin(t*2.1+x)+.024*sin(t*3.46+y));
   }
   if(!day)for(let i=0;i<28;i++){
    const x=(i*391%983)+351,y=22+(i*61%139);
    const a=sin(t*1.8+i*3.82);
    if(a>.4)glow(skyLayer,x,y,2.4,a*.6);
   }
   flowers(skyLayer,img,t);
   waves(surf,img,t,day,head);
  };
 }
 const due=window.SceneMotion?.clock()||((ms,last)=>!last||ms-last>=31);
 let current=null,render=null,frame=0,last=0,elapsed=0,light=false;
 const ready=img=>img.complete&&img.naturalWidth;
 function draw(ms){
  frame=0;
  if(!current||document.hidden)return;
  const frozen=still(),crossing=current===start,img=crossing?rail:lake;
  if((frozen||due(ms,last))&&ready(img)){
   if(last&&!frozen)elapsed+=min(.085,(ms-last)*.001);
   last=ms;
   // A long first visit can trigger the cheaper water pass while it is visible.
   const nextLight=!!window.SceneMotion?.light;
   if(render&&light!==nextLight){
    current.querySelectorAll('canvas').forEach(el=>el.remove());
    render=null;
   }
   light=nextLight;
   render??=scene(current,crossing);
   render?.(img,elapsed,frozen);
  }
  if(!frozen&&ready(img))frame=requestAnimationFrame(draw);
 }
 function sync(){
  const next=prompt()?start:root.hasAttribute('data-garden')?garden:null;
  if(next!==current){
   if(current)current.querySelectorAll('canvas').forEach(el=>el.remove());
   render=null;current=next;last=0;
  }
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  if(!current||document.hidden){last=0;return}
  if(still()){draw(0);return}
  frame=requestAnimationFrame(draw);
 }
 for(const img of [lake,rail,car])img.addEventListener('load',sync);
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('stationpalette',sync);
 new MutationObserver(sync).observe(root,{attributeFilter:['data-garden','class']});
 new MutationObserver(load).observe(root,{attributeFilter:['data-theme']});
 reduced.addEventListener('change',sync);
 load();sync();
})();
