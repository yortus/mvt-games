import { type PuzzleLevel, toDayNumber } from '../../../shared';
import type { LevelSettings } from './levels';

// ---------------------------------------------------------------------------
// The calendar
// ---------------------------------------------------------------------------

/** The first day with puzzles. The calendar goes back no further. */
export const FIRST_DAY = toDayNumber({ year: 2026, month: 1, day: 1 });

/** The level a new player starts on. After that, the level they last chose. */
export const STARTING_LEVEL: PuzzleLevel = 'easy';

// ---------------------------------------------------------------------------
// Playing
// ---------------------------------------------------------------------------

/** How many strokes undo can take back, at most. */
export const MOST_UNDOS = 500;

/**
 * How long the game waits, in game time, before it makes a puzzle it has to
 * make from its seed. A big one takes a moment to make, and the wait lets
 * the screen say so first.
 */
export const MAKING_DELAY_MS = 40;

/** The small puzzle the card that says how to play shows, solved: the seed it is made from, and its size. Any seed would do; this one has a hedge that is easy to follow. */
export const EXAMPLE_SEED = 3;
export const EXAMPLE_SETTINGS: LevelSettings = { rows: 4, cols: 4, cover: 0.6, reasoning: 'counting' };

/** The walkthrough's practice puzzle: the seed it is made from, and its size. Any seed would do, other than the example's. */
export const PRACTICE_SEED = 7;
export const PRACTICE_SETTINGS: LevelSettings = { rows: 5, cols: 5, cover: 0.6, reasoning: 'counting' };
