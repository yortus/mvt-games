import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A random archipelago: where its islands are, and the bridges that join them. */
export interface RandomArchipelago {
    /** Each place's number, row by row: how many bridges reach the island there, or -1 for open sea. */
    readonly places: Int8Array;
    /** The bridges, three numbers each: the place at one end, the place at the other, and 1 or 2 for a single or double bridge. */
    readonly bridges: readonly number[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DrawRandomArchipelagoOptions {
    readonly rows: number;
    readonly cols: number;
    /** How many islands to aim for, as a share of the places. A crowded sea may end with fewer. */
    readonly islandShare: number;
    /** How likely a bridge is to be double. */
    readonly doubleChance: number;
    /** How likely two islands that see each other, not joined yet, are to get a bridge between them as well, which makes a loop. */
    readonly loopChance: number;
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Draws a random archipelago, joined up by its bridges. It starts from one
 * island, and adds an island at a time, at the end of a new bridge from an
 * island it has already. A new island is never next to another, nor where a
 * bridge passes, and a new bridge never crosses one. So the bridges join
 * every island, without crossing. Last, it adds a few bridges between islands
 * that can see each other already, so the bridges make loops, as well as
 * branches.
 */
export function drawRandomArchipelago(options: DrawRandomArchipelagoOptions): RandomArchipelago {
    const { rows, cols, islandShare, doubleChance, loopChance, random } = options;
    const placeCount = rows * cols;
    const places = new Int8Array(placeCount).fill(-1);
    // Whether a bridge passes over each place, and the islands, as places
    const isBridged = new Uint8Array(placeCount);
    const islands: number[] = [];
    const bridges: number[] = [];
    const target = Math.round(placeCount * islandShare);

    addIsland(random.nextIndex(placeCount));
    for (let tries = 0; islands.length < target && tries < target * TRIES_PER_ISLAND; tries++) {
        const from = islands[random.nextIndex(islands.length)];
        const direction = random.nextIndex(4);
        const length = MOST_SHORT_LENGTH - random.nextIndex(MOST_SHORT_LENGTH - 1) + (random.next() < LONG_CHANCE ? random.nextIndex(cols) : 0);
        const to = findOpenEnd(from, direction, length);
        if (to < 0) continue;
        addIsland(to);
        addBridge(from, to, direction);
    }

    // Extra bridges, between islands that see each other, where no bridge is in the way
    for (let i = 0; i < islands.length; i++) {
        for (let direction = 1; direction <= 2; direction++) {
            const to = findIslandSeen(islands[i], direction);
            if (to >= 0 && random.next() < loopChance) addBridge(islands[i], to, direction);
        }
    }

    for (let i = 0; i < islands.length; i++) places[islands[i]] = 0;
    for (let i = 0; i < bridges.length; i += 3) {
        places[bridges[i]] += bridges[i + 2];
        places[bridges[i + 1]] += bridges[i + 2];
    }
    return { places, bridges };

    function addIsland(place: number): void {
        islands.push(place);
        places[place] = 0;
    }

    /** Adds a bridge from `from` to `to`, `direction` from it, single or double at random. */
    function addBridge(from: number, to: number, direction: number): void {
        const step = STEP_ROWS[direction] * cols + STEP_COLS[direction];
        for (let place = from + step; place !== to; place += step) isBridged[place] = 1;
        bridges.push(from, to, random.next() < doubleChance ? 2 : 1);
    }

    /**
     * Returns the place `length` steps from `from` toward `direction`, if a
     * new island can go there: on the sea, with open sea and no bridges on
     * the way, and no island next to it. Returns -1 if not.
     */
    function findOpenEnd(from: number, direction: number, length: number): number {
        let row = Math.floor(from / cols);
        let col = from % cols;
        for (let step = 1; step <= length; step++) {
            row += STEP_ROWS[direction];
            col += STEP_COLS[direction];
            if (row < 0 || row >= rows || col < 0 || col >= cols) return -1;
            const place = row * cols + col;
            if (places[place] >= 0 || isBridged[place] === 1) return -1;
        }
        for (let side = 0; side < 4; side++) {
            const nextRow = row + STEP_ROWS[side];
            const nextCol = col + STEP_COLS[side];
            if (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols && places[nextRow * cols + nextCol] >= 0) return -1;
        }
        return row * cols + col;
    }

    /** Returns the island `from` sees toward `direction`, over open sea with no bridges on the way, if it is more than a step away and not joined to it. Returns -1 if not. */
    function findIslandSeen(from: number, direction: number): number {
        let row = Math.floor(from / cols);
        let col = from % cols;
        for (let step = 1; ; step++) {
            row += STEP_ROWS[direction];
            col += STEP_COLS[direction];
            if (row < 0 || row >= rows || col < 0 || col >= cols) return -1;
            const place = row * cols + col;
            if (isBridged[place] === 1) return -1;
            if (places[place] < 0) continue;
            if (step === 1 || isJoined(from, place)) return -1;
            return place;
        }
    }

    function isJoined(a: number, b: number): boolean {
        for (let i = 0; i < bridges.length; i += 3) {
            if ((bridges[i] === a && bridges[i + 1] === b) || (bridges[i] === b && bridges[i + 1] === a)) return true;
        }
        return false;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The four directions, up, right, down and left, as a step in rows and columns. */
const STEP_ROWS: readonly number[] = [-1, 0, 1, 0];
const STEP_COLS: readonly number[] = [0, 1, 0, -1];

/** How many tries the drawing makes for each island it aims for, before it settles for fewer. */
const TRIES_PER_ISLAND = 40;

/**
 * How long a new bridge is: from 2 to this many steps, mostly, so the
 * islands sit close, and sometimes longer, by up to the sea's width, so a few
 * bridges reach a long way.
 */
const MOST_SHORT_LENGTH = 4;
const LONG_CHANCE = 0.15;
