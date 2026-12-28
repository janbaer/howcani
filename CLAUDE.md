# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

For project purpose, tech stack, architecture patterns, layer access rules, code style, and domain context see [`docs/project.md`](docs/project.md).

## Commands

```bash
bun run dev          # Dev server with hot reload + Tailwind CSS watcher (Ctrl-C stops both)
bun run dev:css      # Tailwind CSS watcher only
bun run build        # Production build → dist/ (bundles server + client)
bun test --isolate   # Run all tests (as pre-push and the Docker build do)
bun test --watch     # Watch mode
bun test path/to/file.spec.ts  # Run a single test file
bun run lint         # Check with bun fmt and bun lint (must pass before committing)
bun run lint:fix     # Auto-fix lint and formatting issues
```

Tests use in-memory SQLite — no setup needed. Git hooks (via `simple-git-hooks`) enforce quality automatically: `pre-commit` runs lint, `pre-push` runs `bun run check:all` (pins, build, a start and size check of the built server, type checks, lint, the Svelte lint guard, the dead-code check and tests), the same as the CI `check` job. No manual invocation needed before committing or pushing.

Tests must run with `--isolate`.

Jan usually has `bun run dev` running in this checkout. Check out other branches (rebase tests, reviews) in a separate `git worktree`, never here; see `docs/services/tooling.md`.

## Release & Deployment

`/forgejo-pr-merge` squash-merges the PR, then runs `/forgejo-release` on `main`, which follows the project's release rules in `.release.md`: version bump, changelog entry, push and deploy check. Neither the bump nor the changelog is part of the reviewed diff. With `no-release` the merge waits for the next release; changes that only touch tooling, review rules or docs never release on their own. The exception is a retry: if the last release image is missing, the next green push to `main` builds the current commit under that version.

`.forgejo/workflows/docker-image.yml` runs on the Forgejo runner for every push to `main`, every pull request and manual dispatch. Its `check` job runs `bun run check:all` with the Bun version from the Dockerfile; the `build` job needs it, runs only on `main` (a `workflow_dispatch` on any other ref skips), skips versions already in the registry, and otherwise builds and pushes `forgejo.home.janbaer.de/jan/howcani:<version>`. It logs in with the `REGISTRY_TOKEN` repo secret (PAT, scope `write:package`). The `deploy` job needs `build` and also runs only on `main`: unless production already reports the version from `package.json`, it rolls that version out over SSH with the `DEPLOY_KEY` repo secret and verifies it. Failures and the finished rollout are reported to ntfy topic `forgejo-cicd`. Repeating a failed rollout and rolling back are described in `.release.md`, the reasons in `docs/services/release.md`.

Fallback when CI is unavailable: `bun run build:docker --no-bump` builds and pushes the version already in `package.json` from the local machine, but does not roll it out; follow the steps in `.release.md`. Without `--no-bump` it bumps first, taking `patch`, `minor` or `major`.

## Environment Variables

Secrets only — all other operator configuration lives in `config.yaml` (see below).

| Variable | Required | Notes |
|---|---|---|
| `HOWCANI_JWT_SECRET` | Yes | The server refuses to start without it |
| `OPENROUTER_API_KEY` | When `embedding.provider: openrouter` | Read from env, never from `config.yaml` |
| `HOWCANI_OIDC_CLIENT_SECRET` | When `auth.provider: oidc` | The server refuses to start without it in that mode |
| `HOWCANI_CONFIG_PATH` | No | Path to `config.yaml`. Default: `./config.yaml` |
| `DATABASE_URL` | No | Only read with `NODE_ENV=production` (default `./data/howcani.db`). Otherwise `test` uses `./data/howcani.test.db` and everything else `./data/howcani.db` |
| `PORT` | No | Default: `3000` |

## Operator Config (`config.yaml`)

Operator settings (embedding provider/model/dimension, duplicate threshold) live in a single Zod-validated `config.yaml`, loaded once at startup by `configService` (`src/server/config/`). The server **refuses to start** if the file is missing or fails validation — no silent defaults. Changing config means edit the file and restart; there is no runtime mutation and no `PATCH /api/settings`. Copy `config.example.yaml` to get started. Secrets stay in env and are never read from the YAML.

## Architecture

### Server (`src/server/`)

The server is a **Bun HTTP server** that delegates to three subsystems:

- `/mcp` → MCP protocol handler (`mcp/`)
- `/api/*` → Elysia app with route groups
- SPA routes + static files → HTML bundle from `public/` and `dist/`

**Session model**: `authPlugin` (`middleware/auth.middleware.ts`) verifies the JWT on every request and calls `createSession()`, which instantiates `ItemService` and `TagService` bound to the authenticated `userId`. Mutation routes use `session.itemService` / `session.tagService`; read routes use the singleton `itemService` (with empty userId, resolves user from URL `:username`).

**Services** return `Result<T>` discriminated unions (`{ success: true, data }` | `{ success: false, error }`). Routes translate error codes to HTTP status codes.

### Database (`src/server/db/`)

- Single SQLite file, WAL mode, foreign keys ON
- `database.ts` exports the singleton `db` and `isSqliteVecAvailable()`
- Migrations are sequential and run on startup via `runMigrations()`. Migration 7 creates the `vec_items` virtual table (requires sqlite-vec). If the extension is unavailable, migration 7 is skipped gracefully and a recovery check ensures the table is created once the extension becomes available.
- **Tests** use in-memory SQLite: call `setupTestDatabase()` in `beforeAll`, `clearTestDatabase()` in `beforeEach` (from `db/test-helpers.ts`)

### Search

Two modes, selected by `embedding.enabled` in `config.yaml` (false ⇒ FTS5 only):

- **FTS5 only**: `searchOnly()` — BM25 ranked full-text search on `items_fts`
- **Hybrid** (FTS5 + KNN + RRF): `searchHybrid()` — top-50 FTS5 results merged with top-50 KNN vector results using Reciprocal Rank Fusion (k=60). Embeddings are float32 vectors (dimension from `config.yaml`) stored in `vec_items` (sqlite-vec virtual table). Embeddings are generated fire-and-forget on create/update, and backfilled by a cron job every 5 minutes in batches of 100.

### MCP Server (`src/server/mcp/`)

Stateless HTTP MCP server at `/mcp`. Auth is a Bearer token checked per-call in `tools.ts` (not via the Elysia auth plugin). Tools never touch repositories: write tools call `ItemService` through a session built from the token, read tools use the `itemService`/`tagService` singletons like the public REST reads.

### Client (`src/client/`)

Svelte 5 SPA with rune-based state. Layer rules mirror the backend (see `docs/project.md`).

The client-side router uses the History API (`pushState`). SPA routes must also be declared in the `routes` map in `src/server/index.ts` or Bun won't serve the HTML shell for direct navigation.

**`bun fmt` / `bun lint` quirks:**
- `bun lint` checks only the script block of a `.svelte` file, never the markup
- `prefer-const`, `no-unused-vars` and `typescript/consistent-type-imports` are never reported in `.svelte` files, although they are on; in `.svelte.ts` files they are
- Line width is **120 chars** (non-default), set in `bunfig.toml`; lint rules live in `.oxlintrc.json`

## Requirements & Design

- `docs/requirements.md` — what the project must do, with stable IDs (R1, R2, ...)
- `docs/design.md` — project-wide decisions the code does not show, each naming the requirements it satisfies
- `docs/services/<name>.md` — decisions that concern a single area (search, embeddings, backup, MCP, release, ...), listed in `docs/design.md`

A change that adds, changes or drops a requirement or decision updates the matching document in the same PR.
