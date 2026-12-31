import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createWaveMachineModel, ROD_COUNT, type WaveMachineModel } from './wave-machine-model';

describe('the wave machine', () => {
    it('turns a wave upside down at the clamped end, and not at the free one', async () => {
        const row = createWaveMachineModel();
        const middle = Math.floor(ROD_COUNT / 2);
        // The push at the free end sends one wave along, and it passes the middle again on its way back, and again
        const passes = await listPasses(row, middle, 9900);
        expect(passes.slice(0, 4)).toEqual([1, -1, -1, 1]);
    });

    it('sends a wave both ways from a rod that the visitor tips', async () => {
        const row = createWaveMachineModel();
        const rod = 30;
        row.hold(rod);
        row.tipBy(0.5);
        await advanceTime(400, row);
        expect(row.angles[rod]).toBeCloseTo(0.5, 5);
        expect(row.angles[rod - 5]).toBeGreaterThan(0.1);
        expect(row.angles[rod + 5]).toBeGreaterThan(0.1);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Watches a rod, and returns which way each wave that passed had tipped it: 1 for up, and -1 for down. */
async function listPasses(row: WaveMachineModel, rod: number, ms: number): Promise<number[]> {
    const passes: number[] = [];
    let isTipped = false;
    for (let at = 0; at < ms; at += 20) {
        await advanceTime(20, row);
        const angle = row.angles[rod];
        if (Math.abs(angle) > 0.08 && !isTipped) passes.push(Math.sign(angle));
        isTipped = Math.abs(angle) > (isTipped ? 0.03 : 0.08);
    }
    return passes;
}
