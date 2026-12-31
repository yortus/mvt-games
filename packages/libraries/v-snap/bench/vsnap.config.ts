// The benchmark's options for its Pixi views, which are the defaults. It runs
// in the test page.
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({ views: [pixiViews()] });
