import type { Context } from 'hono';
import { resolveUser, type GoogleAuthConfig } from '../services/authService.js';
import type { Bucket, Database, EventEnv } from '../models/types.js';
import { checkAuthOrigin } from '../middleware/security.js';

const CHUNK_SIZE = 1048576; // 1 MB

function sig(a: Uint8Array, b: number[], start = 0) {
  return b.every((n, i) => a[i + start] === n);
}

function validatePptBuffer(buf: Uint8Array, filename: string): string | null {
  if (!buf.byteLength || buf.byteLength > 15 * 1048576) return null;
  const head = buf.subarray(0, 16);
  if (/\.ppt$/i.test(filename) && sig(head, [208, 207, 17, 224, 161, 177, 26, 225])) {
    return 'application/vnd.ms-powerpoint';
  }
  if (/\.pptx$/i.test(filename) && sig(head, [80, 75, 3, 4])) {
    const tail = new TextDecoder('latin1').decode(buf.subarray(Math.max(0, buf.byteLength - 1048576)));
    if (
      tail.includes('ppt/presentation.xml') &&
      tail.includes('[Content_Types].xml') &&
      !tail.includes('vbaProject.bin')
    ) {
      return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    }
  }
  return null;
}

export function createUploadController(
  db: Database,
  bucket: Bucket,
  env: EventEnv,
  authConfig: GoogleAuthConfig
) {
  async function resolveTeamForUpload(c: Context) {
    const user = await resolveUser(c, authConfig, db);
    const email = user?.email?.trim().toLowerCase() || '';
    if (!user?.userId || !email) return null;
    const enc = new TextEncoder().encode(`inbox:${env.GENESIS_APPLICATION_KEY}:${email}`);
    const hashBuf = await crypto.subtle.digest('SHA-256', enc);
    const rec = Array.from(new Uint8Array(hashBuf), (n) => n.toString(16).padStart(2, '0')).join('');
    const inbox = await db
      .prepare(
        'SELECT a.teamId FROM pass_inbox i JOIN applications a ON a.id=i.registration WHERE i.recipient=? ORDER BY a.created DESC'
      )
      .bind(rec)
      .first<{ teamId: string | null }>();
    if (!inbox?.teamId) return null;
    return db
      .prepare('SELECT id, uploads, file FROM teams WHERE id=?')
      .bind(inbox.teamId)
      .first<{ id: string; uploads: number; file: string | null }>();
  }

  return {
    async init(c: Context) {
      if (!checkAuthOrigin(c.req.raw, authConfig.origin)) {
        return c.json({ error: 'Invalid request origin.' }, 403);
      }
      const team = await resolveTeamForUpload(c);
      if (!team) return c.json({ error: 'Sign in with your verified team account.' }, 401);
      if (!team.uploads) return c.json({ error: 'Uploads are closed for this team.' }, 403);

      const body = (await c.req.json().catch(() => null)) as {
        fingerprint?: string;
        filename?: string;
        size?: number;
        totalChunks?: number;
      } | null;
      const fingerprint =
        typeof body?.fingerprint === 'string' && /^[a-f0-9]{16,64}$/.test(body.fingerprint)
          ? body.fingerprint
          : '';
      const filename = typeof body?.filename === 'string' ? body.filename.trim().slice(0, 255) : '';
      const size = Number(body?.size);
      const totalChunks = Number(body?.totalChunks);
      if (
        !fingerprint ||
        !/\.(ppt|pptx)$/i.test(filename) ||
        !Number.isSafeInteger(size) ||
        size <= 0 ||
        size > 15 * 1048576 ||
        !Number.isSafeInteger(totalChunks) ||
        totalChunks < 1 ||
        totalChunks > 16
      ) {
        return c.json({ error: 'Choose a valid PPT or PPTX file up to 15 MB.' }, 400);
      }

      const metaKey = `uploads/${team.id}/${fingerprint}/meta.json`;
      const existingObj = await bucket.get(metaKey);
      let uploadedChunks: number[] = [];

      if (existingObj) {
        try {
          const meta = JSON.parse(new TextDecoder().decode(await existingObj.arrayBuffer())) as {
            filename: string;
            size: number;
            totalChunks: number;
            chunks: number[];
          };
          if (meta.size === size && meta.totalChunks === totalChunks && meta.filename === filename) {
            uploadedChunks = Array.isArray(meta.chunks) ? meta.chunks : [];
          }
        } catch {}
      }

      if (!uploadedChunks.length) {
        await bucket.put(
          metaKey,
          new TextEncoder().encode(JSON.stringify({ filename, size, totalChunks, chunks: [] })),
          { httpMetadata: { contentType: 'application/json' } }
        );
      }

      return c.json({ uploadId: fingerprint, chunkSize: CHUNK_SIZE, uploadedChunks });
    },

    async chunk(c: Context) {
      if (!checkAuthOrigin(c.req.raw, authConfig.origin)) {
        return c.json({ error: 'Invalid request origin.' }, 403);
      }
      const team = await resolveTeamForUpload(c);
      if (!team) return c.json({ error: 'Sign in with your verified team account.' }, 401);
      if (!team.uploads) return c.json({ error: 'Uploads are closed for this team.' }, 403);

      const uploadId = c.req.header('x-upload-id') || '';
      const index = Number(c.req.header('x-chunk-index'));
      if (!/^[a-f0-9]{16,64}$/.test(uploadId) || !Number.isSafeInteger(index) || index < 0 || index >= 16) {
        return c.json({ error: 'Invalid chunk metadata.' }, 400);
      }

      const metaKey = `uploads/${team.id}/${uploadId}/meta.json`;
      const metaObj = await bucket.get(metaKey);
      if (!metaObj) return c.json({ error: 'Upload session expired. Please retry.' }, 404);
      const meta = JSON.parse(new TextDecoder().decode(await metaObj.arrayBuffer())) as {
        filename: string;
        size: number;
        totalChunks: number;
        chunks: number[];
      };
      if (index >= meta.totalChunks) return c.json({ error: 'Invalid chunk index.' }, 400);

      const bytes = new Uint8Array(await c.req.raw.arrayBuffer());
      if (!bytes.byteLength || bytes.byteLength > CHUNK_SIZE + 1024) {
        return c.json({ error: 'Invalid chunk size.' }, 400);
      }

      await bucket.put(`uploads/${team.id}/${uploadId}/part-${index}`, bytes, {
        httpMetadata: { contentType: 'application/octet-stream' },
      });
      if (!meta.chunks.includes(index)) {
        meta.chunks.push(index);
        meta.chunks.sort((a, b) => a - b);
        await bucket.put(metaKey, new TextEncoder().encode(JSON.stringify(meta)), {
          httpMetadata: { contentType: 'application/json' },
        });
      }
      return c.json({
        saved: true,
        index,
        uploadedCount: meta.chunks.length,
        totalChunks: meta.totalChunks,
      });
    },

    async complete(c: Context) {
      if (!checkAuthOrigin(c.req.raw, authConfig.origin)) {
        return c.json({ error: 'Invalid request origin.' }, 403);
      }
      const team = await resolveTeamForUpload(c);
      if (!team) return c.json({ error: 'Sign in with your verified team account.' }, 401);
      if (!team.uploads) return c.json({ error: 'Uploads are closed for this team.' }, 403);

      const body = (await c.req.json().catch(() => null)) as { uploadId?: string } | null;
      const uploadId =
        typeof body?.uploadId === 'string' && /^[a-f0-9]{16,64}$/.test(body.uploadId) ? body.uploadId : '';
      if (!uploadId) return c.json({ error: 'Invalid upload reference.' }, 400);

      const metaKey = `uploads/${team.id}/${uploadId}/meta.json`;
      const metaObj = await bucket.get(metaKey);
      if (!metaObj) return c.json({ error: 'Upload session not found.' }, 404);
      const meta = JSON.parse(new TextDecoder().decode(await metaObj.arrayBuffer())) as {
        filename: string;
        size: number;
        totalChunks: number;
        chunks: number[];
      };

      const parts: Uint8Array[] = [];
      let totalBytes = 0;
      for (let i = 0; i < meta.totalChunks; i++) {
        const partObj = await bucket.get(`uploads/${team.id}/${uploadId}/part-${i}`);
        if (!partObj) {
          return c.json({ error: `Missing chunk ${i + 1} of ${meta.totalChunks}. Resume upload.` }, 409);
        }
        const arr = new Uint8Array(await partObj.arrayBuffer());
        parts.push(arr);
        totalBytes += arr.byteLength;
      }

      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (const part of parts) {
        combined.set(part, offset);
        offset += part.byteLength;
      }

      const contentType = validatePptBuffer(combined, meta.filename);
      if (!contentType) {
        return c.json({ error: 'Select a valid PowerPoint file (.ppt or .pptx) without macros.' }, 400);
      }

      const slideKey = `slides/${team.id}/${crypto.randomUUID().replaceAll('-', '')}`;
      await bucket.put(slideKey, combined, { httpMetadata: { contentType } });
      const now = Date.now();
      const res = await db
        .prepare('UPDATE teams SET file=?, filename=?, uploaded=? WHERE id=? AND uploads=1 AND file IS ?')
        .bind(slideKey, meta.filename, now, team.id, team.file)
        .run();

      if (!res.meta.changes) {
        await bucket.delete(slideKey).catch(() => {});
        return c.json({ error: 'The upload window or file has changed. Refresh and try again.' }, 409);
      }

      if (team.file) await bucket.delete(team.file).catch(() => {});
      await Promise.allSettled([
        bucket.delete(metaKey),
        ...Array.from({ length: meta.totalChunks }, (_, i) =>
          bucket.delete(`uploads/${team.id}/${uploadId}/part-${i}`)
        ),
      ]);

      return c.json({ saved: true, filename: meta.filename });
    },
  };
}
