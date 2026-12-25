<script lang="ts">
import { closeShortcutHelp, getShortcutHelpState, shortcuts } from '../../lib/shortcuts.svelte';
import Button from './Button.svelte';

const helpState = getShortcutHelpState();
const titleId = $props.id();

const existingKeys = [
  ['Enter / Space', 'Select or deselect the focused tag'],
  ['Delete / Backspace', 'Delete the focused tag in the sidebar (your own list)'],
  ['Enter', 'Edit the focused question card (your own list)'],
  ['Delete / Backspace', 'Delete the focused question card (your own list)'],
  ['Enter', 'Add the tag typed in the tag field (create/edit dialog)'],
  ['Ctrl+Enter', 'Save (create/edit dialog)'],
  ['Escape', 'Close a dialog or the tag menu, leave the search field'],
];

let dialogElement: HTMLDialogElement;

$effect(() => {
  if (helpState.isOpen) {
    dialogElement.showModal();
  } else {
    dialogElement.close();
  }
});
</script>

{#snippet row(keys: string, help: string)}
  <div class="flex items-baseline gap-3">
    <dt class="w-36 shrink-0 font-mono text-xs font-semibold text-card-foreground">{keys}</dt>
    <dd class="text-sm text-muted-foreground">{help}</dd>
  </div>
{/snippet}

<dialog bind:this={dialogElement} aria-labelledby={titleId} class="dialog max-w-lg w-full" onclose={closeShortcutHelp}>
  <div class="p-6">
    <div class="mb-6 flex items-center justify-between gap-3">
      <h2 id={titleId} class="dialog-title">Keyboard Shortcuts</h2>
      <Button type="button" variant="cancel" size="sm" onclick={closeShortcutHelp}>Close</Button>
    </div>

    <dl class="space-y-2">
      {#each shortcuts as shortcut}
        {@render row(
          `Alt+${shortcut.key.toUpperCase()}`,
          shortcut.where ? `${shortcut.help} (${shortcut.where} only)` : shortcut.help,
        )}
      {/each}
    </dl>

    <dl class="mt-4 space-y-2 border-t border-border pt-4">
      {#each existingKeys as [keys, help]}
        {@render row(keys, help)}
      {/each}
    </dl>
  </div>
</dialog>
