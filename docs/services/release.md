> **Status:** Final — 2026-10-24
> **Open:** —

# Release

The release flow itself (merge, version bump, deploy trigger) is described in `CLAUDE.md`; the mechanics of the CI workflow are commented in `.forgejo/workflows/docker-image.yml`.

## Checks gate the image build

The `check` job runs `bun run check:all` on every push to `main`, every pull request and manual dispatch. `build` has `needs: check`, so a red check publishes nothing; a push to `main` that is not a release still skips the build through the version check, because the version already exists in the registry. The check decides on the registry only: when a release build failed or its image is gone, the next green push to `main` builds the current `main` commit under the version in `package.json`, `no-release` changes included, and deploys it. That retry is intended; `workflow_dispatch` on `main` does the same on demand. A red `check` on `main` sends an ntfy notification like a failed build. The `paths: [package.json]` filter was dropped because a broken direct commit on `main` has to be caught when it lands, not at the next release.

Satisfies: R16 · Origin: #229 · Date: 2026-12-03

## CI decides on the package API and fails closed

`docker manifest inspect` was rejected for the "does this version exist" check: its non-zero exit conflates "absent" with "could not ask" and caused an accidental redeploy. The package API answers explicitly, and anything but 200 or 404 fails the job. The `docker:*-cli` images were rejected because they are Alpine without Node, so `actions/checkout` fails there; `docker-cli` comes from apt in `node:24-trixie`. The socket mount needs `container.valid_volumes: [/var/run/docker.sock]` in the runner config (ansible-homelab PR #15).

Satisfies: R16 · Origin: #124, #126 · Date: 2026-09-18

## Client and server are built separately, the result is started

Code splitting for the client in a shared build also splits the server bundle, which then fails to start although the build passes. `build-client.ts` therefore builds the client with splitting first and hands its file list to the server build in place of `index.html`. The list has the type `Bun.HTMLBundle`, but handing in one's own through a plugin is not documented, so a Bun update may break it. `check:dist` in `check:all` catches that: it starts the built server, fetches every script and fails when the first page loads more than 400 KB of JavaScript. The Docker build does not run it, so `bun run build:docker` publishes without this check.

Satisfies: R15, R16 · Origin: #241 · Date: 2026-12-24

## The version comes from the build

`/api/health` reads `APP_VERSION` injected at build and falls back to `npm_package_version`, which only exists in dev: the production image has no `package.json`. The footer imports `package.json` directly; a Bun `define` there breaks the dev server, which bundles without `build-client.ts`. A copied `dist/` without a rebuild shows a stale version.

Satisfies: R19 · Origin: footer-version-display, #60 · Date: 2026-02-14, 2026-03-07

## A release is verified against production's `/api/health`

Production runs at `https://howcani.home.janbaer.de`. `/api/health` returns the app `version` and the runtime `bun` version, so a deploy can be checked from outside: `bun run check:deploy` polls it for up to ten minutes until `version` equals `package.json` and fails when `bun` differs from the Dockerfile `BUN_VERSION`. `HOWCANI_URL` overrides the address. The runtime version is exposed because the app version does not show which Bun the image runs.

Satisfies: R16, R19 · Origin: bun-pin-automation · Date: 2026-11-19

## Update detection uses a generated service worker, without `skipWaiting`

The service worker exists only to detect new versions, with no caching and no offline mode. The build writes `dist/sw.js` with the version embedded, because the browser byte-compares it and that triggers `updatefound`; dev serves the static placeholder `public/sw.js` and does not register it. On `updatefound` the client compares the version from `/api/health` before it shows the banner (#62). `skipWaiting` is deliberately not called on install: the user clicks Refresh, which posts `SKIP_WAITING`, and the page reloads on `controllerchange`, so there are no involuntary reloads. Polling a version endpoint as the only mechanism was rejected.

Satisfies: R19 · Origin: #47, #62 · Date: 2026-02-28

## The local build script logs in via stdin

`scripts/build-docker.sh` uses `--password-stdin` with `$FORGEJO_TOKEN`, never `--password`, to keep the token out of `ps`.

Satisfies: R16 · Origin: #19 · Date: 2026-02-18
