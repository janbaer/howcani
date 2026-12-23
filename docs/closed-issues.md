# Closed issues

Issues closed without (further) implementation, and why. Check here before opening an issue for the same topic again.

| # | Title | Closed | Reason |
| --- | --- | --- | --- |
| 110 | Real DB snapshot instead of JSON | 2026-12-09 | `howcani.db` is backed up by Portabase (`ansible-homelab`, `services/portabase`), and backup and restore were tested when Portabase was introduced. The JSON backup was only a stopgap and will be removed in a follow-up; the JSON export stays. |
| 167 | Evaluate `bun fmt` instead of Biome | 2026-12-09 | Small gain, Biome stays as linter anyway. Superseded by #239, which replaced Biome as a whole. |
| 116 | Sliding session | 2026-12-09 | Prod uses OIDC with 30-day tokens; a new login is one SSO click. |
| 114 | API tokens without revocation | 2026-12-09 | Risk accepted for a single-user app; a leaked token is handled by rotating `HOWCANI_JWT_SECRET`. |
| 109 | Duplicate API wrapper in the client | 2026-12-09 | The backup calls use `send()` now; the rest is cosmetic. |
| 108 | Search state with three owners | 2026-12-09 | Refactoring a working feature, no reported bug. |
| 107 | UI duplicates (modals, header, spinner) | 2026-12-09 | No user impact. |
| 106 | Eager tag cache / N+1 in the public path | 2026-12-09 | No measurable effect with one user and about 300 items. |
| 105 | Split `item.repository.ts` | 2026-12-09 | Nice to have; the duplicated RRF only affects the debug view. |
| 104 | No shared type layer | 2026-12-09 | Would prevent drift, but fixes no known bug. |
| 64 | Unify the logo on desktop and mobile | 2026-12-09 | Duplicate of #107. |
| 30 | Markdown export | 2026-12-09 | The JSON export and MCP already give access to the data. |
| 28 | View for stale items | 2026-12-09 | Nice to have, untouched since February. |
| 25 | Bookmarklet / quick capture | 2026-12-09 | Capturing runs through MCP (`create_item`) today. |
| 24 | Tag suggestions via embeddings | 2026-12-09 | Prefix autocomplete exists, and items from MCP get their tags from Claude. |
