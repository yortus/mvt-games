import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { BALL_RADIUS, createFallingBallsModel, type FallingBallsModel } from './falling-balls-model';

describe('the falling balls', () => {
    it('strike most of the bars that they start with, on any ticket', async () => {
        const struck = await Promise.all([1, 2, 3, 4].map(async (seed) => {
            const model = createFallingBallsModel({ random: createRandom({ seed }) });
            const notes = new Set<number>();
            for (let i = 0; i < 80; i++) {
                await advanceTime(100, model);
                if (model.hitCount > 0) notes.add(model.hitAt(model.hitCount).bar.note);
            }
            return notes.size;
        }));
        expect(Math.min(...struck)).toBeGreaterThanOrEqual(3);
    });

    it('bounce off a bar where it was drawn, and a shorter bar sounds higher', async () => {
        const model = createEmptyBoard();
        drawBar(model, 0.2, 0.6, 0.35);
        drawBar(model, 0.8, 0.6, 0.15);
        expect(model.bars[1].note).toBeGreaterThan(model.bars[0].note);
        // A tap drops a ball
        drawBar(model, 0.3, 0.3, 0);
        await advanceTime(1500, model);
        expect(model.hitCount).toBeGreaterThan(0);
        const { bar, x, y } = model.hitAt(1);
        expect(bar).toBe(model.bars[0]);
        expect([x, y]).toEqual([0.3, 0.6]);
        expect(model.balls[0].y).toBeLessThan(0.6);
    });

    it('never pass through a bar, however fast they fall', async () => {
        const model = createEmptyBoard();
        drawBar(model, 0.2, 0.97, 0.4);
        drawBar(model, 0.4, 0.02, 0);
        for (let i = 0; i < 60; i++) {
            await advanceTime(50, model);
            expect(model.balls[0].y).toBeLessThanOrEqual(0.97 - BALL_RADIUS + 1e-6);
        }
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createEmptyBoard(): FallingBallsModel {
    const model = createFallingBallsModel({ random: createRandom({ seed: 1 }) });
    model.clearBars();
    model.ballsPerMinute = 0;
    return model;
}

/** Draws a level bar from a place, to the right. */
function drawBar(model: FallingBallsModel, x: number, y: number, length: number): void {
    model.startBar(x, y);
    model.stretchBar(x + length, y);
    model.finishBar();
}
