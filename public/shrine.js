// A fox charm at the gate. Each slip offers a different team exercise.
// Everything is local, including the take-home print.
(()=>{
 const pool=document.querySelector('#prizes .pool');
 if(!pool)return;
 const wishes=[
  ['Clarity','The smallest lantern can light the whole path.','Write one sentence about the person you’re helping. Pick the feature that helps them most.'],
  ['Harmony','Different notes make one chord.','Give each teammate one piece to own. Agree on the inputs and outputs before you split up.'],
  ['Foresight','The calm crossing begins on dry land.','Test your demo without Wi-Fi. Keep a sample input and a short screen recording on hand.'],
  ['Focus','A single trail leads to the summit.','Walk a user through one complete task. Set aside anything you don’t need for that journey.'],
  ['Curiosity','A new pair of eyes finds the hidden gate.','Let a teammate try the prototype without instructions. Watch where they hesitate.'],
  ['Timing','Leave room for the last train.','Rehearse your demo with a timer. Give the opening minute to the problem and the working result.'],
  ['Balance','A quiet pause brings the mountain into view.','Swap roles for a short review. Take a break together before you decide what to change.']
 ];
 const draw=document.createElement('button'),slip=document.createElement('dialog');
 draw.type='button';draw.className='shrine-draw';draw.setAttribute('aria-haspopup','dialog');
 draw.innerHTML='<img alt="" width="38" height="38" src="/fox-mask.svg"><span>Draw a team fortune</span>';
 slip.id='fortune';slip.setAttribute('aria-labelledby','fortune-title');
 slip.innerHTML=`<div class="paper-slip">
 <button type="button" class="fold" aria-label="Close fortune">×</button>
 <div class="slip-id">GENESIS 1.0 &nbsp; ／ &nbsp; <span></span></div>
 <img src="/fox-mask.svg" alt="" width="84" height="84">
 <div aria-live="polite" aria-atomic="true"><h2 id="fortune-title"></h2><p class="saying"></p><p class="hint"></p></div>
 <div class="slip-actions"><a hidden download>Save slip</a><button type="button">Draw again</button></div>
 </div>`;
 pool.append(draw);document.body.append(slip);
 const [fold,save,again]=slip.querySelectorAll('button,a');
 let order=[],current=-1;
 function pick(){
  if(!order.length){
   order=wishes.map((_,i)=>i);
   for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[order[j],order[i]]=[order[i],order[j]];
   }
   if(order.at(-1)===current)order.reverse();
  }
  current=order.pop();
  const [name,line,todo]=wishes[current];
  slip.querySelector('.slip-id span').textContent='No. '+String(current+1).padStart(2,'0');
  slip.querySelector('h2').textContent=name;
  slip.querySelector('.saying').textContent=line;
  slip.querySelector('.hint').textContent=todo;
  if(!slip.open)slip.showModal();
  slip.scrollTop=0;
  save.hidden=true;preparePrint();
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   slip.firstElementChild.animate?.([{opacity:.2,transform:'translateY(-18px)',clipPath:'inset(0 0 75% 0)'},{opacity:1,transform:'none',clipPath:'inset(0)'}],
    {duration:510,easing:'cubic-bezier(.19,.8,.2,1)'});
  }
 }
 draw.onclick=again.onclick=pick;
 fold.onclick=()=>slip.close();
 slip.onclick=e=>{if(e.target===slip)slip.close()};
 // Prepare a real download link before input, including on touch devices.
 let url;
 function release(){
  if(url)URL.revokeObjectURL(url);
  url=null;save.removeAttribute('href');save.hidden=true;
 }
 slip.addEventListener('close',release);
 async function preparePrint(){
  release();
  const i=current,[name,line,hint]=wishes[i],fox=slip.querySelector('img');
  const paper=document.createElement('canvas');paper.width=960;paper.height=1280;
  const g=paper.getContext('2d');
  if(!g)return;
  await Promise.allSettled([document.fonts.ready,fox.decode()]);
  g.fillStyle='#fff3db';g.fillRect(0,0,960,1280);
  g.strokeStyle='#ae4436';g.lineWidth=3;
  for(const j of [36,46])g.strokeRect(j,j,960-2*j,1280-2*j);
  g.textAlign='center';g.fillStyle='#8a2d28';g.font='700 29px DM,sans-serif';
  g.fillText('GENESIS 1.0     ／     No. '+String(i+1).padStart(2,'0'),480,145);
  if(fox.naturalWidth)g.drawImage(fox,356,194,248,248);
  g.font='400 132px Title,serif';g.fillText(name,480,598,810);
  const paragraph=(text,y,step)=>{
   let row='';
   for(const word of text.split(' ')){
    if(g.measureText(row+' '+word).width>732){g.fillText(row,480,y);row='';y+=step}
    row+=(row?' ':'')+word;
   }
   g.fillText(row,480,y);
  };
  g.fillStyle='#33212b';g.font='italic 51px Title,serif';paragraph(line,713,58);
  g.font='400 35px DM,sans-serif';paragraph(hint,910,51);
  g.fillStyle='#8a2d28';g.font='700 25px DM,sans-serif';
  g.fillText('GAT, BENGALURU     ·     '+document.querySelector('#timeline [data-date]').textContent.toUpperCase(),480,1171);
  paper.toBlob(blob=>{
   if(!blob||i!==current||!slip.open)return;
   url=URL.createObjectURL(blob);
   save.href=url;save.download='GENESIS-'+name+'.png';save.hidden=false;
  },'image/png');
 }
})();

