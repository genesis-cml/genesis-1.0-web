// One read-only probe per run. The exit status can feed a hosted monitor.
const url=new URL(process.argv[2]);
if(!['127.0.0.1','localhost'].includes(url.hostname)&&url.protocol!=='https:')throw Error('Use an HTTPS origin');
const check=async(path,op=null)=>{
 const start=Date.now();
 const res=await fetch(new URL(path,url),{signal:AbortSignal.timeout(9000),redirect:'error',...(op?{method:'POST',headers:{'content-type':'application/json','x-genesis':'desk'},body:JSON.stringify({op})}:{})});
 if(!res.ok)throw Error('Unavailable '+path+' '+res.status);
 const data=await res.json();
 if(op?!Number.isInteger(data.left)||!Number.isFinite(data.serverTime):!data.ok)throw Error('Incomplete response');
 console.log(new Date().toISOString(),path,Date.now()-start,'ms');
};
try{await Promise.all([check('/api/health'),check('/api/desk','spots')])}
catch{console.error('Event check failed. Check worker logs, bindings and available capacity.');process.exitCode=1}
