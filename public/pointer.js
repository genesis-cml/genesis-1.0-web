// Shared mouse pointer. Native controls, touch, dialogs and reduced motion
// keep the platform cursor. The trail stops requesting frames as soon as it fades.
(()=>{
 const root=document.documentElement,pointer=document.getElementById('pointer');
 const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
 let inside=false,activeBrush,px=0,py=0,lastMove=0,lastFrame=0,frame=0;
const points=['#bdfbff','#88e7ff','#86b9ff','#b69aff','#db9dfc','#ffa8b8','#ffcc8c'].map(color=>{
 const el=document.createElement('i');el.className='ember';el.style.color=color;el.setAttribute('aria-hidden','true');document.body.append(el);return {el,x:0,y:0}
});
function paint(t){
 frame=0;
 if(!inside)return;
 const dt=Math.max(.1,Math.min(1.6,(t-lastFrame)/16.67));
 lastFrame=t;
  let a=px,b=py;
  const fade=Math.min(1,Math.max(0,(t-lastMove-55)/220));
  for(const [i,dot] of points.entries()){
   dot.x+=(a-dot.x)*(1-Math.pow(.51,dt));
   dot.y+=(b-dot.y)*(1-Math.pow(.51,dt));
   a=dot.x;b=dot.y;
   const length=Math.hypot(px-a,py-b);
   const ratio=Math.min(1,82/Math.max(length,.1));
   dot.el.style.transform='translate3d('+(px+(a-px)*ratio)+'px,'+(py+(b-py)*ratio)+'px,0) scale('+(1-i*.091)+')';
   dot.el.style.opacity=String((1-fade)*Math.min(1,length/9)*(.97-i*.077));
  }
 if(fade<1)frame=requestAnimationFrame(paint);
}
function clearBrush(){
 if(!activeBrush)return;
 activeBrush.style.removeProperty('--mx');activeBrush.style.removeProperty('--my');activeBrush=null;
}
function reset(){
 inside=false;root.classList.remove('pointer');pointer.className='';
 for(const dot of points)dot.el.style.opacity=0;
 clearBrush();cancelAnimationFrame(frame);frame=0;
}
const native='input,textarea,select,option,[contenteditable],dialog';
function hover(target){
 if(!target||target.closest(native)){reset();return}
 pointer.classList.toggle('hot',!!target.closest('a,button,summary,label'));
 if(activeBrush&&!activeBrush.contains(target))clearBrush();
}
addEventListener('scroll',()=>{if(inside)hover(document.elementFromPoint(px,py))},{passive:true});
addEventListener('pointermove',e=>{
 if(!fine.matches||e.pointerType!=='mouse'||root.matches('.opening,.welcome')||e.target.closest(native)){if(inside)reset();return}
 px=e.clientX;py=e.clientY;
 if(!inside){for(const dot of points){dot.x=px;dot.y=py}root.classList.add('pointer');inside=true}
 pointer.style.transform='translate3d('+px+'px,'+py+'px,0)';
 hover(e.target);
 const button=e.target.closest('.brush');
 if(button!==activeBrush){clearBrush();activeBrush=button}
 if(activeBrush){
  const box=button.getBoundingClientRect();
  button.style.setProperty('--mx',(px-box.left-box.width*.5)*.04+'px');
  button.style.setProperty('--my',(py-box.top-box.height*.5)*.09+'px');
 }
 lastMove=performance.now();if(!frame)frame=requestAnimationFrame(paint);
},{passive:true});
addEventListener('pointerdown',()=>pointer.classList.add('down'));
addEventListener('pointerup',()=>pointer.classList.remove('down'));
document.documentElement.addEventListener('pointerleave',reset);
addEventListener('blur',reset);
addEventListener('keydown',e=>{if(e.key==='Tab')reset()});
fine.addEventListener('change',reset);
document.addEventListener('visibilitychange',reset);
})();
