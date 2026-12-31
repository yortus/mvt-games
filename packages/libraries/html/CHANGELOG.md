# @mvtjs/html

## 0.10.2

No changes in this release.

## 0.10.1

No changes in this release.

## 0.10.0

### Minor Changes

- 2ee9b17: Every JSX element now accepts an `owns` attribute. It lists the resources that your view made for the element, such as textures, geometries and materials. Each one is freed when the element is destroyed, so you don't need an `onDestroyed` to free them. Each renderer frees a resource its own way. `@mvtjs/pixi` destroys it, and destroys a texture's source with the texture. `@mvtjs/three` disposes it. `@mvtjs/html` aborts anything with an `abort()` method, such as an `AbortController`. It closes anything with a `close()` method, and destroys anything with a `destroy()` method. Each package exports the type that its `owns` attribute accepts as `OwnedResource`.
  
  An element table can now define creation attributes, with `creation()`, or with `creation({ required: true })` for one that the element can't be made without. They're for options that a renderer reads only in its constructor, such as the size of a batch. The runtime passes their values to the element's `create`.
  
  Breaking: `JsxTarget` has a new `release` function, which frees a resource that an `owns` attribute lists. A JSX target of your own needs to add it.

### Patch Changes

- Updated dependencies [2ee9b17]
  - @mvtjs/utils@0.10.0

## 0.9.0

### Minor Changes

- 446eb59: The Perfmon has a new row, Missed: the share of the frames your display could have shown that went missing even though the main thread had time to spare. It shows when something other than your code is holding frames up, such as the browser drawing what you asked for, which CPU time can't see. It works for every renderer, including a 2D canvas, which has no GPU timer. `PerfmonView`'s explanation now says that its CPU row leaves that drawing out.
  
  Breaking: `PerformanceSample` has a new `missedShare` value, from 0 to 1, and `METRIC_KINDS` has a new kind, so anything that builds a sample by hand for `createPerformanceHistory` needs to add it. `createPerformanceMeter` measures it for you.
  
  `estimateFrameBudgetMs`, new in `@mvtjs/utils`, says how long a frame has on this display, from the frame rates in a history.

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

### Minor Changes

- c9e7256: `@mvtjs/pixi`'s `createPerformanceMetrics` is gone, with its `PixiPerformanceMetrics` and `PerformanceMetricsOptions` types. It only wired `createPerformanceMeter`, from `@mvtjs/utils`, to Pixi's ticker and renderer, and the four lines it hid are now in `@mvtjs/pixi`'s README. `createGpuTimer` stays.
  
  `@mvtjs/html`'s `PerfmonView` takes a function for `unmeasured` as well as a list, so the metrics it shows as n/a can change, such as in a page that runs one game and then another. Given a `title`, it has a title bar, with its (i) at the right end, as a window has. An `infoNote` adds a paragraph to the top of its explanation, such as how to move or close the panel in your page. The faint line that marks a frame's budget in its CPU and GPU graphs now follows the display, from the highest frame rate it has seen (8.3 ms on a 120 Hz screen), in place of a fixed 16.7 ms, and `frameBudgetMs` sets it.

### Patch Changes

- @mvtjs/utils@0.6.0

## 0.5.0

### Minor Changes

- 0a722e0: A program must now load one copy of each @mvtjs package. A second copy throws an error as it loads, which names both copies and says how to keep one. Before, copies of the same version shared their state, and copies of different versions logged a warning. If you upgrade and see the error, run `npm ls @mvtjs/utils` to find the second copy, then `npm dedupe` or npm `overrides`, and in Vite, list the @mvtjs packages in `resolve.dedupe`. A test that resets its modules, with `vi.resetModules()` or `jest.resetModules()`, loads the packages again too, so keep it in a file of its own. `PROTOCOL`, `shareAcrossCopies` and `registerCopy` are no longer exported from `@mvtjs/utils`. See "Keep one copy" in its README.

### Patch Changes

- bc587e1: A `<select>` given a fixed `value`, such as `<select value="b">`, now shows that option. Before, it showed its first option, since the value was written before the options were added.
- Updated dependencies [9b362b5]
- Updated dependencies [0a722e0]
  - @mvtjs/utils@0.5.0

## 0.4.0

### Minor Changes

- d0ccccf: The HTML JSX has `<optgroup>`, to group a `<select>`'s options under a label. Its `label` and `disabled` can follow the model.
- d8b0431: Performance metrics work with any renderer. `@mvtjs/utils` has `createPerformanceMeter`, which measures a frame loop, and `createPerformanceHistory`, which holds metrics measured somewhere else, with the `PerformanceMetrics` type both share. `@mvtjs/pixi`'s `createPerformanceMetrics` is built on them, as before, and its GPU timer is `createGpuTimer`. `@mvtjs/html` has `PerfmonView`, a panel that shows the metrics, compact in a small box and larger in a roomy one.

### Patch Changes

- Updated dependencies [d8b0431]
  - @mvtjs/utils@0.4.0

## 0.3.0

### Minor Changes

- d991d62: There is a new `advanceTime(ms, ...items)`, beside the tick API, and the renderer packages re-export it. It advances models and views by `ms` milliseconds, as a game loop does, in steps of 16 ms, for a test or any other run without a loop. An item is a view of an installed renderer, or anything with an `update` method, such as a model. Each step updates every model, then every view, each in the order given, then awaits a microtask, so that a model with an internal `await` moves on. A view is told apart by its renderer, so a view with an `update` method of its own is still updated as a view. It does not refresh, so refresh the views once afterwards. A test can use it to show a view with presentation state, such as a banner counting up, at a known moment: `await advanceTime(300, banner)`.

### Patch Changes

- 9d87b9d: `value` and `valueAsNumber` are now skipped while focused only for text-like fields (text, number, date, `<textarea>`), so a refresh never overwrites what the user is typing. Sliders, colour pickers and `<select>` are now written even while focused, so a change the model makes elsewhere (such as a mute button setting a volume slider to 0) shows at once, not when the field loses focus.
  
  Such fields should report the user's changes through `onInput`. `onChange` fires only when a slider is let go or a colour picker closes, and until then each refresh puts the model's value back.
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
