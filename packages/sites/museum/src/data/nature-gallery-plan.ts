import { COATS, FLOCK, FROST, JELLYFISH, LEAF, POND, RIVER, SEED_HEAD, SLIME_MOULD } from '../artworks';
import { createGalleryRoomPlan, type GalleryRoomPlan } from './gallery-room-plan';
import { NATURE_CORRIDOR_PLAN } from './nature-corridor-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The Nature gallery. The sky and the water are on the left as the visitor comes in, and what grows is straight ahead and on the right. */
export const NATURE_GALLERY_PLAN: GalleryRoomPlan = createGalleryRoomPlan({
    id: 'nature-gallery',
    doorway: NATURE_CORRIDOR_PLAN.galleryDoorway,
    visibleRooms: ['nature-gallery', 'nature-corridor'],
    eastWall: [{ artwork: FLOCK, fromLeft: 2.6 }, { artwork: POND, fromLeft: 6.5 }, { artwork: RIVER, fromLeft: 10.4 }],
    southWall: [{ artwork: SEED_HEAD, fromLeft: 1.9 }, { artwork: JELLYFISH, fromLeft: 5.65 }, { artwork: LEAF, fromLeft: 9.5 }],
    westWall: [{ artwork: COATS, fromLeft: 2.5 }, { artwork: SLIME_MOULD, fromLeft: 6.5 }, { artwork: FROST, fromLeft: 10.3 }],
});
