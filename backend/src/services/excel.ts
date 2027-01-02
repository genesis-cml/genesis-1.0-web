import {strToU8,zipSync} from 'fflate';

// A small OOXML writer for the organiser exports. User-supplied strings always
// go through literal(). Only internal, fixed report templates call formula().
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xml=(s:string)=>strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s);
const esc=(v:string)=>v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'')
 .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function col(n:number){
 let s='';
 for(let i=n+1;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;
 return s;
}
const ink='23203E',purple='564681',teal='13655F',white='FFFFFF',pale='F4F5FA',plum='EFEAFA',mint='E0F5EC',gold='FFF1CE',rose='FFE4DF',blue='E4EDFF';
const fonts=[
 [11,'292840',false],[11,white,true],[16,white,true],[10,'524E69',false],
 [11,teal,true],[11,'784700',true],[11,'234D93',true],[11,'942D29',true],
 [11,purple,true],[18,ink,true],[10,purple,true],[11,ink,true]
] as const;
const colors=[ink,purple,teal,white,pale,plum,mint,gold,rose,blue,'37466E'];
const fills=['none','gray125'].map(p=>'<fill><patternFill patternType="'+p+'"/></fill>').concat(colors.map(c=>
 '<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>'));
const formats=['dd mmm yyyy, hh:mm','#,##0','0.0%','"₹"#,##0'];
const xfs:string[]=[];
function style(font:number,bg:string,align='left',fmt=0){
 const fill=colors.indexOf(bg)+2;
 const xf='<xf numFmtId="'+fmt+'" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center" wrapText="1" indent="'+(align==='center'?0:1)+'"/></xf>';
 xfs.push(xf);
 return xfs.length-1;
}
xfs.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
export const st={
 title:style(2,ink),subtitle:style(3,plum),band:style(1,purple),teal:style(1,teal),navy:style(1,'37466E'),
 head:style(1,ink),money:style(1,ink,'right',167),total:style(1,ink,'right',165),
 ratio:style(1,ink,'right',166),note:style(3,pale),label:style(10,plum,'center'),
 big:style(9,pale,'center',165),bigMoney:style(9,pale,'center',167),bigRate:style(9,pale,'center',166),
 good:style(4,mint,'center'),wait:style(5,gold,'center'),review:style(6,blue,'center'),alert:style(7,rose,'center')
};
export const stripe=[white,pale].map(bg=>({
 text:style(0,bg),bold:style(11,bg),date:style(0,bg,'left',164),number:style(0,bg,'right',165),
 amount:style(0,bg,'right',167),percent:style(8,bg,'right',166),ref:style(8,bg)
}));
function styles(){
 const face=fonts.map(([size,color,bold])=>'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Calibri"/></font>');
 return xml('<styleSheet xmlns="'+ns+'"><numFmts count="'+formats.length+'">'+formats.map((f,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+esc(f)+'"/>').join('')+
 '</numFmts><fonts count="'+face.length+'">'+face.join('')+'</fonts><fills count="'+fills.length+'">'+fills.join('')+
 '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
 '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
 '<cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
}
type Cell={v:string|number,s:number,span:number,f?:string};
export const literal=(v:unknown,s:number,span=1):Cell=>({v:typeof v==='number'&&Number.isFinite(v)?v:String(v??''),s,span});
export const formula=(f:string,v:number,s:number,span=1):Cell=>({f,v,s,span});
export class Sheet{
 rows:string[]=[];
 merges:string[]=[];
 name:string;
 widths:number[];
 color:string;
 freeze:number;
 filter='';
 constructor(name:string,widths:number[],color:string,freeze=0){
  this.name=name;this.widths=widths;this.color=color;this.freeze=freeze;
 }
 row(ht:number,cells:Cell[]){
  const r=this.rows.length+1;
  let j=0,body='';
  for(const {v,s,span,f} of cells){
   const ref=col(j)+r;
   if(span>1)this.merges.push(ref+':'+col(j+span-1)+r);
   j+=span;
   const tag='<c r="'+ref+'" s="'+s+'"';
   if(typeof v==='number')body+=tag+'>'+(f?'<f>'+esc(f)+'</f>':'')+'<v>'+v+'</v></c>';
   else if(v==='')body+=tag+'/>';
   else body+=tag+' t="inlineStr"><is><t xml:space="preserve">'+esc(v.replace(/_x[0-9a-f]{4}_/gi,m=>'_x005F_'+m.slice(1)))+'</t></is></c>';
  }
  if(j>this.widths.length)throw Error('Invalid report width');
  this.rows.push('<row r="'+r+'" ht="'+ht+'" customHeight="1">'+body+'</row>');
 }
 bytes(){
  const last=col(this.widths.length-1)+this.rows.length;
  const pane=this.freeze?'<pane xSplit="1" ySplit="'+this.freeze+'" topLeftCell="B'+(this.freeze+1)+'" activePane="bottomRight" state="frozen"/>':'';
  const cols=this.widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
  const merges=this.merges.length?'<mergeCells count="'+this.merges.length+'">'+this.merges.map(x=>'<mergeCell ref="'+x+'"/>').join('')+'</mergeCells>':'';
  return xml('<worksheet xmlns="'+ns+'"><sheetPr><tabColor rgb="FF'+this.color+'"/><pageSetUpPr fitToPage="1"/></sheetPr>'+
   '<dimension ref="A1:'+last+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="90">'+pane+
   '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>'+cols+'</cols><sheetData>'+this.rows.join('')+'</sheetData>'+
   (this.filter?'<autoFilter ref="'+this.filter+'"/>':'')+merges+
   '<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>'+
   '<pageSetup orientation="landscape" paperSize="9" fitToWidth="'+(this.widths.length>20?3:1)+'" fitToHeight="0"/></worksheet>');
 }
}
function relationships(entries:string[][]){
 return xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+entries.map(([t,path],i)=>
  '<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+t+'" Target="'+path+'"/>').join('')+'</Relationships>');
}
export function packageSheets(sheets:Sheet[],name:string){
 const files:Record<string,Uint8Array>={};
 const paths=sheets.map((_,i)=>'worksheets/sheet'+(i+1)+'.xml');
 const part=(path:string,type:string)=>'<Override PartName="/xl/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>';
 files['[Content_Types].xml']=xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
  part('workbook.xml','sheet.main')+part('styles.xml','styles')+paths.map(x=>part(x,'worksheet')).join('')+'</Types>');
 files['_rels/.rels']=relationships([['officeDocument','xl/workbook.xml']]);
 files['xl/workbook.xml']=xml('<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+
  sheets.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+
  '</sheets><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1"/></workbook>');
 files['xl/_rels/workbook.xml.rels']=relationships([...paths.map(p=>['worksheet',p]),['styles','styles.xml']]);
 files['xl/styles.xml']=styles();
 sheets.forEach((s,i)=>{files['xl/'+paths[i]]=s.bytes()});
 return new Response(new Uint8Array(zipSync(files,{level:1})),{headers:{
  'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'Content-Disposition':'attachment; filename="GENESIS-'+name+'.xlsx"','Cache-Control':'private, no-store'
 }});
}
