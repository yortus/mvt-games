// The kinds of view that the kit's visual tests pose: the Pixi views that
// games share, such as the overlay, pixel text and the touch controls. It
// runs in the test page, before the tests. An MVT view writes its state to
// its display objects in its refresh step, so each view is refreshed once
// before its image is taken, as the game loop refreshes once a frame.
// Afterwards it is destroyed the MVT way, which runs the cleanup that its
// views registered. A Pixi container's own destroy does that, so Pixi keeps
// v-snap's disposal.
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

const config = defineVsnapConfig({
    views: [pixiViews({ pixelArt: true, prepare: refreshView })],
    // Every view here is a Pixi view, so the tests give no kind.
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
