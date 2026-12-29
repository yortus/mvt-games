import { CIRCLES, ENDLESS_FLOOR, ONE_LINE, PENROSE, PRIMES, SOAP_FILM, STARS, TIMES_TABLES, TWO_PENS } from '../artworks';
import { createGalleryRoomPlan, type GalleryRoomPlan } from './gallery-room-plan';
import { MATHEMATICS_CORRIDOR_PLAN } from './mathematics-corridor-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The Mathematics gallery. Its three tiled floors hang straight ahead as the visitor comes in, with lines on the left and numbers on the right. */
export const MATHEMATICS_GALLERY_PLAN: GalleryRoomPlan = createGalleryRoomPlan({
    id: 'mathematics-gallery',
    doorway: MATHEMATICS_CORRIDOR_PLAN.galleryDoorway,
    visibleRooms: ['mathematics-gallery', 'mathematics-corridor'],
    eastWall: [{ artwork: ONE_LINE, fromLeft: 2.6 }, { artwork: TWO_PENS, fromLeft: 6.5 }, { artwork: CIRCLES, fromLeft: 10.4 }],
    southWall: [{ artwork: STARS, fromLeft: 1.9 }, { artwork: PENROSE, fromLeft: 5.65 }, { artwork: ENDLESS_FLOOR, fromLeft: 9.5 }],
    westWall: [{ artwork: SOAP_FILM, fromLeft: 2.5 }, { artwork: TIMES_TABLES, fromLeft: 6.5 }, { artwork: PRIMES, fromLeft: 10.3 }],
});
