// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A stretch of sea, a grid of places, with an island on some of them, and
 * each island's number. Places are numbered row by row, from the top left.
 * Islands are numbered in the same order.
 *
 * Two islands in the same row or column, with no island between them, are
 * **linked**: a bridge could join them. Links are numbered across first, row
 * by row, then down, column by column, though nothing needs that order. A
 * link across and a link down **cross** if they pass over the same place, so
 * the two can't both have bridges.
 */
export interface SeaChart {
    readonly rows: number;
    readonly cols: number;
    readonly islandCount: number;
    /** The place of each island. */
    readonly islandPlaces: Readonly<Int32Array>;
    /** Each place's island, or -1 for open sea. */
    readonly islandAt: Readonly<Int32Array>;
    /** Each island's number, from 1 to 8: how many bridges reach it. */
    readonly clues: Readonly<Int8Array>;
    readonly linkCount: number;
    /** Each link's two islands: the one above it or to its left, then the other. */
    readonly linkIslandA: Readonly<Int32Array>;
    readonly linkIslandB: Readonly<Int32Array>;
    /** Whether each link runs across, rather than down. */
    readonly linkIsAcross: Readonly<Uint8Array>;
    /** Each island's links, four to an island, up, right, down and left, with -1 where it has none. */
    readonly islandLinks: Readonly<Int32Array>;
    /** The links each link crosses: those from `crossStarts[link]` up to `crossStarts[link + 1]` in `crossLinks`. */
    readonly crossStarts: Readonly<Int32Array>;
    readonly crossLinks: Readonly<Int32Array>;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SeaChartOptions {
    readonly rows: number;
    readonly cols: number;
    /** Each place's number, row by row: from 1 to 8 for an island, or -1 for open sea. */
    readonly places: Readonly<Int8Array>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the chart of a sea, and finds its islands' links, and which links cross. */
export function createSeaChart(options: SeaChartOptions): SeaChart {
    const { rows, cols, places } = options;
    const placeCount = rows * cols;
    const islandAt = new Int32Array(placeCount).fill(-1);
    const islandPlaces: number[] = [];
    const clues: number[] = [];
    for (let place = 0; place < placeCount; place++) {
        if (places[place] < 0) continue;
        islandAt[place] = islandPlaces.length;
        islandPlaces.push(place);
        clues.push(places[place]);
    }
    const islandCount = islandPlaces.length;

    // Each island's nearest island to the right, then below
    const linkA: number[] = [];
    const linkB: number[] = [];
    const across: number[] = [];
    const islandLinks = new Int32Array(islandCount * 4).fill(-1);
    for (let pass = 0; pass < 2; pass++) {
        const isAcross = pass === 0;
        for (let island = 0; island < islandCount; island++) {
            const row = Math.floor(islandPlaces[island] / cols);
            const col = islandPlaces[island] % cols;
            for (let step = 1; ; step++) {
                const nextRow = isAcross ? row : row + step;
                const nextCol = isAcross ? col + step : col;
                if (nextRow >= rows || nextCol >= cols) break;
                const other = islandAt[nextRow * cols + nextCol];
                if (other < 0) continue;
                const link = linkA.length;
                linkA.push(island);
                linkB.push(other);
                across.push(isAcross ? 1 : 0);
                islandLinks[island * 4 + (isAcross ? RIGHT : DOWN)] = link;
                islandLinks[other * 4 + (isAcross ? LEFT : UP)] = link;
                break;
            }
        }
    }
    const linkCount = linkA.length;

    // The link down that passes over each place of open sea, if one does. Links down one column never overlap, so
    // there is one at most
    const downOver = new Int32Array(placeCount).fill(-1);
    for (let link = 0; link < linkCount; link++) {
        if (across[link] === 1) continue;
        for (let place = islandPlaces[linkA[link]] + cols; place < islandPlaces[linkB[link]]; place += cols) downOver[place] = link;
    }
    const crossings: number[][] = Array.from({ length: linkCount }, () => []);
    for (let link = 0; link < linkCount; link++) {
        if (across[link] === 0) continue;
        for (let place = islandPlaces[linkA[link]] + 1; place < islandPlaces[linkB[link]]; place++) {
            const down = downOver[place];
            if (down < 0) continue;
            crossings[link].push(down);
            crossings[down].push(link);
        }
    }
    const crossStarts = new Int32Array(linkCount + 1);
    for (let link = 0; link < linkCount; link++) crossStarts[link + 1] = crossStarts[link] + crossings[link].length;

    return {
        rows,
        cols,
        islandCount,
        islandPlaces: Int32Array.from(islandPlaces),
        islandAt,
        clues: Int8Array.from(clues),
        linkCount,
        linkIslandA: Int32Array.from(linkA),
        linkIslandB: Int32Array.from(linkB),
        linkIsAcross: Uint8Array.from(across),
        islandLinks,
        crossStarts,
        crossLinks: Int32Array.from(crossings.flat()),
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The four ways out of an island, in the order `islandLinks` lists them. */
const UP = 0;
const RIGHT = 1;
const DOWN = 2;
const LEFT = 3;
