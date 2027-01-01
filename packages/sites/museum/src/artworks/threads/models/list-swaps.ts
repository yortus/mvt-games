// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Two places whose threads change places. */
export interface Swap {
    readonly from: number;
    readonly to: number;
}

/** A way to sort, which only ever swaps two at a time. */
export type ListSwaps = (values: readonly number[]) => readonly Swap[];

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Compares each with the next, and swaps them if they're the wrong way round, over and over from end to end. */
export const listBubbleSwaps: ListSwaps = (values) => {
    const { isBefore, swap, swaps } = createSwapper(values);
    for (let end = values.length - 1; end > 0; end--) {
        for (let i = 0; i < end; i++) if (isBefore(i + 1, i)) swap(i, i + 1);
    }
    return swaps;
};

/** Does the same with places that are far apart first, and then with closer and closer ones. */
export const listShellSwaps: ListSwaps = (values) => {
    const { isBefore, swap, swaps } = createSwapper(values);
    for (const gap of [13, 4, 1]) {
        for (let i = gap; i < values.length; i++) {
            for (let j = i; j >= gap && isBefore(j, j - gap); j -= gap) swap(j - gap, j);
        }
    }
    return swaps;
};

/** Picks one, moves those that go before it to its left, and then sorts each side of it in the same way. */
export const listQuickSwaps: ListSwaps = (values) => {
    const { isBefore, swap, swaps } = createSwapper(values);
    sortPart(0, values.length - 1);
    return swaps;

    function sortPart(first: number, last: number): void {
        if (first >= last) return;
        // The one in the middle is as good a pick as any. It waits at the end
        swap(Math.floor((first + last) / 2), last);
        let place = first;
        for (let i = first; i < last; i++) {
            if (!isBefore(i, last)) continue;
            swap(place, i);
            place++;
        }
        swap(place, last);
        sortPart(first, place - 1);
        sortPart(place + 1, last);
    }
};

/** Builds a knockout tournament, so that the last in order wins it. Then it takes the winner out to the end, and plays on without it. */
export const listHeapSwaps: ListSwaps = (values) => {
    const { isBefore, swap, swaps } = createSwapper(values);
    for (let i = Math.floor(values.length / 2) - 1; i >= 0; i--) sink(i, values.length);
    for (let end = values.length - 1; end > 0; end--) {
        swap(0, end);
        sink(0, end);
    }
    return swaps;

    function sink(from: number, end: number): void {
        for (let at = from; 2 * at + 1 < end;) {
            let winner = 2 * at + 1;
            if (winner + 1 < end && isBefore(winner, winner + 1)) winner++;
            if (!isBefore(at, winner)) return;
            swap(at, winner);
            at = winner;
        }
    }
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Keeps a copy of the values to sort, and a list of the swaps made to it. */
function createSwapper(values: readonly number[]): { swaps: Swap[]; isBefore: (a: number, b: number) => boolean; swap: (a: number, b: number) => void } {
    const order = [...values];
    const swaps: Swap[] = [];
    return {
        swaps,
        isBefore: (a, b) => order[a] < order[b],
        swap(a, b) {
            if (a === b) return;
            [order[a], order[b]] = [order[b], order[a]];
            swaps.push({ from: a, to: b });
        },
    };
}
