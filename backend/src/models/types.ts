export type Row = Record<string, any>;

export type WriteResult = { success?: boolean; meta: { changes: number } };

export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Row>(): Promise<T | null>;
  all<T = Row>(): Promise<{ results: T[] }>;
  run(): Promise<WriteResult>;
}

export interface Database {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<WriteResult[]>;
}

export interface StoredObject {
  body: ReadableStream<Uint8Array>;
  arrayBuffer(): Promise<ArrayBuffer>;
  size?: number;
  httpMetadata?: { contentType?: string };
}

export interface Bucket {
  put(key: string, data: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
}

export interface UploadLimit {
  limit(input:{key:string}): Promise<{success:boolean}>;
}

export interface EventEnv {
  DB?: Database;
  BUCKET?: Bucket;
  GENESIS_OWNER?: string;
  GENESIS_MAIL_MODE?: string;
  RESEND_API_KEY?: string;
  GENESIS_FROM?: string;
  GENESIS_ORIGIN?: string;
  GENESIS_APPLICATION_KEY?: string;
  localTurnstileTest?:boolean;
  TURNSTILE_SITE_KEY?:string;
  TURNSTILE_SECRET_KEY?:string;
}

export type AuthUser = {
  displayName?: string;
  email: string;
  userId: string;
} | null;
