import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createWetPaperModel, GRID_COLUMNS, GRID_ROWS, PAPERS, type WetPaperModel } from './wet-paper-model';

const ROW = 8;
const COLUMN = 8;

/** Drops one drop in a corner of a new sheet, far from the flowers, and waits. Returns the row of cells through it. */
function dropInCorner(paperIndex: number, seconds: number): number[] {
    const model: WetPaperModel = createWetPaperModel({ random: createRandom({ seed: 1 }) });
    model.startNew();
    model.paperIndex = paperIndex;
    const run = (length: number): void => {
        for (let ms = 0; ms < length * 1000; ms += 34) model.update(34);
    };
    run(1.5);
    model.addDrop((COLUMN + 0.5) / GRID_COLUMNS, (ROW + 0.5) / GRID_ROWS);
    run(seconds);
    return Array.from({ length: 28 }, (_, i) => model.cells[(ROW * GRID_COLUMNS + i) * 4 + 1]);
}

describe('watercolour', () => {
    it('dries darker at the edge of a patch than in the middle of it', () => {
        const colour = dropInCorner(PAPERS.indexOf('Dry'), 20);
        expect(Math.max(...colour.slice(COLUMN + 3))).toBeGreaterThan(1.2 * colour[COLUMN]);
    });

    it('runs further on wet paper than on dry', () => {
        const measureReach = (paperIndex: number): number => dropInCorner(paperIndex, 4).reduce((reach, colour, i) => (colour > 6 ? i : reach), 0);
        expect(measureReach(PAPERS.indexOf('Soaked'))).toBeGreaterThan(measureReach(PAPERS.indexOf('Dry')) + 2);
    });
});
