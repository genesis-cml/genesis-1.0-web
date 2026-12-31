// Window geometry in express.webp coordinates. The same openings are used
// for the interior and the perspective-correct light on the outside surface.
const TrainGlass=(()=>{
 const side=[
  [97,125,711,796,4],[160,225,714,816,7],
  [261,296,712,808,8],[317,354,712,808,8],
  [399,521,708,813,4],[530,650,708,813,4],
  [720,756,712,808,8],[777,813,712,808,8],
  [883,1004,708,813,4],[1013,1137,708,813,4],
  [1205,1241,712,808,8],[1263,1299,712,808,8],[1358,1475,708,813,6]
 ];
 const windscreen=new Path2D('M607 155Q607 139 623 139H762V272H625Q607 272 607 254Z M774 139H912Q928 139 928 155V254Q928 272 910 272H774Z');
 function shade(c,x,y,dx,dy,stops){
  const g=c.createLinearGradient(x,y,x+dx,y+dy);
  for(const [p,value] of stops)g.addColorStop(p,value);
  return g;
 }
 function line(c,colour,width,x,y,X,Y){
  c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 function edge(c,path){
  c.strokeStyle='#091324';c.lineWidth=3;c.stroke(path);
  c.save();c.translate(0,1.5);c.strokeStyle='#bee3ec82';c.lineWidth=1;c.stroke(path);c.restore();
 }
 const seated=new Path2D('M-19 0Q-18 -14 -7 -17L-6 -20C-18 -29 -9 -45 2 -41Q11 -40 11 -31L14 -26L12 -25Q12 -19 5 -19L5 -16Q16 -12 19 0Z');
 // Opaque backing replaces the entire printed view before resampling.
 // This keeps colour from the old scenery out of the smallest coach windows.
 function coach(c){
  const panes=new Path2D();
  for(const [l,r,top,bottom,radius] of side)panes.roundRect(l,top,r-l,bottom-top,radius);
  c.save();c.clip(panes);
  c.fillStyle=shade(c,0,707,0,109,[[0,'#152335'],[.23,'#364e60'],[.33,'#6b8998'],[.58,'#93adba'],[1,'#41586e']]);
  c.fillRect(90,704,1405,116);
  // Light through the opposite side, door posts, and an overhead handrail.
  for(const x of [102,181,281,381,489,601,729,791,908,1042,1114,1254,1387,1444]){
   c.fillStyle='#15273898';c.fillRect(x,710,8,105);
   c.fillStyle='#fbe6c85c';c.fillRect(x+8,710,2,105);
  }
  for(const x of [172,423,560,740,888,1050,1202,1368]){
   c.fillStyle='#fff4ccaf';c.fillRect(x,718,39,3);
   line(c,'#233047',3,x+28,711,x+28,743);
   c.beginPath();c.arc(x+28,749,6,0,2*Math.PI);c.stroke();
  }
  for(const [x,facing] of [[188,1],[335,-1],[426,1],[472,1],[608,-1],[797,1],[920,1],[1071,-1],[1120,-1],[1226,1],[1408,1]]){
   c.save();c.translate(x,816);c.scale(facing*(.92+(x%5)*.03),.92+(x%9)*.025);
   c.rotate((x%6-2)*.055);
   c.fillStyle='#172436';c.fill(seated);
   if(x%2===0)c.fill(new Path2D('M-10 -28Q-11 -44 1 -41Q-5 -37 -2 -27L-3 -14L-15 -16Z'));
   line(c,'#c4d1ca6e',1.5,5,-16,14,-11);c.restore();
  }
  c.fillStyle=shade(c,0,706,0,110,[[0,'#0b1b2edb'],[.35,'#366c9070'],[.73,'#20506b4d'],[1,'#091829b3']]);
  c.fillRect(90,704,1405,116);
  c.fillStyle='#142438';c.fillRect(90,735,1405,4);
  c.fillStyle='#e8eef1b8';c.fillRect(90,738,1405,1);
  c.restore();edge(c,panes);
 }
 // The driver looks over a shaded instrument shelf. Only cab equipment
 // and soft light from the rear are visible through the tinted windshield.
 function cab(c){
  c.save();c.clip(windscreen);
  c.fillStyle=shade(c,0,137,0,136,[[0,'#101726'],[.25,'#243b50'],[.63,'#324956'],[1,'#0f202c']]);
  c.fillRect(603,136,330,140);
  for(const x of [612,751,899]){
   c.fillStyle='#101b28';c.fillRect(x,150,26,101);
   c.fillStyle=shade(c,0,165,0,81,[[0,'#4e697a'],[1,'#9bb3b8']]);
   c.fillRect(x+4,167,18,69);
   c.fillStyle='#223142';c.fillRect(x,185,26,3);
  }
  for(const x of [644,821]){
   c.fillStyle='#111d29';c.beginPath();c.roundRect(x,206,54,59,10);c.fill();
   c.fillStyle='#1b2a37';c.beginPath();c.roundRect(x+5,208,42,23,6);c.fill();
   c.fillStyle='#f8e9bf8f';c.fillRect(x+2,158,47,2);
  }
  // A driver is visible just above the instrument panel, behind the glass.
  c.fillStyle='#0e1a28';
  c.fill(new Path2D('M811 245Q812 224 823 220L836 215V208Q832 204 832 194V187Q846 181 860 189V199L858 205L854 209V215L870 221Q880 225 883 245Z'));
  c.fillStyle='#344353';c.fill(new Path2D('M834 191H857L855 203L847 211L839 207L834 199Z'));
  c.fillStyle='#111d29';c.fill(new Path2D('M832 192L827 182Q842 172 864 181L860 192L850 195H825Z'));
  line(c,'#94866b',1.8,831,190,859,188);
  line(c,'#90a0aa',2,835,215,842,224);
  line(c,'#839098',2,855,215,850,224);
  c.fillStyle='#0d1825';c.fill(new Path2D('M602 250L644 246L652 237H718L724 244H809L820 235H877L891 245L933 249V278H602Z'));
  c.fillStyle='#47606a';c.fillRect(650,238,68,2);c.fillRect(820,236,57,2);
  c.fillStyle='#e5ac6e';for(const x of [662,669,694,845,851,856])c.fillRect(x,244,3,2);
  c.fillStyle=shade(c,0,138,0,136,[[0,'#0c1825a8'],[.17,'#4676926e'],[.46,'#598eaa61'],[.69,'#376c8839'],[1,'#0e253775']]);
  c.fillRect(603,136,330,140);
  c.restore();edge(c,windscreen);
 }
 // Station light stays in world space as the carriages pass. Two broad
 // lobes and narrow edge glints move at different speeds across the glass.
 function reflect(c,x,y,w,h,phase,t,look,night=false){
  const u=phase+.085*Math.sin(.46*t)+.032*Math.sin(.91*t)+look*.065;
  const start=x+w*(u-.55),span=w*1.45;
  const tint=night?'#e1cffa':'#d0f4ff';
  c.fillStyle=shade(c,start,y,span,span*.26,[
   [0,'#1623384d'],[.18,tint+'14'],[.27,tint+'46'],[.31,tint+'2a'],[.318,tint+'04'],
   [.40,'#12203733'],[.49,'#0c152737'],[.54,tint+'08'],[.62,tint+'39'],
   [.65,tint+'54'],[.663,tint+'24'],[.72,tint+'08'],[.83,'#111b2c36'],[1,tint+'17']
  ]);
  c.fillRect(x,y,w,h);
  const glint=x+w*(.22+.52*phase+.08*Math.sin(t*.39)+look*.095);
  c.fillStyle=shade(c,glint,y,w*.36,w*.042,[
   [0,tint+'00'],[.15,tint+'15'],[.19,tint+'50'],[.214,tint+'09'],
   [.27,tint+'04'],[.68,tint+'00'],[.94,tint+'1a'],[.97,tint+'30'],[1,tint+'00']
  ]);
  c.fillRect(x,y,w,h);
 }
 function front(c,k,t,look){
  c.save();c.clip(windscreen);
  reflect(c,605,137,326,138,(k-1)*.89,t,look);
  c.restore();
  // Wiper arms sit outside the optical layer. The pivots are part of the fascia.
  c.save();c.lineCap='round';
  for(const sign of [-1,1]){
   const pivot=768+sign*102,elbow=768+sign*36,blade=768+sign*29;
   line(c,'#07111f8a',9,pivot,291,elbow+1,223);
   line(c,'#101926',8,pivot,289,elbow,220);
   line(c,'#a59c8e',4,pivot,289,elbow,220);
   line(c,'#fff0ce',1.4,pivot,287,elbow,218);
   line(c,'#101723',5,blade,185,blade,256);
   line(c,'#b5b3ac',1.4,blade-sign,186,blade-sign,250);
   line(c,'#15202a',6,elbow,220,blade,220);
   line(c,'#e3d4c0',2,elbow,219,blade,219);
  }
  c.restore();
 }
 let parkedMask,scale;
 function windows(c,k,t,look,carCount){
  if(!parkedMask||scale!==k){
   scale=k;parkedMask=new Path2D();
   for(let car=0;car<carCount;car++){
    const a=1/k+car*1.15;
    for(const [u,v,top,bottom] of side){
     const l=1/(a+(u-90)*1.15/1405),r=1/(a+(v-90)*1.15/1405);
     const hi=-77+(top-639)*166/374,lo=-77+(bottom-639)*166/374;
     parkedMask.moveTo(1608-292*l,576+hi*l);parkedMask.lineTo(1608-292*r,576+hi*r);
     parkedMask.lineTo(1608-292*r,576+lo*r);parkedMask.lineTo(1608-292*l,576+lo*l);parkedMask.closePath();
    }
   }
  }
  c.save();c.clip(parkedMask);
  reflect(c,1100,482,510,103,.21-(k-1)*.12,t,look);
  c.restore();
 }
 // Each of the three night panes has its own seal and recess. The rear
 // vestibule is illuminated, while the driver's instruments stay shaded.
 const nightFront=new Path2D('M1196 507Q1196 504 1199 504H1223L1222 544H1195Z M1230 506Q1230 503 1234 503H1260Q1263 503 1263 507L1262 543H1229Z M1266 507Q1266 503 1270 503L1295 504Q1299 504 1299 508L1298 540Q1298 543 1294 543H1266Z');
 const pilot=new Path2D('M1273 542L1274 534Q1274 532 1280 530V528Q1278 526 1278 523L1276 520Q1281 517 1286 520L1285 523Q1286 526 1284 528V530Q1290 531 1291 536V542Z');
 function dusk(c,near,t,look){
  c.save();c.clip(nightFront);
  c.fillStyle=shade(c,0,502,0,42,[[0,'#181733'],[.28,'#39304b'],[.7,'#775064'],[1,'#201c37']]);
  c.fillRect(1194,500,108,48);
  c.fillStyle=shade(c,0,508,0,31,[[0,'#955465'],[.18,'#ffcb94'],[.7,'#df8668'],[1,'#6e4152']]);
  for(const [x,w] of [[1199,3],[1207,9],[1218,3],[1236,18],[1257,6],[1266,12],[1281,14]]){
   c.fillRect(x,512,w,26);
   line(c,'#ffcf926e',.75,x,512,x,538);
  }
  c.fillStyle='#2c203989';c.fillRect(1194,509,39,32);c.fillRect(1250,507,10,32);
  line(c,'#fabe89',1,1235,510,1251,510);line(c,'#ffe2ab',1.2,1268,510,1291,510);
  line(c,'#80465a',1.4,1243,512,1243,537);line(c,'#593448',1.1,1274,512,1274,538);
  c.fillStyle='#221d31';c.fill(pilot);
  line(c,'#ffbe88',.7,1277,522,1284,521);line(c,'#d78567',.8,1279,530,1276,532);
  c.fillStyle='#201b31';c.fill(new Path2D('M1194 539H1205L1208 536H1220L1223 539H1237V535H1253V538H1266L1270 535H1295L1297 538H1301V547H1194Z'));
  for(const x of [1239,1242,1248,1274,1277,1281,1290]){
   c.fillStyle=x%2?'#ff9e62':'#9fc3be';c.fillRect(x,538,1.5,1);
  }
  c.fillStyle=shade(c,0,503,0,41,[[0,'#1d1b39c7'],[.32,'#704d8466'],[.74,'#422b583d'],[1,'#150e2440']]);
  c.fillRect(1194,502,108,45);
  reflect(c,1194,502,108,45,.53*near,t,look,true);
  c.restore();
  c.lineWidth=1.15;c.strokeStyle='#131327';c.stroke(nightFront);
  for(const [x,y,u,v] of [[1208,553,1220,528],[1243,552,1231,528],[1284,553,1268,528]]){
   line(c,'#191528',1.62,x,y,u,v);line(c,'#ba8a80',.46,x+.42,y-1,u+.42,v);
   line(c,'#171625',1.3,u,v-6,u-1,v+9);
  }
 }
 return {coach,cab,front,windows,dusk,reflect};
})();
