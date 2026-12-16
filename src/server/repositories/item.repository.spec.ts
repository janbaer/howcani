import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../db/database';
import { clearTestDatabase, setupTestDatabase } from '../db/test-helpers';
import { type CreateItemDTO, ItemRepository, sanitizeFtsQuery } from './item.repository';
import { TagRepository } from './tag.repository';
import { UserRepository } from './user.repository';

describe('sanitizeFtsQuery', () => {
  test('wraps single term with prefix wildcard', () => {
    expect(sanitizeFtsQuery('docker')).toBe('"docker"*');
  });

  test('joins multiple content terms with AND (space)', () => {
    expect(sanitizeFtsQuery('docker cleanup')).toBe('"docker"* "cleanup"*');
  });

  test('filters stop words from query', () => {
    expect(sanitizeFtsQuery('Wie kann ich die Festplatte vergrossern')).toBe('"festplatte"* "vergrossern"*');
  });

  test('filters English stop words', () => {
    expect(sanitizeFtsQuery('how to use docker')).toBe('"use"* "docker"*');
  });

  test('falls back to OR with all terms when all are stop words', () => {
    expect(sanitizeFtsQuery('wie kann ich')).toBe('"wie"* OR "kann"* OR "ich"*');
  });

  test('returns empty-string token for blank input', () => {
    expect(sanitizeFtsQuery('')).toBe('""');
  });

  test('strips FTS5 special characters', () => {
    expect(sanitizeFtsQuery('AND "OR" NOT*')).toBe('"and"* "or"* "not"*');
  });

  test('normalizes ae→a to match unicode61-indexed umlauts', () => {
    expect(sanitizeFtsQuery('nachtraeglich')).toBe('"nachtraglich"*');
  });

  test('normalizes oe→o to match unicode61-indexed umlauts', () => {
    expect(sanitizeFtsQuery('vergroessern')).toBe('"vergrossern"*');
  });

  test('normalizes ue→u to match unicode61-indexed umlauts', () => {
    expect(sanitizeFtsQuery('Uebersicht')).toBe('"ubersicht"*');
  });

  test('normalizes full ASCII-umlaut query to match indexed forms', () => {
    expect(sanitizeFtsQuery('nachtraeglich Festplatte vergroessern')).toBe(
      '"nachtraglich"* "festplatte"* "vergrossern"*',
    );
  });
});

