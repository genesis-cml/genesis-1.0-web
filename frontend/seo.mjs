import {writeFile,readFile} from 'node:fs/promises';
import path from 'node:path';

const pages={
 index:{slug:'/',title:'GENESIS 1.0 | National Hackathon at GAT Bengaluru',description:'Join GENESIS 1.0 on 13–14 March 2027 at Global Academy of Technology, Bengaluru. Build for 24 hours across three domains and compete for ₹60,000 in prizes.'},
 register:{slug:'/register',title:'Team registration | GENESIS 1.0 at GAT Bengaluru',description:'Register your team of 2–4 students for GENESIS 1.0 in Bengaluru. Choose a domain, add your teammates and review the demo payment step.'}
};

export async function searchFiles(out,{origin,environment=process.env.VERCEL_ENV}={}){
 // The branch URL survives new preview commits. Respect explicit CLI origins.
 if(environment==='preview' && /^[a-z0-9-]+\.vercel\.app$/.test(process.env.VERCEL_BRANCH_URL || '')){
  origin??='https://'+process.env.VERCEL_BRANCH_URL;
 }
 origin??=JSON.parse(await readFile(new URL('./site.json',import.meta.url),'utf8')).origin;
 if(!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(origin))throw Error('Invalid site origin');
 const configured=origin!=='https://your-event.vercel.app';
 const publish=configured && environment==='production';
 if(!configured)origin='http://127.0.0.1:8787';
 const siteMap=Object.values(pages).map(p=>'  <url><loc>'+origin+p.slug+'</loc></url>').join('\n');
 await writeFile(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+(publish?siteMap+'\n':'')+'</urlset>\n');
 await writeFile(path.join(out,'robots.txt'),'User-agent: *\n'+(publish?'Allow: /\nDisallow: /api/\nDisallow: /auth/\nSitemap: '+origin+'/sitemap.xml\n':'Disallow: /\n'));
 return (html,dest)=>{
  const p=pages[dest];
  const tags=[];
  html=html.replace(/<link rel="icon"[^>]*>/g,'');
  for(const n of [16,32,48,64,192])tags.push(`<link rel="icon" sizes="${n}x${n}" type="image/png" href="/genesis-tab-${n}.png?v=4">`);
  tags.push(`<script>(()=>{
 const root=document.documentElement;
 const icons=document.querySelectorAll('link[rel="icon"]');
 function syncIcons(){
  const prefix=root.dataset.theme==='light'?'genesis-day-':'genesis-tab-';
  icons.forEach(icon=>{
   const size=icon.getAttribute('sizes').split('x')[0];
   const href="/"+prefix+size+".png?v=4";
   if(icon.getAttribute('href')!==href)icon.setAttribute('href',href);
  });
 }
 syncIcons();
 new MutationObserver(syncIcons).observe(root,{attributes:true,attributeFilter:['data-theme']});
})();</script>`);
  if(!html.includes('rel="apple-touch-icon"'))tags.push('<link rel="apple-touch-icon" href="/genesis-tab-192.png">');
  if(!html.includes('name="robots"'))tags.push('<meta name="robots" content="'+(p&&publish?'index,follow,max-image-preview:large':'noindex,nofollow,noarchive')+'">');
  if(p){
   const url=origin+p.slug,image=origin+'/lakeside.webp';
   html=html.replace(/<title>.*?<\/title>/,'<title>'+p.title+'</title>').replace(/<meta name="description".*?>/,'');
   tags.push('<meta name="description" content="'+p.description+'">','<link rel="canonical" href="'+url+'">');
   const social={'og:type':'website','og:site_name':'GENESIS 1.0','og:locale':'en_IN','og:url':url,'og:title':p.title,'og:description':p.description,'og:image':image,'og:image:alt':'Cherry blossoms and an illuminated train beside a moonlit lake','twitter:card':'summary_large_image','twitter:title':p.title,'twitter:description':p.description,'twitter:image':image};
   for(const [key,value] of Object.entries(social))tags.push('<meta '+(key.startsWith('og:')?'property':'name')+'="'+key+'" content="'+value+'">');
   if(dest==='index'){
    const event={
     '@context':'https://schema.org','@type':'Event',name:'GENESIS 1.0',description:p.description,
     url,image:[image],startDate:'2027-03-13',endDate:'2027-03-14',
     eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
     location:{'@type':'Place',name:'Global Academy of Technology',address:{'@type':'PostalAddress',streetAddress:'Ideal Homes Township, RR Nagar',addressLocality:'Bengaluru',addressRegion:'Karnataka',postalCode:'560098',addressCountry:'IN'}},
     organizer:{'@type':'Organization',name:'Department of CSE (AI & ML), Global Academy of Technology'}
    };
    tags.push('<script type="application/ld+json">'+JSON.stringify(event)+'</script>');
   }
  }
  return html.replace('</head>',tags.join('\n')+'\n</head>');
 };
}
