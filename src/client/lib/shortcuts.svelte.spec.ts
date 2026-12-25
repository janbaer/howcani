import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import { stubBrowser } from './test-helpers';

stubBrowser();
const { getAuthState } = await import('./auth.svelte');
const { closeCreateModal, getCreateModalState } = await import('./create-modal.svelte');
const { navigate } = await import('./router.svelte');
const { closeShortcutHelp, getShortcutHelpState, handleShortcut } = await import('./shortcuts.svelte');
const { closeTagOverlay, getTagOverlayState, setTagOverlayAvailable } = await import('./tag-overlay.svelte');

const originalDocument = globalThis.document;
const authState = getAuthState();

let modalOpen = false;
let elements: Record<string, ReturnType<typeof element>[]> = {};

function element({ visible = true, inert = false } = {}) {
  return { checkVisibility: () => visible, closest: () => (inert ? {} : null), focus: mock() };
}

function press(key: string, modifiers: Partial<KeyboardEvent> & { states?: string[] } = {}) {
  const { states = [], ...init } = modifiers;
  const preventDefault = mock();
  handleShortcut({
    key,
    altKey: true,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    getModifierState: (modifier: string) => states.includes(modifier),
    preventDefault,
    ...init,
  } as KeyboardEvent);
  return preventDefault;
}

function nothingHappened() {
  const focused = Object.values(elements)
    .flat()
    .some((el) => el.focus.mock.calls.length > 0);
  return !focused && !getCreateModalState().isOpen && !getShortcutHelpState().isOpen && !getTagOverlayState().isOpen;
}

beforeEach(() => {
  modalOpen = false;
  elements = { search: [element()], question: [element()], tag: [element()] };
  Object.assign(globalThis, {
    document: {
      querySelector: (selector: string) => (selector === 'dialog:modal' && modalOpen ? {} : null),
      querySelectorAll: (selector: string) => elements[selector.match(/data-shortcut="(\w+)"/)?.[1] ?? ''] ?? [],
    },
  });
  authState.user = { id: '1', username: 'jan', email: 'jan@example.com' } as typeof authState.user;
  closeCreateModal();
  closeShortcutHelp();
  closeTagOverlay();
  setTagOverlayAvailable(false);
  navigate('/jan/items');
});

afterAll(() => {
  authState.user = null;
  closeCreateModal();
  closeShortcutHelp();
  setTagOverlayAvailable(false);
  Object.assign(globalThis, { document: originalDocument });
});

describe('combinations', () => {
  test('Alt+N opens the create dialog on the own list', () => {
    const preventDefault = press('n');

    expect(getCreateModalState().isOpen).toBe(true);
    expect(preventDefault).toHaveBeenCalled();
  });

  test('caps lock does not matter', () => {
    press('N');

    expect(getCreateModalState().isOpen).toBe(true);
  });

  test.each([
    ['/', 'search'],
    ['q', 'question'],
    ['g', 'tag'],
  ])('Alt+%s focuses the first %s', (key, target) => {
    press(key);

    expect(elements[target][0].focus).toHaveBeenCalled();
  });

  test('hidden and inert elements are skipped', () => {
    elements.search = [element({ visible: false }), element({ inert: true }), element()];

    press('/');

    expect(elements.search.map((el) => el.focus.mock.calls.length)).toEqual([0, 0, 1]);
  });

  test('Alt+G opens the tag menu when it is available', () => {
    setTagOverlayAvailable(true);

    press('g');

    expect(getTagOverlayState().isOpen).toBe(true);
    expect(elements.tag[0].focus).not.toHaveBeenCalled();
  });

  test('Alt+K opens the help on every page', () => {
    navigate('/settings');

    press('k');

    expect(getShortcutHelpState().isOpen).toBe(true);
  });

  test('"/" typed with Shift acts', () => {
    press('/', { shiftKey: true });

    expect(elements.search[0].focus).toHaveBeenCalled();
  });
});

describe('nothing to act on', () => {
  test.each(['/', 'q', 'g'])('Alt+%s without a target does nothing', (key) => {
    elements = {};

    expect(() => press(key)).not.toThrow();
    expect(nothingHappened()).toBe(true);
  });

  test('Alt+N does nothing on the list of another user', () => {
    navigate('/edith/items');

    press('n');

    expect(nothingHappened()).toBe(true);
  });

  test('Alt+N does nothing when signed out', () => {
    authState.user = null;

    press('n');

    expect(nothingHappened()).toBe(true);
  });

  test('Alt+N does nothing away from the question list', () => {
    navigate('/jan/items/42');

    press('n');

    expect(nothingHappened()).toBe(true);
  });
});

describe('ignored keys', () => {
  test.each(['n', '/', 'g', 'q', 'k', '?', 't'])('the single key %s does nothing', (key) => {
    const preventDefault = press(key, { altKey: false });

    expect(nothingHappened()).toBe(true);
    expect(preventDefault).not.toHaveBeenCalled();
  });

  test.each([
    ['Ctrl', { ctrlKey: true }],
    ['Super', { metaKey: true }],
    ['Super as modifier state', { states: ['Super'] }],
    ['AltGr', { states: ['AltGraph'] }],
    ['Shift', { shiftKey: true }],
  ])('an additional %s does nothing', (_name, modifiers) => {
    for (const key of ['n', 'g', 'q', 'k']) press(key, modifiers);

    expect(nothingHappened()).toBe(true);
  });

  test.each([
    ['Ctrl', { ctrlKey: true }],
    ['Super', { metaKey: true }],
  ])('"/" with an additional %s does nothing', (_name, modifiers) => {
    press('/', { shiftKey: true, ...modifiers });

    expect(nothingHappened()).toBe(true);
  });

  test('a combination from a text field acts', () => {
    press('n', { target: { tagName: 'INPUT' } as unknown as EventTarget });

    expect(getCreateModalState().isOpen).toBe(true);
  });

  test.each(['n', '/', 'g', 'q', 'k'])('Alt+%s does nothing while a modal dialog or the tag menu is open', (key) => {
    modalOpen = true;

    const preventDefault = press(key);

    expect(nothingHappened()).toBe(true);
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
