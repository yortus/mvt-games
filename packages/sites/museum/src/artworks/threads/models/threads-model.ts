import type { Random } from '@mvtjs/game-kit/random';
import { listBubbleSwaps, listHeapSwaps, listQuickSwaps, listShellSwaps, type ListSwaps } from './list-swaps';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const THREAD_COUNT = 34;

/** The ways to sort the threads, by the names that programmers know them by. */
export const WAYS_TO_SORT: readonly { readonly name: string; readonly listSwaps: ListSwaps }[] = [
    { name: 'Bubble', listSwaps: listBubbleSwaps },
    { name: 'Shell', listSwaps: listShellSwaps },
    { name: 'Quick', listSwaps: listQuickSwaps },
    { name: 'Heap', listSwaps: listHeapSwaps },
];

/**
 * Threads that run from left to right, and change places two at a time until
 * they're in order. Swaps that have nothing to do with one another happen
 * side by side, which changes nothing about where the threads end up.
 */
export interface ThreadsModel {
    /** How many steps the whole sort takes. A step has room for any swaps that share no thread. */
    readonly stepCount: number;
    /** The place of each thread after each step: thread `t`'s places start at `t * (stepCount + 1)`. */
    readonly places: Uint8Array;
    /** How many steps have been woven so far, as a fraction. */
    readonly progress: number;
    readonly swapCount: number;
    /** Goes up with each new tangle. */
    readonly version: number;
    /** Which of `WAYS_TO_SORT` it uses. To change it sorts the same tangle again. */
    wayIndex: number;
    /** How fast it goes, where 1 is as usual. */
    speed: number;
    /** Tangles the threads up, and starts to sort them. */
    readonly tangle: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ThreadsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createThreadsModel({ random }: ThreadsModelOptions): ThreadsModel {
    /** Which thread starts in each place. A thread's number is its place in the rainbow. */
    const start = Array.from({ length: THREAD_COUNT }, (_, i) => i);
    let places = new Uint8Array(0);
    let stepCount = 0;
    let swapCount = 0;
    let wayIndex = 0;
    let speed = 1;
    let progress = 0;
    let restMs = 0;
    let version = 0;
    tangle();
    // The visitor finds it half way there
    progress = stepCount * 0.45;

    return {
        tangle,
        get stepCount() {
            return stepCount;
        },
        get places() {
            return places;
        },
        get progress() {
            return progress;
        },
        get swapCount() {
            return swapCount;
        },
        get version() {
            return version;
        },
        get wayIndex() {
            return wayIndex;
        },
        set wayIndex(value) {
            wayIndex = value;
            sort();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },

        update(deltaMs) {
            if (progress < stepCount) {
                progress = Math.min(stepCount, progress + (deltaMs / SORT_MS) * speed * stepCount);
                return;
            }
            restMs += deltaMs;
            if (restMs < REST_MS) return;
            wayIndex = (wayIndex + 1) % WAYS_TO_SORT.length;
            tangle();
        },
    };

    function tangle(): void {
        for (let i = start.length - 1; i > 0; i--) {
            const other = random.nextIndex(i + 1);
            [start[i], start[other]] = [start[other], start[i]];
        }
        sort();
    }

    /** Works out the whole sort. Each swap goes in the first step after the last ones that moved either of its threads. */
    function sort(): void {
        const swaps = WAYS_TO_SORT[wayIndex].listSwaps(start);
        const busyUntil = new Uint16Array(THREAD_COUNT);
        const steps = swaps.map(({ from, to }) => {
            const step = Math.max(busyUntil[from], busyUntil[to]);
            busyUntil[from] = step + 1;
            busyUntil[to] = step + 1;
            return step;
        });
        stepCount = Math.max(1, ...busyUntil);
        swapCount = swaps.length;
        places = new Uint8Array(THREAD_COUNT * (stepCount + 1));
        const order = [...start];
        for (let step = 0; step <= stepCount; step++) {
            for (let place = 0; place < THREAD_COUNT; place++) places[order[place] * (stepCount + 1) + step] = place;
            for (let i = 0; i < swaps.length; i++) {
                const { from, to } = swaps[i];
                if (steps[i] === step) [order[from], order[to]] = [order[to], order[from]];
            }
        }
        progress = 0;
        restMs = 0;
        version++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long a whole sort takes, however many steps it has, and how long it rests before the next. */
const SORT_MS = 26_000;
const REST_MS = 9000;
