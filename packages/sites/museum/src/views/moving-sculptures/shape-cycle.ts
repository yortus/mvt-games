// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Moves a sculpture from one of its shapes to the next, over and over. It holds each one for a while, and starts and ends each change gently. */
export interface ShapeCycle {
    /** The shape that it's leaving, and the one that it's on its way to, by their places in the sculpture's list. */
    readonly from: number;
    readonly to: number;
    /** How much of the way it has gone from one to the other, from 0 to 1. */
    readonly share: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ShapeCycleOptions {
    /** How many shapes it has. */
    readonly count: number;
    readonly holdMs: number;
    readonly changeMs: number;
    /** How far into the cycle it starts. Defaults to 0, as it starts to hold the first shape. */
    readonly startMs?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createShapeCycle({ count, holdMs, changeMs, startMs = 0 }: ShapeCycleOptions): ShapeCycle {
    const stepMs = holdMs + changeMs;
    const wholeMs = stepMs * count;
    let atMs = startMs % wholeMs;
    return {
        get from() {
            return Math.floor(atMs / stepMs);
        },
        get to() {
            return (Math.floor(atMs / stepMs) + 1) % count;
        },
        get share() {
            const part = Math.max(0, ((atMs % stepMs) - holdMs) / changeMs);
            return part * part * part * (part * (6 * part - 15) + 10);
        },
        update(deltaMs) {
            atMs = (atMs + deltaMs) % wholeMs;
        },
    };
}
