<script lang="ts">
import type { TagWithCount } from '../../lib/items.svelte';
import { closeTagOverlay, getTagOverlayState } from '../../lib/tag-overlay.svelte';

interface Props {
  tags: TagWithCount[];
  selectedTags: string[];
  onToggleTag: (tagName: string) => void;
}

const { tags, selectedTags, onToggleTag }: Props = $props();
const overlayState = getTagOverlayState();

let dialogElement: HTMLDialogElement;

$effect(() => {
  if (overlayState.isOpen) {
    dialogElement.showModal();
  } else {
    dialogElement.close();
  }
});
</script>

<dialog
  bind:this={dialogElement}
  aria-label="Tag menu"
  class="[--dialog-enter:translateX(-100%)] h-full max-h-none w-64 max-w-[80vw] border-r border-border bg-card shadow-xl backdrop:bg-black/50"
  onclose={closeTagOverlay}
  onclick={(e) => e.target === e.currentTarget && closeTagOverlay()}
>
  <nav class="h-full overflow-y-auto p-4">
    <ul class="space-y-0.5">
      {#each tags as tag}
        {@const isSelected = selectedTags.includes(tag.name)}
        <li>
          <button
            onclick={() => onToggleTag(tag.name)}
            class="tag-nav-item
              {isSelected ? 'bg-primary/10 text-primary font-medium' : 'text-sidebar-foreground hover:bg-muted'}"
          >
            <span
              class="tag-nav-checkbox
              {isSelected ? 'border-primary bg-primary' : 'border-border'}"
            >
              {#if isSelected}
                <svg
                  class="h-3 w-3 text-primary-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="3"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              {/if}
            </span>

            <span class="truncate font-mono text-xs">{tag.name}</span>
          </button>
        </li>
      {/each}
    </ul>
  </nav>
</dialog>
