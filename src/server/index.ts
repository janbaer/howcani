import { resolve } from 'node:path';
import { Elysia } from 'elysia';
import { getReasonPhrase, StatusCodes } from 'http-status-codes';
import index from '../index.html';
import { loadConfig } from './config/config.service';
import { runMigrations } from './db';
import { handleMcpRequest } from './mcp';
import {
  adminRoutes,
  appVersion,
  authRoutes,
  duplicateRoutes,
  healthRoutes,
  itemRoutes,
  settingsRoutes,
  tagRoutes,
  userRoutes,
} from './routes';
import { verifyEmbeddingShape } from './services/embedding-startup';
import { embeddingService } from './services/embedding.service';
import { assertOidcConfigured } from './services/oidc.service';
import { schedulerService } from './services/scheduler.service';
import { serveStaticFile } from './static-files';

// PID 1 in the container: without a handler the kernel drops these signals.
// The cast is needed because @types/bun 1.5.0 hides the signal overloads of process.on.
// Not under bun test, where an interrupted run would exit 0.
if (import.meta.main) {
  for (const signal of ['SIGTERM', 'SIGINT']) (process as NodeJS.EventEmitter).on(signal, () => process.exit(0));
}

console.log(`[howcani] v${appVersion}`);

loadConfig();
assertOidcConfigured();
runMigrations();
verifyEmbeddingShape(embeddingService);
schedulerService.init();

const api = new Elysia()
  .onError(({ code, error, set }) => {
    if (code === 'VALIDATION') {
      set.status = StatusCodes.UNPROCESSABLE_ENTITY;
      return { error: { code: 'VALIDATION_ERROR', message: 'Request validation failed' } };
    }
    if (code === 'NOT_FOUND') {
      set.status = StatusCodes.NOT_FOUND;
      return { error: { code: 'NOT_FOUND', message: getReasonPhrase(StatusCodes.NOT_FOUND) } };
    }
    console.error('[api] Unhandled error:', code, error);
    set.status = StatusCodes.INTERNAL_SERVER_ERROR;
    return { error: { code: 'INTERNAL_ERROR', message: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) } };
  })
  .group('/api', (app) =>
    app
      .use(adminRoutes)
      .use(authRoutes)
      .use(duplicateRoutes)
      .use(healthRoutes)
      .use(itemRoutes)
      .use(settingsRoutes)
      .use(tagRoutes)
      .use(userRoutes),
  );

const isDev = process.env.NODE_ENV !== 'production';

export default {
  port: process.env.PORT || 3000,

  routes: {
    '/': index,
    '/login': index,
    '/register': index,
    '/settings': index,
    '/:username/items': index,
    '/:username/items/:id': index,
  },

  async fetch(req: Request) {
    const url = new URL(req.url);

    // MCP endpoint
    if (url.pathname === '/mcp') {
      return handleMcpRequest(req);
    }

    // API routes → Elysia
    if (url.pathname.startsWith('/api')) {
      return api.fetch(req);
    }

    // Service worker: serve versioned file from CWD root in production (Dockerfile flattens dist/ to /app/),
    // or from public/ in dev
    if (url.pathname === '/sw.js') {
      const swPath = isDev ? resolve('./public/sw.js') : resolve('./sw.js');
      const swFile = Bun.file(swPath);
      if (await swFile.exists()) {
        return new Response(swFile, { headers: { 'Content-Type': 'application/javascript' } });
      }
      return new Response('Service worker not found', { status: StatusCodes.NOT_FOUND });
    }

    const staticFile = await serveStaticFile(url.pathname);
    if (staticFile) return staticFile;

    // In production, also serve bundled chunks from dist/
    const isChunkFile = !isDev && url.pathname.match(/^\/chunk-[a-z0-9]+\.(js|css)$/i);

    // Serve bundled chunks in production
    if (isChunkFile) {
      const distDir = resolve('./dist');
      const requestedPath = resolve(distDir, url.pathname.slice(1));

      // Prevent directory traversal attacks
      if (!requestedPath.startsWith(distDir)) {
        return new Response(getReasonPhrase(StatusCodes.FORBIDDEN), { status: StatusCodes.FORBIDDEN });
      }

      const file = Bun.file(requestedPath);
      if (await file.exists()) {
        return new Response(file);
      }
    }

    // Let Bun's routes map handle SPA routes
    // Returning undefined delegates to default routing behavior
  },

  development: isDev,
};
