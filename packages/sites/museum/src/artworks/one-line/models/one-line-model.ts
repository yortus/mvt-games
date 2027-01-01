import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const MIN_FOLDS = 1;
export const MAX_FOLDS = 7;
/** How many points the line passes through after its last fold. */
export const MAX_POINTS = 4 ** MAX_FOLDS;
/** How thick the line is, where 1 is as thick as the gap between one pass of it and the next. A little more than that covers the corners too. */
export const MIN_THICKNESS = 0.12;
export const MAX_THICKNESS = 1.42;

/**
 * Hilbert's curve: a line that folds until it fills a square, whose sides are
 * 1 long. It folds a step at a time, and rests after each one. After the last
 * it unfolds, and begins again. Once the visitor sets the folds, it rests for
 * longer, and then carries on from there.
 */
export interface OneLineModel {
    /** How many times it has folded, with part of a fold for the one it's on, from `MIN_FOLDS` to `MAX_FOLDS`. */
    folds: number;
    thickness: number;
    /**
     * The points that the line passes through before the fold it's on, and
     * after it, as x and y. Both have the same number, `pointCount`, and
     * `foldPart` says how far it is from one to the other. Points that lie
     * beyond the count don't mean anything.
     */
    readonly before: Float32Array;
    readonly after: Float32Array;
    readonly pointCount: number;
    readonly foldPart: number;
    /** Changes whenever the points do. */
    readonly version: number;
    /** How far the lights have moved along the line, where 1 is all the way. */
    readonly lightPlace: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface OneLineModelOptions {
    readonly random: Random;
    /** How many times it has folded already. Defaults to `MIN_FOLDS`. */
    readonly folds?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createOneLineModel({ random, folds: startFolds = MIN_FOLDS }: OneLineModelOptions): OneLineModel {
    const before = new Float32Array(MAX_POINTS * 2);
    const after = new Float32Array(MAX_POINTS * 2);
    let folds = startFolds;
    /** The fold that the points are for: how many there had been before it. */
    let foldsBefore = -1;
    let version = 0;
    let lightPlace = random.next();
    let isUnfolding = false;
    let restMs = REST_MS;
    // The fold it's on: where it set out from, and where it's going
    let moveFrom = folds;
    let moveTo = folds;
    let moveMs = 0;
    placePoints();

    return {
        before,
        after,
        thickness: 0.42,
        get folds() {
            return folds;
        },
        set folds(value) {
            folds = Math.max(MIN_FOLDS, Math.min(MAX_FOLDS, value));
            isUnfolding = false;
            restMs = LONG_REST_MS;
            placePoints();
        },
        get pointCount() {
            return 4 ** (foldsBefore + 1);
        },
        get foldPart() {
            return folds - foldsBefore;
        },
        get version() {
            return version;
        },
        get lightPlace() {
            return lightPlace;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            lightPlace = (lightPlace + deltaMs / LIGHT_MS) % 1;
            if (restMs > 0) {
                restMs -= deltaMs;
                if (restMs <= 0) startMove();
                return;
            }
            moveMs += deltaMs;
            const part = Math.min(1, moveMs / ((isUnfolding ? UNFOLD_MS : FOLD_MS) * Math.abs(moveTo - moveFrom)));
            folds = moveFrom + (moveTo - moveFrom) * part * part * (3 - 2 * part);
            if (part === 1) {
                folds = moveTo;
                restMs = folds === MAX_FOLDS ? LONG_REST_MS : REST_MS;
            }
            placePoints();
        },
    };

    /** Sets off for the next whole fold, or back to the first one. */
    function startMove(): void {
        isUnfolding = folds >= MAX_FOLDS;
        moveFrom = folds;
        moveTo = isUnfolding ? MIN_FOLDS : Math.floor(folds) + 1;
        moveMs = 0;
    }

    /** Works out the points again, if the line is on another fold. */
    function placePoints(): void {
        const next = Math.min(MAX_FOLDS - 1, Math.floor(folds));
        if (next === foldsBefore) return;
        foldsBefore = next;
        version++;
        traceCurve(foldsBefore + 1, after);
        // Before the fold, each of its points became four. They're spread out evenly along the line as it was, with one of each four at a corner of it
        const count = 4 ** foldsBefore;
        traceCurve(foldsBefore, before);
        for (let i = 4 * count - 1; i >= 0; i--) {
            const along = Math.max(0, Math.min(count - 1, (i - 1) / 4));
            const point = Math.min(count - 2, Math.floor(along));
            const part = along - point;
            // From the last to the first, so that no point is written over before it's read
            const x = before[point * 2] * (1 - part) + before[point * 2 + 2] * part;
            const y = before[point * 2 + 1] * (1 - part) + before[point * 2 + 3] * part;
            before[i * 2] = x;
            before[i * 2 + 1] = y;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long each fold takes, and the rest after it, and the rest after the last fold or the visitor's. */
const FOLD_MS = 2600;
const REST_MS = 1600;
const LONG_REST_MS = 14_000;
/** How long it takes to undo a fold. It undoes them all in one go. */
const UNFOLD_MS = 900;
/** How long a light takes from one end of the line to the other. */
const LIGHT_MS = 60_000;

/** Writes the points of the curve after a number of folds. */
function traceCurve(folds: number, points: Float32Array): void {
    let at = 0;
    trace(folds, 0, 0, 1, 0, 0, 1);

    /** Traces the curve through the square at (`x`, `y`), from one end of its side along (`ax`, `ay`) to the other. (`bx`, `by`) is its other side. */
    function trace(left: number, x: number, y: number, ax: number, ay: number, bx: number, by: number): void {
        if (left === 0) {
            points[at] = x + (ax + bx) / 2;
            points[at + 1] = y + (ay + by) / 2;
            at += 2;
            return;
        }
        const halfAX = ax / 2;
        const halfAY = ay / 2;
        const halfBX = bx / 2;
        const halfBY = by / 2;
        trace(left - 1, x, y, halfBX, halfBY, halfAX, halfAY);
        trace(left - 1, x + halfBX, y + halfBY, halfAX, halfAY, halfBX, halfBY);
        trace(left - 1, x + halfAX + halfBX, y + halfAY + halfBY, halfAX, halfAY, halfBX, halfBY);
        trace(left - 1, x + ax + halfBX, y + ay + halfBY, -halfBX, -halfBY, -halfAX, -halfAY);
    }
}
