# @mvtjs/three

## 0.10.2

No changes in this release.

## 0.10.1

### Patch Changes

- 96dd7c3: `createPointerPicker` now ends a press when the browser cancels it, as it does when it takes over a touch to scroll. Before, the press stayed down, so the next move counted towards a drag that had ended. A cancelled press doesn't dispatch a `click`. The picker also follows one press at a time, by its pointer's id. A second finger's events are still dispatched, but its press no longer restarts or ends the first one's, and its moves don't count towards the first one's drag. `PointerLike` has a new optional `pointerId`, which DOM pointer events already have.

## 0.10.0

### Minor Changes

- 2ee9b17: Every JSX element now accepts an `owns` attribute. It lists the resources that your view made for the element, such as textures, geometries and materials. Each one is freed when the element is destroyed, so you don't need an `onDestroyed` to free them. Each renderer frees a resource its own way. `@mvtjs/pixi` destroys it, and destroys a texture's source with the texture. `@mvtjs/three` disposes it. `@mvtjs/html` aborts anything with an `abort()` method, such as an `AbortController`. It closes anything with a `close()` method, and destroys anything with a `destroy()` method. Each package exports the type that its `owns` attribute accepts as `OwnedResource`.
  
  An element table can now define creation attributes, with `creation()`, or with `creation({ required: true })` for one that the element can't be made without. They're for options that a renderer reads only in its constructor, such as the size of a batch. The runtime passes their values to the element's `create`.
  
  Breaking: `JsxTarget` has a new `release` function, which frees a resource that an `owns` attribute lists. A JSX target of your own needs to add it.

### Patch Changes

- Updated dependencies [2ee9b17]
  - @mvtjs/utils@0.10.0

## 0.9.0

### Patch Changes

- Updated dependencies [446eb59]
- Updated dependencies [8830b12]
  - @mvtjs/utils@0.9.0

## 0.8.0

### Patch Changes

- Updated dependencies [7ec36de]
- Updated dependencies [80cb13b]
- Updated dependencies [7ec36de]
  - @mvtjs/utils@0.8.0

## 0.7.0

### Patch Changes

- @mvtjs/utils@0.7.0

## 0.6.1

No changes in this release.

## 0.6.0

### Patch Changes

- @mvtjs/utils@0.6.0

## 0.5.0

### Minor Changes

- 0a722e0: A program must now load one copy of each @mvtjs package. A second copy throws an error as it loads, which names both copies and says how to keep one. Before, copies of the same version shared their state, and copies of different versions logged a warning. If you upgrade and see the error, run `npm ls @mvtjs/utils` to find the second copy, then `npm dedupe` or npm `overrides`, and in Vite, list the @mvtjs packages in `resolve.dedupe`. A test that resets its modules, with `vi.resetModules()` or `jest.resetModules()`, loads the packages again too, so keep it in a file of its own. `PROTOCOL`, `shareAcrossCopies` and `registerCopy` are no longer exported from `@mvtjs/utils`. See "Keep one copy" in its README.

### Patch Changes

- Updated dependencies [9b362b5]
- Updated dependencies [0a722e0]
  - @mvtjs/utils@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [d8b0431]
  - @mvtjs/utils@0.4.0

## 0.3.0

### Minor Changes

- d991d62: There is a new `advanceTime(ms, ...items)`, beside the tick API, and the renderer packages re-export it. It advances models and views by `ms` milliseconds, as a game loop does, in steps of 16 ms, for a test or any other run without a loop. An item is a view of an installed renderer, or anything with an `update` method, such as a model. Each step updates every model, then every view, each in the order given, then awaits a microtask, so that a model with an internal `await` moves on. A view is told apart by its renderer, so a view with an `update` method of its own is still updated as a view. It does not refresh, so refresh the views once afterwards. A test can use it to show a view with presentation state, such as a banner counting up, at a known moment: `await advanceTime(300, banner)`.

### Patch Changes

- Updated dependencies [d991d62]
- Updated dependencies [4023035]
- Updated dependencies [12cd9ed]
- Updated dependencies [4023035]
  - @mvtjs/utils@0.3.0

## 0.2.0

### Minor Changes

- 0b4770d: Pixi JSX: `tint` takes any colour Pixi does, CSS strings included, not only numbers; containers take a `mask`. HTML JSX: `<td>` and `<th>` take `colSpan` and `rowSpan`, there is an `<output>` element, `<input>` and `<textarea>` take `autocomplete`, and every element takes `spellcheck`. three.js: `createPointerPicker` takes a `dragThreshold`, past which a press is a drag and its click is not dispatched.

### Patch Changes

- @mvtjs/utils@0.2.0
