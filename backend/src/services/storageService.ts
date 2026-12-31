import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { access, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { Bucket, StoredObject } from '../models/types.js';

export interface R2Config {
  accountId?: string;
  bucket?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  localDir?: string;
}

/**
 * Creates a Cloudflare R2 storage adapter via the S3-compatible API,
 * falling back to local filesystem storage when R2 credentials are unset.
 */
export function createR2Storage(config: R2Config): { bucket: Bucket; mode: 'r2' | 'local' } {
  const { accountId, bucket, accessKeyId, secretAccessKey, localDir = path.resolve('.local-r2') } = config;

  if (accountId && bucket && accessKeyId && secretAccessKey) {
    const client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });

    const target = (key: string) => ({ Bucket: bucket, Key: key });

    return {
      mode: 'r2',
      bucket: {
        async put(key, data, options) {
          await client.send(new PutObjectCommand({
            ...target(key),
            Body: data instanceof Uint8Array ? data : new Uint8Array(data),
            ContentType: options?.httpMetadata?.contentType,
          }));
        },
        async get(key): Promise<StoredObject | null> {
          try {
            const res = await client.send(new GetObjectCommand(target(key)));
            if (!res.Body) return null;
            const bytes = await res.Body.transformToByteArray();
            return {
              get body() {
                return Readable.toWeb(Readable.from(bytes)) as ReadableStream<Uint8Array>;
              },
              async arrayBuffer() {
                return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
              },
              size: res.ContentLength,
              httpMetadata: { contentType: res.ContentType },
            };
          } catch (err: unknown) {
            if (err && typeof err === 'object' && 'name' in err && err.name === 'NoSuchKey') return null;
            throw err;
          }
        },
        async delete(key) {
          await client.send(new DeleteObjectCommand(target(key)));
        },
        downloadUrl(key) {
          return getSignedUrl(client, new GetObjectCommand(target(key)), { expiresIn: 120 });
        },
        uploadUrl(key, contentType) {
          return getSignedUrl(client, new PutObjectCommand({ ...target(key), ContentType: contentType }), { expiresIn: 300 });
        },
        async ping() {
          try {
            await client.send(new HeadBucketCommand({ Bucket: bucket }));
            return true;
          } catch {
            return false;
          }
        },
      },
    };
  }

  const resolveKey = (key: string) => {
    const resolved = path.resolve(localDir, key);
    if (!resolved.startsWith(localDir + path.sep)) throw new Error('Invalid storage key');
    return resolved;
  };

  return {
    mode: 'local',
    bucket: {
      async put(key, data, options) {
        const filePath = resolveKey(key);
        await mkdir(path.dirname(filePath), { recursive: true });
        const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
        await writeFile(filePath, bytes);
        if (options?.httpMetadata?.contentType) {
          await writeFile(filePath + '.meta.json', JSON.stringify({ contentType: options.httpMetadata.contentType }));
        }
      },
      async get(key): Promise<StoredObject | null> {
        const filePath = resolveKey(key);
        try {
          const [bytes, info] = await Promise.all([readFile(filePath), stat(filePath)]);
          let contentType: string | undefined;
          try {
            const meta = JSON.parse(await readFile(filePath + '.meta.json', 'utf8'));
            contentType = meta.contentType;
          } catch {}
          return {
            get body() {
              return Readable.toWeb(Readable.from(bytes)) as ReadableStream<Uint8Array>;
            },
            async arrayBuffer() {
              return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
            },
            size: info.size,
            httpMetadata: { contentType },
          };
        } catch {
          return null;
        }
      },
      async delete(key) {
        const filePath = resolveKey(key);
        await rm(filePath, { force: true });
        await rm(filePath + '.meta.json', { force: true });
      },
      async ping() {
        try {
          await mkdir(localDir, { recursive: true });
          await access(localDir);
          return true;
        } catch {
          return false;
        }
      },
    },
  };
}
