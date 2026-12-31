import type { Frame } from './frame';

// The atrium is a long oval. Its two long sides are straight, and each of its
// ends is half a circle.

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Half its width, which is also how far each end reaches from the middle of its circle. */
export const ATRIUM_RADIUS = 8;
/** Where the straight sides start and end, which is where the middles of the two circles are. */
export const ATRIUM_NORTH_Z = -6;
export const ATRIUM_SOUTH_Z = 2;
/** How far it is along the wall from one end of a half circle to the other. */
export const END_LENGTH = Math.PI * ATRIUM_RADIUS;

/** The south end's wall, from its east side round to its west one, and the north end's, from west to east. The balcony and the stairs follow them. */
export const SOUTH_END: Frame = { x: 0, z: ATRIUM_SOUTH_Z, turn: 0, radius: ATRIUM_RADIUS };
export const NORTH_END: Frame = { x: 0, z: ATRIUM_NORTH_Z, turn: Math.PI, radius: ATRIUM_RADIUS };

/** How wide the balcony is, and the stairs that climb to it. */
export const BALCONY_WIDTH = 3;
