> **Status:** Final — 2026-10-24
> **Open:** —

# Tooling

## Git hooks via simple-git-hooks

Lint runs on pre-commit (under a second); pre-push and the CI `check` job both run `bun run check:all` (pins, build, a start of the built server, both type checks, lint, the Svelte lint guard, the fallow dead-code check, tests), so a new check is added in that one script and takes effect in both. The hook is the fast local feedback, CI is the gate. `simple-git-hooks` was chosen over husky (needs a `.husky` directory); it registers itself through `postinstall`. The trigger was broken import paths that only showed up in the browser. `--no-verify` is accepted because CI catches what it skips.

Origin: add-git-hooks · Date: 2026-03-09

## `bun fmt` and `bun lint` replace Biome

Bun formats and lints on its own since 1.5, so Biome was one external tool too many. Rules live in `.oxlintrc.json`, format options in `[fmt]` of `bunfig.toml`; both tools follow the running Bun, so a Bun bump can change their findings. Linting `.svelte` relies on undocumented Bun behaviour: it only works with an `.oxlintrc.json`, without one the components are skipped silently. `check:svelte-lint` therefore lints the folder `scripts/fixtures/` and fails unless `eqeqeq` is reported for the faulty component in it. Both lint scripts pass `--no-script`; `lint:fix` needs it, otherwise `bun lint --fix` runs the `lint` script instead of the linter.

Origin: #239 · Date: 2026-12-23

## Two type checkers, TypeScript 6 only

`bun check` skips `.svelte` files, so `svelte-check` runs as `check:svelte` on pre-push and in CI, not in pre-commit or Docker. It drives the TypeScript 6 compiler API, so only `typescript@6.0.3` is installed (no TypeScript 7, no `--tsgo`); TypeScript 7 alone makes it abort, and Renovate has majors disabled. Its experimental TypeScript 7 support (4.8.1 with 7.1.2) needs `@sveltejs/ts-content-mapper` and a `contentMappers` entry in `tsconfig.json`, which `bun check` rejects, so the two checkers cannot share one tsconfig. Stay on 6 until that support is stable or `bun check` accepts the entry. `tsconfig.include` must keep `src/**/*.svelte`, it is `svelte-check`'s set of project roots, and components no TS file imports would go unchecked otherwise. Type errors are fixed by correcting types, never with `as any` or `@ts-ignore`.

Origin: #153, #155 · Date: 2026-12-28

## Bun version is pinned in three places, checked on pre-push and in CI

The Dockerfile `BUN_VERSION`, `constraints.bun` in `renovate.json` and `@types/bun` in `package.json` are bumped together. `@types/bun` may lag by a patch, because it is published after the runtime and has to pass `minimumReleaseAge`; `check:bun-pins` fails only when the first two differ or `@types/bun` differs from them in major.minor. Renovate's `bun` manager sees only `@types/bun`, so #157 bumped it alone and left the image and the Renovate constraint behind. A `custom.regex` manager and a shared `bun` group now bump all three in one PR; the check runs first in `check:all` to catch a hand edit that moves only one. CI installs the Bun version from the Dockerfile `ARG BUN_VERSION`, so a Dockerfile-only bump changes CI's Bun and fails `check:bun-pins`. `scripts/build-docker.sh` passes the host's `bun --version` as `BUN_VERSION`, so the fallback build uses the host's Bun, not the Dockerfile default.

Origin: #202 · Date: 2026-11-19

## The `dev` script depends on `tail -f /dev/null |`

`dev` runs server and Tailwind watcher through `sh -c` with a `kill 0` trap. The pipe from `tail` is load-bearing: background jobs in a non-interactive `sh` get stdin from `/dev/null`, and the Tailwind CLI exits on stdin EOF. A crash of one child does not stop the other, so a dead watcher leaves `main.css` stale. `concurrently` was rejected to avoid a dependency.

Origin: combined-dev-css · Date: 2026-09-22

