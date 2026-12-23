<script lang="ts">
import Button from '../common/Button.svelte';

interface Props {
  exporting: boolean;
  exportError: string | null;
  restoring: boolean;
  restoreResult: string | null;
  restoreError: string | null;
  onexport: () => void;
  onrestore: (file: File, clearBeforeRestore: boolean) => Promise<boolean>;
}

const { exporting, exportError, restoring, restoreResult, restoreError, onexport, onrestore }: Props = $props();

let fileInput: HTMLInputElement | null = null;
let selectedFile = $state<File | null>(null);
let clearBeforeRestore = $state(false);

function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedFile = input.files?.[0] ?? null;
}

async function importFromFile() {
  if (!selectedFile) return;
  if (await onrestore(selectedFile, clearBeforeRestore)) {
    selectedFile = null;
    clearBeforeRestore = false;
    if (fileInput) fileInput.value = '';
  }
}
</script>

<div class="mt-6">
  <h2 class="section-header mb-3">Export items</h2>
  <div class="card px-5 py-4 space-y-3">
    <p class="font-mono text-xs text-muted-foreground">
      Download all your items as a JSON file. You can import it again below.
    </p>
    <Button onclick={onexport} disabled={exporting} size="sm">
      {exporting ? 'Exporting…' : 'Export items'}
    </Button>
    {#if exportError}
      <div
        class="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 font-mono text-sm text-destructive"
      >
        {exportError}
      </div>
    {/if}
  </div>
</div>

<div class="mt-6">
  <h2 class="section-header mb-3">Import items</h2>
  <div class="card px-5 py-4 space-y-3">
    <p class="font-mono text-xs text-muted-foreground">
      Upload a file to restore your items. Existing items with matching IDs will be overwritten.
    </p>
    <label
      class="cursor-pointer rounded-lg border border-border px-4 py-2 font-mono text-sm text-card-foreground hover:bg-muted transition-colors inline-block"
    >
      <input
        type="file"
        accept="application/json,.json"
        class="sr-only"
        bind:this={fileInput}
        onchange={onFileSelected}
      />
      {selectedFile ? selectedFile.name : 'Import from file'}
    </label>
    {#if selectedFile}
      <label class="flex items-center gap-2 font-mono text-sm text-card-foreground cursor-pointer">
        <input type="checkbox" bind:checked={clearBeforeRestore} class="rounded" />
        Delete existing data before importing
      </label>
      <button
        type="button"
        onclick={importFromFile}
        disabled={restoring}
        class="rounded-lg bg-primary px-4 py-2 font-mono text-sm text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {restoring ? 'Importing…' : 'Import'}
      </button>
    {/if}
    {#if restoreResult}
      <div
        class="rounded-lg border border-green-500/50 bg-green-500/10 px-4 py-3 font-mono text-sm text-green-700 dark:text-green-400"
      >
        {restoreResult}
      </div>
    {/if}
    {#if restoreError}
      <div
        class="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 font-mono text-sm text-destructive"
      >
        {restoreError}
      </div>
    {/if}
  </div>
</div>
