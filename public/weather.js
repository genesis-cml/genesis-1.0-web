// One optional GPU pass for the station and closing bay. Masks use the
// artwork's 1672 × 941 coordinates. Camera motion and track geometry are separate.
const weather=(()=>{
 let surface,gl,program,lastSource,stamp,disabled=false;
 const vs=`attribute vec2 a;
 varying vec2 uv;
 void main(){uv=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}`;
 const fs=`precision highp float;
 varying vec2 uv;
 uniform sampler2D scene;
 uniform float t;
 uniform bool day,bay;
 const vec2 size=vec2(1672.,941.);
 vec3 sampleAt(vec2 p){ return texture2D(scene,p/size).rgb; }
 float band(float p,float l,float r,float s) {
  return smoothstep(l,l+s,p)*(1.-smoothstep(r-s,r,p));
 }
 float breeze(float x){return sin(1.53*t-x*.014)+.46*sin(2.43*t-.021*x)+.24*sin(4.3*t-.056*x);}
 // Independent capillary and swell components. Wave spacing and specular
 // footprint expand towards the viewer. No displacement beyond the banks.
 vec3 lake(vec2 p,float h,float weight){
  float depth=clamp((p.y-h)/170.,0.,1.);
  float v=log(1.+depth*4.)*67.;
  float a=sin(v*1.14+.03*p.x+t*1.9+sin(.054*p.x-.9*t));
  float b=sin(v*2.25-.063*p.x-t*2.4+.63*sin(.106*p.x+.7*t));
  float c=sin(v*.58+.011*p.x+t*1.03);
  float ripple=.47*a+.29*b+.24*c;
  vec2 delta=vec2(4.7*a+2.8*c,2.3*ripple+1.5*b)*(.34+1.5*depth);
  vec3 col=sampleAt(p+delta*weight);
  float path=bay?(day?1052.:1005.):(day?261.:793.);
  float d=(p.x-path+27.*c)/(53.+depth*85.);
  float light=exp(-d*d);
  float peak=smoothstep(.64,.98,ripple+.12*sin(3.*v+.02*p.x+2.*t));
  vec3 sky=day?vec3(.92,.98,1.):vec3(1.,.68,.44);
  return col*(1.+.115*ripple*weight)+weight*sky*peak*(.068+.58*light);
 }
 void main(){
  vec2 p=uv*size;
  float x=p.x,y=p.y;
  float horizon=bay?510.:(day?582.:594.);
  float edge;
  if(bay){
   float edgeLeft=max(790.,min(975.,y*1.05+285.));
   edge=band(x,edgeLeft,2170.-y*1.13,17.)*band(y,509.,700.-.00027*(x-1120.)*(x-1120.),18.);
   // Bridge deck and stairs remain rigid.
   edge*=1.-smoothstep(990.,1027.,x)*(1.-smoothstep(561.,589.,y));
  }else{
   edge=band(y,horizon,787.-.153*x-.000045*x*x,16.)*band(x,0.,day?1246.:1139.,23.);
  }
  if(edge>.0001){gl_FragColor=vec4(lake(p,horizon,edge),1.);return;}
  float sky=0.,leaf=0.;
  if(bay){
   sky=band(x,606.,1645.,118.)*band(y,20.,432.-.00017*(x-976.)*(x-976.),55.);
   sky*=smoothstep(3.,34.,abs(y-.392*x+230.))*smoothstep(4.,30.,abs(y-.398*x+253.));
   sky*=smoothstep(0.,36.,abs(y-.372*x+207.));
   sky*=1.-smoothstep(0.,1.,band(x,1127.,1243.,18.)*band(y,350.,398.,10.));
   leaf=band(x,1160.,1720.,45.)*band(y,-45.,208.,41.)*(day?1.:0.);
   leaf+=band(x,956.,1410.,65.)*band(y,646.,779.,30.);
   leaf+=band(x,-20.,463.,86.)*band(y,690.,984.,84.);
  }else{
   float limit=day?min(544.-.18*x,754.-.346*x):577.-.048*x;
   sky=band(x,126.,day?1235.:1148.,95.)*band(y,day?133.:146.,limit,58.);
   sky*=day?smoothstep(0.,52.,y-(1.06*x-945.)):smoothstep(0.,62.,y-(.62*x-342.));
   if(day){
    sky=max(sky,band(x,1182.,1498.,56.)*band(y,254.,378.,40.));
    leaf=band(x,1137.,1508.,40.)*band(y,-50.,250.,38.)+
       band(x,896.,1153.,23.)*band(y,-30.,83.,27.);
    leaf+=band(x,1435.,1617.,44.)*band(y,210.,396.,36.);
   }
   leaf+=band(x,1430.,1720.,64.)*band(y,796.,968.,29.);
   leaf+=band(x,-50.,407.,55.)*band(y,765.,986.,45.);
  }
  if(leaf>.001){
   float wind=breeze(x);
   float bend=(y>500.)?clamp((940.-y)*.013,0.,1.):.36+.7*clamp(y/130.,0.,1.);
   vec2 swing=vec2(4.4*wind,2.43*wind+.69*sin(x*.036+t*2.3));
   gl_FragColor=vec4(sampleAt(p+leaf*bend*swing)*(1.+.017*leaf*wind),1.);return;
  }
  if(sky>.001){
   // Cross-faded phases advect in the same direction at different altitudes.
   float phase=fract(t*.051+y*.00031);
   float second=fract(phase+.5);
   vec2 flow=vec2(81.-y*.075+3.*sin(y*.041+.31*t),5.*sin(x*.013+.18*t)-3.)*sky;
   vec3 clouds=mix(sampleAt(p+flow*(phase-.5)),sampleAt(p+flow*(second-.5)),smoothstep(.24,.5,abs(phase-.5)));
   gl_FragColor=vec4(clouds*(1.+.022*sky*sin(.012*x-t*.53)),1.);return;
  }
  gl_FragColor=vec4(sampleAt(p),1.);
 }`;
 function start(){
  surface=document.createElement('canvas');surface.className='weather';surface.setAttribute('aria-hidden','true');
  gl=surface.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
  if(!gl)return false;
  surface.width=1672;
  surface.height=Math.round(surface.width*941/1672);
  surface.addEventListener('webglcontextlost',()=>{disabled=true;surface.remove()});
  program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
  gl.useProgram(program);gl.viewport(0,0,surface.width,surface.height);
  const a=gl.getAttribLocation(program,'a');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  stamp=gl.getUniformLocation(program,'t');
  return true;
 }
 function hide(){if(surface)surface.hidden=true}
 function render(view,src,t,day,bay){
  if(disabled||!src?.complete||!src.naturalWidth){hide();return false}
  try{
   if(!surface&&!start()){disabled=true;return false}
   if(surface.parentNode!==view)view.insertBefore(surface,view.querySelector('.horizon'));
   surface.hidden=false;
   const key=src.currentSrc+'_'+day;
   if(key!==lastSource){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    gl.uniform1i(gl.getUniformLocation(program,'day'),day?1:0);
    gl.uniform1i(gl.getUniformLocation(program,'bay'),bay?1:0);
    lastSource=key;
   }
   gl.uniform1f(stamp,t);gl.drawArrays(gl.TRIANGLES,0,3);return true;
  }catch{disabled=true;hide();return false}
 }
 return {render,hide};
})();
