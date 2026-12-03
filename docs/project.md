# Project Context

## Purpose
HowCanI is a personal knowledge base application for storing, organizing, and retrieving FAQ-style items. While designed to support multiple users, it primarily serves a single user hosting it in their home lab. The application allows public viewing of knowledge items while requiring authentication for content management.

## Tech Stack
- **Runtime**: Bun (modern JavaScript runtime)
- **Backend Framework**: Elysia
- **Frontend**: Svelte 5 with runes
- **Database**: SQLite with FTS5 for full-text search
- **Authentication**: JWT using jose library; login either by username and password (`auth.provider: local`) or via an OIDC provider such as Pocket ID using openid-client (`auth.provider: oidc`)
- **Testing**: Bun test (built-in)
- **Language**: TypeScript

## Project Conventions

### Code Style
- Follow clarity over cleverness principle
- Descriptive names that reveal intent (functions as verbs, classes as nouns, booleans as questions)
- Keep functions small and focused (single responsibility)
- No unnecessary comments (code should be self-explanatory)
- Respect `.editorconfig` settings
- Use `http-status-codes` library for HTTP status codes (never hardcoded numbers)
- Imports and exports must be alphabetically sorted (enforced by Biome)
- Use `node:` protocol for Node.js built-in modules (e.g., `node:fs`, `node:path`)
- Prefer explicit null checks over non-null assertions (`!`); Biome does not enforce this (`noNonNullAssertion` is off)
- Following modern Svelte 5 development best practices. Running always the command /svelte5-best-practises at least once per session to have the best knowledge.

### Architecture Patterns
- **Clean Architecture**: Domain logic separate from framework code
- **SOLID Principles**: Well-designed, maintainable code
- **Layer Separation**: Pure business rules with no framework dependencies in domain layer
- **Dependency Direction**: Framework depends on domain, never reverse

### Layer Access Rules

Services follow strict layer separation for maintainability and testability:

| Layer | Can Access | Cannot Access |
|-------|------------|---------------|
| Routes, MCP tools, cron jobs and other callers | Services | Repositories, Domain (except types) |
| Services | Own Repository, Other Services | Other Repositories |
| Repositories | Domain, Database | Services, Other Repositories |
| Domain | Nothing | Everything else |

The binding wording of this rule, including its one exception, is in `.code-review.md`.

This enables:
- Cleaner mocking in tests (mock services, not multiple repositories)
- Single point of change for entity access patterns
- Clear ownership of business logic per entity

### Testing Strategy
- **Test-First for Core Logic**: Domain models, API endpoints, business rules, database operations
- **Test-After for UI**: Frontend components tested after implementation or manually
- **Co-located Tests**: Tests live alongside code using `.spec.ts` naming convention
- **Layered Testing**:
  - Route tests: stub service singletons with `stubMethods()` (`src/server/test-stubs.ts`), test HTTP handling
  - Service tests: stub repository singletons with `stubMethods()`, test business logic
  - `mock.module()` is avoided in spec files — it replaces a module for every spec file that runs afterwards in the same process, so the suite's result depends on the filesystem's file order
  - Repository tests: Use real SQLite in-memory database, test data access
- **Tools**: Bun test with pytest-style Arrange-Act-Assert structure
- **Lint**: Always run `bun run lint` and `bun run build` before committing. Fix all reported errors. The build catches broken module resolution that lint cannot detect.

### Dead Code
- `bunx fallow dead-code` (`bun run lint:dead`) runs in the `pre-push` hook and exits 1 on any finding. The baseline is zero unused exports, type exports, component props and misplaced dev dependencies.
- `svelte` and `bun-plugin-svelte` stay in `devDependencies`: the Docker builder stage installs them and the runtime image only copies `dist/`. They are listed in `ignoreDependencies`, otherwise fallow reports them as dev dependencies used in production.
- Packages imported directly must be listed in `package.json`; relying on transitive dependencies is not allowed, they can vanish silently.
- `.fallowrc.json` declares spec files and the orchestration files fallow cannot discover (`build-client.ts`, `scripts/bump-version.ts`, `public/sw.js`) as `entry`, not as `ignorePatterns`. Ignoring specs would make code used only by tests look unused, and `fallow fix` would delete it.
- An intentional exception gets `// fallow-ignore-next-line <category>` plus a one-line reason.

### Requirements and Design
- `docs/requirements.md` lists what the project must do (R1, R2, ...). `docs/design.md` records project-wide decisions and lists the area documents under `docs/services/`.

### Git Workflow
- Feature branches for development
- Clear commit messages (no "Generated by Claude" messages)
- Tests must pass before committing
- Commit when one logical change is complete

## Domain Context
**Core Entities**:
- **User**: Knowledge base owner with username, email, password
- **Item**: FAQ entry with question + markdown answer
- **Tag**: Colored labels for organizing items (many-to-many with items)

**Key Concepts**:
- Public-first viewing (no auth required to read)
- Owner-only editing (JWT auth for mutations)
- Username-based URL namespacing (`/jan/items/123`)
- Full-text search across questions and answers
- Tag suggestions to prevent duplicates

**Frontend Guidelines**
- Frontend code follows layer separation similar to the backend
- **Pages** (`src/client/pages/`): Routing, lifecycle effects, template rendering. Thin orchestration only.
- **Stores** (`src/client/stores/`): Reactive state management and business logic using Svelte 5 `$state` runes. Instance-based classes (not singletons) for per-page state. Named `*.store.svelte.ts`.
- **Components** (`src/client/components/`): Reusable UI pieces receiving data via `$props()`. No direct API calls. Organized into subdirectories by feature: `common/` (shared across pages), `item-detail/` (ItemDetail-specific), `itemlist/` (ItemList-specific), `layout/` (app shell), `settings/` (Settings-specific), `tags/` (tag management).
- **Lib** (`src/client/lib/`): API clients, utilities, and global singletons (auth, router, theme). Named `*.svelte.ts` when using runes.
- Pages create store instances and wire them to effects; stores handle data fetching, optimistic updates, and state mutations; lib modules handle REST communication with the backend

## Important Constraints
- Personal use (single primary user, designed for multi-user)
- Hosted in home lab, accessible via Wireguard VPN
- SQLite only (no separate database server)
- YAGNI ruthlessly (build only what's needed now)
- The `@codemirror/state`, `view` and `language` overrides in `package.json` must stay, and must reference the direct dependency (`"$@codemirror/state"`), never a fixed version. The transitive `@codemirror` packages declare `^6.0.0`, so bun keeps already-locked older copies and nests them next to the hoisted one. Two module instances reach `EditorState.create`, the `instanceof` check throws "Unrecognized extension value in extension set", and the create and edit dialogs stop working. A fixed override version breaks Renovate, which only bumps `dependencies`: bun then installs the stale override version.

## External Dependencies
- GitHub Issues API (for one-time data migration from previous version)
- MCP server protocol for AI assistant integration (stateless HTTP endpoint at `/mcp`)
