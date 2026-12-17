import { Graphics } from 'pixi.js';
import { Group, PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import type { pixiTest } from '../pixi';
import type { threeTest } from '../three';
import type { canvasTest } from './canvas-test';

type Functions = { readonly canvasTest: typeof canvasTest; readonly pixiTest: typeof pixiTest; readonly threeTest: typeof threeTest };

// Declarations for the type checker only: the functions in here are never called.
describe('the test functions\' types', () => {
    it("check each test's view and options by its test function", () => {
        const declareTests = ({ canvasTest, pixiTest, threeTest }: Functions): void => {
            const camera = (): PerspectiveCamera => new PerspectiveCamera();
            pixiTest('no options', () => new Graphics());
            pixiTest('its own options, v-snap\'s and Vitest\'s', { width: 80, pixelArt: true, canBeBlank: true, timeout: 500 }, () => new Graphics());
            threeTest('a size and a camera', { width: 80, height: 60, camera }, () => new Group());
            canvasTest('a canvas', async () => new OffscreenCanvas(8, 8));
            // @ts-expect-error: a three.js view isn't a Pixi view.
            pixiTest('a three.js view', () => new Group());
            // @ts-expect-error: three.js views need a size and a camera, so the options can't be left out.
            threeTest('no options', () => new Group());
            // @ts-expect-error: the camera is missing.
            threeTest('no camera', { width: 80, height: 60 }, () => new Group());
            // @ts-expect-error: a canvas is drawn at its own size.
            canvasTest('a size', { width: 80 }, () => new OffscreenCanvas(8, 8));
            // @ts-expect-error: a Pixi view isn't a canvas.
            canvasTest('a Pixi view', () => new Graphics());
        };
        expect(declareTests).toBeTypeOf('function');
    });

    it('chain each and for after skip, only, skipIf and runIf, as Vitest does', () => {
        const declareTests = ({ pixiTest }: Functions): void => {
            pixiTest.skip.each([1, 2])('skipped case %s', (n) => new Graphics().rect(0, 0, n, n));
            pixiTest.only.for([{ n: 1 }])('only case $n', ({ n }) => new Graphics().rect(0, 0, n, n));
            pixiTest.skipIf(true).each([[1, 'a']])('case %s', (n, s) => new Graphics().rect(0, 0, n, s.length));
            pixiTest.runIf(false).for([1])('case %s', { width: 8 }, (n) => new Graphics().rect(0, 0, n, n));
            // @ts-expect-error: the case is a number, so the pose can't take a string.
            pixiTest.skip.each([1])('wrong case %s', (s: string) => new Graphics().rect(0, 0, s.length, 1));
        };
        expect(declareTests).toBeTypeOf('function');
    });
});
