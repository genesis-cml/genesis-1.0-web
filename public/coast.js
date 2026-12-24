// Hand-drawn, independent motion layers in the coordinate space of the six backgrounds.
(()=>{
 const views=Array.from(document.querySelectorAll('.view'));
 const prizeScene=document.querySelector('#prize-vista');
 const cabin=new Set(['rider','table','midnight']);
 let canvasView,paintLayer;
 const tau=Math.PI*2,sin=Math.sin,cos=Math.cos;
 let seed=785,random=()=>((seed=(seed*16807)%2147483647)/2147483647);
 const points=Array.from({length:160},()=>[random(),random(),random(),random()]);
 function draw(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill()}
 function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function line(c,x,y,x2,y2,w,color){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 // At the last stop a pair of railcars shuttles between the two ends
 // of the viaduct. Both axles follow the grade and the perspective scale.
 let run=4,background;
 // The distant two-car train has separate window spacing in each palette.
 const bayGlass=[
  [[1312,1316],[1320,1328],[1331,1337],[1339,1345],[1346,1352],[1356,1363],[1365,1375],[1377,1387],[1391,1398],[1404,1408],[1419,1422],[1429,1435],[1438,1446],[1448,1455],[1460,1467],[1471,1478],[1482,1490],[1495,1504],[1512,1516],[1519,1522]],
  [[1316,1319],[1322,1326],[1329,1331],[1334,1342],[1345,1350],[1356,1359],[1364,1372],[1375,1383],[1389,1396],[1401,1404],[1415,1418],[1421,1430],[1435,1443],[1446,1452],[1458,1465],[1470,1477],[1480,1486],[1492,1500],[1504,1506],[1511,1516]]
 ].map((windows,day)=>{
  const path=new Path2D();
  for(const [l,r] of windows){
   const f=(l-1312)/205;
   path.roundRect(l,(day?495:496)-6*f,r-l,10+3*f,1);
  }
  path.roundRect(1527,day?483:489,10,13,1);path.roundRect(1545,day?483:489,8,13,1);
  return path;
 });
 const shuttle=new Path2D('M1310 519V497Q1310 487 1320 486L1330 482L1345 479L1395 478L1400 480L1414 481L1425 475L1453 475L1458 472L1502 470L1510 468L1539 471Q1556 472 1556 490V519H1548L1546 531H1520L1515 527H1458L1454 531H1429L1425 527L1396 527L1388 530H1364L1359 527H1343L1338 529H1324L1321 522Z');
 function bridge(c,t,img,day,dt){
  if(!img.complete||!img.naturalWidth){weather.hide();return}
  const moving=weather.render(views[5],img,t,day,true);
  run+=dt;
  c.save();c.scale(490/1672,276/941);
  railway.vapour(c,t,day,true);
  if(!moving){
   c.save();c.clip(new Path2D('M929 532H999L1550 570L1330 665H968V610Z'));
   for(let j=0;j<72;j++){
    const y=529+j*2;
    c.drawImage(img,898,y,665,2,898+3*sin(j*.41+1.9*t),y+.63*cos(j*2-t),665,2);
   }
   c.restore();
  }
  railway.caustics(c,t,day,true);
  // Restore a thin strip of far shore, sleepers and fence behind the train.
  if(background?.key!==img.currentSrc){
   background=document.createElement('canvas');background.width=287;background.height=101;
   const g=background.getContext('2d');
   if(!g){background=null;c.restore();return}
   background.key=img.currentSrc;
   g.translate(-1293,-435);
   g.beginPath();g.moveTo(1303,480);g.lineTo(1560,456);g.lineTo(1560,533);g.lineTo(1303,527);g.closePath();g.clip();
   // Distant mountains and water continue on the other side of the cab.
   // Extend the two banks inwards with a long soft dissolve so the
   // terrain and the sky retain their gradients all along the viaduct.
   g.save();g.translate(2606,0);g.scale(-1,1);
   g.drawImage(img,1196,434,107,95,1045,434,258,95);g.restore();
   for(let i=0;i<256;i++){
    const x=1304+i,blend=i/255;
    g.globalAlpha=blend*blend*(3-2*blend);
    g.drawImage(img,1560+(255-i)*.094,434,1,96,x,434,1,96);
   }
   g.globalAlpha=1;
   line(g,1302,521,1560,524,2,day?'#34455a':'#352d43');
   line(g,1302,526,1560,532,3,day?'#444257':'#292543');
   for(let x=1305;x<1563;x+=10)line(g,x,521+(x-1305)*.012,x,526+(x-1305)*.024,1,'#283049');
   for(const x of [1356,1466])line(g,x,456,x,522,1.3,'#384462a8');
  }
  c.drawImage(background,1293,435);
  const pos=.5-.5*cos(run*.218);
  const s=.33+.69*pos,front=1122+452*pos,base=526+6*pos*pos;
  const left=front-246*s;
  c.save();c.translate(front,base);c.scale(s,s);c.translate(-1556,-531);c.clip(shuttle);
  c.drawImage(img,1305,464,255,71,1305,464,255,71);
  c.clip(bayGlass[+day]);
  TrainGlass.reflect(c,1310,480,246,31,.74-.76*pos,t,0,!day);
  c.restore();
  const cab=sin(run*.218)>=0?front-17*s:left+12*s;
  glow(c,cab,base-42*s,day?14*s:36*s,day?'#fffbdba1':'#ffaf568f');
  glow(c,cab,base-42*s,6*s,'#ffffde');
  c.save();c.clip(new Path2D('M1018 544L1553 571L1360 664L1018 662Z'));
  for(let j=0;j<34;j++){
   const y=556+j*2.7+9*pos,dx=sin(1.9*t+j*3.43)*3.9+sin(t*1.7+j*.59)*3;
   c.globalAlpha=(1-j/35)*(day?.22:.46);
   c.drawImage(img,1311,522-j*1.35,242,1.6,left+dx,y,244*s,2.7);
   line(c,cab+dx-7*s,y,cab+dx+6*s,y,1.4,day?'#fffdca':'#ffe0a7');
  }
  c.restore();
  // Far flock changes altitude independently of the train.
  for(let j=0;j<4;j++){
   const x=1595-(run*14+j*28)%839,y=329+14*sin(j*.82+.66*t)+j*3;
   const wing=3*sin(t*6+j*1.35);
   c.beginPath();c.moveTo(x-6,y-wing);c.quadraticCurveTo(x-2,y-1,x,y+1.7);
   c.quadraticCurveTo(x+2,y-2,x+6,y-wing);c.strokeStyle='#22264cb3';c.lineWidth=1.15;c.stroke();
  }
  railway.flowers(c,t,day,true);
  if(!day){c.globalAlpha=.3+.12*sin(t*.72);glow(c,1007,404,123,'#ffd891ac')}
  c.restore();
 }

 // Perspective is calibrated against the two rails in the 1672 × 941 platform painting.
 // A carriage at distance z projects with focal length / z, including its side
 // windows, wheel assemblies and the cab. The waiting passenger occludes the train.
 const plate=document.querySelector('#platform img');
 const nose=new Path2D('M1189 594L1190 501Q1190 478 1206 476Q1246 468 1289 474Q1308 475 1310 487L1307 602L1298 635L1272 635L1272 639L1225 639L1225 635L1201 635L1196 608L1190 601Z');
 const farPost=new Path2D('M1558 586V509L1563 507L1564 588ZM1614 580V492H1619V583Z');
 function poly(c,color,...coords){
  c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fillStyle=color;c.fill();
 }
 // Original traveller silhouette, with separate animated head and fabric.
 const body=new Path2D('M1357 408 Q1340 414 1343 454 L1340 486 L1345 516 L1337 539 L1337 550 L1332 568 L1337 580 L1335 589 L1347 684 L1351 743 L1359 779 L1354 809 L1360 823 L1356 842 L1342 853 L1323 859 Q1317 864 1321 872 Q1354 880 1396 876 L1394 851 L1416 859 L1453 860 L1451 831 L1449 807 L1455 793 L1450 732 L1438 687 L1435 626 L1436 610 L1440 608 L1440 598 L1453 588 Q1475 585 1476 561 L1479 510 L1475 500 L1471 473 L1458 457 L1427 455 L1395 415 Z M1398 696 L1411 744 L1411 780 L1419 803 L1415 817 L1420 829 L1395 843 L1392 828 L1398 815 L1396 797 L1400 760 Z');
 function dayPassenger(c){
  c.save();
  c.beginPath();c.ellipse(1423,866,112,16,-.14,0,tau);c.fillStyle='#2b295866';c.fill();
  c.clip(body,'evenodd');c.drawImage(plate,1314,398,170,490,1314,398,170,490);
  const wash=c.createLinearGradient(1332,580,1475,570);
  wash.addColorStop(0,'#ffb66245');wash.addColorStop(.3,'#5e70bc26');wash.addColorStop(1,'#273b7514');
  c.globalCompositeOperation='lighter';c.fillStyle=wash;c.fillRect(1314,398,170,490);c.restore();
  c.save();c.strokeStyle='#ffe2b771';c.lineWidth=1.6;
  c.beginPath();c.moveTo(1356,409);c.bezierCurveTo(1327,439,1358,471,1333,560);c.lineTo(1358,780);c.stroke();
  c.restore();
 }
 function carriage(c,t,d,near,day,braking,look){
  const bounce=braking*(.72*sin(t*10.3)+.32*sin(t*23.8));
  c.save();c.translate(0,bounce);
  if(day){
   if(railway.daytime(c,d,near,t,look))railway.light(c,d,near,true);
   c.restore();dayPassenger(c);
   return;
  }
  const vanX=1492,vanY=562;
  const z=1/d;
  const q=(u,y)=>[vanX-184/(z+u),vanY+y/(z+u)];
  const panel=(col,u,v,a,b)=>poly(c,col,...q(u,a),...q(v,a),...q(v,b),...q(u,b));
  const metal=c.createLinearGradient(0,vanY-80*d,0,vanY+72*d);
  ['#26305b','#70678a','#a39ab1','#514b72','#746786','#272841','#14142b'].forEach((a,i)=>metal.addColorStop(i/6,a));
  panel('#171629',0,1.08,-82,72);panel(metal,0,1.08,-80,49);
  for(const [a,b,col] of [[-81,-76,'#413959'],[-75,-73,'#ffc9b3'],[-72,-64,'#5b546b'],[-67,-63,'#312647'],[-59,-12,'#392941'],[-13,3,'#9e8190'],[4,15,'#ab4f75'],[16,18,'#e7a296'],[43,47,'#39344e'],[48,54,'#151632'],[60,65,'#28243b']])panel(col,0,1.08,a,b);
  const nightGlass=new Path2D();
  function pane(a,b,upper,lower,j){
   const [x,y]=q(a,upper),[ex,ey]=q(b,lower),[x2,y2]=q(b,upper),[x3,y3]=q(a,lower);
   const mid=(a+b)/2,s=1/(z+mid),r=Math.min(2.4*s,(ex-x)/3);
   const glass=new Path2D();
   glass.moveTo(x,y+r);glass.quadraticCurveTo(x,y,x+r,y);
   glass.lineTo(x2-r,y2);glass.quadraticCurveTo(x2,y2,x2,y2+r);
   glass.lineTo(ex,ey-r);glass.quadraticCurveTo(ex,ey,ex-r,ey);
   glass.lineTo(x3+r,y3);glass.quadraticCurveTo(x3,y3,x3,y3-r);glass.closePath();
   nightGlass.addPath(glass);c.save();c.clip(glass);

   // Local window coordinates keep the warm cove lights and seats at
   // the same height relative to each sill as perspective changes.
   const cabin=c.createLinearGradient(x,y,x-(y3-y)*.25,y3);
   cabin.addColorStop(0,'#211b34');cabin.addColorStop(.13,'#a16062');
   cabin.addColorStop(.24,'#ffca93');cabin.addColorStop(.57,j%3===2?'#e29970':'#bc7365');
   cabin.addColorStop(.91,'#654055');cabin.addColorStop(1,'#281d37');
   c.fillStyle=cabin;c.fillRect(x,y,ex-x,ey-y);
   panel('#341e3f70',a,b,upper,upper+4);
   panel('#ffe3ae',a+.004,b-.004,upper+5,upper+6.2);
   panel('#64374c9e',a,b,upper+8,upper+9);
   const post=a+(b-a)*(.2+.57*(.5+.5*sin(j*7.7+a)));
   panel('#502e469c',post-.003,post+.003,upper+9,lower);
   panel('#ffcf9980',post+.003,post+.0045,upper+9,lower);
   panel('#3e28466e',a,b,lower-9,lower);
   if(j===0){
    panel('#241f4296',a,b,upper,lower);
    panel('#ffb8807a',a+.003,a+.006,upper+7,lower-5);
   }else{
    const [px,py]=q(a+(b-a)*.32,upper+9);
    const swing=.6*s*sin(t*2.4+j)*braking;
    line(c,px,py,px+swing,py+3*s,.7*s,'#633447');
    c.beginPath();c.arc(px+swing,py+4.5*s,1.35*s,0,tau);
    c.lineWidth=.65*s;c.strokeStyle='#5b3146';c.stroke();
    panel('#392741b0',a+.002,a+.017,lower-11,lower);
    if(j%3!==2){
     const [cx,cy]=q(a+(b-a)*(j%2?.72:.26),lower-7);
     c.save();c.translate(cx,cy);c.scale((j%2?-1:1)*.77*s,s);
     c.fillStyle=j%2?'#302036':'#44283d';c.beginPath();c.moveTo(-6,8);
     c.bezierCurveTo(-6,2,-2,3,-2,0);c.bezierCurveTo(-7,-10,4,-11,4,-5);
     c.lineTo(4.8,-3.5);c.lineTo(4,-3);c.quadraticCurveTo(4,0,1,0);
     c.quadraticCurveTo(2,2,7,4);c.lineTo(8,8);c.closePath();c.fill();
     c.strokeStyle='#ffc37aa6';c.lineWidth=.65;c.beginPath();c.moveTo(-3,-4);c.quadraticCurveTo(-2,-10,3,-7);c.stroke();c.restore();
    }
   }
   // Recessed gasket, narrow sky tint and the sill catching lamp light.
   panel('#35234688',a,a+.003,upper,lower);panel('#27223a',a,b,lower-2,lower);
   panel('#fbb18280',a,b,lower-2.5,lower-2);
   c.restore();
   c.lineWidth=.93*s;c.strokeStyle='#211831';c.stroke(glass);
  }
  for(let j=0;j<12;j++){
   const u=j*.09;
   if(j%5===0){
    panel('#231e3a',u+.006,u+.089,-66,43);panel('#766781',u+.011,u+.085,-64,42);
    panel('#4a4056',u+.046,u+.051,-64,42);panel('#a74469',u+.01,u+.085,5,15);
    for(let k=0;k<2;k++){
     const a=u+.016+k*.036;panel('#29253c',a,a+.028,-55,-11);
     pane(a+.003,a+.025,-53,-13,0);
    }
   }else{
    panel('#15162e',u+.003,u+.088,-58,-11);
    pane(u+.008,u+.082,-55,-14,j);
    panel('#332941',u+.045,u+.048,-55,-14);
    panel('#fab17998',u+.009,u+.081,-12,-11);
   }
   if(j%4===0)panel('#282336',u+.015,u+.081,44,66);
  }

  c.save();c.clip(nightGlass);
  TrainGlass.reflect(c,1120,444,373,130,.14-.09*near,t,look,true);c.restore();
  panel('#fbd1c312',.03,.22,-79,43);
  panel('#514872',.08,.33,-89,-81);
  panel('#29294c',.08,.33,-90,-87);
  {
  // The far cars continue along the curve behind the traveller. Their
  // window spacing contracts towards the far platform posts.
  c.save();c.clip(new Path2D('M1471 539L1633 557V565L1471 562Z'));
  c.fillStyle='#302539';c.fillRect(1470,537,166,31);
  const farLights=new Path2D();
  for(let i=-1;i<23;i++){
   const v=(i+z*3)/23,x=1471+162*(v*1.42-.42*v*v),w=7*(1.42-.84*v);
   const top=539+(x-1471)*.111,h=23-(x-1471)*.093;
   farLights.roundRect(x,top,w*(i%5===0?.47:.76),h,.7);
  }
  c.clip(farLights);c.fillStyle='#ffbd82';c.fillRect(1471,537,164,31);
  const light=c.createLinearGradient(1471,539,1469,561);
  light.addColorStop(0,'#603453b8');light.addColorStop(.29,'#ffe5ac66');light.addColorStop(1,'#572945ab');
  c.fillStyle=light;c.fillRect(1471,537,164,31);
  TrainGlass.reflect(c,1471,537,164,31,.23-.23*near,t,look,true);
  c.restore();c.save();c.clip(farPost);c.drawImage(plate,1550,480,84,120,1550,480,84,120);c.restore();
  }
  // Recessed lights and the roof remain fixed to the cab as it slows.
  c.save();c.translate(vanX,vanY);c.scale(d,d);c.translate(-vanX,-vanY);
  poly(c,'#343354',1201,477,1214,469,1223,469,1224,465,1230,465,1230,470,1242,470,1242,462,1252,461,1252,457,1290,459,1306,469,1324,472,1328,489,1297,490);
  line(c,1254,458,1290,460,1.3,'#ecac9c');
  line(c,1288,461,1307,470,2,'#1f203b');
  line(c,1224,470,1260,467,2,'#61577b');
  c.save();c.clip(nose);c.drawImage(plate,1183,465,140,180,1183,465,140,180);
  TrainGlass.dusk(c,near,t,look);c.restore();
  c.globalCompositeOperation='lighter';
  c.globalAlpha=.38+.62*near;
  for(const x of [1208,1283]){
   glow(c,x,574,55+sin(4*t)*4,'#ff79485c');
   line(c,x-38,574,x+38,574,.65,'#ffae7428');
   glow(c,x,574,11,'#ffd59e87');
   c.save();c.translate(x,574);c.rotate(-.26);c.scale(1,.28);glow(c,-52,0,94,'#ff8c4726');c.restore();
  }
  c.restore();
  railway.light(c,d,near,false);c.restore();
  c.save();c.clip(body,'evenodd');c.drawImage(plate,1314,398,170,490,1314,398,170,490);c.restore();
 }
 let aim=0,point,viewAngle=0,look=0;
 function resetAim(){aim=0;point=null;viewAngle=0}
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||scrollY>innerHeight){resetAim();return}
  point=e;
  viewAngle=Math.max(-1,Math.min(1,(e.clientX/innerWidth-.65)*3));
 },{passive:true});
 document.addEventListener('pointerleave',resetAim);
 addEventListener('blur',resetAim);
 addEventListener('scroll',resetAim,{passive:true});
 function proximity(){
  if(!point)return aim;
  const r=plate.getBoundingClientRect(),x=(point.clientX-r.left)*1672/r.width,y=(point.clientY-r.top)*941/r.height;
  aim=Math.max(0,1-Math.hypot((x-1393)/182,(y-Math.max(366,Math.min(y,788)))/168));
  point=null;return aim;
 }
 const portrait=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 // Local illumination comes from the platform lamp and the two cab lights.
 function footlights(c,t,day,d){
  c.save();
  if(!day){
   const cab=1492-246*d;
   c.globalCompositeOperation='screen';
   // The reflection breaks at the sleeper edges, staying parallel to the shiny rail.
   for(const [a,b,m,l] of [[1207,648,-.292,230],[1288,663,-.405,214]]){
    const x=cab+a-1246-20, y=b+(x-a)*m;
    c.save();c.translate(x,y);c.rotate(Math.atan(m));c.scale(1,.034);
    glow(c,-45,0,l,'#ff995d70');glow(c,-34,0,86,'#ffebb794');c.restore();
   }
   // Distant shore lights turn on gently at different intervals.
   for(let i=0;i<32;i++){
    const [u,v,p]=points[i];
    const x=859+u*242,y=582-(x-857)*.089-8*v;
    if(x>cab-65*d)continue;
    c.globalAlpha=.39+.25*sin(t*(.55+v)+29*p);
    glow(c,x,y,3.5,p>.5?'#ffe4a5':'#ff866c');
    draw(c,x,y,.8,'#ffdebf');
    for(let j=0;j<4;j++){
     const w=sin(2.3*t+j+i);
     line(c,x-1,595+j*3+w,x+2+w,595+j*3+w,.72,'#ffbea870');
    }
   }
   c.globalAlpha=.9;
   glow(c,1642,229,61,'#ffb76d92');
   glow(c,1642,229,24,'#ffeac4cc');
  }else{
   // Dappled branch shadows across concrete, confined to the passenger side.
   c.clip(new Path2D('M1640 654L1672 654V925H1464L1457 734Z'));
   c.globalCompositeOperation='multiply';
   for(let j=0;j<32;j++){
    const [a,b,d]=points[j];
    const u=1480+190*a+8*sin(1.53*t-2*a-1.75*b);
    const v=747+142*b+4*sin(t*1.64+5*d);
    c.save();c.translate(u,v);c.rotate(-.36);c.scale(1.3,.45);
    glow(c,0,0,17+31*d,'#5466953f');c.restore();
   }
  }
  c.restore();
 }
 function station(c,t,animate=true){
  if(!plate.naturalWidth)return;
  c.save();c.scale(490/1672,276/941);
  const p=animate?Math.min(1,Math.max(0,t/7.6)):1;
  // Acceleration followed by braking. Eye-level perspective makes approach nonlinear.
  const stop=portrait.matches?1.49:Number(views[0].dataset.stop||1.96);
  const d=1/(1-(1-1/stop)*(1-(1-p)**2));
  const near=(d-1)/(stop-1);
  const braking=Math.min(1,p*6)*Math.pow(1-p,1.35);
  const day=document.documentElement.dataset.theme==='light';
  if(animate&&!weather.render(views[0],day?railway.fuji:plate,t,day,false))railway.air(c,t,day,plate);
  if(animate){
   railway.vapour(c,t,day);railway.caustics(c,t,day);
   // Birds are behind the train and the passenger, strictly above either roof.
   for(let i=0;i<4;i++){
    const x=1492-((t*37+i*25+196)%1590),y=249+21*sin(x*.007)+i*7+sin(t+i)*5,wing=sin(6*t+i)*3.4;
    c.globalAlpha=Math.min(1,Math.max(0,(1450-x)/175));
    c.beginPath();c.moveTo(x-6,y-wing);c.quadraticCurveTo(x-2,y,x,y+1.8);
    c.quadraticCurveTo(x+2,y,x+6,y-wing);c.lineWidth=1.25;c.strokeStyle='#17183ea9';c.stroke();
   }
   c.globalAlpha=1;
  }
  // Small vertical suspension travel dies away as the train brakes.
  look=animate?look+(viewAngle-look)*.14:0;
  carriage(c,t,d,near,day,braking,look);
  if(animate)footlights(c,t,day,d);
  railway.flowers(c,t,day);
  if(typeof drawTraveller==="function")drawTraveller(c,t,plate,proximity(),day);
  
  c.restore();

  c.globalCompositeOperation='lighter';
  const f=(t%16)/16,x=427-f*122,y=15+f*60;
  c.globalAlpha=day?0:Math.pow(sin(f*Math.PI),5);
  line(c,x,y,x+19,y-9,.55,'#f5c8ffab');glow(c,x,y,3,'#bfdfff');c.globalAlpha=1;c.globalCompositeOperation='source-over';

 }
 function petals(c,t){
  const spring=document.documentElement.dataset.theme==='light';
  for(let i=0;i<(spring?23:8);i++){
   const [a,b,d,z]=points[i];
   const gust=sin(1.53*t-a*14)+.46*sin(2.43*t-a*21);
   const x=((a*545+t*(4+9*z)+gust*(1+2*z)+4*sin(t*.61+b*22))%545)-23;
   const y=(d*300+t*(4+6*z)+4*sin(t*1.35+b*25)+gust*1.5)%300-9;
   c.save();c.translate(x,y);
   c.globalAlpha=spring?Math.min(1,.38+z):.36;
   c.rotate(t*(.7+b)+d*25);c.scale(.10+.89*Math.abs(cos(t*2+a*13)),1);
   c.fillStyle='rgba(255,194,220,'+(.27+z*.45)+')';
   c.beginPath();c.moveTo(0,2.3*z);c.bezierCurveTo(-1.8*z,.4,-1.35*z,-1.5*z,-.3*z,-1.74*z);c.lineTo(.1*z,-1.28*z);c.lineTo(.51*z,-1.71*z);c.quadraticCurveTo(2.12*z,-.16*z,0,2.3*z);c.fill();
   line(c,0,2*z,.42*z,-1.1*z,.26,'#fff7f78e');c.restore();
  }
 }
 let raf,prev=0,t=0,announced=false;
 const root=document.documentElement;
 function readyForDay(){
  return railway.ready&&plate.complete&&plate.naturalWidth&&railway.fuji.complete&&railway.fuji.naturalWidth;
 }


 function frame(ms){
  // Paint one complete frame under the opaque intro. The train starts moving
  // when the logo begins to dock, without clearing the already visible canvas.
  const preparing=root.matches('.opening:not(.docking)');
  if(preparing&&(root.dataset.theme!=='light'||!readyForDay())){
   if(root.dataset.theme==='light')raf=requestAnimationFrame(frame);
   return;
  }
  if(ms-prev>=(entry.style.display==='block'?15:30)){
   const dt=Math.min((ms-prev)/1000,.07);t+=dt;prev=ms;
   const view=views.findLast(v=>v.id!=='world'&&Number(v.style.opacity||0)>.47)||views[0];
   if(cabin.has(view.id)||entry.style.display==='block')TrainRide.paint(dt);
   // Reuse the same drawing surface instead of retaining six GPU backing stores.
   if(!paintLayer){
    const el=document.createElement('canvas');el.className='horizon';paintLayer=el.getContext('2d');
    if(!paintLayer)return;
   }
   if(canvasView!==view){
    const el=paintLayer.canvas;
    canvasView=view;el.width=1672;el.height=941;
    paintLayer.imageSmoothingQuality='high';
    paintLayer.scale(el.width/490,el.height/276);view.append(el);
   }
   const c=paintLayer;
   c.canvas.hidden=Number(prizeScene.style.opacity)===1;
   if(c.canvas.hidden){weather.hide();raf=requestAnimationFrame(frame);return}
   c.clearRect(0,0,490,276);c.save();
   if(view.id!=='platform'&&view.id!=='arrival')weather.hide();
   if(view.id==='arrival')bridge(c,t,view.querySelector('img'),document.documentElement.dataset.theme==='light',dt);
   else if(cabin.has(view.id))TrainRide.windowView(c,view.id);
   else if(view.id==='platform'){
    station(c,t);petals(c,t);
    if(!announced&&root.dataset.theme==='light'&&readyForDay()){
     announced=true;
     document.dispatchEvent(new Event('platformpainted'));
    }
   }
   c.restore();
   if(preparing)return;
  }
  raf=requestAnimationFrame(frame);
 }
 // A static foreground remains on the daylight platform even without motion.
 function paintStill(){
  const staticLayer=document.getElementById('still-passenger');
  if(!document.documentElement.matches('.paused[data-theme="light"]')){
   staticLayer?.remove();return;
  }
  if(!plate.naturalWidth)return;
  const el=staticLayer||document.createElement('canvas');
  el.className='horizon';el.id='still-passenger';el.width=1672;el.height=941;
  const c=el.getContext('2d');if(!c)return;
  c.clearRect(0,0,1672,941);c.scale(1672/490,941/276);station(c,5,false);
  if(!staticLayer)views[0].append(el);
 }
 plate.addEventListener('load',paintStill);
 addEventListener('resize',()=>{if(document.documentElement.classList.contains('paused'))paintStill()});
 function update(){
  railway.init(document.documentElement.dataset.theme==='light',paintStill);
  paintStill();
  cancelAnimationFrame(raf);
  if(!document.hidden&&!root.classList.contains('paused'))raf=requestAnimationFrame(frame);
  else{weather.hide();if(paintLayer)paintLayer.canvas.hidden=true}
 }
 new MutationObserver(update).observe(document.documentElement,{attributeFilter:['class','data-theme']});
 document.addEventListener('visibilitychange',update); update();
})();
