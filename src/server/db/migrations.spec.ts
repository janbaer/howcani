import { Database } from 'bun:sqlite';
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { load } from 'sqlite-vec';
import * as database from './database';
import { db, setDatabase } from './database';
import { runMigrations } from './migrations';
import { setupTestDatabase } from './test-helpers';

function findVecItemsDdl(): string | undefined {
  return db.query<{ sql: string }, []>("SELECT sql FROM sqlite_master WHERE name = 'vec_items'").get()?.sql;
}

describe.each([1536, 768])('migrations at embedding dimension %i', (dimension) => {
  beforeAll(() => {
    setupTestDatabase({ embedding: { dimension } });
  });

  test('sqlite-vec extension is loaded', () => {
    const result = db.query<{ v: string }, []>('SELECT vec_version() as v').get();
    expect(result?.v).toMatch(/^v0\./);
  });

  test('item_embeddings table exists after migration 6', () => {
    const result = db
      .query<{ name: string }, [string]>("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
      .get('item_embeddings');
    expect(result?.name).toBe('item_embeddings');
  });

  test('item_embeddings has correct columns', () => {
    const cols = db.query<{ name: string }, []>('PRAGMA table_info(item_embeddings)').all();
    const names = cols.map((c) => c.name);
    expect(names).toContain('item_id');
    expect(names).toContain('embedding');
    expect(names).toContain('model');
    expect(names).toContain('created_at');
  });

  test('vec_items virtual table has the configured dimension after migration 7', () => {
    expect(findVecItemsDdl()).toContain(`float[${dimension}]`);
  });

  test('app_settings table is dropped after migration 14', () => {
    const result = db
      .query<{ name: string }, [string]>("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
      .get('app_settings');
    expect(result).toBeNull();
  });

  test('users no longer has the migrated settings columns', () => {
    const cols = db.query<{ name: string }, []>('PRAGMA table_info(users)').all();
    const names = cols.map((c) => c.name);
    expect(names).not.toContain('semantic_search_enabled');
    expect(names).not.toContain('duplicate_threshold');
    expect(names).not.toContain('backup_enabled');
    expect(names).not.toContain('backup_retention_days');
    expect(names).not.toContain('backup_time');
  });

  test('migration 15 rebuilds a damaged items_fts index', () => {
    db.run("INSERT INTO users (id, username, email, password_hash) VALUES ('u1', 'u', 'u@example.com', 'h')");
    db.run("INSERT INTO items (id, user_id, question, answer) VALUES ('i1', 'u1', 'old question', 'old answer')");
    db.run(
      `INSERT OR REPLACE INTO items (id, user_id, question, answer) VALUES ('i1', 'u1', 'new question', 'new answer')`,
    );
    const integrity = () => db.run(`INSERT INTO items_fts(items_fts, rank) VALUES('integrity-check', 1)`);
    expect(integrity).toThrow();

    db.run('PRAGMA user_version = 14');
    runMigrations();

    expect(integrity).not.toThrow();
    expect(db.query<{ n: number }, []>('SELECT count(*) AS n FROM items_fts_docsize').get()?.n).toBe(1);
  });

  test('skips vec_items without sqlite-vec and creates it on the next start with it', () => {
    const memDb = new Database(':memory:', { strict: true });
    setDatabase(memDb);
    const vecAvailable = spyOn(database, 'isSqliteVecAvailable').mockReturnValue(false);
    const warn = spyOn(console, 'warn').mockImplementation(() => {});

    try {
      runMigrations();

      expect(findVecItemsDdl()).toBeUndefined();
      expect(db.query<{ user_version: number }, []>('PRAGMA user_version').get()?.user_version).toBeGreaterThan(7);

      load(memDb);
      vecAvailable.mockReturnValue(true);
      runMigrations();

      expect(findVecItemsDdl()).toContain(`float[${dimension}]`);
    } finally {
      vecAvailable.mockRestore();
      warn.mockRestore();
    }
  });
});
