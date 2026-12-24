// Large multipart requests go straight to private storage, then through the normal desk validation.
async function sendLargeForm(op, form) {
  const fields = {}, files = [];
  for (const [field, value] of form) {
    if (value instanceof File) files.push({field, name:value.name, size:value.size, type:value.type});
    else fields[field] = value;
  }
  const send = payload => fetch('/api/desk', {method:'POST', cache:'no-store',
    headers:{'X-Genesis':'desk','Content-Type':'application/json'}, body:JSON.stringify(payload)});
  const prepared = await send({transfer:'prepare', op, fields, files});
  if (!prepared.ok) return prepared;
  const tickets = await prepared.json();
  for (const [i, ticket] of tickets.entries()) {
    const upload = new FormData();
    for (const [key, value] of Object.entries(ticket.form.fields)) upload.append(key, value);
    upload.append('file', form.get(files[i].field));
    const result = await fetch(ticket.form.url, {method:'POST', body:upload, credentials:'omit', referrerPolicy:'no-referrer'});
    if (!result.ok) throw Error('File upload failed. Please retry.');
    files[i].key = ticket.key;
  }
  return send({transfer:'finish', op, fields, files});
}
