import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLoopsModel, type LoopsModel, NOTE_COUNT } from './loops-model';

describe('the two loops', () => {
    it('play the same notes while neither drifts, and part when one does', async () => {
        const model = create();
        model.drift = 0;
        await advanceTime(4000, model);
        expect(model.noteCounts[0]).toBeGreaterThan(NOTE_COUNT);
        expect([model.noteCounts[1], model.lastNotes[1]]).toEqual([model.noteCounts[0], model.lastNotes[0]]);
        model.drift = 1;
        await advanceTime(4000, model);
        expect(measureGap(model)).toBeGreaterThan(1);
    });

    it('sounds each note that a hand turns past the top, either way', () => {
        const model = create();
        model.heldLoop = 1;
        model.turnBy(1);
        expect([model.noteCounts[1], model.lastNotes[1]]).toEqual([1, 0]);
        model.turnBy(1);
        expect([model.noteCounts[1], model.lastNotes[1]]).toEqual([2, 1]);
        // Back past the same note
        model.turnBy(-1);
        expect([model.noteCounts[1], model.lastNotes[1]]).toEqual([3, 1]);
        expect(model.noteCounts[0]).toBe(0);
    });

    it('comes together again when asked, and stays so', async () => {
        const model = create();
        model.drift = 1;
        await advanceTime(6000, model);
        model.drift = 0;
        model.bringTogether();
        await advanceTime(3000, model);
        expect(measureGap(model)).toBeCloseTo(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function create(): LoopsModel {
    return createLoopsModel({ random: createRandom({ seed: 3 }) });
}

function measureGap({ places }: LoopsModel): number {
    const apart = Math.abs(places[0] - places[1]);
    return Math.min(apart, NOTE_COUNT - apart);
}
