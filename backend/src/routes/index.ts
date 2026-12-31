import { Hono } from 'hono';
import { logger } from 'hono/logger';
import type { GoogleAuthConfig } from '../services/authService.js';
import type { Bucket, Database, EventEnv } from '../models/types.js';
import { apiCors, securityHeaders } from '../middleware/security.js';
import { createAuthController } from '../controllers/authController.js';
import { createUploadController } from '../controllers/uploadController.js';
import { createPublicController } from '../controllers/publicController.js';
import { createDeskController } from '../controllers/deskController.js';

export interface AppRuntime {
  db: Database;
  bucket: Bucket;
  env: EventEnv;
  authConfig: GoogleAuthConfig;
  storageMode: string;
  partnerToEmail?: string;
}

export function createApp(runtime: AppRuntime) {
  const {
    db,
    bucket,
    env,
    authConfig,
    storageMode,
    partnerToEmail = 'genesis.cml@gat.ac.in',
  } = runtime;

  const app = new Hono();
  const auth = createAuthController(db, authConfig);
  const upload = createUploadController(db, bucket, env, authConfig);
  const pub = createPublicController(db, bucket, env, authConfig, storageMode, partnerToEmail);
  const desk = createDeskController(env, authConfig);

  app.use('*', logger());
  app.use('*', securityHeaders);
  app.use('/api/*', apiCors(authConfig.origin));

  // Auth routes
  app.get('/auth/signin', auth.signIn);
  app.get('/auth/google', auth.signIn);
  app.get('/auth/callback', auth.callback);
  app.get('/auth/logout', auth.logout);
  app.get('/auth/session', auth.session);
  app.post('/auth/set-password', auth.setPassword);
  app.post('/auth/login', auth.login);

  // Public API routes
  app.get('/api/health', pub.health);
  app.get('/api/portrait', pub.portrait);
  app.post('/api/partner', pub.partner);

  // Resumable PPT upload routes
  app.post('/api/upload/init', upload.init);
  app.post('/api/upload/chunk', upload.chunk);
  app.post('/api/upload/complete', upload.complete);

  // Team & registration desk API
  app.post('/api/desk', desk.handle);

  return app;
}
