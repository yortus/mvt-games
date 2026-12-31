// The playground's options for the Pixi views that its visual tests pose,
// which are its examples'. It runs in the test page, before the tests. An MVT
// view writes its state to its display objects in its refresh step, so each
// view is refreshed once before its image is taken, as the game loop refreshes
// once a frame. Afterwards it is destroyed the MVT way, which runs the cleanup
// that its views registered. A Pixi container's own destroy does that, so Pixi
// views keep v-snap's default.
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({
    views: [
        // The examples draw smooth shapes, not pixel art
        pixiViews({ pixelArt: false, prepare: refreshView }),
    ],
});
