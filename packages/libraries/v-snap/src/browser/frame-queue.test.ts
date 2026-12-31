import { describe, expect, it } from 'vitest';
import { createFrameQueue, type FrameQueue, type FrameQueueOptions } from './frame-queue';

const TICK_MS = 16;
const OPTIONS: FrameQueueOptions = { frames: undefined, everyMs: undefined, tickMs: TICK_MS, maxMs: 1000, moments: undefined };

/** Steps a queue as a filmstrip does, and returns the labels of its frames, in order. */
function step(queue: FrameQueue, tickMs = TICK_MS, onTick?: (ms: number) => void): string[] {
    const labels: string[] = [];
    for (let tick = 0; ; tick++) {
        onTick?.(tick * tickMs);
        labels.push(...queue.takeDue(tick * tickMs).map((frame) => frame.label));
        if (queue.isDone()) return labels;
        queue.checkTime((tick + 1) * tickMs);
    }
}

describe('createFrameQueue', () => {
    it('draws each regular frame on the first tick that reaches its time', () => {
        expect(step(createFrameQueue({ ...OPTIONS, frames: 4, everyMs: 40 }))).toEqual(['0 ms', '48 ms', '80 ms', '128 ms']);
    });

    it('draws a frame on every tick, even if a tick is not a whole number of milliseconds', () => {
        const tickMs = 1000 / 60;
        expect(step(createFrameQueue({ ...OPTIONS, frames: 61, everyMs: tickMs, tickMs }), tickMs)).toHaveLength(61);
    });

    it('draws moments in order, by a time or a condition, and waits for each before the next', () => {
        let isOpen = false;
        const queue = createFrameQueue({
            ...OPTIONS,
            moments: [
                { label: 'the start', atMs: 0 },
                { label: 'the door opens', when: () => isOpen },
                // Its time has passed by then, so it's drawn on the same tick.
                { label: 'after', atMs: TICK_MS },
            ],
        });
        const openDoor = (ms: number): void => void (isOpen = ms >= 3 * TICK_MS);
        expect(step(queue, TICK_MS, openDoor)).toEqual(['the start, 0 ms', 'the door opens, 48 ms', 'after, 48 ms']);
    });

    it('names the moment that never came', () => {
        const moments = [{ label: 'the start', atMs: 0 }, { label: 'the end', when: () => false }];
        expect(() => step(createFrameQueue({ ...OPTIONS, moments }))).toThrow("reached 1 of its 2 moments, then waited for 'the end' until 1000 ms");
    });

    it.each<[string, Partial<FrameQueueOptions>, string]>([
        ['neither frames nor moments', {}, 'needs the frames and everyMs options'],
        ['both frames and moments', { frames: 2, everyMs: 32, moments: [{ label: 'a', atMs: 0 }] }, 'has both'],
        ['frames closer than its ticks', { frames: 2, everyMs: 8 }, "can't draw a frame every 8 ms"],
        ['two moments that would share a file', { moments: [{ label: 'a hit', atMs: 0 }, { label: 'A hit!', atMs: 16 }] }, "'A hit!', or nearly so"],
        ['a moment without a time', { moments: [{ label: 'a' } as never] }, 'either atMs, a time, or when'],
    ])('refuses %s', (_, options, message) => {
        expect(() => createFrameQueue({ ...OPTIONS, ...options })).toThrow(message);
    });
});
