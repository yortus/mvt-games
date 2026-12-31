import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createLeg, findJoint, poseLeg, UPPER_ROD_LENGTH } from './leg';
import { createWalkerModel, type WalkerModel } from './walker-model';

const FOOT = findJoint('foot');

describe('a leg', () => {
    it('carries its foot along nearly level, and then lifts it over', () => {
        const heights = Array.from({ length: 120 }, (_, i) => {
            const leg = createLeg();
            poseLeg(leg, (i / 120) * 2 * Math.PI, false, UPPER_ROD_LENGTH);
            return leg.joints[FOOT + 1];
        });
        const ground = Math.min(...heights);
        const down = heights.filter((height) => height < ground + 3).length;
        // On the ground for a good part of each turn, and lifted well clear of it for the rest
        expect(down / heights.length).toBeGreaterThan(0.4);
        expect(Math.max(...heights) - ground).toBeGreaterThan(15);
    });
});

describe('the walking machine', () => {
    it('walks along with its axle nearly level', async () => {
        const walker = createWalkerModel();
        const heights: number[] = [];
        for (let i = 0; i < 100; i++) {
            await advanceTime(100, walker);
            heights.push(walker.height);
        }
        expect(Math.abs(walker.x)).toBeGreaterThan(80);
        expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(4);
    });

    it('limps when a rod is the wrong length', async () => {
        const walker = createWalkerModel();
        walker.upperRodLength = UPPER_ROD_LENGTH * 1.08;
        const usual = await measureBobbing(createWalkerModel());
        expect(await measureBobbing(walker)).toBeGreaterThan(1.5 * usual);
    });

    it('goes back over its own ground when the crank is turned back by hand', () => {
        const walker = createWalkerModel();
        walker.isHeld = true;
        const { x } = walker;
        walker.turnBy(5);
        expect(Math.abs(walker.x - x)).toBeGreaterThan(20);
        walker.turnBy(-5);
        expect(walker.x).toBeCloseTo(x, 0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

async function measureBobbing(walker: WalkerModel): Promise<number> {
    const heights: number[] = [];
    for (let i = 0; i < 60; i++) {
        await advanceTime(100, walker);
        heights.push(walker.height);
    }
    return Math.max(...heights) - Math.min(...heights);
}
