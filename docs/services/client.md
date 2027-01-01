> **Status:** Final — 2026-10-24
> **Open:** —
# Client

## Filter state lives in `localStorage`, not the URL

Tags and search are stored under `howcani_filter_<username>` so they survive the `{#key path}` recreate on navigation. URL query params for tags were rejected: they caused a reactive loop (`_currentQuery` is `$state`, read in `load()` inside an `$effect`). The cost is that tag filters cannot be shared or bookmarked. A stored search is restored once per user on the first load, via `setSearchQuery()` deferred with `setTimeout`, because writing the search `$state` inside the effect that reads it loops; after that an empty search counts as deliberately cleared. `load()` uses the local `initialTags` for its first fetch, a `$state` write is not guaranteed to be visible synchronously.

Satisfies: R5, R6 · Origin: #58 · Date: 2026-03-06

## The saved filter follows a tag change only where it happens

The filter stores tag names, so renaming or deleting a selected tag rewrites it before the list reloads. Only the browser where the change happens does this; a filter saved in another browser keeps the old name.

Satisfies: R6, R17 · Origin: #249 · Date: 2026-12-25

## The code copy button is added after sanitization

A `$effect` adds the button to each `<pre>` after `{@html}` has rendered. A custom `marked` renderer would not work: DOMPurify strips the button and its handlers, and allowing them would weaken the sanitizing. Added afterwards, it opens no XSS surface.

Satisfies: R4 · Origin: #18 · Date: 2026-02-18

## The editor is CodeMirror, wrapped by hand

Carta hit Svelte 5 and native `<dialog>` problems and was dropped. External `value` changes go through `view.dispatch`, and the sync effect must not fire `onChange` for them, or it loops. Read-only is toggled through a `Compartment`. The keymap has to be added explicitly: without it Firefox inserts no second empty line and undo does nothing. It is `standardKeymap`, because `defaultKeymap` binds Ctrl+Enter, which saves the dialog. Create and edit share `ItemFormModal`: `item === null` opens create mode, an `Item` opens edit mode, `undefined` keeps it closed.

Satisfies: R3 · Origin: implement-item-management-ui, #50 · Date: 2026-02-09, 2026-03-01

## The editor is loaded when the dialog opens

CodeMirror with its languages was most of the client JavaScript, but only create and edit need it, so `ItemFormModal` imports `MarkdownEditor` dynamically; a static import anywhere puts it back on the first page. There is no preload in the background. A tab that stayed open across a deploy asks for an editor file that no longer exists. The dialog then shows a message with a reload button instead of reloading on its own, because a reload discards what was typed; question and tags can still be saved, the existing answer is kept.

Satisfies: R15 · Origin: #241 · Date: 2026-12-24

## App shell mode is opt-in, the `lg` classes move together

ItemList uses fixed-height regions with independent scroll through `Layout appShell`; new pages that need it must pass `appShell={true}`. The `{#key path}` wrapper in `App.svelte` needs `h-full` or the page collapses. Below `lg` (1024px) the sidebar is replaced by a chip strip and a slide-in overlay. The `lg` classes and the `64rem` media query in ItemList and the `lg` class in the header must change together. The overlay toggle sits in the header below `md` only, so between 768 and 1023px only Alt+G opens it; accepted, that width is not used.

Satisfies: R15 · Origin: #68, mobile-tag-list · Date: 2026-03-09, 2026-02-14

## The tag overlay is a modal `<dialog>`

Escape, the focus staying inside and its return to the menu button come from `showModal()`, there is no key handling. The menu button focuses itself before the menu opens, because Safari does not focus a tapped button. The dialog element is always rendered, only its open state changes: removed while open, it would not give the focus back. It has to be closed at `lg`, not hidden with a class, because a hidden modal still blocks the whole page.

Satisfies: R6, R15 · Origin: #242 · Date: 2026-12-25

## Keyboard shortcuts are Alt combinations

Single keys are not used because Vimium takes `n`, `/`, `t` and `?` before the page sees them. The shortcuts stay quiet while a modal is open, which they detect with `dialog:modal`: every dialog has to be a native `<dialog>` opened with `showModal()`, otherwise the keys act behind it.

Satisfies: R24 · Origin: #250 · Date: 2026-12-25

## A modal is not placed inside an element a breakpoint hides

