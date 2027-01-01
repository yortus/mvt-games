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
/** Quick for a walk, since it's a long way round. */
export const WALK_SPEED = 3.6;
/** For visitors who try Shift. The help and the menu leave it out, because the walk is quick enough without it. */
export const SPRINT_SPEED = 2 * WALK_SPEED;
/** The furthest that the visitor moves before the walls are checked. It's less than their radius, so they can't jump past a thin balustrade. */
export const LONGEST_MOVE = 0.25;
/** How far the visitor walks, or sprints, from one footstep to the next. A walk comes to nearly three footsteps a second, and a sprint to three and a half. */
export const WALKING_STRIDE = 1.3;
export const SPRINTING_STRIDE = 2.1;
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
/** How hard the artworks can work a device. */
export interface ArtworkPace {
    /** How much of the CPU's time they can take each frame between them, by each artwork's own `costMs`, in milliseconds. */
    readonly budgetMs: number;
    /**
     * The shortest time between one picture of an artwork and the next, by
     * how far away it is, nearest first. One that's nearer than them all is
     * drawn every frame.
     */
    readonly farFrames: readonly { readonly from: number; readonly minFrameMs: number }[];
}

/** A far picture is small, and hardly shows that it's drawn 30 times a second, or 20. */
export const ARTWORK_PACE: ArtworkPace = { budgetMs: 6, farFrames: [{ from: 5, minFrameMs: 33 }, { from: 10, minFrameMs: 50 }] };
/** A phone has far less power, and gets hot if it uses all of it. Only what's close enough to touch is drawn every frame. */
export const HANDHELD_ARTWORK_PACE: ArtworkPace = { budgetMs: 2, farFrames: [{ from: REACH + 0.4, minFrameMs: 33 }, { from: 6, minFrameMs: 50 }] };
