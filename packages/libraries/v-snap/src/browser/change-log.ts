import type { VisualRect, VisualTick } from '../protocol';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What changed in a view on each tick, found by comparing the images of every tick. */
export interface ChangeLog {
    /** Adds the image of the next tick, whose pixels it keeps until the tick after next. Every image has the same size. The first is of the start, and doesn't have an entry. */
    readonly add: (ms: number, pixels: Uint8Array) => void;
    /** Returns an entry for each tick so far. The last one can't say what changed back, since that takes the tick after it. */
    readonly list: () => readonly VisualTick[];
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a change log for images that are `width` pixels wide. */
export function createChangeLog(width: number): ChangeLog {
    const ticks: VisualTick[] = [];
    let before: Uint32Array | undefined;
    let last: Uint32Array | undefined;
    return {
        add(ms, pixels) {
            const now = new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.byteLength >> 2);
            if (last !== undefined) {
                // The tick before this one can now say what changed back.
                if (before !== undefined) ticks.push({ ...ticks.pop()!, changedBack: findChangedBack({ before, during: last, after: now, width }) });
                ticks.push({ ms, ...measureChange(last, now) });
            }
            before = last;
            last = now;
        },
        list: () => ticks,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the share of pixels that differ, and by how much in total. */
function measureChange(from: Uint32Array, to: Uint32Array): { readonly share: number; readonly amount: number } {
    let changed = 0;
    let total = 0;
    for (let i = 0; i < to.length; i++) {
        const a = from[i];
        const b = to[i];
        if (a === b) continue;
        changed++;
        let largest = 0;
        for (let shift = 0; shift < 32; shift += 8) largest = Math.max(largest, Math.abs((a >>> shift & 0xff) - (b >>> shift & 0xff)));
        total += largest;
    }
    return { share: changed / to.length, amount: total / 255 };
}

/** Returns how many pixels changed for one tick alone, and the smallest rectangle that holds them. */
function findChangedBack(images: { readonly before: Uint32Array; readonly during: Uint32Array; readonly after: Uint32Array; readonly width: number }): { readonly count: number; readonly rect?: VisualRect } {
    const { before, during, after, width } = images;
    let count = 0;
    let left = width;
    let right = -1;
    let top = -1;
    let bottom = -1;
    for (let i = 0; i < during.length; i++) {
        if (during[i] === before[i] || after[i] !== before[i]) continue;
        count++;
        const x = i % width;
        const y = (i - x) / width;
        left = Math.min(left, x);
        right = Math.max(right, x);
        if (top === -1) top = y;
        bottom = y;
    }
    return count === 0 ? { count } : { count, rect: { x: left, y: top, width: right - left + 1, height: bottom - top + 1 } };
}
