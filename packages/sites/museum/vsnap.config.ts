// The museum's options for the Pixi views that its visual tests pose. It runs
// in the test page, before the tests. An MVT view writes its state to its
// display objects in its refresh step, so each view is refreshed once before
// its image is taken, as the game loop refreshes once a frame.
//
// PixiJS 3D adds itself to a Pixi renderer only as the renderer starts, and
// v-snap starts one renderer for every test file. So @mvtjs/pixi-3d, which
// imports PixiJS 3D, is imported here, before any test can start it.
import '@mvtjs/pixi-3d';
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({
    views: [pixiViews({ prepare: refreshView })],
});
