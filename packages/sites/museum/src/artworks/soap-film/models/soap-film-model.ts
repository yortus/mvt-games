import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const MIN_BUBBLES = 4;
export const MAX_BUBBLES = 40;

/**
 * Bubbles on a sheet that's 1 high. Each has a middle, and holds every spot
 * that's closer to its middle than to any other's. The middles wander, and
 * keep a little apart. A bubble that pops shrinks away, and grows again
 * somewhere else.
 */
export interface SoapFilmModel {
    /**
     * Each bubble's middle, as x and y, and its pull, one bubble after
     * another. There are always `MAX_BUBBLES` of them. A spot belongs to the
     * bubble for which the square of the distance, less the pull, is lowest.
     * So a bubble with a pull far below 0 has shrunk to nothing.
     */
    readonly bubbles: Float32Array;
    /** How many bubbles there are, a whole number from `MIN_BUBBLES` to `MAX_BUBBLES`. */
    bubbleCount: number;
    /** How much the middles wander, from 0 to 1. */
    stir: number;
    /** How long the film has flowed for, in seconds, for its colours. */
    readonly flowSeconds: number;
    /** Pops the bubble that a spot belongs to. */
    readonly popAt: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SoapFilmModelOptions {
    readonly random: Random;
    /** How wide the sheet is, where 1 is as wide as it's high. */
    readonly sheetWidth: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSoapFilmModel({ random, sheetWidth }: SoapFilmModelOptions): SoapFilmModel {
    const bubbles = new Float32Array(MAX_BUBBLES * 3);
    // How much of its full size each bubble has, and the way that it wanders
    const sizes = new Float32Array(MAX_BUBBLES);
    const headings = new Float32Array(MAX_BUBBLES);
    const bends = new Float32Array(MAX_BUBBLES);
    const isPopping = new Uint8Array(MAX_BUBBLES);
    let bubbleCount = 22;
    let flowSeconds = 0;
    for (let i = 0; i < MAX_BUBBLES; i++) {
        placeBubble(i);
        sizes[i] = i < bubbleCount ? 1 : 0;
        bends[i] = random.between(-1, 1);
    }
    // They spread out before anyone sees them
    for (let i = 0; i < 60; i++) keepApart(0.2);
    setPulls();

    const model: SoapFilmModel = {
        bubbles,
        get bubbleCount() {
            return bubbleCount;
        },
        set bubbleCount(value) {
            bubbleCount = Math.round(Math.max(MIN_BUBBLES, Math.min(MAX_BUBBLES, value)));
        },
        stir: 0.4,
        get flowSeconds() {
            return flowSeconds;
        },

        popAt(x, y) {
            let closest = -1;
            let closestBy = Infinity;
            for (let i = 0; i < MAX_BUBBLES; i++) {
                const by = (x - bubbles[i * 3]) ** 2 + (y - bubbles[i * 3 + 1]) ** 2 - bubbles[i * 3 + 2];
                if (by >= closestBy) continue;
                closestBy = by;
                closest = i;
            }
            isPopping[closest] = 1;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            flowSeconds += deltaMs / 1000;
            for (let i = 0; i < MAX_BUBBLES; i++) {
                resize(i, deltaMs);
                headings[i] += bends[i] * (deltaMs / BEND_MS);
                const step = model.stir * TOP_SPEED * deltaMs;
                bubbles[i * 3] += Math.cos(headings[i]) * step;
                bubbles[i * 3 + 1] += Math.sin(headings[i]) * step;
            }
            keepApart(Math.min(0.2, deltaMs / SPREAD_MS));
            setPulls();
        },
    };
    return model;

    /** Grows or shrinks a bubble. One that has popped starts again somewhere else. */
    function resize(i: number, deltaMs: number): void {
        const isLeaving = isPopping[i] === 1 || i >= bubbleCount;
        if (!isLeaving) {
            sizes[i] = Math.min(1, sizes[i] + deltaMs / GROW_MS);
            return;
        }
        sizes[i] = Math.max(0, sizes[i] - deltaMs / POP_MS);
        if (sizes[i] > 0 || isPopping[i] === 0) return;
        isPopping[i] = 0;
        placeBubble(i);
    }

    function placeBubble(i: number): void {
        bubbles[i * 3] = random.between(0.05, 0.95) * sheetWidth;
        bubbles[i * 3 + 1] = random.between(0.05, 0.95);
        headings[i] = random.between(0, 2 * Math.PI);
    }

    /** Moves the middles that are too close together apart, by a share of what's needed, and keeps them all on the sheet. */
    function keepApart(share: number): void {
        const gap = GAP * Math.sqrt(sheetWidth / bubbleCount);
        for (let i = 0; i < MAX_BUBBLES; i++) {
            if (sizes[i] === 0) continue;
            for (let j = i + 1; j < MAX_BUBBLES; j++) {
                if (sizes[j] === 0) continue;
                const dx = bubbles[j * 3] - bubbles[i * 3];
                const dy = bubbles[j * 3 + 1] - bubbles[i * 3 + 1];
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance >= gap || distance === 0) continue;
                // A bubble that has only begun to grow pushes gently
                const push = ((gap - distance) / distance) * 0.5 * share * Math.min(sizes[i], sizes[j]);
                bubbles[i * 3] -= dx * push;
                bubbles[i * 3 + 1] -= dy * push;
                bubbles[j * 3] += dx * push;
                bubbles[j * 3 + 1] += dy * push;
            }
        }
        for (let i = 0; i < MAX_BUBBLES; i++) {
            bubbles[i * 3] = Math.max(0, Math.min(sheetWidth, bubbles[i * 3]));
            bubbles[i * 3 + 1] = Math.max(0, Math.min(1, bubbles[i * 3 + 1]));
        }
    }

    function setPulls(): void {
        const emptyPull = -1.2 * (sheetWidth / bubbleCount);
        for (let i = 0; i < MAX_BUBBLES; i++) {
            // One that has gone altogether is out of reach of every spot
            bubbles[i * 3 + 2] = sizes[i] === 0 ? -100 : emptyPull * (1 - sizes[i]) ** 2;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far apart the middles keep, as a share of how far apart they'd be if they were spread out evenly. */
const GAP = 0.94;
/** How long middles that are too close take to move apart. */
const SPREAD_MS = 700;
const GROW_MS = 2600;
const POP_MS = 260;
/** How fast a middle wanders at most, in sheets a millisecond, and how long it takes to turn by a radian at most. */
const TOP_SPEED = 0.00009;
const BEND_MS = 3000;
