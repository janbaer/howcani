#!/usr/bin/env bun

import { relative, resolve } from 'node:path';
import { SveltePlugin } from 'bun-plugin-svelte';

// Build Tailwind CSS before bundling
const tailwind = Bun.spawnSync(
  ['bunx', '@tailwindcss/cli', '-i', 'src/styles/app.css', '-o', 'src/styles/main.css', '--minify'],
  { stdout: 'inherit', stderr: 'inherit' },
);
if (tailwind.exitCode !== 0) {
  console.error('Tailwind CSS build failed');
  process.exit(tailwind.exitCode ?? 1);
}
console.log('✓ Tailwind CSS built');

const outdir = resolve('./dist');
const isDev = process.env.NODE_ENV !== 'production';

const pkg = await Bun.file('./package.json').json();

const shared: Omit<Bun.BuildConfig, 'entrypoints'> = {
  outdir,
  root: '.',
  minify: !isDev,
  sourcemap: isDev ? 'external' : 'none',
  publicPath: '/', // Use absolute paths for assets to fix nested route issues
  define: {
    'APP_VERSION': JSON.stringify(pkg.version),
  },
};

const { outputs: clientOutputs } = await Bun.build({
  ...shared,
  entrypoints: ['./src/index.html'],
  target: 'browser',
  splitting: true,
  plugins: [
    SveltePlugin({
      forceSide: 'client',
      development: isDev,
      compilerOptions: {
        dev: isDev,
      },
    }),
  ],
});

// SHA-256 of the inline script in src/index.html; check:dist prints the new value when the script changes
const inlineScriptHash = 'sha256-gUPdcQDAQz2SAVZ7q84n9Se0qIYvkieguz9RALqbnj0=';

const pageHeaders = {
  'content-security-policy': [
    "default-src 'self'",
    `script-src 'self' '${inlineScriptHash}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'referrer-policy': 'same-origin',
  'x-content-type-options': 'nosniff',
};

// Bun registers a route for every file listed here, as it does for an HTML import, and sends its headers
const clientManifest = {
  index: 'src/index.html',
  files: clientOutputs.map((output) => ({
    path: relative(outdir, output.path),
    loader: output.loader,
    isEntry: output.kind === 'entry-point',
    headers: {
      etag: output.hash ?? '',
      'content-type': output.type,
      ...(output.loader === 'html' && pageHeaders),
    },
  })),
} satisfies Bun.HTMLBundle;

const { outputs: serverOutputs } = await Bun.build({
  ...shared,
  entrypoints: ['./src/server/index.ts'],
  target: 'bun',
  plugins: [
    {
      name: 'client-manifest',
      setup(builder) {
        builder.onResolve({ filter: /\/index\.html$/ }, () => ({ path: 'manifest', namespace: 'client' }));
        builder.onLoad({ filter: /^manifest$/, namespace: 'client' }, () => ({
          contents: JSON.stringify(clientManifest),
          loader: 'json',
        }));
      },
    },
  ],
});

const swContent = `// HowCanI v${pkg.version}
self.addEventListener('install', () => {});
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
`;
await Bun.write('./dist/sw.js', swContent);
console.log(`✓ Service worker written (v${pkg.version})`);

console.log('✓ Build successful');
console.log(`  Output: ${outdir}`);
const outputs = [...clientOutputs, ...serverOutputs];
console.log(`  Files: ${outputs.length}`);
for (const output of outputs) {
  console.log(`  - ${output.path} (${output.kind})`);
}
