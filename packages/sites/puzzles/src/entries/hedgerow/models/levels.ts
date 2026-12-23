import type { PuzzleLevel } from '../../../shared';
import type { Reasoning } from './hedge-solver';

/** What makes a level of puzzle. Its name, and the levels' order, are the four every puzzle on the site has. */
export interface LevelSettings {
    /** The grid's size, in squares. */
    readonly rows: number;
    readonly cols: number;
    /** How much of the grid the field covers, as a share of its squares. */
    readonly cover: number;
    /** How far the reasoning goes that the puzzle needs. The maker takes a clue away only if the solver, reasoning this far, still finishes. */
    readonly reasoning: Reasoning;
}

/**
 * The levels differ in size, and in how far the reasoning goes. On Easy and
 * Medium, there is always a next move you can see by looking at one square
 * or one post. Hard needs what a square or post shows of its corners too.
 * Expert needs that passed on from square to post to square. Each field
 * fits the window, so there is nothing to zoom: Expert is taller than it is
 * wide, as the window is.
 */
export const LEVEL_SETTINGS: Readonly<Record<PuzzleLevel, LevelSettings>> = {
    easy: { rows: 7, cols: 7, cover: 0.6, reasoning: 'counting' },
    medium: { rows: 8, cols: 8, cover: 0.6, reasoning: 'counting' },
    hard: { rows: 10, cols: 10, cover: 0.6, reasoning: 'corners' },
    expert: { rows: 12, cols: 10, cover: 0.6, reasoning: 'chains' },
};
