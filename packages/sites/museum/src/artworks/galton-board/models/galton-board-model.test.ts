import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { BIN_COUNT, createGaltonBoardModel, type GaltonBoardModel, ROW_CHOICES } from './galton-board-model';

describe('the pin board', () => {
    it.each(ROW_CHOICES)('piles the balls up in a bell curve under $rowCount rows of pins', async ({ rowCount, spread }) => {
        const board = createGaltonBoardModel({ random: createRandom({ seed: 7 }) });
        board.rowCount = rowCount;
        const { middle, deviation } = await measurePile(board, 40_000);
        expect(Math.abs(middle - BIN_COUNT / 2)).toBeLessThan(0.5);
        expect(deviation / spread).toBeGreaterThan(0.8);
        expect(deviation / spread).toBeLessThan(1.2);
    });

    it('moves the pile along with the funnel', async () => {
        const board = createGaltonBoardModel({ random: createRandom({ seed: 7 }) });
        board.moveFunnelTo(0.3);
        await advanceTime(500, board);
        board.empty();
        await advanceTime(1000, board);
        const { middle } = await measurePile(board, 20_000);
        expect(Math.abs(middle - board.funnelX * BIN_COUNT)).toBeLessThan(0.6);
    });

    it('empties its bins once one is full, and starts again', async () => {
        const board = createGaltonBoardModel({ random: createRandom({ seed: 7 }) });
        board.rowCount = ROW_CHOICES[0].rowCount;
        let most = 0;
        let hasEmptied = false;
        for (let i = 0; i < 90 && !hasEmptied; i++) {
            await advanceTime(1000, board);
            const count = board.binCounts.reduce((sum, each) => sum + each, 0);
            hasEmptied = count < most;
            most = Math.max(most, count);
        }
        expect(hasEmptied).toBe(true);
        const { landingCount } = board;
        await advanceTime(5000, board);
        expect(board.landingCount).toBeGreaterThan(landingCount);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Lets balls fall for a while, and returns the middle of the pile, and how widely it's spread, in bins. */
async function measurePile(board: GaltonBoardModel, ms: number): Promise<{ middle: number; deviation: number }> {
    await advanceTime(ms, board);
    const { binCounts } = board;
    const count = binCounts.reduce((sum, each) => sum + each, 0);
    const middle = binCounts.reduce((sum, each, bin) => sum + each * (bin + 0.5), 0) / count;
    return { middle, deviation: Math.sqrt(binCounts.reduce((sum, each, bin) => sum + each * (bin + 0.5 - middle) ** 2, 0) / count) };
}
