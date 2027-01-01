# Changelog

This document contains a list of changes in the order of when they were introduced.

## 3.0.169 - 2027-01-01
---

- In dark mode the page behind a dialog is almost black, so the frosted glass looked like a flat box. Dialogs now have a shine and a brighter edge of their own. Their muted text is lighter, so it stays readable over bright images.

## 3.0.168 - 2026-12-31
---

- Dialogs looked like heavy solid boxes over a strongly dimmed page. They are now frosted glass and the page behind stays visible. When the system asks for reduced transparency, they stay solid.

## 3.0.167 - 2026-12-29
---

- Took over the open Renovate updates, mainly for the security fixes in three of them:
  - `elysia` 1.4.34: closes about 20 advisories, most of them in request parsing and validation
  - `hono` 4.13.28: three security fixes, among them slow parsing of a crafted `Content-Type`
  - `dompurify` 3.5.2: closes a bypass in `SAFE_FOR_TEMPLATES` and adds hardening
  - `marked` 18.4.4: fixes tabs in code blocks inside lists and very slow parsing of some inputs
  - `svelte` 5.63.0: fixes memory leaks and a bound select getting out of sync in Firefox
  - `@codemirror/view` 6.44.5, `@hono/node-server` 2.2.0, `ip-address` 10.7.8, `fallow` 3.59.1 and `svelte-check` 4.8.2 moved along

## 3.0.166 - 2026-12-27
---

- Stopping or redeploying the container no longer takes 10 seconds. The server ignored SIGTERM as the first process in the container, so it was always killed after the timeout.

## 3.0.165 - 2026-12-25
---

- The main actions of the question list have keyboard shortcuts: Alt+N for a new question, Alt+/ for the search, Alt+G for the tags and Alt+Q for the first question. With many tags it took almost 100 presses of Tab to reach a question.
- Alt+K or the new button in the header shows all keys, because nothing in the app mentioned the ones that already existed.

## 3.0.164 - 2026-12-25
---

- Renaming or deleting a tag that was selected as a filter made the questions look lost: the filter kept the old name and the list stayed empty, also after a reload. The filter now follows the change in the browser where it was made.
- An open dialog for editing or deleting a tag no longer blocks the page when the window gets narrower. It became invisible there, and the page looked frozen until Escape was pressed.

## 3.0.163 - 2026-12-25
---

- The tag menu on small screens and the tag sidebar can be used with the keyboard. The menu ignored Escape and left the focus on the page behind it, and in the sidebar the edit and delete buttons sat inside the tag's own button.
- When the system asks for reduced motion, only spinners and loading placeholders still move. The animations ignored that setting, which is made for people who get dizzy from them.

## 3.0.162 - 2026-12-24
---

- The browser now runs only HowCanI's own scripts, and no other site can show the app in a frame. The login token is stored in the browser, so a script that slipped into an answer could have read it. Images in answers load over `https:` only.
- The fonts come from HowCanI itself, so opening the app no longer contacts Google.

## 3.0.161 - 2026-12-24
---

- Pressing Enter on an empty line in the editor did nothing in Firefox, so an answer could not contain several empty lines in a row. The editor now handles Enter itself, and Ctrl+Z undoes changes, which did not work in any browser.

## 3.0.160 - 2026-12-24
---

- Opening HowCanI no longer downloads the Markdown editor, which was most of the 1.86 MB of JavaScript although most visits only read. It loads when the create or edit dialog opens. If the editor file is gone because a new version was deployed in the meantime, the dialog says so and offers a reload.
- The built server is now started and checked before every deploy, because a broken bundle could pass the build and go live.

## 3.0.159 - 2026-12-24
---

- Dark mode follows the theme toggle everywhere. The error boxes and the editor followed the operating system or stayed light, so text was hard to read when the two differed. JetBrains Mono is used again where the design asks for it.
- Enter on a delete button opened the edit dialog; it now opens the delete dialog. Enter on a tag filters by it, editing goes through its edit button.
- Screen readers get names for dialogs, search, editor and icon buttons, and password managers recognise the login and registration fields.
- Answers can no longer contain a form that sends input to another site.

## 3.0.158 - 2026-12-24
---

- Shortened the blank wait of two to three seconds when opening the item list. Most of it was spent laying out cards again and again, many of them outside the window. The first page now holds only about as many cards as fit the window and appears without the fade-in; cards loaded by scrolling still animate.

## 3.0.157 - 2026-12-21
---

- Took over the open Renovate updates:
  - `@biomejs/biome` 2.6.11
  - `@hono/node-server` 2.1.13
  - `@modelcontextprotocol/sdk` 1.32.3
  - `fallow` 3.59.0
  - `hono` 4.13.27
  - `marked` 18.4.2
  - `svelte` 5.61.1
  - `svelte-check` 4.8.1

## 3.0.156 - 2026-12-20
---

- Moved the image to Bun 1.5.0 to stay on the current release line; nothing in the application had to change. The built CSS no longer carries fallbacks for old browsers, so the UI now expects Chrome or Edge 111, Firefox 114 or Safari 16.4 at minimum.

## 3.0.155 - 2026-12-16
---