## Branch switches happen in a worktree while `dev` runs

`bun --hot` rebuilds on every file change in the checkout. A `git switch` or rebase there makes it build intermediate states in which imported files are missing, and the browser keeps a "BUILD FAILED" overlay until the page is reloaded. Agents therefore check out other branches in a separate `git worktree`, never in the checkout the dev server runs in. A test server started outside `NODE_ENV=production` ignores `DATABASE_URL` and writes to `./data/howcani.db`, the dev database.

Origin: initial · Date: 2026-11-12

## Agent browser tests run headless against a throwaway server

`.mcp.json` starts Chrome with `--headless=true --isolated=true`, so no window opens and every start has an empty profile without a login. The browser comes from `CHROME_DEVTOOLS_BROWSER_ARG` (e.g. `--executablePath=/path/to/chromium`), otherwise stable Chrome is used. Agents start their own server, create a user through `POST /api/auth/register` (`username`, `email`, `password`) and log in through the form:

```bash
NODE_ENV=production DATABASE_URL="$TMP_DIR/test.db" HOWCANI_CONFIG_PATH=config.example.yaml \
  HOWCANI_JWT_SECRET="$(openssl rand -hex 32)" PORT=3999 bun run src/server/index.ts
```

`NODE_ENV=production` is required, without it the server writes to the dev database. The example config uses `auth.provider: local`; the OIDC login is not covered this way and is never tested against the real Pocket ID.

Tests that need Jan (e.g. a passkey login) use Claude in Chrome instead. Jan has to start Chromium first, with the Claude extension installed and signed in to the same claude.ai account as Claude Code. A new tab on `localhost:3000` shares his login there, but works on the dev database.

Origin: initial · Date: 2026-12-20

## Tailwind runs at build time and avoids `@apply` layers

The CDN script was replaced by the v4 CLI because `@apply` cannot work with a runtime CDN. Build-time CSS only contains classes it can scan, so `@source` has to cover all `.svelte` and `.ts` files or dynamically built class strings get purged. `@layer components` with `@apply` is avoided: those classes silently ignore variants (`hover:card`). Variant logic for buttons lives in `Button.svelte`; the remaining shared classes (`card`, `input`, `dialog`, ...) are `@utility` blocks. `prettier-plugin-tailwindcss` is out, the project formats with `bun fmt`.

Origin: #39, #81 · Date: 2026-02-25, 2026-03-14

## Project skills are committed under `.claude/skills/`

| Skill | Purpose | Source |
|---|---|---|
| `bun-development` | Working with the Bun runtime, bundler and tests | Third-party, origin not recorded |
| `howcani` | Searches the HowCanI knowledge base before answering "How can I" questions | Own |
| `modern-web-guidance` | Current web platform guides and a scan for legacy patterns | `GoogleChrome/modern-web-guidance`, 1.0.5 |
| `svelte-code-writer` | Svelte 5 documentation lookup and code analysis | Third-party, origin not recorded |
| `svelte5-best-practices` | Svelte 5 patterns and Svelte 4 migration | Third-party (`ejirocodes`), 1.0.0 |
| `verify` | Runs the quality gate | Own |

A checkout contains all of them, nothing has to be installed. `modern-web-guidance` is installed and updated with its own CLI, which also writes `skills-lock.json`:

```bash
bunx modern-web-guidance@1.0.5 install
grep -rl 'modern-web-guidance@latest' .claude/skills/modern-web-guidance \
  | xargs sed -i 's/modern-web-guidance@latest/modern-web-guidance@1.0.5/g'
```

The second command is needed after every install: the skill calls its CLI through `npx ...@latest`, which would run unpinned code and bypass `minimumReleaseAge`. Because of it the files no longer match `computedHash` in `skills-lock.json`. Guides that `retrieve` prints still name `@latest`; use the pinned version there too. For an update, change the version in both commands and in the table.

Origin: initial · Date: 2026-12-24
