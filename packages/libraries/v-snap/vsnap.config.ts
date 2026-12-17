// v-snap's own tests' options for their views. It runs in the test page. The
// preparing and disposing apply only to the views that test them, which are
// named for it, and leave the other views alone.
import { Graphics } from 'pixi.js';
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';
import { threeViews } from 'v-snap/three';

export default defineVsnapConfig({
    views: [
        pixiViews({
            prepare: (view) => {
                if (view.label === 'bar') view.addChild(new Graphics().rect(0, 0, 42, 12).fill(0xffffff));
            },
            // Marks the bar, so that its test can tell this dispose ran.
            dispose: (view) => {
                if (view.label === 'bar') view.label = 'bar, disposed by vsnap.config.ts';
                view.destroy({ children: true });
            },
        }),
        threeViews({
            prepare: (view) => {
                if (view.name === 'turned') view.rotation.y = 0.8;
            },
        }),
    ],
});
