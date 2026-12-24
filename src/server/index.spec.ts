import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { StatusCodes } from 'http-status-codes';
import { db } from './db/database';
import { setupTestDatabase } from './db/test-helpers';
import { itemService } from './services/item.service';

const originalConfigPath = process.env.HOWCANI_CONFIG_PATH;
const cssPath = 'src/styles/main.css';
// Tailwind generates the file, the page cannot be bundled without it in a fresh checkout or the Docker build
const isCssMissing = !existsSync(cssPath);

describe('server entry', () => {
  let server: ReturnType<typeof Bun.serve>;

  const get = (path: string) => fetch(new URL(path, server.url));

  beforeAll(async () => {
    setupTestDatabase();
    db.run("INSERT INTO users (id, username, email, password_hash) VALUES ('u1', 'jan', 'jan@example.com', 'h')");
    db.run("INSERT INTO items (id, user_id, question, answer) VALUES ('i1', 'u1', 'How to boot?', 'Like this')");

    // An empty config: every setting at its default, embeddings off
    process.env.HOWCANI_CONFIG_PATH = '/dev/null';
    if (isCssMissing) await Bun.write(cssPath, '');

    const { default: entry } = await import('./index');
    server = Bun.serve({ ...entry, port: 0 } as Bun.Serve.Options<undefined>);
  });

  afterAll(async () => {
    await server?.stop(true);
    if (isCssMissing) await rm(cssPath, { force: true });
    if (originalConfigPath === undefined) delete process.env.HOWCANI_CONFIG_PATH;
    else process.env.HOWCANI_CONFIG_PATH = originalConfigPath;
  });

  test('answers the health check', async () => {
    const res = await get('/api/health');

    expect(res.status).toBe(StatusCodes.OK);
    expect(await res.json()).toMatchObject({ status: 'ok' });
  });

  test('serves items without authentication', async () => {
    const res = await get('/api/jan/items/i1');

    expect(res.status).toBe(StatusCodes.OK);
    expect(await res.json()).toMatchObject({ item: { id: 'i1', question: 'How to boot?' } });
  });

  test('answers an unknown API route with NOT_FOUND', async () => {
    const res = await get('/api/no/such/route');

    expect(res.status).toBe(StatusCodes.NOT_FOUND);
    expect(await res.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  test.each(['/', '/login', '/register', '/settings', '/jan/items', '/jan/items/i1'])(
    'serves the page shell on %s',
    async (path) => {
      const res = await get(path);

      expect(res.status).toBe(StatusCodes.OK);
      expect(res.headers.get('content-type')).toStartWith('text/html');
      expect(await res.text()).toContain('id="app"');
    },
  );

  test('hands /mcp to the MCP server', async () => {
    const res = await fetch(new URL('/mcp', server.url), {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });

    expect(res.status).toBe(StatusCodes.OK);
    const { result } = (await res.json()) as { result: { tools: { name: string }[] } };
    expect(result.tools.map((tool) => tool.name)).toContain('search_items');
  });

  test('serves static files', async () => {
    const res = await get('/favicon.svg');

    expect(res.status).toBe(StatusCodes.OK);
    expect(res.headers.get('content-type')).toStartWith('image/svg+xml');
  });

  test('maps an error thrown by a service to INTERNAL_ERROR', async () => {
    const getItem = spyOn(itemService, 'getItem').mockImplementation(() => {
      throw new Error('database is locked');
    });
    const errorLog = spyOn(console, 'error').mockImplementation(() => {});

    try {
      const res = await get('/api/jan/items/i1');

      expect(res.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(await res.json()).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Internal Server Error' } });
    } finally {
      getItem.mockRestore();
      errorLog.mockRestore();
    }
  });
});
