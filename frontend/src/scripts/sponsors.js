// Add confirmed logos here. Keep their files in public/sponsors/.
// Example entry: {name: 'Organisation', logo: 'mark.svg', url: 'https://example.org'}
// An optional darkLogo filename supplies a light version for the dark theme.
(()=>{
 const sponsors=[
 ];
 const row=document.querySelector('#sponsor-marks');
 if(!row||!sponsors.length)return;
 const source=file=>'/sponsors/'+encodeURIComponent(file);
 for(const partner of sponsors){
  const node=document.createElement(partner.url?'a':'span');
  if(partner.url){node.href=partner.url;node.target='_blank';node.rel='noopener noreferrer'}
  const image=new Image();
  image.alt=partner.name;image.src=source(partner.logo);image.decoding='async';
  node.append(image);
  if(partner.darkLogo){
   image.className='day-only';
   const alternative=image.cloneNode();alternative.src=source(partner.darkLogo);
   alternative.className='night-only';node.append(alternative);
  }
  row.append(node);
 }
 row.hidden=false;
 document.querySelector('#sponsor-note').hidden=true;
})();
