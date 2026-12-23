import type { GameModel } from './game-model';
import { MAKING_DELAY_MS } from './model-constants';

/**
 * Plays some of today's medium puzzle, as a player might: it opens it, and
 * builds the solution's bridges out from the first island, island by
 * island, over most of the sea. For the thumbnail, and the visual tests,
 * which show the game in play.
 */
export function playShowcase(model: GameModel): void {
    model.calendar.chooseLevel('medium');
    model.openPuzzle(model.calendar.today);
    model.update(MAKING_DELAY_MS);
    const puzzle = model.puzzle;
    if (puzzle === undefined) return;
    const { chart, solution } = puzzle.puzzle;

    // Out from the first island, over the solution's bridges, nearest first
    const reached = new Uint8Array(chart.islandCount);
    const queue = [0];
    reached[0] = 1;
    const most = Math.floor(chart.islandCount * BUILT_SHARE);
    puzzle.startStroke();
    for (let i = 0; i < queue.length && queue.length < most; i++) {
        for (let d = 0; d < 4; d++) {
            const link = chart.islandLinks[queue[i] * 4 + d];
            if (link < 0 || solution[link] === 0) continue;
            const other = chart.linkIslandA[link] === queue[i] ? chart.linkIslandB[link] : chart.linkIslandA[link];
            if (reached[other] === 1) continue;
            reached[other] = 1;
            queue.push(other);
            puzzle.setBridges(link, solution[link]);
        }
    }
    puzzle.finishStroke();
}

/** How much of the sea the showcase joins up, as a share of its islands. */
const BUILT_SHARE = 0.6;
