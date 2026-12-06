// The kinds of view that the kit's visual tests pose: Pixi views, such as
// the overlay, pixel text and the touch controls, and HTML views, such as
// the game page's. It's also the preset for a standalone game's visual
// tests. A game's vsnap.config.ts imports it, as `config`, from
// `@mvtjs/game-kit/vsnap`, and has `export default config`, which v-snap
// looks for in the file. A game that draws in 3D imports `@mvtjs/pixi-3d`
// first, since PixiJS 3D adds itself to a Pixi renderer only as the renderer
// starts.
//
// It runs in the test page, before the tests. An MVT view writes its state
// to its display objects in its refresh step, so each view is refreshed once
// before its image is taken, as the game loop refreshes once a frame.
// Afterwards it is destroyed the MVT way, which runs the cleanup that its
// views registered. A Pixi container's own destroy does that, so Pixi keeps
// v-snap's disposal.
import { destroyElement } from '@mvtjs/html';
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig, htmlViews } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

const config = defineVsnapConfig({
    views: [
        // Most games are pixel art
        pixiViews({ pixelArt: true, prepare: refreshView }),
        htmlViews({ prepare: refreshView, dispose: destroyElement }),
    ],
    // Most views here are Pixi views, so their tests give no kind.
    defaultKind: 'pixi',
});

// Tells TypeScript about the kinds of view above, so that canvasTest
// accepts tests of those kinds and checks their options. It also lets a
// test leave out its kind, to use the default kind.
declare module 'v-snap' {
    interface Register {
        config: typeof config;
    }
}

export default config;
