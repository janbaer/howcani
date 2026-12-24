import { expect, mock, test } from 'bun:test';
import { stubBrowser } from './test-helpers';

stubBrowser();
const { refresh } = await import('./version.svelte');

test('refresh reloads at once when no new service worker is waiting', () => {
  const reload = mock();
  Object.assign(window.location, { reload });

  refresh();

  expect(reload).toHaveBeenCalledTimes(1);
});
