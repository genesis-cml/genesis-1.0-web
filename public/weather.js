// One optional GPU pass for the platform, lake and closing bay. Most masks use the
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
 uniform bool day,bay,fuji;
 const vec2 size=vec2(1672.,941.);
 vec3 sampleAt(vec2 p){ return texture2D(scene,p/size).rgb; }
 float band(float p,float l,float r,float s) {
  return smoothstep(l,l+s,p)*(1.-smoothstep(r-s,r,p));
 }
 
 // Independent capillary and swell components. Wave spacing and specular
 // footprint expand towards the viewer. No displacement beyond the banks.
 vec3 lake(vec2 p,float h,float weight){
  float depth=clamp((p.y-h)/170.,0.,1.);
  float v=log(1.+depth*4.)*67.;
  float a=sin(v*1.14+.03*p.x+t*1.9+sin(.054*p.x-.9*t));
  float b=sin(v*2.25-.063*p.x-t*2.4+.63*sin(.106*p.x+.7*t));
  float c=sin(v*.58+.011*p.x+t*1.03);
  float ripple=.47*a+.29*b+.24*c;
  vec2 delta=vec2(5.9*a+3.5*c,3.1*ripple+1.85*b)*(.46+1.65*depth);
  vec3 col=sampleAt(p+delta*weight);
  float path=day?504.:945.;
  float d=(p.x-path+27.*c)/(53.+depth*85.);
  float light=exp(-d*d);
  float peak=smoothstep(.64,.98,ripple+.12*sin(3.*v+.02*p.x+2.*t));
  vec3 sky=day?vec3(.92,.98,1.):vec3(1.,.68,.44);
  return col*(1.+.166*ripple*weight)+weight*sky*peak*(.068+.58*light);
 }
 // Fuji: work in the source image's coordinates. Horizontal ripples
 // compress into the distance. The reflected highlights travel with the
 // slope of the surface and break up beneath the reflected tree line.
 vec3 fujiLake(vec2 q){
  vec2 sz=vec2(1536.,1024.);
  vec2 p=q*sz;
  float d=clamp((p.y-598.)/426.,0.,1.);
  if(d>0.){
   float k=smoothstep(0.,.045,d);
   float z=log(1.+d*4.)*88.;
   float x=p.x/(1.+d*.67);
   float w=sin(z*.65+x*.011+t*1.26+sin(x*.022-t*.63));
   float a=sin(z*1.43-x*.032-t*1.94+.84*w);
   float b=sin(z*2.53+x*.062+t*2.42+sin(.113*x-.94*t));
   float c=sin(z*4.72-x*.104-t*3.17+.72*a);
   float h=.26*w+.36*a+.23*b+.15*c;
   float slope=.21*w+.29*a+.29*b+.21*c;
   vec2 displace=vec2(3.8*a+1.6*w+2.3*b,3.4*h+1.12*b)*k*(.35+1.35*d);
   vec3 base=texture2D(scene,(p+displace)/sz).rgb;
   float beam=exp(-pow(abs((p.x-707.+w*37.)/(76.+d*157.)),2.));
   float shine=smoothstep(.72,.96,slope+.08*sin(x*.24+z*1.3+t));
   float light=dot(base,vec3(.22,.61,.17));
   vec3 reflected=vec3(1.,.945,.806)*shine*(.12+.58*beam+.36*light);
   if(!day)reflected=vec3(1.,.69,.46)*shine*(.04+.66*light);
   return base*(1.+k*(h*.116+.032*b))+reflected*k;
  }
  float edge=210.+abs(p.x-768.)*.257;
  float sky=1.-smoothstep(edge-55.,edge,p.y);
  if(!day)sky*=smoothstep(56.,100.,distance(p,vec2(953.,190.)));
  if(sky>0.){
   float f=fract(t*.032),second=fract(f+.5);
   vec2 v=sky*vec2(99.-p.y*.11,5.*sin(p.x*.008+t*.15))/sz;
   return mix(texture2D(scene,q+v*(f-.5)).rgb,texture2D(scene,q+v*(second-.5)).rgb,
      .5+.5*cos(6.283185*f));
  }
  return texture2D(scene,q).rgb;
 }
 void main(){
  if(fuji){gl_FragColor=vec4(fujiLake(uv),1.);return;}
  vec2 p=uv*size;
  float x=p.x,y=p.y;
  float sky=0.;
  if(bay){
   // Protect the steel deck and concrete piers from the waves.
   float column=abs(mod(x-104.+106.,212.)-106.);
   float piers=band(y,717.,773.,6.)*(1.-smoothstep(12.,19.,column));
   float water=(band(y,655.,697.,6.)+smoothstep(722.,736.,y))*(1.-piers);
   if(water>.001){
    float depth=clamp((y-656.)/285.,0.,1.);
    float z=log(1.+4.*depth)*81.;
    float cap=sin(z*2.65+.064*x-2.5*t+.4*sin(.098*x+t));
    float swell=sin(z*1.17-.025*x+1.85*t+sin(.037*x-.94*t));
    float wave=.46*swell+.31*cap+.23*sin(z*5.2-.105*x+3.41*t);
    vec2 shift=vec2(5.4*swell+2.8*cap,3.3*wave+cap)*(.27+depth*1.18)*water;
    vec3 base=sampleAt(p+shift);
    float sparkle=smoothstep(.68,.98,wave+.09*sin(x*.22+z*.83+t));
    vec3 gleam=day?vec3(.94,1.,1.):vec3(1.,.68,.31);
    float beam=exp(-pow(column/(10.+depth*17.),2.));
    gl_FragColor=vec4(base*(1.+.1*water*wave)+gleam*sparkle*water*(.062+.5*beam+.23*base.r),1.);return;
   }
   float edge=min(542.,361.+abs(1401.-x)*.292);
   sky=band(y,day?68.:175.,edge,65.)*band(x,20.,1660.,84.);
   sky*=smoothstep(0.,56.,x-560.+max(0.,y-170.)*1.96);
   sky*=smoothstep(0.,45.,1470.+max(0.,y-122.)*1.36-x);
  }else{
   float edge=band(y,day?605.:594.,846.-.15*x,14.)*band(x,0.,1128.,24.);
   if(edge>.0001){gl_FragColor=vec4(lake(p,597.,edge),1.);return;}
   float limit=405.+max(0.,940.-x)*.131;
   sky=band(x,150.,1134.,96.)*band(y,day?246.:122.,limit,65.);
   if(day) sky*=smoothstep(88.,160.,distance(p,vec2(529.,373.)));
   else sky=0.;
  }
  if(sky>.001){
   // Cross-faded phases advect in the same direction at different altitudes.
   float phase=fract(t*(bay?.034:.093)+y*.00031);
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
 function hide(){if(surface&&!surface.hidden)surface.hidden=true}
 const compact=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)');
 function render(view,src,t,day,bay,fuji=false){
  if(disabled||!src?.complete||!src.naturalWidth){hide();return false}
  try{
   if(!surface&&!start()){disabled=true;return false}
   if(surface.parentNode!==view)view.insertBefore(surface,view.querySelector('.horizon'));
   if(surface.hidden)surface.hidden=false;
   const key=src.currentSrc+'_'+day+'_'+fuji;
   const scale=compact.matches?.75:1;
   const width=(fuji?1536:1672)*scale;
   if(surface.width!==width){
    surface.width=width;surface.height=Math.round((fuji?1024:941)*scale);
    gl.viewport(0,0,surface.width,surface.height);
   }
   if(key!==lastSource){
    gl.uniform1i(gl.getUniformLocation(program,'fuji'),fuji?1:0);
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
