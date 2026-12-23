import type { GameModel } from './game-model';
import { MAKING_DELAY_MS } from './model-constants';
import { CROSS, HEDGE } from './side-states';

/**
 * Plays some of today's medium puzzle, as a player might: it opens it,
 * builds the hedge most of the way round, and crosses out the open sides
 * round the clues near the top. For the thumbnail, and the visual tests,
 * which show the game in play.
 */
export function playShowcase(model: GameModel): void {
    model.calendar.chooseLevel('medium');
    model.openPuzzle(model.calendar.today);
    model.update(MAKING_DELAY_MS);
    const puzzle = model.puzzle;
    if (puzzle === undefined) return;
    const { grid, clues, solution } = puzzle.puzzle;

    // Follow the hedge round from its first side, a side at a time
    let start = 0;
    while (solution[start] !== HEDGE) start++;
    puzzle.startStroke();
    let previous = grid.sidePostA[start];
    let post = grid.sidePostB[start];
    puzzle.mark(start, 'hedge');
    let hedgeCount = 0;
    for (let side = 0; side < grid.sideCount; side++) if (solution[side] === HEDGE) hedgeCount++;
    for (let step = 1; step < Math.floor(hedgeCount * HEDGE_SHARE); step++) {
        for (let i = 0; i < 4; i++) {
            const side = grid.postSides[post * 4 + i];
            if (side < 0 || solution[side] !== HEDGE) continue;
            const other = grid.sidePostA[side] === post ? grid.sidePostB[side] : grid.sidePostA[side];
            if (other === previous) continue;
            puzzle.mark(side, 'hedge');
            previous = post;
            post = other;
            break;
        }
    }
    puzzle.finishStroke();

    // The open sides round the clues in the top rows
    puzzle.startStroke();
    for (let cell = 0; cell < grid.cols * CROSSED_ROWS; cell++) {
        if (clues[cell] < 0) continue;
        for (let i = 0; i < 4; i++) {
            const side = grid.cellSides[cell * 4 + i];
            if (solution[side] === CROSS) puzzle.mark(side, 'cross');
        }
    }
    puzzle.finishStroke();
}

/** How much of the hedge the showcase builds, and how many rows from the top it crosses sides out in. */
const HEDGE_SHARE = 0.6;
const CROSSED_ROWS = 3;
