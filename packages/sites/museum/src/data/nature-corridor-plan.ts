import { NATURE_DOORWAY } from './atrium-plan';
import { FIRST_FLOOR, WEST } from './constants';
import { type CornerCorridorPlan, createCornerCorridorPlan } from './corner-corridor-plan';
import type { FloorSpot } from './room-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The sculpture on the way, and the one in the corner, where the corridor turns. */
export const SEED_HEAD_SPOT: FloorSpot = { x: -13.6, z: 2.9, floor: FIRST_FLOOR };
export const SHELL_SPOT: FloorSpot = { x: -17.2, z: 1.65, floor: FIRST_FLOOR };

/** The corridor to the Nature gallery, west of the balcony. */
export const NATURE_CORRIDOR_PLAN: CornerCorridorPlan = createCornerCorridorPlan({
    id: 'nature-corridor',
    galleryId: 'nature-gallery',
    gallery: 'Nature',
    side: WEST,
    atriumDoorway: NATURE_DOORWAY,
    visibleRooms: ['nature-corridor', 'nature-gallery', 'atrium', 'entrance', 'mathematics-corridor', 'logic-corridor', 'painting-corridor', 'film-corridor'],
    sculptureSpots: [SEED_HEAD_SPOT, SHELL_SPOT],
    wallText: {
        title: 'Nature',
        text: 'Flocks, leaves, rivers and animal markings all have recognisable forms, and scientists have long asked how these arise. In many cases a few simple rules, acting only between close neighbours, turn out to be enough. D\'Arcy Thompson made a related argument about growth in 1917, long before computers could be used to test it. The works here are based on research carried out since then.',
    },
});
