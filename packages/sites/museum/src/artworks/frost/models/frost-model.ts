import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most pieces of ice on the window at once. */
export const MAX_SPINES = 14_000;

/**
 * Frost on a window that's 1 across. It grows in from the edges as long
 * stems, with branches at 60 degrees, and branches on those. The model works
 * out the whole of it at once, with when each piece freezes, so time only
 * uncovers it. A touch melts a patch, which then freezes over again.
 */
export interface FrostModel {
    /** The two ends of each piece, as x and y. A piece grows from the first end to the second. */
    readonly starts: Float32Array;
    readonly ends: Float32Array;
    /** When each piece starts to freeze, in seconds, and how wide it is. */
    readonly times: Float32Array;
    readonly widths: Float32Array;
    readonly spineCount: number;
    readonly seconds: number;
    /** How much of the frost the sun has melted, from 0 to 1. */
    readonly thaw: number;
    /** Goes up when a new frost begins, and when a touch melts some. */
    readonly version: number;
    /** How cold it is. Frost grows this many times as fast as usual. */
    cold: number;
    readonly breatheOn: (x: number, y: number) => void;
    /** Clears the window, and starts a new frost. */
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FrostModelOptions {
    readonly random: Random;
    /** How tall the window is, where 1 is as tall as it's wide. */
    readonly windowHeight: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFrostModel({ random, windowHeight }: FrostModelOptions): FrostModel {
    const starts = new Float32Array(MAX_SPINES * 2);
    const ends = new Float32Array(MAX_SPINES * 2);
    const times = new Float32Array(MAX_SPINES);
    const widths = new Float32Array(MAX_SPINES);
    const columns = Math.ceil(1 / CELL);
    const rows = Math.ceil(windowHeight / CELL);
    /** Which stem has frozen in each small square of the window, so that none crosses another. 0 is none. */
    const owners = new Int32Array(columns * rows);
    let spineCount = 0;
    let lastTime = 0;
    let cold = 1;
    let seconds = 0;
    let thawMs = 0;
    let version = 0;
    growFrost();
    // The visitor finds it well on its way
    seconds = lastTime * 0.5;

    return {
        starts,
        ends,
        times,
        widths,
        get cold() {
            return cold;
        },
        set cold(value) {
            cold = value;
        },
        get spineCount() {
            return spineCount;
        },
        get seconds() {
            return seconds;
        },
        get thaw() {
            return Math.min(1, thawMs / THAW_MS);
        },
        get version() {
            return version;
        },

        breatheOn(x, y) {
            let isAnyMelted = false;
            for (let i = 0; i < spineCount; i++) {
                const away = Math.hypot((starts[i * 2] + ends[i * 2]) / 2 - x, (starts[i * 2 + 1] + ends[i * 2 + 1]) / 2 - y);
                if (away > BREATH_REACH || times[i] > seconds) continue;
                // The patch closes from its edge to its middle
                times[i] = seconds + 1.5 + 14 * (1 - away / BREATH_REACH) + 0.15 * ((i * 7) % 11);
                lastTime = Math.max(lastTime, times[i]);
                isAnyMelted = true;
            }
            if (isAnyMelted) version++;
        },

        startAgain,

        update(deltaMs) {
            if (deltaMs === 0) return;
            if (seconds < lastTime + REST_SECONDS) {
                seconds += (deltaMs / 1000) * cold;
                return;
            }
            thawMs += deltaMs;
            if (thawMs > THAW_MS + 1500) startAgain();
        },
    };

    function startAgain(): void {
        growFrost();
        seconds = 0;
        thawMs = 0;
    }

    function growFrost(): void {
        owners.fill(0);
        spineCount = 0;
        lastTime = 0;
        version++;
        let stemCount = 0;
        let tips: Tip[] = [];
        const around = 2 + 2 * windowHeight;
        for (let i = 0; i < EDGE_STEMS; i++) {
            // Evenly round the edge, more or less, and pointing more or less inward
            const along = ((i + random.between(0.1, 0.9)) / EDGE_STEMS) * around;
            const [x, y, inward] = findEdge(along);
            tips.push({
                x, y, heading: inward + random.between(-0.75, 0.75), curl: random.between(-0.028, 0.028), level: 0,
                stem: ++stemCount, parent: 0, steps: 0, length: Math.round(random.between(14, 46)), delay: random.nextIndex(16),
            });
        }
        for (let round = 0; tips.length > 0; round++) {
            const next: Tip[] = [];
            for (const tip of tips) {
                if (tip.delay > 0) {
                    tip.delay--;
                    next.push(tip);
                    continue;
                }
                const x = tip.x + Math.cos(tip.heading) * STEP;
                const y = tip.y + Math.sin(tip.heading) * STEP;
                if (spineCount === MAX_SPINES || !claim(tip, (tip.x + x) / 2, (tip.y + y) / 2) || !claim(tip, x, y)) continue;
                const i = spineCount++;
                starts[i * 2] = tip.x;
                starts[i * 2 + 1] = tip.y;
                ends[i * 2] = x;
                ends[i * 2 + 1] = y;
                times[i] = round * ROUND_SECONDS;
                widths[i] = WIDTHS[tip.level] * (1 - 0.6 * (tip.steps / tip.length));
                lastTime = times[i];
                tip.x = x;
                tip.y = y;
                tip.heading += tip.curl;
                tip.steps++;
                if (tip.level < 2) {
                    for (let side = -1; side <= 1; side += 2) {
                        // The branches near a tip are the shortest, so that each one is a feather
                        const left = tip.length - tip.steps;
                        const length = tip.level === 0 ? Math.min(3 + left, random.between(5, 17)) : Math.min(1 + left, 3);
                        next.push({
                            x, y, heading: tip.heading + side * BRANCH_ANGLE, curl: tip.level === 0 ? -side * 0.012 : 0, level: tip.level + 1,
                            stem: ++stemCount, parent: tip.stem, steps: 0, length: Math.round(length), delay: 1,
                        });
                    }
                }
                if (tip.steps < tip.length) next.push(tip);
            }
            tips = next;
        }
    }

    /** Freezes a small square for a stem, unless another stem already has it. A branch may start on its own stem's ice. */
    function claim(tip: Tip, x: number, y: number): boolean {
        const column = Math.floor(x / CELL);
        const row = Math.floor(y / CELL);
        if (column < 0 || row < 0 || column >= columns || row >= rows) return tip.level === 0 && tip.steps < 2;
        const owner = owners[row * columns + column];
        if (owner !== 0 && owner !== tip.stem && !(owner === tip.parent && tip.steps === 0)) return false;
        owners[row * columns + column] = tip.stem;
        return true;
    }

    /** A place on the window's edge, by how far it is round from the top left corner, and the heading straight in from there. */
    function findEdge(along: number): [x: number, y: number, inward: number] {
        if (along < 1) return [along, 0, Math.PI / 2];
        if (along < 1 + windowHeight) return [1, along - 1, Math.PI];
        if (along < 2 + windowHeight) return [2 + windowHeight - along, windowHeight, -Math.PI / 2];
        return [0, 2 + 2 * windowHeight - along, 0];
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The end of a stem that's still growing. */
interface Tip {
    x: number;
    y: number;
    heading: number;
    readonly curl: number;
    /** 0 for a stem from the edge, 1 for its branches, and 2 for theirs. */
    readonly level: number;
    readonly stem: number;
    readonly parent: number;
    steps: number;
    readonly length: number;
    delay: number;
}

const EDGE_STEMS = 30;
const BRANCH_ANGLE = Math.PI / 3;
const STEP = 0.0135;
const CELL = 0.0062;
const WIDTHS: readonly number[] = [0.0062, 0.0040, 0.0026];
/** How long a piece takes to freeze. */
const ROUND_SECONDS = 0.55;
const REST_SECONDS = 25;
const THAW_MS = 7000;
const BREATH_REACH = 0.13;
