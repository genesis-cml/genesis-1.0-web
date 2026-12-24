import {S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand} from '@aws-sdk/client-s3';
import {createPresignedPost} from '@aws-sdk/s3-presigned-post';
import {getSignedUrl} from '@aws-sdk/s3-request-presigner';

export function storage(bucket, region) {
  const client = new S3Client({region, credentials:{
    accessKeyId:process.env.GENESIS_S3_ACCESS_KEY_ID, secretAccessKey:process.env.GENESIS_S3_SECRET_ACCESS_KEY,
  }});
  const object = key => ({Bucket:bucket, Key:key});
  return {
    async put(key, data, options) {
      await client.send(new PutObjectCommand({...object(key), Body:new Uint8Array(data), ContentType:options?.httpMetadata?.contentType}));
    },
    async get(key) {
      try {
        const res = await client.send(new GetObjectCommand(object(key)));
        return {
          get body() { return res.Body.transformToWebStream(); },
          async arrayBuffer() { const bytes = await res.Body.transformToByteArray(); return bytes; },
          size:res.ContentLength, httpMetadata:{contentType:res.ContentType},
        };
      } catch (err) { if (err.name === 'NoSuchKey') return null; throw err; }
    },
    delete: key => client.send(new DeleteObjectCommand(object(key))),
    uploadForm: (key, bytes) => createPresignedPost(client, {...object(key), Expires:300, Conditions:[['content-length-range',bytes,bytes]]}),
    downloadUrl: key => getSignedUrl(client, new GetObjectCommand(object(key)), {expiresIn:120}),
  };
}
