import { describe, expect, it } from 'vitest';
import { createChangeLog } from './change-log';

const WIDTH = 5;
const HEIGHT = 4;

/** Returns a black image, with some of its pixels white, by their positions. */
function light(...pixels: readonly number[]): Uint8Array {
    const image = new Uint8Array(WIDTH * HEIGHT * 4);
    for (let i = 0; i < WIDTH * HEIGHT; i++) image.set(pixels.includes(i) ? [255, 255, 255, 255] : [0, 0, 0, 255], i * 4);
    return image;
}

describe('createChangeLog', () => {
    it('counts what changed on each tick, and what changed back on the next', () => {
        const log = createChangeLog(WIDTH);
        // Pixels 6 and 13 light up for one tick, and pixel 0 stays lit.
        [light(), light(0, 6, 13), light(0), light(0)].forEach((image, tick) => log.add(tick * 16, image));
        const share = (count: number): number => count / (WIDTH * HEIGHT);
        expect(log.list()).toEqual([
            { ms: 16, share: share(3), amount: 3, changedBack: { count: 2, rect: { x: 1, y: 1, width: 3, height: 2 } } },
            { ms: 32, share: share(2), amount: 2, changedBack: { count: 0 } },
            { ms: 48, share: 0, amount: 0 },
        ]);
    });

    it('weighs a pixel by the channel that changed the most', () => {
        const log = createChangeLog(1);
        log.add(0, Uint8Array.of(0, 0, 0, 255));
        log.add(16, Uint8Array.of(51, 0, 102, 255));
        expect(log.list()[0].amount).toBeCloseTo(102 / 255);
    });
});
