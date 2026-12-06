// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * The longest step a page's loop takes, in milliseconds: a site's page, or a
 * standalone game's. A longer gap between frames, such as while the tab was
 * hidden, is clamped to it rather than simulated, so the game doesn't jump
 * ahead.
 */
export const MAX_STEP_MS = 50;
