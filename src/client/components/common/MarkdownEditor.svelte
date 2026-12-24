<script lang="ts">
import { history, historyKeymap, standardKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { languages } from '@codemirror/language-data';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, placeholder as cmPlaceholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { onDestroy, onMount } from 'svelte';

interface Props {
  value: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  label: string;
}

const { value, onChange, disabled = false, placeholder: placeholderText, label }: Props = $props();

let containerElement: HTMLDivElement;
let view: EditorView | null = null;
let isExternalUpdate = false;

const readOnlyCompartment = new Compartment();

const highlightStyle = HighlightStyle.define([
  {
    tag: [tags.heading1, tags.heading2, tags.heading3, tags.heading4, tags.heading5, tags.heading6],
    color: 'light-dark(#219, #8ab4f8)',
    fontWeight: 'bold',
  },
  { tag: tags.strong, fontWeight: 'bold' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: tags.monospace, color: 'light-dark(#d14, #f28b82)' },
  { tag: tags.link, color: 'light-dark(#219, #8ab4f8)', textDecoration: 'underline' },
  { tag: tags.url, color: 'light-dark(#219, #8ab4f8)' },
  { tag: tags.meta, color: 'light-dark(#555, #9aa5ab)' },
  { tag: tags.comment, color: 'light-dark(#940, #d7a65f)' },
  { tag: tags.keyword, color: 'light-dark(#708, #d19af0)' },
  { tag: [tags.string, tags.deleted], color: 'light-dark(#a11, #f0a08a)' },
  { tag: [tags.regexp, tags.escape], color: 'light-dark(#c30, #ff9e64)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'light-dark(#164, #7fd1a0)' },
  { tag: tags.invalid, color: 'light-dark(#d00, #ff6b6b)' },
]);

const editorTheme = EditorView.theme({
  '&': {
    height: '300px',
    fontFamily: "'JetBrains Mono', 'Courier New', monospace",
    fontSize: '0.875rem',
    border: '1px solid hsl(var(--border))',
    borderRadius: '0.5rem',
    background: 'hsl(var(--background))',
    color: 'hsl(var(--foreground))',
  },
  '.cm-scroller': { fontFamily: 'inherit' },
  '.cm-content': { caretColor: 'hsl(var(--foreground))' },
  '.cm-gutters': {
    background: 'hsl(var(--muted))',
    borderRight: '1px solid hsl(var(--border))',
    color: 'hsl(var(--muted-foreground))',
  },
});

onMount(() => {
  const state = EditorState.create({
    doc: value || '',
    extensions: [
      lineNumbers(),
      history(),
      keymap.of([...standardKeymap, ...historyKeymap]),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      cmPlaceholder(placeholderText || 'Enter markdown here...'),
      markdown({ base: markdownLanguage, codeLanguages: languages }),
      syntaxHighlighting(highlightStyle),
      editorTheme,
      readOnlyCompartment.of(EditorState.readOnly.of(disabled)),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !isExternalUpdate && onChange) {
          onChange(update.state.doc.toString());
        }
      }),
    ],
  });

  view = new EditorView({ state, parent: containerElement });
});

onDestroy(() => {
  if (view) {
    view.destroy();
    view = null;
  }
});

$effect(() => {
  if (view && view.state.doc.toString() !== value) {
    isExternalUpdate = true;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value || '' } });
    isExternalUpdate = false;
  }
});

$effect(() => {
  if (view) {
    view.dispatch({ effects: readOnlyCompartment.reconfigure(EditorState.readOnly.of(disabled)) });
  }
});
</script>

<div bind:this={containerElement}></div>
