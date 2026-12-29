import { PAINTING_DOORWAY } from './atrium-plan';
import { EAST, FIRST_FLOOR } from './constants';
import { type CornerCorridorPlan, createCornerCorridorPlan } from './corner-corridor-plan';
import type { FloorSpot } from './room-plan';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The sculpture on the way, and the one in the corner, where the corridor turns. */
export const PAINTED_KNOT_SPOT: FloorSpot = { x: 13.6, z: 2.9, floor: FIRST_FLOOR };
export const BRUSH_STROKE_SPOT: FloorSpot = { x: 17.2, z: 1.65, floor: FIRST_FLOOR };

/** The corridor to the Painting gallery, east of the balcony. */
export const PAINTING_CORRIDOR_PLAN: CornerCorridorPlan = createCornerCorridorPlan({
    id: 'painting-corridor',
    galleryId: 'painting-gallery',
    gallery: 'Painting',
    side: EAST,
    atriumDoorway: PAINTING_DOORWAY,
    visibleRooms: ['painting-corridor', 'painting-gallery', 'atrium', 'entrance', 'chaos-corridor', 'nature-corridor', 'logic-corridor'],
    sculptureSpots: [PAINTED_KNOT_SPOT, BRUSH_STROKE_SPOT],
    wallText: {
        title: 'Painting',
        text: 'We usually see a painting long after it was finished, when the order of the work is difficult to make out. The pictures in this gallery are painted as you watch, in methods ranging from oils and watercolour to marbling and poured enamel. Each is left on view for a short time once it is complete, and then a new one is begun. No two are identical.',
    },
});
