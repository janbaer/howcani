import { describe, expect, test } from 'bun:test';
import { stubBrowser, stubFetch } from '../lib/test-helpers';

stubBrowser();
const { DuplicatesStore } = await import('./duplicates.store.svelte');

const groups = [{ item: { id: '1', question: 'Q1' }, duplicates: [{ id: '2', question: 'Q2', relevance: 90 }] }];

function stubDuplicates(body: unknown = { groups }) {
  return stubFetch({ '/jan/duplicates': { body } });
}

describe('DuplicatesStore', () => {
  test('fetches on the first open only', async () => {
    const fetchStub = stubDuplicates();
    const store = new DuplicatesStore();

    store.toggle('jan');
    await Bun.sleep(1);
    store.toggle('jan');
    store.toggle('jan');
    await Bun.sleep(1);

    expect(store.open).toBe(true);
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(store.groups).toHaveLength(1);
    expect(store.loading).toBe(false);
  });

  test('is loading until the response arrives', async () => {
    stubDuplicates();
    const store = new DuplicatesStore();

    store.toggle('jan');
    expect(store.loading).toBe(true);

    await Bun.sleep(1);
    expect(store.loading).toBe(false);
  });

  test('refetches when open and does nothing when closed', async () => {
    const fetchStub = stubDuplicates();
    const store = new DuplicatesStore();

    store.refetchIfOpen('jan');
    expect(fetchStub).not.toHaveBeenCalled();

    store.toggle('jan');
    await Bun.sleep(1);
    store.refetchIfOpen('jan');
    await Bun.sleep(1);

    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  test('keeps the groups when a fetch fails', async () => {
    stubDuplicates();
    const store = new DuplicatesStore();
    store.toggle('jan');
    await Bun.sleep(1);

    stubFetch({ '/jan/duplicates': { status: 500, body: { error: { code: 'X', message: 'boom' } } } });
    store.refetchIfOpen('jan');
    await Bun.sleep(1);

    expect(store.groups).toHaveLength(1);
    expect(store.loading).toBe(false);
  });

  test('does not fetch without a username', async () => {
    const fetchStub = stubDuplicates();
    const store = new DuplicatesStore();

    store.toggle(undefined);
    await Bun.sleep(1);

    expect(fetchStub).not.toHaveBeenCalled();
    expect(store.loading).toBe(false);
  });
});
