---
'v-snap': patch
---

HTML images of a `<select>` or a `<textarea>` no longer depend on a Mac's scroll bar setting. macOS has two scroll bar styles, and by default it switches between them when you connect or disconnect a mouse. Chromium sizes those two controls by the style, so the same Mac could pass the calibration check with a mouse and fail it without one, on the `controls` and `controls-dark` images. On macOS, v-snap now starts the browser with classic scroll bars, which draw the controls as Windows and Linux do. That applies to v-snap's browser alone, and your Mac's settings stay as they are. Your reference images stay as they are too. If the form controls' calibration images are ever the only ones that differ on a Mac, the error now names the scroll bar setting, not Playwright's version.
