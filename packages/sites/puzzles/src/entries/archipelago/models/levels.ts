import type { PuzzleLevel } from '../../../shared';

/** What makes a level of puzzle. Its name, and the levels' order, are the four every puzzle on the site has. */
export interface LevelSettings {
    /** The sea's size, in places across and down. */
    readonly rows: number;
    readonly cols: number;
    /** How many islands the maker aims for, as a share of the places. */
    readonly islandShare: number;
}

/** The levels differ in size alone, so every level takes the same reasoning, and a bigger sea just takes longer. */
export const LEVEL_SETTINGS: Readonly<Record<PuzzleLevel, LevelSettings>> = {
    easy: { rows: 7, cols: 7, islandShare: 0.25 },
    medium: { rows: 10, cols: 10, islandShare: 0.25 },
    hard: { rows: 15, cols: 15, islandShare: 0.25 },
    expert: { rows: 25, cols: 25, islandShare: 0.25 },
};
