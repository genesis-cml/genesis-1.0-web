// The same passenger waits on the platform at either time of day.
// Feet are fixed to the paving. Only the loose, unsupported scarf responds to wind.
const drawTraveller=(()=>{
 const canvas=document.querySelector('#passenger canvas');
 const c=canvas.getContext('2d'),passenger=new Image();
 const {sin,cos}=Math;
 const body=document.createElement('canvas');
 body.width=512;body.height=768;
 const scarfX=302,scarfY=112;
 let ready=false;
 function paint(t=0){
  if(!ready)return;
  c.clearRect(0,0,512,768);
  c.drawImage(body,0,0,scarfX,768,0,0,scarfX,768);
  // Inextensible fabric segments joined at the collar.
  let x=scarfX,y=159;
  for(let i=scarfX;i<434;i+=3){
   const u=(i-scarfX)/132;
   const angle=u*(.148*sin(t*2.7-u*3.9)+.074*sin(t*4.1-u*4.8)+.036*cos(t*1.5-u*2.3));
   c.save();c.translate(x,y);c.rotate(angle);c.drawImage(body,i,scarfY,3,105,-.3,scarfY-159,3.58,105);c.restore();
   x+=3*cos(angle);y+=3*sin(angle);
  }
  c.drawImage(body,scarfX,217,210,551,scarfX,217,210,551);
 }
 passenger.onload=()=>{
  const g=body.getContext('2d');
  if(!c||!g)return;
  g.imageSmoothingQuality='high';g.drawImage(passenger,0,0,512,768);ready=true;paint();
 };
 passenger.src='/passenger.webp';
 return paint;
})();
