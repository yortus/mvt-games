// The fixture's options for its views, which are pixel art. It runs in the
// test page.
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({ views: [pixiViews({ pixelArt: true })] });
