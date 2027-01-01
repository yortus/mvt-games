import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What both sheets are printed with. */
export type SheetPattern = 'lines' | 'circles' | 'dots';

export const SHEET_PATTERNS: readonly SheetPattern[] = ['lines', 'circles', 'dots'];

/**
 * Two printed sheets, one on top of the other. The upper one wanders slowly
 * about. The visitor can slide it, and after a while it wanders back.
 */
export interface MoireModel {
    pattern: SheetPattern;
    /** How far the upper sheet is turned, in radians. */
    angle: number;
    /** How fast the upper sheet wanders, where 1 is its usual speed. At 0 it stays still. */
    drift: number;
    /** How far the upper sheet is from the middle of the lower one, in heights of the picture. */
    readonly offsetX: number;
    readonly offsetY: number;
    /** Holds the upper sheet still, for the visitor to slide. */
    readonly hold: () => void;
    readonly slideBy: (x: number, y: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MoireModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMoireModel({ random }: MoireModelOptions): MoireModel {
    /** Where the sheet is on its way about, in radians. */
    let way = random.between(0, 2 * Math.PI);
    // How far the visitor has slid it from there, which wears off
    let slidX = 0;
    let slidY = 0;
    let isHeld = false;
    let restMs = 0;

    const model: MoireModel = {
        pattern: 'circles',
        angle: 0.06,
        drift: 1,
        get offsetX() {
            return REACH * Math.sin(way) + slidX;
        },
        get offsetY() {
            return REACH * 0.7 * Math.sin(2 * way + 0.6) + slidY;
        },

        hold() {
            isHeld = true;
        },

        slideBy(x, y) {
            slidX = keepOnSheet(slidX + x);
            slidY = keepOnSheet(slidY + y);
            restMs = REST_MS;
        },

        release() {
            isHeld = false;
        },

        update(deltaMs) {
            if (isHeld) return;
            const restedMs = Math.min(restMs, deltaMs);
            restMs -= restedMs;
            const wanderMs = deltaMs - restedMs;
            way = (way + ((wanderMs * model.drift) / WAY_MS) * 2 * Math.PI) % (2 * Math.PI);
            const share = Math.exp(-wanderMs / WEAR_OFF_MS);
            slidX *= share;
            slidY *= share;
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the sheet wanders, and how long it takes to come round again. */
const REACH = 0.075;
const WAY_MS = 90_000;
const REST_MS = 8000;
const WEAR_OFF_MS = 5000;
const FARTHEST = 0.6;

function keepOnSheet(slid: number): number {
    return Math.max(-FARTHEST, Math.min(FARTHEST, slid));
}