// A wandering blossom follows the current curtain and dissolves into sparks
// along its path when a domain opens. The normal tabs stay fully accessible.
(()=>{
 const shop=document.querySelector('#noren');if(!shop)return;
 const root=document.documentElement,quiet=matchMedia('(prefers-reduced-motion:reduce)');
 const flower=document.createElement('span');
 flower.className='spirit';flower.ariaHidden='true';
 flower.innerHTML='<svg viewBox="-24 -24 48 48">'+Array.from({length:5},(_,i)=>
  '<path transform="rotate('+72*i+')" d="M0 -3Q-13 -12 -3 -21L0 -17L3 -21Q13 -12 0 -3" fill="#fff2e5" stroke="#d6a3ed" stroke-width="1.4"/>').join('')+'<circle r="3" fill="#ffe3ae"/></svg>';
 shop.append(flower);
 const curtains=Array.from(shop.querySelectorAll('button'));
 const tabs=Array.from(document.querySelectorAll('#domains [role=tab]'));
 function guide(i){
  if(i<0)i=0;
  flower.style.left=(16.67+i*33.33)+'%';
 }
 for(const [i,b] of curtains.entries()){
  b.addEventListener('pointerenter',()=>guide(i));
  b.addEventListener('focus',()=>guide(i));
 }
 shop.addEventListener('pointerleave',()=>guide(tabs.findIndex(b=>b.getAttribute('aria-selected')==='true')));
 function arc(i){
  if(i<0)return;guide(i);
  if(quiet.matches||!flower.animate||root.classList.contains('paused'))return;
  const source=curtains[i].getBoundingClientRect(),target=tabs[i].getBoundingClientRect();
  const zone=shop.parentElement,box=zone.getBoundingClientRect();
  const x=source.left+source.width/2-box.left,y=source.bottom-box.top;
  const dx=target.right-box.left-x-12,dy=target.top+target.height/2-box.top-y;
  const lift=Math.min(103,source.height*.31);
  for(let j=0;j<9;j++){
   const mote=document.createElement('span');
   mote.className='spark'+(j===0?' lead':'');mote.ariaHidden='true';
   mote.style.left=x+'px';mote.style.top=y+'px';
   zone.append(mote);
   const wobble=Math.sin(j*4)*13;
   const frames=Array.from({length:16},(_,k)=>{
    const f=k/15,v=Math.sin(f*Math.PI);
    const px=dx*f+wobble*v,py=dy*f-v*lift+wobble*v;
    return {transform:'translate('+px+'px,'+py+'px) scale('+(.65+.5*v)+')',opacity:k===15?0:j===0?1:.76*v};
   });
   const a=mote.animate(frames,{duration:690,delay:j*30,fill:'both',easing:'cubic-bezier(.37,.02,.18,1)'});
   a.onfinish=a.oncancel=()=>mote.remove();
  }
 }
 for(const [i,b] of tabs.entries()){
  b.addEventListener('click',()=>arc(i));
  b.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))arc(tabs.indexOf(document.activeElement));
  });
 }
 guide(0);
})();
