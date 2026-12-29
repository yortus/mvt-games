import { BALANCE, BRUSHWORK, DOTS, DRIPS, INK_WASH, LANDSCAPE, MARBLING, WET_PAPER } from '../artworks';
import { createGalleryRoomPlan, type GalleryRoomPlan } from './gallery-room-plan';
import { PAINTING_CORRIDOR_PLAN } from './painting-corridor-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The Painting gallery. It has green walls and gilt frames, as a gallery of paintings often does. The two largest hang straight ahead. */
export const PAINTING_GALLERY_PLAN: GalleryRoomPlan = createGalleryRoomPlan({
    id: 'painting-gallery',
    doorway: PAINTING_CORRIDOR_PLAN.galleryDoorway,
    visibleRooms: ['painting-gallery', 'painting-corridor'],
    wallLook: 'green',
    hasGiltFrames: true,
    eastWall: [{ artwork: BRUSHWORK, fromLeft: 2.5 }, { artwork: MARBLING, fromLeft: 6.5 }, { artwork: DOTS, fromLeft: 10.4 }],
    southWall: [{ artwork: LANDSCAPE, fromLeft: 2.8, pictureHeight: 1.9 }, { artwork: INK_WASH, fromLeft: 8.3, pictureHeight: 1.35 }],
    westWall: [{ artwork: WET_PAPER, fromLeft: 2.5 }, { artwork: DRIPS, fromLeft: 6.6 }, { artwork: BALANCE, fromLeft: 10.7 }],
});
