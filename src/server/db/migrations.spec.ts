import { beforeAll, describe, expect, test } from 'bun:test';
import { db } from './database';
import { runMigrations } from './migrations';
import { setupTestDatabase } from './test-helpers';

describe('migrations', () => {
  beforeAll(() => {
    setupTestDatabase();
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

  test('vec_items virtual table exists after migration 7', () => {
    const result = db
      .query<{ name: string }, [string]>("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
      .get('vec_items');
    expect(result?.name).toBe('vec_items');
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
});
