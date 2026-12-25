import { getAuthState } from './auth.svelte';
import { openCreateModal } from './create-modal.svelte';
import { getCurrentPath } from './router.svelte';
import { getTagOverlayState, toggleTagOverlay } from './tag-overlay.svelte';

interface Shortcut {
  key: string;
  where?: string;
  help: string;
  action: () => void;
}

export const shortcuts: Shortcut[] = [
  { key: 'n', where: 'your own question list', help: 'New question', action: createQuestion },
  { key: '/', where: 'question list', help: 'Search', action: () => focusFirst('search') },
  { key: 'g', where: 'question list', help: 'First tag, or the tag menu on narrow screens', action: focusTags },
  { key: 'q', where: 'question list', help: 'First question', action: () => focusFirst('question') },
  { key: 'k', help: 'Show this help', action: openShortcutHelp },
];

let isHelpOpen = $state(false);

export function openShortcutHelp() {
  isHelpOpen = true;
}

export function closeShortcutHelp() {
  isHelpOpen = false;
}

export function getShortcutHelpState() {
  return {
    get isOpen() {
      return isHelpOpen;
    },
  };
}

function createQuestion() {
  const { user } = getAuthState();
  if (user && decodeURIComponent(getCurrentPath()) === `/${user.username}/items`) openCreateModal();
}

function focusTags() {
  if (getTagOverlayState().isAvailable) toggleTagOverlay();
  else focusFirst('tag');
}

// Svelte marks outgoing elements inert during a transition, those cannot take the focus
function focusFirst(target: 'search' | 'question' | 'tag') {
  [...document.querySelectorAll<HTMLElement>(`[data-shortcut="${target}"]`)]
    .find((element) => element.checkVisibility() && !element.closest('[inert]'))
    ?.focus({ focusVisible: true });
}

export function handleShortcut(e: KeyboardEvent) {
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  // Firefox does not report Super as metaKey everywhere
  if (['AltGraph', 'Super', 'OS'].some((modifier) => e.getModifierState(modifier))) return;

  const key = e.key.toLowerCase();
  // "/" needs Shift on some layouts
  if (e.shiftKey && key !== '/') return;

  const shortcut = shortcuts.find((s) => s.key === key);
  if (!shortcut || document.querySelector('dialog:modal')) return;

  e.preventDefault();
  shortcut.action();
}
