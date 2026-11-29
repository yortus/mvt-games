# HTML JSX Runtime: Findings from the Arcade

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-10-05 |
| Updated  | 2026-11-29 |

## Description

The Arcade's page (proposal [036](../../archive/036-website-arcade.md), now
the site kit's `packages/sites/site-kit/src/arcade/`) was the first real
application screen built with `@mvtjs/html`'s JSX runtime: a search box
with tokens and suggestions, a card wall that reflows, dialogs, a pause
menu, and a transition that moves elements every frame. What it showed
about the runtime is below, each with what might be done. Decide each one:
change the runtime, document the behaviour, or leave it.

This was task 026's last criterion. 026 was absorbed into 036.

### Findings

- [ ] **Changing styles need a refresh step.** `style` is fixed
  (`html-elements.ts`), so the cards and the transition, which move every
  frame, each write their styles in a refresh step with change checks of
  their own (`card-view.tsx`, `entry-transition-view.tsx`). A changeable
  attribute per style property, or one for CSS custom properties (`style-`
  or `var-`, as `data-` and `aria-` are prefixes now), would remove that
  boilerplate.
- [x] **An element hidden by its own `visible` binding skips its refresh,
  and its subtree.** As designed. Chapter 12's "Hiding a Subtree with
  `visible`" now teaches it, for every renderer. The README line is in the
  criteria below.
- [ ] **A dialog can't take the focus in the frame it opens.** Its
  `visible` binding is written in its own refresh, after its parent's step.
  So a parent step that focuses into it finds it still hidden, and a hidden
  element can't take the focus. The page's `focusOnOpen`
  (`site-kit/src/arcade/views/focus-on-open.ts`) tries again each frame
  until the focus lands. A recipe in the docs, or a step that runs after the
  element's own bindings (an `onShown`, or a refresh step that can ask to
  run after its subtree), would do.
- [ ] **Missing event attributes.** The page still adds listeners by hand,
  through `ref`: `focusin` and `pointerover` in `card-wall-view.tsx` (the
  bubbling forms of the `onFocus` and `onPointerEnter` the runtime has,
  which a container needs to hear about its children), and `mousedown` in
  `search-bar-view.tsx` and `nav-search-view.tsx` (to keep the focus in the
  search box when a suggestion is clicked). Add `onFocusIn`, `onFocusOut`,
  `onPointerOver`, `onPointerOut` and `onMouseDown`, or say how to add an
  event attribute.
- [ ] **`<img>` has no `loading` attribute**, and `loading` must be set
  before `src`, which starts a load, so a lazy image needs a `ref`. Add
  `loading` (and `decoding`), written before `src`.
- [x] ~~**`memoiseLast` takes primitives only.**~~ Moot: `memoiseLast` is
  gone. Its successors, `watch` and `createComputed`, document that their
  getters return primitives.

### Worked well

- **`value` isn't written while its field has the focus**, so a search box
  bound to the model never fights the person typing. It's documented on
  the `value` attribute in `html-elements.ts`, but not yet in the README.
- **`visible` is the `hidden` attribute**, so hidden content is hidden from
  assistive technology too.
- **Elements made outside JSX can be children** (the entry host's stage
  element), which kept the runner simple.

## Acceptance Criteria

- [ ] Each finding above decided, and done or left with a reason
- [ ] `@mvtjs/html`'s README describes what is kept as designed (`visible`
  skipping a subtree, `value` while focused)

## Progress Log

- 2026-10-05: Created from 036's step 10, from its section 11.1 and what
  the later rounds of the Arcade found.
- 2026-11-29: Checked against the code in a clean-up of the notes. Ticked
  `visible` (taught in Chapter 12) and `memoiseLast` (gone). The rest is
  still open, and the paths now point to the site kit, where the page moved
  when the Arcade split into three sites.
