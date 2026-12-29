// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

// Every length is in metres, every angle in radians, and every heading is
// measured from +x (east) toward +z (south), as seen from above. Heights are
// measured up from the ground floor.

export const EAST = 0;
export const SOUTH = Math.PI / 2;
export const WEST = Math.PI;
export const NORTH = -Math.PI / 2;

/** The visitor, as a circle on the floor, and how high their eyes are above it. */
export const VISITOR_RADIUS = 0.3;
export const EYE_HEIGHT = 1.62;
export const WALK_SPEED = 2.2;
/** The page's longest step is 50 ms, so this moves the visitor less than their radius, and they can't jump past a thin balustrade. */
export const SPRINT_SPEED = 5;
/** How far the visitor walks, or sprints, from one footstep to the next. A walk comes to about two footsteps a second, and a sprint to three. */
export const WALKING_STRIDE = 1.05;
export const SPRINTING_STRIDE = 1.6;
/** A block lower than this is stepped over, and one higher than the visitor's head is walked under. */
export const STEP_OVER_HEIGHT = 0.3;
export const HEAD_HEIGHT = 1.75;

/** The camera's field of view, top to bottom, in degrees. */
export const FIELD_OF_VIEW = 60;

/** How high the first floor is above the ground floor, and the lower floor, which is under the ground. */
export const FIRST_FLOOR = 5;
export const LOWER_FLOOR = -5;
export const WALL_THICKNESS = 0.3;

/** The most lights that PixiJS 3D shades in one view. It ignores the rest. */
export const MAX_LIGHTS = 32;

/** The highest number on a ticket. They start from 1. */
export const LAST_TICKET = 9999;

/** How far away the visitor can step up to an artwork from, measured to where they look at it. */
export const REACH = 2.6;
/** How long the visitor takes to step up to an artwork, or back from it. */
export const STEP_MS = 600;
/** How much of the CPU's time the artworks can take each frame between them, by each artwork's own `costMs`. */
export const ARTWORK_BUDGET_MS = 6;
