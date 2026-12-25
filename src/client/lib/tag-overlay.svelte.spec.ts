import { expect, test } from 'bun:test';
import { stubBrowser } from './test-helpers';

stubBrowser();
const { getTagOverlayState, setTagOverlayAvailable, toggleTagOverlay } = await import('./tag-overlay.svelte');

test('an open overlay closes when it becomes unavailable and stays closed', () => {
  const state = getTagOverlayState();
  setTagOverlayAvailable(true);
  toggleTagOverlay();
  expect(state.isOpen).toBe(true);

  setTagOverlayAvailable(false);
  expect(state.isOpen).toBe(false);

  setTagOverlayAvailable(true);
  expect(state.isOpen).toBe(false);
});
