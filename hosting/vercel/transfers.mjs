import {createHmac, randomUUID} from 'node:crypto';
import {serve} from '../../lib/event.ts';

const fail = (text, status=400) => {throw Response.json({error:text}, {status});};
export async function transfer(request, input, env, user) {
  const {files, fields, op} = input;
  if (!['prepare','finish'].includes(input.transfer) || !['apply','submit'].includes(op) ||
      !Array.isArray(files) || !fields || typeof fields!=='object' ||
      Object.values(fields).some(value => typeof value !== 'string')) fail('Invalid file transfer.');
  const apply = op==='apply';
  let subject;
  if (apply) {
    if (!user?.userId) fail('Sign in to register.',401);
    subject=user.userId;
    if (files.length<2 || files.length>4) fail('Choose an ID for each team member.');
  } else {
    if (files.length!==1) fail('Choose one presentation.');
    const team = await serve(new Request(request.url,{method:'POST',headers:{'X-Genesis':'desk','Content-Type':'application/json'},
      body:JSON.stringify({op:'team',code:fields.code})}),env,user,env.GENESIS_OWNER);
    if (!team.ok) return team;
    const record = await team.json();
    if (!record.uploads) fail('Presentation uploads are closed.',403);
    subject=record.id;
  }
  const scope = createHmac('sha256',process.env.AUTH_SECRET).update(op+'\0'+subject).digest('hex');
  const prefix='transfers/'+scope+'/';
  for (const [i,file] of files.entries()) {
    if (!file || file.field!==(apply?'id'+i:'file') || !Number.isSafeInteger(file.size) || file.size<=0 ||
        file.size>(apply?2:15)*1048576 || typeof file.name!=='string' || file.name.length>255 ||
        !(apply?/\.pdf$/i:/\.pptx?$/i).test(file.name)) fail('Invalid file or size.');
    if (input.transfer==='finish' && !(typeof file.key==='string' && file.key.startsWith(prefix) &&
        /^[a-f\d-]{36}$/.test(file.key.slice(prefix.length)))) fail('Invalid upload reference.');
  }
  if (input.transfer==='prepare') {
    const tickets=await Promise.all(files.map(async file=>{
      const key=prefix+randomUUID();
      return {key,form:await env.BUCKET.uploadForm(key,file.size)};
    }));
    return Response.json(tickets);
  }
  const form=new FormData();
  for (const [name,value] of Object.entries(fields)) form.set(name,value);
  form.set('op',op);
  try {
    for (const file of files) {
      const object=await env.BUCKET.get(file.key);
      if (!object || object.size!==file.size) fail('File transfer incomplete. Please retry.');
      form.set(file.field,new Blob([await object.arrayBuffer()]),file.name);
    }
    return await serve(new Request(request.url,{method:'POST',headers:{'X-Genesis':'desk'},body:form}),env,user,env.GENESIS_OWNER);
  } finally {
    await Promise.allSettled(files.map(file=>env.BUCKET.delete(file.key)));
  }
}
