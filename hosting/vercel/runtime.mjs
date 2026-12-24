import {createClient} from '@libsql/client/web';
import {database} from './database.mjs';
import {storage} from './storage.mjs';

let db, bucket;
export const env = {
  get DB() { return db ??= database(createClient({url:process.env.TURSO_DATABASE_URL, authToken:process.env.TURSO_AUTH_TOKEN})); },
  get BUCKET() { return bucket ??= storage(process.env.GENESIS_S3_BUCKET, process.env.GENESIS_S3_REGION); },
  get GENESIS_OWNER() { return process.env.GENESIS_OWNER; },
  get GENESIS_APPLICATION_KEY() { return process.env.GENESIS_APPLICATION_KEY; },
  get GENESIS_FROM() { return process.env.GENESIS_FROM; },
  get GENESIS_ORIGIN() { return process.env.GENESIS_ORIGIN; },
  get RESEND_API_KEY() { return process.env.RESEND_API_KEY; },
};
