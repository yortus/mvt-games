import { MATHEMATICS_DOORWAY } from './atrium-plan';
import { EAST } from './constants';
import { type CornerCorridorPlan, createCornerCorridorPlan } from './corner-corridor-plan';
import type { FloorSpot } from './room-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The sculpture on the way, and the one in the corner, where the corridor turns. */
export const STRAIGHT_RODS_SPOT: FloorSpot = { x: 13.6, z: 2.9, floor: 0 };
export const MOBIUS_BAND_SPOT: FloorSpot = { x: 17.2, z: 1.65, floor: 0 };

/** The corridor to the Mathematics gallery, east of the atrium. */
export const MATHEMATICS_CORRIDOR_PLAN: CornerCorridorPlan = createCornerCorridorPlan({
    id: 'mathematics-corridor',
    galleryId: 'mathematics-gallery',
    gallery: 'Mathematics',
    side: EAST,
    atriumDoorway: MATHEMATICS_DOORWAY,
    visibleRooms: ['mathematics-corridor', 'mathematics-gallery', 'atrium', 'entrance', 'chaos-corridor', 'nature-corridor'],
    sculptureSpots: [STRAIGHT_RODS_SPOT, MOBIUS_BAND_SPOT],
    wallText: {
        title: 'Mathematics',
        text: 'Many of the curves and patterns in this gallery were first described on paper, often by people who had to imagine what a finished drawing would look like. Some of the ideas are very old. Star patterns were being laid out with compass and ruler a thousand years ago, and the prime numbers were studied in ancient Greece. Others, including the Penrose tiling, date from the last hundred years.',
    },
});
