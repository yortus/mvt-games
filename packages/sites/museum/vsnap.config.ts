// The kinds of view that the museum's visual tests pose. It runs in the test
// page, before the tests. An MVT view writes its state to its display objects
// in its refresh step, so each view is refreshed once before its image is
// taken, as the game loop refreshes once a frame.
//
// PixiJS 3D adds itself to a Pixi renderer only as the renderer starts, and
// v-snap starts one renderer for every test file. So @mvtjs/pixi-3d, which
// imports PixiJS 3D, is imported here, before any test can start it.
import '@mvtjs/pixi-3d';
import { destroyElement } from '@mvtjs/html';
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig, htmlViews } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

const config = defineVsnapConfig({
    views: [
        pixiViews({ prepare: refreshView }),
        htmlViews({ prepare: refreshView, dispose: destroyElement }),
    ],
    // The museum itself is a Pixi view, so its tests give no kind
    defaultKind: 'pixi',
});

// Tells TypeScript about the kinds of view above, so that canvasTest accepts
// tests of those kinds and checks their options
declare module 'v-snap' {
    interface Register {
        config: typeof config;
    }
}

export default config;
