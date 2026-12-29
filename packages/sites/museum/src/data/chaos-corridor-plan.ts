import { CHAOS_DOORWAY } from './atrium-plan';
import { WEST } from './constants';
import { type CornerCorridorPlan, createCornerCorridorPlan } from './corner-corridor-plan';
import type { FloorSpot } from './room-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The sculpture on the way, and the one in the corner, where the corridor turns. */
export const SPONGE_SPOT: FloorSpot = { x: -13.6, z: 2.9, floor: 0 };
export const ATTRACTOR_SPOT: FloorSpot = { x: -17.2, z: 1.65, floor: 0 };

/** The corridor to the Chaos gallery, west of the atrium. */
export const CHAOS_CORRIDOR_PLAN: CornerCorridorPlan = createCornerCorridorPlan({
    id: 'chaos-corridor',
    galleryId: 'chaos-gallery',
    gallery: 'Chaos',
    side: WEST,
    atriumDoorway: CHAOS_DOORWAY,
    visibleRooms: ['chaos-corridor', 'chaos-gallery', 'atrium', 'entrance', 'mathematics-corridor', 'painting-corridor', 'film-corridor', 'seeing-corridor'],
    sculptureSpots: [SPONGE_SPOT, ATTRACTOR_SPOT],
    wallText: {
        title: 'Chaos',
        text: 'In everyday speech, chaos means disorder. Mathematicians use the word for systems that follow exact rules and yet cannot be predicted far ahead, because the smallest difference at the start grows until it affects everything. The subject developed quickly in the 1960s and 1970s, once computers could repeat a calculation thousands of times and draw the result. This gallery also includes fractals, shapes that show fresh detail however far they are enlarged.',
    },
});