A hidden modal still blocks the whole page, so the tag edit and delete dialogs sit with the other modals at the end of `ItemList`, not in the `hidden lg:block` sidebar that opens them. Unlike the tag overlay they stay open below `lg`, because closing them would discard what was typed.

Satisfies: R15 · Origin: #249 · Date: 2026-12-25

## Reduced motion stops movement, not fades

With `prefers-reduced-motion` nothing moves except spinners and skeletons, which show that something is loading; colour and opacity fades stay. New animations follow this: their movement goes into the `no-preference` block in `index.html` or behind `motion-safe:`, and a dialog that enters differently sets `--dialog-enter`. CSS alone is not enough for movement started in JS or SVG (page transition, the logo's `<animate>`), those read `prefersReducedMotion` from `svelte/motion`.

Satisfies: R15 · Origin: #242 · Date: 2026-12-25

## Masonry uses multi-column with a grid enhancement

The list is CSS multi-column (`columns: 26rem`, cards `break-inside: avoid`) and switches to grid with `@supports (display: grid-lanes)` or `grid-template-rows: masonry`. Multi-column was rejected in the first design and brought back in #56. Cards must not set `min-height`. The manifest `theme_color` must equal the light-mode `--primary`, and `index.html` has a second `theme-color` pair that `theme.svelte.ts` keeps in sync. `app.webmanifest` has to be in the static file set in `src/server/static-files.ts`, or it is not served.

Satisfies: R15 · Origin: improve-listview-layout, add-web-manifest, #56 · Date: 2026-02-15, 2026-03-06

## The first page is sized to the window and shown without animation

`ItemListStore.pageSize` estimates columns and rows from the window plus one spare row, because every hidden card costs Markdown rendering and masonry layout before the first paint. Its constants follow the `26rem` card width, the sidebar width and the `15rem` preview height, so they change together. The next page starts at `items.length`, not at a multiple of `pageSize`, which changes on resize. Only cards loaded by scrolling use `scrollReveal`.

Satisfies: R15 · Date: 2026-12-24

## The tag color list exists twice

The color picker's `PRESET_COLORS` must start with the backend's `DEFAULT_COLORS` (`domain/tag.ts`), which picks the color for auto-created tags. Change the backend list and the picker has to follow. Tags are created implicitly, so there is no POST; deleting a tag removes it from all items.

Satisfies: R17 · Origin: implement-tag-management-ui, implement-tag-management · Date: 2026-02-08, 2026-02-10

## The theme is a class, everything else follows it

The toggle sets `.dark` on `<html>`. Tailwind's `dark:` follows the OS unless `@custom-variant dark` in `app.css` points it at that class. `color-scheme` is set next to the color tokens in `index.html`; `light-dark()` in the editor and native controls depend on it.

Date: 2026-12-24

## Dialogs are frosted glass with separate values per theme

In dark mode the page behind a dialog is almost black, so the glass only shows with a more transparent card and a brightened backdrop. Blur alone shows nothing over black, so the dark card also gets a white gradient as its own shine and a brighter edge. Two `brightness()` steps do that: their product (1.75) is the visible boost, the second one (0.4) caps how bright a white image behind the dialog can get. A single step makes the text on top unreadable there. Muted text is darker (light) or lighter (dark) inside dialogs to keep its contrast over blurred code blocks; the override has to be `--color-muted-foreground`, because the `--color-*` tokens are resolved on `:root`. With `prefers-reduced-transparency` dialogs are solid.

Date: 2026-12-31

## The security headers are part of the build

`build-client.ts` sets them on the page in the manifest it hands to the server build, and Bun sends them on every route of the HTML import. Only the built page has them: Bun's dev server injects an inline script the policy would block, and `bun run start` sends none either, so test the policy against `dist/`. The theme script in `index.html` stays inline because it must run before the first paint; the policy allows it by a fixed hash, because one computed during the build would allow any inline script. After a change to the script `check:dist` fails and prints the new hash. The `@font-face` rules are in `index.html` because the bundler cannot resolve `/fonts/` URLs in a stylesheet. Fonts are cached for 30 days, so a changed one gets a new file name. Images in answers load over `https:` only, `http:` and `data:` images are blocked on purpose.

Satisfies: R22, R23 · Origin: #243 · Date: 2026-12-24
