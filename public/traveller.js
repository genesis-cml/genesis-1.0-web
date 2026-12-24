// The platform's native coordinate system is shared with coast.js. No second clock.
const drawTraveller=(()=>{
 const sin=Math.sin, clamp=x=>Math.max(0,Math.min(1,x));
 const hood=new Path2D('M1359 410 Q1348 398 1354 369 Q1358 339 1371 326 Q1384 313 1402 325 Q1423 333 1428 344 Q1430 353 1432 373 Q1440 393 1425 402 Q1391 389 1359 410Z');
 const collar=new Path2D('M1354 415Q1360 390 1392 393Q1421 391 1445 416L1418 437L1381 412Z');
 const mask=new Path2D('M1360 410Q1404 424 1426 457L1454 459Q1471 461 1476 504L1484 553H1636V350H1396Z');
 const petals=new Path2D('M0 0Q-2 -5 6 -7Q8 -2 3 2L2 0Q0 0 0 0');
 const sky=new Image();sky.src='/sky-patch.webp';
 let warmth=0,near=false,lift=-5,last=0;
 function fringe(c,t,wind){
  // Each lock has a fixed root. Shorter tufts react first, then the loose tips.
  const locks=[
   [1370,328,1344,321,-1,5],[1368,330,1336,335,4,7],[1366,332,1330,339,5,6],
   [1365,336,1338,354,-5,7],[1363,339,1337,366,-7,5],[1361,342,1344,370,-4,5],
   [1360,345,1352,375,-5,3],[1361,332,1329,346,3,2]
  ];
  c.beginPath();c.moveTo(1377,324);c.quadraticCurveTo(1342,334,1346,356);
  c.lineTo(1358,376);c.lineTo(1377,340);c.closePath();c.fillStyle='#191322';c.fill();
  for(let i=0;i<locks.length;i++){
   const [x,y,tip,h,curve,width]=locks[i],s=sin(4.6*t-i*.62)+.37*sin(7.1*t+i*.76);
   const ex=tip+sin(3.9*t-i*.49)*3-4*wind,ey=h+5.8*s-8*wind;
   c.beginPath();c.moveTo(x+4,y-2);
   c.bezierCurveTo(x-8,y-2,ex+8,ey+curve*2,ex,ey);
   c.bezierCurveTo(ex+6,ey+curve*2+width*.76,x-11,y+width*1.8,x+7,y+width);
   c.fillStyle=['#342033','#281827','#1d1226','#271a29'][i%4];c.fill();
   c.beginPath();c.moveTo(ex,ey);c.quadraticCurveTo(ex+8,ey+curve*1.65,x-2,y-1);
   c.lineWidth=i<2?1.15:.67;c.strokeStyle=i<3?'#f0ae8d':'#885753';c.stroke();
  }
  c.beginPath();c.moveTo(1378,326);c.bezierCurveTo(1366,308+4*sin(4*t),1353,337,1345,323+6*sin(3.6*t)-wind*7);
  c.strokeStyle='#3a2233';c.lineWidth=1.45;c.stroke();
 }

 function folds(c,t,w){
  c.save();c.clip(mask);
  const gust=(.76+.24*sin(1.08*t)+w*.55),wave=u=>u*gust*(18*sin(t*2.75-5.5*u)+6*sin(4.8*t-8*u))-w*u*12;
  const b=wave(.33),m=wave(.62),e=wave(1),l=wave(.87);
  const cloth=c.createLinearGradient(1394,422,1585,431);
  ['#15132d','#292040','#16112f','#211937','#1a142d','#32224b'].forEach((v,i)=>cloth.addColorStop(i/5,v));
  function fill(color){c.fillStyle=color;c.fill()}
  function ink(color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  c.beginPath();c.moveTo(1360,412);
  c.bezierCurveTo(1392,374,1441,405+b,1494,432+m);
  c.bezierCurveTo(1533,412+m,1569,399+e,1575,442+e);
  c.lineTo(1577,455+e);c.quadraticCurveTo(1600,458+e,1591,474+e);
  c.bezierCurveTo(1526,453+l,1546,558+m,1461,493+b);
  c.quadraticCurveTo(1390,435,1360,412);fill(cloth);ink('#19142e',1.6);c.clip();
  c.beginPath();c.moveTo(1361,409);c.bezierCurveTo(1401,377,1446,439+b,1493,432+m);
  c.bezierCurveTo(1546,393+m,1575,417+e,1580,440+e);c.lineTo(1578,361);c.lineTo(1374,366);
  fill('#493059');ink('#df8e8c',2.4);
  c.beginPath();c.moveTo(1362,411);c.bezierCurveTo(1408,375,1445,468+b,1503,442+m);
  c.bezierCurveTo(1541,420+m,1576,426+e,1582,448+e);c.bezierCurveTo(1535,434+l,1521,481+m,1479,467+m);
  c.bezierCurveTo(1425,456+b,1410,394,1362,411);fill('#13112c');
  c.beginPath();c.moveTo(1362,409);c.bezierCurveTo(1400,380,1436,454+b,1498,435+m);
  c.bezierCurveTo(1535,409+l,1560,413+e,1574,437+e);c.bezierCurveTo(1527,407+l,1516,474+m,1459,445+b);
  c.quadraticCurveTo(1385,400,1362,409);fill('#2e2147');ink('#75518b66',1.3);
  c.beginPath();c.moveTo(1446,452+b);c.bezierCurveTo(1526,509+m,1532,431+l,1598,462+e);
  c.bezierCurveTo(1542,446+e,1528,525+m,1446,452+b);fill('#32244d');
  c.beginPath();c.moveTo(1460,480+b);c.quadraticCurveTo(1509,515+m,1546,473+l);ink('#100d2380',5);
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(1578,459+e+4*i);c.lineTo(1592,464+e+3*i);ink('#aa77d870',1.5)}
  c.restore();
 }
 function traveller(c,t,plate,proximity,day){
  if(!day&&!sky.naturalWidth)return;
  const dt=Math.min(.08,t-last);last=t;
  warmth+=(proximity-warmth)*(1-Math.exp(-dt*5));
  if(!near&&proximity>.45){near=true;if(t-lift>3)lift=t}
  if(proximity<.18)near=false;
  const age=t-lift;
  if(!day)c.drawImage(sky,1311,302);
  c.fillStyle='#1b142d';c.fill(collar);
  c.save();c.translate(1393,410);c.rotate(-.012*sin(t*1.65)-.088*warmth+.037*sin(Math.min(1,age)*Math.PI));
  c.translate(-1393,-410-2*warmth+1.4*sin(t*1.82));
  fringe(c,t,warmth);
  c.save();c.clip(hood);c.drawImage(plate,1345,307,103,106,1345,307,103,106);c.restore();
  c.beginPath();c.moveTo(1359,408);c.bezierCurveTo(1346,379,1361,315,1385,321);
  c.strokeStyle='#ed9c88';c.lineWidth=1.65;c.stroke();c.restore();
  folds(c,t,warmth);
  if(age<2.6){
   for(let j=0;j<3;j++){
    const p=clamp((age-.16*j)/2.2);if(!p||p===1)continue;
    c.save();c.translate(1286+p*322+j*25,508-115*p+17*sin(p*7+j)+j*13);
    c.rotate(p*9+j);c.scale(.32+Math.abs(sin(p*10+j)),1);
    c.globalAlpha=.85*sin(Math.PI*p);c.fillStyle=j===1?'#ffe0ca':'#ffc4dd';c.fill(petals);c.restore();
   }
   const v=sin(Math.PI*clamp(age/1.3));
   c.save();c.translate(1445,505);c.scale(v,v);c.globalAlpha=.82*v;c.fillStyle='#ffdbad';
   c.beginPath();c.moveTo(0,-11);c.quadraticCurveTo(1,-1,8,0);c.quadraticCurveTo(1,1,0,11);c.quadraticCurveTo(-1,1,-8,0);c.quadraticCurveTo(-1,-1,0,-11);c.fill();c.restore();
  }
 }
 return traveller;
})();

