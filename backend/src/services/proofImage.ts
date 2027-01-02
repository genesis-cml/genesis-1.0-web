import {inflateSync} from 'node:zlib';
import {fail} from './eventService.js';
import {limits} from './storageQuota.js';

const crcTable=Uint32Array.from({length:256},(_,i)=>{
 let x=i;
 for(let n=0;n<8;n++)x=(x>>>1)^((x&1)?0xedb88320:0);
 return x>>>0;
});
function crc(bytes:Uint8Array){
 let c=0xffffffff;
 for(let i=0;i<bytes.length;i++)c=(c>>>8)^crcTable[(c^bytes[i])&255];
 return (c^0xffffffff)>>>0;
}
const sizeOK=(w:number,h:number)=>w>0&&h>0&&w<=8192&&h<=8192&&w*h<=12_000_000;

function png(b:Buffer){
 if(b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')return false;
 const blocks:Buffer[]=[],rows:[number,number][]=[];
 let at=8,chunks=0,palette=false,indexed=false,ended=false,total=0;
 while(at+12<=b.length&&++chunks<=2048){
  const n=b.readUInt32BE(at),start=at+8,end=start+n;
  if(end+4>b.length||crc(b.subarray(at+4,end))!==b.readUInt32BE(end))return false;
  const kind=b.toString('latin1',at+4,start);
  if(!/^[A-Za-z]{4}$/.test(kind)||((chunks===1)!==(kind==='IHDR')))return false;
  at=end+4;
  if(kind==='IHDR'){
   if(n!==13)return false;
   const w=b.readUInt32BE(start),h=b.readUInt32BE(start+4),d=b[start+8],t=b[start+9],interlace=b[start+12];
   const channels=[1,0,3,1,2,0,4][t];
   indexed=t===3;
   if(!sizeOK(w,h)||!channels||![1,2,4,8,16].includes(d)||(d<8&&t!==0&&!indexed)||
      (indexed&&d===16)||b[start+10]||b[start+11]||interlace>1)return false;
   const passes=interlace?[[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]]:[[0,0,1,1]];
   for(const [x,y,dx,dy] of passes){
    if(w<=x||h<=y)continue;
    const stride=1+Math.ceil(Math.ceil((w-x)/dx)*channels*d/8),count=Math.ceil((h-y)/dy);
    rows.push([stride,count]);total+=stride*count;
   }
   if(total>24*1024*1024)return false;
  }else if(kind==='PLTE'){
   if(palette||blocks.length||!n||n>768||n%3)return false;
   palette=true;
  }else if(kind==='IDAT'){
   if(ended||(indexed&&!palette))return false;
   blocks.push(b.subarray(start,end));
  }else if(kind==='IEND'){
   if(n||at!==b.length||!blocks.length)return false;
   const data=inflateSync(Buffer.concat(blocks),{maxOutputLength:total});
   if(data.length!==total)return false;
   let p=0;
   for(const [stride,count] of rows)for(let i=0;i<count;i++,p+=stride)if(data[p]>4)return false;
   return true;
  }else{
   if(/^[A-Z]/.test(kind)||['acTL','fcTL','fdAT'].includes(kind))return false;
   if(blocks.length)ended=true;
  }
 }
 return false;
}

// Walk JPEG markers including byte stuffing, multiple progressive scans and
// restart markers. Only ordinary Huffman-coded 8-bit JPEGs are accepted.
function jpeg(b:Buffer){
 if(b[0]!==255||b[1]!==216)return false;
 let p=2,components=0,scans=0,quant=false,huffman=false,segments=0;
 while(p<b.length&&++segments<=2048){
  if(b[p++]!==255)return false;
  while(b[p]===255)p++;
  const marker=b[p++];
  if(marker===217)return p===b.length&&scans>0&&quant&&huffman;
  if(p+2>b.length)return false;
  const len=b.readUInt16BE(p),end=p+len;
  if(len<2||end>b.length)return false;
  if([192,193,194].includes(marker)){
   if(components||len<11||b[p+2]!==8||!sizeOK(b.readUInt16BE(p+5),b.readUInt16BE(p+3)))return false;
   components=b[p+7];
   if(![1,3,4].includes(components)||len!==8+components*3)return false;
  }else if(marker===219){
   if(len<67)return false;
   quant=true;
  }else if(marker===196){
   if(len<20)return false;
   huffman=true;
  }else if(marker===218){
   const count=b[p+2];
   if(!count||count>components||len!==6+count*2||++scans>128)return false;
   p=end;
   while(p<b.length){
    if(b[p]!==255){p++;continue}
    if(b[p+1]===0||(b[p+1]>=208&&b[p+1]<=215)){p+=2;continue}
    break;
   }
   if(p===end)return false;
   continue;
  }else if(marker!==221&&marker!==254&&(marker<224||marker>239))return false;
  p=end;
 }
 return false;
}

export async function validateProof(file:File){
 if(file.size>limits.image)fail('Choose an image up to 1.9 MB.',413);
 const isPng=file.type==='image/png'&&/\.png$/i.test(file.name);
 const isJpeg=file.type==='image/jpeg'&&/\.jpe?g$/i.test(file.name);
 if(file.size&& (isPng||isJpeg)){
  const data=Buffer.from(await file.arrayBuffer());
  try{if(isPng?png(data):jpeg(data))return file.type}catch{/* invalid or oversized compressed data */}
 }
 fail('Choose a complete JPG or PNG screenshot up to 1.9 MB. Resize large images and try again.');
}
