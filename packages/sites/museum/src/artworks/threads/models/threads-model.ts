import type { Random } from '@mvtjs/game-kit/random';
import { listBubbleSwaps, listHeapSwaps, listQuickSwaps, listShellSwaps, type ListSwaps, type Swap } from './list-swaps';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many threads there are, and how many when the visitor sorts them. */
export const THREAD_COUNT = 34;
export const HAND_THREAD_COUNT = 12;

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
 *
 * The visitor can sort a smaller tangle by hand, and then see each of the
 * ways sort the same one. Left alone for a while, the full set comes back.
 */
export interface ThreadsModel {
    /** How many threads there are now: `THREAD_COUNT`, or `HAND_THREAD_COUNT` for a tangle that the visitor has sorted or is sorting. */
    readonly threadCount: number;
    /** How many steps the whole sort takes. A step has room for any swaps that share no thread. */
    readonly stepCount: number;
    /** The place of each thread after each step: thread `t`'s places start at `t * (stepCount + 1)`. */
    readonly places: Uint8Array;
    /** How many steps have been woven so far, as a fraction. */
    readonly progress: number;
    readonly swapCount: number;
    /** Goes up with each new tangle. */
    readonly version: number;
    /** Which of `WAYS_TO_SORT` it uses. To change it sorts the same tangle again, even one that the visitor was sorting. */
    wayIndex: number;
    /** How fast it goes, where 1 is as usual. */
    speed: number;
    /** Whether the visitor is the one sorting. */
    readonly isByHand: boolean;
    /** Whether the visitor has put their tangle in order. */
    readonly isHandSorted: boolean;
    /** How many swaps the visitor has made in their tangle, the fewest that would do, and how many each of `WAYS_TO_SORT` makes. */
    readonly handSwapCount: number;
    readonly fewestSwaps: number;
    readonly waySwapCounts: readonly number[];
    /** The thread that the visitor is holding, and the place that they have moved its end to, as a fraction. */
    readonly heldThread: number | undefined;
    readonly heldPlace: number;
    /** Gives the visitor a smaller tangle to sort, or the one that they haven't finished. */
    readonly sortByHand: () => void;
    /** Holds the thread that is now at a place. */
    readonly holdThreadAt: (place: number) => void;
    readonly moveThreadTo: (place: number) => void;
    /** Swaps the held thread with the one whose place it has been moved to. */
    readonly releaseThread: () => void;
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
    let threadCount = THREAD_COUNT;
    let isByHand = false;
    const handSwaps: Swap[] = [];
    let isHandSorted = false;
    let fewestSwaps = 0;
    let waySwapCounts: readonly number[] = [];
    /** The place that the visitor's thread is held from, and the place that it has been moved to. */
    let heldFrom: number | undefined;
    let heldPlace = 0;
    /** How long since the visitor last did anything to their tangle. */
    let idleMs = 0;
    tangle();
    // The visitor finds it half way there
    progress = stepCount * 0.45;

    return {
        get threadCount() {
            return threadCount;
        },
        get isByHand() {
            return isByHand;
        },
        get isHandSorted() {
            return isHandSorted;
        },
        get handSwapCount() {
            return handSwaps.length;
        },
        get fewestSwaps() {
            return fewestSwaps;
        },
        get waySwapCounts() {
            return waySwapCounts;
        },
        get heldThread() {
            return heldFrom === undefined ? undefined : findThreadAt(heldFrom);
        },
        get heldPlace() {
            return heldPlace;
        },

        sortByHand() {
            if (isByHand) return;
            isByHand = true;
            if (threadCount === HAND_THREAD_COUNT && !isHandSorted) sort();
            else tangle();
        },

        holdThreadAt(place) {
            if (!isByHand || isHandSorted) return;
            heldFrom = clampPlace(Math.round(place));
            heldPlace = heldFrom;
            idleMs = 0;
        },

        moveThreadTo(place) {
            if (heldFrom === undefined) return;
            heldPlace = clampPlace(place);
            idleMs = 0;
        },

        releaseThread() {
            if (heldFrom === undefined) return;
            const from = heldFrom;
            const to = Math.round(heldPlace);
            heldFrom = undefined;
            if (from === to) return;
            handSwaps.push({ from, to });
            sort();
        },

        tangle() {
            // The visitor's tangle goes away with the visitor
            if (!isByHand) threadCount = THREAD_COUNT;
            tangle();
        },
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
            isByHand = false;
            heldFrom = undefined;
            sort();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },

