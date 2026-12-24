#!/usr/bin/env bun

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const maxFirstPageBytes = 400_000;
const editorMarker = 'cm-editor';
const startTimeoutMs = 20_000;
const appPages = ['/', '/login', '/register', '/settings', '/jan/items', '/jan/items/1'];

async function findFreePort(): Promise<number> {
  const probe = Bun.serve({ port: 0, fetch: () => new Response() });
  const { port } = probe;
  await probe.stop(true);
  if (!port) throw new Error('No free port found');
  return port;
}

async function waitForServer(server: Bun.Subprocess, url: string) {
  const deadline = Date.now() + startTimeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`the built server exited with code ${server.exitCode}`);
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (res?.ok) return;
    await Bun.sleep(100);
  }
  throw new Error(`the built server did not answer within ${startTimeoutMs / 1000} seconds`);
}

function parsePolicy(policy: string): Map<string, string[]> {
  return new Map(
    policy.split(';').map((directive) => {
      const [name, ...values] = directive.trim().split(/\s+/);
      return [name, values];
    }),
  );
}

async function checkPageHeaders(pageUrl: string) {
  const res = await fetch(pageUrl);
  const inlineScripts: string[] = [];
  const eventHandlers: string[] = [];
  const page = new HTMLRewriter()
    .on('*', {
      element: (element) => {
        for (const [name] of element.attributes) if (name.startsWith('on')) eventHandlers.push(name);
      },
    })
    .on('script:not([src])', {
      element: () => void inlineScripts.push(''),
      text: (chunk) => void (inlineScripts[inlineScripts.length - 1] += chunk.text),
    })
    .transform(res);
  await page.text();

  const policy = parsePolicy(res.headers.get('content-security-policy') ?? '');
  const scriptSources = policy.get('script-src') ?? [];
  const isStrict =
    scriptSources.length > 0 &&
    !scriptSources.includes("'unsafe-inline'") &&
    !scriptSources.includes("'unsafe-eval'") &&
    policy.get('connect-src')?.join(' ') === "'self'" &&
    policy.get('frame-ancestors')?.join(' ') === "'none'";
  if (!isStrict) throw new Error(`${pageUrl} has no strict Content-Security-Policy`);
  if (res.headers.get('x-content-type-options') !== 'nosniff' || !res.headers.get('referrer-policy')) {
    throw new Error(`${pageUrl} misses X-Content-Type-Options or Referrer-Policy`);
  }

  if (eventHandlers.length > 0) {
    throw new Error(`${pageUrl} has inline event handlers the policy blocks: ${eventHandlers.join(', ')}`);
  }
  for (const script of inlineScripts) {
    const hash = `sha256-${new Bun.CryptoHasher('sha256').update(script).digest('base64')}`;
    if (!scriptSources.includes(`'${hash}'`)) {
      throw new Error(`${pageUrl} has an inline script the policy blocks, script-src needs '${hash}'`);
    }
  }
}

async function readScriptPaths(pageUrl: string): Promise<string[]> {
  const res = await fetch(pageUrl);
  const paths: string[] = [];
  const page = new HTMLRewriter()
    .on('script[src]', { element: (script) => void paths.push(script.getAttribute('src') ?? '') })
    .transform(res);
  await page.text();
  if (!res.ok || paths.length === 0) throw new Error(`${pageUrl} answered ${res.status} without a script`);
  return paths;
}

async function readScript(url: string): Promise<string> {
  const res = await fetch(url);
  const code = await res.text();
  // A missing chunk answers 204 with an empty body, so the status alone proves nothing
  if (!res.ok || !code || !res.headers.get('content-type')?.startsWith('text/javascript')) {
    throw new Error(`${url} is not served as JavaScript (status ${res.status}, ${code.length} characters)`);
  }
  return code;
}

async function checkScripts(pageUrl: string) {
  const transpiler = new Bun.Transpiler({ loader: 'js' });
  const scripts = new Map<string, string>();
  const lazyUrls = new Set<string>();

  async function load(url: string) {
    if (scripts.has(url)) return;
    const code = await readScript(url);
    scripts.set(url, code);
    for (const { kind, path } of transpiler.scanImports(code)) {
      const target = new URL(path, url).href;
      if (kind === 'dynamic-import') lazyUrls.add(target);
      else await load(target);
    }
  }

  for (const path of await readScriptPaths(pageUrl)) await load(new URL(path, pageUrl).href);

  const firstPage = [...scripts.values()];
  const bytes = firstPage.reduce((sum, code) => sum + Buffer.byteLength(code), 0);
  if (bytes > maxFirstPageBytes) {
    throw new Error(`the first page loads ${bytes} bytes of JavaScript, the limit is ${maxFirstPageBytes}`);
  }

  for (const url of lazyUrls) await load(url);
  const lazy = [...scripts.values()].slice(firstPage.length);
  if (!lazy.some((code) => code.includes(editorMarker))) {
    throw new Error(`no script loaded on demand contains the editor (${editorMarker})`);
  }

  console.log(`✓ Built server works: ${bytes} bytes of JavaScript on the first page, ${lazy.length} files on demand`);
}

const tempDir = await mkdtemp(join(tmpdir(), 'howcani-check-dist-'));
const port = await findFreePort();
const log = Bun.file(join(tempDir, 'server.log'));
const server = Bun.spawn(['bun', 'run', 'src/server/index.js'], {
  cwd: join(root, 'dist'),
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(port),
    DATABASE_URL: join(tempDir, 'howcani.db'),
    HOWCANI_CONFIG_PATH: join(root, 'config.example.yaml'),
    HOWCANI_JWT_SECRET: crypto.randomUUID(),
  },
  stdout: log,
  stderr: log,
});

try {
  const url = `http://localhost:${port}`;
  await waitForServer(server, url);
  for (const path of appPages) await checkPageHeaders(`${url}${path}`);
  await checkScripts(`${url}/`);
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : error}`);
  console.error(await log.text());
  process.exitCode = 1;
} finally {
  server.kill();
  await server.exited;
  await rm(tempDir, { recursive: true, force: true });
}
