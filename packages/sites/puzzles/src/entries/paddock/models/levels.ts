import type { PuzzleLevel } from '../../../shared';

/** What makes a level of puzzle. Its name, and the levels' order, are the four every puzzle on the site has. */
export interface LevelSettings {
    /** The grid's size, in squares. */
    readonly rows: number;
    readonly cols: number;
    /** How much of the grid the paddock covers, as a share of its squares. */
    readonly cover: number;
}

/** The levels differ in size alone, so every level takes the same reasoning, and a bigger paddock just takes longer. */
export const LEVEL_SETTINGS: Readonly<Record<PuzzleLevel, LevelSettings>> = {
    easy: { rows: 7, cols: 7, cover: 0.6 },
    medium: { rows: 10, cols: 10, cover: 0.6 },
    hard: { rows: 15, cols: 15, cover: 0.6 },
    expert: { rows: 25, cols: 25, cover: 0.6 },
};
