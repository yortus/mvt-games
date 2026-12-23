import type { PuzzleLevel } from '../../../shared';
import type { Reasoning } from './bridge-solver';

/** What makes a level of puzzle. Its name, and the levels' order, are the four every puzzle on the site has. */
export interface LevelSettings {
    /** The sea's size, in places across and down. */
    readonly rows: number;
    readonly cols: number;
    /** How many islands the maker aims for, as a share of the places. */
    readonly islandShare: number;
    /** How likely a bridge is to be double. Fewer doubles make more small numbers, which could go more ways. */
    readonly doubleChance: number;
    /** How likely two islands that see each other are to get a bridge that makes a loop. Loops ask more of you to keep everything joined. */
    readonly loopChance: number;
    /** How far the reasoning goes that the puzzle needs: no less, and no further. */
    readonly reasoning: Reasoning;
    /** The most of the islands that may be free starts, whose numbers fill every link they have, which are the plainest moves. */
    readonly freeStartShare: number;
}

/**
 * The levels differ in size, and in the reasoning they need. Easy needs only
 * counting, at one island at a time. Medium needs you to keep every island
 * joined: two 1s can't join each other, say. Hard and Expert need a step of
 * trying: what if this link had two bridges? Expert has more loops, and no
 * island whose number fills every link it has. Each sea fits the window, so
 * there is nothing to zoom.
 */
export const LEVEL_SETTINGS: Readonly<Record<PuzzleLevel, LevelSettings>> = {
    easy: { rows: 7, cols: 7, islandShare: 0.25, doubleChance: 0.4, loopChance: 0.15, reasoning: 'counting', freeStartShare: 1 },
    medium: { rows: 9, cols: 9, islandShare: 0.25, doubleChance: 0.3, loopChance: 0.15, reasoning: 'joined', freeStartShare: 0.08 },
    hard: { rows: 11, cols: 10, islandShare: 0.25, doubleChance: 0.25, loopChance: 0.2, reasoning: 'what-if', freeStartShare: 0.04 },
    expert: { rows: 13, cols: 11, islandShare: 0.25, doubleChance: 0.25, loopChance: 0.3, reasoning: 'what-if', freeStartShare: 0 },
};
