<script module lang="ts">
// Marks previews as clipped when their content overflows the max-height,
// so the fade-out mask only appears when something is actually cut off.
// Shared by all cards: measuring everything before toggling any class avoids a relayout per card.
const clipObserver = new ResizeObserver((entries) => {
  const measured = entries.map(({ target }) => ({ target, clipped: target.scrollHeight > target.clientHeight + 1 }));
  for (const { target, clipped } of measured) target.classList.toggle('clipped', clipped);
});
</script>

<script lang="ts">
import { formatTimestamp, type Item } from '../../lib/items.svelte';
import { link, navigate } from '../../lib/router.svelte';
import Button from '../common/Button.svelte';
import MarkdownRenderer from '../common/MarkdownRenderer.svelte';
import TagBadge from '../common/TagBadge.svelte';

interface Props {
  item: Item;
  username: string;
  isOwner: boolean;
  onEdit: (item: Item, e?: Event) => void;
  onDelete: (item: Item, e: Event) => void;
  onKeyDown: (item: Item, e: KeyboardEvent) => void;
}

const { item, username, isOwner, onEdit, onDelete, onKeyDown }: Props = $props();

function clipFade(node: HTMLElement) {
  clipObserver.observe(node);
  return { destroy: () => clipObserver.unobserve(node) };
}

function handleCardClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest('a, button, input, select, textarea, [role="button"]')) return;
  navigate(`/${username}/items/${item.id}`);
}
</script>

<article
  class="item-card group card focus-ring flex flex-col p-4 shadow-sm cursor-pointer"
  onclick={handleCardClick}
  tabindex={isOwner ? 0 : -1}
  onkeydown={(e) => onKeyDown(item, e)}
  data-shortcut={isOwner ? 'question' : undefined}
>
  <div class="flex-1 flex flex-col">
    <a
      href="/{username}/items/{item.id}"
      use:link
      class="focus-ring block rounded-sm"
      data-shortcut={isOwner ? undefined : 'question'}
    >
      <div class="flex gap-2 mb-3">
        <h2 class="text-sm font-semibold text-card-foreground group-hover:text-primary transition-colors leading-snug">
          {item.question}
        </h2>
      </div>
    </a>

    {#if item.answer}
      <div class="answer-preview mb-3" use:clipFade>
        <MarkdownRenderer content={item.answer} />
      </div>
    {/if}
  </div>

  <!-- Line 1: Tags -->
  <div class="flex items-center gap-2 flex-wrap mt-auto">
    {#each item.tags as tag}
      <TagBadge name={tag.name} color={tag.color} />
    {/each}
  </div>

  <!-- Line 2: Date left, actions right -->
  <div class="flex items-center mt-2">
    <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
      <svg class="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
      <span class="hidden md:inline text-muted-foreground/60">Created</span>
      <span class="font-mono">{formatTimestamp(item.created_at)}</span>
      {#if item.updated_at !== item.created_at}
        <span class="hidden md:inline text-muted-foreground/40">·</span>
        <span class="hidden md:inline text-muted-foreground/60">Updated</span>
        <span class="hidden md:inline font-mono">{formatTimestamp(item.updated_at)}</span>
      {/if}
    </div>

    {#if isOwner}
      <div class="ml-auto flex gap-0.5">
        <Button type="button" variant="icon-edit" onclick={(e) => onEdit(item, e)} aria-label="Edit question">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z"
            />
          </svg>
        </Button>
        <Button type="button" variant="icon-delete" onclick={(e) => onDelete(item, e)} aria-label="Delete question">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
            />
          </svg>
        </Button>
      </div>
    {/if}
  </div>
</article>

<style>
.item-card {
  break-inside: avoid;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

@media (hover: hover) {
  .item-card:hover {
    border-color: hsl(var(--primary) / 0.45);
    box-shadow: 0 6px 20px -6px hsl(var(--primary) / 0.25);
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .item-card:hover {
    transform: translateY(-2px);
  }
}

.answer-preview {
  max-height: 15rem;
  overflow: hidden;
  position: relative;
}

/* Fade the last lines out instead of hard-clipping mid-line (set by clipFade) */
.answer-preview:global(.clipped) {
  -webkit-mask-image: linear-gradient(to bottom, black calc(100% - 3rem), transparent);
  mask-image: linear-gradient(to bottom, black calc(100% - 3rem), transparent);
}

.answer-preview :global(.prose) {
  font-size: 0.875rem;
  line-height: 1.5rem;
}

.answer-preview :global(.prose p) {
  margin-bottom: 0.5rem;
}

.answer-preview :global(.prose code) {
  font-size: 0.8125rem;
}

.answer-preview :global(.prose pre) {
  margin-bottom: 0.5rem;
  max-height: 8rem;
  overflow: auto;
}
</style>
