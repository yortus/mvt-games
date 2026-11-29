---
'@mvtjs/three': patch
---

`createPointerPicker` now ends a press when the browser cancels it, as it does when it takes over a touch to scroll. Before, the press stayed down, so the next move counted towards a drag that had ended. A cancelled press doesn't dispatch a `click`. The picker also follows one press at a time, by its pointer's id. A second finger's events are still dispatched, but its press no longer restarts or ends the first one's, and its moves don't count towards the first one's drag. `PointerLike` has a new optional `pointerId`, which DOM pointer events already have.