- Fixed stale entries in the search index after importing a file over existing items (#235). Every such import added outdated entries, which could shift the ranking of search results. A migration rebuilds the index once at startup, so databases that are already affected are repaired without any action.

## 3.0.154 - 2026-12-16
---

- Replaced the daily JSON backup with an "Export items" button in Settings (#233), because Portabase backs up the database now. The `backup:` section in `config.yaml`, `BACKUP_DIR` and `TZ` have no effect any more and can be removed. The restore section is called "Import items" and works as before.

## 3.0.153 - 2026-12-14
---

- Took over the open Renovate updates:
  - `@&#8203;codemirror/view` 6.44.3
  - `express-rate-limit` 8.7.6
  - `fallow` 3.56.0
  - `hono` 4.13.24
  - `jose` 6.3.1
  - `marked` 18.4.1

## 3.0.152 - 2026-12-07
---

- Took over the open Renovate updates for the runtime dependencies:
  - `dompurify` 3.5.1 for sanitizer fixes and more hardening of `IN_PLACE`
  - `jose` 6.2.19, which rejects boxed `audience` options
  - `marked` 18.4.0 for a batch of Markdown parsing fixes (lists, fences, setext headings)
  - `svelte` 5.60.2 came along without a reason of its own
- Cleared the two open `bun audit` advisories by moving the `@hono/node-server` override to 2.1.11 (GHSA-rmxm-3fg6-px4f, GHSA-jpvv-r467-5p4w; no fix exists on 1.x) and `cross-spawn` to 7.1.1. The MCP SDK pulls them in for a Node transport this server never loads, so nothing was exposed; the override only keeps the audit readable.

## 3.0.151 - 2026-12-02
---

- Took over the open Renovate updates:
  - `@&#8203;codemirror/lang-markdown` 6.5.3

## 3.0.150 - 2026-12-01
---

- Took over the open Renovate updates:
  - `ip-address` 10.7.7

## 3.0.149 - 2026-11-30
---

- Took over the open Renovate updates:
  - `fallow` 3.49.0
  - `@&#8203;codemirror/view` 6.44.2
  - `hono` 4.13.23

## 3.0.148 - 2026-11-29
---

- Took over the open Renovate updates:
  - `@&#8203;codemirror/view` 6.44.0
  - `svelte` 5.59.2

## 3.0.147 - 2026-11-28
---

- Took over the open Renovate updates:
  - `@biomejs/biome` 2.6.9
  - `hono` 4.13.22

## 3.0.146 - 2026-11-27
---

- Took over the open Renovate updates:
  - `marked` 18.3.0
  - `fallow` 3.48.0
  - `hono` 4.13.21

## 3.0.145 - 2026-11-26
---

- Took over the open Renovate updates:
  - `dompurify` 3.5.0
  - `hono` 4.13.20

## 3.0.144 - 2026-11-25
---

- An expired login now ends the session like a logout and returns to the start page instead of failing with a generic error. An expired token found when the app starts is removed without leaving the page (#101).

## 3.0.143 - 2026-11-24
---

- Took over the open Renovate updates:
  - `svelte` 5.59.1
  - `fallow` 3.45.0
  - `openid-client` 6.9.1
  - `@types/bun` 1.4.5

## 3.0.142 - 2026-11-22
---

- Took over the open Renovate updates:
  - `svelte` 5.58.0
  - `express-rate-limit` 8.7.5
  - `jose` 6.2.18

## 3.0.141 - 2026-11-20
---

- Took over the open Renovate updates:
  - `fallow` 3.43.2
  - `hono` 4.13.19
  - `marked` 18.2.1

## 3.0.140 - 2026-11-19
---

- `/api/health` now reports the Bun version it runs on, so a deploy can be checked from outside; the new `check:deploy` script waits until production reports the released version and the pinned Bun.
- Renovate now bumps the Bun version in the `Dockerfile`, in `renovate.json` and `@types/bun` in a single PR instead of leaving two of them behind.

## 3.0.139 - 2026-11-19
---

- Moved the image to Bun 1.4.5, a security release with fixes in HTTP/1.1, TLS and DNS handling and SQLite 3.54.
- Added a pre-push check that keeps the Bun version in the `Dockerfile`, in `renovate.json` and in `@types/bun` (major.minor) in step, after Renovate once bumped only the types.

## 3.0.138 - 2026-11-18
---

- Took over the open Renovate updates:
  - `dompurify` 3.4.18
  - `fallow` 3.43.1

## 3.0.137 - 2026-11-17
---

- Took over the open Renovate updates:
  - `openid-client` 6.9.0
  - `fallow` 3.43.0

## 3.0.136 - 2026-11-15
---

- Took over the open Renovate updates:
  - `@biomejs/biome` 2.6.7
  - `elysia` 1.4.32
  - `hono` 4.13.18

## 3.0.135 - 2026-11-14
---

- Tags now appear in the same order for logged-in and public readers and in MCP. Before, tags with umlauts such as `Äx` sorted after `b` on public pages and in MCP, but next to `A` when logged in.

## 3.0.134 - 2026-11-14
---

- The MCP read tools now go through the same service layer as the web app, so search, paging and tag filters behave the same in both. `get_related_items` also returns a relevance score, and a limit of 0 or less is raised to 1.

## 3.0.133 - 2026-11-14
---

- Items created or edited through MCP are now embedded right away, as in the web app, instead of waiting for the backfill job. MCP writes also validate their input like the API does, so an empty question is rejected.

## 3.0.132 - 2026-11-14
---

- Took over the open Renovate updates:
  - `marked` 18.2.0
  - `fallow` 3.42.0

## 3.0.131 - 2026-11-13
---

- Took over the open Renovate updates:
  - `express-rate-limit` 8.7.4
  - `jose` 6.2.17

## 3.0.130 - 2026-11-12
---

- Made login via an OIDC provider such as Pocket ID possible, so HowCanI no longer needs a separate password when a central login already exists. It is off by default; with `auth.provider: oidc` in `config.yaml` password login and registration are disabled and the provider's username has to match an existing user.

## 3.0.129 - 2026-11-12
---

- Made MCP API tokens creatable from the Settings page, so a token no longer needs a curl call with the password, and so an API token can no longer renew itself through the token endpoint. Creating one there needs a fresh login once; the username/password call stays for scripts.

## 3.0.128 - 2026-11-12
---

- Took over the open Renovate updates:
  - `jose` 6.2.16

## 3.0.127 - 2026-11-11
---

- Took over the open Renovate updates:
  - `fallow` 3.41.0
  - `hono` 4.13.17
  - `@biomejs/biome` 2.6.6
  - `@tailwindcss/cli` 4.3.5
  - `tailwindcss` 4.3.5

## 3.0.126 - 2026-11-08
---

- Took over the open Renovate updates:
  - `@biomejs/biome` 2.6.5
  - `elysia` 1.4.31

## 3.0.125 - 2026-11-07
---

- Took over the open Renovate updates:
  - `fallow` 3.39.0
  - `ip-address` 10.7.6

## 3.0.124 - 2026-11-06
---

- Took over the open Renovate updates:
  - `@tailwindcss/cli` 4.3.4
  - `express-rate-limit` 8.7.3
  - `marked` 18.1.3
  - `tailwindcss` 4.3.4

## 3.0.123 - 2026-11-05
---

- Took over the open Renovate updates:
  - `jose` 6.2.15
  - `svelte-check` 4.7.8

## 3.0.122 - 2026-11-04
---

- Updated `hono` to 4.13.16, which closes several security advisories: `mount()` path handling, wildcard middleware in the RegExpRouter, `validator('form')` on multipart requests, the `css` helper and `csrf()`. Also took `jose` 6.2.14 and `express-rate-limit` 8.7.2.

## 3.0.121 - 2026-10-30
---

- Took over the open Renovate updates:
  - `marked` 18.1.2
  - `svelte` 5.57.3

## 3.0.120 - 2026-10-29
---

- Took over the open Renovate updates:
  - `hono` 4.13.14
  - `ip-address` 10.7.5

## 3.0.119 - 2026-10-28
---

- Updated `@modelcontextprotocol/sdk` to 1.32.2 and pulled in the fixed `body-parser` 2.4.0 (with `qs` 6.16.1) to close a security advisory in the MCP endpoint's request parsing.

## 3.0.118 - 2026-10-26
---

- Moved the runtime and the Docker base image to Bun 1.4.4 to pick up its runtime fixes. The image, the lockfile and `@types/bun` stay on one version.

## 3.0.117 - 2026-10-24
---

- Removed unused code reported by fallow: the `closeDatabase` export, the `Settings` type export and the unused `params` prop on the login, register and not-found pages. No functional change. The dead-code check now runs on `pre-push` (#162).

## 3.0.116 - 2026-10-24
---

- Fixed the backup download: a user could fetch the backup of another user whose name starts with their own name plus `-backup-` (for example `bob` and `bob-backup-x`). The file name must now be the user's own prefix followed by a date and `.json` (#161).

## 3.0.115 - 2026-10-23
---

- Took over the open Renovate updates:
  - `@&#8203;codemirror/view` 6.43.15
  - `fast-uri` 3.1.9
  - `jose` 6.2.13
  - `svelte-check` 4.7.7

## 3.0.114 - 2026-10-16
---

- Took over the open Renovate patch updates for runtime dependencies:
  - `dompurify` 3.4.17: fixes for `IN_PLACE` sanitizing and the SMIL `attributeName` guard
  - `marked` 18.1.1: a batch of Markdown parsing fixes (blockquotes, code spans, HTML blocks, list indentation)
  - `zod` 4.6.7

## 3.0.113 - 2026-10-14
---

- Took over the open Renovate updates for runtime dependencies:
  - `zod` 4.6.6: checks array, set and map size bounds before parsing the elements
  - `svelte` 5.57.2: a batch of hydration, async derived and each-block fixes

  `@codemirror/view` 6.43.14 and `@codemirror/language` 6.13.1 moved along without a stated reason.

## 3.0.112 - 2026-10-11
---

- Fixed the tag sidebar in the item list: it now waits for the reload after tags change instead of returning before the list is updated.
- Svelte components are now type-checked with `svelte-check` before every push, because `bun check` skips `.svelte` files.

## 3.0.111 - 2026-10-11
---

- Fixed the MCP tool `get_related_items`, which returned the raw `{item, distance}` pairs with empty tags instead of the related items with their tags.
- Fixed the optimistic update when editing an item: the tags were briefly in the wrong shape until the server answered.
- Both were found by `bun check`, the type check that now runs before every push.

## 3.0.110 - 2026-10-09
---

- Took over the open Renovate updates, mostly bug fixes in runtime dependencies:
  - `hono` 4.13.13: `serveStatic` decoded paths twice, which could bypass middleware on static paths
  - `marked` 18.1.0: fixes cubic backtracking on unicode whitespace in link destinations
  - `@modelcontextprotocol/sdk` 1.32.1: accepts `tools/call` requests that omit arguments
  - `zod` 4.6.5: fixes memory retention in recursive schemas
  - `ip-address` 10.7.3: rejects overlong in-addr.arpa input early
  - `express-rate-limit` 8.7.1 moved along without a stated reason

## 3.0.109 - 2026-10-09
---

- Updated `@modelcontextprotocol/sdk` to 1.31.0 to fix reported security issues in it and its dependencies. Its Express-side packages moved along: `body-parser` 2.3.0, `qs` 6.16.0, `proxy-addr` 2.0.8 and `file-type` 21.3.2

## 3.0.108 - 2026-10-03
---

- Took over the first grouped Renovate patch PR:
  - `marked` 18.0.14: fixes markdown rendering bugs (list items with tabs, nested blockquotes, link reference labels)
  - `svelte` 5.57.1: fixes event listener cleanup and a few reactivity edge cases
  - CodeMirror and lezer moved along with them

## 3.0.107 - 2026-10-03
---

- Updated four packages to versions that fix published vulnerabilities:
  - `dompurify` 3.4.16: DOM XSS in `IN_PLACE` mode when a hook removes nodes
  - `hono` 4.13.7: XSS from unescaped strings in `hono/jsx`, `toSSG()` writing outside its output directory, memory exhaustion in `parseBody()`
  - `fast-uri` 3.1.8: inconsistent host case normalization via percent-encoded octets
  - `ip-address` 10.7.1: SSRF checks that missed IPv6 ranges (NAT64 local-use, link-local), crash on oversized input

## 3.0.106 - 2026-10-03
---

- Renovate now proposes dependency updates on its own, so security fixes no longer wait for someone to check by hand. Its PRs update `bun.lock` along with `package.json`, without which they would have broken the `--frozen-lockfile` Docker build. Security fixes arrive as one PR, patches as another, and major updates are only proposed when they fix a vulnerability

## 3.0.105 - 2026-09-22
---

- `bun run dev` now starts the Tailwind watcher alongside the server. On its own it served the committed `main.css`, which silently went stale whenever a template gained a new class until someone remembered to run `dev:css` in a second terminal. Ctrl-C stops both, and `dev:css` stays for standalone use

## 3.0.104 - 2026-09-22
---

- Fixed cron jobs that could run on top of themselves. The embedding backfill fires every 5 minutes, and a batch that took longer against a slow embedding provider let the next tick start alongside it, sending duplicate embed calls and racing writes. Backfill and backup now skip a tick and log it while the previous run is still active

## 3.0.103 - 2026-09-22
---

- Fixed a backup restore that moved items to the wrong account. Restoring another user's backup kept the original item IDs, so `INSERT OR REPLACE` overwrote that user's items and silently handed them to the importing account. Items from a foreign backup now get fresh IDs, while restoring your own backup still keeps them, so a re-import stays idempotent

## 3.0.102 - 2026-09-18
---

- Fixed a release pipeline that redeployed when it could not reach the registry. The check for "is this version already published" treated every failure of `docker manifest inspect` as "not yet", so an outage or an expired token looked like a new version and the job rebuilt and pushed `:latest` again. It now asks Forgejo's package API and reads the HTTP status, which tells the three cases apart, and stops the release when the question cannot be answered

## 3.0.101 - 2026-09-17
---

- Releases no longer depend on the workstation. Building and pushing the image ran locally through `scripts/build-docker.sh`, which needed a local Bun, a container runtime and a registry login; now a merge to `main` that changes the version is enough, and the Forgejo runner builds and pushes from there. The script stays as the manual fallback and takes `--no-bump` for a version that is already released. Only `main` publishes, so an unreviewed feature branch cannot reach the registry
- Fixed a test suite whose result depended on the filesystem. Spec files replaced shared modules with `mock.module`, which Bun applies to every file that runs afterwards, so the same commit passed locally and failed inside the image build where the file order differs. Stubs are now scoped to the file that creates them

## 3.0.99 - 2026-09-09
---

- Bumped the Docker build's Bun to 1.4.2 and `@types/bun` to 1.4.1 to match, so the types no longer describe a runtime ahead of what's actually installed

## 3.0.98 - 2026-09-08
---

- Synced the `@codemirror/state` and `@codemirror/view` overrides to the 6.7.4/6.43.11 direct dependency versions after a routine `bun update` bumped `dependencies` but left the pins behind again, the same drift fixed once before in 3.0.95/3.0.97; the pins now track the current versions
- Bumped the `fast-uri` override from 3.1.5 to 3.1.7. `bun audit` started flagging 3.1.5 itself with 4 high-severity host-confusion/SSRF advisories, so the pin set in 3.0.97 no longer covered the actual fix; 3.1.7 stays inside the `^3.0.1` range `ajv` allows
- Bumped zod to 4.5.4, simple-git-hooks to 2.14.0, and svelte to 5.57.0

## 3.0.97 - 2026-08-17
---

- Fixed `@codemirror` upgrades silently doing nothing. The `overrides` block restored in 3.0.95 still pinned `state` 6.7.0 and `view` 6.43.5, and `bun update` only ever rewrites `dependencies`, so every bump was reverted at install time and the versions in `package.json` no longer described what was installed. The pins now track the direct versions again, as 3.0.95 already required, and `state` moves to 6.7.1, `view` to 6.43.8 and `lang-markdown` to 6.5.2. The tree stays deduped, so the create and edit dialogs keep working; `state` 6.7.1 adds `@marijn/find-cluster-break` as a new runtime dependency
- Updated `@modelcontextprotocol/sdk` to 1.30.0 for the SSE keep-alive comment frames and the keep-alive timer lifecycle fix in the Streamable HTTP transport, which is what `/mcp` runs on. Its Content-Type validation is now stricter, matching on the parsed media type instead of a substring
- Cleared the 11 high advisories `bun audit` reported, all of them reaching us through `@modelcontextprotocol/sdk`, which hard-depends on express and hono for transports this server never loads. None of the affected packages survive tree-shaking into `dist`, and the runtime image copies only `dist`, so they were never present in production; the overrides exist to keep the audit signal readable rather than to close an exposure. `bun update` could not do it alone because the locked versions still satisfied their parents' ranges and were never re-resolved
- Bumped tailwindcss and `@tailwindcss/cli` to 4.3.3, svelte to 5.56.9, dompurify to 3.4.13, jose to 6.2.8 and marked to 18.0.9

## 3.0.96 - 2026-08-12
---

- Fixed hybrid search filling the result page with unrelated notes for any query that has few real matches, which made everything below the first hit worth ignoring and the hit count meaningless. The KNN arm asked sqlite-vec for a fixed `k = 50` and never selected the `distance` column, so every search pulled in 50 neighbours however far away they were, and the RRF merge then ranked the tail by "least far away" instead of by relevance; searching `webcam` returned the one webcam article followed by 49 VIM and Docker notes. The KNN query now orders by distance and cuts the tail before the merge, with a cutoff relative to each query's own best match rather than a fixed distance, because a fixed one tuned for `webcam` returns nothing at all for a German query against English notes and vice versa. The new `embedding.minSimilarity` and `embedding.relevanceBand` settings in `config.yaml` control the absolute ceiling and how far past the best match results are still kept, and `total` now reflects the filtered count, so pagination no longer walks through discarded rows

## 3.0.95 - 2026-07-27
---

- Fixed the markdown editor doing nothing when creating or editing an item, caused by duplicate `@codemirror` module instances in the dependency tree. The `overrides` block pinning `@codemirror/state`, `@codemirror/view` and `@codemirror/language` was removed in 3.0.92 because the direct dependencies happened to be consistent at the time; the next version bump re-split the tree, since the transitive packages accept `^6.0.0` and bun never re-resolved their already-locked older versions. Two module instances reached `EditorState.create` and the `instanceof` check threw `Unrecognized extension value in extension set`. The pins are back and now have to be updated alongside the direct dependencies

## 3.0.94 - 2026-07-19
---

- Closed an MCP auth gap where the `X-Username` header overrode a valid bearer token, letting a caller read another user's knowledge base by spoofing the header. The token is now authoritative when present (its user wins, `X-Username` is ignored) and an invalid or expired token is rejected instead of silently falling back to `X-Username`; reads without a token stay public via `X-Username`, matching the REST API. Also removed the wildcard `Access-Control-Allow-Origin` from `/mcp`, so it can no longer be called cross-origin from a browser

## 3.0.93 - 2026-07-18
---

- Made the login session lifetime operator-configurable through a new `auth.tokenExpiration` setting in `config.yaml`; it defaults to `7d` so existing behaviour is unchanged, but operators can now shorten or lengthen sessions without a code change and rebuild. Invalid duration strings are rejected at startup like the rest of the config

## 3.0.92 - 2026-06-26
---

- Reworked the landing, login, and register pages around a shared `LogoMark` component and a vertically centered card, giving signed-out users a more finished first impression; the home page now explains the product through a Collect/Organize/Find feature grid
- Redesigned the mobile header to use a light card surface with a bottom border instead of the solid primary bar, so it reads as part of the page chrome rather than a coloured banner; the brand wordmark moved to IBM Plex Sans for consistency with the rest of the type
- Item card previews now fade their last lines out only when the content actually overflows, instead of hard-clipping mid-line, and cards lift on hover on pointer devices to make the grid feel interactive
- Rendered code blocks show a language label that steps aside for the copy button on hover, making fenced snippets easier to scan
- The `theme-color` browser chrome now follows the in-app light/dark toggle rather than only the OS preference, so the address bar matches the theme the user actually selected

## 3.0.91 - 2026-05-19
---

- Consolidated all operator-level configuration into a single Zod-validated `config.yaml` (`embedding`, `backup`, `duplicate` sections), replacing the `app_settings` SQLite table and the scattered `EMBEDDING_*` environment variables; the server refuses to start if the file is missing or fails validation — no silent defaults. Migration 14 drops the `app_settings` table
- Replaced the implicit `EMBEDDING_PROVIDER`-unset toggle with an explicit `embedding.enabled` boolean; when enabled, `provider` and `model` are mandatory with no defaults, removing stale per-provider model defaults that could silently produce a dimension mismatch
- Removed the `PATCH /api/settings` endpoint and all operator toggles from the Settings UI; `GET /api/settings` is now read-only and `appSettingsRepository` was deleted, with all call sites rewired to the new `configService`
- Secrets stay environment-only (`OPENROUTER_API_KEY`, `HOWCANI_JWT_SECRET`); `config.yaml` is git-ignored and never contains secrets, and no `${VAR}` interpolation is performed
- Aligned path defaults for consistency: `DATABASE_URL`, `HOWCANI_CONFIG_PATH`, and `BACKUP_DIR` all default relative to the working directory and are pinned to `/data` by docker-compose; the compose `environment:` block was trimmed to only the four genuinely required variables (`NODE_ENV`/`PORT` are provided by the image)
- `docker-compose.yml`: dropped the `${HOWCANI_*}` interpolation knobs, removed the redundant `./data/backups` mount, and documented the pre-flight step of creating `config.yaml` before `docker compose up`

## 3.0.90 - 2026-05-13
---

- Added support for self-hosted llama.cpp as an embedding provider alongside OpenRouter, selectable at startup via `EMBEDDING_PROVIDER` (`openrouter` | `llamacpp`); `EMBEDDING_MODEL`, `EMBEDDING_DIMENSION`, and `EMBEDDING_ENDPOINT` (llama.cpp only) are now configurable
- Vector dimension is no longer hardcoded; migration 7 declares `vec_items` at the dimension configured via `EMBEDDING_DIMENSION`
- Added startup mismatch detection: if the stored embeddings differ from the configured provider/dimension, the server refuses to boot unless `EMBEDDING_ALLOW_DIMENSION_RESET=true` is set, in which case it wipes `item_embeddings` and recreates `vec_items` at the new dimension; detection also inspects the `vec_items` DDL so the wipe still fires when `item_embeddings` is empty after an interrupted previous reset
- Added a one-time startup self-check that verifies the live endpoint returns vectors of the configured dimension; wrong dimension is a fatal exit, network failure is a warning and the backfill cron retries
- Added model-aware task-prefix support: `nomic-embed-text-*` models automatically receive `search_query: ` / `search_document: ` prefixes; the document-prefix mode is encoded into the stored model identifier so a prefix-mode change triggers the same wipe path as a model or dimension change
- Backfill cron now sends up to 100 items per tick in one batched call via the provider's `embedBatch`; `LlamaCppProvider` chunks the wire request at 16 inputs to stay within proxy and llama.cpp request timeouts, `OpenRouterProvider` chunks at 100
- Added owner-auth debug route `GET /api/admin/search-debug?q=&limit=` returning FTS5, KNN, and RRF rankings side-by-side for embedding-quality comparison between providers
- Fixed ItemList regression where clearing the search input restored the previously saved value (pre-existing bug from PR #58)
- Refactored both providers onto a shared `BaseHttpEmbeddingProvider` for OpenAI-compatible `/v1/embeddings` endpoints (~80 lines deduplicated)

## 3.0.89 - 2026-05-13
---

- Fixed CodeMirror editor failing to load by pinning sub-dependency versions via npm `overrides` (`@codemirror/state` 6.6.0, `@codemirror/view` 6.42.1, `@codemirror/language` 6.12.3) and removing the now-redundant top-level `codemirror` package

## 3.0.88 - 2026-05-11
---

- Upgraded eight npm packages: `@codemirror/language` 6.12.2 → 6.12.3, `@codemirror/state` 6.5.4 → 6.6.0, `@codemirror/view` 6.39.15 → 6.42.1, `dompurify` 3.4.1 → 3.4.2, `jose` 6.2.2 → 6.2.3, `marked` 18.0.2 → 18.0.3, `svelte` 5.55.4 → 5.55.5, `zod` 4.3.6 → 4.4.3
- Reviewed the changelogs for the three minor bumps (`@codemirror/state`, `@codemirror/view`, `zod`) and confirmed none of the stricter behaviors affect the current call sites

## 3.0.87 - 2026-05-11
---

- Adopted `fallow` as a static dead-code analyzer; added `.fallowrc.json` with spec files and orchestration scripts as entry points, and ignored `codemirror` as a transitive dependency
- Promoted six previously transitive packages to direct dependencies: `@codemirror/language`, `@codemirror/state`, `@codemirror/view`, `@lezer/highlight`, `tailwindcss`, `zod`
- Swept the initial fallow baseline to zero: removed 21 unused exports, 5 unused class members, 7 orphan functions, 12 type exports demoted to private, 2 orphan interfaces, and a dead `services/index.ts` barrel
- Removed the unused `svelte-check` dev-dependency
- Added `bun run lint:dead` script and ignored `public/index.html` so fallow no longer warns about its build-output asset paths
- Documented the fallow configuration and zero-baseline policy in the new `dead-code-analysis` OpenSpec capability

## 3.0.85 - 2026-05-04
---

- Integrated GitNexus MCP server for code-intelligence tooling: impact analysis, execution flow tracing, and rename-aware refactoring; added guidance to `CLAUDE.md` on when to use each GitNexus tool
- Updated npm packages to their latest versions
- Bumped Bun runtime from 1.3.10 to 1.3.13 in `Dockerfile`
- Added YAML document start marker (`---`) to `docker-compose.yml`

## 3.0.83 - 2026-04-17
---

- Migrated scheduled jobs (daily backup and 5-minute embedding backfill) from `setInterval` to `Bun.cron` (Bun 1.3.12+)
- Collapsed five per-user scheduling columns on `users` into a new global `app_settings` singleton table (enforced via `CHECK(id = 1)`)
- Introduced `SchedulerService` singleton that owns both cron handles and re-registers them on `PATCH /api/settings` without a server restart
- Worked around Bun.cron 1.3.12's silently-ignored `timezone` option by converting server-local `HH:MM` to a UTC cron expression at registration time
- Rejected invalid `backup_time` values with `RangeError`; per-user backup failures are tolerated and a succeeded/failed summary is logged
- Read `semantic_search_enabled` and `duplicate_threshold` from `app_settings` in `ItemService` and the MCP tool
- Settings are now global: any authenticated user can read and update them via `/api/settings`

## 3.0.82 - 2026-03-15
---

- Fixed 30 test failures caused by Bun `mock.module` leaks between service test files; preserved real class exports when mocking singletons and added defensive re-mocks for barrel import leaks
- Added Biome `noCommonJs` lint rule and replaced all existing `require()` calls with ESM imports

## 3.0.81 - 2026-03-14
---

- MCP read tools (`search_items`, `list_items`, `get_item`, `list_tags`, `get_related_items`) now accept a Bearer token as an alternative to the `X-Username` header for user identification; username resolution is cached at construction time to avoid repeated JWT verification

## 3.0.80 - 2026-03-14
---

- Replaced all `@layer components` button classes with a reusable `Button.svelte` component (14 variants, 3 sizes, `href` support for SPA link rendering); migrated remaining simple CSS classes to Tailwind v4 `@utility` blocks; removed the `@layer components` block entirely from `app.css`

## 3.0.79 - 2026-03-12
---

- Added backup restore via file upload to the Settings page: users can upload a `.json` backup file, optionally wipe existing data before importing, and receive a success message with the imported item count; restores preserve original item IDs and timestamps for idempotent re-imports; cross-user and cross-instance imports are supported

## 3.0.78 - 2026-03-12
---

- MCP read tools (`search_items`, `list_items`, `get_item`, `list_tags`, `get_related_items`) no longer accept a `username` argument — the `X-Username` request header is now the sole source of user identity, simplifying tool schemas and reducing noise in LLM prompts

## 3.0.77 - 2026-03-11
---

- MCP read tools (`search_items`, `list_items`, `get_item`, `list_tags`, `get_related_items`) now accept an optional `username` argument — falls back to the `X-Username` request header when omitted, enabling MCP clients to set a default user once at the connection level
- Added CORS support to the `/mcp` endpoint so browser-based clients (MCP Inspector) can connect cross-origin
- Added `docs/mcp-setup.md` with client configuration examples for Claude Code, AI agents, and MCP Inspector

## 3.0.76 - 2026-03-10
---

- Added "Your backups" section to the Settings page: lists daily backup files with date, formatted size, and a download button; shows a distinct error state on fetch failure and an empty state when no backups exist
- Added `GET /settings/backups` and `GET /settings/backups/:filename` API routes (auth-required, ownership-checked, TOCTOU-safe file serving via `Bun.file.size`)
- Extracted backup list logic into a self-contained `BackupSection.svelte` component
- Added `getBackupDir()` helper to `backup.service.ts` for lazy `BACKUP_DIR` resolution, eliminating duplicated fallback strings across route handlers

## 3.0.75 - 2026-03-10
---

- Fixed footer disappearing on mobile after pull-to-refresh: replaced `h-dvh` with `fixed inset-0` on the app shell container so it always fills the visual viewport regardless of address bar state or browser version

## 3.0.72 - 2026-03-09
---

- Tightened spacing in the mobile tag strip area: reduced bottom margin on the "Filtered by" row (`mb-3` → `mb-2`), reduced top padding on the chip scroll container (`1rem` → `0.5rem`), and reduced bottom padding on the strip wrapper (`pb-2` → `pb-1`)

## 3.0.71 - 2026-03-09
---

- Refactored ItemList page to use an app shell layout: header, tag sidebar, item list, and footer are now fixed-height independent regions instead of a single document scroll. The tag sidebar scrolls independently from the item list, the "Filtered by" strip is pinned above the scroll area without layout jumps, and the footer is always visible at the bottom of the viewport. Addressed code review findings: fixed nested `<aside>` landmark regression, corrected `scrollReveal` fallback for bounded scroll containers, removed dead `noPaddingTop` prop from Layout, and updated the OpenSpec spec to reflect footer visibility.

## 3.0.69 - 2026-03-09
---

- Fixed tag chip strip and active filter row sticky positioning across all viewports: chips no longer move on scroll on phones, tablets, or desktop. Correct sticky offsets per device (phones: 7.25rem, tablets/desktop: 3.5rem). Added gradient fade on chip strip right edge as scroll affordance.

## 3.0.68 - 2026-03-09
---

- Updated dependencies: dompurify 3.3.2, jose 6.2.1, marked 17.0.4, svelte 5.53.7, svelte-check 4.4.5, @types/bun 1.3.10

## 3.0.67 - 2026-03-08
---

- Added comet shimmer animation to the logo on page load — the "H" mark shimmers for ~4.5 seconds then settles to its normal colour

## 3.0.65 - 2026-03-07
---

- Reduced masonry column min-width from `32rem` to `26rem` to ensure two columns render on the OnePlus Pad 3 in landscape mode (CSS viewport: 1292px)
- Extracted the column width into a `--card-min-width` CSS variable to avoid repetition across the three masonry layout fallbacks

## 3.0.64 - 2026-03-07
---

- Fixed backup files not persisting across container restarts — backup directory is now mounted as a dedicated volume (`HOWCANI_BACKUP_DIR` on host → `/data/backups` in container) instead of writing to the container's ephemeral filesystem
- Empty string for `BACKUP_DIR` env var now correctly falls back to `/data/backups` (changed `??` to `||`)
- Healthcheck now uses `/api/health` endpoint instead of the root path
- Added `HOWCANI_BACKUP_DIR` to `.env.example` for operator discoverability

## 3.0.63 - 2026-03-07
---

- Fixed false "new version available" banner appearing on fresh page load after deployment — `onUpdateAvailable` now fetches `/api/health` and suppresses the banner when the server version matches the client's `APP_VERSION`
- Non-2xx responses from `/api/health` and fetch/parse errors now suppress the banner rather than triggering it, avoiding false positives during rolling deploys
- Fixed a secondary issue where the `updatefound` listener was never registered if a waiting SW was present on load, causing future deployments to go undetected during the session

## 3.0.61 - 2026-03-07
---

- Added `version` field to `GET /api/health` response, sourced from the `APP_VERSION` build-time constant (production) or `Bun.env.npm_package_version` (dev mode)
- Fixed unknown API routes returning 500; they now correctly return 404
- Replaced all hardcoded HTTP status codes and message strings in `src/server/index.ts` with `http-status-codes` constants and `getReasonPhrase`

## 3.0.60 - 2026-03-07
---

- Persisted active tag filters and search term per user in `localStorage` under `howcani_filter_<username>` as `{ tags, search }`, surviving navigation and app reopen
- Replaced URL query parameter approach for search with a global `$state` singleton (`search-state.svelte.ts`) shared between `Header` and `ItemList` without a common store instance
- Clearing the search box now immediately writes an empty string to `localStorage`, preventing stale search terms from being restored on page remount
- Added `console.warn` logging for `localStorage` read and write failures to aid debugging when storage is disabled or quota is exceeded

## 3.0.59 - 2026-03-06
---

- Strengthened all UI animations: page transitions now use a larger shift (40px + 12px diagonal) with 280ms `cubicOut` easing; scroll-reveal cards animate with 28px lift and a spring curve (`cubic-bezier(0.16, 1, 0.3, 1)`) and a per-card stagger of 50ms (capped at 300ms) for a cascading wave effect
- Modal open animation now scales from 88% with a −20px vertical drop-in (was an imperceptible 5% scale change at 95%)
- Theme toggle replaced the default View Transitions cross-fade with a radial `clip-path` circle expanding from the toggle button position
- Fixed masonry layout fallback: replaced `display: grid` (fixed row heights caused gaps below short cards) with `columns: 32rem` (CSS multi-column, gap-free in all browsers); native `display: grid-lanes` (Chromium 144+) and `grid-template-rows: masonry` (Firefox Nightly) now include proper column specs

## 3.0.58 - 2026-03-03
---

- Added polished UI animations using Svelte built-ins, the View Transitions API, and CSS `@starting-style` — no new dependencies
- Page navigation now slides in from the right using a symmetric `transition:fly` (150ms) on a `{#key path}` block, avoiding the layout shift that separate `in:`/`out:` directives cause
- Item cards reveal progressively as they scroll into the viewport via a `scrollReveal` Svelte action (IntersectionObserver-based with a 200ms `setTimeout` fallback for mobile Android, where the observer may fire before layout is stable after a page transition)
- Item cards fade out on removal with `out:fade`; the existing CSS `animationDelay` stagger and `fade-in` class have been removed from `ItemCard`
- Modal dialogs now scale up from 95% opacity on open and animate out on close using `@starting-style` + `transition-behavior: allow-discrete` on the native `<dialog>` element — no Svelte component changes required
- Theme toggle cross-fades between light and dark using `document.startViewTransition()` with a synchronous fallback for Firefox

## 3.0.56 - 2026-03-03
---

- Fixed backup scheduler timezone mismatch: added `TZ` environment variable (default `Europe/Berlin`) to `docker-compose.yml` so the container's local time matches the user-configured backup time

## 3.0.55 - 2026-03-02
---

- Added scheduled per-user daily backup: users can enable daily backups, configure a backup time (HH:MM), and set a retention period (1–30 days) in the Settings page; the server runs a per-minute cron that writes `<username>-backup-YYYY-MM-DD.json` files to `./data/backups/` and prunes old files automatically
- Added configurable backup time column to the users table (migration 12) with `updateBackupTime` repository method and settings service support including HH:MM format validation
- Added comprehensive test coverage for `backup.service.ts` (16 tests covering `fetchItemsForUser`, `pruneOldBackups`, `runBackupForUser`, and `runScheduledBackups`)
- Fixed UTC/local date mismatch in backup pruning logic; backup JSON fields use camelCase (`exportedAt`, `createdAt`, `updatedAt`)

## 3.0.54 - 2026-03-02
---

- Added settings icon link to the mobile header bar, visible only when authenticated, matching the desktop header's gear icon and placement
- Tightened spacing in the DuplicatesSection duplicate pairs list

## 3.0.53 - 2026-03-01
---

- Migrated `MarkdownEditor` from CodeMirror 5 (maintenance-only) to CodeMirror 6: the component now uses the `EditorView` API, `Compartment` for dynamic read-only toggling, and `@codemirror/lang-markdown` for GFM syntax highlighting; the external props interface (`value`, `onChange`, `disabled`, `placeholder`) is unchanged

## 3.0.49 - 2026-03-01
---

- Moved the generated service worker (`sw.js`) from `public/` to `dist/` so it is treated as a build artifact and not tracked by Git; in production the versioned file is served from `dist/`, in development the static placeholder from `public/` is used

## 3.0.48 - 2026-03-01
---

- Reorganized client components into feature-based subdirectories: `common/` for shared components, `item-detail/` for ItemDetail-specific panels, `layout/` for app shell components, and `tags/` for tag management; existing `itemlist/` and `settings/` subdirectories are unchanged

## 3.0.47 - 2026-02-28
---

- Added automatic version update detection via a minimal service worker: when a new version is deployed, a dismissible banner appears at the bottom of the page prompting the user to refresh; the check runs every 5 minutes in the background without requiring a manual page reload

## 3.0.44 - 2026-02-27
---

- Improved mobile UX: the entire item card is now tappable — clicking/tapping anywhere on a card navigates to the item detail page; clicks on links, buttons, and other interactive elements are handled by those elements only (guard pattern with `closest()`)

## 3.0.43 - 2026-02-26
---

- Added duplicate detection via KNN vector similarity: new `GET /api/:username/items/:id/duplicates` endpoint and `DuplicatesPanel` component in the item detail sidebar showing semantically near-identical items with relevance scores
- Added global duplicates overview: new `GET /api/:username/duplicates` endpoint and collapsible `DuplicatesSection` in Settings listing all duplicate pairs across the knowledge base; section lazy-loads on first expand to avoid O(n²) query on page load
- Added per-user `duplicate_threshold` setting (integer 50–100%, default 80%) stored in the `users` table (migration v10); Settings page shows a debounced threshold input with auto-save on blur; changing the threshold while the duplicates section is open re-fetches the list
- Added catch-all error handler to the Elysia API that returns JSON for all unhandled errors, preventing "Network error occurred" on the client
- Fixed `clearTestDatabase()` to also clear `item_embeddings` and `vec_items` tables between tests

## 3.0.42 - 2026-02-26
---

- Updated all dependencies to their latest versions (svelte 5.53.5, elysia 1.4.26, @modelcontextprotocol/sdk 1.27.1, marked 17.0.3, and others); pinned codemirror to 5.65.19 as v6 has an incompatible API
- Removed unused ESLint dependencies (`@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `typescript-eslint`, `globals`) left over from the Biome migration in January
- Removed leftover `eslint-disable-next-line` comments from 3 server files

## 3.0.41 - 2026-02-25
---

- Fixed `TagDeleteConfirmModal` cancel button being disabled and delete spinner showing on re-open — `loading` state was not reset when the modal opened
- Replaced Tailwind CDN with a build-time CSS pipeline using `@tailwindcss/cli`; theme config moved from inline script to `@theme` in `src/styles/app.css`
- Introduced semantic component classes (`.card`, `.btn-*`, `.input`, `.dialog`, `.dialog-title`, and more) via `@apply` in `src/styles/app.css`, replacing dense inline utility strings across all Svelte components
- Extracted 9 additional repeated utility patterns into semantic classes: `.dialog-subtitle`, `.modal-cancel`, `.modal-submit`, `.modal-delete`, `.dropdown-item`, `.auth-label`, `.auth-title`, `.auth-footer`, `.auth-link`
- Fixed modal dialog centering lost after Tailwind v4 preflight reset (`m-auto` added to `.dialog`)
- Fixed `.modal-cancel` missing disabled state styles (`disabled:opacity-50 disabled:cursor-not-allowed`)
- Changed relevance badge style to outlined (colored border, transparent fill) for a more subtle appearance

## 3.0.39 - 2026-02-25
---

- Fixed Docker image `Created` timestamp showing "46 years ago" by unsetting `SOURCE_DATE_EPOCH` and passing `--timestamp` explicitly to the build command

## 3.0.37 - 2026-02-24
---

- Related items now display relevance scores as colored pill badges — green for strong matches (≥ 80%), amber for medium (≥ 60%), grey for weak
- Relevance scores are normalized relative to the top result, so the closest match always shows 100% and others scale proportionally
- Refactored badge color logic into a `badgeClass` function for cleaner Svelte template code

## 3.0.36 - 2026-02-24
---

- Redesigned item detail page with a two-column grid layout — article on the left, related items sidebar on the right (collapses to single column on mobile)
- Related items panel now auto-loads on mount instead of requiring a toggle click; removed the accordion pattern
- Article card uses adaptive height: sizes to content for short answers, caps at viewport height with an internal scrollbar for long content
- Article metadata (title, tags, dates, actions) stays fixed while only the answer content scrolls on desktop
- Back button on item detail page is now sticky on mobile, remaining visible while scrolling
- Tag chips on the item list page are now sticky on mobile, staying pinned below the search bar while scrolling

## 3.0.33 - 2026-02-23
---

- Added `get_related_items` MCP tool that returns up to 5 semantically similar items for a given item ID via KNN vector search, consistent with the web UI related items panel

## 3.0.32 - 2026-02-23
---

- Added "Related items" panel to the item detail page, showing up to 5 semantically similar items via KNN vector search
- Panel is collapsed by default and lazy-loads results on first expand, with no duplicate API calls on re-expand
- Added public `GET /api/:username/items/:id/related` endpoint returning similar items using cosine distance on stored embeddings
- Panel resets state correctly when navigating between items, preventing stale results from a previous item

## 3.0.31 - 2026-02-21
---

- Improved search relevance by filtering German and English stop words and switching to AND logic for FTS5 queries
- Added ASCII umlaut normalization (ae→a, oe→o, ue→u) to match unicode61 tokenizer diacritic handling
- Migrated FTS5 index to unicode61 tokenizer with `remove_diacritics 1` for better umlaut and diacritic support
- Rebalanced hybrid search from 200/20 to 50/50 FTS5/KNN candidates for equal weighting in RRF ranking
- Added app version logging at startup, baked into the bundle at build time from package.json

## 3.0.29 - 2026-02-21
---

- Added vector-based semantic search with hybrid FTS5 + KNN ranking using Reciprocal Rank Fusion (RRF)
- Added per-user opt-in toggle for semantic search in the Settings page
- Added cron job to backfill missing or stale embeddings every 5 minutes
- Fixed stale embedding detection to recover failed update embeddings during cron backfill
- Fixed Docker image to include sqlite-vec native extension (`vec0.so`) in the runtime stage
- Updated `docker-compose.yml` to remove deprecated `version` field and add semantic search vars to `.env.example`

## 3.0.27 - 2026-02-19
---

- Added copy-to-clipboard overlay button on code blocks in markdown answers (#18)
- Added `update_item` tool to the built-in MCP server (#17)
- Auto-login to Forgejo container registry using `$FORGEJO_TOKEN` when no existing authentication is cached (#19)
- Renamed Forgejo token environment variable for consistency

## 3.0.26 - 2026-02-17
---

- Show timestamps with date and time on the detail page for desktop and tablet displays, matching the listview format; mobile keeps date-only (closes #13)
- Use the same edit icon on the detail page as on listview item cards for visual consistency (closes #13)
- Show all tags on item cards in the listview without truncation, removing the `+N` overflow indicator (closes #11)
- Show both created and updated timestamps on item cards on desktop and tablet displays, formatted without seconds (closes #12)
- Updated timestamp is only shown when it differs from the creation timestamp (i.e. the item has been edited)
- Mobile displays show only the creation timestamp to preserve space

## 3.0.23 - 2026-02-16
---

- Added MCP server with Bearer token header-based authentication for knowledge base access
- Added Claude Code slash commands (`/howcani-create`, `/howcani-search`) for quick knowledge base interaction
- Added global error handler to prevent sensitive data exposure in validation errors
- Fixed `/api-token` endpoint to accept string input for the `days` parameter
- Fixed FTS5 full-text search to use OR logic instead of AND for broader keyword matching
- Updated README with complete MCP authentication setup and environment variable configuration

## 3.0.22 - 2026-02-15
---

- Fixed SPA routing issue where page refresh on nested routes (e.g., `/username/items/123`) resulted in white page due to JavaScript failing to load
- Removed broken SPA fallback that served raw HTML instead of HTMLBundle, now delegating to Bun's routes map for proper module serving
- Added production chunk file serving from dist directory to handle bundled assets
- Added `publicPath: '/'` to build configuration to generate absolute paths instead of relative paths for assets, preventing path resolution issues on nested routes

## 3.0.21 - 2026-02-15
---

- Replacing curl with bun for Docker healthcheck since slim image lacks curl

## 3.0.20 - 2026-02-15
---

Complete rewrite of the application from ground up with a new architecture and modern tooling.

### Architecture
- Replaced SvelteKit with Bun runtime and Elysia backend framework
- SQLite with FTS5 full-text search as the single database
- Layered backend architecture: routes, services, repositories
- Spec-driven development workflow using OpenSpec

### Frontend
- Svelte 5 with runes ($state, $derived, $effect, $props)
- Client-side SPA router with parameterized routes
- Tailwind CSS via CDN with custom design token system (HSL variables)
- Markdown rendering with syntax highlighting for code blocks
- CSS Grid layout with progressive enhancement to native masonry (grid-lanes)
- Responsive design with mobile-first approach

### Features
- JWT-based authentication with login and registration
- Full CRUD for knowledge base items (questions and answers)
- Tag management with color-coded badges and filtering
- Full-text search across questions, answers, and tags
- Infinite scroll with automatic lazy loading
- Sticky tag sidebar with independent scrolling
- Mobile tag navigation with hamburger menu overlay
- Unified user icon for authentication control
- Dark mode support
- Version display in footer from package.json

### Deployment
- Docker deployment with unified fullstack build
- Web app manifest for Android installability (PWA)
- SVG favicon and inline header logo
- Environment-based database path selection

### Developer Experience
- Biome for linting and formatting (replacing ESLint and Prettier)
- Nix flake with direnv for reproducible development environment
- GitHub data migration tool (JSON export/import)

## 2.3.0 - 2025-11-26
---

- Migration to Svelte 5
