> **Status:** Final — 2026-10-24
> **Open:** —

# Backup

## Export is on demand, the database backup lives elsewhere

Portabase backs up `howcani.db`, so the app has no backup job and writes no files. The export is built per request and carries what restore reads: question, answer, tag names and timestamps. Tag colors are not in the file, so a restore that clears existing data first resets them. A new item column has to be added to export and restore together; the round-trip test fails otherwise.

Satisfies: R21 · Origin: #233 · Date: 2026-12-16

## Restore keeps IDs only for the same user

If the backup's `username` equals the authenticated user, items keep their IDs and are upserted, so a re-import is idempotent. Otherwise every item gets a fresh UUID: without that, a backup of `jan` imported into `jana` replaced and re-owned 306 of jan's items. Restoring the same foreign backup twice duplicates items; `clearBeforeRestore` is the replace-everything path. Deterministic IDs were rejected because they bring the ownership bug back. Tags resolve by name, since IDs are not portable. The file is validated completely before any write, and clear plus insert run in one transaction.

Satisfies: R14, R2 · Origin: #78, #129 · Date: 2026-03-12, 2026-09-22

## Import updates existing items in place and drops their embedding rows

`INSERT OR REPLACE` deletes the old row without firing the delete trigger, because `recursive_triggers` is off. Each re-import therefore left a stale entry in `items_fts`. The import now uses `ON CONFLICT(id) DO UPDATE`, which keeps the rowid and fires the update trigger. Migration 15 rebuilds the index once for databases that were already damaged, including older database backups restored later.

The import deletes the `item_embeddings` row of every imported item, because the file can carry an older `updatedAt` and the backfill would then skip a changed text. All imported items are embedded again, also unchanged ones, which saves comparing texts. `vec_items` stays untouched, so semantic search uses the old vectors until the backfill has run; related items and duplicates are missing until then.

Satisfies: R5, R7, R14 · Origin: #235 · Date: 2026-12-16
