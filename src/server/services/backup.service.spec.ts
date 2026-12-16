import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../db/database';
import { clearTestDatabase, setupTestDatabase } from '../db/test-helpers';
import type { Tag } from '../domain/tag';
import { embeddingRepository } from '../repositories/embedding.repository';
import { ItemRepository } from '../repositories/item.repository';
import { TagRepository } from '../repositories/tag.repository';
import { UserRepository } from '../repositories/user.repository';
import { BackupRestoreError, buildExport, restoreBackup } from './backup.service';
import type { ItemWithTags } from './item.service';
import { createSession } from './session';

beforeAll(() => {
  setupTestDatabase();
});

function exportFor(userId: string, username: string) {
  return buildExport(username, createSession(userId, username).itemService.getAllItems());
}

function makeBackupItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'item-default-id',
    question: 'Q?',
    answer: 'A',
    tags: [] as string[],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeBackup(items: ReturnType<typeof makeBackupItem>[], username = 'alice') {
  return { version: 1, username, exportedAt: '2026-03-01T00:00:00.000Z', items };
}

describe('restoreBackup', () => {
  let userRepo: UserRepository;
  let itemRepo: ItemRepository;
  let tagRepo: TagRepository;
  let userId: string;

  beforeEach(() => {
    clearTestDatabase();
    userRepo = new UserRepository();
    itemRepo = new ItemRepository();
    tagRepo = new TagRepository();
    const user = userRepo.create({ username: 'alice', email: 'alice@example.com', passwordHash: 'hash' });
    userId = user.id;
  });

  test('imports items with original timestamps', () => {
    const backup = makeBackup([
      makeBackupItem({
        id: 'item-original-id',
        question: 'What is Bun?',
        answer: 'A fast runtime.',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z',
      }),
    ]);

    const count = restoreBackup(userId, backup, false);

    expect(count).toBe(1);
    const item = itemRepo.findById('item-original-id');
    expect(item).not.toBeNull();
    expect(item?.question).toBe('What is Bun?');
    expect(item?.created_at).toBe('2026-01-01T00:00:00.000Z');
    expect(item?.updated_at).toBe('2026-02-01T00:00:00.000Z');
  });

  test('creates tags by name and links them to items', () => {
    const backup = makeBackup([makeBackupItem({ id: 'item-with-tags', tags: ['bun', 'typescript'] })]);

    restoreBackup(userId, backup, false);

    const items = exportFor(userId, 'alice').items;
    expect(items[0].tags).toContain('bun');
    expect(items[0].tags).toContain('typescript');
  });

  test('reuses existing tag by name', () => {
    tagRepo.create({ userId, name: 'bun' });
    const backup = makeBackup([makeBackupItem({ id: 'item-1', tags: ['bun'] })]);

    restoreBackup(userId, backup, false);

    const allTags = tagRepo.findByUserId(userId);
    expect(allTags).toHaveLength(1);
  });

  test('upserts on original ID so re-import is idempotent', () => {
    const backup = makeBackup([makeBackupItem({ id: 'item-fixed-id' })]);

    restoreBackup(userId, backup, false);
    restoreBackup(userId, backup, false);

    const result = itemRepo.findByUserId(userId);
    expect(result.items).toHaveLength(1);
  });

  test('re-import leaves one index entry per item and a consistent index', () => {
    const backup = makeBackup([makeBackupItem({ id: 'item-a' }), makeBackupItem({ id: 'item-b', question: 'Other?' })]);

    restoreBackup(userId, backup, false);
    restoreBackup(userId, backup, false);

    const count = (sql: string) => db.query<{ n: number }, []>(sql).get()?.n;
    expect(count('SELECT count(*) AS n FROM items')).toBe(2);
    expect(count('SELECT count(*) AS n FROM items_fts_docsize')).toBe(2);
    expect(() => db.run(`INSERT INTO items_fts(items_fts, rank) VALUES('integrity-check', 1)`)).not.toThrow();
  });

  test('re-import queues every imported item for re-embedding even with an older updatedAt', () => {
    const backup = makeBackup([
      makeBackupItem({ id: 'item-a', updatedAt: '2026-01-01T00:00:00.000Z' }),
      makeBackupItem({ id: 'item-b', updatedAt: '2026-01-01T00:00:00.000Z' }),
    ]);
    restoreBackup(userId, backup, false);
    const vector = new Float32Array(1536).fill(0.3);
    embeddingRepository.upsert('item-a', vector, 'test-model');
    embeddingRepository.upsert('item-b', vector, 'test-model');
    expect(embeddingRepository.findItemsWithoutEmbeddings(10)).toHaveLength(0);

    restoreBackup(userId, backup, false);

    expect(embeddingRepository.findItemsWithoutEmbeddings(10)).toHaveLength(2);
    const vecRows = db.query<{ n: number }, []>('SELECT count(*) AS n FROM vec_items').get()?.n;
    expect(vecRows).toBe(2);
  });

  test('clears existing data when clearBeforeRestore is true', () => {
    itemRepo.create({ userId, question: 'Old Q?', answer: 'Old A' });
    const backup = makeBackup([makeBackupItem({ id: 'new-item-id', question: 'New Q?', answer: 'New A' })]);

    restoreBackup(userId, backup, true);

    const result = itemRepo.findByUserId(userId);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].question).toBe('New Q?');
  });

  test('works cross-user: imports into the authenticated user regardless of username in backup', () => {
    const otherUser = userRepo.create({ username: 'bob', email: 'bob@example.com', passwordHash: 'hash' });
    const bobItem = itemRepo.create({ userId: otherUser.id, question: 'Bob item', answer: 'B' });
    const tag = tagRepo.create({ userId: otherUser.id, name: 'bob-tag' });
    tagRepo.setItemTags(itemRepo.findByUserId(otherUser.id).items[0].id, [tag.id]);

    const backup = JSON.parse(JSON.stringify(exportFor(otherUser.id, 'bob')));

    restoreBackup(userId, backup, false);

    const aliceItems = itemRepo.findByUserId(userId);
    expect(aliceItems.items).toHaveLength(1);
    expect(aliceItems.items[0].question).toBe('Bob item');
    expect(aliceItems.items[0].id).not.toBe(bobItem.id);
    expect(itemRepo.findById(bobItem.id)?.user_id).toBe(otherUser.id);
  });

  test('cross-user restore generates fresh UUIDs, none matching the backup', () => {
    const backup = makeBackup(
      [makeBackupItem({ id: 'alice-original-1', tags: ['shared'] }), makeBackupItem({ id: 'alice-original-2' })],
      'carol',
    );

    restoreBackup(userId, backup, false);

    const restored = itemRepo.findByUserId(userId).items;
    expect(restored).toHaveLength(2);
    const restoredIds = restored.map((i) => i.id);
    for (const originalId of ['alice-original-1', 'alice-original-2']) {
      expect(restoredIds).not.toContain(originalId);
      expect(restoredIds.find((id) => id === originalId)).toBeUndefined();
    }
  });

  test('cross-user restore leaves the original owner untouched', () => {
    const owner = userRepo.create({ username: 'carol', email: 'carol@example.com', passwordHash: 'hash' });
    const original = itemRepo.create({ userId: owner.id, question: 'Carol Q?', answer: 'Carol A' });
    const tag = tagRepo.create({ userId: owner.id, name: 'carol-tag' });
    tagRepo.setItemTags(original.id, [tag.id]);
    const backup = makeBackup(
      [makeBackupItem({ id: original.id, question: 'Carol Q?', answer: 'Carol A', tags: ['carol-tag'] })],
      'carol',
    );

    restoreBackup(userId, backup, false);

    const carolsItem = itemRepo.findById(original.id);
    expect(carolsItem).not.toBeNull();
    expect(carolsItem?.user_id).toBe(owner.id);
    expect(carolsItem?.question).toBe('Carol Q?');
    expect(carolsItem?.answer).toBe('Carol A');
    const carolTags = exportFor(owner.id, 'carol').items;
    expect(carolTags).toHaveLength(1);
    expect(carolTags[0].id).toBe(original.id);
    expect(carolTags[0].tags).toEqual(['carol-tag']);
  });

  test('cross-user restore carries the backup tags onto the new items', () => {
    const backup = makeBackup([makeBackupItem({ id: 'tagged-item', tags: ['imported', 'shared'] })], 'carol');

    restoreBackup(userId, backup, false);

    const items = exportFor(userId, 'alice').items;
    expect(items).toHaveLength(1);
    expect(items[0].id).not.toBe('tagged-item');
    expect(items[0].tags).toEqual(['imported', 'shared']);
  });

  test('throws BackupRestoreError for invalid JSON structure', () => {
    expect(() => restoreBackup(userId, { noVersionField: true }, false)).toThrow(BackupRestoreError);
    expect(() => restoreBackup(userId, null, false)).toThrow(BackupRestoreError);
    expect(() => restoreBackup(userId, { version: 1 }, false)).toThrow(BackupRestoreError);
  });
});

