import {mkdir,readFile,readdir,rename,rm,stat,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import type {Database} from '../models/types.js';
import {guardStorage} from './storageQuota.js';

// Local development only. No network client or credentials.
export function localStorage(db:Database,root:string){
  function file(key:string){
    if(!key.split('/').every(part=>/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/.test(part)))throw Error('Invalid local object key');
    return join(root,key);
  }
  function missing(e:unknown){
    if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;
    return null;
  }
  return guardStorage(db,{
    async put(key,data){
      const path=file(key),tmp=path+'.'+crypto.randomUUID()+'.tmp';
      await mkdir(dirname(path),{recursive:true,mode:0o700});
      try{
        await writeFile(tmp,data instanceof Uint8Array?data:new Uint8Array(data),{flag:'wx',mode:0o600});
        await rename(tmp,path);
      }finally{await rm(tmp,{force:true})}
      return {size:data.byteLength};
    },
    async get(key){
      const data=await readFile(file(key)).catch(missing);
      if(!data)return null;
      return {size:data.length,get body(){return new Response(new Uint8Array(data)).body!},
        async arrayBuffer(){return data.buffer.slice(data.byteOffset,data.byteOffset+data.length) as ArrayBuffer}};
    },
    async head(key){
      const info=await stat(file(key)).catch(missing);
      return info?{size:info.size}:null;
    },
    async list({limit}){
      const entries=await readdir(root,{recursive:true,withFileTypes:true}).catch(missing);
      return {objects:(entries??[]).filter(entry=>entry.isFile()).slice(0,limit).map(entry=>entry.name)};
    },
    async delete(key){await rm(file(key),{force:true})}
  });
}