        update(deltaMs) {
            if (isByHand) {
                if (heldFrom === undefined) idleMs += deltaMs;
                if (idleMs < (isHandSorted ? SORTED_IDLE_MS : IDLE_MS)) return;
                isByHand = false;
                threadCount = THREAD_COUNT;
                tangle();
                return;
            }
            if (progress < stepCount) {
                progress = Math.min(stepCount, progress + (deltaMs / SORT_MS) * speed * stepCount);
                return;
            }
            restMs += deltaMs;
            if (restMs < REST_MS) return;
            wayIndex = (wayIndex + 1) % WAYS_TO_SORT.length;
            threadCount = THREAD_COUNT;
            tangle();
        },
    };

    function tangle(): void {
        if (isByHand) {
            threadCount = HAND_THREAD_COUNT;
            for (let i = 0; i < threadCount; i++) start[i] = i;
        }
        for (let i = threadCount - 1; i > 0; i--) {
            const other = random.nextIndex(i + 1);
            [start[i], start[other]] = [start[other], start[i]];
        }
        if (isByHand) {
            const tangled = start.slice(0, threadCount);
            handSwaps.length = 0;
            waySwapCounts = WAYS_TO_SORT.map(({ listSwaps }) => listSwaps(tangled).length);
            fewestSwaps = countFewestSwaps(tangled);
        }
        heldFrom = undefined;
        sort();
    }

    function clampPlace(place: number): number {
        return Math.max(0, Math.min(threadCount - 1, place));
    }

    /** Returns the thread that ends in a place. */
    function findThreadAt(place: number): number {
        for (let thread = 0; thread < threadCount; thread++) {
            if (places[thread * (stepCount + 1) + stepCount] === place) return thread;
        }
        return 0;
    }

    /** Works out the whole sort, or as much as the visitor has done of theirs. Each swap goes in the first step after the last ones that moved either of its threads, but the visitor's follow one another. */
    function sort(): void {
        const tangled = start.slice(0, threadCount);
        const swaps = isByHand ? handSwaps : WAYS_TO_SORT[wayIndex].listSwaps(tangled);
        const busyUntil = new Uint16Array(threadCount);
        const steps = swaps.map(({ from, to }, i) => {
            const step = isByHand ? i : Math.max(busyUntil[from], busyUntil[to]);
            busyUntil[from] = step + 1;
            busyUntil[to] = step + 1;
            return step;
        });
        stepCount = Math.max(1, ...busyUntil);
        swapCount = swaps.length;
        places = new Uint8Array(threadCount * (stepCount + 1));
        const order = [...tangled];
        for (let step = 0; step <= stepCount; step++) {
            for (let place = 0; place < threadCount; place++) places[order[place] * (stepCount + 1) + step] = place;
            for (let i = 0; i < swaps.length; i++) {
                const { from, to } = swaps[i];
                if (steps[i] === step) [order[from], order[to]] = [order[to], order[from]];
            }
        }
        // The visitor's swaps are there as soon as they're made
        progress = isByHand ? stepCount : 0;
        if (isByHand) isHandSorted = order.every((thread, place) => thread === place);
        idleMs = 0;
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
/** How long the visitor's tangle stays once they leave it, unfinished or in order. */
const IDLE_MS = 60_000;
const SORTED_IDLE_MS = 30_000;

/** Returns the fewest swaps that would sort some threads. Those that only have to change places among themselves need one swap fewer than there are of them. */
function countFewestSwaps(order: readonly number[]): number {
    const isSeen = order.map(() => false);
    let count = order.length;
    for (let i = 0; i < order.length; i++) {
        if (isSeen[i]) continue;
        count--;
        for (let at = i; !isSeen[at]; at = order[at]) isSeen[at] = true;
    }
    return count;
}
