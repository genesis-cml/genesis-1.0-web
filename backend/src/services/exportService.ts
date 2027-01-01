import {strToU8,zipSync} from 'fflate';
import type {Row} from '../models/types.js';

export type ExportKind='registrations'|'transactions'|'partners';

// Every cell is an inline string, never a formula. This also preserves leading
// zeroes in UTRs, phone numbers and identifiers. No macros or external links.
const esc=(x:unknown)=>String(x??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')
 .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const date=(ms:number)=>ms?new Date(ms+19800000).toISOString().slice(0,19).replace('T',' '):'';

const stageLabel=(stage:string)=>stage==='confirmed'?'Confirmed':stage==='submitted'?'Submitted for review':'Awaiting proof';

export function workbook(kind:ExportKind|boolean,items:Row[]){
 const mode:ExportKind=typeof kind==='boolean'?(kind?'partners':'registrations'):kind;
 const rows:unknown[][]=
  mode==='partners'?[
   ['Reference','Received (IST)','Organisation','Contact','Email','Phone','Interest','Contribution','Message'],
   ...items.map(a=>[a.id.slice(0,10).toUpperCase(),date(a.created),a.org,a.name,a.email,a.phone,a.interest,a.offer,a.message])
  ]:mode==='transactions'?[
   ['Reference','Team','Domain','Team lead','Lead email','Lead mobile','Fee (INR)','Payment status','UTR / RRN','Receipt uploaded','Submitted (IST)','Confirmed (IST)'],
   ...items.map(a=>{
    const lead=(a.people&&a.people[0])||{};
    return [a.id.slice(0,10).toUpperCase(),a.name,a.domain,lead.name??'',lead.email??'',lead.phone??'','1000',
     stageLabel(a.stage),a.reference??'',a.hasReceipt?'Yes':'No',date(a.submitted),date(a.confirmed)];
   })
  ]:[
   ['Reference','Registered (IST)','Team','Domain','Stage','Role','Full name','Email','Mobile','College','Demo fee (INR)','Demo UTR / RRN','Submitted (IST)','Confirmed (IST)','Email status'],
   ...items.flatMap(a=>a.people.map((p:Row,i:number)=>[a.id.slice(0,10).toUpperCase(),date(a.created),a.name,a.domain,a.stage,
    i?'Member '+(i+1):'Lead',p.name,p.email,p.phone,p.college,i?'':'1000',i?'':a.reference,date(a.submitted),date(a.confirmed),p.delivery]))
  ];
 const sheetName=mode==='partners'?'Partners':mode==='transactions'?'Transactions':'Registrations';
 const xml=(s:string)=>strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s);
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const relations=(t:string,path:string)=>xml(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${t}" Target="${path}"/></Relationships>`);
 const end=String.fromCharCode(64+rows[0].length)+rows.length;
 const grid=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>
  '<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>').join('')+'</row>').join('');
 const bin=zipSync({
  '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
  '_rels/.rels':relations('officeDocument','xl/workbook.xml'),
  'xl/workbook.xml':xml(`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets></workbook>`),
  'xl/_rels/workbook.xml.rels':relations('worksheet','worksheets/sheet1.xml'),
  'xl/worksheets/sheet1.xml':xml(`<worksheet xmlns="${ns}"><dimension ref="A1:${end}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${rows[0].length}" width="26" customWidth="1"/></cols><sheetData>${grid}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`)
 },{level:0});
 return new Response(new Uint8Array(bin),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'Content-Disposition':'attachment; filename="GENESIS-'+mode+'.xlsx"'}});
}