describe('buildExport', () => {
  test('maps items to the backup format with tag names', () => {
    const items = [
      {
        id: 'item-1',
        user_id: 'user-1',
        question: 'Q?',
        answer: 'A',
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-02-01T00:00:00.000Z',
        tags: [{ id: 't1', user_id: 'user-1', name: 'bun', color: 'ffffff', created_at: '2026-01-01T00:00:00.000Z' }],
      },
    ] satisfies ItemWithTags[];

    const file = buildExport('alice', items);

    expect(file).toMatchObject({ version: 1, username: 'alice' });
    expect(new Date(file.exportedAt).toISOString()).toBe(file.exportedAt);
    expect(file.items).toEqual([
      {
        id: 'item-1',
        question: 'Q?',
        answer: 'A',
        tags: ['bun'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z',
      },
    ]);
  });
});

describe('export and restore round trip', () => {
  const NOT_EXPORTED_TAG_FIELDS = ['id', 'user_id', 'color', 'created_at'] as const;
  const COLUMNS_SET_BY_TEST = ['id', 'user_id', 'question', 'answer', 'created_at', 'updated_at'];

  let userId: string;

  beforeEach(() => {
    clearTestDatabase();
    userId = new UserRepository().create({
      username: 'alice',
      email: 'alice@example.com',
      passwordHash: 'hash',
    }).id;
  });

  function distinctValue(type: string, seed: number): string | number {
    if (type === 'TEXT') return `non-default-${seed}`;
    if (type === 'INTEGER') return 1000 + seed;
    if (type === 'REAL') return seed + 0.5;
    throw new Error(`No distinct value for column type ${type}`);
  }

  function withoutNotExportedFields(items: ItemWithTags[]) {
    return items.map((item) => ({
      ...item,
      tags: item.tags.map((tag) => {
        const exported: Partial<Tag> = { ...tag };
        for (const field of NOT_EXPORTED_TAG_FIELDS) delete exported[field];
        return exported;
      }),
    }));
  }

  function readItems(): ItemWithTags[] {
    return createSession(userId, 'alice').itemService.getAllItems();
  }

  test('restores every item field except those listed as not exported', () => {
    const { itemService } = createSession(userId, 'alice');
    const created = [
      itemService.createItem({ question: 'First?', answer: 'One', tags: ['bun', 'typescript'] }),
      itemService.createItem({ question: 'Second?', answer: '**Two**', tags: ['bun'] }),
      itemService.createItem({ question: 'Third?', answer: 'Three' }),
    ].map((result) => {
      if (!result.success) throw new Error(result.error.message);
      return result.data;
    });
    const extraColumns = db
      .query<{ name: string; type: string }, []>('PRAGMA table_info(items)')
      .all()
      .filter((column) => !COLUMNS_SET_BY_TEST.includes(column.name));
    created.forEach((item, index) => {
      db.run(`UPDATE items SET created_at = ?, updated_at = ? WHERE id = ?`, [
        `2026-01-0${index + 1}T10:00:00.000Z`,
        `2026-02-0${index + 1}T11:30:00.000Z`,
        item.id,
      ]);
      extraColumns.forEach((column, columnIndex) => {
        db.run(`UPDATE items SET ${column.name} = ? WHERE id = ?`, [
          distinctValue(column.type, index * 10 + columnIndex),
          item.id,
        ]);
      });
    });
    const before = readItems();
    expect(before).toHaveLength(3);
    for (const item of before) expect(item.created_at).not.toBe(item.updated_at);

    const exported = JSON.parse(JSON.stringify(exportFor(userId, 'alice')));
    restoreBackup(userId, exported, true);

    expect(withoutNotExportedFields(readItems())).toEqual(withoutNotExportedFields(before));
  });
});
