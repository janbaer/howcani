import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { Item } from '../lib/items.svelte';
import { stubBrowser } from '../lib/test-helpers';

stubBrowser();
const { ItemListStore } = await import('./item-list.store.svelte');

const TOTAL = 60;
const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
let requests: { limit: number; offset: number }[] = [];

function resizeWindow(innerWidth: number, innerHeight: number) {
  globalThis.window = { innerWidth, innerHeight } as Window & typeof globalThis;
}

beforeEach(() => {
  requests = [];
  globalThis.fetch = mock(async (url: string) => {
    const query = new URL(url, 'http://localhost').searchParams;
    const limit = Number(query.get('limit'));
    const offset = Number(query.get('offset') ?? 0);
    requests.push({ limit, offset });
    const items = Array.from({ length: Math.min(limit, TOTAL - offset) }, (_, i) => ({ id: String(offset + i) }));
    return Response.json({ items, total: TOTAL });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  globalThis.window = originalWindow;
});

describe('ItemListStore paging', () => {
  test.each([
    [1901, 1981, 18],
    [1920, 950, 12],
    [390, 844, 10],
  ])('sizes a page for a %ix%i window', (width, height, expected) => {
    resizeWindow(width, height);
    expect(new ItemListStore().pageSize).toBe(expected);
  });

  test('continues after the loaded items when the window was resized', async () => {
    resizeWindow(1901, 1981);
    const store = new ItemListStore();
    await store.loadItems('jan', '');

    resizeWindow(2400, 1981);
    await store.loadItems('jan', '', true);

    expect(requests).toEqual([
      { limit: 18, offset: 0 },
      { limit: 30, offset: 18 },
    ]);
    expect(store.items.map((i) => i.id)).toEqual(Array.from({ length: 48 }, (_, i) => String(i)));
    expect(store.hasMore).toBe(true);
  });

  test('reloading after scrolling starts over at the first page', async () => {
    resizeWindow(1901, 1981);
    const store = new ItemListStore();
    await store.loadItems('jan', '');
    await store.loadItems('jan', '', true);
    await store.loadItems('jan', '');

    expect(requests.at(-1)).toEqual({ limit: 18, offset: 0 });
    expect(store.items).toHaveLength(18);
  });
});

describe('ItemListStore card keys', () => {
  const item = { id: '1' } as Item;
  const card = {};

  function press(key: string, target: object) {
    const store = new ItemListStore();
    const preventDefault = mock(() => {});
    store.handleCardKeyDown(
      item,
      { key, target, currentTarget: card, preventDefault } as unknown as KeyboardEvent,
      true,
    );
    return { store, preventDefault };
  }

  test('acts on keys pressed on the card itself', () => {
    expect(press('Enter', card).store.editingItem?.id).toBe('1');
    expect(press('Delete', card).store.deletingItem?.id).toBe('1');
  });

  test('leaves keys to a button inside the card', () => {
    const { store, preventDefault } = press('Enter', {});
    expect(store.editingItem).toBeUndefined();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
