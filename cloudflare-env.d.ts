declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    GENESIS_OWNER?: string;
    RESEND_API_KEY?: string;
    GENESIS_FROM?: string;
    GENESIS_ORIGIN?: string;
    GENESIS_APPLICATION_KEY?: string;
  }
}
