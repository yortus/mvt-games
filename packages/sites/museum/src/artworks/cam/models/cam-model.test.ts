import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { CAM_SHAPES, type CamModel, createCamModel, EDGE_POINTS, ROLLER_RADIUS, STEP } from './cam-model';

describe('the cam', () => {
    it('never lets the roller into its edge, in any shape', async () => {
        const cam = createCamModel();
        const depths: number[] = [];
        for (let i = 0; i < CAM_SHAPES.length; i++) {
            cam.chooseShape(i);
            for (let j = 0; j < 40; j++) {
                await advanceTime(107, cam);
                depths.push(ROLLER_RADIUS - measureGap(cam));
            }
        }
        // It touches, and goes no further in
        expect(Math.max(...depths)).toBeLessThan(0.001);
        expect(Math.min(...depths)).toBeGreaterThan(-0.001);
    });

    it('brings its edge to the finger, wherever it has turned to', async () => {
        const cam = createCamModel();
        await advanceTime(1234, cam);
        cam.isHeld = true;
        const { turn } = cam;
        cam.pullEdgeTo(0, 0.62);
        await advanceTime(500, cam);
        expect(cam.turn).toBe(turn);
        expect(cam.rodHeight).toBeCloseTo(0.62 + ROLLER_RADIUS, 2);
    });

    it('keeps the heights that the rod was at, by how far it has turned', async () => {
        const cam = createCamModel();
        const height = cam.rodHeight;
        // One whole turn
        await advanceTime(60_000 / cam.turnsPerMinute, cam);
        expect(cam.rodHeightBefore(Math.round((2 * Math.PI) / STEP))).toBeCloseTo(height, 2);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns how far the nearest part of the edge is from the middle of the roller. */
function measureGap({ edge, turn, rodHeight }: CamModel): number {
    return Math.min(...Array.from(edge, (out, i) => {
        const angle = turn + (i / EDGE_POINTS) * 2 * Math.PI;
        return Math.hypot(out * Math.cos(angle), out * Math.sin(angle) - rodHeight);
    }));
}
