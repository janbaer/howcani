> **Status:** Final — 2026-10-24
> **Open:** —

# Backup

## Export is on demand, the database backup lives elsewhere

Portabase backs up `howcani.db`, so the app has no backup job and writes no files. The export is built per request and carries what restore reads: question, answer, tag names and timestamps. Tag colors are not in the file, so a restore that clears existing data first resets them. A new item column has to be added to export and restore together; the round-trip test fails otherwise.

Satisfies: R21 · Origin: #233 · Date: 2026-12-16

## Restore keeps IDs only for the same user

If the backup's `username` equals the authenticated user, items keep their IDs and are upserted, so a re-import is idempotent. Otherwise every item gets a fresh UUID: without that, a backup of `jan` imported into `jana` replaced and re-owned 306 of jan's items. Restoring the same foreign backup twice duplicates items; `clearBeforeRestore` is the replace-everything path. Deterministic IDs were rejected because they bring the ownership bug back. Tags resolve by name, since IDs are not portable. The file is validated completely before any write, and clear plus insert run in one transaction.

Satisfies: R14, R2 · Origin: #78, #129 · Date: 2026-03-12, 2026-09-22
