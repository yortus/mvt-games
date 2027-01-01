import type { Random } from '@mvtjs/game-kit/random';
import { createFloorPlacement, type FloorPlacement } from './floor-placement';
import { FLOOR_TILINGS, type FloorTiling } from './floor-tiling';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A floor that curves away from itself, seen through a round frame. Places
 * in the frame are measured from its middle, and its rim is 1 away. The
 * floor slides by itself, along a path that slowly bends, and the visitor
 * can drag it.
 */
export interface EndlessFloorModel {
    readonly placement: Pick<FloorPlacement, 'aX' | 'aY' | 'bX' | 'bY'>;
    tiling: FloorTiling;
    /** How fast the floor slides by itself, from 0 to 1. */
    speed: number;
    /** Takes hold of the floor at a point in the frame. It stays under the point as that moves. */
    readonly hold: (x: number, y: number) => void;
    readonly dragTo: (x: number, y: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface EndlessFloorModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createEndlessFloorModel({ random }: EndlessFloorModelOptions): EndlessFloorModel {
    const placement = createFloorPlacement();
    let tiling = FLOOR_TILINGS[random.nextIndex(2)];
    let heading = random.between(0, 2 * Math.PI);
    let isHeld = false;
    let heldX = 0;
    let heldY = 0;

    const model: EndlessFloorModel = {
        placement,
        get tiling() {
            return tiling;
        },
        set tiling(value) {
            tiling = value;
            placement.bringMiddleBack(tiling);
        },
        speed: 0.4,

        hold(x, y) {
            isHeld = true;
            heldX = x * keepInside(x, y);
            heldY = y * keepInside(x, y);
        },

        dragTo(x, y) {
            const inside = keepInside(x, y);
            placement.slide(heldX, heldY, x * inside, y * inside);
            placement.bringMiddleBack(tiling);
            heldX = x * inside;
            heldY = y * inside;
        },

        release() {
            isHeld = false;
        },

        update(deltaMs) {
            if (isHeld || deltaMs === 0) return;
            heading += (deltaMs / BEND_MS) * 2 * Math.PI;
            const step = model.speed * TOP_SPEED * deltaMs;
            placement.slide(0, 0, Math.cos(heading) * step, Math.sin(heading) * step);
            placement.bringMiddleBack(tiling);
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long the path takes to bend right round, and how fast the middle of the frame moves at most, in frames' radii a millisecond. */
const BEND_MS = 90_000;
const TOP_SPEED = 0.00025;
/** How close to the rim the floor can be held. It's crowded out there, so a small drag would fling it a long way. */
const HOLD_REACH = 0.92;

/** Returns what to multiply a point by to bring it inside the part of the frame where the floor can be held. */
function keepInside(x: number, y: number): number {
    return Math.min(1, HOLD_REACH / Math.max(1e-9, Math.sqrt(x * x + y * y)));
}
