// The kit's options for the Pixi views that its visual tests pose, such as the
// overlay, pixel text and the touch controls. It's also the preset for a
// standalone game's visual tests. A game's own vsnap.config.ts exports it, with
// `export { default } from '@mvtjs/game-kit/vsnap'`. A game that draws in 3D
// imports `@mvtjs/pixi-3d` first, since PixiJS 3D adds itself to a Pixi
// renderer only as the renderer starts.
//
// It runs in the test page, before the tests. An MVT view writes its state to
// its display objects in its refresh step, so each view is refreshed once
// before its image is taken, as the game loop refreshes once a frame.
// Afterwards it is destroyed the MVT way, which runs the cleanup that its
// views registered. A Pixi container's own destroy does that, so Pixi views
// keep v-snap's default.
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({
    views: [
        // Most games are pixel art
        pixiViews({ pixelArt: true, prepare: refreshView }),
    ],
});
