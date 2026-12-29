import { BATIK, BURNING_SHIP, FERN, JULIA, MANDELBROT, PENDULUMS, PINWHEEL, SNOWFLAKE, TREE } from '../artworks';
import { CHAOS_CORRIDOR_PLAN } from './chaos-corridor-plan';
import { createGalleryRoomPlan, type GalleryRoomPlan } from './gallery-room-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The Chaos gallery: fractals, and swinging things. The long dive hangs straight ahead as the visitor comes in. */
export const CHAOS_GALLERY_PLAN: GalleryRoomPlan = createGalleryRoomPlan({
    id: 'chaos-gallery',
    doorway: CHAOS_CORRIDOR_PLAN.galleryDoorway,
    visibleRooms: ['chaos-gallery', 'chaos-corridor'],
    eastWall: [{ artwork: PENDULUMS, fromLeft: 2.6 }, { artwork: JULIA, fromLeft: 6.5 }, { artwork: PINWHEEL, fromLeft: 10.5 }],
    southWall: [{ artwork: BATIK, fromLeft: 1.9 }, { artwork: MANDELBROT, fromLeft: 5.65 }, { artwork: FERN, fromLeft: 9.4 }],
    westWall: [{ artwork: BURNING_SHIP, fromLeft: 2.6 }, { artwork: SNOWFLAKE, fromLeft: 6.7 }, { artwork: TREE, fromLeft: 10.3 }],
});
