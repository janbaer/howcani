#!/usr/bin/env bun

import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const fixtures = 'scripts/fixtures';
const component = 'LooseEquality.svelte';
const rule = 'eslint(eqeqeq)';

interface Diagnostic {
  code: string;
  filename: string;
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

// Lints the folder like the real run: a named file would not show that .svelte files are no longer picked up.
const { stdout, stderr } = Bun.spawnSync(['bun', 'lint', '--no-script', '-f', 'json', fixtures], { cwd: root });

let diagnostics: Diagnostic[];
try {
  diagnostics = JSON.parse(stdout.toString()).diagnostics ?? [];
} catch {
  fail(`bun lint returned no JSON report\n${stdout}${stderr}`);
}

if (!diagnostics.some(({ code, filename }) => code === rule && filename.endsWith(component))) {
  fail(`bun lint does not report ${rule} for ${fixtures}/${component}, .svelte files may no longer be linted`);
}