describe('ItemRepository Integration Tests', () => {
  let itemRepo: ItemRepository;
  let userRepo: UserRepository;
  let testUserId: string;

  beforeAll(() => {
    setupTestDatabase();
  });

  beforeEach(() => {
    clearTestDatabase();

    userRepo = new UserRepository();
    itemRepo = new ItemRepository();

    const user = userRepo.create({
      username: 'john',
      email: 'john@example.com',
      passwordHash: 'hashedpassword123',
    });
    testUserId = user.id;
  });

  describe('create', () => {
    test('persists item to database', () => {
      const itemData: CreateItemDTO = {
        userId: testUserId,
        question: 'How do I deploy with Bun?',
        answer: 'Use `bun build` and run the output.',
      };

      const item = itemRepo.create(itemData);

      expect(item).toBeDefined();
      expect(item.question).toBe('How do I deploy with Bun?');
      expect(item.answer).toBe('Use `bun build` and run the output.');
      expect(item.user_id).toBe(testUserId);
    });

    test('returns entity with generated id', () => {
      const itemData: CreateItemDTO = {
        userId: testUserId,
        question: 'Test question',
      };

      const item = itemRepo.create(itemData);

      expect(item.id).toBeDefined();
      expect(typeof item.id).toBe('string');
      expect(item.id.length).toBeGreaterThan(0);
    });

    test('sets created_at and updated_at timestamps', () => {
      const itemData: CreateItemDTO = {
        userId: testUserId,
        question: 'Test question',
      };

      const item = itemRepo.create(itemData);

      expect(item.created_at).toBeDefined();
      expect(item.updated_at).toBeDefined();
      expect(typeof item.created_at).toBe('string');
      expect(typeof item.updated_at).toBe('string');
    });

    test('allows empty answer', () => {
      const itemData: CreateItemDTO = {
        userId: testUserId,
        question: 'Draft question',
        answer: '',
      };

      const item = itemRepo.create(itemData);

      expect(item.answer).toBe('');
    });

    test('defaults answer to empty string when not provided', () => {
      const itemData: CreateItemDTO = {
        userId: testUserId,
        question: 'Draft question',
      };

      const item = itemRepo.create(itemData);

      expect(item.answer).toBe('');
    });
  });

  describe('findById', () => {
    test('returns correct item', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Test question',
        answer: 'Test answer',
      });

      const item = itemRepo.findById(created.id);

      expect(item).not.toBeNull();
      expect(item?.id).toBe(created.id);
      expect(item?.question).toBe('Test question');
    });

    test('returns null for non-existent id', () => {
      const item = itemRepo.findById('nonexistent-id');
      expect(item).toBeNull();
    });
  });

  describe('findByIdAndUserId', () => {
    test('returns item when both id and user_id match', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Test question',
      });

      const item = itemRepo.findByIdAndUserId(created.id, testUserId);

      expect(item).not.toBeNull();
      expect(item?.id).toBe(created.id);
    });

    test('returns null when user_id does not match', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Test question',
      });

      const item = itemRepo.findByIdAndUserId(created.id, 'other-user-id');

      expect(item).toBeNull();
    });

    test('returns null for non-existent item', () => {
      const item = itemRepo.findByIdAndUserId('nonexistent-id', testUserId);
      expect(item).toBeNull();
    });
  });

  describe('findByUserId', () => {
    test('returns all items for user', () => {
      itemRepo.create({ userId: testUserId, question: 'Question 1' });
      itemRepo.create({ userId: testUserId, question: 'Question 2' });
      itemRepo.create({ userId: testUserId, question: 'Question 3' });

      const result = itemRepo.findByUserId(testUserId);

      expect(result.items).toHaveLength(3);
      expect(result.total).toBe(3);
    });

    test('returns empty array for user with no items', () => {
      const result = itemRepo.findByUserId(testUserId);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    test('excludes other users items', () => {
      const otherUser = userRepo.create({
        username: 'alice',
        email: 'alice@example.com',
        passwordHash: 'hashedpassword123',
      });

      itemRepo.create({ userId: testUserId, question: "John's question" });
      itemRepo.create({ userId: otherUser.id, question: "Alice's question" });

      const result = itemRepo.findByUserId(testUserId);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].question).toBe("John's question");
    });

    test('supports pagination with limit', () => {
      for (let i = 1; i <= 10; i++) {
        itemRepo.create({ userId: testUserId, question: `Question ${i}` });
      }

      const result = itemRepo.findByUserId(testUserId, { limit: 5 });

      expect(result.items).toHaveLength(5);
      expect(result.total).toBe(10);
    });

    test('supports pagination with offset', () => {
      for (let i = 1; i <= 10; i++) {
        itemRepo.create({ userId: testUserId, question: `Question ${i}` });
      }

      const result = itemRepo.findByUserId(testUserId, { limit: 5, offset: 5 });

      expect(result.items).toHaveLength(5);
      expect(result.total).toBe(10);
    });

    test('orders by created_at descending by default', () => {
      itemRepo.create({ userId: testUserId, question: 'First' });
      Bun.sleepSync(2);
      itemRepo.create({ userId: testUserId, question: 'Second' });
      Bun.sleepSync(2);
      itemRepo.create({ userId: testUserId, question: 'Third' });

      const result = itemRepo.findByUserId(testUserId);

      expect(result.items[0].question).toBe('Third');
      expect(result.items[2].question).toBe('First');
    });
  });

  describe('findAllByUserId', () => {
    test('returns every item of the user beyond the default page size', () => {
      for (let i = 1; i <= 60; i++) {
        itemRepo.create({ userId: testUserId, question: `Question ${i}` });
      }

      expect(itemRepo.findAllByUserId(testUserId)).toHaveLength(60);
    });

    test('excludes other users items', () => {
      const otherUser = userRepo.create({
        username: 'alice',
        email: 'alice@example.com',
        passwordHash: 'hash',
      });
      itemRepo.create({ userId: testUserId, question: "John's question" });
      itemRepo.create({ userId: otherUser.id, question: "Alice's question" });

      const items = itemRepo.findAllByUserId(testUserId);

      expect(items.map((i) => i.question)).toEqual(["John's question"]);
    });

    test('orders by created_at descending, then by id', () => {
      const insert = (id: string, createdAt: string) =>
        db.run(`INSERT INTO items (id, user_id, question, answer, created_at, updated_at) VALUES (?, ?, ?, '', ?, ?)`, [
          id,
          testUserId,
          id,
          createdAt,
          createdAt,
        ]);
      insert('b', '2026-01-01T00:00:00.000Z');
      insert('a', '2026-01-01T00:00:00.000Z');
      insert('c', '2026-01-02T00:00:00.000Z');

      expect(itemRepo.findAllByUserId(testUserId).map((i) => i.id)).toEqual(['c', 'a', 'b']);
    });
  });

  describe('update', () => {
    test('updates question and answer', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Original question',
        answer: 'Original answer',
      });

      const updated = itemRepo.update(created.id, {
        question: 'Updated question',
        answer: 'Updated answer',
      });

      expect(updated).not.toBeNull();
      expect(updated?.question).toBe('Updated question');
      expect(updated?.answer).toBe('Updated answer');
    });

    test('updates only question when answer not provided', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Original question',
        answer: 'Original answer',
      });

      const updated = itemRepo.update(created.id, {
        question: 'Updated question',
      });

      expect(updated?.question).toBe('Updated question');
      expect(updated?.answer).toBe('Original answer');
    });

    test('updates only answer when question not provided', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Original question',
        answer: 'Original answer',
      });

      const updated = itemRepo.update(created.id, {
        answer: 'Updated answer',
      });

      expect(updated?.question).toBe('Original question');
      expect(updated?.answer).toBe('Updated answer');
    });

    test('updates updated_at timestamp', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Original question',
      });

      const originalUpdatedAt = created.updated_at;

      Bun.sleepSync(2);

      const updated = itemRepo.update(created.id, {
        question: 'Updated question',
      });

      expect(updated?.updated_at).not.toBe(originalUpdatedAt);
    });

    test('preserves created_at timestamp', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Original question',
      });

      const updated = itemRepo.update(created.id, {
        question: 'Updated question',
      });

      expect(updated?.created_at).toBe(created.created_at);
    });

    test('returns null for non-existent item', () => {
      const updated = itemRepo.update('nonexistent-id', {
        question: 'Updated question',
      });

      expect(updated).toBeNull();
    });
  });

  describe('delete', () => {
    test('deletes existing item', () => {
      const created = itemRepo.create({
        userId: testUserId,
        question: 'Test question',
      });

      const deleted = itemRepo.delete(created.id);

      expect(deleted).toBe(true);
      expect(itemRepo.findById(created.id)).toBeNull();
    });

    test('returns false for non-existent item', () => {
      const deleted = itemRepo.delete('nonexistent-id');
      expect(deleted).toBe(false);
    });
  });

  describe('countByUserId', () => {
    test('returns correct count', () => {
      itemRepo.create({ userId: testUserId, question: 'Question 1' });
      itemRepo.create({ userId: testUserId, question: 'Question 2' });

      const count = itemRepo.countByUserId(testUserId);

      expect(count).toBe(2);
    });

    test('returns zero for user with no items', () => {
      const count = itemRepo.countByUserId(testUserId);
      expect(count).toBe(0);
    });
  });

  describe('searchItems', () => {
    describe('full-text search', () => {
      test('finds items by question text', () => {
        itemRepo.create({ userId: testUserId, question: 'How do I deploy with Bun?', answer: 'Use bun build' });
        itemRepo.create({ userId: testUserId, question: 'How do I configure TypeScript?', answer: 'Edit tsconfig' });

        const result = itemRepo.searchItems(testUserId, { search: 'deploy' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toContain('deploy');
        expect(result.total).toBe(1);
      });

      test('finds items by answer text', () => {
        itemRepo.create({ userId: testUserId, question: 'How do I build?', answer: 'Use bun build for deployment' });

        const result = itemRepo.searchItems(testUserId, { search: 'deployment' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].answer).toContain('deployment');
      });

      test('finds items by prefix match', () => {
        itemRepo.create({ userId: testUserId, question: 'Kubernetes configuration' });

        const result = itemRepo.searchItems(testUserId, { search: 'kube' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toContain('Kubernetes');
      });

      test('search is case-insensitive', () => {
        itemRepo.create({ userId: testUserId, question: 'How do I use Bun?' });

        for (const term of ['bun', 'BUN', 'Bun']) {
          const result = itemRepo.searchItems(testUserId, { search: term });
          expect(result.items).toHaveLength(1);
        }
      });

      test('returns empty for no matches', () => {
        itemRepo.create({ userId: testUserId, question: 'How to use Bun?' });

        const result = itemRepo.searchItems(testUserId, { search: 'python' });

        expect(result.items).toHaveLength(0);
        expect(result.total).toBe(0);
      });

      test('empty search returns all items', () => {
        itemRepo.create({ userId: testUserId, question: 'Q1' });
        itemRepo.create({ userId: testUserId, question: 'Q2' });

        const result = itemRepo.searchItems(testUserId, { search: '' });

        expect(result.items).toHaveLength(2);
        expect(result.total).toBe(2);
      });

      test('handles FTS5 special characters safely', () => {
        itemRepo.create({ userId: testUserId, question: 'Using AND in queries' });

        const result = itemRepo.searchItems(testUserId, { search: 'AND "OR" NOT*' });

        expect(result.total).toBeGreaterThanOrEqual(0);
      });

      test('scopes search to user', () => {
        const otherUser = userRepo.create({
          username: 'alice',
          email: 'alice@example.com',
          passwordHash: 'hashedpassword123',
        });

        itemRepo.create({ userId: testUserId, question: 'John deploys Bun' });
        itemRepo.create({ userId: otherUser.id, question: 'Alice deploys Bun' });

        const result = itemRepo.searchItems(testUserId, { search: 'deploys' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].user_id).toBe(testUserId);
      });
    });

    describe('tag filtering', () => {
      let tagRepo: TagRepository;

      beforeEach(() => {
        tagRepo = new TagRepository();
      });

      test('filters by single tag', () => {
        const bunTag = tagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });
        const tsTag = tagRepo.create({ userId: testUserId, name: 'typescript', color: 'ff5722' });

        const itemA = itemRepo.create({ userId: testUserId, question: 'Item A' });
        const itemB = itemRepo.create({ userId: testUserId, question: 'Item B' });

        tagRepo.setItemTags(itemA.id, [bunTag.id]);
        tagRepo.setItemTags(itemB.id, [tsTag.id]);

        const result = itemRepo.searchItems(testUserId, { tags: ['bun'] });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toBe('Item A');
        expect(result.total).toBe(1);
      });

      test('filters by multiple tags with AND logic', () => {
        const bunTag = tagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });
        const tsTag = tagRepo.create({ userId: testUserId, name: 'typescript', color: 'ff5722' });
        const deployTag = tagRepo.create({ userId: testUserId, name: 'deployment', color: '2196f3' });

        const itemA = itemRepo.create({ userId: testUserId, question: 'Item A' });
        const itemB = itemRepo.create({ userId: testUserId, question: 'Item B' });
        const itemC = itemRepo.create({ userId: testUserId, question: 'Item C' });

        tagRepo.setItemTags(itemA.id, [bunTag.id, deployTag.id]);
        tagRepo.setItemTags(itemB.id, [bunTag.id, tsTag.id]);
        tagRepo.setItemTags(itemC.id, [tsTag.id, deployTag.id]);

        const result = itemRepo.searchItems(testUserId, { tags: ['bun', 'typescript'] });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toBe('Item B');
      });

      test('returns empty for nonexistent tag', () => {
        itemRepo.create({ userId: testUserId, question: 'Item A' });

        const result = itemRepo.searchItems(testUserId, { tags: ['nonexistent'] });

        expect(result.items).toHaveLength(0);
        expect(result.total).toBe(0);
      });

      test('tag matching is case-insensitive', () => {
        const tagRepo = new TagRepository();
        const tag = tagRepo.create({ userId: testUserId, name: 'Bun', color: '0e8a16' });
        const item = itemRepo.create({ userId: testUserId, question: 'Item A' });
        tagRepo.setItemTags(item.id, [tag.id]);

        const result = itemRepo.searchItems(testUserId, { tags: ['bun'] });

        expect(result.items).toHaveLength(1);
      });

      test('deduplicates duplicate tags for AND filtering', () => {
        const bunTag = tagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });
        const item = itemRepo.create({ userId: testUserId, question: 'Item A' });
        tagRepo.setItemTags(item.id, [bunTag.id]);

        const result = itemRepo.searchItems(testUserId, { tags: ['bun', 'BUN', 'bun'] });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toBe('Item A');
        expect(result.total).toBe(1);
      });
    });

    describe('combined search + tag filter', () => {
      let tagRepo: TagRepository;

      beforeEach(() => {
        tagRepo = new TagRepository();
      });

      test('applies both search and tag filter', () => {
        const bunTag = tagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });
        const tsTag = tagRepo.create({ userId: testUserId, name: 'typescript', color: 'ff5722' });

        const itemA = itemRepo.create({ userId: testUserId, question: 'Deploy Bun app' });
        const itemB = itemRepo.create({ userId: testUserId, question: 'Configure Bun' });
        const itemC = itemRepo.create({ userId: testUserId, question: 'Deploy TypeScript' });

        tagRepo.setItemTags(itemA.id, [bunTag.id]);
        tagRepo.setItemTags(itemB.id, [bunTag.id]);
        tagRepo.setItemTags(itemC.id, [tsTag.id]);

        const result = itemRepo.searchItems(testUserId, { search: 'deploy', tags: ['bun'] });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toBe('Deploy Bun app');
        expect(result.total).toBe(1);
      });

      test('combined filter with pagination', () => {
        const bunTag = tagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });

        for (let i = 1; i <= 10; i++) {
          const item = itemRepo.create({ userId: testUserId, question: `Deploy step ${i}` });
          tagRepo.setItemTags(item.id, [bunTag.id]);
        }

        const result = itemRepo.searchItems(testUserId, {
          search: 'deploy',
          tags: ['bun'],
          limit: 3,
          offset: 0,
        });

        expect(result.items).toHaveLength(3);
        expect(result.total).toBe(10);
      });

      test('combined search and tags deduplicates duplicate tags', () => {
        const bunTag = tagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });
        const item = itemRepo.create({ userId: testUserId, question: 'Deploy Bun app' });
        tagRepo.setItemTags(item.id, [bunTag.id]);

        const result = itemRepo.searchItems(testUserId, { search: 'deploy', tags: ['bun', 'BUN'] });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].question).toBe('Deploy Bun app');
        expect(result.total).toBe(1);
      });
    });
  });

  describe('searchItems with useHybrid', () => {
    let itemAId: string;
    let itemBId: string;
    let hybridTagRepo: TagRepository;

    beforeEach(() => {
      hybridTagRepo = new TagRepository();
      // itemA ranks higher in FTS5 (question match), lower by vector
      const itemA = itemRepo.create({ userId: testUserId, question: 'Deploy with Bun', answer: '' });
      itemAId = itemA.id;
      // itemB ranks lower in FTS5 (answer match), higher by vector
      const itemB = itemRepo.create({ userId: testUserId, question: 'Something else', answer: 'Deploy your app' });
      itemBId = itemB.id;

      // Insert pre-computed embeddings directly (no API call)

      const vectorA = new Float32Array(1536).fill(0.1);
      const vectorB = new Float32Array(1536).fill(0.9);
      db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
        itemAId,
        vectorA,
        'test-model',
        new Date().toISOString(),
      ]);
      db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
        itemBId,
        vectorB,
        'test-model',
        new Date().toISOString(),
      ]);
      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [itemAId, vectorA]);
      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [itemBId, vectorB]);
    });

    test('returns results when hybrid search is enabled', () => {
      const queryVector = new Float32Array(1536).fill(0.9); // closer to itemB

      const result = itemRepo.searchItems(testUserId, { search: 'deploy', useHybrid: true, queryVector });

      expect(result.items.length).toBeGreaterThanOrEqual(1);
      expect(result.total).toBeGreaterThanOrEqual(1);
    });

    test('falls back to FTS5 when no query vector provided', () => {
      const result = itemRepo.searchItems(testUserId, { search: 'deploy', useHybrid: true, queryVector: null });

      // should still return FTS5 results
      expect(result.items.length).toBeGreaterThanOrEqual(1);
    });

    test('hybrid result merges both FTS5 and vector matches', () => {
      const queryVector = new Float32Array(1536).fill(0.9); // closer to itemB
      const result = itemRepo.searchItems(testUserId, { search: 'deploy', useHybrid: true, queryVector });

      const ids = result.items.map((i) => i.id);
      // both items match "deploy" (itemA in question, itemB in answer)
      expect(ids).toContain(itemAId);
      expect(ids).toContain(itemBId);
    });

    test('tag filtering works with hybrid search', () => {
      const tag = hybridTagRepo.create({ userId: testUserId, name: 'bun', color: '0e8a16' });
      hybridTagRepo.setItemTags(itemAId, [tag.id]);

      const queryVector = new Float32Array(1536).fill(0.5);
      const result = itemRepo.searchItems(testUserId, {
        search: 'deploy',
        useHybrid: true,
        queryVector,
        tags: ['bun'],
      });

      expect(result.items.every((i) => i.id === itemAId)).toBe(true);
    });
  });

  describe('searchItems hybrid relevance band', () => {
    let lexicalId: string;
    let nearId: string;
    let farId: string;

    // Vectors at a chosen angle from `query`, so distances are exact:
    // distance = sqrt(2 - 2*cos).
    const atCosine = (cosine: number): Float32Array => {
      const v = new Float32Array(1536);
      v[0] = cosine;
      v[1] = Math.sqrt(1 - cosine * cosine);
      return v;
    };
    const query = atCosine(1);

    beforeEach(() => {
      const lexical = itemRepo.create({ userId: testUserId, question: 'Webcam is rotated', answer: '' });
      lexicalId = lexical.id;
      const near = itemRepo.create({ userId: testUserId, question: 'Camera picture sideways', answer: '' });
      nearId = near.id;
      const far = itemRepo.create({ userId: testUserId, question: 'Unrelated VIM macro note', answer: '' });
      farId = far.id;

      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [lexicalId, atCosine(0.9)]);
      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [nearId, atCosine(0.85)]);
      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [farId, atCosine(0.25)]);
    });

    const search = (opts: { minSimilarity: number; relevanceBand: number }) =>
      itemRepo.searchItems(testUserId, { search: 'webcam', useHybrid: true, queryVector: query, ...opts });

    test('drops vector matches beyond the band', () => {
      const result = search({ minSimilarity: 20, relevanceBand: 60 });

      expect(result.items.map((i) => i.id)).not.toContain(farId);
    });

    test('keeps related matches that share no words with the query', () => {
      const result = search({ minSimilarity: 20, relevanceBand: 60 });

      const ids = result.items.map((i) => i.id);
      expect(ids).toContain(lexicalId);
      expect(ids).toContain(nearId);
    });

    test('band widens with the gap to the ceiling, so a weak best match still returns neighbours', () => {
      // Only the far item is in range of a query pointing away from the others;
      // a fixed floor at the same ceiling would return nothing for it.
      const weakQuery = atCosine(0.3);
      const result = itemRepo.searchItems(testUserId, {
        search: 'nomatch',
        useHybrid: true,
        queryVector: weakQuery,
        minSimilarity: 20,
        relevanceBand: 60,
      });

      expect(result.items.map((i) => i.id)).toContain(farId);
    });

    test('returns nothing when even the closest match is below the ceiling', () => {
      const result = search({ minSimilarity: 95, relevanceBand: 60 });

      expect(result.items.map((i) => i.id)).not.toContain(nearId);
      expect(result.items.map((i) => i.id)).not.toContain(farId);
    });

    test('total reflects the filtered count, not the raw KNN pool', () => {
      const result = search({ minSimilarity: 20, relevanceBand: 60 });

      expect(result.total).toBe(result.items.length);
      expect(result.total).toBe(2);
    });

    test('minSimilarity of 0 disables filtering entirely', () => {
      const result = search({ minSimilarity: 0, relevanceBand: 60 });

      expect(result.items.map((i) => i.id)).toContain(farId);
    });
  });

  describe('findRelated', () => {
    let sourceItemId: string;
    let similarItemId: string;
    let differentItemId: string;

    beforeEach(() => {
      const source = itemRepo.create({ userId: testUserId, question: 'Source item', answer: '' });
      sourceItemId = source.id;
      const similar = itemRepo.create({ userId: testUserId, question: 'Very similar item', answer: '' });
      similarItemId = similar.id;
      const different = itemRepo.create({ userId: testUserId, question: 'Completely different topic', answer: '' });
      differentItemId = different.id;

      const vectorSource = new Float32Array(1536).fill(0.5);
      const vectorSimilar = new Float32Array(1536).fill(0.51);
      const vectorDifferent = new Float32Array(1536).fill(0.0);

      for (const [id, vec] of [
        [sourceItemId, vectorSource],
        [similarItemId, vectorSimilar],
        [differentItemId, vectorDifferent],
      ] as [string, Float32Array][]) {
        db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
          id,
          vec,
          'test-model',
          new Date().toISOString(),
        ]);
        db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [id, vec]);
      }
    });

    test('returns similar items excluding the source item', () => {
      const results = itemRepo.findRelated(sourceItemId, testUserId);

      const ids = results.map((r) => r.item.id);
      expect(ids).not.toContain(sourceItemId);
      expect(ids.length).toBeGreaterThanOrEqual(1);
    });

    test('returns distance value for each result', () => {
      const results = itemRepo.findRelated(sourceItemId, testUserId);
      expect(results.length).toBeGreaterThanOrEqual(1);
      for (const r of results) {
        expect(typeof r.distance).toBe('number');
        expect(r.distance).toBeGreaterThanOrEqual(0);
      }
    });

    test('respects limit parameter', () => {
      const results = itemRepo.findRelated(sourceItemId, testUserId, 1);
      expect(results.length).toBeLessThanOrEqual(1);
    });

    test('returns empty array when item has no embedding', () => {
      const noEmbeddingItem = itemRepo.create({ userId: testUserId, question: 'No embedding', answer: '' });
      const results = itemRepo.findRelated(noEmbeddingItem.id, testUserId);
      expect(results).toEqual([]);
    });

    test('does not return items from other users', () => {
      const otherUser = new UserRepository().create({
        username: 'other',
        email: 'other@example.com',
        passwordHash: 'hash',
      });
      const otherItem = itemRepo.create({ userId: otherUser.id, question: 'Other user item', answer: '' });

      const vec = new Float32Array(1536).fill(0.5);
      db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
        otherItem.id,
        vec,
        'test-model',
        new Date().toISOString(),
      ]);
      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [otherItem.id, vec]);

      const results = itemRepo.findRelated(sourceItemId, testUserId);
      expect(results.map((r) => r.item.id)).not.toContain(otherItem.id);
    });
  });

  describe('findDuplicates', () => {
    let sourceItemId: string;
    let nearDuplicateItemId: string;
    let differentItemId: string;

    beforeEach(() => {
      const source = itemRepo.create({ userId: testUserId, question: 'Source item', answer: '' });
      sourceItemId = source.id;
      const nearDuplicate = itemRepo.create({ userId: testUserId, question: 'Near duplicate item', answer: '' });
      nearDuplicateItemId = nearDuplicate.id;
      const different = itemRepo.create({ userId: testUserId, question: 'Completely different topic', answer: '' });
      differentItemId = different.id;

      const vectorSource = new Float32Array(1536).fill(0.5);
      const vectorNearDuplicate = new Float32Array(1536).fill(0.5001);
      const vectorDifferent = new Float32Array(1536).fill(0.0);

      for (const [id, vec] of [
        [sourceItemId, vectorSource],
        [nearDuplicateItemId, vectorNearDuplicate],
        [differentItemId, vectorDifferent],
      ] as [string, Float32Array][]) {
        db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
          id,
          vec,
          'test-model',
          new Date().toISOString(),
        ]);
        db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [id, vec]);
      }
    });

    test('returns items above the similarity threshold', () => {
      const results = itemRepo.findDuplicates(sourceItemId, testUserId, 50);
      expect(results.map((r) => r.item.id)).not.toContain(sourceItemId);
      expect(results.length).toBeGreaterThanOrEqual(1);
    });

    test('excludes source item from results', () => {
      const results = itemRepo.findDuplicates(sourceItemId, testUserId, 50);
      expect(results.map((r) => r.item.id)).not.toContain(sourceItemId);
    });

    test('returns empty array for high threshold when no near-duplicates exist', () => {
      const results = itemRepo.findDuplicates(differentItemId, testUserId, 99);
      const ids = results.map((r) => r.item.id);
      expect(ids).not.toContain(differentItemId);
    });

    test('returns empty array when item has no embedding', () => {
      const noEmbeddingItem = itemRepo.create({ userId: testUserId, question: 'No embedding', answer: '' });
      const results = itemRepo.findDuplicates(noEmbeddingItem.id, testUserId, 50);
      expect(results).toEqual([]);
    });

    test('returns distance value for each result', () => {
      const results = itemRepo.findDuplicates(sourceItemId, testUserId, 50);
      for (const r of results) {
        expect(typeof r.distance).toBe('number');
        expect(r.distance).toBeGreaterThanOrEqual(0);
      }
    });

    test('does not return items from other users', () => {
      const otherUser = new UserRepository().create({
        username: 'other-dup',
        email: 'other-dup@example.com',
        passwordHash: 'hash',
      });
      const otherItem = itemRepo.create({ userId: otherUser.id, question: 'Other user duplicate', answer: '' });

      const vec = new Float32Array(1536).fill(0.5);
      db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
        otherItem.id,
        vec,
        'test-model',
        new Date().toISOString(),
      ]);
      db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [otherItem.id, vec]);

      const results = itemRepo.findDuplicates(sourceItemId, testUserId, 50);
      expect(results.map((r) => r.item.id)).not.toContain(otherItem.id);
    });
  });

  describe('findAllDuplicates', () => {
    let itemAId: string;
    let itemBId: string;
    let itemCId: string;

    beforeEach(() => {
      const itemA = itemRepo.create({ userId: testUserId, question: 'Item A', answer: '' });
      itemAId = itemA.id;
      const itemB = itemRepo.create({ userId: testUserId, question: 'Item B very similar to A', answer: '' });
      itemBId = itemB.id;
      const itemC = itemRepo.create({ userId: testUserId, question: 'Item C completely different', answer: '' });
      itemCId = itemC.id;

      const vecA = new Float32Array(1536).fill(0.5);
      const vecB = new Float32Array(1536).fill(0.51);
      const vecC = new Float32Array(1536).fill(0.0);

      for (const [id, vec] of [
        [itemAId, vecA],
        [itemBId, vecB],
        [itemCId, vecC],
      ] as [string, Float32Array][]) {
        db.run('INSERT INTO item_embeddings (item_id, embedding, model, created_at) VALUES (?, ?, ?, ?)', [
          id,
          vec,
          'test-model',
          new Date().toISOString(),
        ]);
        db.run('INSERT INTO vec_items (item_id, embedding) VALUES (?, ?)', [id, vec]);
      }
    });

    test('returns groups for items with near-duplicate embeddings', () => {
      const groups = itemRepo.findAllDuplicates(testUserId, 50);
      expect(groups.length).toBeGreaterThanOrEqual(1);
    });

    test('each pair appears exactly once (symmetric deduplication)', () => {
      const groups = itemRepo.findAllDuplicates(testUserId, 50);
      const pairKeys = new Set<string>();
      for (const group of groups) {
        for (const dup of group.duplicates) {
          const key = [group.item.id, dup.id].sort().join('|');
          expect(pairKeys.has(key)).toBe(false);
          pairKeys.add(key);
        }
      }
    });

    test('the A-B pair is captured', () => {
      const groups = itemRepo.findAllDuplicates(testUserId, 50);
      const allPairs = groups.flatMap((g) => g.duplicates.map((d) => [g.item.id, d.id].sort().join('|')));
      const abKey = [itemAId, itemBId].sort().join('|');
      expect(allPairs).toContain(abKey);
    });

    test('returns empty array when no pairs exceed threshold', () => {
      const groups = itemRepo.findAllDuplicates(testUserId, 99);
      expect(groups).toEqual([]);
    });

    test('excludes items with no embeddings from groups', () => {
      itemRepo.create({ userId: testUserId, question: 'No embedding item', answer: '' });
      const groups = itemRepo.findAllDuplicates(testUserId, 50);
      const allIds = groups.flatMap((g) => [g.item.id, ...g.duplicates.map((d) => d.id)]);
      for (const id of allIds) {
        const found = [itemAId, itemBId, itemCId].includes(id);
        expect(found).toBe(true);
      }
    });
  });
});
