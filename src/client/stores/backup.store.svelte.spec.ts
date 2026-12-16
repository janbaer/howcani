import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { mockFetch } from '../../server/test-stubs';
import { respond, stubBrowser, stubFetch } from '../lib/test-helpers';

stubBrowser();
const { BackupStore } = await import('./backup.store.svelte');

const failure = { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'boom' } } };
const downloads: Array<{ download: string; href: string; clicked: boolean }> = [];
const spies: Array<{ mockRestore: () => void }> = [];
let createObjectURL: ReturnType<typeof spyOn<typeof URL, 'createObjectURL'>>;

beforeEach(() => {
  downloads.length = 0;
  createObjectURL = spyOn(URL, 'createObjectURL').mockReturnValue('blob:export');
  spies.push(createObjectURL);
  spies.push(spyOn(URL, 'revokeObjectURL').mockImplementation(() => {}));
  Object.assign(globalThis, {
    document: {
      createElement: () => {
        const anchor = { download: '', href: '', clicked: false, click: () => (anchor.clicked = true) };
        downloads.push(anchor);
        return anchor;
      },
      body: { appendChild: () => {}, removeChild: () => {} },
    },
  });
});

afterEach(() => {
  for (const spy of spies.splice(0)) spy.mockRestore();
  Reflect.deleteProperty(globalThis, 'document');
});

describe('export', () => {
  test('downloads the file named after the user and the date', async () => {
    stubFetch({ '/settings/export': { body: { version: 1 } } });
    const store = new BackupStore();

    await store.exportItems('jan');

    expect(downloads).toHaveLength(1);
    expect(downloads[0].download).toBe(`jan-export-${new Date().toLocaleDateString('sv-SE')}.json`);
    expect(downloads[0].href).toBe('blob:export');
    expect(downloads[0].clicked).toBe(true);
    expect(JSON.parse(await (createObjectURL.mock.calls[0][0] as Blob).text())).toEqual({ version: 1 });
    expect(store.exporting).toBe(false);
    expect(store.exportError).toBeNull();
  });

  test('is running until the response arrives', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    mockFetch(async () => {
      await gate;
      return respond();
    });
    const store = new BackupStore();

    const running = store.exportItems('jan');
    expect(store.exporting).toBe(true);

    release();
    await running;
    expect(store.exporting).toBe(false);
  });

  test('shows an error when the download cannot be started', async () => {
    stubFetch({ '/settings/export': { body: { version: 1 } } });
    createObjectURL.mockImplementation(() => {
      throw new Error('no blob');
    });
    const store = new BackupStore();

    await store.exportItems('jan');

    expect(store.exportError).toBe('Export failed');
    expect(store.exporting).toBe(false);
  });

  test('shows the server error and downloads nothing', async () => {
    stubFetch({ '/settings/export': failure });
    const store = new BackupStore();

    await store.exportItems('jan');

    expect(store.exportError).toBe('boom');
    expect(store.exporting).toBe(false);
    expect(downloads).toHaveLength(0);
  });

  test('shows a network error', async () => {
    mockFetch(async () => {
      throw new Error('offline');
    });
    const store = new BackupStore();

    await store.exportItems('jan');

    expect(store.exportError).toBe('Network error occurred');
    expect(downloads).toHaveLength(0);
  });

  test('clears the previous error when it starts again', async () => {
    stubFetch({ '/settings/export': failure });
    const store = new BackupStore();
    await store.exportItems('jan');

    stubFetch({ '/settings/export': { body: {} } });
    await store.exportItems('jan');

    expect(store.exportError).toBeNull();
  });
});

describe('restore', () => {
  const file = new File(['{}'], 'backup.json');

  test.each([
    [1, '1 item imported successfully.'],
    [3, '3 items imported successfully.'],
  ])('reports %d imported and returns true', async (imported, message) => {
    stubFetch({ '/settings/backups/restore': { body: { imported } } });
    const store = new BackupStore();

    const succeeded = await store.restore(file, false);

    expect(succeeded).toBe(true);
    expect(store.restoreResult).toBe(message);
    expect(store.restoreError).toBeNull();
    expect(store.restoring).toBe(false);
  });

  test('sends the clear flag', async () => {
    const fetchStub = stubFetch({ '/settings/backups/restore': { body: { imported: 0 } } });

    await new BackupStore().restore(file, true);

    const form = fetchStub.mock.calls[0][1]?.body as FormData;
    expect(form.get('clearBeforeRestore')).toBe('true');
  });

  test('shows the server error and returns false', async () => {
    stubFetch({ '/settings/backups/restore': failure });
    const store = new BackupStore();

    const succeeded = await store.restore(file, false);

    expect(succeeded).toBe(false);
    expect(store.restoreError).toBe('boom');
    expect(store.restoreResult).toBeNull();
    expect(store.restoring).toBe(false);
  });

  test('clears the previous result and error when it starts again', async () => {
    stubFetch({ '/settings/backups/restore': { body: { imported: 2 } } });
    const store = new BackupStore();
    await store.restore(file, false);

    stubFetch({ '/settings/backups/restore': failure });
    await store.restore(file, false);

    expect(store.restoreResult).toBeNull();
    expect(store.restoreError).toBe('boom');
  });

  test('is running until the response arrives', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    mockFetch(async () => {
      await gate;
      return respond({ body: { imported: 1 } });
    });
    const store = new BackupStore();

    const running = store.restore(file, false);
    expect(store.restoring).toBe(true);

    release();
    await running;
    expect(store.restoring).toBe(false);
  });
});
