import type { Random } from '@mvtjs/game-kit/random';
import { LEAF_SHAPES } from './leaf-shapes';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most pieces of vein that a leaf grows. */
export const MAX_VEINS = 5200;

/**
 * A leaf, 1 long, that grows its veins. First come the middle one and its
 * side veins. After that, places far from any vein call for one. The nearest
 * piece of vein grows toward each call until it's close. The calls come from
 * ever smaller gaps, so the veins get finer. Then autumn comes, and at last
 * another leaf.
 */
export interface LeafModel {
    /** Where each piece of vein starts and ends, as x and y. The stalk is at (0, 0) and the tip at (0, 1). */
    readonly starts: Float32Array;
    readonly ends: Float32Array;
    /** How many pieces each one feeds, itself included. */
    readonly flows: Float32Array;
    /** How far to each side a piece keeps the leaf green in autumn. */
    readonly reaches: Float32Array;
    readonly veinCount: number;
    /** Goes up with each new leaf. */
    readonly leafNumber: number;
    /** Which of `LEAF_SHAPES` it is. To change it starts a new leaf. */
    shapeIndex: number;
    /** How far autumn has come, from 0 to 1. */
    autumn: number;
    readonly growAnother: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LeafModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createLeafModel({ random }: LeafModelOptions): LeafModel {
    const starts = new Float32Array(MAX_VEINS * 2);
    const ends = new Float32Array(MAX_VEINS * 2);
    const flows = new Float32Array(MAX_VEINS);
    const reaches = new Float32Array(MAX_VEINS);
    const parents = new Int32Array(MAX_VEINS);
    /** How many pieces have grown from the end of each one. */
    const branches = new Uint8Array(MAX_VEINS);
    /** Which way the calls pull each piece, added up as they're read. */
    const pullsX = new Float32Array(MAX_VEINS);
    const pullsY = new Float32Array(MAX_VEINS);
    let calls: Call[] = [];
    let sideVeins: SideVein[] = [];
    let shapeIndex = 0;
    let veinCount = 0;
    let leafNumber = 0;
    let gap = FIRST_GAP;
    let middleEnd = -1;
    let nextSideAt = 0;
    let autumn = 0;
    let waitMs = 0;
    let restMs = 0;
    growAnother();
    // The visitor finds it with its side veins grown
    for (let i = 0; i < 110; i++) step();

    return {
        starts,
        ends,
        flows,
        reaches,
        growAnother,
        get veinCount() {
            return veinCount;
        },
        get leafNumber() {
            return leafNumber;
        },
        get shapeIndex() {
            return shapeIndex;
        },
        set shapeIndex(value) {
            shapeIndex = value;
            growAnother();
        },
        get autumn() {
            return autumn;
        },
        set autumn(value) {
            autumn = value;
            restMs = LONG_REST_MS;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            if (!isGrown()) {
                waitMs = Math.min(2 * STEP_MS, waitMs + deltaMs);
                while (waitMs >= STEP_MS) {
                    waitMs -= STEP_MS;
                    step();
                }
                return;
            }
            restMs -= deltaMs;
            if (restMs > 0) return;
            autumn = Math.min(1, autumn + deltaMs / AUTUMN_MS);
            // It stays a while with all its colour, and then a new leaf comes
            if (autumn === 1 && restMs < -AUTUMN_MS - LONG_REST_MS) growAnother();
        },
    };

    function growAnother(): void {
        veinCount = 0;
        leafNumber++;
        calls = [];
        sideVeins = [];
        gap = FIRST_GAP;
        autumn = 0;
        restMs = SHORT_REST_MS;
        nextSideAt = 0.05;
        middleEnd = addVein(-1, 0, -0.085, 0, -0.085 + PIECE, 0.05);
    }

    function isGrown(): boolean {
        return gap < LAST_GAP || veinCount === MAX_VEINS;
    }

    function step(): void {
        const wasMiddleGrown = isMiddleGrown();
        for (let i = 0; i < 2 && !isMiddleGrown(); i++) growMiddle();
        for (let i = sideVeins.length - 1; i >= 0; i--) {
            if (!growSide(sideVeins[i])) sideVeins.splice(i, 1);
        }
        if (!wasMiddleGrown || sideVeins.length > 0) return;
        listenForCalls();
        growTowardCalls();
    }

    function isMiddleGrown(): boolean {
        return ends[middleEnd * 2 + 1] > 0.965;
    }

    function growMiddle(): void {
        const x = ends[middleEnd * 2];
        const y = ends[middleEnd * 2 + 1];
        middleEnd = addVein(middleEnd, x, y, 0.006 * Math.sin(y * 5 + leafNumber), y + PIECE, 0.05);
        if (y < nextSideAt || y > 0.93) return;
        const { sideVeinAngle, sideVeinGap } = LEAF_SHAPES[shapeIndex];
        for (let side = -1; side <= 1; side += 2) {
            sideVeins.push({ end: middleEnd, side, angle: sideVeinAngle + random.between(-0.05, 0.05) });
        }
        nextSideAt += sideVeinGap * random.between(0.92, 1.08);
    }

    /** Grows a side vein by a piece, a little more upright each time. Returns whether it has farther to go. */
    function growSide(vein: SideVein): boolean {
        const x = ends[vein.end * 2] + vein.side * Math.sin(vein.angle) * PIECE;
        const y = ends[vein.end * 2 + 1] + Math.cos(vein.angle) * PIECE;
        if (!isInside(x, y) || veinCount === MAX_VEINS) return false;
        vein.end = addVein(vein.end, ends[vein.end * 2], ends[vein.end * 2 + 1], x, y, 0.036);
        vein.angle *= 0.991;
        return true;
    }

    function isInside(x: number, y: number): boolean {
        return Math.abs(x) < LEAF_SHAPES[shapeIndex].halfWidthAt(y) - EDGE;
    }

    function addVein(parent: number, fromX: number, fromY: number, toX: number, toY: number, reach: number): number {
        const i = veinCount++;
        starts[i * 2] = fromX;
        starts[i * 2 + 1] = fromY;
        ends[i * 2] = toX;
        ends[i * 2 + 1] = toY;
        reaches[i] = reach;
        parents[i] = parent;
        branches[i] = 0;
        flows[i] = 0;
        if (parent >= 0) branches[parent]++;
        for (let at = i; at >= 0; at = parents[at]) flows[at]++;
        // Any call that it's nearer to than the rest now pulls on it
        for (let j = 0; j < calls.length; j++) {
            const call = calls[j];
            const away = Math.hypot(call.x - toX, call.y - toY);
            if (away >= call.away) continue;
            call.away = away;
            call.nearest = i;
        }
        return i;
    }

    /** Tries places at random. One that's far enough from every vein, and from the other calls, starts to call. */
    function listenForCalls(): void {
        let found = 0;
        for (let tries = 0; tries < TRIES_A_STEP; tries++) {
            const y = random.next();
            const x = random.between(-0.42, 0.42);
            if (!isInside(x, y) || calls.some((call) => Math.hypot(call.x - x, call.y - y) < gap)) continue;
            let away = Infinity;
            let nearest = 0;
            for (let i = 0; i < veinCount; i++) {
                const dx = ends[i * 2] - x;
                const dy = ends[i * 2 + 1] - y;
                const square = dx * dx + dy * dy;
                if (square >= away) continue;
                away = square;
                nearest = i;
            }
            away = Math.sqrt(away);
            if (away < gap) continue;
            calls.push({ x, y, away, nearest });
            found++;
        }
        // As the wide gaps fill up, ever smaller ones start to matter
        if (found < 2 && calls.length < 12) gap *= 0.985;
    }

    function growTowardCalls(): void {
        pullsX.fill(0, 0, veinCount);
        pullsY.fill(0, 0, veinCount);
        for (let j = calls.length - 1; j >= 0; j--) {
            const { x, y, away, nearest } = calls[j];
            // Once a vein is close, or can't get closer, the calling stops
            if (away < PIECE * 1.1 || branches[nearest] >= 3) {
                calls.splice(j, 1);
                continue;
            }
            pullsX[nearest] += (x - ends[nearest * 2]) / away;
            pullsY[nearest] += (y - ends[nearest * 2 + 1]) / away;
        }
        const count = veinCount;
        for (let i = 0; i < count && veinCount < MAX_VEINS; i++) {
            if (pullsX[i] === 0 && pullsY[i] === 0) continue;
            const pull = Math.hypot(pullsX[i], pullsY[i]) || 1;
            // A vein keeps some of the way that it was going, so that it curves rather than turns
            let headX = (ends[i * 2] - starts[i * 2]) / PIECE;
            let headY = (ends[i * 2 + 1] - starts[i * 2 + 1]) / PIECE;
            const keep = branches[i] === 0 ? 0.45 : 0;
            headX = headX * keep + (pullsX[i] / pull) * (1 - keep);
            headY = headY * keep + (pullsY[i] / pull) * (1 - keep);
            const length = Math.hypot(headX, headY) || 1;
            const x = ends[i * 2] + (headX / length) * PIECE;
            const y = ends[i * 2 + 1] + (headY / length) * PIECE;
            if (isInside(x, y)) addVein(i, ends[i * 2], ends[i * 2 + 1], x, y, Math.min(0.024, gap * 0.5));
            else branches[i] = 3;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A place that calls for a vein, with the nearest one and how far away it is. */
interface Call {
    readonly x: number;
    readonly y: number;
    away: number;
    nearest: number;
}

/** A side vein that's still growing. */
interface SideVein {
    end: number;
    readonly side: number;
    angle: number;
}

/** How long each piece of vein is. */
const PIECE = 0.0085;
/** How close to the edge of the leaf a vein comes. */
const EDGE = 0.008;
const FIRST_GAP = 0.07;
const LAST_GAP = 0.0105;
const TRIES_A_STEP = 36;
const STEP_MS = 42;
const SHORT_REST_MS = 5000;
const LONG_REST_MS = 25_000;
const AUTUMN_MS = 45_000;
